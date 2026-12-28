// Telas da central de orçamentos: lista, formulário com preço ao vivo, detalhe e nota fiscal.
import * as R from './regras.js';
import * as C from './precificacao.js';
import * as N from './nota-orcamento.js';

let X;                 // utilidades recebidas do app.js
let rascunho = null;   // formulário em andamento (sobrevive a trocar de app no celular)
export const prepararOrcamentos = (utilidades) => { X = utilidades; };

const ETAPAS = [['rascunho', 'Rascunho'], ['enviado', 'Enviado'], ['aprovado', 'Aprovado'], ['nota_emitida', 'Nota emitida'], ['pago', 'Pago']];
const nomeEtapa = (s) => (s === 'recusado' ? 'Recusado' : (ETAPAS.find((e) => e[0] === s) || ETAPAS[0])[1]);
const seloEtapa = (s) => `<span class="selo ${s === 'pago' ? 'ok' : s === 'recusado' ? '' : 'lilas'}">${nomeEtapa(s)}</span>`;
const valores = () => ({ ...C.VALORES_PADRAO, ...(X.E.config.orcamento || {}) });
const lista = () => X.E.orcamentos || [];
const acha = (id) => lista().find((o) => o.id === id);
const num = (s) => { const t = String(s ?? '').trim(); const v = Number(t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t); return Number.isFinite(v) && v > 0 ? v : 0; };
const txt = (v) => (v ? String(v).replace('.', ',') : '');
const plural = (q, u) => `${q} ${u}${q === 1 ? '' : 's'}`;

// ---------- lista ----------
/** Pedido que chegou pela vitrine: abre o formulário já preenchido. Ela confere e fecha o preço. */
export function orcamentoDoPedido(p) {
  const tipo = PRESETS[p.tipo] ? p.tipo : 'outro';
  rascunho = { chave: 'novo', id: null, pedido: p.id, valorManual: 0, cliente: { nome: p.nome, whatsapp: p.whatsapp, municipio: p.dados?.cidade || '' },
    entrada: { ...C.ENTRADA_PADRAO, ...PRESETS[tipo], tipo, data: p.data_evento || '', quantidade: p.pessoas || PRESETS[tipo].quantidade, descricao: '', validadeDias: 7, sinalPct: 50, cancelamento: N.CANCELAMENTO_PADRAO } };
  if (location.hash === '#orcamentos/novo') X.render(); else location.hash = '#orcamentos/novo';
}
function avisoPedido(id) {
  const p = (X.E.pedidos || []).find((x) => x.id === id); if (!p) return '';
  return `<div class="faixa info"><b>Pedido de ${X.esc(p.nome)}</b>${p.dados?.mensagem ? `: “${X.esc(p.dados.mensagem)}”` : ''}${p.dados?.alergias ? `<br><b>Alergias ou restrições:</b> ${X.esc(p.dados.alergias)}` : ''}<br>Confira as horas e os custos antes de salvar.</div>`;
}
export function telaOrcamentos(arg) {
  if (X.E.semOrcamentos) return telaSemTabela();
  if (arg === 'novo' || arg?.startsWith('editar-')) return telaFormulario(arg);
  if (arg === 'valores') return telaValores();
  if (arg) return acha(arg) ? telaDetalhe(acha(arg)) : '<div class="vazio">Orçamento não encontrado. <a href="#orcamentos">Voltar</a></div>';
  const ordenada = [...lista()].sort((a, b) => (b.criado_em || '').localeCompare(a.criado_em || ''));
  return `<div class="linha" style="margin-bottom:6px"><h1>Orçamentos</h1><a class="btn pequeno fantasma" href="#orcamentos/valores">Meus valores</a></div>
    <p class="fraco" style="margin:0 0 14px">Descreva o trabalho e veja o preço justo, com a conta aberta. Depois é só mandar a proposta e emitir a nota.</p>
    <a class="btn primario grande largo" href="#orcamentos/novo" style="margin-bottom:14px">Novo orçamento</a>
    ${blocoTeto(Number(R.hojeLocal().slice(0, 4)))}
    <section class="cartao">${ordenada.length ? `<ul class="lista">${ordenada.map(item).join('')}</ul>` : '<div class="vazio">Nenhum orçamento ainda.</div>'}</section>`;
}
function item(o) {
  const d = o.data_servico || '';
  return `<li class="clicavel" data-abrir="${X.esc(o.id)}">
    <div class="dia"><b>${d ? d.slice(8, 10) : '–'}</b><small>${d ? R.nomeMes(d).slice(0, 3) : 'data'}</small></div>
    <div class="det"><div>${X.esc(o.cliente?.nome || 'Cliente a definir')}</div><div class="o">${C.TIPOS[o.tipo]?.nome || ''}</div></div>
    <div class="tot">${R.moeda(o.valor)}<br>${seloEtapa(o.status)}</div></li>`;
}
function telaSemTabela() {
  return `<h1 style="margin-bottom:14px">Orçamentos</h1><div class="faixa alerta">Falta criar a tabela de orçamentos no banco. O André precisa rodar o arquivo <b>banco/orcamentos.sql</b> uma vez no Supabase. As horas continuam funcionando normalmente.</div>`;
}
export function blocoTeto(ano, extra = 0, ignorar = null) {
  const t = C.receitaDoAno(ano, { config: X.E.config, fechamentos: X.E.fechamentos, orcamentos: lista(), pacotes: X.E.pacotes, ignorar });
  const total = t.total + extra, sobra = t.teto - total, pct = Math.min(100, (total / t.teto) * 100);
  return `<section class="cartao"><div class="linha"><h3>Limite do MEI em ${ano}</h3><span class="selo ${sobra < 0 ? 'alerta' : ''}">${sobra < 0 ? `passa ${R.moeda(-sobra)}` : `sobram ${R.moeda(sobra)}`}</span></div>
    <div class="barra" style="margin:10px 0 8px"><i style="width:${pct}%"></i></div>
    <p class="fraco" style="margin:0">${R.moeda(t.contrato)} do contrato mensal no ano + ${R.moeda(t.avulsos + extra)} em orçamentos ${extra ? '(com este)' : 'aprovados'} e pacotes, de ${R.moeda(t.teto)}.${ano === 2026 ? ' Se o MEI foi aberto durante 2026, o limite deste ano é menor (R$ 6.750 por mês de atividade).' : ''}${sobra < 0 ? ' <b>Fale com um contador antes de fechar.</b>' : ''}</p></section>`;
}

