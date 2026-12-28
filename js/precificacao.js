// Cálculo do preço justo dos orçamentos da Chef Lenita.
// Funções puras, sem tela nem banco (testes em tests/precificacao.test.mjs).
import { feriadosNacionais, pascoa, periodosAte, valorHoraEm, centavos } from './regras.js';

/** Valores de partida. Tudo pode ser mudado em Orçamentos > Meus valores. */
export const VALORES_PADRAO = {
  hora: 75,              // hora avulsa: hora do contrato mensal (R$ 58,34) + ~30%, porque trabalho avulso não garante mês cheio
  ajudante: 200,         // diária de um ajudante
  km: 1.2,               // custo por km do carro (combustível + desgaste)
  cozinhaPorMarmita: 2,  // gás, luz, água e limpeza por marmita, na cozinha dela
  perdaPct: 8,           // sobra e perda de ingredientes
  taxaCompraPct: 10,     // quando ela compra e adianta o dinheiro
  fimDeSemanaPct: 20,
  feriadoPct: 50,
  dataEspecialPct: 100,  // Natal, Ano-Novo e vésperas
  noturnoPct: 20,        // horas depois das 22h
  urgenciaPct: 20,
  margemServicoPct: 10,  // imprevistos, utensílios, DAS
  margemMarmitaPct: 20,
  negociacaoPct: 15,     // folga do valor para abrir a conversa
};

export const TIPOS = {
  marmita: { nome: 'Marmitas', unidade: 'marmita', nota: 'produto' },
  chef: { nome: 'Chef na casa do cliente', unidade: 'pessoa', nota: 'servico' },
  evento: { nome: 'Evento ou bufê', unidade: 'pessoa', nota: 'servico' },
  semana: { nome: 'Cozinhar para a semana', unidade: 'pessoa', nota: 'servico' },
  outro: { nome: 'Outro serviço', unidade: 'pessoa', nota: 'servico' },
};
export const COMPLEXIDADES = {
  simples: { nome: 'Simples (dia a dia)', pct: 0 },
  elaborado: { nome: 'Elaborado (várias etapas)', pct: 15 },
  alta: { nome: 'Alta gastronomia', pct: 30 },
};
export const INGREDIENTES = {
  cliente: 'O cliente compra e entrega',
  reembolso: 'Ela compra e o cliente reembolsa',
  incluso: 'Ela compra, incluído no preço',
};

export const ENTRADA_PADRAO = {
  tipo: 'chef', data: '', quantidade: 6, dias: 1,
  hPlanejamento: 1, hCompras: 0, hPreparo: 5, hServico: 0, hDeslocamento: 1, hNoturnas: 0,
  complexidade: 'simples', ingredientes: 'cliente', custoIngredientes: 0, custoEmbalagem: 0,
  km: 0, pedagio: 0, ajudantes: 0, outrosCustos: 0, dia: 'auto', urgente: false, descontoPct: 0, valorComparar: 0,
};

const n = (v) => { const x = Number(v); return Number.isFinite(x) && x > 0 ? x : 0; };

/** Que tipo de dia é: define o acréscimo da mão de obra. */
export function tipoDeDia(data) {
  if (!data) return 'comum';
  if (['12-24', '12-25', '12-31', '01-01'].includes(data.slice(5))) return 'especial';
  const ano = Number(data.slice(0, 4));
  if (feriadosNacionais(ano).has(data) || pascoa(ano) === data) return 'feriado';
  const dow = new Date(data + 'T00:00:00Z').getUTCDay();
  return dow === 0 || dow === 6 ? 'fimDeSemana' : 'comum';
}
export const NOME_DIA = { comum: 'dia comum', fimDeSemana: 'fim de semana', feriado: 'feriado', especial: 'Natal ou Ano-Novo' };

