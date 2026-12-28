-- Clientes, agenda, pacotes, cardápio aprovado por link e página pública da Chef.
-- Rodar no SQL Editor do Supabase depois de schema.sql, receitas.sql e orcamentos.sql (pode repetir sem problema).

create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(trim(nome)) > 0),
  dados jsonb not null default '{}'::jsonb,   -- contato, endereço, alergias, restrições, gostos e cozinha
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists pacotes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete restrict,
  orcamento_id uuid references orcamentos (id) on delete set null, -- com orçamento, o dinheiro é contado lá
  nome text not null,
  total integer not null check (total > 0),
  inicio date not null default current_date,
  validade date,
  valor numeric(10, 2) check (valor >= 0),
  pago_em date,
  encerrado boolean not null default false,
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists trabalhos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cliente_id uuid references clientes (id) on delete restrict,
  orcamento_id uuid references orcamentos (id) on delete set null,
  pacote_id uuid references pacotes (id) on delete set null,
  data date not null,
  data_fim date not null,
  hora_chegada time,
  hora_servir time,
  status text not null default 'agendado' check (status in ('agendado', 'feito', 'cancelado')),
  dados jsonb not null default '{}'::jsonb,   -- pessoas, endereço, pratos, compras marcadas e o que levar
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  check (data_fim >= data)
);
create index if not exists trabalhos_data on trabalhos (data);

create table if not exists cardapios (
  id uuid primary key default gen_random_uuid(),
  trabalho_id uuid not null references trabalhos (id) on delete cascade,
  token text not null unique check (length(token) >= 32),
  titulo text not null,
  data date,
  mensagem text,
  pratos jsonb not null,                      -- [{ nome, descricao }]
  status text not null default 'enviado' check (status in ('enviado', 'respondido', 'cancelado')),
  resposta jsonb,
  respondido_em timestamptz,
  expira_em date not null,
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists fotos_pagina (
  id uuid primary key default gen_random_uuid(),
  ordem bigint not null default 0,
  legenda text,
  imagem text not null check (imagem like 'data:image/jpeg;base64,%' and length(imagem) < 900000),
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- Aceite e sinal da proposta.
alter table orcamentos add column if not exists aceito_em date;
alter table orcamentos add column if not exists sinal_valor numeric(10, 2) check (sinal_valor >= 0);
alter table orcamentos add column if not exists sinal_pago_em date;

-- Só membros logados leem e gravam nas tabelas.
do $$
declare t text;
begin
  foreach t in array array['clientes', 'pacotes', 'trabalhos', 'cardapios', 'fotos_pagina'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists membros_tudo on %I', t);
    execute format('create policy membros_tudo on %I for all to authenticated using (eh_membro()) with check (eh_membro())', t);
    execute format('revoke all on %I from anon', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
  end loop;
end $$;

-- ---------- acesso público, sem login ----------
-- O cliente nunca lê as tabelas: só estas funções, que devolvem o mínimo.

-- Cardápio de um link. Sem o código secreto do link não há como achar nenhum.
create or replace function ver_cardapio(p_token text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('titulo', titulo, 'data', data, 'mensagem', mensagem, 'pratos', pratos, 'status', status, 'resposta', resposta)
  from cardapios
  where token = p_token and status in ('enviado', 'respondido')
    and expira_em >= (now() at time zone 'America/Sao_Paulo')::date;
$$;

-- Resposta do cliente: uma vez só, e apenas com os campos esperados.
create or replace function responder_cardapio(p_token text, p_resposta jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare c cardapios; escolhas jsonb;
begin
  select * into c from cardapios where token = p_token and status = 'enviado'
    and expira_em >= (now() at time zone 'America/Sao_Paulo')::date for update;
  if not found then raise exception 'Este link já foi respondido ou não vale mais.'; end if;
  if jsonb_typeof(p_resposta -> 'pratos') is distinct from 'array'
     or jsonb_array_length(p_resposta -> 'pratos') <> jsonb_array_length(c.pratos) then
    raise exception 'Resposta incompleta.';
  end if;
  select jsonb_agg(jsonb_build_object('ok', coalesce(x -> 'ok' = 'true'::jsonb, false), 'pedido', left(coalesce(x ->> 'pedido', ''), 300)) order by i)
    into escolhas from jsonb_array_elements(p_resposta -> 'pratos') with ordinality as l(x, i);
  update cardapios set status = 'respondido', respondido_em = now(), atualizado_em = now(),
    resposta = jsonb_build_object('nome', left(coalesce(p_resposta ->> 'nome', ''), 80), 'comentario', left(coalesce(p_resposta ->> 'comentario', ''), 1000), 'pratos', escolhas)
    where id = c.id;
  return true;
end $$;

-- Página pública: só o que foi escrito para ela, e só depois de publicada.
create or replace function pagina_chef() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'apresentacao', p ->> 'apresentacao', 'servicos', p ->> 'servicos', 'regiao', p ->> 'regiao',
    'whatsapp', p ->> 'whatsapp', 'instagram', p ->> 'instagram', 'cardapios', coalesce(p -> 'cardapios', '[]'::jsonb),
    'fotos', coalesce((select jsonb_agg(jsonb_build_object('imagem', f.imagem, 'legenda', f.legenda) order by f.ordem) from fotos_pagina f), '[]'::jsonb))
  from (select dados -> 'pagina' as p from configuracao where id = 1) c
  where p -> 'publicada' = 'true'::jsonb;
$$;

revoke all on function ver_cardapio(text), responder_cardapio(text, jsonb), pagina_chef() from public;
grant usage on schema public to anon;
grant execute on function ver_cardapio(text), responder_cardapio(text, jsonb), pagina_chef() to anon, authenticated;
notify pgrst, 'reload schema';
