import assert from 'node:assert/strict';
import * as K from '../js/cozinha.js';
import { receitaDoAno } from '../js/precificacao.js';
import { CONFIG_PADRAO } from '../js/regras.js';

// ingredientes escritos de vários jeitos
const i = (l) => { const x = K.leIngrediente(l); return [x.nome, x.qtd, x.un]; };
assert.deepEqual(i('1,5 kg de arroz'), ['arroz', 1500, 'g']);
assert.deepEqual(i('200g farinha de trigo'), ['farinha de trigo', 200, 'g']);
assert.deepEqual(i('3 cebolas'), ['cebolas', 3, 'un']);
assert.deepEqual(i('arroz 200 g'), ['arroz', 200, 'g']);
assert.deepEqual(i('Leite: 1 litro'), ['Leite', 1000, 'ml']);
assert.deepEqual(i('1/2 xícara de leite'), ['leite', 0.5, 'xícara']);
assert.deepEqual(i('1 1/2 kg de batata'), ['batata', 1500, 'g']);
assert.deepEqual(i('2 colheres de sopa de azeite'), ['azeite', 2, 'colher de sopa']);
assert.deepEqual(i('2 colheres (chá) de sal'), ['sal', 2, 'colher de chá']);
assert.deepEqual(i('1 dúzia de ovos'), ['ovos', 12, 'un']);
assert.deepEqual(i('1.500 g de frango'), ['frango', 1500, 'g']);
assert.deepEqual(i('sal a gosto'), ['sal', null, '']);
assert.deepEqual(i('- 2 latas de tomate'), ['tomate', 2, 'lata']);
assert.deepEqual(i('2 limões'), ['limões', 2, 'un']);
assert.equal(K.leIngrediente('  '), null);

// compras: escala por pessoas e dias, junta singular e plural, soma trabalhos
const t1 = { id: 'a', data: '2027-01-05', data_fim: '2027-01-05', status: 'agendado', titulo: 'Jantar', dados: { pessoas: 12, pratos: [
  { nome: 'Arroz', base: 4, ingredientes: '300 g de arroz\n1 cebola\nsal a gosto' }, { nome: 'Frango', base: 6, ingredientes: '1 kg de frango\n2 cebolas' }] } };
const t2 = { ...t1, id: 'b', data: '2027-01-08', data_fim: '2027-01-11', dados: { soUteis: true, pessoas: 4, pratos: [{ nome: 'Arroz', base: 4, ingredientes: '300 g arroz' }] } };
const acha = (g, n) => g.flatMap((s) => s.itens).find((x) => x.nome === n);
let g = K.listaDeCompras([t1]);
assert.equal(acha(g, 'Arroz').quantidade, '900 g'); assert.equal(acha(g, 'Cebola').quantidade, '7 un.'); assert.equal(acha(g, 'Frango').quantidade, '2 kg');
assert.equal(acha(g, 'Sal').quantidade, '');
assert.deepEqual(g.map((s) => s.setor), ['Hortifrúti', 'Açougue e peixaria', 'Mercearia']);
g = K.listaDeCompras([t1, t2]); // t2: sexta e segunda = 2 dias
assert.equal(acha(g, 'Arroz').quantidade, '1,5 kg'); assert.deepEqual(acha(g, 'Arroz').trabalhos, ['a', 'b']);
assert.equal(K.setorDe('leite de coco'), 'Mercearia'); assert.equal(K.setorDe('leite'), 'Frios e laticínios'); assert.equal(K.setorDe('ovos'), 'Frios e laticínios');
assert.equal(K.setorDe('salsa'), 'Hortifrúti'); assert.equal(K.setorDe('salmão'), 'Açougue e peixaria'); assert.equal(K.setorDe('limões'), 'Hortifrúti');
assert.equal(K.setorDe('tomates', { tomate: 'Outros' }), 'Outros'); assert.equal(K.setorDe('papel alumínio'), 'Outros');

// agenda
assert.deepEqual(K.diasDoTrabalho(t2), ['2027-01-08', '2027-01-11']);
assert.equal(K.fimEmDias('2027-01-04', 20, true), '2027-01-29'); assert.equal(K.fimEmDias('2027-01-04', 3), '2027-01-06');
assert.equal(K.nomeFeriado('2027-12-25'), 'Natal'); assert.equal(K.nomeFeriado('2027-03-26'), 'Sexta-feira Santa'); assert.equal(K.nomeFeriado('2027-03-28'), 'Páscoa'); assert.equal(K.nomeFeriado('2027-01-05'), '');
const av = K.avisosDeData({ id: 'n', data: '2027-01-08', data_fim: '2027-01-08' }, [t1, t2, { ...t2, id: 'c', status: 'cancelado' }], { agenda: { diasContrato: [5] } });
assert.deepEqual(av.map((x) => x.tipo), ['ocupado', 'contrato']);