const reais = (v) => (Math.round(v * 100) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const horas = (h) => `${String(Math.round(h * 100) / 100).replace('.', ',')} h`;
const paraCima = (v, passo) => centavos(Math.ceil(Math.round((v / passo) * 1e6) / 1e6) * passo);

/**
 * Preço justo = (mão de obra + custos) ÷ (1 − margem).
 * Horas, km e ajudantes são por dia de trabalho; o planejamento é uma vez só.
 * Reembolso de ingredientes fica fora do preço e da nota.
 */
export function calculaOrcamento(entrada, valores = {}) {
  const v = { ...VALORES_PADRAO, ...valores };
  const e = { ...ENTRADA_PADRAO, ...entrada };
  const marmita = e.tipo === 'marmita';
  const dias = Math.max(1, Math.round(n(e.dias)));
  const quantidade = Math.max(1, Math.round(n(e.quantidade)));
  const unidades = marmita ? quantidade * dias : quantidade;
  const hora = n(v.hora);
  const mao = [], custos = [];
  const poe = (lista, nome, valor, conta = '') => { if (valor > 0.004) lista.push({ nome, valor: centavos(valor), conta }); };

  // ----- mão de obra -----
  const hPlan = n(e.hPlanejamento);
  const hNoDia = (n(e.hPreparo) + n(e.hServico) + n(e.hDeslocamento)) * dias;
  const hTotal = hPlan + n(e.hCompras) * dias + hNoDia;
  poe(mao, 'Horas de trabalho', hTotal * hora, `${horas(hTotal)} × R$ ${reais(hora)}`);
  const cx = COMPLEXIDADES[e.complexidade] || COMPLEXIDADES.simples;
  const hCozinha = hPlan + (n(e.hPreparo) + n(e.hServico)) * dias;
  poe(mao, `Cardápio: ${cx.nome.replace(/ \(.*/, '').toLowerCase()}`, hCozinha * hora * cx.pct / 100, `+${cx.pct}% em ${horas(hCozinha)}`);
  // Em trabalhos de vários dias o acréscimo não é automático: a data é só a do início.
  const dia = NOME_DIA[e.dia] ? e.dia : dias > 1 ? 'comum' : tipoDeDia(e.data);
  const pctDia = { comum: 0, fimDeSemana: n(v.fimDeSemanaPct), feriado: n(v.feriadoPct), especial: n(v.dataEspecialPct) }[dia];
  poe(mao, `Acréscimo de ${NOME_DIA[dia]}`, hNoDia * hora * pctDia / 100, `+${pctDia}% em ${horas(hNoDia)}`);
  const hNoite = Math.min(n(e.hNoturnas) * dias, hNoDia);
  poe(mao, 'Depois das 22h', hNoite * hora * n(v.noturnoPct) / 100, `+${n(v.noturnoPct)}% em ${horas(hNoite)}`);
  if (e.urgente) poe(mao, 'Pedido em cima da hora', mao.reduce((t, x) => t + x.valor, 0) * n(v.urgenciaPct) / 100, `+${n(v.urgenciaPct)}%`);

  // ----- custos -----
  const ingr = n(e.custoIngredientes) * (marmita ? unidades : 1);
  let reembolso = 0;
  if (e.ingredientes === 'incluso') {
    poe(custos, 'Ingredientes', ingr * (1 + n(v.perdaPct) / 100), `com ${n(v.perdaPct)}% de perda`);
    poe(custos, 'Compra e adiantamento', ingr * n(v.taxaCompraPct) / 100, `${n(v.taxaCompraPct)}% dos ingredientes`);
  } else if (e.ingredientes === 'reembolso') reembolso = centavos(ingr);
  if (marmita) {
    poe(custos, 'Embalagens', n(e.custoEmbalagem) * unidades, `${unidades} × R$ ${reais(n(e.custoEmbalagem))}`);
    poe(custos, 'Gás, luz e limpeza', n(v.cozinhaPorMarmita) * unidades, `${unidades} × R$ ${reais(n(v.cozinhaPorMarmita))}`);
  } else poe(custos, 'Embalagens e descartáveis', n(e.custoEmbalagem));
  const km = n(e.km) * dias;
  poe(custos, 'Transporte', km * n(v.km), `${String(km).replace('.', ',')} km × R$ ${reais(n(v.km))}`);
  poe(custos, 'Pedágio, estacionamento ou app', n(e.pedagio) * dias);
  const aj = Math.round(n(e.ajudantes)) * dias;
  // O ajudante também trabalha no feriado: a diária dele recebe o mesmo acréscimo.
  poe(custos, 'Ajudantes', aj * n(v.ajudante) * (1 + pctDia / 100), `${aj} × R$ ${reais(n(v.ajudante) * (1 + pctDia / 100))}`);
  poe(custos, 'Outros custos', n(e.outrosCustos));

  const soma = (l) => centavos(l.reduce((t, x) => t + x.valor, 0));
  const totalMao = soma(mao), totalCustos = soma(custos);
  const margemPct = Math.min(90, marmita ? n(v.margemMarmitaPct) : n(v.margemServicoPct));
  const base = totalMao + totalCustos;
  const cheio = base / (1 - margemPct / 100);
  const desconto = cheio * Math.min(100, n(e.descontoPct)) / 100;
  // Marmita arredonda por unidade (R$ 0,50); serviço, no total (R$ 10).
  const arredonda = (x) => (marmita ? centavos(paraCima(x / unidades, 0.5) * unidades) : paraCima(x, 10));
  const minimo = arredonda(base);
  const justo = arredonda(cheio - desconto);
  const abertura = arredonda((cheio - desconto) * (1 + n(v.negociacaoPct) / 100));
  const ganhoHora = (valor) => (hTotal > 0 ? centavos((valor - totalCustos) / hTotal) : null);
  return {
    tipo: e.tipo, dia, unidades, unidade: (TIPOS[e.tipo] || TIPOS.outro).unidade, horas: hTotal,
    mao, custos, totalMao, totalCustos, margemPct, margem: centavos(cheio - base), desconto: centavos(desconto),
    minimo, justo, abertura, porUnidade: centavos(justo / unidades), reembolso,
    ganhoHora: ganhoHora(justo),
    comparado: n(e.valorComparar) ? { valor: n(e.valorComparar), ganhoHora: ganhoHora(n(e.valorComparar)), diferenca: centavos(justo - n(e.valorComparar)) } : null,
  };
}

/** Referências de mercado encontradas em dez/2026 (servem de termômetro, não entram na conta). */
export const MERCADO = {
  hora: { min: 34, max: 108, fonte: 'hora de personal chef em São Paulo, FreelaSemCrise 2026' },
  marmita: { min: 22.16, max: 28.85, fonte: 'marmitex pequeno e grande em restaurantes de BH, Mercado Mineiro set/2026' },
  chef: { min: 150, max: 450, fonte: 'jantar com chef em casa para 2 a 8 pessoas, por pessoa, Catraca Livre fev/2026' },
};

/** Teto anual do MEI: LC 238/2026 para 2027 em diante. */
export const tetoMei = (ano) => (ano >= 2028 ? 140000 : ano === 2027 ? 110000 : 81000);
const CONTA_NO_TETO = ['aprovado', 'nota_emitida', 'pago'];
/** Receita do ano: notas do contrato mensal (as futuras pelo mínimo) + orçamentos aprovados + pacotes sem orçamento. */
export function receitaDoAno(ano, { config, fechamentos = [], orcamentos = [], pacotes = [], ignorar = null }) {
  let contrato = 0;
  for (const p of periodosAte(`${ano}-12-31`, config).filter((x) => x.fim.startsWith(String(ano)))) {
    const fx = fechamentos.find((f) => f.referencia === p.referencia);
    contrato += fx ? Number(fx.valor_nota) || 0 : centavos(config.horasMinimasMes * valorHoraEm(p.fim, config));
  }
  const avulsos = orcamentos.filter((o) => o.id !== ignorar && CONTA_NO_TETO.includes(o.status) && (o.data_servico || o.criado_em || '').startsWith(String(ano)))
    .reduce((t, o) => t + Number(o.valor || 0), 0)
    + pacotes.filter((p) => !p.orcamento_id && (p.inicio || '').startsWith(String(ano))).reduce((t, p) => t + Number(p.valor || 0), 0);
  return { ano, teto: tetoMei(ano), contrato: centavos(contrato), avulsos: centavos(avulsos), total: centavos(contrato + avulsos) };
}