// ---------- formulário ----------
const PRESETS = {
  chef: { hPlanejamento: 1, hCompras: 0, hPreparo: 5, hServico: 0, hDeslocamento: 1, quantidade: 6, dias: 1, ingredientes: 'cliente', custoEmbalagem: 0 },
  marmita: { hPlanejamento: 1, hCompras: 1, hPreparo: 4, hServico: 0, hDeslocamento: 1, quantidade: 30, dias: 5, ingredientes: 'incluso', custoEmbalagem: 1.3 },
  evento: { hPlanejamento: 3, hCompras: 2, hPreparo: 6, hServico: 4, hDeslocamento: 1, quantidade: 20, dias: 1, ingredientes: 'incluso', custoEmbalagem: 0 },
  semana: { hPlanejamento: 1, hCompras: 0, hPreparo: 5, hServico: 0, hDeslocamento: 1, quantidade: 4, dias: 1, ingredientes: 'cliente', custoEmbalagem: 0 },
  outro: { hPlanejamento: 0, hCompras: 0, hPreparo: 4, hServico: 0, hDeslocamento: 1, quantidade: 1, dias: 1, ingredientes: 'cliente', custoEmbalagem: 0 },
};
const NUMERICOS = ['quantidade', 'dias', 'hPlanejamento', 'hCompras', 'hPreparo', 'hServico', 'hDeslocamento', 'hNoturnas', 'custoIngredientes', 'custoEmbalagem',
  'km', 'pedagio', 'ajudantes', 'outrosCustos', 'descontoPct', 'valorComparar'];
const CLIENTE = ['nome', 'documento', 'email', 'whatsapp', 'cep', 'endereco', 'municipio'];

function iniciarRascunho(arg) {
  if (rascunho?.chave === arg) return rascunho;
  const o = arg.startsWith('editar-') ? acha(arg.slice(7)) : null;
  rascunho = o ? { chave: arg, id: o.id, entrada: { ...C.ENTRADA_PADRAO, ...o.entrada }, cliente: { ...o.cliente }, valorManual: o.valor !== o.resultado?.justo ? o.valor : 0 }
    : { chave: arg, id: null, entrada: { ...C.ENTRADA_PADRAO, ...PRESETS.chef, descricao: '', validadeDias: 7, sinalPct: 50, cancelamento: N.CANCELAMENTO_PADRAO }, cliente: {}, valorManual: 0 };
  return rascunho;
}
const campo = (rot, nome, valor, { dica = '', tipo = 'text', extra = '' } = {}) =>
  `<label class="campo" data-campo="${nome}"><span>${rot}</span><input type="${tipo}" name="${nome}" value="${X.esc(valor ?? '')}" ${extra}>${dica ? `<small class="fraco">${dica}</small>` : ''}</label>`;
const numero = (rot, nome, valor, dica = '') => campo(rot, nome, txt(valor), { dica, extra: 'inputmode="decimal" placeholder="0" autocomplete="off"' });
const escolha = (rot, nome, atual, opcoes) => `<label class="campo" data-campo="${nome}"><span>${rot}</span><select name="${nome}">${Object.entries(opcoes)
  .map(([k, t]) => `<option value="${k}" ${k === atual ? 'selected' : ''}>${X.esc(t)}</option>`).join('')}</select></label>`;

function clientesAnteriores() {
  const vistos = new Map();
  for (const o of [...lista()].sort((a, b) => (a.criado_em || '').localeCompare(b.criado_em || ''))) if (o.cliente?.nome) vistos.set(o.cliente.nome.trim().toLowerCase(), o.cliente);
  // a ficha do cliente vale mais do que o que foi digitado num orçamento antigo
  for (const c of X.E.clientes || []) if (!c.dados?.arquivado) vistos.set(c.nome.trim().toLowerCase(), { ...Object.fromEntries(CLIENTE.map((k) => [k, c.dados?.[k] || ''])), nome: c.nome });
  return [...vistos.values()].sort((a, b) => a.nome.localeCompare(b.nome));
}

