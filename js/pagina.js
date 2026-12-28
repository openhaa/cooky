// Tela Instagram: pedidos que chegaram, o que postar, vitrine pública (chef.html) e conexão com a conta.
import * as R from './regras.js';
import * as K from './cozinha.js';
import { TIPOS } from './precificacao.js';
import { telefoneWhats } from './nota-orcamento.js';
import { campo as campoBase, area as areaBase } from './clientes.js';
import { orcamentoDoPedido } from './orcamentos.js';
import { abrirNaAba } from './agenda.js';
import { ideiasDePost } from './ideias-post.js';
import { telaPost, ligarPost } from './post.js';

let X;
export const prepararPagina = (u) => { X = u; };
const pagina = () => X.E.config.pagina || {};
const endereco = () => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}chef.html`;
const novos = () => (X.E.pedidos || []).filter((p) => p.status === 'novo');
const ideias = () => ideiasDePost({ hoje: R.hojeLocal(), trabalhos: X.E.trabalhos, posts: X.E.posts, feitas: X.E.config.postsFeitos || [], regiao: pagina().regiao });
const quando = (s) => new Date(s).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });

/** Avisos da tela Início: pedidos sempre; ideia de post só a mais urgente, e só se ela usa esta função. */
export function avisosInstagram() {
  if (!X || X.E.semInstagram) return '';
  const n = novos(), usa = !(X.E.config.menuOcultas || []).includes('pagina') && (X.E.instagram || pagina().publicada);
  const i = usa ? ideias()[0] : null;
  return `${n.length ? `<div class="faixa alerta"><a href="#pagina">${n.length === 1 ? `Novo pedido de orçamento de ${X.esc(n[0].nome)}` : `${n.length} pedidos de orçamento novos`}</a></div>` : ''}${i ? `<div class="faixa info">Para postar hoje: <a href="#pagina">${X.esc(i.titulo)}</a></div>` : ''}`;
}

export function telaPagina(arg) {
  if (arg?.startsWith('post-')) return telaIdeia(arg.slice(5));
  const p = pagina();
  return `<div class="linha" style="margin-bottom:12px"><h1>Instagram</h1>${X.E.instagram ? `<span class="selo ok">@${X.esc(X.E.instagram.usuario)}</span>` : ''}</div>
    ${X.E.semInstagram ? '<div class="faixa alerta">Falta preparar o banco para esta parte. O André precisa rodar o arquivo <b>banco/instagram.sql</b> uma vez no Supabase. As ideias de post já funcionam.</div>' : ''}
    ${blocoPedidos()}${blocoIdeias()}${blocoVitrine(p)}${blocoTextos(p)}${X.E.semInstagram ? '' : blocoConexao()}`;
}

// ---------- pedidos ----------
function blocoPedidos() {
  const l = novos(), antigos = (X.E.pedidos || []).filter((p) => p.status !== 'novo').slice(0, 20);
  if (!l.length && !antigos.length) return '';
  const resumo = (p) => [TIPOS[p.tipo]?.nome, p.data_evento ? R.dataBR(p.data_evento) : 'sem data', p.pessoas ? `${p.pessoas} pessoas` : '', p.dados?.cidade].filter(Boolean).join(' · ');
  return `<section class="cartao" id="pedidos"><h2>Pedidos de orçamento</h2>${l.length ? l.map((p) => { const tel = telefoneWhats(p.whatsapp); return `<article class="pedido"><b>${X.esc(p.nome)}</b> <small class="fraco">${quando(p.criado_em)}</small>
      <p class="mudo">${X.esc(resumo(p))}</p>${p.dados?.alergias ? `<p><span class="selo alerta">alergias ou restrições</span> ${X.esc(p.dados.alergias)}</p>` : ''}${p.dados?.mensagem ? `<p>“${X.esc(p.dados.mensagem)}”</p>` : ''}
      <div class="botoes"><button class="btn primario pequeno" data-orcar="${X.esc(p.id)}">Fazer orçamento</button>${tel ? `<a class="btn pequeno" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(`Olá, ${p.nome.split(/\s+/)[0]}! Aqui é a Chef Lenita. Recebi o seu pedido de orçamento.`)}">WhatsApp</a>` : ''}<button class="btn pequeno fantasma" data-arquivar="${X.esc(p.id)}">Arquivar</button></div></article>`; }).join('') : '<p class="fraco" style="margin:6px 0 0">Nenhum pedido novo.</p>'}
    ${antigos.length ? `<details><summary>Já vistos (${antigos.length})</summary><ul class="lista">${antigos.map((p) => `<li style="grid-template-columns:1fr auto"><div class="det"><div>${X.esc(p.nome)}</div><div class="o">${X.esc(resumo(p))}</div></div><div class="botoes">${p.orcamento_id ? `<a class="btn pequeno" href="#orcamentos/${X.esc(p.orcamento_id)}">Orçamento</a>` : ''}<button class="btn pequeno fantasma perigo" data-apagar-pedido="${X.esc(p.id)}">Apagar</button></div></li>`).join('')}</ul></details>` : ''}</section>`;
}
/** Leva o pedido para a ficha do cliente (sem apagar nada que já esteja lá) e abre o orçamento. */
async function orcar(p) {
  const { D, tenta } = X, dig = (s) => String(s || '').replace(/\D/g, '').slice(-10), al = p.dados?.alergias?.trim() || '';
  if (!X.E.semTrabalhos) await tenta(async () => {
    const c = X.E.clientes.find((x) => dig(x.dados?.whatsapp) === dig(p.whatsapp));
    if (!c) await D.salvar('clientes', { nome: X.E.clientes.some((x) => K.normaliza(x.nome) === K.normaliza(p.nome)) ? `${p.nome} (${p.whatsapp.slice(-4)})` : p.nome, dados: { alergias: [], restricoes: [], equipamentos: [], whatsapp: p.whatsapp, municipio: p.dados?.cidade || '', alergiasOutras: al } });
    else if (al && !K.normaliza(c.dados?.alergiasOutras).includes(K.normaliza(al))) await D.salvar('clientes', { id: c.id, dados: { ...c.dados, alergiasOutras: [c.dados?.alergiasOutras, al].filter(Boolean).join(', ') } });
    await X.recarregar();
  });
  const c = X.E.clientes.find((x) => dig(x.dados?.whatsapp) === dig(p.whatsapp));
  orcamentoDoPedido(c ? { ...p, nome: c.nome } : p);
}

// ---------- o que postar ----------
function blocoIdeias() {
  const l = ideias(); if (!l.length) return '';
  return `<section class="cartao" id="ideias"><h2>O que postar</h2>${l.map((i) => `<article class="pedido"><b>${X.esc(i.titulo)}</b><p class="mudo">${X.esc(i.porque)}</p>
    <div class="botoes"><button class="btn primario pequeno" data-fazer="${X.esc(i.id)}">Montar o post</button><button class="btn pequeno fantasma" data-feito="${X.esc(i.id)}">Já postei</button></div></article>`).join('')}</section>`;
}
function telaIdeia(id) {
  const i = ideias().find((x) => x.id === id);
  const voltar = '<a href="#pagina" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Instagram</a>';
  return i ? `${voltar}<h1 style="margin-bottom:6px">${X.esc(i.titulo)}</h1><p class="mudo" style="margin:0 0 14px">${X.esc(i.porque)}</p>${telaPost(X, { chave: i.id, legenda: i.legenda })}` : `${voltar}<div class="vazio">Esta ideia já passou. Veja as de hoje na tela Instagram.</div>`;
}

// ---------- vitrine ----------
const textoCardapios = (l) => (l || []).map((c) => [c.nome, ...c.itens].join('\n')).join('\n\n');
const leCardapios = (s) => s.replace(/\r/g, '').split(/\n\s*\n+/).map((b) => b.split('\n').map((x) => x.trim()).filter(Boolean)).filter((b) => b.length).map(([nome, ...itens]) => ({ nome, itens }));
function blocoVitrine(p) {
  const posts = X.E.posts || [], fora = posts.filter((x) => x.oculto).length;
  return `<section class="cartao pilha" id="vitrine"><div class="linha"><h2>Vitrine</h2><span class="selo ${p.publicada ? 'ok' : ''}">${p.publicada ? 'no ar' : 'fora do ar'}</span></div>
    <p class="fraco" style="margin:0">A página que o cliente abre pelo seu perfil. Ela mostra seus posts sozinha e recebe pedidos de orçamento.</p>
    <div class="botoes"><button class="btn ${p.publicada ? 'fantasma' : 'primario'}" id="publicar">${p.publicada ? 'Tirar do ar' : 'Colocar no ar'}</button>
      ${p.publicada ? `<button class="btn primario" id="copiarPagina">Copiar endereço</button><a class="btn" target="_blank" rel="noopener" href="${X.esc(endereco())}">Ver como o cliente</a>` : ''}</div>
    ${p.publicada ? '<p class="fraco" style="margin:0">Para pôr no perfil: copie o endereço, abra o Instagram, toque em Editar perfil, depois em Links, e troque o link do WhatsApp por este.</p>' : ''}
    ${posts.length ? `<details><summary>Escolher o que aparece (${posts.length - fora} de ${posts.length})</summary><p class="fraco">Toque em um post para tirar da vitrine ou pôr de volta. No Instagram, nada muda.</p>
      <div class="insta-grade">${posts.map((x) => `<button type="button" data-oculta="${X.esc(x.id)}" aria-pressed="${!x.oculto}" aria-label="${X.esc(x.legenda.slice(0, 80) || 'Post sem legenda')}">${x.imagem ? `<img src="${X.esc(x.imagem)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<small>${X.esc(x.legenda.slice(0, 60))}</small>`}</button>`).join('')}</div></details>` : ''}</section>`;
}
function blocoTextos(p) {
  const campo = (...a) => campoBase(X.esc, ...a), area = (...a) => areaBase(X.esc, ...a);
  return `<form id="fpag"><section class="cartao pilha"><h2>Textos da vitrine</h2>
      ${area('Apresentação', 'apresentacao', p.apresentacao, 'Quem é a Chef, formação e estilo de cozinha')}
      ${area('O que ela faz, um por linha', 'servicos', p.servicos, 'Almoços e jantares em casa\nMarmitas para empresas')}
      ${campo('Onde atende', 'regiao', p.regiao, { extra: 'placeholder="Ex.: Itu e região"' })}
      <div class="grade-2">${campo('WhatsApp para contato', 'whatsapp', p.whatsapp, { tipo: 'tel', dica: 'Fica público.' })}${campo('Instagram', 'instagram', p.instagram || (X.E.instagram ? '@' + X.E.instagram.usuario : ''), { extra: 'placeholder="@perfil"' })}</div>
      ${area('Cardápios: título, pratos embaixo e uma linha vazia entre eles', 'cardapios', textoCardapios(p.cardapios), 'Almoço de domingo\nSalada de folhas com figo\nCordeiro assado')}
      <button class="btn primario largo">Salvar textos</button></section></form>`;
}

// ---------- conexão ----------
function blocoConexao() {
  const i = X.E.instagram, passos = `<ol class="passos">
      <li>Abra <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener">developers.facebook.com/apps</a> no computador e entre com uma conta do Facebook.</li>
      <li>Toque em <b>Create App</b>. Em caso de uso, escolha <b>Other</b>, depois o tipo <b>Business</b>, e dê o nome Cooky.</li>
      <li>Na lista de produtos, em <b>Instagram</b>, toque em <b>Set up</b>.</li>
      <li>No menu, abra <b>Instagram &gt; API setup with Instagram login</b>, adicione a conta da Chef e entre com ela.</li>
      <li>Ao lado da conta, toque em <b>Generate token</b>, copie o código e cole aqui.</li></ol>
      <p class="fraco">A conta precisa ser profissional e pública. O código dá acesso à conta: não mande por mensagem. Ele fica guardado só no banco.</p>`;
  const form = `<form id="ftoken" class="pilha" autocomplete="off"><label class="campo"><span>Código de acesso</span><input type="password" name="token" autocomplete="off" required></label><button class="btn primario">Conectar</button></form>`;
  if (!i) return `<section class="cartao pilha" id="conexao"><h2>Conectar o Instagram</h2><p class="fraco" style="margin:0">Feito uma vez só, pelo André. Depois os posts aparecem na vitrine sozinhos.</p><details><summary>Passo a passo</summary>${passos}</details>${form}</section>`;
  const vencido = i.vence_em < new Date().toISOString();
  return `<section class="cartao pilha" id="conexao"><h2>Conexão</h2>${i.erro || vencido ? `<div class="faixa alerta" style="margin:0">${X.esc(vencido ? 'O acesso venceu. Gere um código novo e conecte outra vez.' : i.erro)}</div>` : ''}
    <p class="fraco" style="margin:0">${i.sincronizado_em ? `Posts atualizados em ${quando(i.sincronizado_em)}.` : 'Ainda não buscou os posts.'} O cooky busca os novos a cada 6 horas.</p>
    <div class="botoes"><button class="btn" id="atualizarInsta">Buscar agora</button></div>
    <details><summary>Trocar ou desligar a conexão</summary>${passos}${form}<div class="botoes" style="margin-top:12px"><button class="btn perigo fantasma" id="desligarInsta">Desligar o Instagram</button></div></details></section>`;
}

export function ligarPagina(arg) {
  const { $, D, app, tenta, aviso } = X;
  if (arg?.startsWith('post-')) { const i = ideias().find((x) => x.id === arg.slice(5)); if (i) ligarPost(X, { chave: i.id, legenda: i.legenda }); return; }
  const refaz = async () => { await X.recarregar(); X.render(); };
  const grava = (muda, msg) => tenta(async () => { await X.recarregar(); const c = structuredClone(X.E.config); muda(c); await D.salvarConfig(c); await refaz(); }, msg);
  const cada = (attr, fn) => app.querySelectorAll(`[data-${attr}]`).forEach((b) => { b.onclick = () => fn(b.getAttribute(`data-${attr}`), b); });

  cada('orcar', async (id, b) => { b.disabled = true; try { await orcar(X.E.pedidos.find((p) => p.id === id)); } catch { b.disabled = false; } });
  cada('arquivar', (id) => tenta(async () => { await D.salvar('pedidos', { id, status: 'arquivado' }); await refaz(); }, 'Pedido arquivado'));
  cada('apagar-pedido', async (id) => { if (await X.confirmar('Apagar pedido?', 'Os dados que a pessoa mandou somem. A ficha e o orçamento continuam.', 'Apagar', true)) tenta(async () => { await D.excluir('pedidos', id); await refaz(); }, 'Pedido apagado'); });
  cada('fazer', (id) => { const i = ideias().find((x) => x.id === id); if (i.trabalho) abrirNaAba(i.trabalho, 'post'); else location.hash = '#pagina/post-' + id; });
  cada('feito', (id) => grava((c) => { c.postsFeitos = [...(c.postsFeitos || []), id].slice(-60); }, 'Anotado'));
  cada('oculta', (id, b) => { const p = X.E.posts.find((x) => x.id === id), oculto = !p.oculto; tenta(async () => { await D.esconderPost(id, oculto); p.oculto = oculto; b.setAttribute('aria-pressed', !oculto); }, oculto ? 'Fora da vitrine' : 'De volta à vitrine').catch(() => {}); });

  const lerForm = () => { const v = Object.fromEntries(new FormData($('#fpag'))); return { ...Object.fromEntries(['apresentacao', 'servicos', 'regiao', 'whatsapp', 'instagram'].map((k) => [k, v[k].trim()])), cardapios: leCardapios(v.cardapios) }; };
  const salvaPagina = (mud, msg) => grava((c) => { c.pagina = { ...(c.pagina || {}), ...mud }; }, msg);
  $('#fpag').onsubmit = (ev) => { ev.preventDefault(); salvaPagina(lerForm(), 'Textos salvos'); };
  $('#publicar').onclick = async () => {
    const v = lerForm();
    if (pagina().publicada) return salvaPagina({ ...v, publicada: false }, 'Vitrine fora do ar');
    if (!v.apresentacao) return aviso('Escreva a apresentação, mais abaixo, antes de colocar no ar.', true);
    if (await X.confirmar('Colocar no ar?', 'Textos, posts e o WhatsApp informado ficam visíveis para qualquer pessoa com o endereço.', 'Colocar no ar')) salvaPagina({ ...v, publicada: true }, 'Vitrine no ar');
  };
  const cp = $('#copiarPagina'); if (cp) cp.onclick = () => X.copiar(endereco());
  const ft = $('#ftoken'); if (ft) ft.onsubmit = async (ev) => { ev.preventDefault(); const b = ft.querySelector('button'); b.disabled = true; aviso('Falando com o Instagram…');
    try { await tenta(async () => { await D.acaoInstagram('conectar_instagram', { p_token: ft.token.value }); await refaz(); }, 'Instagram conectado'); } catch { b.disabled = false; } };
  const at = $('#atualizarInsta'); if (at) at.onclick = async () => { at.disabled = true; aviso('Buscando os posts…'); try { await tenta(async () => { const r = await D.acaoInstagram('atualizar_instagram'); await refaz(); aviso(r?.erro || 'Posts atualizados', !!r?.erro); }); } catch { at.disabled = false; } };
  const de = $('#desligarInsta'); if (de) de.onclick = async () => { if (await X.confirmar('Desligar o Instagram?', 'Os posts saem da vitrine. A conta e os posts no Instagram não mudam.', 'Desligar', true)) tenta(async () => { await D.acaoInstagram('desconectar_instagram'); await refaz(); }, 'Instagram desligado'); };
}
