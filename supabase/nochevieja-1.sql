-- Juego de Nochevieja. Tablas cerradas (RLS sin políticas): la web solo usa las funciones nochevieja_*.

create table public.nochevieja_partidas (
  id uuid primary key default gen_random_uuid(),
  fase text not null default 'sala' check (fase in ('sala','preguntas','intro','gala','final')),
  subfase text not null default '',
  indice int not null default 0,
  ronda int not null default 1,
  version int not null default 0,
  anfitrion uuid,
  premios text[] not null default array['houdini','llegando','excusa','rata','fantasma','idea','bailarin','peorligue','amador','equipo','zombie','borrachera','cagadon','momento','mvp'],
  candidatos uuid[],
  fin_at timestamptz,
  activa boolean not null default true,
  creada_at timestamptz not null default now()
);
create unique index nochevieja_una_activa on public.nochevieja_partidas (activa) where activa;

create table public.nochevieja_jugadores (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.nochevieja_partidas(id) on delete cascade,
  nombre text not null check (char_length(nombre) between 1 and 16),
  avatar text not null check (char_length(avatar) between 1 and 8),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  token uuid not null default gen_random_uuid(),
  expulsado boolean not null default false,
  creado_at timestamptz not null default now(),
  unique (partida_id, token)
);

create table public.nochevieja_preguntas (
  id uuid primary key default gen_random_uuid(),
  partida_id uuid not null references public.nochevieja_partidas(id) on delete cascade,
  jugador_id uuid not null unique references public.nochevieja_jugadores(id) on delete cascade,
  texto text not null check (char_length(texto) between 3 and 200),
  orden int,
  empieza uuid references public.nochevieja_jugadores(id) on delete set null
);
create index nochevieja_preguntas_partida on public.nochevieja_preguntas (partida_id);
create index nochevieja_preguntas_empieza on public.nochevieja_preguntas (empieza);

create table public.nochevieja_votos (
  partida_id uuid not null references public.nochevieja_partidas(id) on delete cascade,
  premio text not null,
  ronda int not null,
  votante uuid not null references public.nochevieja_jugadores(id) on delete cascade,
  votado uuid not null references public.nochevieja_jugadores(id) on delete cascade,
  primary key (partida_id, premio, ronda, votante),
  check (votante <> votado)
);
create index nochevieja_votos_votante on public.nochevieja_votos (votante);
create index nochevieja_votos_votado on public.nochevieja_votos (votado);

create table public.nochevieja_ganadores (
  partida_id uuid not null references public.nochevieja_partidas(id) on delete cascade,
  premio text not null,
  jugador_id uuid not null references public.nochevieja_jugadores(id) on delete cascade,
  votos int not null,
  primary key (partida_id, premio, jugador_id)
);
create index nochevieja_ganadores_jugador on public.nochevieja_ganadores (jugador_id);

alter table public.nochevieja_partidas enable row level security;
alter table public.nochevieja_jugadores enable row level security;
alter table public.nochevieja_preguntas enable row level security;
alter table public.nochevieja_votos enable row level security;
alter table public.nochevieja_ganadores enable row level security;
revoke all on public.nochevieja_partidas, public.nochevieja_jugadores, public.nochevieja_preguntas, public.nochevieja_votos, public.nochevieja_ganadores from anon, authenticated;

-- ---------- Ayudantes internos (no accesibles desde la web) ----------

-- Jugador que llama; bloquea la partida para que dos toques a la vez no se pisen.
create function public.nochevieja_yo(p_token uuid) returns public.nochevieja_jugadores
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores;
begin
  perform 1 from public.nochevieja_partidas where activa for update;
  select x.* into j from public.nochevieja_jugadores x
    join public.nochevieja_partidas p on p.id = x.partida_id and p.activa
   where x.token = p_token and not x.expulsado;
  if j.id is null then raise exception 'No estás en la partida'; end if;
  return j;
end $$;