function telaFormulario(arg) {
  if (arg !== 'novo' && !acha(arg.slice(7))) return '<div class="vazio">Orçamento não encontrado. <a href="#orcamentos">Voltar</a></div>';
  const { entrada: e, cliente: c, id, valorManual } = iniciarRascunho(arg);
  const antigos = clientesAnteriores();
  return `<a href="#orcamentos${id ? '/' + X.esc(id) : ''}" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Voltar</a>
  <h1 style="margin-bottom:14px">${id ? 'Editar orçamento' : 'Novo orçamento'}</h1>
  ${rascunho.pedido ? avisoPedido(rascunho.pedido) : ''}
  <form id="forc" class="orc-grade" autocomplete="off">
   <div>
    <section class="cartao pilha"><h2>O trabalho</h2>
      <div class="orc-tipos">${Object.entries(C.TIPOS).map(([k, t]) => `<label><input type="radio" name="tipo" value="${k}" ${k === e.tipo ? 'checked' : ''}><span>${t.nome}</span></label>`).join('')}</div>
      <div class="grade-2">${campo('<span id="rotData">Data</span>', 'data', e.data, { tipo: 'date' })}
        ${numero('<span id="rotQtd">Pessoas</span>', 'quantidade', e.quantidade)}</div>
      <div class="grade-2">${numero('Dias de trabalho', 'dias', e.dias)}
        ${escolha('Tipo de dia', 'dia', e.dia, { auto: 'Pela data', comum: 'Dia comum', fimDeSemana: 'Fim de semana', feriado: 'Feriado', especial: 'Natal ou Ano-Novo' })}</div>
      <p class="fraco" id="dicaDia" style="margin:6px 0 0"></p>
      ${escolha('Cardápio', 'complexidade', e.complexidade, Object.fromEntries(Object.entries(C.COMPLEXIDADES).map(([k, x]) => [k, x.nome])))}
      <label class="campo"><span>O que será feito (vai na proposta e na nota)</span><textarea name="descricao" placeholder="Ex.: entrada, prato principal com duas guarnições e sobremesa">${X.esc(e.descricao)}</textarea></label>
    </section>
    <section class="cartao pilha"><h2>Tempo dela, em horas</h2>
      <p class="fraco" style="margin:0">Tudo que tira tempo conta, não só a hora no fogão. Use 1,5 para uma hora e meia.</p>
      <div class="grade-2">${numero('Planejar cardápio (total)', 'hPlanejamento', e.hPlanejamento)}${numero('Fazer compras, por dia', 'hCompras', e.hCompras)}</div>
      <div class="grade-2">${numero('Cozinhar e limpar, por dia', 'hPreparo', e.hPreparo)}${numero('Servir, por dia', 'hServico', e.hServico)}</div>
      <div class="grade-2">${numero('Ir, voltar e entregar, por dia', 'hDeslocamento', e.hDeslocamento)}${numero('Dessas, depois das 22h', 'hNoturnas', e.hNoturnas)}</div>
      <label class="orc-marca"><input type="checkbox" name="urgente" ${e.urgente ? 'checked' : ''}> <span>Pedido em cima da hora</span></label>
    </section>
    <section class="cartao pilha"><h2>Ingredientes e materiais</h2>
      ${escolha('Quem compra os ingredientes', 'ingredientes', e.ingredientes, C.INGREDIENTES)}
      <div class="grade-2">${numero('<span id="rotIngr">Ingredientes (R$)</span>', 'custoIngredientes', e.custoIngredientes)}
        ${numero('<span id="rotEmb">Embalagens (R$)</span>', 'custoEmbalagem', e.custoEmbalagem)}</div>
      <div class="grade-2">${numero('Ajudantes por dia', 'ajudantes', e.ajudantes)}${numero('Outros custos (R$)', 'outrosCustos', e.outrosCustos)}</div>
    </section>
    <section class="cartao pilha"><h2>Transporte</h2>
      <div class="grade-2">${numero('Km por dia, ida e volta', 'km', e.km)}${numero('Pedágio, estacionamento ou app, por dia (R$)', 'pedagio', e.pedagio)}</div>
    </section>
    <section class="cartao pilha"><h2>Cliente</h2>
      ${antigos.length ? `<label class="campo"><span>Já atendeu antes?</span><select id="clienteAntigo"><option value="">Cliente novo</option>${antigos.map((x, i) => `<option value="${i}">${X.esc(x.nome)}</option>`).join('')}</select></label>` : ''}
      ${campo('Nome ou razão social', 'c_nome', c.nome)}
      <div class="grade-2">${campo('CPF ou CNPJ', 'c_documento', c.documento, { extra: 'inputmode="numeric"' })}${campo('WhatsApp (com DDD)', 'c_whatsapp', c.whatsapp, { tipo: 'tel' })}</div>
      ${campo('E-mail', 'c_email', c.email, { tipo: 'email' })}
      <div class="grade-2">${campo('CEP', 'c_cep', c.cep, { extra: 'inputmode="numeric"' })}${campo('Município/UF', 'c_municipio', c.municipio)}</div>
      ${campo('Endereço', 'c_endereco', c.endereco)}
      <p class="fraco" style="margin:0">Para a proposta basta o nome. O resto só é preciso na hora da nota.</p>
    </section>
   </div>
   <div class="orc-lado">
    <section class="cartao destaque" id="resultado" aria-live="polite"></section>
    <section class="cartao pilha"><h2>Fechar o valor</h2>
      <div class="grade-2">${numero('Valor da proposta (R$)', 'valorManual', valorManual, 'Vazio usa o preço justo.')}${numero('Desconto (%)', 'descontoPct', e.descontoPct, 'Ex.: cliente toda semana.')}</div>
      ${numero('Comparar com outro valor (R$)', 'valorComparar', e.valorComparar, 'O que ofereceram ou o que ela pensou em cobrar.')}
      <div class="grade-2">${numero('Sinal para reservar (%)', 'sinalPct', e.sinalPct)}${numero('Proposta vale por (dias)', 'validadeDias', e.validadeDias)}</div>
      <label class="campo"><span>Regra de cancelamento (vai na proposta)</span><textarea name="cancelamento" placeholder="Vazio não aparece na proposta.">${X.esc(e.cancelamento)}</textarea></label>
      <button class="btn primario largo grande">Salvar orçamento</button>
      ${id ? '' : '<button type="button" class="btn fantasma largo pequeno" id="limpar">Limpar tudo</button>'}
    </section>
   </div>
   <a class="orc-barra" id="barraPreco" href="#resultado"></a>
  </form>`;
}

