// Agenda de trabalhos: calendário, cardápio com aprovação por link, compras, roteiro e o que levar.
import * as R from './regras.js';
import * as K from './cozinha.js';
import * as L from './pratos.js';
import { TIPOS } from './precificacao.js';
import { telefoneWhats } from './nota-orcamento.js';
import { campo as campoBase, area as areaBase, selosAlimentares, semTabelas } from './clientes.js';
import { telaPost, ligarPost } from './post.js';
import { legendaDoTrabalho } from './ideias-post.js';

let X, mes = null, aba = 'cardapio', ultimo = null;
export function prepararAgenda(u) {
  X = u;
  X.itemTrabalho = item;
  X.ligarLinhas = () => X.app.querySelectorAll('[data-ir]').forEach((el) => {
    el.tabIndex = 0; el.setAttribute('role', 'link');
    el.onclick = () => { location.hash = '#' + el.dataset.ir; };
    el.onkeydown = (ev) => { if (ev.key === 'Enter') el.onclick(); };
  });
}
const campo = (...a) => campoBase(X.esc, ...a), area = (...a) => areaBase(X.esc, ...a);
const acha = (id) => X.E.trabalhos.find((t) => t.id === id);
const cliente = (t) => X.E.clientes.find((c) => c.id === t.cliente_id);
const pratosDe = (t) => t.dados?.pratos || [];
const cardapioDe = (t) => X.E.cardapios.filter((c) => c.trabalho_id === t.id && c.status !== 'cancelado').sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''))[0];
const ativos = () => X.E.trabalhos.filter((t) => t.status !== 'cancelado');
const local = (t) => t.dados?.endereco || [cliente(t)?.dados?.endereco, cliente(t)?.dados?.municipio].filter(Boolean).join(', ');
const NOME_STATUS = { agendado: 'Agendado', feito: 'Feito', cancelado: 'Cancelado' };
const selo = (t) => (t.status === 'agendado' ? '' : `<span class="selo ${t.status === 'feito' ? 'ok' : ''}">${NOME_STATUS[t.status].toLowerCase()}</span>`);
const inteiro = (v) => Math.max(0, Math.round(Number(String(v).replace(',', '.')) || 0));

function item(t, data = t.data) {
  return `<li class="clicavel" data-ir="agenda/${X.esc(t.id)}"><div class="dia"><b>${data.slice(8, 10)}</b><small>${R.nomeMes(data).slice(0, 3)}</small></div>
    <div class="det"><div>${X.esc(t.titulo)}</div><div class="o">${[t.data_fim > t.data ? `até ${R.dataCurta(t.data_fim)}` : '', t.hora_servir ? `servir às ${t.hora_servir}` : '', t.dados?.pessoas ? `${t.dados.pessoas} pessoas` : ''].filter(Boolean).join(' · ')}</div></div><div>${selo(t)}</div></li>`;
}

// ---------- início ----------
export function resumoInicio() {
  const E = X?.E; if (!E || E.semTrabalhos) return '';
  const hoje = R.hojeLocal(), fim = R.somaDias(hoje, 7), avisos = [];
  const prox = ativos().filter((t) => t.status === 'agendado').map((t) => ({ t, dia: K.diasDoTrabalho(t).find((d) => d >= hoje) })).filter((x) => x.dia && x.dia <= fim).sort((a, b) => a.dia.localeCompare(b.dia));
  for (const t of ativos()) { const c = cardapioDe(t); if (t.status === 'agendado' && t.data_fim >= hoje && c?.status === 'respondido' && !t.dados?.vistos?.includes(c.id)) avisos.push(`<a href="#agenda/${X.esc(t.id)}">O cliente respondeu o cardápio de ${X.esc(t.titulo)}</a>`); }
  for (const t of ativos()) if (t.status === 'agendado' && t.data_fim < hoje) avisos.push(`<a href="#agenda/${X.esc(t.id)}">${X.esc(t.titulo)}</a> já passou: marque como feito`);
  for (const p of E.pacotes) if (K.usoDoPacote(p, E.trabalhos, hoje).renovar) { const c = E.clientes.find((x) => x.id === p.cliente_id); avisos.push(`<a href="#clientes/${X.esc(p.cliente_id)}">Pacote de ${X.esc(c?.nome || 'cliente')}</a> está na hora de renovar`); }
  if (!prox.length && !avisos.length) return '';
  return `${avisos.map((a) => `<div class="faixa info">${a}.</div>`).join('')}${prox.length ? `<section class="cartao"><div class="linha"><h2>Próximos 7 dias</h2><a class="btn pequeno fantasma" href="#agenda">Ver agenda</a></div><ul class="lista">${prox.map(({ t, dia }) => item(t, dia)).join('')}</ul></section>` : ''}`;
}