create function public.nochevieja_anfitrion(p_token uuid) returns public.nochevieja_partidas
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; p public.nochevieja_partidas;
begin
  j := public.nochevieja_yo(p_token);
  select * into p from public.nochevieja_partidas where id = j.partida_id;
  if p.anfitrion is distinct from j.id then raise exception 'Solo el anfitrión puede hacer eso'; end if;
  return p;
end $$;

-- Recuento: ganador, desempate (una vez), premio compartido o desierto.
create function public.nochevieja_cerrar(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; v_premio text; v_max int; v_top uuid[];
begin
  select * into p from public.nochevieja_partidas where id = p_partida;
  if p.fase <> 'gala' or p.subfase <> 'votar' then return; end if;
  v_premio := p.premios[p.indice + 1];
  with c as (
    select v.votado, count(*)::int n from public.nochevieja_votos v
      join public.nochevieja_jugadores j on j.id = v.votado and not j.expulsado
     where v.partida_id = p.id and v.premio = v_premio and v.ronda = p.ronda
     group by v.votado
  ), m as (select max(n) n from c)
  select max(c.n), array_agg(c.votado) into v_max, v_top from c join m on c.n = m.n;

  if v_top is null and p.ronda = 2 then
    -- nadie votó en el desempate: premio compartido con los votos de la primera ronda
    v_top := p.candidatos;
    select count(*)::int into v_max from public.nochevieja_votos
     where partida_id = p.id and premio = v_premio and ronda = 1 and votado = p.candidatos[1];
  end if;

  if v_top is null then
    update public.nochevieja_partidas set subfase = 'ganador', fin_at = null, version = version + 1 where id = p.id;
  elsif cardinality(v_top) > 1 and p.ronda = 1 then
    update public.nochevieja_partidas set ronda = 2, candidatos = v_top, fin_at = now() + interval '24 seconds', version = version + 1 where id = p.id;
  else
    insert into public.nochevieja_ganadores (partida_id, premio, jugador_id, votos)
      select p.id, v_premio, u, v_max from unnest(v_top) u on conflict do nothing;
    update public.nochevieja_partidas set subfase = 'sobre', fin_at = null, version = version + 1 where id = p.id;
  end if;
end $$;

create function public.nochevieja_siguiente(p_partida uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; n int;
begin
  select * into p from public.nochevieja_partidas where id = p_partida;
  if p.fase = 'preguntas' then
    select count(*) into n from public.nochevieja_preguntas where partida_id = p.id and orden is not null;
    if p.indice + 1 < n then
      update public.nochevieja_partidas set indice = indice + 1, subfase = 'oculta', version = version + 1 where id = p.id;
    else
      update public.nochevieja_partidas set fase = 'intro', subfase = '', indice = 0, version = version + 1 where id = p.id;
    end if;
  elsif p.fase = 'gala' then
    if p.indice + 1 < cardinality(p.premios) then
      update public.nochevieja_partidas set indice = indice + 1, subfase = 'contar', ronda = 1, candidatos = null,
        fin_at = now() + interval '60 seconds', version = version + 1 where id = p.id;
    else
      update public.nochevieja_partidas set fase = 'final', subfase = '', candidatos = null, fin_at = null, version = version + 1 where id = p.id;
    end if;
  end if;
end $$;

-- ---------- Funciones que usa la web ----------

create function public.nochevieja_unirse(p_nombre text, p_avatar text, p_color text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_partida uuid; j public.nochevieja_jugadores; v_nombre text := btrim(regexp_replace(coalesce(p_nombre,''), '\s+', ' ', 'g'));
begin
  if char_length(v_nombre) not between 1 and 16 then raise exception 'Pon un nombre de hasta 16 letras'; end if;
  perform pg_advisory_xact_lock(hashtext('nochevieja'));
  select id into v_partida from public.nochevieja_partidas where activa;
  if v_partida is null then
    insert into public.nochevieja_partidas default values returning id into v_partida;
  end if;
  if exists (select 1 from public.nochevieja_jugadores where partida_id = v_partida and not expulsado and lower(nombre) = lower(v_nombre)) then
    raise exception 'Ese nombre ya está cogido';
  end if;
  if (select count(*) from public.nochevieja_jugadores where partida_id = v_partida) >= 40 then raise exception 'La partida está llena'; end if;
  insert into public.nochevieja_jugadores (partida_id, nombre, avatar, color) values (v_partida, v_nombre, p_avatar, p_color) returning * into j;
  update public.nochevieja_partidas set anfitrion = j.id where id = v_partida and anfitrion is null;
  return j.token;
end $$;

-- Volver a entrar tocando tu nombre (iPhone separa la app instalada de Safari).
create function public.nochevieja_recuperar(p_jugador uuid) returns uuid
language sql security definer set search_path = '' as $$
  select j.token from public.nochevieja_jugadores j join public.nochevieja_partidas p on p.id = j.partida_id and p.activa
   where j.id = p_jugador and not j.expulsado
$$;

create function public.nochevieja_escribir(p_token uuid, p_texto text) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; t text := btrim(coalesce(p_texto,''));
begin
  j := public.nochevieja_yo(p_token);
  if (select fase from public.nochevieja_partidas where id = j.partida_id) <> 'sala' then raise exception 'Las preguntas ya están cerradas'; end if;
  if char_length(t) not between 3 and 200 then raise exception 'La pregunta debe tener entre 3 y 200 letras'; end if;
  insert into public.nochevieja_preguntas (partida_id, jugador_id, texto) values (j.partida_id, j.id, t)
    on conflict (jugador_id) do update set texto = excluded.texto;
end $$;

-- p_version evita que un doble toque salte dos pantallas.
create function public.nochevieja_avanzar(p_token uuid, p_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.version <> p_version then return; end if;
  if p.fase = 'sala' then
    if not exists (select 1 from public.nochevieja_preguntas where partida_id = p.id) then raise exception 'Falta al menos una pregunta'; end if;
    if (select count(*) from public.nochevieja_jugadores where partida_id = p.id and not expulsado) < 2 then raise exception 'Hacen falta al menos 2 jugadores'; end if;
    with o as (select id, row_number() over (order by random()) n from public.nochevieja_preguntas where partida_id = p.id)
    update public.nochevieja_preguntas q set orden = o.n,
      empieza = (select j.id from public.nochevieja_jugadores j where j.partida_id = p.id and not j.expulsado and j.id <> q.jugador_id order by md5(j.id::text || q.id::text) limit 1)
      from o where o.id = q.id;
    update public.nochevieja_partidas set fase = 'preguntas', subfase = 'oculta', indice = 0, version = version + 1 where id = p.id;
  elsif p.fase = 'preguntas' and p.subfase = 'oculta' then
    update public.nochevieja_partidas set subfase = 'autor', version = version + 1 where id = p.id;
  elsif p.fase = 'preguntas' then
    perform public.nochevieja_siguiente(p.id);
  elsif p.fase = 'intro' then
    update public.nochevieja_partidas set fase = 'gala', subfase = 'contar', indice = 0, ronda = 1, candidatos = null,
      fin_at = now() + interval '60 seconds', version = version + 1 where id = p.id;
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

create function public.nochevieja_saltar(p_token uuid, p_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.version <> p_version then return; end if;
  if p.fase = 'preguntas' or (p.fase = 'gala' and p.subfase in ('contar','votar')) then
    perform public.nochevieja_siguiente(p.id);
  end if;
end $$;

-- Cierra la votación cuando se acaba el tiempo; la puede llamar cualquier móvil.
create function public.nochevieja_tiempo(p_token uuid, p_version int) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; p public.nochevieja_partidas;
begin
  j := public.nochevieja_yo(p_token);
  select * into p from public.nochevieja_partidas where id = j.partida_id;
  if p.version = p_version and p.fase = 'gala' and p.subfase = 'votar' and now() >= p.fin_at then
    perform public.nochevieja_cerrar(p.id);
  end if;
end $$;

create function public.nochevieja_mas_tiempo(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  update public.nochevieja_partidas set fin_at = greatest(fin_at, now()) + interval '30 seconds' where id = p.id and fase = 'gala' and subfase = 'contar';
end $$;

create function public.nochevieja_votar(p_token uuid, p_votado uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; p public.nochevieja_partidas;
begin
  j := public.nochevieja_yo(p_token);
  select * into p from public.nochevieja_partidas where id = j.partida_id;
  if p.fase <> 'gala' or p.subfase <> 'votar' then raise exception 'La votación está cerrada'; end if;
  if p_votado = j.id then raise exception 'No puedes votarte a ti'; end if;
  if not exists (select 1 from public.nochevieja_jugadores where id = p_votado and partida_id = p.id and not expulsado)
     or (p.candidatos is not null and not p_votado = any(p.candidatos)) then raise exception 'Ese voto no vale'; end if;
  insert into public.nochevieja_votos (partida_id, premio, ronda, votante, votado)
    values (p.id, p.premios[p.indice + 1], p.ronda, j.id, p_votado)
    on conflict (partida_id, premio, ronda, votante) do update set votado = excluded.votado;
  if not exists (select 1 from public.nochevieja_jugadores x where x.partida_id = p.id and not x.expulsado
      and not exists (select 1 from public.nochevieja_votos v where v.partida_id = p.id and v.premio = p.premios[p.indice + 1] and v.ronda = p.ronda and v.votante = x.id)) then
    perform public.nochevieja_cerrar(p.id);
  end if;
end $$;

-- Quitar o volver a poner premios antes de la gala (siempre en el orden oficial).
create function public.nochevieja_premios(p_token uuid, p_premios text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; v text[];
begin
  p := public.nochevieja_anfitrion(p_token);
  if p.fase <> 'intro' then return; end if;
  select array_agg(x order by n) into v from unnest(array['houdini','llegando','excusa','rata','fantasma','idea','bailarin','peorligue','amador','equipo','zombie','borrachera','cagadon','momento','mvp']) with ordinality t(x, n) where x = any(p_premios);
  if v is null then raise exception 'Deja al menos un premio'; end if;
  update public.nochevieja_partidas set premios = v where id = p.id;
end $$;

create function public.nochevieja_expulsar(p_token uuid, p_jugador uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas;
begin
  p := public.nochevieja_anfitrion(p_token);
  if p_jugador = p.anfitrion then raise exception 'No puedes echarte a ti'; end if;
  update public.nochevieja_jugadores set expulsado = true where id = p_jugador and partida_id = p.id;
  if p.fase = 'sala' then delete from public.nochevieja_preguntas where jugador_id = p_jugador and partida_id = p.id; end if;
end $$;

create function public.nochevieja_mando(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores;
begin
  j := public.nochevieja_yo(p_token);
  update public.nochevieja_partidas set anfitrion = j.id where id = j.partida_id;
end $$;

-- Partida nueva con la misma gente; la anterior queda guardada.
create function public.nochevieja_nueva(p_token uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.nochevieja_partidas; v uuid;
begin
  p := public.nochevieja_anfitrion(p_token);
  update public.nochevieja_partidas set activa = false where id = p.id;
  insert into public.nochevieja_partidas default values returning id into v;
  insert into public.nochevieja_jugadores (partida_id, nombre, avatar, color, token)
    select v, nombre, avatar, color, token from public.nochevieja_jugadores where partida_id = p.id and not expulsado;
  update public.nochevieja_partidas set anfitrion = (select id from public.nochevieja_jugadores where partida_id = v and token = p_token) where id = v;
end $$;

-- Todo lo que puede ver un móvil. Nunca devuelve quién vota a quién, ni el ganador o el autor antes de tiempo.
create function public.nochevieja_estado(p_token uuid default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare p public.nochevieja_partidas; j public.nochevieja_jugadores; r jsonb; v_premio text;
begin
  select * into p from public.nochevieja_partidas where activa;
  if p.id is null then return jsonb_build_object('fase', 'nada', 'jugadores', '[]'::jsonb); end if;
  select * into j from public.nochevieja_jugadores where partida_id = p.id and token = p_token and not expulsado;
  v_premio := case when p.fase = 'gala' then p.premios[p.indice + 1] end;
  r := jsonb_build_object('partida', p.id, 'fase', p.fase, 'jugadores', coalesce((
    select jsonb_agg(jsonb_build_object('id', x.id, 'nombre', x.nombre, 'avatar', x.avatar, 'color', x.color)
      || case when p.fase = 'sala' then jsonb_build_object('listo', exists (select 1 from public.nochevieja_preguntas q where q.jugador_id = x.id))
              when p.subfase = 'votar' then jsonb_build_object('listo', exists (select 1 from public.nochevieja_votos v where v.partida_id = p.id and v.premio = v_premio and v.ronda = p.ronda and v.votante = x.id))
              else '{}'::jsonb end order by x.creado_at, x.id)
      from public.nochevieja_jugadores x where x.partida_id = p.id and not x.expulsado), '[]'::jsonb));
  if j.id is null then return r; end if;

  r := r || jsonb_build_object('yo', j.id, 'anfitrion', p.anfitrion, 'subfase', p.subfase, 'indice', p.indice, 'ronda', p.ronda,
    'version', p.version, 'premios', to_jsonb(p.premios), 'fin_at', p.fin_at, 'ahora', clock_timestamp());

  if p.fase = 'sala' then
    r := r || jsonb_build_object('mi_pregunta', (select texto from public.nochevieja_preguntas where jugador_id = j.id));
  elsif p.fase = 'preguntas' then
    r := r || jsonb_build_object('total', (select count(*) from public.nochevieja_preguntas where partida_id = p.id and orden is not null),
      'pregunta', (select jsonb_build_object('texto', q.texto, 'empieza', e.nombre)
          || case when p.subfase = 'autor' then jsonb_build_object('autor', jsonb_build_object('nombre', a.nombre, 'avatar', a.avatar, 'color', a.color)) else '{}'::jsonb end
        from public.nochevieja_preguntas q join public.nochevieja_jugadores a on a.id = q.jugador_id
        left join public.nochevieja_jugadores e on e.id = q.empieza where q.partida_id = p.id and q.orden = p.indice + 1));
  elsif p.fase = 'gala' then
    r := r || jsonb_build_object('candidatos', to_jsonb(p.candidatos),
      'mi_voto', (select votado from public.nochevieja_votos where partida_id = p.id and premio = v_premio and ronda = p.ronda and votante = j.id),
      'ganadores', case when p.subfase = 'ganador' then coalesce((select jsonb_agg(jsonb_build_object('nombre', w.nombre, 'avatar', w.avatar, 'color', w.color, 'votos', g.votos))
        from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id where g.partida_id = p.id and g.premio = v_premio), '[]'::jsonb) end);
  elsif p.fase = 'final' then
    r := r || jsonb_build_object(
      'palmares', coalesce((select jsonb_agg(jsonb_build_object('premio', g.premio, 'id', w.id, 'nombre', w.nombre, 'avatar', w.avatar, 'color', w.color, 'votos', g.votos) order by array_position(p.premios, g.premio))
        from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id where g.partida_id = p.id), '[]'::jsonb),
      'preguntas', coalesce((select jsonb_agg(jsonb_build_object('texto', q.texto, 'autor', a.nombre) order by q.orden)
        from public.nochevieja_preguntas q join public.nochevieja_jugadores a on a.id = q.jugador_id where q.partida_id = p.id), '[]'::jsonb),
      'anteriores', coalesce((select jsonb_agg(jsonb_build_object('fecha', o.creada_at, 'ganadores', (
          select coalesce(jsonb_agg(jsonb_build_object('premio', g.premio, 'nombre', w.nombre) order by array_position(o.premios, g.premio)), '[]'::jsonb)
          from public.nochevieja_ganadores g join public.nochevieja_jugadores w on w.id = g.jugador_id where g.partida_id = o.id)) order by o.creada_at desc)
        from public.nochevieja_partidas o where not o.activa and o.fase = 'final'), '[]'::jsonb));
  end if;
  return r;
end $$;

revoke execute on function public.nochevieja_yo(uuid), public.nochevieja_anfitrion(uuid), public.nochevieja_cerrar(uuid), public.nochevieja_siguiente(uuid) from public, anon, authenticated;
