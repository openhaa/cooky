import test from 'node:test';
import assert from 'node:assert/strict';
import { juntaEstados, passosNovos } from '../js/tutorial.js';
import { GUIAS, guiasDaTela, guiaDoFormulario } from '../js/tutorial-textos.js';

test('junta o que foi visto no celular e no computador', () => {
  const r = juntaEstados({ desde: 0, vistos: ['inicio'] }, { desde: 0, vistos: ['horas', 'inicio'], desligado: true });
  assert.deepEqual(r, { desde: 0, desligado: true, vistos: ['inicio', 'horas'] });
});
test('o recomeço mais novo vale sozinho, dos dois lados', () => {
  const velho = { desde: 1, vistos: ['inicio', 'horas'], desligado: true }, novo = { desde: 2, vistos: ['agenda'] };
  for (const r of [juntaEstados(velho, novo), juntaEstados(novo, velho)]) assert.deepEqual(r, { desde: 2, desligado: false, vistos: ['agenda'] });
});
test('dados ausentes ou estragados não quebram', () => {
  assert.deepEqual(juntaEstados(null, { vistos: 'x' }), { desde: 0, desligado: false, vistos: [] });
});
test('o que é comum só é explicado uma vez', () => {
  const temPeriodo = (vistos) => passosNovos(GUIAS.reembolsos, vistos).some((p) => p.comum === 'periodo');
  assert.equal(temPeriodo([]), true);
  assert.equal(temPeriodo(['c:periodo']), false);
});
test('toda tela aponta para guias que existem, e todo guia é usado', () => {
  const args = { pagina: [undefined, 'post-1'], fechamento: [undefined, '2026-11'], orcamentos: [undefined, 'novo', 'valores', 'editar-1', '1'], agenda: [undefined, 'compras', '1'], clientes: [undefined, '1'] };
  const usados = new Set();
  for (const t of ['inicio', 'horas', 'receitas', 'orcamentos', 'agenda', 'clientes', 'financeiro', 'reembolsos', 'fechamento', 'pagina', 'ajustes']) for (const a of args[t] || [undefined]) guiasDaTela(t, a).forEach((g) => usados.add(g));
  for (const f of ['fl', 'fe', 'fd', 'fp', 'fnota', 'ftr', 'fdc', 'fpr', 'fcli', 'fpac']) guiaDoFormulario(f).forEach((g) => usados.add(g));
  assert.deepEqual([...usados].sort(), Object.keys(GUIAS).sort());
});
test('textos curtos o bastante para o balão', () => {
  for (const [id, g] of Object.entries(GUIAS)) for (const p of g.passos) {
    assert.ok(p.titulo && p.texto, id);
    assert.ok(p.titulo.length <= 40 && p.texto.length <= 150, `${id}: ${p.titulo} (${p.texto.length})`);
  }
});
