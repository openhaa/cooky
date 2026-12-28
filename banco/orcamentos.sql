-- Central de orçamentos. Rodar uma vez no SQL Editor do Supabase (pode repetir sem problema).
create table if not exists orcamentos (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  tipo text not null check (tipo in ('marmita', 'chef', 'evento', 'semana', 'outro')),
  status text not null default 'rascunho' check (status in ('rascunho', 'enviado', 'aprovado', 'nota_emitida', 'pago', 'recusado')),
  data_servico date,
  cliente jsonb not null default '{}'::jsonb,   -- nome, documento, contato e endereço
  entrada jsonb not null,                       -- o que foi preenchido no formulário
  resultado jsonb not null,                     -- cálculo congelado ao salvar
  valor numeric(10, 2) not null check (valor > 0),
  nota_numero text,
  pago_em date,
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

alter table orcamentos enable row level security;
drop policy if exists membros_tudo on orcamentos;
create policy membros_tudo on orcamentos for all to authenticated using (eh_membro()) with check (eh_membro());
grant select, insert, update, delete on orcamentos to authenticated;
