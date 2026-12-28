// Camada de dados: Supabase (padrão) ou "modo local" (só neste aparelho),
// usado quando config.js ainda não tem as chaves do Supabase.
import { CONFIG_PADRAO } from './regras.js';

const cfgSite = window.CONFIG_SITE || {};
export const modoLocal = !cfgSite.supabaseUrl || !cfgSite.supabaseAnonKey;

let sb = null;
if (!modoLocal) {
  sb = window.supabase.createClient(cfgSite.supabaseUrl, cfgSite.supabaseAnonKey, {
    // lock simples: o lock padrão (navigator.locks) às vezes trava no iPhone quando o app
    // instalado na Tela de Início volta do segundo plano, e o login fica "parado" sem erro.
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, lock: async (_n, _t, fn) => fn() },
  });
}

const TABELAS = ['lancamentos', 'despesas', 'fechamentos', 'receitas', 'orcamentos', 'clientes', 'pacotes', 'trabalhos', 'cardapios', 'instagram_posts', 'pedidos'];
// Enquanto a tabela receitas não existir no banco (banco/receitas.sql), favoritos e pratos próprios ficam no aparelho.
let receitasNoAparelho = false;
const ehLocal = (tabela) => modoLocal || (tabela === 'receitas' && receitasNoAparelho);
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

// ---------- modo local ----------
const CHAVE = 'horas-lenita-v1';
function lerLocal() {
  try {
    const d = JSON.parse(localStorage.getItem(CHAVE) || '{}');
    for (const t of TABELAS) d[t] = d[t] || [];
    d.configuracao = d.configuracao || {};
    return d;
  } catch { return { ...Object.fromEntries(TABELAS.map((t) => [t, []])), configuracao: {} }; }
}
function gravarLocal(d) { try { localStorage.setItem(CHAVE, JSON.stringify(d)); } catch { /* sem espaço */ } }

function mesclaConfig(salva) {
  const c = { ...CONFIG_PADRAO, ...(salva || {}) };
  c.contratada = { ...CONFIG_PADRAO.contratada, ...(salva?.contratada || {}) };
  c.contratante = { ...CONFIG_PADRAO.contratante, ...(salva?.contratante || {}) };
  c.nfse = { ...CONFIG_PADRAO.nfse, ...Object.fromEntries(Object.entries(salva?.nfse || {}).filter(([k, v]) => v !== '' || k === 'descricaoModelo')) };
  return c;
}

// ---------- autenticação ----------
// Nenhuma chamada fica esperando para sempre: depois do prazo vira erro visível.
export function comPrazo(promessa, ms = 15000, msg = 'O servidor demorou para responder. Verifique a internet e tente de novo.') {
  let t; const prazo = new Promise((_, erro) => { t = setTimeout(() => erro(new Error(msg)), ms); });
  return Promise.race([promessa, prazo]).finally(() => clearTimeout(t));
}
export async function usuarioAtual() {
  if (modoLocal) return { email: 'modo local' };
  const { data } = await comPrazo(sb.auth.getSession());
  return data.session?.user || null;
}
export async function entrar(email, senha) {
  const { error } = await comPrazo(sb.auth.signInWithPassword({ email, password: senha }));
  if (error) throw traduzErro(error);
}
export async function sair() { if (sb) await sb.auth.signOut(); }
export async function recuperarSenha(email) {
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  if (error) throw traduzErro(error);
}
export async function trocarSenha(nova) {
  const { error } = await sb.auth.updateUser({ password: nova });
  if (error) throw traduzErro(error);
}
export function aoMudarSessao(fn) {
  if (sb) sb.auth.onAuthStateChange((evento, sessao) => fn(evento, sessao));
}
/** O que a pessoa já viu do tutorial fica nos dados da conta dela (não precisa de tabela). */
export async function lerTutorial() {
  if (modoLocal) return null;
  const { data, error } = await comPrazo(sb.auth.getUser(), 4000);
  if (error) throw traduzErro(error);
  return data.user?.user_metadata?.tutorial || null;
}
export async function salvarTutorial(estado) {
  if (modoLocal) return;
  const { error } = await sb.auth.updateUser({ data: { tutorial: estado } });
  if (error) throw traduzErro(error);
}
function traduzErro(e) {
  const m = String(e.message || e);
  if (/Invalid login/i.test(m)) return new Error('E-mail ou senha incorretos.');
  if (/Email not confirmed/i.test(m)) return new Error('E-mail ainda não confirmado.');
  if (/rate limit/i.test(m)) return new Error('Muitas tentativas. Aguarde alguns minutos.');
  if (/Failed to fetch|NetworkError/i.test(m)) return new Error('Sem conexão com a internet.');
  if (/row-level security|permission denied/i.test(m)) return new Error('Seu usuário não tem permissão (não está na lista de membros).');
  return new Error(m);
}

