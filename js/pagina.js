// Edição da página pública da Chef (chef.html).
import { campo as campoBase, area as areaBase, semTabelas } from './clientes.js';

let X, fotos = null;
const MAX_FOTOS = 12;
export const prepararPagina = (u) => { X = u; };
const pagina = () => X.E.config.pagina || {};
const endereco = () => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}chef.html`;

export function telaPagina() {
  if (X.E.semTrabalhos) return semTabelas('Página da Chef');
  const p = pagina(), campo = (...a) => campoBase(X.esc, ...a), area = (...a) => areaBase(X.esc, ...a);
  return `<div class="linha" style="margin-bottom:6px"><h1>Página da Chef</h1><span class="selo ${p.publicada ? 'ok' : ''}">${p.publicada ? 'no ar' : 'fora do ar'}</span></div>
    <p class="fraco" style="margin:0 0 14px">Uma página aberta para mandar a novos clientes. Tudo o que estiver aqui fica visível para qualquer pessoa.</p>
    <section class="cartao pilha"><div class="botoes"><button class="btn ${p.publicada ? '' : 'primario'}" id="publicar">${p.publicada ? 'Tirar do ar' : 'Colocar no ar'}</button>
      ${p.publicada ? '<button class="btn" id="copiarPagina">Copiar endereço</button>' : ''}${p.publicada ? `<a class="btn fantasma" target="_blank" rel="noopener" href="${X.esc(endereco())}">Abrir página</a>` : ''}</div>${p.publicada ? `<p class="fraco" style="margin:0">${X.esc(endereco())}</p>` : ''}</section>
    <form id="fpag"><section class="cartao pilha"><h2>Textos</h2>
      ${area('Apresentação', 'apresentacao', p.apresentacao, 'Quem é a Chef, formação e estilo de cozinha')}
      ${area('O que ela faz, um por linha', 'servicos', p.servicos, 'Almoços e jantares em casa\nMarmitas para empresas')}
      ${campo('Onde atende', 'regiao', p.regiao, { extra: 'placeholder="Ex.: Itu e região"' })}
      <div class="grade-2">${campo('WhatsApp para contato', 'whatsapp', p.whatsapp, { tipo: 'tel', dica: 'Fica público.' })}${campo('Instagram', 'instagram', p.instagram, { extra: 'placeholder="@perfil"' })}</div></section>
      <section class="cartao pilha"><h2>Cardápios</h2>${area('Um título por bloco, com os pratos embaixo e uma linha vazia entre os blocos', 'cardapios', textoCardapios(p.cardapios), 'Almoço de domingo\nSalada de folhas com figo\nCordeiro assado')}
      </section><button class="btn primario largo" style="margin-bottom:14px">Salvar textos</button></form>
    <section class="cartao pilha"><div class="linha"><h2>Fotos</h2><label class="btn pequeno">Adicionar fotos<input type="file" id="arqFotos" accept="image/*" multiple hidden></label></div>
      <p class="fraco" style="margin:0">Até ${MAX_FOTOS}. O Cooky diminui o tamanho e tira a localização das fotos.</p><div id="fotos" class="trab-fotos">${fotos ? desenhaFotos() : '<span class="fraco">Carregando…</span>'}</div></section>`;
}
const textoCardapios = (l) => (l || []).map((c) => [c.nome, ...c.itens].join('\n')).join('\n\n');
const leCardapios = (s) => s.replace(/\r/g, '').split(/\n\s*\n+/).map((b) => b.split('\n').map((x) => x.trim()).filter(Boolean)).filter((b) => b.length).map(([nome, ...itens]) => ({ nome, itens }));
const desenhaFotos = () => (fotos.length ? fotos.map((f) => `<figure><img src="${X.esc(f.imagem)}" alt="${X.esc(f.legenda || 'Foto sem legenda')}"><figcaption><button type="button" class="btn pequeno" data-legenda="${X.esc(f.id)}">Legenda</button><button type="button" class="btn pequeno fantasma perigo" data-apagar="${X.esc(f.id)}">Tirar</button></figcaption></figure>`).join('') : '<span class="fraco">Nenhuma foto ainda.</span>');

/** Redesenhar no canvas reduz o arquivo e descarta os metadados (inclusive o GPS). */
async function reduz(arq) {
  const url = URL.createObjectURL(arq);
  try {
    const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error(`Não consegui abrir ${arq.name}.`)); i.src = url; });
    for (const [lado, q] of [[1280, 0.82], [1100, 0.7], [800, 0.6]]) {
      const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q); if (d.length < 700000) return d;
    }
    throw new Error(`${arq.name} é grande demais.`);
  } finally { URL.revokeObjectURL(url); }
}

export function ligarPagina() {
  if (X.E.semTrabalhos) return;
  const { $, D, tenta, aviso } = X;
  const grava = (muda, msg) => tenta(async () => { const c = structuredClone(X.E.config); c.pagina = { ...(c.pagina || {}), ...muda }; await D.salvarConfig(c); await X.recarregar(); X.render(); }, msg);
  const lerForm = () => { const v = Object.fromEntries(new FormData($('#fpag'))); return { ...Object.fromEntries(['apresentacao', 'servicos', 'regiao', 'whatsapp', 'instagram'].map((k) => [k, v[k].trim()])), cardapios: leCardapios(v.cardapios) }; };
  $('#fpag').onsubmit = (ev) => { ev.preventDefault(); grava(lerForm(), 'Página salva'); };
  $('#publicar').onclick = async () => {
    const v = lerForm();
    if (pagina().publicada) return grava({ ...v, publicada: false }, 'Página fora do ar');
    if (!v.apresentacao) return aviso('Escreva a apresentação antes de colocar no ar.', true);
    if (await X.confirmar('Colocar no ar?', 'Textos, fotos e o WhatsApp informado ficam visíveis para qualquer pessoa com o endereço.', 'Colocar no ar')) grava({ ...v, publicada: true }, 'Página no ar');
  };
  const cp = $('#copiarPagina'); if (cp) cp.onclick = () => X.copiar(endereco());
  const recarregaFotos = async () => { fotos = await D.carregarFotos(); const el = $('#fotos'); if (el) { el.innerHTML = desenhaFotos(); ligaFotos(); } };
  const ligaFotos = () => {
    X.app.querySelectorAll('[data-apagar]').forEach((b) => { b.onclick = async () => { if (await X.confirmar('Tirar esta foto?', 'Ela sai da página.', 'Tirar', true)) tenta(async () => { await D.excluir('fotos_pagina', b.dataset.apagar); await recarregaFotos(); }, 'Foto tirada'); }; });
    X.app.querySelectorAll('[data-legenda]').forEach((b) => { b.onclick = () => { const f = fotos.find((x) => x.id === b.dataset.legenda);
      X.abrirDialogo(`<h2>Legenda</h2><form id="fleg" class="pilha">${campoBase(X.esc, 'O que aparece na foto', 'legenda', f.legenda)}<div class="acoes"><button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
        $('#cancelar', dl).onclick = X.fecharDialogo; $('#fleg', dl).onsubmit = (ev) => { ev.preventDefault(); tenta(async () => { await D.salvar('fotos_pagina', { id: f.id, legenda: ev.target.legenda.value.trim() }); X.fecharDialogo(); await recarregaFotos(); }, 'Legenda salva'); }; }); }; });
  };
  if (fotos) ligaFotos(); else recarregaFotos().catch((e) => { console.error(e); $('#fotos').textContent = e.message; });
  $('#arqFotos').onchange = (ev) => tenta(async () => {
    const vagas = MAX_FOTOS - (fotos?.length || 0), arqs = [...ev.target.files]; ev.target.value = '';
    if (arqs.length > vagas) throw new Error(vagas > 0 ? `Cabem só mais ${vagas} fotos.` : `Já são ${MAX_FOTOS} fotos. Tire alguma antes.`);
    aviso('Enviando fotos…');
    for (const [i, a] of arqs.entries()) await D.salvar('fotos_pagina', { ordem: Date.now() + i, legenda: '', imagem: await reduz(a) });
    await recarregaFotos();
  }, 'Fotos salvas').catch(() => recarregaFotos());
}
