// Contas da agenda, compras, roteiro, pacotes e financeiro.
// Funções puras, sem tela nem banco (testes em tests/cozinha.test.mjs).
import * as R from './regras.js';
import { tipoDeDia } from './precificacao.js';

export const normaliza = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// ---------- agenda ----------
/** Dias em que há trabalho (de data a data_fim, com a opção de pular fim de semana e feriado). */
export function diasDoTrabalho(t) {
  const dias = [];
  for (let d = t.data; d <= (t.data_fim || t.data) && dias.length < 400; d = R.somaDias(d, 1)) if (!t.dados?.soUteis || R.ehDiaUtil(d)) dias.push(d);
  return dias;
}
/** Último dia de um trabalho de n dias a partir da data. */
export function fimEmDias(data, n, soUteis = false) {
  let d = data, falta = Math.max(1, Math.round(n));
  for (;;) {
    if (!soUteis || R.ehDiaUtil(d)) { falta -= 1; if (!falta) return d; }
    d = R.somaDias(d, 1);
  }
}
const FIXOS = { '01-01': 'Ano-Novo', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados',
  '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-24': 'véspera de Natal', '12-25': 'Natal', '12-31': 'véspera de Ano-Novo' };
export function nomeFeriado(data) {
  if (!['feriado', 'especial'].includes(tipoDeDia(data))) return '';
  if (FIXOS[data.slice(5)]) return FIXOS[data.slice(5)];
  return R.pascoa(Number(data.slice(0, 4))) === data ? 'Páscoa' : 'Sexta-feira Santa';
}
export const diaDoContrato = (data, cfg) => (cfg?.agenda?.diasContrato || []).includes(new Date(data + 'T00:00:00Z').getUTCDay());
/** Outros trabalhos, dias do contrato e feriados nas mesmas datas. */
export function avisosDeData(t, trabalhos, cfg) {
  const dias = diasDoTrabalho(t), avisos = [];
  for (const o of trabalhos) {
    if (o.id === t.id || o.status === 'cancelado') continue;
    const comum = diasDoTrabalho(o).filter((d) => dias.includes(d));
    if (comum.length) avisos.push({ tipo: 'ocupado', texto: `${R.dataBR(comum[0])}${comum.length > 1 ? ` e mais ${comum.length - 1}` : ''}: já tem ${o.titulo}${o.hora_servir ? `, servir às ${o.hora_servir}` : ''}.` });
  }
  const contrato = dias.filter((d) => diaDoContrato(d, cfg));
  if (contrato.length) avisos.push({ tipo: 'contrato', texto: `${contrato.length === 1 ? `${R.dataBR(contrato[0])} é dia` : `${contrato.length} destes dias são`} do contrato mensal.` });
  for (const d of dias) { const f = nomeFeriado(d); if (f) avisos.push({ tipo: 'feriado', texto: `${R.dataBR(d)}: ${f}.` }); }
  return avisos;
}

