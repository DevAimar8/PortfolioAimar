-- Foto de cada jugador. jugadores.avatar guarda el id de la foto.
-- Mientras esto no esté aplicado, la app no ofrece fotos y usa la inicial.
create table public.nochevieja_fotos (
  id text primary key default left(replace(gen_random_uuid()::text, '-', ''), 8),
  datos text not null check (char_length(datos) <= 200000 and datos ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$'),
  creada_at timestamptz not null default now()
);
alter table public.nochevieja_fotos enable row level security;
revoke all on public.nochevieja_fotos from anon, authenticated;

create function public.nochevieja_poner_foto(p_token uuid, p_foto text) returns void
language plpgsql security definer set search_path = '' as $$
declare j public.nochevieja_jugadores; v text;
begin
  j := public.nochevieja_yo(p_token);
  if p_foto is null or char_length(p_foto) > 200000 or p_foto !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+=*$' then raise exception 'Esa foto no vale. Prueba con otra'; end if;
  insert into public.nochevieja_fotos (datos) values (p_foto) returning id into v;
  update public.nochevieja_jugadores set avatar = v where id = j.id;
end $$;

create function public.nochevieja_foto(p_id text) returns text
language sql stable security definer set search_path = '' as $$
  select datos from public.nochevieja_fotos where id = p_id
$$;
