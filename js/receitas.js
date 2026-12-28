// Tela do livro de receitas: ideias de pratos por refeição, favoritos, anotações e pratos próprios.
import * as L from './pratos.js';

const ic = (d, cheio = false) => `<svg viewBox="0 0 24 24" fill="${cheio ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const CORACAO = '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>';
const DADO = ic('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 8.5h.01M15.5 15.5h.01M12 12h.01"/>');
const MAIS = ic('<path d="M12 5v14M5 12h14"/>');
export const ICONE_RECEITAS = ic('<path d="M12 6.5C10 5 7 4.5 3.5 5v13.5c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5z"/><path d="M12 6.5V20"/>');

const NOMES = new Map([...L.REFEICOES, ...L.OCASIOES, ...L.RESTRICOES, ...L.PROTEINAS]);

export function criaReceitas({ E, D, R, esc, tenta, abrirDialogo, fecharDialogo, confirmar, render }) {
  const app = document.getElementById('app');
  const f = { refeicao: null, ocasiao: '', restricoes: [], proteina: '', busca: '', favoritos: false, proprios: false };
  let sorteados = null; // chaves dos pratos sorteados, ou null para a lista completa
  let aberto = false;   // painel de filtros

  const livro = () => L.montaLivro(E.receitas || []);
  const achar = (chave) => livro().find((p) => p.chave === chave);
  const chip = (attr, valor, nome, ativo) => `<button type="button" class="chip" ${attr}="${esc(valor)}" aria-pressed="${ativo}">${esc(nome)}</button>`;
  const opcoes = (lista, atual, vazio) => `<option value="">${vazio}</option>${lista.map(([k, n]) => `<option value="${k}" ${k === atual ? 'selected' : ''}>${n}</option>`).join('')}`;
  const nFiltros = () => [f.ocasiao, f.proteina, ...f.restricoes].filter(Boolean).length;

  function cartaoPrato(p) {
    const selos = [p.proprio ? '<span class="selo ok">prato meu</span>' : '',
      ...L.RESTRICOES.filter(([k]) => p.marcas.includes(k) && !(k === 'veg' && p.marcas.includes('vegano'))).map(([, n]) => `<span class="selo lilas">${n.toLowerCase()}</span>`)].join('');
    return `<article class="cartao prato">
      <button type="button" class="abrir" data-prato="${esc(p.chave)}">
        <b class="nome">${esc(p.nome)}</b><span class="ideia">${esc(p.ideia)}</span>
        ${p.anotacao ? `<span class="nota">Anotação: ${esc(p.anotacao)}</span>` : ''}
        ${selos ? `<span class="selos">${selos}</span>` : ''}
      </button>
      <button type="button" class="favorito" data-favorito="${esc(p.chave)}" aria-pressed="${p.favorito}" aria-label="Favorito: ${esc(p.nome)}">${ic(CORACAO, p.favorito)}</button>
    </article>`;
  }
  function resultados() {
    const todos = L.filtraPratos(livro(), f);
    const mostrar = sorteados ? sorteados.map(achar).filter(Boolean) : todos;
    const conta = sorteados ? 'Sugestões sorteadas' : `${todos.length} ${todos.length === 1 ? 'ideia' : 'ideias'}`;
    return `<div class="linha contagem"><span class="mudo" role="status">${conta}</span>
        <span class="botoes">${sorteados ? '<button type="button" class="btn pequeno fantasma" id="verTodas">Ver todas</button>' : ''}
        <button type="button" class="btn pequeno" id="sortear" ${todos.length ? '' : 'disabled'}>${DADO}${sorteados ? 'Sortear de novo' : 'Sortear 3 ideias'}</button></span></div>
      ${mostrar.length ? `<div class="pratos">${mostrar.map(cartaoPrato).join('')}</div>`
        : `<div class="cartao vazio">Nenhum prato com esses filtros.<br><button type="button" class="btn pequeno" id="limpar" style="margin-top:12px">Limpar filtros</button></div>`}`;
  }

  function tela() {
    if (f.refeicao === null) f.refeicao = L.refeicaoDaHora(R.agoraHHMM());
    return `
      <h1>Livro de receitas</h1>
      <p class="mudo" style="margin:4px 0 14px">Ideias de pratos para cada refeição.</p>
      <div class="chips rolagem" role="group" aria-label="Refeição">${chip('data-refeicao', '', 'Todas', !f.refeicao)}${L.REFEICOES.map(([k, n]) => chip('data-refeicao', k, n, f.refeicao === k)).join('')}</div>
      <input type="search" id="buscaPrato" placeholder="Buscar prato ou ingrediente" aria-label="Buscar prato ou ingrediente" value="${esc(f.busca)}" autocomplete="off">
      <div class="chips" style="margin:10px 0">
        ${chip('data-alterna', 'favoritos', 'Favoritos', f.favoritos)}${chip('data-alterna', 'proprios', 'Meus pratos', f.proprios)}
        <button type="button" class="chip" id="abreFiltros" aria-expanded="${aberto}" aria-controls="filtros">Filtros${nFiltros() ? ` (${nFiltros()})` : ''}</button>
      </div>
      <section class="cartao pilha" id="filtros" ${aberto ? '' : 'hidden'}>
        <div class="grade-2">
          <label class="campo"><span>Ocasião</span><select id="fOcasiao">${opcoes(L.OCASIOES, f.ocasiao, 'Todas')}</select></label>
          <label class="campo"><span>Proteína</span><select id="fProteina">${opcoes(L.PROTEINAS, f.proteina, 'Todas')}</select></label>
        </div>
        <div class="chips" role="group" aria-label="Restrições">${L.RESTRICOES.map(([k, n]) => chip('data-restricao', k, n, f.restricoes.includes(k))).join('')}</div>
        <p class="fraco" style="margin:0">As restrições consideram os ingredientes principais. Com cliente alérgico, confira os rótulos.</p>
      </section>
      <div id="listaPratos">${resultados()}</div>
      <button class="fab" id="novoPrato" aria-label="Adicionar prato meu">${MAIS}</button>`;
  }

  function atualiza() { app.querySelector('#listaPratos').innerHTML = resultados(); ligarLista(); }
  function mudou() { sorteados = null; render(); }

  function ligarLista() {
    const $ = (s) => app.querySelector(s);
    app.querySelectorAll('[data-prato]').forEach((b) => { b.onclick = () => detalhe(b.dataset.prato); });
    app.querySelectorAll('[data-favorito]').forEach((b) => { b.onclick = () => favoritar(b.dataset.favorito).catch(() => {}); });
    $('#sortear').onclick = () => { sorteados = L.sorteia(L.filtraPratos(livro(), f), 3).map((p) => p.chave); atualiza(); };
    if ($('#verTodas')) $('#verTodas').onclick = () => { sorteados = null; atualiza(); };
    if ($('#limpar')) $('#limpar').onclick = () => { Object.assign(f, { refeicao: '', ocasiao: '', restricoes: [], proteina: '', busca: '', favoritos: false, proprios: false }); mudou(); };
  }
  function ligar() {
    const $ = (s) => app.querySelector(s);
    const rolagem = $('.chips.rolagem'), ativo = $('[data-refeicao][aria-pressed="true"]');
    if (ativo) rolagem.scrollLeft = ativo.offsetLeft - rolagem.offsetLeft - 16;
    app.querySelectorAll('[data-refeicao]').forEach((b) => { b.onclick = () => { f.refeicao = b.dataset.refeicao; mudou(); }; });
    app.querySelectorAll('[data-alterna]').forEach((b) => { b.onclick = () => { f[b.dataset.alterna] = !f[b.dataset.alterna]; mudou(); }; });
    app.querySelectorAll('[data-restricao]').forEach((b) => { b.onclick = () => {
      const r = b.dataset.restricao; f.restricoes = f.restricoes.includes(r) ? f.restricoes.filter((x) => x !== r) : [...f.restricoes, r]; mudou();
    }; });
    $('#fOcasiao').onchange = (e) => { f.ocasiao = e.target.value; mudou(); };
    $('#fProteina').onchange = (e) => { f.proteina = e.target.value; mudou(); };
    $('#abreFiltros').onclick = () => { aberto = !aberto; $('#filtros').hidden = !aberto; $('#abreFiltros').setAttribute('aria-expanded', aberto); };
    $('#buscaPrato').oninput = (e) => { f.busca = e.target.value; sorteados = null; atualiza(); };
    $('#novoPrato').onclick = () => formPrato();
    ligarLista();
  }

  // ---------- gravação ----------
  async function gravar(registro) {
    const novo = await D.salvar('receitas', registro);
    const i = E.receitas.findIndex((x) => x.id === novo.id);
    if (i >= 0) E.receitas[i] = novo; else E.receitas.push(novo);
  }
  // Favorito e anotação de um prato do acervo ficam num registro ligado pelo código.
  const base = (p) => (p.id ? { id: p.id } : { codigo: p.codigo, nome: p.nome });
  const gravando = new Set();
  async function favoritar(chave) {
    if (gravando.has(chave)) return;
    gravando.add(chave);
    const p = achar(chave);
    try { await tenta(() => gravar({ ...base(p), favorito: !p.favorito }), p.favorito ? 'Saiu dos favoritos' : 'Adicionado aos favoritos'); } finally { gravando.delete(chave); }
    if (app.querySelector('#listaPratos')) atualiza();
  }

  // ---------- diálogos ----------
  function detalhe(chave) {
    const p = achar(chave);
    const nomes = (grupo) => grupo.filter(([k]) => p.marcas.includes(k)).map(([, n]) => n).join(', ');
    const linhas = [['Refeições', p.refeicoes.map((r) => NOMES.get(r)).join(', ')], ['Ocasiões', nomes(L.OCASIOES)], ['Restrições', nomes(L.RESTRICOES)]].filter(([, v]) => v);
    abrirDialogo(`<h2>${esc(p.nome)}</h2>
      <div class="pilha">
        ${p.ideia ? `<p style="margin:0">${esc(p.ideia)}</p>` : ''}
        ${p.ingredientes.length ? `<div><h3>Ingredientes principais</h3><div class="mudo">${esc(p.ingredientes.join(', '))}</div></div>` : ''}
        ${p.variacao ? `<div><h3>Para variar</h3><div class="mudo">${esc(p.variacao)}</div></div>` : ''}
        ${linhas.map(([r, v]) => `<div class="fraco">${r}: ${esc(v)}</div>`).join('')}
        <form id="fnota"><label class="campo"><span>Minha anotação</span><textarea name="anotacao" maxlength="2000" placeholder="Ex.: a cliente prefere sem coentro">${esc(p.anotacao)}</textarea></label>
          <div class="acoes">${p.proprio ? '<button type="button" class="btn fantasma esq" id="editarPrato">Editar prato</button>' : ''}
            <button type="button" class="btn fantasma" id="cancelar">Fechar</button><button class="btn primario">Salvar anotação</button></div></form>
      </div>`, (d) => {
      d.scrollTop = 0;
      d.querySelector('#cancelar').onclick = fecharDialogo;
      if (p.proprio) d.querySelector('#editarPrato').onclick = () => formPrato(p);
      d.querySelector('#fnota').onsubmit = async (e) => {
        e.preventDefault();
        const anotacao = e.target.anotacao.value.trim() || null;
        await tenta(async () => { await gravar({ ...base(p), anotacao }); fecharDialogo(); atualiza(); }, 'Anotação salva');
      };
    });
  }

  function formPrato(p) {
    const novo = !p;
    p = p || { nome: '', ideia: '', ingredientes: [], refeicoes: f.refeicao ? [f.refeicao] : [], marcas: [], variacao: '' };
    const marcar = (campo, lista, atuais) => `<div class="chips">${lista.map(([k, n]) => `<label class="chip"><input type="checkbox" name="${campo}" value="${k}" ${atuais.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</div>`;
    abrirDialogo(`<h2>${novo ? 'Adicionar prato' : 'Editar prato'}</h2>
      <form id="fp" class="pilha">
        <label class="campo"><span>Nome do prato</span><input name="nome" value="${esc(p.nome)}" maxlength="120" required></label>
        <fieldset><legend>Refeições</legend>${marcar('refeicoes', L.REFEICOES, p.refeicoes)}</fieldset>
        <label class="campo"><span>A ideia (opcional)</span><textarea name="ideia" maxlength="1000" placeholder="Como você apresenta ou o que tem de especial">${esc(p.ideia)}</textarea></label>
        <label class="campo"><span>Ingredientes principais, separados por vírgula (opcional)</span><input name="ingredientes" value="${esc(p.ingredientes.join(', '))}" maxlength="500"></label>
        <label class="campo"><span>Para variar (opcional)</span><input name="variacao" value="${esc(p.variacao)}" maxlength="300"></label>
        <label class="campo"><span>Proteína</span><select name="proteina">${opcoes(L.PROTEINAS, L.PROTEINAS.find(([k]) => p.marcas.includes(k))?.[0], 'Nenhuma')}</select></label>
        <fieldset><legend>Ocasiões</legend>${marcar('marcas', L.OCASIOES, p.marcas)}</fieldset>
        <fieldset><legend>Restrições que o prato atende</legend>${marcar('marcas', L.RESTRICOES, p.marcas)}</fieldset>
        <div class="faixa alerta" id="erroPrato" role="alert" hidden>Escolha pelo menos uma refeição.</div>
        <div class="acoes">${novo ? '' : '<button type="button" class="btn perigo fantasma esq" id="excluir">Excluir</button>'}
          <button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div>
      </form>`, (d) => {
      d.scrollTop = 0;
      d.querySelector('#cancelar').onclick = fecharDialogo;
      const fm = d.querySelector('#fp');
      fm.onsubmit = async (e) => {
        e.preventDefault();
        const fd = new FormData(fm), v = (k) => String(fd.get(k) || '').trim();
        const refeicoes = fd.getAll('refeicoes');
        d.querySelector('#erroPrato').hidden = !!refeicoes.length;
        if (!refeicoes.length) return;
        const bt = fm.querySelector('.btn.primario'); bt.disabled = true;
        const reg = { nome: v('nome'), dados: { ideia: v('ideia'), variacao: v('variacao'), refeicoes,
          ingredientes: v('ingredientes').split(',').map((x) => x.trim()).filter(Boolean),
          marcas: L.completaMarcas([...fd.getAll('marcas'), v('proteina')].filter(Boolean)) } };
        if (!novo) reg.id = p.id;
        try {
          await tenta(async () => {
            await gravar(reg); fecharDialogo();
            if (novo) Object.assign(f, { refeicao: refeicoes.includes(f.refeicao) ? f.refeicao : '', ocasiao: '', restricoes: [], proteina: '', busca: '', favoritos: false, proprios: true });
            mudou();
          }, 'Prato salvo');
        } catch { bt.disabled = false; }
      };
      if (!novo) d.querySelector('#excluir').onclick = async () => {
        if (!(await confirmar('Excluir prato?', esc(p.nome), 'Excluir', true))) return;
        await tenta(async () => { await D.excluir('receitas', p.id); E.receitas = E.receitas.filter((x) => x.id !== p.id); mudou(); }, 'Prato excluído');
      };
    });
  }

  return { tela, ligar };
}