// ---------- lista de compras ----------
const UNIDADES = [
  [/^(kg|kgs|quilos?|kilos?)$/, 'g', 1000], [/^(g|gr|grs|gramas?)$/, 'g', 1], [/^(l|lt|lts|litros?)$/, 'ml', 1000], [/^(ml|mls)$/, 'ml', 1],
  [/^(un|und|unid|unidades?)$/, 'un', 1], [/^(duzias?|dz)$/, 'un', 12], [/^xicaras?$/, 'xícara', 1], [/^dentes?$/, 'dente', 1], [/^macos?$/, 'maço', 1],
  [/^latas?$/, 'lata', 1], [/^pacotes?$/, 'pacote', 1], [/^caixas?$/, 'caixa', 1], [/^fatias?$/, 'fatia', 1], [/^(folhas?)$/, 'folha', 1], [/^ramos?$/, 'ramo', 1],
];
const COLHER = /^colher(?:es)?(?:\s*(?:\(|de\s+)?\s*(sopa|cha|sobremesa|cafe)\)?)?/;
const NUM = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:[.,]\\d+)?)';
function leNumero(s) {
  const f = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (f) return Number(f[3]) ? Number(f[1] || 0) + Number(f[2]) / Number(f[3]) : null;
  if (/^\d{1,3}\.\d{3}$/.test(s)) return Number(s.replace('.', ''));
  return Number(s.replace(',', '.'));
}
function leUnidade(texto) {
  const n = normaliza(texto), c = n.match(COLHER);
  if (c) return { un: `colher de ${{ cha: 'chá', cafe: 'café' }[c[1]] || c[1] || 'sopa'}`, fator: 1, resto: texto.normalize('NFC').trim().slice(c[0].length) };
  const [, palavra = '', resto = ''] = texto.trim().match(/^([\p{L}]+)\.?(.*)$/u) || [];
  const u = UNIDADES.find(([re]) => re.test(normaliza(palavra)));
  return u ? { un: u[1], fator: u[2], resto } : null;
}
/** "1,5 kg de arroz", "3 cebolas", "arroz 200 g" ou "sal a gosto" → { nome, qtd, un }. */
export function leIngrediente(linha) {
  const l = String(linha).normalize('NFC').replace(/^[\s\-•*]+/, '').trim();
  if (!l) return null;
  const ini = l.match(new RegExp(`^(${NUM})\\s*(.+)$`));
  if (ini) {
    const qtd = leNumero(ini[1]), u = leUnidade(ini[2]);
    const nome = (u ? u.resto : ini[2]).trim().replace(/^d[eao]s?\s+/i, '').trim();
    if (nome && qtd != null) return { nome, qtd: qtd * (u?.fator || 1), un: u?.un || 'un' };
  }
  const fim = l.match(new RegExp(`^(.*?[\\p{L})])[\\s:,–-]+(${NUM})\\s*([\\p{L} ()]*)$`, 'u'));
  if (fim) {
    const qtd = leNumero(fim[2]), u = fim[3].trim() ? leUnidade(fim[3]) : { un: 'un', fator: 1, resto: '' };
    if (u && !u.resto.trim() && qtd != null) return { nome: fim[1].trim(), qtd: qtd * u.fator, un: u.un };
  }
  return { nome: l.replace(/[\s,(–-]*(a|à) gosto\)?$/i, '').trim() || l, qtd: null, un: '' };
}
const singular = (p) => (p.length <= 3 ? p : p.replace(/(oes|aes)$/, 'ao').replace(/res$/, 'r').replace(/([^s])s$/, '$1'));
export const chaveIngrediente = (nome) => normaliza(nome).split(/\s+/).map(singular).join(' ');

