-- Instagram no cooky: vitrine automática, pedidos de orçamento e conexão com a conta da Chef.
-- Rodar no SQL Editor do Supabase depois de trabalhos.sql (pode repetir sem problema).

create extension if not exists http with schema extensions;
create extension if not exists pg_cron;

-- O código de acesso do Instagram fica aqui e nunca sai do banco: nem o site logado consegue ler.
create table if not exists instagram_conexao (
  id integer primary key default 1 check (id = 1),
  token text not null,
  usuario text not null,
  token_em timestamptz not null default now(),
  vence_em timestamptz not null default now() + interval '60 days',
  sincronizado_em timestamptz,
  erro text
);
alter table instagram_conexao enable row level security; -- sem políticas: ninguém lê pela API
revoke all on instagram_conexao from anon, authenticated;

create table if not exists instagram_posts (
  id text primary key,
  tipo text not null,                         -- IMAGE, VIDEO ou CAROUSEL_ALBUM
  legenda text not null default '',
  imagem text,
  video text,                                 -- o Instagram omite quando a música tem direitos autorais
  permalink text not null,
  publicado_em timestamptz not null,
  oculto boolean not null default false       -- fora da vitrine por escolha da Chef
);
alter table instagram_posts enable row level security;
drop policy if exists membros_leem on instagram_posts;
create policy membros_leem on instagram_posts for select to authenticated using (eh_membro());
drop policy if exists membros_escondem on instagram_posts;
create policy membros_escondem on instagram_posts for update to authenticated using (eh_membro()) with check (eh_membro());
revoke all on instagram_posts from anon, authenticated;
grant select, update (oculto) on instagram_posts to authenticated;

create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  whatsapp text not null,
  tipo text not null,
  data_evento date,
  pessoas integer,
  dados jsonb not null default '{}'::jsonb,   -- cidade, alergias e mensagem
  status text not null default 'novo' check (status in ('novo', 'atendido', 'arquivado')),
  orcamento_id uuid references orcamentos (id) on delete set null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists pedidos_criado on pedidos (criado_em);
alter table pedidos enable row level security;
drop policy if exists membros_tudo on pedidos;
create policy membros_tudo on pedidos for all to authenticated using (eh_membro()) with check (eh_membro());
revoke all on pedidos from anon, authenticated;
grant select, update, delete on pedidos to authenticated;

-- ---------- conversa com o Instagram (só dentro do banco) ----------
create or replace function instagram_sincronizar() returns void
language plpgsql volatile security definer set search_path = public as $$
declare c instagram_conexao; s integer; corpo text; lista jsonb; base text := 'https://graph.instagram.com/v27.0/me/media?limit=30&fields=id,media_type,media_url,thumbnail_url,permalink,timestamp';
begin
  select * into c from instagram_conexao where id = 1;
  if not found then return; end if;
  begin
    select status, content into s, corpo from extensions.http_get(base || ',caption&access_token=' || c.token);
    if s = 400 then -- a legenda pode não estar liberada para este tipo de acesso
      select status, content into s, corpo from extensions.http_get(base || '&access_token=' || c.token);
    end if;
    if s in (400, 401, 403) then
      update instagram_conexao set erro = 'O Instagram recusou o acesso. Gere um código novo e conecte outra vez.' where id = 1; return;
    end if;
    if s <> 200 then raise exception 'resposta %', s; end if;
    lista := corpo::jsonb -> 'data';
    if jsonb_typeof(lista) is distinct from 'array' then raise exception 'resposta sem lista'; end if;
    insert into instagram_posts (id, tipo, legenda, imagem, video, permalink, publicado_em)
      select x ->> 'id', x ->> 'media_type', coalesce(x ->> 'caption', ''),
        case when x ->> 'media_type' = 'VIDEO' then x ->> 'thumbnail_url' else coalesce(x ->> 'media_url', x ->> 'thumbnail_url') end,
        case when x ->> 'media_type' = 'VIDEO' then x ->> 'media_url' end, x ->> 'permalink', (x ->> 'timestamp')::timestamptz
      from jsonb_array_elements(lista) x where x ->> 'permalink' like 'https://www.instagram.com/%'
      on conflict (id) do update set tipo = excluded.tipo, legenda = excluded.legenda, imagem = excluded.imagem,
        video = excluded.video, permalink = excluded.permalink, publicado_em = excluded.publicado_em;
    -- Apagado no Instagram some daqui; os antigos também, porque o endereço da imagem vence.
    delete from instagram_posts p where not exists (select 1 from jsonb_array_elements(lista) x where x ->> 'id' = p.id);
    update instagram_conexao set sincronizado_em = now(), erro = null where id = 1;
  exception when others then -- sem detalhes do erro: ele poderia conter o código de acesso
    update instagram_conexao set erro = 'O Instagram não respondeu. O cooky tenta de novo sozinho.' where id = 1;
  end;