// ---------- leitura ----------
export async function carregarTudo() {
  if (modoLocal) {
    const d = lerLocal();
    return { lancamentos: d.lancamentos, despesas: d.despesas, fechamentos: d.fechamentos, receitas: d.receitas, config: mesclaConfig(d.configuracao) };
  }
  const [l, d, f, c, receitas] = await comPrazo(Promise.all([
    sb.from('lancamentos').select('*').order('data').order('entrada'),
    sb.from('despesas').select('*').order('data'),
    sb.from('fechamentos').select('*').order('inicio'),
    sb.from('configuracao').select('dados').eq('id', 1).maybeSingle(),
    carregarReceitas(),
  ]));
  for (const r of [l, d, f, c]) if (r.error) throw traduzErro(r.error);
  const limpa = (x) => ({ ...x, entrada: x.entrada?.slice(0, 5), saida: x.saida?.slice(0, 5) || null,
    intervalo_inicio: x.intervalo_inicio?.slice(0, 5) || null, intervalo_fim: x.intervalo_fim?.slice(0, 5) || null });
  return { lancamentos: l.data.map(limpa), despesas: d.data, fechamentos: f.data, receitas, config: mesclaConfig(c.data?.dados) };
}
async function carregarReceitas() {
  const ler = () => sb.from('receitas').select('*').order('criado_em', { ascending: false });
  let r = await ler();
  receitasNoAparelho = !!r.error && ['42P01', 'PGRST205'].includes(r.error.code);
  if (receitasNoAparelho) return lerLocal().receitas;
  if (r.error) throw traduzErro(r.error);
  if (await enviarReceitasDoAparelho()) { r = await ler(); if (r.error) throw traduzErro(r.error); }
  return r.data;
}
// Leva para o banco o que foi salvo no aparelho antes de a tabela existir. O id evita duplicar.
async function enviarReceitasDoAparelho() {
  const d = lerLocal();
  if (!d.receitas.length) return false;
  const limpos = d.receitas.map((x) => ({ id: x.id, codigo: x.codigo || null, nome: x.nome, favorito: !!x.favorito, anotacao: x.anotacao || null, dados: x.dados || {} }));
  for (const [lista, chave] of [[limpos.filter((x) => x.codigo), 'codigo'], [limpos.filter((x) => !x.codigo), 'id']]) {
    if (!lista.length) continue;
    const { error } = await sb.from('receitas').upsert(lista, { onConflict: chave, ignoreDuplicates: true });
    if (error) { console.error(error); return false; } // tenta de novo na próxima abertura
  }
  d.receitas = []; gravarLocal(d);
  return true;
}

/** Orçamentos ficam à parte: se a tabela ainda não existe no banco, o resto do site segue funcionando. */
export async function carregarOrcamentos() {
  if (modoLocal) return { orcamentos: lerLocal().orcamentos || [], semOrcamentos: false };
  const { data, error } = await comPrazo(sb.from('orcamentos').select('*').order('criado_em'));
  if (error) {
    if (['42P01', 'PGRST205'].includes(error.code)) return { orcamentos: [], semOrcamentos: true };
    throw traduzErro(error);
  }
  return { orcamentos: data.map((o) => ({ ...o, valor: Number(o.valor) })), semOrcamentos: false };
}

