-- Livro de receitas: favoritos, anotações e pratos próprios da Lenita.
-- Colar no SQL Editor do Supabase e tocar em Run (pode rodar mais de uma vez).
-- As ideias prontas ficam no site (js/pratos.js); aqui só entra o que ela salva.
create table if not exists receitas (
  id uuid primary key default gen_random_uuid(),
  codigo text unique,                       -- prato do acervo; vazio = prato próprio
  nome text not null,
  favorito boolean not null default false,
  anotacao text,
  dados jsonb not null default '{}'::jsonb, -- só dos pratos próprios
  criado_por text default (auth.jwt() ->> 'email'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table receitas enable row level security;
drop policy if exists membros_tudo on receitas;
create policy membros_tudo on receitas for all to authenticated using (eh_membro()) with check (eh_membro());
grant select, insert, update, delete on receitas to authenticated;
notify pgrst, 'reload schema';
