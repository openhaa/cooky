// Proposta para o cliente (texto e PDF) e dados da nota fiscal de um orçamento.
import * as R from './regras.js';
import { TIPOS } from './precificacao.js';

const digitos = (s) => String(s || '').replace(/\D/g, '');
const numeroBR = (v) => Number(v).toFixed(2).replace('.', ',');
export function telefoneWhats(t) { const d = digitos(t); return d.length === 10 || d.length === 11 ? '55' + d : d.length >= 12 ? d : ''; }
const diaDe = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const criadoEm = (o) => (o.criado_em ? diaDe(o.criado_em) : R.hojeLocal());

/** O que o cliente vê: nunca inclui horas, custos ou margem. */
export function itensProposta(o) {
  const e = o.entrada, marmita = o.tipo === 'marmita', itens = [];
  itens.push(['Serviço', TIPOS[o.tipo]?.nome || 'Serviço de chef']);
  if (e.data) itens.push([e.dias > 1 ? 'Início' : 'Data', R.dataBR(e.data)]);
  itens.push([marmita ? 'Quantidade' : 'Pessoas', marmita ? `${o.resultado.unidades} marmitas${e.dias > 1 ? ` (${e.quantidade} por dia, ${e.dias} dias)` : ''}` : String(e.quantidade)]);
  if (!marmita && e.dias > 1) itens.push(['Dias de trabalho', String(e.dias)]);
  if (e.descricao?.trim()) itens.push(['O que será feito', e.descricao.trim()]);
  itens.push(['Ingredientes', { cliente: 'por conta do cliente', incluso: 'incluídos no valor',
    reembolso: `comprados pela chef e reembolsados à parte, com comprovantes${o.resultado.reembolso ? ` (estimativa de ${R.moeda(o.resultado.reembolso)})` : ''}` }[e.ingredientes]]);
  if (marmita && e.custoEmbalagem > 0) itens.push(['Embalagens', 'incluídas no valor']);
  if (e.ajudantes > 0) itens.push(['Equipe', `chef e ${e.ajudantes} ${e.ajudantes === 1 ? 'ajudante' : 'ajudantes'}`]);
  return itens;
}
export const CANCELAMENTO_PADRAO = 'Cancelamento até 7 dias antes da data: o sinal é devolvido. Depois disso, o sinal fica como compensação pela data reservada.';
function condicoes(o) {
  const e = o.entrada, l = [];
  if (e.sinalPct > 0) l.push(`Reserva da data com sinal de ${String(e.sinalPct).replace('.', ',')}% (${R.moeda(R.centavos(o.valor * e.sinalPct / 100))}).`);
  if (e.validadeDias > 0) l.push(`Proposta válida até ${R.dataBR(R.somaDias(criadoEm(o), Math.round(e.validadeDias)))}.`);
  if (e.cancelamento?.trim()) l.push(e.cancelamento.trim());
  return l;
}
export function mensagemProposta(o, linkPratos = '') {
  const nome = (o.cliente?.nome || '').trim();
  const primeiro = digitos(o.cliente?.documento).length === 14 ? nome : nome.split(/\s+/)[0];
  const porUnid = o.tipo === 'marmita' ? ` (${R.moeda(o.valor / o.resultado.unidades)} por marmita)` : '';
  return [`Olá${primeiro ? ', ' + primeiro : ''}! Segue a proposta:`, '', ...itensProposta(o).map(([k, v]) => `${k}: ${v}`), '',
    `Valor total: ${R.moeda(o.valor)}${porUnid}`, ...condicoes(o), ...(linkPratos ? ['', `Veja alguns pratos meus: ${linkPratos}`] : []), '', 'Qualquer dúvida, fico à disposição.', 'Lenita Nogueira, Chef de Cozinha'].join('\n');
}
export const nomePdf = (o) => `Proposta ${o.numero} - Chef Lenita Nogueira.pdf`;