function lerFormulario(fm) {
  const v = Object.fromEntries(new FormData(fm));
  const e = { ...rascunho.entrada, tipo: v.tipo, data: v.data, dia: v.dia, complexidade: v.complexidade, ingredientes: v.ingredientes, descricao: v.descricao, cancelamento: v.cancelamento, urgente: !!v.urgente };
  for (const k of [...NUMERICOS, 'sinalPct', 'validadeDias']) e[k] = num(v[k]);
  rascunho.entrada = e;
  rascunho.cliente = Object.fromEntries(CLIENTE.map((k) => [k, (v['c_' + k] || '').trim()]));
  rascunho.valorManual = num(v.valorManual);
}

function linhasConta(r) {
  const l = (x) => `<tr><td>${X.esc(x.nome)}${x.conta ? `<br><small class="fraco">${X.esc(x.conta)}</small>` : ''}</td><td>${R.moeda(x.valor)}</td></tr>`;
  return `<table class="tabela-dados">${r.mao.map(l).join('')}${r.custos.map(l).join('')}
    <tr><td>Margem de ${txt(r.margemPct) || 0}%<br><small class="fraco">imprevistos, utensílios, impostos e lucro</small></td><td>${R.moeda(r.margem)}</td></tr>
    ${r.desconto ? `<tr><td>Desconto</td><td>− ${R.moeda(r.desconto)}</td></tr>` : ''}
    <tr class="total"><td>Preço justo (arredondado)</td><td>${R.moeda(r.justo)}</td></tr></table>`;
}
function avisosPreco(e, r, valor) {
  const a = [];
  const alerta = (t) => a.push(`<div class="faixa alerta">${t}</div>`), info = (t) => a.push(`<div class="faixa info">${t}</div>`);
  if (e.ingredientes === 'incluso' && !e.custoIngredientes) alerta('Falta o custo dos ingredientes: sem ele o preço está baixo demais.');
  if (valor > 0 && valor < r.minimo) alerta(`${R.moeda(valor)} está abaixo do mínimo de ${R.moeda(r.minimo)}: ela receberia menos do que a hora dela vale.`);
  if (r.comparado) {
    const x = r.comparado;
    const acimaOuAbaixo = x.diferenca > 0 ? `${R.moeda(x.diferenca)} abaixo do preço justo` : x.diferenca < 0 ? `${R.moeda(-x.diferenca)} acima do preço justo` : 'igual ao preço justo';
    info(`<b>${R.moeda(x.valor)}</b> fica ${acimaOuAbaixo}${x.ganhoHora != null ? ` e rende ${R.moeda(x.ganhoHora)} por hora, contra ${R.moeda(r.ganhoHora)}` : ''}.`);
  }
  const m = e.tipo === 'marmita' ? C.MERCADO.marmita : e.tipo === 'chef' && e.ingredientes === 'incluso' && r.unidades <= 8 ? C.MERCADO.chef : null;
  if (m && r.porUnidade > 0 && e.custoIngredientes > 0) {
    const onde = r.porUnidade > m.max ? 'acima da' : r.porUnidade < m.min ? 'abaixo da' : 'dentro da';
    info(`${R.moeda(r.porUnidade)} por ${r.unidade} está ${onde} faixa de mercado, de ${R.moeda(m.min)} a ${R.moeda(m.max)} (${m.fonte}).${e.tipo === 'marmita' && r.porUnidade > m.max ? ' Fazer mais marmitas no mesmo tempo é o que mais baixa o preço.' : ''}`);
  }
  return a.join('');
}
function pintaResultado(fm) {
  const { entrada: e, valorManual, id } = rascunho;
  const r = C.calculaOrcamento(e, valores());
  const valor = valorManual || r.justo;
  const marmita = e.tipo === 'marmita';
  X.$('#rotQtd', fm).textContent = marmita ? 'Marmitas por dia' : 'Pessoas';
  X.$('#rotData', fm).textContent = e.dias > 1 ? 'Primeiro dia' : 'Data';
  X.$('#rotIngr', fm).textContent = marmita ? 'Ingredientes por marmita (R$)' : 'Ingredientes, total (R$)';
  X.$('#rotEmb', fm).textContent = marmita ? 'Embalagem por marmita (R$)' : 'Embalagens e descartáveis (R$)';
  X.$('[data-campo="custoIngredientes"]', fm).hidden = e.ingredientes === 'cliente';
  X.$('#dicaDia', fm).textContent = e.dias > 1 && e.dia === 'auto' ? 'Com mais de um dia, conta como dia comum. Se cair em feriado ou fim de semana, escolha acima.'
    : r.dia !== 'comum' ? `Conta como ${C.NOME_DIA[r.dia]}: as horas do dia ficam mais caras.` : '';
  const ano = Number((e.data || R.hojeLocal()).slice(0, 4));
  const aberto = X.$('#resultado details', document)?.open;
  X.$('#resultado').innerHTML = `<div class="fraco">Preço justo</div><div class="orc-preco">${R.moeda(r.justo)}</div>
    <p class="mudo" style="margin:0 0 12px">${R.moeda(r.porUnidade)} por ${r.unidade} (${plural(r.unidades, r.unidade)})${r.ganhoHora != null ? ` · ${R.moeda(r.ganhoHora)} por hora dela` : ''}</p>
    <div class="grade-2" style="margin-bottom:12px"><div class="metrica"><div class="rotulo">Não aceitar menos</div><div class="valor">${R.moeda(r.minimo)}</div></div>
      <div class="metrica"><div class="rotulo">Para abrir a conversa</div><div class="valor">${R.moeda(r.abertura)}</div></div></div>
    ${avisosPreco(e, r, valor)}
    ${r.reembolso ? `<p class="fraco">Mais ${R.moeda(r.reembolso)} de ingredientes, reembolsados à parte com comprovantes.</p>` : ''}
    <details ${aberto ? 'open' : ''}><summary>Ver a conta</summary>${linhasConta(r)}</details>`;
  X.$('#barraPreco', fm).innerHTML = `<span>${valorManual ? 'Valor da proposta' : 'Preço justo'}</span><b>${R.moeda(valor)}</b>`;
  const t = C.receitaDoAno(ano, { config: X.E.config, fechamentos: X.E.fechamentos, orcamentos: lista(), pacotes: X.E.pacotes, ignorar: id });
  if (t.total + valor > t.teto) X.$('#resultado').insertAdjacentHTML('beforeend', `<div class="faixa alerta" style="margin:12px 0 0">Com este trabalho, ${ano} passa do limite do MEI (${R.moeda(t.teto)}) em ${R.moeda(t.total + valor - t.teto)}, contando o contrato mensal. Fale com um contador antes de fechar.</div>`);
}