// alergias
const ficha = { alergias: ['leite', 'castanhas'], alergiasOutras: 'kiwi, mostarda', restricoes: ['vegano', 'semgluten'] };
const al = (p, f = ficha) => K.alertasDoCardapio([p], f)[0]?.motivos || [];
assert.deepEqual(al({ nome: 'Curry', ingredientes: 'leite de coco\nnoz-moscada\narroz' }), []);
assert.ok(al({ nome: 'Salada', ingredientes: '2 kiwis' }).includes('alergia a kiwi'));
assert.ok(al({ nome: 'Risoto', ingredientes: 'queijo parmesão' }).includes('alergia a leite'));
assert.deepEqual(al({ nome: 'Bolo', ingredientes: 'farinha de arroz\novos' }), ['restrição: vegano']);
assert.deepEqual(al({ nome: 'Pão', ingredientes: 'farinha de trigo' }), ['restrição: sem glúten']);
assert.deepEqual(al({ nome: 'Peixe', ingredientes: 'tilápia' }, {}), []);

// roteiro de trás para frente
const ev = { ...t1, hora_servir: '13:00', hora_chegada: null, dados: { idaMin: 40, pratos: [{ nome: 'Peru', duracaoMin: 240, antesMin: 30 }, { nome: 'Farofa', duracaoMin: 20, antesMin: 10 }, { nome: 'Salada' }] } };
const r = K.roteiro(ev);
assert.deepEqual(r.passos.map((p) => [p.hora, p.texto]), [['07:20', 'Sair de casa'], ['08:00', 'Chegar e arrumar a cozinha'], ['08:30', 'Começar Peru'], ['12:30', 'Começar Farofa'], ['13:00', 'Servir']]);
assert.deepEqual(r.semTempo, ['Salada']); assert.equal(r.aoMesmoTempo, 1);
const v = K.roteiro({ ...ev, hora_chegada: '10:00', dados: { pratos: [{ nome: 'Pudim', duracaoMin: 60, antesMin: 900 }] } });
assert.deepEqual([v.passos[0].hora, v.passos[0].vespera, v.passos[0].antesDeChegar], ['21:00', true, true]);
assert.equal(K.roteiro({ ...ev, hora_servir: null }), null);
assert.ok(!K.sugestaoLevar({}).some((x) => x.nome === 'Batedeira')); assert.ok(K.sugestaoLevar({ equipamentos: ['Mixer'] }).some((x) => x.nome === 'Batedeira'));

// calendário
const ics = K.arquivoCalendario({ ...t2, hora_servir: '13:00', titulo: 'Almoço, família' }, { local: 'Rua A; 10', agora: new Date('2027-01-01T00:00:00Z') });
assert.equal(ics.match(/BEGIN:VEVENT/g).length, 2); assert.ok(ics.includes('DTSTART:20270108T160000Z')); assert.ok(ics.includes('SUMMARY:Almoço\\, família')); assert.ok(ics.includes('TRIGGER:-P1D'));

// pacote
const p = { id: 'p', total: 5, inicio: '2027-01-01', validade: null };
const u = K.usoDoPacote(p, [{ ...t2, pacote_id: 'p', status: 'feito' }, { ...t1, pacote_id: 'p' }], '2027-01-12');
assert.deepEqual([u.usados, u.agendados, u.livres, u.renovar], [2, 1, 2, false]);
assert.equal(K.usoDoPacote({ ...p, validade: '2027-01-15' }, [], '2027-01-12').renovar, true);

// financeiro: sinal e restante não contam em dobro; pacote ligado a orçamento não conta
const o = { id: 'o', numero: 1, valor: 1000, status: 'aprovado', data_servico: '2027-01-10', sinal_valor: 400, sinal_pago_em: '2026-12-20', cliente: { nome: 'Ana' } };
const pac = { id: 'p', cliente_id: 'c', nome: '5 dias', valor: 900, inicio: '2027-02-01', pago_em: null };
assert.deepEqual(K.recebimentos({ orcamentos: [o] }).map((x) => [x.data, x.valor]), [['2026-12-20', 400]]);
assert.deepEqual(K.recebimentos({ orcamentos: [{ ...o, status: 'pago', pago_em: '2027-01-11' }] }).map((x) => x.valor), [600, 400]);
const ar = K.aReceber({ orcamentos: [o], pacotes: [pac, { ...pac, orcamento_id: 'o' }], fechamentos: [{ referencia: '2026-11', fim: '2026-11-30', status: 'enviado', valor_nota: 7000.8 }] }, '2027-01-20');
assert.deepEqual(ar.map((x) => [x.data, x.valor, x.atrasado]), [['2026-12-07', 7000.8, true], ['2027-01-10', 600, true], ['2027-02-01', 900, false]]);
assert.equal(receitaDoAno(2027, { config: CONFIG_PADRAO, pacotes: [pac, { ...pac, orcamento_id: 'o' }] }).avulsos, 900);
console.log('ok');