/** Quadrado do meio da foto. Se o Instagram não deixar copiar a imagem, volta null e a proposta leva só o link. */
async function fotoParaPdf(url) {
  try {
    const b = await createImageBitmap(await (await fetch(url, { referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(8000) })).blob());
    const l = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 600;
    c.getContext('2d').drawImage(b, (b.width - l) / 2, (b.height - l) / 2, l, l, 0, 0, 600, 600);
    return c.toDataURL('image/jpeg', 0.82);
  } catch { return null; }
}
export async function pdfProposta(o, cfg, { posts = [], link = '' } = {}) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, M = 18, roxo = [59, 25, 84], cinza = [90, 90, 100];
  try {
    const b = await (await fetch('assets/lenita-logo.png')).blob();
    const url = await new Promise((ok, erro) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = erro; f.readAsDataURL(b); });
    doc.addImage(url, 'PNG', M, 12, 42, 28.4);
  } catch { /* segue sem logo */ }
  doc.setTextColor(...roxo); doc.setFont('times', 'bold'); doc.setFontSize(22);
  doc.text('Proposta', W - M, 22, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...cinza);
  doc.text([`Nº ${o.numero} · ${R.dataBR(criadoEm(o))}`, ...(cfg.contratada.cnpj ? [`CNPJ ${cfg.contratada.cnpj}`] : [])], W - M, 29, { align: 'right' });
  doc.setDrawColor(...roxo); doc.setLineWidth(0.5); doc.line(M, 45, W - M, 45);
  doc.autoTable({ startY: 50, margin: { left: M, right: M }, theme: 'plain',
    body: [...(o.cliente?.nome ? [['Cliente', o.cliente.nome]] : []), ...itensProposta(o)],
    styles: { fontSize: 11, cellPadding: 2.4, textColor: [40, 30, 50] }, columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold', textColor: roxo } } });
  const total = [['Valor total', R.moeda(o.valor)]];
  if (o.tipo === 'marmita') total.unshift(['Valor por marmita', R.moeda(o.valor / o.resultado.unidades)]);
  doc.autoTable({ startY: doc.lastAutoTable.finalY + 6, margin: { left: M, right: M }, theme: 'plain', body: total,
    styles: { fontSize: 14, cellPadding: 4, fillColor: [243, 238, 249], textColor: roxo, fontStyle: 'bold' }, columnStyles: { 1: { halign: 'right' } } });
  let y = doc.lastAutoTable.finalY + 10;
  if (y > 260) { doc.addPage(); y = 24; }
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...cinza);
  const pix = cfg.contratada.pix ? [`Pagamento por PIX: ${cfg.contratada.pix}.`] : [];
  doc.text(doc.splitTextToSize([...condicoes(o), ...pix].join('\n'), W - 2 * M), M, y);
  if (posts.length) {
    const fotos = (await Promise.all(posts.map(async (p) => ({ p, img: p.imagem ? await fotoParaPdf(p.imagem) : null })))).filter((x) => x.img);
    y += doc.splitTextToSize([...condicoes(o), ...pix].join('\n'), W - 2 * M).length * 4.5 + 8;
    if (y + (fotos.length ? 56 : 8) > 280) { doc.addPage(); y = 24; }
    doc.setFont('times', 'bold'); doc.setFontSize(14); doc.setTextColor(...roxo); doc.text('Alguns pratos', M, y);
    fotos.forEach(({ p, img }, i) => { const x = M + i * 44; doc.addImage(img, 'JPEG', x, y + 4, 42, 42); doc.link(x, y + 4, 42, 42, { url: p.permalink }); });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(59, 89, 120);
    doc.textWithLink('Ver as fotos na internet', M, y + (fotos.length ? 52 : 6), { url: link.split('\n')[0] });
    doc.setTextColor(...cinza);
  }
  doc.setFontSize(9); doc.text('Lenita Nogueira · Chef de Cozinha', M, 287);
  return doc.output('blob');
}

// ---------- nota fiscal ----------
const PASSOS_SERVICO = [
  'Abra <b><a href="https://www.nfse.gov.br/EmissorNacional" target="_blank" rel="noopener">nfse.gov.br/EmissorNacional</a></b>, entre com a conta gov.br da Lenita e toque em <b>Emitir NFS-e</b> (emissão completa).',
  '<b>Pessoas:</b> cole a data de competência. Em IBS/CBS, marque <b>Não</b>, como na nota do contrato. Se a tela de 2027 exigir esses campos, confirme com um contador antes de emitir.',
  '<b>Tomador:</b> Brasil. Cole o CPF ou CNPJ, toque na lupa e confira o nome. Preencha e-mail, telefone e endereço.',
  '<b>Serviço:</b> informe o município onde o trabalho foi feito, o código de tributação, a NBS e a descrição.',
  '<b>Valores:</b> cole só o valor do serviço. Ingredientes reembolsados ficam fora da nota. O resto segue igual à nota do contrato mensal.',
  'Confira o resumo, toque em <b>Emitir</b>, baixe o PDF e salve o número aqui embaixo.',
];
const PASSOS_PRODUTO = [
  'No celular, instale o aplicativo gratuito <b>Nota Fiscal Fácil (NFF)</b>. A Fazenda de SP o liberou para MEI, sem certificado digital (<a href="https://portal.fazenda.sp.gov.br/servicos/nff" target="_blank" rel="noopener">página da Fazenda</a>).',
  'Entre com a conta <b>gov.br da Lenita</b> e escolha o CNPJ do MEI. A inscrição estadual precisa estar ativa e, na primeira vez, é preciso pedir o <b>credenciamento voluntário para NF-e</b> no site da Fazenda de SP.',
  '<b>Só na primeira vez:</b> cadastre o produto “Marmita”. Se o aplicativo pedir o NCM, confirme o código com um contador; depois é sempre o mesmo.',
  'Crie uma nota de <b>venda</b>, cole o CPF ou CNPJ do cliente e informe a quantidade e o valor unitário abaixo.',
  'Confira o total, emita, mande a nota para o cliente e salve o número aqui embaixo.',
];