// ---------- meus valores ----------
const ROTULOS = [
  ['hora', 'Hora dela em trabalho avulso (R$)', 'A hora do contrato mensal mais uns 30%, porque avulso não garante o mês.'],
  ['ajudante', 'Diária de um ajudante (R$)', ''], ['km', 'Custo por km do carro (R$)', 'Combustível e desgaste.'],
  ['cozinhaPorMarmita', 'Gás, luz e limpeza por marmita (R$)', ''], ['perdaPct', 'Perda de ingredientes (%)', ''], ['taxaCompraPct', 'Compra e adiantamento (%)', 'Quando ela paga os ingredientes antes.'],
  ['fimDeSemanaPct', 'Acréscimo de fim de semana (%)', ''], ['feriadoPct', 'Acréscimo de feriado (%)', ''], ['dataEspecialPct', 'Natal e Ano-Novo (%)', 'Vale também para 24 e 31/12.'],
  ['noturnoPct', 'Depois das 22h (%)', ''], ['urgenciaPct', 'Pedido em cima da hora (%)', ''], ['margemServicoPct', 'Margem em serviços (%)', ''],
  ['margemMarmitaPct', 'Margem em marmitas (%)', ''], ['negociacaoPct', 'Folga para negociar (%)', ''],
];
function telaValores() {
  const v = valores();
  return `<a href="#orcamentos" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Orçamentos</a><h1 style="margin-bottom:6px">Meus valores</h1>
    <p class="fraco" style="margin:0 0 14px">São os números usados em todo orçamento novo. Os já salvos não mudam.</p>
    <form id="fval"><section class="cartao orc-valores">${ROTULOS.map(([k, rot, dica]) => campo(rot, k, String(v[k]).replace('.', ','), { dica, extra: 'inputmode="decimal" required' })).join('')}</section>
    <div class="botoes"><button class="btn primario">Salvar valores</button><button type="button" class="btn" id="padrao">Voltar ao sugerido</button></div></form>`;
}

// ---------- detalhe ----------
const linhaCopia = ([r, v], i) => `<div class="copiavel"><div><div class="r">${X.esc(r)}</div><div class="v">${X.esc(v || '—')}</div></div>
  ${v ? `<button class="btn pequeno" data-copiar="${i}" aria-label="Copiar ${X.esc(r)}">${X.ICONES.copiar}</button>` : ''}</div>`;