end $$;

-- O acesso vale 60 dias. Renovar toda semana deixa folga de sobra.
create or replace function instagram_rotina() returns void
language plpgsql volatile security definer set search_path = public as $$
declare c instagram_conexao; s integer; corpo text; novo text;
begin
  select * into c from instagram_conexao where id = 1;
  if not found then return; end if;
  if c.token_em < now() - interval '7 days' then
    begin
      select status, content into s, corpo from extensions.http_get('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' || c.token);
      novo := case when s = 200 then corpo::jsonb ->> 'access_token' end;
      if novo is not null then
        update instagram_conexao set token = novo, token_em = now(),
          vence_em = now() + make_interval(secs => coalesce((corpo::jsonb ->> 'expires_in')::bigint, 5184000)) where id = 1;
      end if;
    exception when others then null; -- tenta de novo na próxima rodada
    end;
  end if;
  perform instagram_sincronizar();
end $$;

-- ---------- usadas pela tela Instagram ----------
create or replace function situacao_instagram() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('usuario', usuario, 'vence_em', vence_em, 'sincronizado_em', sincronizado_em, 'erro', erro)
  from instagram_conexao where id = 1 and eh_membro();
$$;

create or replace function conectar_instagram(p_token text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare s integer; corpo text; quem text; t text := regexp_replace(coalesce(p_token, ''), '\s', '', 'g');
begin
  if not eh_membro() then raise exception 'Seu usuário não tem permissão.'; end if;
  if t !~ '^[A-Za-z0-9_-]+$' or length(t) not between 40 and 1000 then raise exception 'Esse código não parece completo. Copie de novo e cole aqui.'; end if;
  begin
    select status, content into s, corpo from extensions.http_get('https://graph.instagram.com/v27.0/me?fields=user_id,username&access_token=' || t);
    quem := case when s = 200 then corpo::jsonb ->> 'username' end;
  exception when others then raise exception 'O Instagram não respondeu. Tente de novo em alguns minutos.';
  end;
  if quem is null then raise exception 'O Instagram não aceitou esse código. Gere um novo e tente outra vez.'; end if;
  insert into instagram_conexao (id, token, usuario) values (1, t, quem)
    on conflict (id) do update set token = excluded.token, usuario = excluded.usuario, token_em = now(), vence_em = now() + interval '60 days', erro = null;
  perform instagram_sincronizar();
  return situacao_instagram();
end $$;

create or replace function atualizar_instagram() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
begin
  if not eh_membro() then raise exception 'Seu usuário não tem permissão.'; end if;
  perform instagram_sincronizar();
  return situacao_instagram();
end $$;

create or replace function desconectar_instagram() returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not eh_membro() then raise exception 'Seu usuário não tem permissão.'; end if;
  delete from instagram_conexao where id = 1;
  delete from instagram_posts where true;
end $$;

-- ---------- acesso público, sem login ----------
-- Substitui a versão de trabalhos.sql: as fotos agora vêm do Instagram.
create or replace function pagina_chef() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'apresentacao', p ->> 'apresentacao', 'servicos', p ->> 'servicos', 'regiao', p ->> 'regiao',
    'whatsapp', p ->> 'whatsapp', 'instagram', p ->> 'instagram', 'cardapios', coalesce(p -> 'cardapios', '[]'::jsonb), 'pedidos', true,
    'posts', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'tipo', i.tipo, 'legenda', i.legenda, 'imagem', i.imagem, 'video', i.video, 'permalink', i.permalink) order by i.publicado_em desc)
      from instagram_posts i where not i.oculto), '[]'::jsonb))
  from (select dados -> 'pagina' as p from configuracao where id = 1) c
  where p -> 'publicada' = 'true'::jsonb;
