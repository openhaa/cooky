import assert from 'node:assert/strict';
import { calculaOrcamento, tipoDeDia, receitaDoAno, VALORES_PADRAO } from '../js/precificacao.js';
import { CONFIG_PADRAO } from '../js/regras.js';

// tipo de dia
assert.equal(tipoDeDia('2026-12-25'), 'especial');
assert.equal(tipoDeDia('2027-03-28'), 'feriado'); // Páscoa
assert.equal(tipoDeDia('2027-04-21'), 'feriado');
assert.equal(tipoDeDia('2027-01-09'), 'fimDeSemana');
assert.equal(tipoDeDia('2027-01-11'), 'comum');

// Almoço de Natal: 1 h planejando + 5 h cozinhando + 1 h de ida e volta, cliente compra tudo
const natal = { tipo: 'chef', data: '2026-12-25', quantidade: 6, hPlanejamento: 1, hPreparo: 5, hDeslocamento: 1, km: 20, valorComparar: 500 };
const r = calculaOrcamento(natal);
assert.equal(r.horas, 7);
assert.equal(r.totalMao, 975);          // 7 × 75 + 100% em 6 h
assert.equal(r.totalCustos, 24);
assert.equal(r.minimo, 1000);
assert.equal(r.justo, 1110);            // 999 / 0,9
assert.equal(r.comparado.ganhoHora, 68); // (500 − 24) / 7
assert.equal(r.comparado.diferenca, 610);
// o mesmo almoço num dia comum
assert.equal(calculaOrcamento({ ...natal, data: '2027-01-11' }).justo, 610); // 549 / 0,9
// cardápio elaborado vale sobre planejamento e cozinha, não sobre deslocamento
assert.equal(calculaOrcamento({ ...natal, data: '2027-01-11', complexidade: 'elaborado' }).totalMao, 592.5);

// Marmitas: 30 por dia, 20 dias
const m = calculaOrcamento({ tipo: 'marmita', data: '2027-01-11', quantidade: 30, dias: 20, hPlanejamento: 0, hCompras: 0.5, hPreparo: 4, hDeslocamento: 0.5,
  ingredientes: 'incluso', custoIngredientes: 8, custoEmbalagem: 1.2, km: 15 });
assert.equal(m.unidades, 600);
assert.equal(m.totalMao, 7500);
assert.equal(m.totalCustos, 5184 + 480 + 720 + 1200 + 360);
assert.equal(m.porUnidade, 32.5);        // 15.444 / 0,8 / 600 = 32,175
assert.equal(m.justo, 19500);
// trabalho de vários dias começando no sábado não vira tudo fim de semana
assert.equal(calculaOrcamento({ tipo: 'marmita', data: '2027-01-09', dias: 5 }).dia, 'comum');
assert.equal(calculaOrcamento({ tipo: 'marmita', data: '2027-01-09', dias: 2, dia: 'fimDeSemana' }).dia, 'fimDeSemana');

// reembolso fica fora do preço
const re = calculaOrcamento({ ...natal, ingredientes: 'reembolso', custoIngredientes: 400 });
assert.equal(re.justo, 1110); assert.equal(re.reembolso, 400);
// entradas vazias ou inválidas não quebram a conta
const z = calculaOrcamento({ hPlanejamento: '', hPreparo: 'x', hDeslocamento: -2 });
assert.equal(z.justo, 0); assert.equal(z.ganhoHora, null);
assert.equal(VALORES_PADRAO.hora, 75);

// teto do MEI
const t = receitaDoAno(2027, { config: CONFIG_PADRAO, orcamentos: [
  { id: 'a', status: 'aprovado', valor: 1000, data_servico: '2027-02-01' }, { id: 'b', status: 'enviado', valor: 9000, data_servico: '2027-02-01' },
  { id: 'c', status: 'pago', valor: 500, data_servico: '2026-12-25' }] });
assert.deepEqual(t, { ano: 2027, teto: 110000, contrato: 84009.6, avulsos: 1000, total: 85009.6 });
console.log('ok');