// ---------- agenda ----------
export function telaAgenda(arg) {
  if (X.E.semTrabalhos) return semTabelas('Agenda');
  if (arg === 'compras') return telaCompras();
  if (arg) return acha(arg) ? telaDetalhe(acha(arg)) : '<div class="vazio">Trabalho não encontrado. <a href="#agenda">Voltar</a></div>';
  const hoje = R.hojeLocal(); mes ||= hoje.slice(0, 7);
  const ini = mes + '-01', fim = R.fimDoMes(ini), porDia = new Map();
  for (const t of ativos()) for (const d of K.diasDoTrabalho(t)) if (d >= ini && d <= fim) porDia.set(d, [...(porDia.get(d) || []), t]);
  const vazios = new Date(ini + 'T00:00:00Z').getUTCDay(), celulas = [];
  for (let d = ini; d <= fim; d = R.somaDias(d, 1)) {
    const ts = porDia.get(d) || [], f = K.nomeFeriado(d), ct = K.diaDoContrato(d, X.E.config);
    const rotulo = [R.dataBR(d), f, ct ? 'dia do contrato' : '', ...ts.map((t) => t.titulo)].filter(Boolean).join(', ');
    celulas.push(`<button type="button" data-dia="${d}" class="${d === hoje ? 'hoje' : ''} ${ts.length ? 'cheio' : ''} ${f ? 'feriado' : ''}" aria-label="${X.esc(rotulo)}"><b>${Number(d.slice(8))}</b><span class="pontos">${ts.slice(0, 3).map(() => '<i></i>').join('')}${ct ? '<i class="ct"></i>' : ''}</span></button>`);
  }
  const doMes = ativos().filter((t) => K.diasDoTrabalho(t).some((d) => d >= ini && d <= fim)).sort((a, b) => (a.data + (a.hora_servir || '')).localeCompare(b.data + (b.hora_servir || '')));
  const cancelados = X.E.trabalhos.filter((t) => t.status === 'cancelado' && t.data <= fim && t.data_fim >= ini);
  return `<div class="linha" style="margin-bottom:12px"><h1>Agenda</h1><button class="btn primario pequeno" id="novoTrab">Novo trabalho</button></div>
    <section class="cartao"><div class="linha" style="margin-bottom:10px"><button class="btn pequeno fantasma" data-mes="-1" aria-label="Mês anterior">‹</button><h2 class="trab-mesnome">${R.nomeMes(ini)} de ${mes.slice(0, 4)}</h2><button class="btn pequeno fantasma" data-mes="1" aria-label="Próximo mês">›</button></div>
      <div class="trab-cal" aria-hidden="true">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => `<small>${x}</small>`).join('')}</div>
      <div class="trab-cal">${'<span></span>'.repeat(vazios)}${celulas.join('')}</div>
      <p class="fraco trab-legenda"><span><i></i> trabalho</span><span><i class="ct"></i> dia do contrato</span><span class="fer">feriado</span></p></section>
    <section class="cartao">${doMes.length ? `<ul class="lista">${doMes.map((t) => item(t, K.diasDoTrabalho(t).find((d) => d >= ini))).join('')}</ul>` : '<div class="vazio">Nenhum trabalho neste mês.</div>'}
      ${cancelados.length ? `<details><summary>Cancelados (${cancelados.length})</summary><ul class="lista">${cancelados.map((t) => item(t)).join('')}</ul></details>` : ''}</section>
    <div class="botoes"><a class="btn" href="#agenda/compras">Compras dos próximos 7 dias</a><button class="btn fantasma" id="diasContrato">Dias do contrato</button></div>`;
}
function formDiasContrato() {
  const { $ } = X, atuais = X.E.config.agenda?.diasContrato || [];
  X.abrirDialogo(`<h2>Dias do contrato mensal</h2><p class="fraco">Marque os dias em que ela costuma estar na contratante. A agenda avisa quando um trabalho cair num deles.</p><form id="fdc">
    <div class="chips">${['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'].map((n, i) => `<label class="chip"><input type="checkbox" name="d" value="${i}" ${atuais.includes(i) ? 'checked' : ''}>${n}</label>`).join('')}</div>
    <div class="acoes"><button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
    $('#cancelar', dl).onclick = X.fecharDialogo;
    $('#fdc', dl).onsubmit = (ev) => { ev.preventDefault(); const c = structuredClone(X.E.config); c.agenda = { ...(c.agenda || {}), diasContrato: new FormData(ev.target).getAll('d').map(Number) };
      X.tenta(async () => { await X.D.salvarConfig(c); X.fecharDialogo(); await X.recarregar(); X.render(); }, 'Dias salvos'); };
  });
}

// ---------- novo e editar ----------
export function novoTrabalho({ cliente: c = null, orcamento: o = null, data = '' } = {}) {
  if (o) {
    c = X.E.clientes.find((x) => K.normaliza(x.nome) === K.normaliza(o.cliente?.nome)) || null;
    if (!c && o.cliente?.nome) { // sem ficha ainda: cria com os dados do orçamento
      const { nome, ...dados } = o.cliente;
      X.tenta(async () => { await X.D.salvar('clientes', { nome: nome.trim(), dados: { alergias: [], restricoes: [], equipamentos: [], ...dados } }); await X.recarregar(); novoTrabalho({ orcamento: o }); }, 'Ficha do cliente criada').catch(() => {});
      return;
    }
    const e = o.entrada, soUteis = o.tipo === 'marmita', ini = o.data_servico || '';
    return formTrabalho({ cliente_id: c?.id || null, orcamento_id: o.id, titulo: `${TIPOS[o.tipo]?.nome || 'Trabalho'}${c ? ` · ${c.nome}` : ''}`, data: ini, data_fim: ini ? K.fimEmDias(ini, e.dias || 1, soUteis && e.dias > 1) : '',
      dados: { pessoas: e.quantidade, soUteis: soUteis && e.dias > 1, obs: e.descricao || '', idaMin: Math.round(((e.hDeslocamento || 0) / 2) * 60) } });
  }
  formTrabalho({ cliente_id: c?.id || null, titulo: '', data, data_fim: data, dados: {} });
}
function formTrabalho(t) {
  const { esc, $, D, tenta, aviso } = X, novo = !t.id, d = t.dados || {};
  const cls = X.E.clientes.filter((c) => !c.dados?.arquivado || c.id === t.cliente_id).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  X.abrirDialogo(`<h2>${novo ? 'Novo trabalho' : 'Editar trabalho'}</h2><form id="ftr" class="pilha" autocomplete="off">
    <label class="campo"><span>Cliente</span><select name="cliente_id"><option value="">Sem ficha</option>${cls.map((c) => `<option value="${esc(c.id)}" ${c.id === t.cliente_id ? 'selected' : ''}>${esc(c.nome)}</option>`).join('')}</select></label>
    ${campo('O que é', 'titulo', t.titulo, { extra: 'required placeholder="Ex.: Almoço de aniversário"' })}
    <div class="grade-2">${campo('Data', 'data', t.data, { tipo: 'date', extra: 'required' })}${campo('Último dia', 'data_fim', t.data_fim, { tipo: 'date' })}</div>
    <label class="orc-marca"><input type="checkbox" name="soUteis" ${d.soUteis ? 'checked' : ''}> <span>Só dias úteis</span></label>
    <div id="avisosData" aria-live="polite"></div>
    <div class="grade-2">${campo('Hora de servir', 'hora_servir', t.hora_servir, { tipo: 'time' })}${campo('Hora de chegar', 'hora_chegada', t.hora_chegada, { tipo: 'time', dica: 'Vazio: o roteiro calcula.' })}</div>
    <div class="grade-2">${campo('Pessoas (ou marmitas) por dia', 'pessoas', d.pessoas, { extra: 'inputmode="numeric"' })}${campo('Caminho até lá (min)', 'idaMin', d.idaMin || '', { extra: 'inputmode="numeric"' })}</div>
    ${campo('Endereço', 'endereco', d.endereco, { dica: 'Vazio usa o da ficha.' })}
    <label class="campo" id="cpac"><span>Pacote</span><select name="pacote_id"></select></label>
    ${novo ? `<label class="campo"><span>Repetir</span><select name="repetir"><option value="">Não repetir</option><option value="7">Toda semana</option><option value="14">A cada 15 dias (duas semanas)</option></select></label><div id="cvezes" hidden>${campo('Quantas vezes, contando esta', 'vezes', 4, { extra: 'inputmode="numeric"' })}</div>` : ''}
    ${area('Observações', 'obs', d.obs)}
    <div class="acoes">${novo ? '' : '<button type="button" class="btn perigo fantasma esq" id="excluir">Excluir</button>'}<button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
    const fm = $('#ftr', dl);
    const pinta = () => {
      const ps = X.E.pacotes.filter((p) => p.cliente_id === fm.cliente_id.value && (!p.encerrado || p.id === t.pacote_id)), atual = fm.pacote_id.value || t.pacote_id;
      fm.pacote_id.innerHTML = `<option value="">Fora de pacote</option>${ps.map((p) => `<option value="${esc(p.id)}" ${p.id === atual ? 'selected' : ''}>${esc(p.nome)} (${K.usoDoPacote(p, X.E.trabalhos.filter((x) => x.id !== t.id), R.hojeLocal()).livres} livres)</option>`).join('')}`;
      $('#cpac', dl).hidden = !ps.length;
      if (fm.repetir) $('#cvezes', dl).hidden = !fm.repetir.value;
      const data = fm.data.value, fim = fm.data_fim.value;
      $('#avisosData', dl).innerHTML = !data || (fim && fim < data) ? '' : K.avisosDeData({ id: t.id, data, data_fim: fim || data, dados: { soUteis: fm.soUteis.checked } }, X.E.trabalhos, X.E.config)
        .slice(0, 4).map((a) => `<div class="faixa ${a.tipo === 'feriado' ? 'info' : 'alerta'}" style="margin:0 0 8px">${esc(a.texto)}</div>`).join('');
    };
    pinta(); fm.onchange = pinta;
    let dataAntes = fm.data.value;
    fm.data.addEventListener('change', () => { if (!fm.data_fim.value || fm.data_fim.value === dataAntes || fm.data_fim.value < fm.data.value) fm.data_fim.value = fm.data.value; dataAntes = fm.data.value; });
    $('#cancelar', dl).onclick = X.fecharDialogo;
    fm.onsubmit = async (ev) => {
      ev.preventDefault();
      const v = Object.fromEntries(new FormData(fm)), fim = v.data_fim || v.data;
      if (fim < v.data) return aviso('O último dia não pode ser antes do primeiro.', true);
      const c = X.E.clientes.find((x) => x.id === v.cliente_id);
      const dados = { ...d, pessoas: inteiro(v.pessoas) || null, idaMin: inteiro(v.idaMin), endereco: v.endereco.trim(), soUteis: !!v.soUteis, obs: v.obs.trim(), pratos: d.pratos || [], levar: d.levar || K.sugestaoLevar(c?.dados) };
      const reg = { titulo: v.titulo.trim(), cliente_id: v.cliente_id || null, orcamento_id: t.orcamento_id || null, pacote_id: v.pacote_id || null, data: v.data, data_fim: fim, hora_servir: v.hora_servir || null, hora_chegada: v.hora_chegada || null, dados };
      if (!K.diasDoTrabalho(reg).length) return aviso('Com "Só dias úteis", não sobra nenhum dia nesse intervalo.', true);
      const passo = Number(v.repetir) || 0, n = passo ? Math.min(52, inteiro(v.vezes) || 1) : 1;
      const bt = fm.querySelector('button.primario'); bt.disabled = true;
      try {
        await tenta(async () => {
          if (n > 1) { await D.salvarVarios('trabalhos', Array.from({ length: n }, (_, i) => ({ ...reg, status: 'agendado', data: R.somaDias(reg.data, passo * i), data_fim: R.somaDias(reg.data_fim, passo * i) }))); X.fecharDialogo(); mes = reg.data.slice(0, 7); await X.recarregar(); if (location.hash === '#agenda') X.render(); else location.hash = '#agenda'; return; }
          const s = await D.salvar('trabalhos', novo ? { ...reg, status: 'agendado' } : { id: t.id, ...reg });
          X.fecharDialogo(); await X.recarregar(); if (location.hash === '#agenda/' + s.id) X.render(); else location.hash = '#agenda/' + s.id;
        }, n > 1 ? `${n} trabalhos na agenda` : 'Trabalho salvo');
      } catch { bt.disabled = false; }
    };
    const ex = $('#excluir', dl); if (ex) ex.onclick = async () => {
      if (!(await X.confirmar('Excluir trabalho?', `${esc(t.titulo)}, ${R.dataBR(t.data)}. O cardápio, as compras e o link do cliente também somem.`, 'Excluir', true))) return;
      await tenta(async () => { await D.excluir('trabalhos', t.id); await X.recarregar(); location.hash = '#agenda'; }, 'Trabalho excluído');
    };
  });
}

