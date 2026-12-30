-- Ajustes da revisão de 29/12/2026. Rodar no SQL Editor do Supabase por último (pode repetir sem problema).
-- Não apaga nem altera nenhum dado da Lenita. Se rodar outro arquivo desta pasta de novo, rode este outra vez.

-- 1. Limite na função pública que mantém o projeto ativo: sem ele, qualquer pessoa com a chave
--    pública poderia chamá-la sem parar e encher o banco. O uso normal é de 40 linhas por dia.
create or replace function public.manter_ativo()
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext('manter_ativo'));
  if (select count(*) from public.keepalive where ping_at > now() - interval '1 day') < 200 then
    insert into public.keepalive default values;
  end if;
  delete from public.keepalive
   where ping_at < now() - interval '30 days';
  return now();
end;
$$;
create index if not exists keepalive_ping on public.keepalive (ping_at);

-- A função grava sozinha: ninguém precisa de acesso direto à tabela.
drop policy if exists keepalive_insert_anon on public.keepalive;
drop policy if exists keepalive_select_anon on public.keepalive;
revoke all on public.keepalive from anon, authenticated;

-- 2. A lista de membros é conferida uma vez por consulta, e não uma vez por linha.
do $$
declare t text;
begin
  foreach t in array array['lancamentos', 'despesas', 'fechamentos', 'configuracao', 'receitas', 'orcamentos', 'clientes', 'pacotes', 'trabalhos', 'cardapios', 'fotos_pagina', 'pedidos'] loop
    execute format('alter policy membros_tudo on %I using ((select eh_membro())) with check ((select eh_membro()))', t);
  end loop;
end $$;
alter policy membros_leem on instagram_posts using ((select eh_membro()));
alter policy membros_escondem on instagram_posts using ((select eh_membro())) with check ((select eh_membro()));

-- 3. Índices das ligações entre tabelas.
create index if not exists trabalhos_cliente on trabalhos (cliente_id);
create index if not exists trabalhos_orcamento on trabalhos (orcamento_id);
create index if not exists trabalhos_pacote on trabalhos (pacote_id);
create index if not exists pacotes_cliente on pacotes (cliente_id);
create index if not exists pacotes_orcamento on pacotes (orcamento_id);
create index if not exists cardapios_trabalho on cardapios (trabalho_id);
create index if not exists pedidos_orcamento on pedidos (orcamento_id);

-- 4. Trava do período fechado com caminho de busca fixo (recomendação do Supabase).
alter function bloqueia_periodo_fechado() set search_path = public;
