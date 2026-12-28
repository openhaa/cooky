import test from 'node:test';
import assert from 'node:assert/strict';
import { ideiasDePost, legendaDoTrabalho, datasDoAno } from '../js/ideias-post.js';

const trabalho = { id: 't1', status: 'feito', titulo: 'Almoço da Maria', data: '2027-03-01', data_fim: '2027-03-01', dados: { endereco: 'Rua X, 10', pratos: [{ nome: 'Risoto de limão' }, { nome: 'Salada de figo' }] } };

test('a legenda do trabalho traz os pratos e nunca o cliente ou o endereço', () => {
  const l = legendaDoTrabalho(trabalho, 'Itu e região');
  assert.match(l, /risoto de limão e salada de figo/);
  assert.match(l, /Atendo em Itu e região/);
  assert.doesNotMatch(l, /Maria|Rua X/);
});
test('datas móveis', () => {
  const d = Object.fromEntries(datasDoAno(2027).map((x) => [x.id, x.data]));
  assert.equal(d.maes, '2027-05-09'); assert.equal(d.pais, '2027-08-08'); assert.equal(d.pascoa, '2027-03-28');
});
test('trabalho recente vem primeiro, some depois de marcado ou de 10 dias', () => {
  const base = { hoje: '2027-03-05', trabalhos: [trabalho] };
  assert.equal(ideiasDePost(base)[0].trabalho, 't1');
  assert.ok(!ideiasDePost({ ...base, feitas: ['trabalho-t1'] }).some((x) => x.trabalho));
  assert.ok(!ideiasDePost({ ...base, hoje: '2027-03-12' }).some((x) => x.trabalho));
  assert.ok(!ideiasDePost({ ...base, trabalhos: [{ ...trabalho, status: 'agendado' }] }).some((x) => x.trabalho));
});
test('Natal entra 45 dias antes e sai no dia seguinte', () => {
  const tem = (hoje) => ideiasDePost({ hoje }).some((x) => x.id === 'natal-2027');
  assert.deepEqual(['2027-11-09', '2027-11-10', '2027-12-25', '2027-12-26'].map(tem), [false, true, true, false]);
});
test('avisa quando faz tempo sem post, e nunca passa de três', () => {
  const i = ideiasDePost({ hoje: '2027-02-10', posts: [{ publicado_em: '2027-01-20T10:00:00Z' }] });
  assert.match(i.at(-1).porque, /Faz 21 dias/);
  assert.ok(ideiasDePost({ hoje: '2027-03-05', trabalhos: [1, 2, 3, 4].map((n) => ({ ...trabalho, id: 't' + n })) }).length === 3);
});