function telaDetalhe(o) {
  const c = o.cliente || {}, r = o.resultado, nf = N.dadosNota(o, X.E.config);
  const idx = ETAPAS.findIndex((e) => e[0] === o.status);
  const tel = N.telefoneWhats(c.whatsapp), msg = N.mensagemProposta(o, linkDosPosts(o)), posts = o.entrada.posts || [];
  return `<a href="#orcamentos" class="btn pequeno fantasma" style="margin-bottom:8px">‹ Orçamentos</a>
    <div class="linha"><h1>${X.esc(c.nome || 'Cliente a definir')}</h1>${seloEtapa(o.status)}</div>
    <p class="fraco" style="margin:2px 0 12px">Orçamento nº ${X.esc(o.numero)} · ${C.TIPOS[o.tipo]?.nome || ''}${o.data_servico ? ' · ' + R.dataBR(o.data_servico) : ''}</p>
    <div class="etapas">${ETAPAS.map((e, i) => `<span class="selo ${i <= idx ? 'ok' : ''}">${i + 1}. ${e[1]}</span>`).join('')}</div>
    <section class="cartao destaque"><div class="linha"><h2>Valor da proposta</h2><b class="num" style="font-size:1.4rem">${R.moeda(o.valor)}</b></div>
      ${o.valor < r.minimo ? `<div class="faixa alerta" style="margin:10px 0 0">Abaixo do mínimo de ${R.moeda(r.minimo)}.</div>` : ''}
      ${r.reembolso ? `<p class="fraco">Mais ${R.moeda(r.reembolso)} de ingredientes, reembolsados à parte.</p>` : ''}
      <details style="margin-top:10px"><summary>Ver a conta (só para vocês)</summary>${linhasConta(r)}</details>
      <div class="botoes" style="margin-top:12px"><a class="btn pequeno" href="#orcamentos/editar-${X.esc(o.id)}">Editar</a><button class="btn pequeno" id="duplicar">Duplicar</button><button class="btn pequeno perigo fantasma" id="excluir">Excluir</button></div></section>

    <section class="cartao pilha"><h2>1. Mandar a proposta</h2>
      <p class="fraco" style="margin:0">O cliente vê o que está incluído e o valor final. As horas e a margem não aparecem.</p>
      ${X.E.posts?.length || posts.length ? `<div class="insta-escolha">${postsDe(o).map((p) => `<img src="${X.esc(p.imagem || '')}" alt="${X.esc(p.legenda?.slice(0, 80) || 'Post do Instagram')}" referrerpolicy="no-referrer">`).join('')}<button type="button" class="btn pequeno" id="escolherPosts">${posts.length ? 'Trocar fotos' : 'Mostrar pratos do Instagram'}</button></div>` : ''}
      <div class="texto-modelo">${X.esc(msg)}</div>
      <div class="botoes"><button class="btn primario" id="pdfProposta">Proposta em PDF</button><button class="btn" id="copMsg">Copiar texto</button>
        ${tel ? `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${tel}?text=${encodeURIComponent(msg)}">Abrir no WhatsApp</a>` : ''}</div>
      <div class="botoes">${o.status === 'rascunho' ? '<button class="btn" data-status="enviado">Marcar como enviada</button>' : ''}
        ${['rascunho', 'enviado', 'recusado'].includes(o.status) ? '<button class="btn" data-status="aprovado">Cliente aprovou</button>' : ''}
        ${['rascunho', 'enviado'].includes(o.status) ? '<button class="btn fantasma" data-status="recusado">Cliente recusou</button>' : ''}</div>
      ${blocoAceite(o)}</section>

    <section class="cartao"><h2>2. Emitir a nota: ${nf.sigla}</h2>
      <p class="mudo" style="margin:0 0 10px">${nf.explicacao}</p>
      ${nf.faltam.length ? `<div class="faixa alerta">Falta para a nota: ${X.esc(nf.faltam.join(', '))}.</div>` : ''}
      <details><summary>Passo a passo</summary><ol class="passos" style="margin-top:10px">${nf.passos.map((p) => `<li>${p}</li>`).join('')}</ol></details>
      <hr class="sep"><h3 style="margin-bottom:4px">Dados para copiar</h3>${nf.campos.map(linhaCopia).join('')}
      <hr class="sep"><form id="fnota" class="linha" style="align-items:flex-end"><label class="campo" style="flex:1"><span>Número da nota emitida</span><input name="numero" inputmode="numeric" value="${X.esc(o.nota_numero || '')}"></label><button class="btn primario">Salvar</button></form></section>

    <section class="cartao pilha"><h2>3. Pagamento</h2>
      ${o.sinal_pago_em && !o.pago_em ? `<p style="margin:0">Falta receber <b>${R.moeda(o.valor - o.sinal_valor)}</b>.</p>` : ''}${o.pago_em ? `<p style="margin:0">Pago em <b>${R.dataBR(o.pago_em)}</b>.</p>` : `<form id="fpago" class="linha" style="align-items:flex-end"><label class="campo" style="flex:1"><span>Data do pagamento</span><input type="date" name="pago_em" value="${R.hojeLocal()}" required></label><button class="btn primario">Marcar como pago</button></form>`}</section>`;
}

// ---------- pratos do Instagram na proposta ----------
const MAX_POSTS = 4;
/** O endereço das imagens vence, então vale sempre o post atual; o guardado só serve se ele saiu da lista. */
const postsDe = (o) => (o.entrada.posts || []).map((g) => X.E.posts?.find((p) => p.id === g.id) || g);
function linkDosPosts(o) {
  const l = o.entrada.posts || []; if (!l.length) return '';
  const naVitrine = X.E.config.pagina?.publicada && l.every((g) => X.E.posts?.some((p) => p.id === g.id && !p.oculto));
  return naVitrine ? `${location.origin}${location.pathname.replace(/[^/]*$/, '')}chef.html#pratos=${l.map((p) => p.id).join(',')}` : l.map((p) => p.permalink).join('\n');
}
function escolherPosts(o, salvar) {
  let sel = (o.entrada.posts || []).map((p) => p.id);
  X.abrirDialogo(`<h2>Pratos para a proposta</h2><p class="fraco">Escolha até ${MAX_POSTS} posts para o cliente ver como ficam os seus pratos.</p>
    <div class="insta-grade">${X.E.posts.map((p) => `<button type="button" data-post="${X.esc(p.id)}" aria-pressed="${sel.includes(p.id)}" aria-label="${X.esc(p.legenda.slice(0, 80) || 'Post sem legenda')}">${p.imagem ? `<img src="${X.esc(p.imagem)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : `<small>${X.esc(p.legenda.slice(0, 60))}</small>`}</button>`).join('')}</div>
    <div class="acoes"><button class="btn fantasma" id="cancelar">Cancelar</button><button class="btn primario" id="usarPosts">Usar na proposta</button></div>`, (dl) => {
    X.$('#cancelar', dl).onclick = X.fecharDialogo;
    dl.querySelectorAll('[data-post]').forEach((b) => { b.onclick = () => {
      const id = b.dataset.post; if (!sel.includes(id) && sel.length >= MAX_POSTS) return X.aviso(`Cabem ${MAX_POSTS}. Tire um para trocar.`, true);
      sel = sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]; b.setAttribute('aria-pressed', sel.includes(id));
    }; });
    X.$('#usarPosts', dl).onclick = () => { X.fecharDialogo(); salvar(sel.map((id) => { const p = X.E.posts.find((x) => x.id === id) || o.entrada.posts.find((x) => x.id === id); return { id, permalink: p.permalink, legenda: (p.legenda || '').slice(0, 120) }; })); };
  });
}

/** Depois do sim: data do aceite, sinal e entrada na agenda. */
const aprovado = (o) => ['aprovado', 'nota_emitida', 'pago'].includes(o.status);
function blocoAceite(o) {
  if (X.E.semTrabalhos || !aprovado(o)) return '';
  const pct = o.entrada.sinalPct || 0, sugerido = R.centavos(o.valor * pct / 100);
  const naAgenda = (X.E.trabalhos || []).find((t) => t.orcamento_id === o.id && t.status !== 'cancelado');
  const sinal = o.sinal_pago_em ? `<p style="margin:0">Sinal de <b>${R.moeda(o.sinal_valor)}</b> recebido em ${R.dataBR(o.sinal_pago_em)}. <button type="button" class="btn pequeno fantasma" id="tirarSinal">Desfazer</button></p>`
    : o.status === 'pago' ? '' : `<form id="fsinal" class="orc-sinal">${campo('Sinal recebido (R$)', 'valor', txt(sugerido.toFixed(2)), { extra: 'inputmode="decimal" required' })}
      ${campo('Data', 'data', R.hojeLocal(), { tipo: 'date', extra: 'required' })}<button class="btn">Registrar sinal</button></form>`;
  return `<hr class="sep">${o.aceito_em ? `<p style="margin:0">Proposta aceita em <b>${R.dataBR(o.aceito_em)}</b>.</p>` : ''}${sinal}
    <div class="botoes">${naAgenda ? `<a class="btn" href="#agenda/${X.esc(naAgenda.id)}">Ver na agenda</a>` : '<button type="button" class="btn primario" id="porAgenda">Pôr na agenda</button>'}</div>`;
}

// ---------- ligação dos eventos ----------
export function ligarOrcamentos(arg) {
  if (X.E.semOrcamentos) return;
  const { $, D, tenta, aviso, app } = X;
  const recarregaTela = async () => { await X.recarregar(); X.render(); };
  if (!arg) { app.querySelectorAll('[data-abrir]').forEach((li) => { li.onclick = () => { location.hash = '#orcamentos/' + li.dataset.abrir; }; }); return; }
  if (arg === 'valores') {
    const grava = (v, msg) => tenta(async () => { await D.salvarConfig({ ...structuredClone(X.E.config), orcamento: v }); await recarregaTela(); }, msg);
    $('#fval').onsubmit = (ev) => {
      ev.preventDefault();
      const v = Object.fromEntries([...new FormData(ev.target)].map(([k, x]) => [k, num(x)]));
      if (!v.hora) return aviso('Informe o valor da hora.', true);
      if (v.margemServicoPct >= 90 || v.margemMarmitaPct >= 90) return aviso('A margem precisa ser menor que 90%.', true);
      grava(v, 'Valores salvos');
    };
    $('#padrao').onclick = () => grava({}, 'Valores sugeridos de volta');
    return;
  }
  if (arg === 'novo' || arg.startsWith('editar-')) return ligarFormulario();
  const o = acha(arg); if (!o) return;
  const muda = (mud, msg) => tenta(async () => { await D.salvar('orcamentos', { id: o.id, ...mud }); await recarregaTela(); }, msg);
  const nf = N.dadosNota(o, X.E.config);
  app.querySelectorAll('[data-copiar]').forEach((b) => { b.onclick = () => X.copiar(nf.campos[b.dataset.copiar][1]); });
  app.querySelectorAll('[data-status]').forEach((b) => { b.onclick = () => muda({ status: b.dataset.status, ...(b.dataset.status === 'aprovado' && !X.E.semTrabalhos ? { aceito_em: R.hojeLocal() } : {}) }, nomeEtapa(b.dataset.status)); });
  const fs = $('#fsinal'); if (fs) fs.onsubmit = (ev) => {
    ev.preventDefault(); const v = R.centavos(num(ev.target.valor.value));
    if (!v || v > o.valor) return aviso('O sinal precisa ser maior que zero e até o valor da proposta.', true);
    muda({ sinal_valor: v, sinal_pago_em: ev.target.data.value }, 'Sinal registrado');
  };
  const ts = $('#tirarSinal'); if (ts) ts.onclick = () => muda({ sinal_valor: null, sinal_pago_em: null }, 'Sinal desfeito');
  const ep = $('#escolherPosts'); if (ep) ep.onclick = () => escolherPosts(o, (posts) => muda({ entrada: { ...o.entrada, posts } }, posts.length ? 'Pratos na proposta' : 'Proposta sem fotos'));
  const pa = $('#porAgenda'); if (pa) pa.onclick = () => X.novoTrabalho({ orcamento: o });
  $('#copMsg').onclick = () => X.copiar(N.mensagemProposta(o, linkDosPosts(o)));
  $('#pdfProposta').onclick = () => tenta(async () => {
    await X.carregaPdf();
    const nome = N.nomePdf(o), arquivo = new File([await N.pdfProposta(o, X.E.config, { posts: postsDe(o), link: linkDosPosts(o) })], nome, { type: 'application/pdf' });
    if (navigator.canShare?.({ files: [arquivo] })) { try { await navigator.share({ files: [arquivo], title: nome }); } catch (er) { if (er.name !== 'AbortError') throw er; } return; }
    const url = URL.createObjectURL(arquivo), a = document.createElement('a');
    a.href = url; a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  });
  $('#fnota').onsubmit = (ev) => { ev.preventDefault(); const nr = ev.target.numero.value.trim(); if (!nr) return aviso('Informe o número da nota.', true); muda({ nota_numero: nr, status: o.status === 'pago' ? 'pago' : 'nota_emitida' }, 'Número da nota salvo'); };
  const fp = $('#fpago'); if (fp) fp.onsubmit = (ev) => { ev.preventDefault(); muda({ status: 'pago', pago_em: ev.target.pago_em.value }, 'Pagamento registrado'); };
  $('#duplicar').onclick = () => { rascunho = { chave: 'novo', id: null, entrada: { ...o.entrada, data: '', valorComparar: 0 }, cliente: { ...o.cliente }, valorManual: 0 }; location.hash = '#orcamentos/novo'; };
  $('#excluir').onclick = async () => {
    if (!(await X.confirmar('Excluir orçamento?', `Nº ${X.esc(o.numero)}, ${X.esc(o.cliente?.nome || 'sem cliente')}. Não dá para desfazer.`, 'Excluir', true))) return;
    await tenta(async () => { await D.excluir('orcamentos', o.id); await X.recarregar(); location.hash = '#orcamentos'; }, 'Orçamento excluído');
  };
}

function ligarFormulario() {
  const { $, D, tenta, aviso } = X;
  const fm = $('#forc'); if (!fm) return;
  pintaResultado(fm);
  fm.oninput = (ev) => {
    lerFormulario(fm);
    if (ev.target.name === 'tipo' && !rascunho.id) { Object.assign(rascunho.entrada, PRESETS[rascunho.entrada.tipo]); for (const k of Object.keys(PRESETS.chef)) fm[k].value = k === 'ingredientes' ? rascunho.entrada[k] : txt(rascunho.entrada[k]); }
    pintaResultado(fm);
  };
  $('#barraPreco').onclick = (ev) => { ev.preventDefault(); $('#resultado').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const antigo = $('#clienteAntigo');
  if (antigo) antigo.onchange = () => { const c = clientesAnteriores()[antigo.value] || {}; for (const k of CLIENTE) fm['c_' + k].value = c[k] || ''; lerFormulario(fm); };
  const limpar = $('#limpar'); if (limpar) limpar.onclick = () => { rascunho = null; X.render(); };
  fm.onsubmit = async (ev) => {
    ev.preventDefault(); lerFormulario(fm);
    const { entrada: e, cliente, id, valorManual, pedido } = rascunho;
    const resultado = C.calculaOrcamento(e, valores());
    const valor = valorManual || resultado.justo;
    if (!(valor > 0)) return aviso('Preencha as horas ou os custos para calcular o preço.', true);
    const reg = { tipo: e.tipo, data_servico: e.data || null, cliente, entrada: e, resultado, valor: R.centavos(valor) };
    if (id) reg.id = id; else reg.status = 'rascunho';
    const bt = fm.querySelector('button.primario'); bt.disabled = true;
    try {
      await tenta(async () => { const salvo = await D.salvar('orcamentos', reg); rascunho = null;
        if (pedido) try { await D.salvar('pedidos', { id: pedido, status: 'atendido', orcamento_id: salvo.id }); } catch (er) { console.error(er); } // o orçamento já está salvo
        await X.recarregar(); location.hash = '#orcamentos/' + salvo.id; }, 'Orçamento salvo');
    } catch { bt.disabled = false; }
  };
}