// ---------- detalhe ----------
const ABAS = [['cardapio', 'Cardápio'], ['compras', 'Compras'], ['roteiro', 'Roteiro'], ['levar', 'Levar'], ['post', 'Post']];
/** Abre o trabalho direto numa das partes. */
export function abrirNaAba(id, qual) { ultimo = id; aba = qual; if (location.hash === '#agenda/' + id) X.render(); else location.hash = '#agenda/' + id; }
const dadosPost = (t) => ({ chave: 'trabalho-' + t.id, legenda: legendaDoTrabalho(t, X.E.config.pagina?.regiao) });
function telaDetalhe(t) {
  if (ultimo !== t.id) { ultimo = t.id; aba = 'cardapio'; }
  const c = cliente(t), end = local(t), dias = K.diasDoTrabalho(t), p = X.E.pacotes.find((x) => x.id === t.pacote_id), selos = c ? selosAlimentares(c) : '';
  const corpo = { cardapio: abaCardapio, compras: (x) => blocoCompras([x]), roteiro: abaRoteiro, levar: abaLevar, post: (x) => telaPost(X, dadosPost(x)) }[aba](t);
  return `<a href="#agenda" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Agenda</a>
    <div class="linha"><h1>${X.esc(t.titulo)}</h1>${selo(t)}</div>
    <p class="mudo" style="margin:4px 0 10px">${R.diaSemana(t.data)}, ${R.dataBR(t.data)}${dias.length > 1 ? ` a ${R.dataBR(t.data_fim)} (${dias.length} dias)` : ''}${t.hora_servir ? `, servir às ${t.hora_servir}` : ''}${t.dados?.pessoas ? `, ${t.dados.pessoas} pessoas` : ''}</p>
    ${selos ? `<div class="trab-selos" style="margin-bottom:12px">${selos}</div>` : ''}
    ${t.status === 'agendado' ? K.avisosDeData(t, X.E.trabalhos, X.E.config).filter((a) => a.tipo !== 'contrato').slice(0, 3).map((a) => `<div class="faixa ${a.tipo === 'feriado' ? 'info' : 'alerta'}">${X.esc(a.texto)}</div>`).join('') : ''}
    <section class="cartao"><table class="tabela-dados trab-ficha">${c ? `<tr><td class="mudo">Cliente</td><td class="trab-texto"><a href="#clientes/${X.esc(c.id)}">${X.esc(c.nome)}</a></td></tr>` : ''}
      ${end ? `<tr><td class="mudo">Onde</td><td class="trab-texto"><a target="_blank" rel="noopener" href="https://maps.apple.com/?q=${encodeURIComponent(end)}">${X.esc(end)}</a></td></tr>` : ''}
      ${p ? `<tr><td class="mudo">Pacote</td><td class="trab-texto">${X.esc(p.nome)}</td></tr>` : ''}${t.orcamento_id ? `<tr><td class="mudo">Orçamento</td><td class="trab-texto"><a href="#orcamentos/${X.esc(t.orcamento_id)}">Ver orçamento</a></td></tr>` : ''}
      ${t.dados?.obs ? `<tr><td class="mudo">Observações</td><td class="trab-texto">${X.esc(t.dados.obs)}</td></tr>` : ''}</table>
      <div class="botoes" style="margin-top:12px">${t.status === 'agendado' ? '<button class="btn primario pequeno" data-st="feito">Marcar como feito</button>' : '<button class="btn pequeno" data-st="agendado">Voltar para agendado</button>'}
        <button class="btn pequeno" id="editar">Editar</button><button class="btn pequeno" id="calendario">Lembrete no celular</button>${t.status === 'agendado' ? '<button class="btn pequeno fantasma" data-st="cancelado">Cancelar trabalho</button>' : ''}</div></section>
    <div class="chips trab-abas" role="group" aria-label="Partes do trabalho">${ABAS.map(([k, n]) => `<button type="button" class="chip" data-aba="${k}" aria-pressed="${k === aba}">${n}</button>`).join('')}</div>
    ${corpo}`;
}