/** Clientes, agenda, pacotes e cardápios. Mesmo cuidado: sem as tabelas, o resto do site segue funcionando. */
export async function carregarTrabalhos() {
  const nomes = ['clientes', 'pacotes', 'trabalhos', 'cardapios'];
  if (modoLocal) { const d = lerLocal(); return { ...Object.fromEntries(nomes.map((n) => [n, d[n]])), semTrabalhos: false }; }
  const rs = await comPrazo(Promise.all(nomes.map((n) => sb.from(n).select('*').order('criado_em'))));
  if (rs.some((r) => ['42P01', 'PGRST205'].includes(r.error?.code))) return { clientes: [], pacotes: [], trabalhos: [], cardapios: [], semTrabalhos: true };
  for (const r of rs) if (r.error) throw traduzErro(r.error);
  const [clientes, pacotes, trabalhos, cardapios] = rs.map((r) => r.data);
  return { clientes, cardapios, semTrabalhos: false, pacotes: pacotes.map((p) => ({ ...p, valor: p.valor == null ? null : Number(p.valor) })),
    trabalhos: trabalhos.map((t) => ({ ...t, hora_chegada: t.hora_chegada?.slice(0, 5) || null, hora_servir: t.hora_servir?.slice(0, 5) || null })) };
}
/** Posts, pedidos e situação da conexão com o Instagram. Sem o banco/instagram.sql, o resto do site segue funcionando. */
export async function carregarInstagram() {
  const vazio = { posts: [], pedidos: [], instagram: null };
  if (modoLocal) { const d = lerLocal(); return { posts: d.instagram_posts, pedidos: d.pedidos, instagram: d.instagram || null, semInstagram: false }; }
  const rs = await comPrazo(Promise.all([
    sb.from('instagram_posts').select('*').order('publicado_em', { ascending: false }),
    sb.from('pedidos').select('*').order('criado_em', { ascending: false }),
    sb.rpc('situacao_instagram'),
  ]));
  if (rs.some((r) => ['42P01', 'PGRST205', 'PGRST202'].includes(r.error?.code))) return { ...vazio, semInstagram: true };
  for (const r of rs) if (r.error) throw traduzErro(r.error);
  return { posts: rs[0].data, pedidos: rs[1].data, instagram: rs[2].data, semInstagram: false };
}
/** Conectar, atualizar e desconectar acontecem dentro do banco: o código de acesso não volta para o site. */
export async function acaoInstagram(funcao, corpo = {}) {
  if (modoLocal) throw new Error('O Instagram só conecta com o banco online.');
  const { data, error } = await comPrazo(sb.rpc(funcao, corpo), 25000, 'O Instagram demorou para responder. Tente de novo em alguns minutos.');
  if (error?.code === 'PGRST202') throw new Error('O banco está desatualizado. O André precisa rodar de novo o arquivo banco/instagram.sql no Supabase.');
  if (error) throw traduzErro(error);
  return data;
}
export async function esconderPost(id, oculto) {
  if (modoLocal) return salvar('instagram_posts', { id, oculto });
  const { error } = await sb.from('instagram_posts').update({ oculto }).eq('id', id);
  if (error) throw traduzErro(error);
}

// ---------- gravação ----------
export async function salvar(tabela, registro) {
  const agora = new Date().toISOString();
  if (ehLocal(tabela)) {
    const d = lerLocal();
    const lista = d[tabela];
    if (registro.id) {
      const i = lista.findIndex((x) => x.id === registro.id);
      const novo = { ...lista[i], ...registro, atualizado_em: agora };
      if (i >= 0) lista[i] = novo; else lista.push(novo);
      gravarLocal(d); return novo;
    }
    const novo = { ...registro, id: uid(), criado_em: agora, criado_por: 'modo local' };
    if (tabela === 'orcamentos') novo.numero = Math.max(0, ...lista.map((x) => x.numero || 0)) + 1; // no banco, a numeração é automática
    lista.push(novo); gravarLocal(d); return novo;
  }
  const r = { ...registro };
  if (r.id) {
    r.atualizado_em = agora;
    const { data, error } = await sb.from(tabela).update(r).eq('id', r.id).select().single();
    if (error) throw traduzErro(error);
    return data;
  }
  delete r.id;
  const { data, error } = await sb.from(tabela).insert(r).select().single();
  if (error) throw traduzErro(error);
  return data;
}

export async function salvarVarios(tabela, registros) {
  if (!registros.length) return;
  if (modoLocal) { for (const r of registros) await salvar(tabela, r); return; }
  const { error } = await sb.from(tabela).insert(registros);
  if (error) throw traduzErro(error);
}

export async function excluir(tabela, id) {
  if (ehLocal(tabela)) {
    const d = lerLocal(); d[tabela] = d[tabela].filter((x) => x.id !== id); gravarLocal(d); return;
  }
  const { error } = await sb.from(tabela).delete().eq('id', id);
  if (error) throw traduzErro(error);
}

export async function salvarConfig(cfg) {
  if (modoLocal) { const d = lerLocal(); d.configuracao = cfg; gravarLocal(d); return; }
  const { error } = await sb.from('configuracao').upsert({ id: 1, dados: cfg, atualizado_em: new Date().toISOString() });
  if (error) throw traduzErro(error);
}
