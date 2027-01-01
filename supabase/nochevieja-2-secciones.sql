-- Una pregunta pendiente por persona; cuando se cuenta, puede escribir otra.
alter table public.nochevieja_preguntas drop constraint nochevieja_preguntas_jugador_id_key;
create index nochevieja_preguntas_jugador on public.nochevieja_preguntas (jugador_id);
-- Por dónde va cada sección (preguntas ya contadas y premios ya entregados).
alter table public.nochevieja_partidas add column preg_indice int not null default 0, add column gala_indice int not null default 0;

-- ====

-- Inicio con dos secciones (preguntas y premios). Quien lleva la batuta abre, pausa y cierra cada una.

create or replace function public.nochevieja_escribir(p_token uuid, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; p public.nochevieja_partidas; t text := btrim(coalesce(p_texto,''));
begin
  j := public.nochevieja_yo(p_token);
  select * into p from public.nochevieja_partidas where id = j.partida_id;
  if p.fase <> 'sala' then raise exception 'Ahora no se pueden escribir preguntas'; end if;
  if char_length(t) not between 3 and 200 then raise exception 'La pregunta debe tener entre 3 y 200 letras'; end if;
  update public.nochevieja_preguntas set texto = t where jugador_id = j.id and (orden is null or orden > p.preg_indice);
  if not found then insert into public.nochevieja_preguntas (partida_id, jugador_id, texto) values (p.id, j.id, t); end if;
end $$;

create function public.nochevieja_empezar(p_token uuid, p_version int, p_seccion text) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.version <> p_version or p.fase <> 'sala' then return; end if;
  if (select count(*) from public.nochevieja_jugadores where partida_id = p.id and not expulsado) < 2 then raise exception 'Hacen falta al menos 2 jugadores'; end if;
  if p_seccion = 'preguntas' then
    if not exists (select 1 from public.nochevieja_preguntas where partida_id = p.id and (orden is null or orden > p.preg_indice)) then raise exception 'Todavía no hay preguntas'; end if;
    with o as (select id, p.preg_indice + row_number() over (order by random()) n from public.nochevieja_preguntas
                where partida_id = p.id and (orden is null or orden > p.preg_indice))
    update public.nochevieja_preguntas q set orden = o.n,
      empieza = (select j.id from public.nochevieja_jugadores j where j.partida_id = p.id and not j.expulsado and j.id <> q.jugador_id order by md5(j.id::text || q.id::text) limit 1)
      from o where o.id = q.id;
    update public.nochevieja_partidas set fase = 'preguntas', subfase = 'oculta', indice = p.preg_indice, version = version + 1 where id = p.id;
  elsif p_seccion = 'premios' then
    if p.gala_indice >= cardinality(p.premios) then raise exception 'Ya se han entregado todos los premios'; end if;
    delete from public.nochevieja_votos where partida_id = p.id and premio = p.premios[p.gala_indice + 1];
    delete from public.nochevieja_ganadores where partida_id = p.id and premio = p.premios[p.gala_indice + 1];
    update public.nochevieja_partidas set fase = 'gala', subfase = 'contar', indice = p.gala_indice, ronda = 1, candidatos = null,
      fin_at = now() + interval '60 seconds', version = version + 1 where id = p.id;
  end if;
end $$;

-- Volver al inicio. Lo que estaba a medias se retoma donde se dejó.
create function public.nochevieja_inicio(p_token uuid, p_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.version <> p_version or p.fase = 'sala' then return; end if;
  update public.nochevieja_partidas set
    preg_indice = case when p.fase = 'preguntas' then p.indice + (p.subfase = 'autor')::int else preg_indice end,
    gala_indice = case when p.fase = 'gala' then p.indice + (p.subfase = 'ganador')::int else gala_indice end,
    fase = 'sala', subfase = '', indice = 0, ronda = 1, candidatos = null, fin_at = null, version = version + 1
   where id = p.id;
end $$;

-- Pasar la batuta a otra persona.
create function public.nochevieja_pasar(p_token uuid, p_jugador uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  update public.nochevieja_partidas set anfitrion = p_jugador where id = p.id
    and exists (select 1 from public.nochevieja_jugadores where id = p_jugador and partida_id = p.id and not expulsado);
end $$;

create or replace function public.nochevieja_siguiente(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; n int;
begin
  select * into p from public.nochevieja_partidas where id = p_partida;
  if p.fase = 'preguntas' then
    select coalesce(max(orden), 0) into n from public.nochevieja_preguntas where partida_id = p.id;
    if p.indice + 1 < n then
      update public.nochevieja_partidas set indice = p.indice + 1, preg_indice = p.indice + 1, subfase = 'oculta', version = version + 1 where id = p.id;
    else
      update public.nochevieja_partidas set fase = 'sala', subfase = '', indice = 0, preg_indice = n, version = version + 1 where id = p.id;
    end if;
  elsif p.fase = 'gala' then
    if p.indice + 1 < cardinality(p.premios) then
      update public.nochevieja_partidas set indice = p.indice + 1, gala_indice = p.indice + 1, subfase = 'contar', ronda = 1, candidatos = null,
        fin_at = now() + interval '60 seconds', version = version + 1 where id = p.id;
    else
      update public.nochevieja_partidas set fase = 'final', subfase = '', indice = 0, gala_indice = p.indice + 1, candidatos = null, fin_at = null, version = version + 1 where id = p.id;
    end if;
  end if;
end $$;

create or replace function public.nochevieja_avanzar(p_token uuid, p_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.version <> p_version then return; end if;
  if p.fase = 'preguntas' and p.subfase = 'oculta' then
    update public.nochevieja_partidas set subfase = 'autor', version = version + 1 where id = p.id;
  elsif p.fase = 'preguntas' then
    perform public.nochevieja_siguiente(p.id);
  elsif p.fase = 'gala' and p.subfase = 'contar' then
    update public.nochevieja_partidas set subfase = 'votar', fin_at = now() + interval '24 seconds', version = version + 1 where id = p.id;
  elsif p.fase = 'gala' and p.subfase = 'votar' then
    perform public.nochevieja_cerrar(p.id);
  elsif p.fase = 'gala' and p.subfase = 'sobre' then
    update public.nochevieja_partidas set subfase = 'ganador', version = version + 1 where id = p.id;
  elsif p.fase = 'gala' then
    perform public.nochevieja_siguiente(p.id);
  end if;
end $$;

create or replace function public.nochevieja_premios(p_token uuid, p_premios text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; v text[];
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.fase <> 'sala' or p.gala_indice > 0 then return; end if;
  select array_agg(x order by n) into v from unnest(array['houdini','llegando','excusa','rata','fantasma','idea','bailarin','peorligue','amador','equipo','zombie','borrachera','cagadon','momento','mvp']) with ordinality t(x, n) where x = any(p_premios);
  if v is null then raise exception 'Deja al menos un premio'; end if;
  update public.nochevieja_partidas set premios = v where id = p.id;
end $$;

create or replace function public.nochevieja_expulsar(p_token uuid, p_jugador uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p_jugador = p.anfitrion then raise exception 'No puedes echarte a ti'; end if;
  update public.nochevieja_jugadores set expulsado = true where id = p_jugador and partida_id = p.id;
  if p.fase = 'sala' then
    delete from public.nochevieja_preguntas where jugador_id = p_jugador and partida_id = p.id and (orden is null or orden > p.preg_indice);
  end if;
end $$;

create or replace function public.nochevieja_estado(p_token uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.nochevieja_partidas; j public.nochevieja_jugadores; r jsonb; v_premio text;
begin
  select * into p from public.nochevieja_partidas where activa;
  if p.id is null then return jsonb_build_object('fase', 'nada', 'jugadores', '[]'::jsonb); end if;
  select * into j from public.nochevieja_jugadores where partida_id = p.id and token = p_token and not expulsado;
  v_premio := case when p.fase = 'gala' then p.premios[p.indice + 1] end;
  r := jsonb_build_object('partida', p.id, 'fase', p.fase, 'jugadores', coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'avatar', x.avatar, 'color', x.color)
      || case when p.fase = 'sala' then jsonb_build_object('listo', exists (select 1 from public.nochevieja_preguntas q where q.jugador_id = x.id and (q.orden is null or q.orden > p.preg_indice)))
              when p.subfase = 'votar' then jsonb_build_object('listo', exists (select 1 from public.nochevieja_votos v where v.partida_id = p.id and v.premio = v_premio and v.ronda = p.ronda and v.votante = x.id))
              else '{}'::jsonb end order by x.creado_at, x.id)
      from public.nochevieja_jugadores x where x.partida_id = p.id and not x.expulsado), '[]'::jsonb));
  if j.id is null then return r; end if;

  r := r || jsonb_build_object('yo', j.id, 'anfitrion', p.anfitrion, 'subfase', p.subfase, 'indice', p.indice, 'ronda', p.ronda,
    'version', p.version, 'premios', to_jsonb(p.premios), 'fin_at', p.fin_at, 'ahora', clock_timestamp());

  if p.fase in ('sala', 'final') then
    r := r || jsonb_build_object('preg_indice', p.preg_indice, 'gala_indice', p.gala_indice,
      'mi_pregunta', (select texto from public.nochevieja_preguntas where jugador_id = j.id and (orden is null or orden > p.preg_indice) limit 1),
      'palmares', coalesce((select jsonb_agg(jsonb_build_object('premio', g.premio, 'id', w.id, 'nombre', w.nombre, 'avatar', w.avatar, 'color', w.color, 'votos', g.votos) order by array_position(p.premios, g.premio))
        from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id
        where g.partida_id = p.id and array_position(p.premios, g.premio) <= p.gala_indice), '[]'::jsonb),
      'preguntas', coalesce((select jsonb_agg(jsonb_build_object('texto', q.texto, 'autor', a.nombre) order by q.orden)
        from public.nochevieja_preguntas q join public.nochevieja_jugadores a on a.id = q.jugador_id where q.partida_id = p.id and q.orden <= p.preg_indice), '[]'::jsonb),
      'anteriores', coalesce((select jsonb_agg(jsonb_build_object('fecha', o.creada_at, 'ganadores', (
          select jsonb_agg(jsonb_build_object('premio', g.premio, 'nombre', w.nombre) order by array_position(o.premios, g.premio))
          from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id where g.partida_id = o.id)) order by o.creada_at desc)
        from public.nochevieja_partidas o where not o.activa and exists (select 1 from public.nochevieja_ganadores g where g.partida_id = o.id)), '[]'::jsonb));
  elsif p.fase = 'preguntas' then
    r := r || jsonb_build_object('total', (select max(orden) from public.nochevieja_preguntas where partida_id = p.id),
      'pregunta', (select jsonb_build_object('texto', q.texto, 'empieza', e.nombre)
          || case when p.subfase = 'autor' then jsonb_build_object('autor', jsonb_build_object('nombre', a.nombre, 'avatar', a.avatar, 'color', a.color)) else '{}'::jsonb end
        from public.nochevieja_preguntas q join public.nochevieja_jugadores a on a.id = q.jugador_id
        left join public.nochevieja_jugadores e on e.id = q.empieza where q.partida_id = p.id and q.orden = p.indice + 1));
  elsif p.fase = 'gala' then
    r := r || jsonb_build_object('candidatos', to_jsonb(p.candidatos),
      'mi_voto', (select votado from public.nochevieja_votos where partida_id = p.id and premio = v_premio and ronda = p.ronda and votante = j.id),
      'ganadores', case when p.subfase = 'ganador' then coalesce((select jsonb_agg(jsonb_build_object('nombre', w.nombre, 'avatar', w.avatar, 'color', w.color, 'votos', g.votos))
        from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id where g.partida_id = p.id and g.premio = v_premio), '[]'::jsonb) end);
  end if;
  return r;
end $$;
