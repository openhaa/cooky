// Acesso das páginas públicas (sem login): só chama as funções liberadas no banco.
const cfg = window.CONFIG_SITE || {};
const local = !cfg.supabaseUrl || !cfg.supabaseAnonKey;
const CHAVE = 'horas-lenita-v1';
export const el = (tag, props = {}, ...filhos) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) if (k in e) e[k] = v; else e.setAttribute(k, v); e.append(...filhos.filter((x) => x != null && x !== '')); return e; };
export async function chama(funcao, corpo = {}) {
  if (local) return modoLocal(funcao, corpo);
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(`${cfg.supabaseUrl}/rest/v1/rpc/${funcao}`, { method: 'POST', signal: ctl.signal, headers: { apikey: cfg.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(j?.code === 'P0001' ? j.message : 'Não foi possível carregar agora. Tente de novo em alguns minutos.');
    return j;
  } catch (e) { throw e.name === 'AbortError' || e instanceof TypeError ? new Error('Sem conexão. Verifique a internet e tente de novo.') : e; } finally { clearTimeout(t); }
}
// Só para testes no aparelho, sem banco.
function modoLocal(funcao, { p_token, p_resposta, p_pedido }) {
  const d = JSON.parse(localStorage.getItem(CHAVE) || '{}');
  if (funcao === 'pagina_chef') { const p = d.configuracao?.pagina; return p?.publicada ? { ...p, pedidos: true, posts: (d.instagram_posts || []).filter((x) => !x.oculto) } : null; }
  if (funcao === 'pedir_orcamento') {
    const { nome, whatsapp, tipo, data, pessoas, cidade, alergias, mensagem } = p_pedido;
    d.pedidos = [{ id: String(Date.now()), nome, whatsapp, tipo, data_evento: data || null, pessoas: Number(pessoas) || null, dados: { cidade, alergias, mensagem }, status: 'novo', criado_em: new Date().toISOString() }, ...(d.pedidos || [])];
    localStorage.setItem(CHAVE, JSON.stringify(d)); return true;
  }
  const c = (d.cardapios || []).find((x) => x.token === p_token && x.status !== 'cancelado');
  if (funcao === 'ver_cardapio') return c || null;
  if (c?.status !== 'enviado') throw new Error('Este link já foi respondido ou não vale mais.');
  Object.assign(c, { status: 'respondido', resposta: p_resposta, respondido_em: new Date().toISOString() });
  localStorage.setItem(CHAVE, JSON.stringify(d)); return true;
}