$$;

-- Pedido de orçamento: só entra com a página no ar, e com limite por dia para barrar abuso.
create or replace function pedir_orcamento(p_pedido jsonb) returns boolean
language plpgsql volatile security definer set search_path = public as $$
declare
  hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_nome text := left(trim(coalesce(p_pedido ->> 'nome', '')), 80);
  v_tel text := regexp_replace(coalesce(p_pedido ->> 'whatsapp', ''), '\D', '', 'g');
  v_data date; v_pessoas integer;
begin
  if pagina_chef() is null then raise exception 'Esta página não está recebendo pedidos agora.'; end if;
  if coalesce(p_pedido ->> 'site', '') <> '' then return true; end if; -- campo invisível: só robô preenche
  if length(v_nome) < 2 then raise exception 'Escreva o seu nome.'; end if;
  if length(v_tel) not between 10 and 15 then raise exception 'Confira o WhatsApp, com DDD.'; end if;
  if p_pedido -> 'autoriza' is distinct from 'true'::jsonb then raise exception 'Marque a autorização para enviar.'; end if;
  if coalesce(p_pedido ->> 'data', '') <> '' then
    begin v_data := (p_pedido ->> 'data')::date; exception when others then raise exception 'Confira a data.'; end;
    if v_data < hoje or v_data > hoje + 730 then raise exception 'Confira a data.'; end if;
  end if;
  if coalesce(p_pedido ->> 'pessoas', '') <> '' then
    if p_pedido ->> 'pessoas' !~ '^\d{1,4}$' or (p_pedido ->> 'pessoas')::integer = 0 then raise exception 'Confira o número de pessoas.'; end if;
    v_pessoas := (p_pedido ->> 'pessoas')::integer;
  end if;
  perform pg_advisory_xact_lock(hashtext('pedir_orcamento'));
  if (select count(*) >= 40 or count(*) filter (where whatsapp = v_tel) >= 4 from pedidos where criado_em > now() - interval '1 day') then
    raise exception 'Já recebemos muitos pedidos hoje. Fale direto pelo WhatsApp ou pelo Instagram.';
  end if;
  insert into pedidos (nome, whatsapp, tipo, data_evento, pessoas, dados) values (v_nome, v_tel,
    case when p_pedido ->> 'tipo' in ('chef', 'evento', 'marmita', 'semana') then p_pedido ->> 'tipo' else 'outro' end, v_data, v_pessoas,
    jsonb_build_object('cidade', left(trim(coalesce(p_pedido ->> 'cidade', '')), 80), 'alergias', left(trim(coalesce(p_pedido ->> 'alergias', '')), 300), 'mensagem', left(trim(coalesce(p_pedido ->> 'mensagem', '')), 1000)));
  return true;
end $$;

-- ---------- permissões ----------
revoke all on function instagram_sincronizar(), instagram_rotina(), situacao_instagram(), conectar_instagram(text), atualizar_instagram(), desconectar_instagram(), pagina_chef(), pedir_orcamento(jsonb) from public, anon, authenticated;
grant execute on function situacao_instagram(), conectar_instagram(text), atualizar_instagram(), desconectar_instagram() to authenticated;
grant execute on function pagina_chef(), pedir_orcamento(jsonb) to anon, authenticated;

-- A cada 6 horas, busca os posts novos e renova o acesso quando for a hora.
select cron.schedule('instagram-cooky', '17 */6 * * *', 'select public.instagram_rotina()');
notify pgrst, 'reload schema';