export const SETORES = ['Hortifrúti', 'Açougue e peixaria', 'Frios e laticínios', 'Padaria', 'Mercearia', 'Bebidas', 'Outros'];
// A primeira regra que casar vale: as mais específicas vêm antes.
const REGRAS_SETOR = [
  ['Mercearia', 'leite de coco|leite condensado|leite em po|creme de leite|farinha|pimenta do reino|noz moscada|extrato|molho|caldo|azeite|oleo|vinagre|sal|acucar|arroz|feijao|macarrao|massa|espaguete|lentilha|grao de bico|aveia|fuba|flocao|polvilho|tapioca|amido|fermento|chocolate|cacau|mel|melaco|geleia|castanha|noz|nozes|amendoa|amendoim|azeitona|alcaparra|atum em lata|ervilha|milho em lata|canela|cominho|paprica|curry|oregano|louro|gergelim|chia|quinoa|shoyu|mostarda|ketchup|maionese|gelatina|baunilha|palmito'],
  ['Padaria', 'pao|paes|brioche|baguete|torrada|croissant'],
  ['Bebidas', 'vinho|cerveja|suco|agua|refrigerante|espumante|cachaca|cafe|cha'],
  ['Frios e laticínios', 'leite|queijo|manteiga|iogurte|requeijao|ricota|mucarela|mussarela|parmesao|mascarpone|cream cheese|nata|presunto|ovo|coalhada|burrata'],
  ['Açougue e peixaria', 'carne|frango|file|picanha|costela|bacon|linguica|porco|pernil|lombo|cordeiro|peru|chester|peixe|salmao|tilapia|bacalhau|camarao|polvo|lula|mignon|alcatra|patinho|acem|musculo|cupim|pato|robalo|atum|sobrecoxa|coxa'],
  ['Hortifrúti', 'alho|cebola|cebolinha|tomate|batata|mandioca|mandioquinha|cenoura|abobora|abobrinha|berinjela|pimentao|pimenta|alface|rucula|agriao|espinafre|couve|brocolis|repolho|salsa|salsinha|coentro|manjericao|hortela|alecrim|tomilho|gengibre|limao|laranja|banana|maca|manga|morango|abacaxi|abacate|uva|pera|mamao|melancia|melao|maracuja|goiaba|fruta|beterraba|pepino|milho|vagem|quiabo|chuchu|inhame|cogumelo|aspargo|alho poro|coco|erva|acai|rabanete|figo|roma|kiwi|ameixa|pessego'],
].map(([s, p]) => [s, new RegExp(`(^|\\s)(${p})(\\s|$)`)]);
export function setorDe(nome, meus = {}) {
  const c = chaveIngrediente(nome);
  if (SETORES.includes(meus[c])) return meus[c];
  const n = `${normaliza(nome).replace(/[^a-z0-9 ]+/g, ' ')} | ${c.replace(/[^a-z0-9 ]+/g, ' ')}`;
  return REGRAS_SETOR.find(([, re]) => re.test(n))?.[0] || 'Outros';
}
const fmt = (v, casas = 2) => String(Math.round(v * 10 ** casas) / 10 ** casas).replace('.', ',');
export function textoQuantidade(qtd, un) {
  if (qtd == null) return '';
  const x = Math.round(qtd * 1e6) / 1e6;
  if (un === 'g' || un === 'ml') {
    if (x >= 1000) return `${fmt(Math.ceil(x / 10) / 100)} ${un === 'g' ? 'kg' : 'L'}`;
    return `${x < 10 ? fmt(x, 1) : Math.ceil(Math.round((x / 5) * 1e6) / 1e6) * 5} ${un}`;
  }
  const v = un.startsWith('colher') || un === 'xícara' ? Math.ceil(x * 2) / 2 : Math.ceil(x);
  if (un === 'un') return `${fmt(v)} un.`;
  return `${fmt(v)} ${v > 1 ? un.replace(/^(\S+)/, (p) => (p === 'colher' ? 'colheres' : p + 's')) : un}`;
}
/** Quantas vezes a receita-base precisa ser feita para este trabalho (pessoas × dias). */
const vezes = (t, p) => (Math.max(1, Number(t.dados?.pessoas) || 1) / Math.max(1, Number(p.base) || 1)) * (p.todosOsDias === false ? 1 : diasDoTrabalho(t).length);
/** Soma os ingredientes de um ou mais trabalhos e separa por setor da loja. */
export function listaDeCompras(trabalhos, setores = {}) {
  const itens = new Map();
  for (const t of trabalhos) for (const p of t.dados?.pratos || []) for (const linha of String(p.ingredientes || '').split('\n')) {
    const i = leIngrediente(linha); if (!i) continue;
    const chave = chaveIngrediente(i.nome);
    if (!itens.has(chave)) itens.set(chave, { chave, nome: i.nome, setor: setorDe(i.nome, setores), partes: new Map(), pratos: new Set(), trabalhos: new Set() });
    const x = itens.get(chave);
    x.pratos.add(p.nome); x.trabalhos.add(t.id);
    if (i.qtd != null) x.partes.set(i.un, (x.partes.get(i.un) || 0) + i.qtd * vezes(t, p));
  }
  const lista = [...itens.values()].map((x) => ({ chave: x.chave, nome: x.nome.charAt(0).toUpperCase() + x.nome.slice(1), setor: x.setor, pratos: [...x.pratos], trabalhos: [...x.trabalhos],
    quantidade: [...x.partes].map(([un, q]) => textoQuantidade(q, un)).join(' + ') }));
  return SETORES.map((setor) => ({ setor, itens: lista.filter((x) => x.setor === setor).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')) })).filter((s) => s.itens.length);
}
export const textoCompras = (grupos, titulo) => [titulo, ...grupos.flatMap((g) => ['', `*${g.setor}*`, ...g.itens.map((i) => `- ${i.nome}${i.quantidade ? `: ${i.quantidade}` : ''}`)])].join('\n');

// ---------- alergias e restrições ----------
export const ALERGIAS = [['gluten', 'Glúten'], ['leite', 'Leite'], ['ovo', 'Ovo'], ['amendoim', 'Amendoim'], ['castanhas', 'Castanhas e nozes'], ['crustaceos', 'Camarão e crustáceos'], ['peixe', 'Peixe'], ['soja', 'Soja'], ['gergelim', 'Gergelim']];
export const RESTRICOES = [['vegetariano', 'Vegetariano'], ['vegano', 'Vegano'], ['semgluten', 'Sem glúten'], ['semlactose', 'Sem lactose'], ['semacucar', 'Sem açúcar'], ['semporco', 'Sem porco']];
const GRUPOS = {
  gluten: 'trigo|farinha|pao|paes|brioche|baguete|croissant|torrada|macarrao|massa|espaguete|lasanha|nhoque|cevada|centeio|malte|cerveja|semolina|cuscuz marroquino|bulgur|shoyu|panko|biscoito|bolacha|aveia|molho ingles|seitan',
  leite: 'leite|queijo|manteiga|iogurte|requeijao|ricota|mucarela|mussarela|parmesao|mascarpone|cream cheese|nata|creme|doce de leite|coalhada|burrata|gorgonzola|chantilly|bechamel|chocolate|whey',
  ovo: 'ovo|ovos|gema|gemas|clara|claras|maionese|merengue|suspiro',
  amendoim: 'amendoim|pacoca', castanhas: 'castanha|castanhas|noz|nozes|amendoa|amendoas|avela|avelas|pistache|macadamia|peca|pecas|pinoli|pralina',
  crustaceos: 'camarao|camaroes|lagosta|lagostim|caranguejo|siri|kani', peixe: 'peixe|salmao|atum|bacalhau|tilapia|sardinha|anchova|aliche|robalo|pescada|truta|molho ingles',
  soja: 'soja|shoyu|tofu|misso|missoshiru|edamame', gergelim: 'gergelim|tahine|homus',
  carne: 'carne|frango|file|picanha|costela|linguica|cordeiro|peru|chester|pato|mignon|alcatra|patinho|acem|musculo|cupim|galinha|vitela|salame|polvo|lula|mexilhao|caldo de galinha|gelatina',
  porco: 'porco|pernil|bacon|presunto|lombo|linguica|pancetta|salame|panceta|leitao|calabresa|toucinho', acucar: 'acucar|mel|melaco|leite condensado|doce|doces|rapadura|xarope|calda|geleia', mel: 'mel',
};
const DA_RESTRICAO = { vegetariano: ['carne', 'porco', 'peixe', 'crustaceos'], vegano: ['carne', 'porco', 'peixe', 'crustaceos', 'leite', 'ovo', 'mel'], semgluten: ['gluten'], semlactose: ['leite'], semacucar: ['acucar'], semporco: ['porco'] };
const NAO_CONTA = { leite: /leite (vegetal|de (coco|amendoas?|aveia|soja|castanhas?|arroz))|manteiga de (amendoim|cacau|castanhas?)|creme de (arroz|coco)/g,
  gluten: /(farinha|massa|pao|macarrao) (de )?(arroz|mandioca|amendoas?|milho|coco|grao de bico|tapioca|sem gluten)|pao de queijo/g, castanhas: /noz(es)? ?-?moscada/g };
const casa = (texto, grupo) => new RegExp(`(^|[^a-z])(${GRUPOS[grupo]})($|[^a-z])`).test(NAO_CONTA[grupo] ? texto.replace(NAO_CONTA[grupo], ' ') : texto);
/** Pratos que podem ter algo que o cliente não come. É só um alerta por palavras: a conferência final é da Chef. */
export function alertasDoCardapio(pratos, ficha = {}) {
  const avisos = [];
  const livres = String(ficha.alergiasOutras || '').split(/[,;\n]+/).map(chaveIngrediente).filter((x) => x.length > 2);
  for (const p of pratos || []) {
    const texto = normaliza(`${p.nome}\n${p.descricao || ''}\n${p.ingredientes || ''}`), chave = ` ${texto.split(/[^a-z0-9]+/).map(singular).join(' ')} `;
    const motivos = [...ALERGIAS.filter(([k]) => (ficha.alergias || []).includes(k) && casa(texto, k)).map(([, n]) => `alergia a ${n.toLowerCase()}`),
      ...livres.filter((x) => chave.includes(` ${x} `)).map((x) => `alergia a ${x}`),
      ...RESTRICOES.filter(([k]) => (ficha.restricoes || []).includes(k) && DA_RESTRICAO[k].some((g) => casa(texto, g))).map(([, n]) => `restrição: ${n.toLowerCase()}`)];
    if (motivos.length) avisos.push({ prato: p.nome, motivos });
  }
  return avisos;
}

// ---------- roteiro do evento ----------
const relogio = (m) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
/** Parte da hora de servir e volta no tempo. Minuto negativo = véspera. */
export function roteiro(t) {
  const servir = R.paraMin(t.hora_servir); if (servir == null) return null;
  const pratos = (t.dados?.pratos || []).map((p) => { const fim = servir - (Number(p.antesMin) || 0); return { nome: p.nome, inicio: fim - (Number(p.duracaoMin) || 0), fim, tempo: Number(p.duracaoMin) || 0 }; });
  const comTempo = pratos.filter((p) => p.tempo > 0);
  const chegada = R.paraMin(t.hora_chegada) ?? (comTempo.length ? Math.min(...comTempo.map((p) => p.inicio)) - 30 : null);
  const passos = comTempo.map((p) => ({ min: p.inicio, texto: `Começar ${p.nome}`, detalhe: `${R.minParaHHMM(p.tempo)} de preparo, pronto às ${relogio(p.fim)}`, antesDeChegar: chegada != null && p.inicio < chegada }));
  if (chegada != null) {
    const ida = Number(t.dados?.idaMin) || 0;
    if (ida) passos.push({ min: chegada - ida, texto: 'Sair de casa', detalhe: `${ida} min de caminho` });
    passos.push({ min: chegada, texto: 'Chegar e arrumar a cozinha', detalhe: '' });
  }
  passos.push({ min: servir, texto: 'Servir', detalhe: '' });
  passos.sort((a, b) => a.min - b.min);
  const pico = Math.max(0, ...comTempo.map((p) => comTempo.filter((q) => q.inicio <= p.inicio && q.fim > p.inicio).length));
  return { passos: passos.map((p) => ({ ...p, hora: relogio(p.min), vespera: p.min < 0 })), semTempo: pratos.filter((p) => !p.tempo).map((p) => p.nome), aoMesmoTempo: pico };
}
export const EQUIPAMENTOS = ['Fogão', 'Forno', 'Geladeira com espaço', 'Freezer', 'Liquidificador', 'Batedeira', 'Processador', 'Mixer', 'Balança', 'Panela de pressão', 'Panelas grandes', 'Assadeiras', 'Louça e talheres', 'Travessas para servir'];
const FIXOS_NA_CASA = ['Fogão', 'Forno', 'Geladeira com espaço', 'Freezer'];
/** Sugestão do que levar: o básico dela mais o que falta na casa (quando a ficha já foi preenchida). */
export function sugestaoLevar(ficha = {}) {
  const tem = ficha.equipamentos || [];
  return ['Facas e chaira', 'Avental e touca', 'Panos de prato', 'Tábua de corte', 'Termômetro', 'Temperos', 'Potes e etiquetas', ...(tem.length ? EQUIPAMENTOS.filter((e) => !FIXOS_NA_CASA.includes(e) && !tem.includes(e)) : [])]
    .map((nome) => ({ nome, ok: false }));
}

// ---------- calendário do celular ----------
const escIcs = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
const dobra = (l) => { const p = []; let x = ''; for (const c of l) { if (new TextEncoder().encode(x + c).length > 73) { p.push(x); x = ''; } x += c; } p.push(x); return p.join('\r\n '); };
/** Arquivo .ics com lembrete na véspera e 2 horas antes. Horários de Brasília. */
export function arquivoCalendario(t, { local = '', agora = new Date() } = {}) {
  const utc = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const inicio = t.hora_chegada || t.hora_servir, linhas = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//cooky//agenda//PT', 'CALSCALE:GREGORIAN'];
  for (const dia of diasDoTrabalho(t)) {
    linhas.push('BEGIN:VEVENT', `UID:${t.id}-${dia}@cooky.ynfra.pro`, `DTSTAMP:${utc(agora)}`);
    if (inicio) {
      const a = new Date(`${dia}T${inicio}:00-03:00`), servir = t.hora_servir ? new Date(`${dia}T${t.hora_servir}:00-03:00`) : null;
      const b = new Date(Math.max(+a, servir ? +servir : 0) + 2 * 36e5);
      linhas.push(`DTSTART:${utc(a)}`, `DTEND:${utc(b)}`);
    } else linhas.push(`DTSTART;VALUE=DATE:${dia.replace(/-/g, '')}`, `DTEND;VALUE=DATE:${R.somaDias(dia, 1).replace(/-/g, '')}`);
    linhas.push(`SUMMARY:${escIcs(t.titulo)}`);
    if (local) linhas.push(`LOCATION:${escIcs(local)}`);
    const desc = [t.hora_servir ? `Servir às ${t.hora_servir}` : '', t.dados?.obs || ''].filter(Boolean).join('\n');
    if (desc) linhas.push(`DESCRIPTION:${escIcs(desc)}`);
    for (const g of ['-P1D', ...(inicio ? ['-PT2H'] : [])]) linhas.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escIcs(t.titulo)}`, `TRIGGER:${g}`, 'END:VALARM');
    linhas.push('END:VEVENT');
  }
  return [...linhas, 'END:VCALENDAR', ''].map(dobra).join('\r\n');
}

// ---------- pacotes ----------
export function usoDoPacote(p, trabalhos, hoje) {
  const conta = (s) => trabalhos.filter((t) => t.pacote_id === p.id && t.status === s).reduce((n, t) => n + diasDoTrabalho(t).length, 0);
  const usados = conta('feito'), agendados = conta('agendado'), livres = p.total - usados - agendados;
  const vencido = !!p.validade && p.validade < hoje;
  const renovar = !p.encerrado && (vencido || p.total - usados <= 1 || (!!p.validade && p.validade <= R.somaDias(hoje, 7)));
  return { usados, agendados, livres, vencido, renovar };
}

// ---------- financeiro ----------
const diaDe = (x) => String(x || '').slice(0, 10);
const ABERTOS = ['aprovado', 'nota_emitida'];
/** O que entrou, pela data do pagamento. Reembolsos ficam de fora: não são receita. */
export function recebimentos({ fechamentos = [], orcamentos = [], pacotes = [] }) {
  const l = [];
  for (const f of fechamentos) if (f.status === 'pago') l.push({ data: f.pago_em || diaDe(f.atualizado_em) || f.fim, nome: 'Contrato mensal', detalhe: f.referencia.split('-').reverse().join('/'), valor: Number(f.valor_nota) || 0, rota: `fechamento/${f.referencia}` });
  for (const o of orcamentos) {
    const sinal = o.sinal_pago_em ? Number(o.sinal_valor) || 0 : 0, nome = o.cliente?.nome || 'Cliente a definir', rota = `orcamentos/${o.id}`;
    if (sinal) l.push({ data: o.sinal_pago_em, nome, detalhe: `Sinal do orçamento nº ${o.numero}`, valor: sinal, rota });
    if (o.status === 'pago' && o.valor - sinal > 0) l.push({ data: o.pago_em || diaDe(o.atualizado_em), nome, detalhe: `Orçamento nº ${o.numero}`, valor: R.centavos(o.valor - sinal), rota });
  }
  for (const p of pacotes) if (!p.orcamento_id && p.pago_em && Number(p.valor)) l.push({ data: p.pago_em, nome: p.cliente || 'Pacote', detalhe: p.nome, valor: Number(p.valor), rota: `clientes/${p.cliente_id}` });
  return l.sort((a, b) => b.data.localeCompare(a.data));
}
/** O que falta entrar, do mais atrasado para o mais distante. */
export function aReceber({ fechamentos = [], orcamentos = [], pacotes = [], porFechar = [] }, hoje) {
  const l = [];
  for (const f of fechamentos) if (f.status !== 'pago') l.push({ data: R.diaUtilDoMesSeguinte(f.fim, 5), nome: 'Contrato mensal', detalhe: f.referencia.split('-').reverse().join('/'), valor: Number(f.valor_nota) || 0, rota: `fechamento/${f.referencia}` });
  for (const f of porFechar) l.push({ data: R.diaUtilDoMesSeguinte(f.periodo.fim, 5), nome: 'Contrato mensal', detalhe: `${f.periodo.nome}, período ainda não fechado`, valor: f.valorNota, rota: `fechamento/${f.periodo.referencia}` });
  for (const o of orcamentos) if (ABERTOS.includes(o.status)) {
    const sinal = o.sinal_pago_em ? Number(o.sinal_valor) || 0 : 0;
    if (o.valor - sinal > 0) l.push({ data: o.data_servico || '', nome: o.cliente?.nome || 'Cliente a definir', detalhe: `Orçamento nº ${o.numero}${sinal ? ', sinal já recebido' : ''}`, valor: R.centavos(o.valor - sinal), rota: `orcamentos/${o.id}` });
  }
  for (const p of pacotes) if (!p.orcamento_id && !p.pago_em && Number(p.valor)) l.push({ data: p.inicio, nome: p.cliente || 'Pacote', detalhe: p.nome, valor: Number(p.valor), rota: `clientes/${p.cliente_id}` });
  return l.map((x) => ({ ...x, atrasado: !!x.data && x.data < hoje })).sort((a, b) => (a.data || '9').localeCompare(b.data || '9'));
}