export function dadosNota(o, cfg) {
  const c = o.cliente || {}, e = o.entrada, produto = TIPOS[o.tipo]?.nota === 'produto';
  const doc = digitos(c.documento), empresa = doc.length === 14;
  const faltam = [];
  if (!cfg.contratada.cnpj) faltam.push('CNPJ da Lenita, em Ajustes');
  if (!c.nome) faltam.push('nome do cliente');
  if (doc.length !== 11 && doc.length !== 14) faltam.push('CPF ou CNPJ do cliente');
  if (!c.endereco) faltam.push('endereço'); if (!c.cep) faltam.push('CEP'); if (!c.municipio) faltam.push('município');
  if (!e.data) faltam.push('data do trabalho');
  const quando = e.data ? (e.dias > 1 ? ` a partir de ${R.dataBR(e.data)}, ${e.dias} dias` : ` em ${R.dataBR(e.data)}`) : '';
  const extra = e.descricao?.trim() ? ' ' + e.descricao.trim().replace(/\s*\n+\s*/g, '; ').replace(/([^.!?])$/, '$1.') : '';
  const pessoa = [[empresa ? 'Cliente – CNPJ' : 'Cliente – CPF', c.documento], [empresa ? 'Cliente – razão social' : 'Cliente – nome', c.nome],
    ['Cliente – CEP', c.cep], ['Cliente – endereço', c.endereco], ['Cliente – município', c.municipio], ['Cliente – telefone', c.whatsapp], ['Cliente – e-mail', c.email]];
  if (produto) {
    const q = o.resultado.unidades, unit = o.valor / q;
    return { sigla: 'NF-e de produto', faltam, passos: PASSOS_PRODUTO,
      explicacao: 'Marmita pronta é venda de produto (ICMS), então a nota é a <b>NF-e</b>, da Secretaria da Fazenda do estado. O portal da NFS-e, usado no contrato mensal, é só para serviço, mesmo que a marmita seja chamada de bufê.',
      campos: [['Emitente (CNPJ MEI)', cfg.contratada.cnpj], ...pessoa, ['Natureza da operação', 'Venda de produção do estabelecimento'],
        ['CFOP (cliente em SP)', '5101'], ['Produto', `Refeição pronta embalada (marmita)${quando}.${extra}`], ['Quantidade', String(q)],
        ['Valor unitário', Number(unit.toFixed(6)) === Number(unit.toFixed(2)) ? numeroBR(unit) : unit.toFixed(6).replace('.', ',')], ['Valor total', numeroBR(o.valor)]] };
  }
  const nome = { chef: 'Serviço de chef de cozinha em domicílio', evento: 'Serviço de bufê e preparo de refeições para evento', semana: 'Serviço de chef de cozinha em domicílio, com preparo de refeições para a semana' }[o.tipo] || 'Serviço de chef de cozinha';
  const ingr = e.ingredientes === 'cliente' ? ' Ingredientes fornecidos pelo contratante.' : e.ingredientes === 'reembolso' ? ' Ingredientes reembolsados à parte, com comprovantes.' : '';
  return { sigla: 'NFS-e de serviço', faltam, passos: PASSOS_SERVICO,
    explicacao: 'Cozinhar para o cliente é serviço: a nota sai no mesmo portal usado para o contrato mensal. Os códigos são os dos Ajustes. As atividades de hoje do MEI são de venda de comida pronta, então confirme com um contador se falta uma atividade de serviço.'
      + (e.ingredientes === 'incluso' ? ' <b>Atenção:</b> aqui a comida está incluída no preço, e a lei cobra ICMS sobre alimentos e bebidas de bufê. Confirme com um contador se é preciso uma nota separada para essa parte.' : '')
      + (o.tipo === 'outro' ? ' Se o trabalho não for cozinhar (aula, consultoria), o código de tributação é outro.' : ''),
    campos: [['Data de competência', R.dataBR(e.data)], ['Prestador (CNPJ MEI)', cfg.contratada.cnpj], ...pessoa,
      ['Município da prestação', c.municipio], ['Código de tributação nacional', cfg.nfse.codigoTributacao], ['Item da NBS', cfg.nfse.nbs],
      ['Descrição do serviço', `${nome}${quando}, para ${e.quantidade} ${e.quantidade === 1 ? 'pessoa' : 'pessoas'}.${extra}${ingr}`],
      ['Valor do serviço', numeroBR(o.valor)], ['Valor por extenso', R.porExtenso(o.valor)]] };
}