function abaCardapio(t) {
  const ps = pratosDe(t), al = K.alertasDoCardapio(ps, cliente(t)?.dados);
  return `${al.map((a) => `<div class="faixa alerta"><b>${X.esc(a.prato)}</b> pode não servir: ${X.esc(a.motivos.join('; '))}.</div>`).join('')}
    <section class="cartao">${ps.length ? `<ul class="lista trab-pratos">${ps.map((p, i) => `<li><button type="button" class="trab-linha" data-prato="${i}"><span><b>${X.esc(p.nome)}</b><small class="fraco">${[p.ingredientes?.trim() ? `${p.ingredientes.trim().split('\n').filter(Boolean).length} ingredientes` : 'sem ingredientes', p.duracaoMin ? `${R.minParaHHMM(p.duracaoMin)} de preparo` : ''].filter(Boolean).join(' · ')}</small></span></button></li>`).join('')}</ul>` : '<p class="mudo" style="margin:0">Monte o cardápio: os ingredientes viram a lista de compras e os tempos viram o roteiro.</p>'}
      <div class="botoes" style="margin-top:12px"><button class="btn primario" id="novoPrato">Adicionar prato</button></div></section>
    ${ps.length ? blocoLink(t) : ''}
    ${ps.length && cliente(t) ? '<p class="fraco">O aviso de alergia procura palavras nos ingredientes. Ele ajuda, mas não substitui a conferência dos rótulos.</p>' : ''}`;
}
const resumoPratos = (ps) => JSON.stringify(ps.map((p) => ({ nome: p.nome, descricao: p.descricao || '' })));
const enderecoLink = (c) => `${location.origin}${location.pathname.replace(/[^/]*$/, '')}cardapio.html#${c.token}`;
const mensagemLink = (t, c) => `Olá! Este é o cardápio de ${t.titulo}. Você pode aprovar ou pedir troca de algum prato por aqui: ${enderecoLink(c)}`;
function blocoLink(t) {
  const c = cardapioDe(t), mudou = c && resumoPratos(c.pratos) !== resumoPratos(pratosDe(t)), tel = telefoneWhats(cliente(t)?.dados?.whatsapp);
  if (!c) return `<section class="cartao pilha"><h2>Aprovação do cliente</h2><p class="fraco" style="margin:0">Cria um link para o cliente aprovar ou pedir troca, sem senha. Ele vê só o nome e a descrição dos pratos.</p><button class="btn" id="criarLink">Criar link do cardápio</button></section>`;
  const r = c.resposta, venceu = c.expira_em < R.hojeLocal();
  return `<section class="cartao pilha"><div class="linha"><h2>Aprovação do cliente</h2><span class="selo ${c.status === 'respondido' ? 'ok' : venceu ? 'alerta' : 'lilas'}">${c.status === 'respondido' ? 'respondido' : venceu ? 'link vencido' : 'aguardando'}</span></div>
    ${mudou ? '<div class="faixa alerta" style="margin:0">O cardápio mudou depois deste link. Crie um novo para o cliente ver a versão atual.</div>' : ''}
    ${r ? `<ul class="lista">${c.pratos.map((p, i) => `<li style="grid-template-columns:1fr auto"><div><div>${X.esc(p.nome)}</div>${r.pratos[i]?.pedido ? `<div class="mudo">${X.esc(r.pratos[i].pedido)}</div>` : ''}</div><span class="selo ${r.pratos[i]?.ok ? 'ok' : 'alerta'}">${r.pratos[i]?.ok ? 'aprovado' : 'pediu troca'}</span></li>`).join('')}</ul>
      ${r.comentario ? `<p style="margin:0">“${X.esc(r.comentario)}”</p>` : ''}<p class="fraco" style="margin:0">${r.nome ? `${X.esc(r.nome)}, ` : ''}${new Date(c.respondido_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</p>`
      : `<div class="botoes"><button class="btn" id="copiarLink">Copiar mensagem com o link</button>${tel ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(mensagemLink(t, c))}">Mandar no WhatsApp</a>` : ''}<a class="btn fantasma" target="_blank" rel="noopener" href="${X.esc(enderecoLink(c))}">Ver como o cliente</a></div><p class="fraco" style="margin:0">Vale até ${R.dataBR(c.expira_em)}.</p>`}
    ${r || mudou || venceu ? '<div><button class="btn pequeno" id="criarLink">Criar link novo</button></div>' : ''}</section>`;
}
async function criarLink(t) {
  const { D, tenta } = X, token = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  await tenta(async () => {
    for (const c of X.E.cardapios.filter((x) => x.trabalho_id === t.id && x.status !== 'cancelado')) await D.salvar('cardapios', { id: c.id, status: 'cancelado' });
    const limite = R.somaDias(R.hojeLocal(), 30);
    await D.salvar('cardapios', { trabalho_id: t.id, token, titulo: t.titulo, data: t.data, pratos: JSON.parse(resumoPratos(pratosDe(t))), status: 'enviado', expira_em: t.data_fim > limite ? t.data_fim : limite });
    await X.recarregar(); X.render();
  }, 'Link criado');
}

function abaRoteiro(t) {
  const r = K.roteiro(t);
  if (!r) return '<section class="cartao pilha"><p style="margin:0">Informe a hora de servir para o Cooky montar o roteiro de trás para frente.</p><div><button class="btn primario" id="informarHora">Informar a hora</button></div></section>';
  return `<section class="cartao"><h2>Roteiro do dia</h2><ol class="trab-roteiro">${r.passos.map((p) => `<li><b class="num">${p.hora}</b><div>${X.esc(p.texto)}${p.vespera ? ' <span class="selo alerta">na véspera</span>' : ''}${p.antesDeChegar ? ' <span class="selo">antes de chegar</span>' : ''}${p.detalhe ? `<small class="fraco">${X.esc(p.detalhe)}</small>` : ''}</div></li>`).join('')}</ol>
    ${r.semTempo.length ? `<p class="fraco" style="margin:12px 0 0">Sem tempo de preparo, por isso fora do roteiro: ${X.esc(r.semTempo.join(', '))}. Informe em Cardápio.</p>` : ''}
    ${r.aoMesmoTempo >= 3 ? `<div class="faixa alerta" style="margin:12px 0 0">Em um momento, ${r.aoMesmoTempo} pratos ficam em preparo juntos. Vale adiantar algum.</div>` : ''}</section>`;
}
function abaLevar(t) {
  const l = t.dados?.levar || [], tem = cliente(t)?.dados?.equipamentos || [];
  return `<section class="cartao"><h2>O que levar</h2>${tem.length ? `<p class="fraco" style="margin:0 0 6px">A casa já tem: ${X.esc(tem.join(', ').toLowerCase())}.</p>` : ''}
    <ul class="lista">${l.map((x, i) => `<li class="trab-check"><label><input type="checkbox" data-levar="${i}" ${x.ok ? 'checked' : ''}><span>${X.esc(x.nome)}</span></label><button type="button" class="btn pequeno fantasma" data-tirar="${i}" aria-label="Tirar ${X.esc(x.nome)}">×</button></li>`).join('')}</ul>
    <form id="flevar" class="linha" style="margin-top:12px"><input name="nome" placeholder="Acrescentar item" aria-label="Acrescentar item" required><button class="btn">Incluir</button></form></section>`;
}

// ---------- compras ----------
const setores = () => X.E.config.compras?.setores || {};
function blocoCompras(ts) {
  const g = K.listaDeCompras(ts, setores()), quem = X.E.orcamentos.find((o) => o.id === ts[0]?.orcamento_id)?.entrada?.ingredientes;
  if (!g.length) return '<section class="cartao vazio">Nenhum ingrediente ainda. Coloque os ingredientes em cada prato do cardápio.</section>';
  const marcado = (i) => i.trabalhos.every((id) => acha(id)?.dados?.comprado?.[i.chave] === i.quantidade);
  const sem = ts.filter((t) => pratosDe(t).length && !t.dados?.pessoas);
  return `${sem.length ? '<div class="faixa alerta">Falta o número de pessoas: as quantidades estão calculadas para uma só.</div>' : ''}
    ${ts.length === 1 && quem === 'cliente' ? '<div class="faixa info">Neste orçamento, quem compra é o cliente. Copie a lista e mande para ele.</div>' : ''}
    <section class="cartao">${g.map((s) => `<h3 class="trab-setor">${s.setor}</h3><ul class="lista">${s.itens.map((i) => `<li class="trab-check"><label><input type="checkbox" data-comprado="${X.esc(i.chave)}" ${marcado(i) ? 'checked' : ''}><span>${X.esc(i.nome)} <b class="num">${X.esc(i.quantidade)}</b><small class="fraco">${X.esc(i.pratos.join(', '))}</small></span></label><button type="button" class="btn pequeno fantasma" data-setor="${X.esc(i.chave)}" data-nome="${X.esc(i.nome)}">Setor</button></li>`).join('')}</ul>`).join('')}
      <div class="botoes" style="margin-top:14px"><button class="btn" id="copiarCompras">Copiar lista</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(K.textoCompras(g, 'Lista de compras'))}">Mandar no WhatsApp</a></div></section>`;
}
const daSemana = () => { const h = R.hojeLocal(), f = R.somaDias(h, 7); return X.E.trabalhos.filter((t) => t.status === 'agendado' && pratosDe(t).length && K.diasDoTrabalho(t).some((d) => d >= h && d <= f)).sort((a, b) => a.data.localeCompare(b.data)); };
function telaCompras() {
  const ts = daSemana();
  return `<a href="#agenda" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Agenda</a><h1 style="margin-bottom:6px">Compras dos próximos 7 dias</h1>
    <p class="fraco" style="margin:0 0 14px">${ts.length ? `Soma de: ${ts.map((t) => X.esc(`${t.titulo} (${R.dataCurta(t.data)})`)).join(', ')}. Trabalhos de vários dias entram por inteiro.` : ''}</p>${ts.length ? blocoCompras(ts) : '<section class="cartao vazio">Nenhum trabalho com cardápio nos próximos 7 dias.</section>'}`;
}
// Marcações rápidas: guarda na hora e grava uma por vez, na ordem dos toques.
let fila = Promise.resolve();
function gravaDados(t, muda) {
  t.dados = { ...t.dados, ...muda };
  const dados = structuredClone(t.dados);
  fila = fila.then(() => X.tenta(() => X.D.salvar('trabalhos', { id: t.id, dados }))).catch(() => {});
  return fila;
}
function ligarCompras(ts) {
  const { $, app } = X, g = K.listaDeCompras(ts, setores());
  app.querySelectorAll('[data-comprado]').forEach((b) => { b.onchange = () => {
    const i = g.flatMap((s) => s.itens).find((x) => x.chave === b.dataset.comprado);
    for (const id of i.trabalhos) { const t = acha(id), m = { ...(t.dados?.comprado || {}) }; if (b.checked) m[i.chave] = i.quantidade; else delete m[i.chave]; gravaDados(t, { comprado: m }); }
  }; });
  app.querySelectorAll('[data-setor]').forEach((b) => { b.onclick = () => X.abrirDialogo(`<h2>${X.esc(b.dataset.nome)}</h2><p class="fraco">Em que setor fica? O Cooky lembra da próxima vez.</p><div class="chips">${K.SETORES.map((s) => `<button type="button" class="chip" data-s="${s}">${s}</button>`).join('')}</div><div class="acoes"><button class="btn fantasma" id="cancelar">Cancelar</button></div>`, (dl) => {
    $('#cancelar', dl).onclick = X.fecharDialogo;
    dl.querySelectorAll('[data-s]').forEach((s) => { s.onclick = () => { const c = structuredClone(X.E.config); c.compras = { ...(c.compras || {}), setores: { ...(c.compras?.setores || {}), [b.dataset.setor]: s.dataset.s } };
      X.tenta(async () => { await X.D.salvarConfig(c); X.fecharDialogo(); await fila; await X.recarregar(); X.render(); }, 'Setor salvo'); }; });
  }); });
  const cp = $('#copiarCompras'); if (cp) cp.onclick = () => X.copiar(K.textoCompras(g, 'Lista de compras'));
}

// ---------- pratos ----------
function formPrato(t, i = null) {
  const { esc, $, aviso } = X, p = i == null ? { base: t.dados?.pessoas || 4 } : pratosDe(t)[i], livro = L.montaLivro(X.E.receitas || []);
  X.abrirDialogo(`<h2>${i == null ? 'Adicionar prato' : 'Editar prato'}</h2><form id="fpr" class="pilha" autocomplete="off">
    ${campo('Prato', 'nome', p.nome, { extra: 'required list="livro" placeholder="Digite ou escolha do livro de receitas"' })}<datalist id="livro">${livro.map((x) => `<option value="${esc(x.nome)}">`).join('')}</datalist>
    ${area('Descrição para o cliente (opcional)', 'descricao', p.descricao)}
    ${area('Ingredientes, um por linha', 'ingredientes', p.ingredientes, '1,5 kg de frango\n3 cebolas\nsal a gosto')}
    ${campo('Quantidades para quantas pessoas', 'base', p.base, { extra: 'inputmode="numeric"', dica: `O Cooky ajusta para ${t.dados?.pessoas ? `as ${t.dados.pessoas} pessoas deste trabalho` : 'o número de pessoas do trabalho'}.` })}
    ${K.diasDoTrabalho(t).length > 1 ? `<label class="orc-marca"><input type="checkbox" name="todosOsDias" ${p.todosOsDias === false ? '' : 'checked'}> <span>Fazer em todos os ${K.diasDoTrabalho(t).length} dias</span></label>` : ''}
    <div class="grade-2">${campo('Tempo de preparo (min)', 'duracaoMin', p.duracaoMin || '', { extra: 'inputmode="numeric"', dica: 'Do começo até ficar pronto.' })}${campo('Pronto quantos min antes', 'antesMin', p.antesMin || '', { extra: 'inputmode="numeric"', dica: 'Descansar, gelar, montar.' })}</div>
    <div class="acoes">${i == null ? '' : '<button type="button" class="btn perigo fantasma esq" id="tirar">Tirar</button>'}<button type="button" class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario">Salvar</button></div></form>`, (dl) => {
    const fm = $('#fpr', dl);
    fm.nome.onchange = () => { const x = livro.find((q) => K.normaliza(q.nome) === K.normaliza(fm.nome.value)); if (!x) return;
      if (!fm.descricao.value) fm.descricao.value = x.ideia || ''; if (!fm.ingredientes.value) { fm.ingredientes.value = (x.ingredientes || []).join('\n'); aviso('Ingredientes do livro: falta pôr as quantidades'); } };
    $('#cancelar', dl).onclick = X.fecharDialogo;
    const grava = async (pratos) => { X.fecharDialogo(); await gravaDados(t, { pratos }); await X.recarregar(); X.render(); };
    fm.onsubmit = (ev) => {
      ev.preventDefault(); const v = Object.fromEntries(new FormData(fm)); if (!v.nome.trim()) return;
      const novo = { nome: v.nome.trim(), descricao: v.descricao.trim(), ingredientes: v.ingredientes.trim(), base: inteiro(v.base) || 1, duracaoMin: inteiro(v.duracaoMin), antesMin: inteiro(v.antesMin), ...(fm.todosOsDias && !fm.todosOsDias.checked ? { todosOsDias: false } : {}) };
      const l = [...pratosDe(t)]; if (i == null) l.push(novo); else l[i] = novo; grava(l);
    };
    const ti = $('#tirar', dl); if (ti) ti.onclick = () => grava(pratosDe(t).filter((_, k) => k !== i));
  });
}

// ---------- eventos ----------
export function ligarAgenda(arg) {
  if (X.E.semTrabalhos) return;
  const { $, D, tenta, app } = X;
  X.ligarLinhas();
  if (arg === 'compras') return ligarCompras(daSemana());
  if (!arg) {
    $('#novoTrab').onclick = () => novoTrabalho(); $('#diasContrato').onclick = formDiasContrato;
    app.querySelectorAll('[data-mes]').forEach((b) => { b.onclick = () => { mes = R.somaMeses(mes + '-01', Number(b.dataset.mes)).slice(0, 7); X.render(); }; });
    app.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => { const ts = ativos().filter((t) => K.diasDoTrabalho(t).includes(b.dataset.dia)); if (!ts.length) return novoTrabalho({ data: b.dataset.dia });
      X.abrirDialogo(`<h2>${R.diaSemana(b.dataset.dia)}, ${R.dataBR(b.dataset.dia)}</h2><ul class="lista">${ts.map((t) => item(t, b.dataset.dia)).join('')}</ul><div class="acoes"><button class="btn fantasma" id="fechar">Fechar</button><button class="btn primario" id="mais">Novo neste dia</button></div>`, (dl) => {
        $('#fechar', dl).onclick = X.fecharDialogo; $('#mais', dl).onclick = () => novoTrabalho({ data: b.dataset.dia });
        dl.querySelectorAll('[data-ir]').forEach((li) => { li.onclick = () => { X.fecharDialogo(); location.hash = '#' + li.dataset.ir; }; });
      }); }; });
    return;
  }
  const t = acha(arg); if (!t) return;
  const card = cardapioDe(t); // resposta vista: o aviso do Início some
  if (card?.status === 'respondido' && !t.dados?.vistos?.includes(card.id)) gravaDados(t, { vistos: [...(t.dados?.vistos || []), card.id] });
  app.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = () => { aba = b.dataset.aba; const y = window.scrollY; X.render(); window.scrollTo(0, y); }; });
  app.querySelectorAll('[data-st]').forEach((b) => { b.onclick = async () => {
    const st = b.dataset.st;
    if (st === 'cancelado' && !(await X.confirmar('Cancelar trabalho?', 'Ele sai do calendário, mas continua guardado em Cancelados.', 'Cancelar trabalho', true))) return;
    await tenta(async () => { await D.salvar('trabalhos', { id: t.id, status: st }); await X.recarregar(); X.render(); }, NOME_STATUS[st]);
  }; });
  $('#editar').onclick = () => formTrabalho(t);
  $('#calendario').onclick = () => tenta(async () => {
    const arq = new File([K.arquivoCalendario(t, { local: local(t) })], 'trabalho.ics', { type: 'text/calendar' }), url = URL.createObjectURL(arq);
    if (navigator.canShare?.({ files: [arq] }) && /iPhone|iPad/.test(navigator.userAgent)) { try { await navigator.share({ files: [arq] }); } catch (er) { if (er.name !== 'AbortError') throw er; } return; }
    const a = document.createElement('a'); a.href = url; a.download = 'trabalho.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  if (aba === 'compras') return ligarCompras([t]);
  if (aba === 'cardapio') {
    $('#novoPrato').onclick = () => formPrato(t);
    app.querySelectorAll('[data-prato]').forEach((b) => { b.onclick = () => formPrato(t, Number(b.dataset.prato)); });
    const cl = $('#criarLink'); if (cl) cl.onclick = () => criarLink(t);
    const cp = $('#copiarLink'); if (cp) cp.onclick = () => X.copiar(mensagemLink(t, cardapioDe(t)));
  }
  if (aba === 'roteiro') { const h = $('#informarHora'); if (h) h.onclick = () => formTrabalho(t); }
  if (aba === 'post') return ligarPost(X, dadosPost(t));
  if (aba === 'levar') {
    const l = () => t.dados?.levar || [];
    app.querySelectorAll('[data-levar]').forEach((b) => { b.onchange = () => gravaDados(t, { levar: l().map((x, i) => (i === Number(b.dataset.levar) ? { ...x, ok: b.checked } : x)) }); });
    app.querySelectorAll('[data-tirar]').forEach((b) => { b.onclick = () => { gravaDados(t, { levar: l().filter((_, i) => i !== Number(b.dataset.tirar)) }); X.render(); }; });
    $('#flevar').onsubmit = (ev) => { ev.preventDefault(); const nome = ev.target.nome.value.trim(); if (!nome) return; gravaDados(t, { levar: [...l(), { nome, ok: false }] }); X.render(); $('#flevar').nome.focus(); };
  }
}
