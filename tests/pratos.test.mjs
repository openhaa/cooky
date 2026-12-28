import assert from 'node:assert/strict';
import * as L from '../js/pratos.js';

const ids = (l) => l.map(([k]) => k);
const REF = ids(L.REFEICOES), MARCAS = [...ids(L.OCASIOES), ...ids(L.RESTRICOES), ...ids(L.PROTEINAS)];
const tem = (p, re) => p.ingredientes.map(L.normaliza).filter((i) => re.test(i));

// Ingredientes que derrubam cada restrição (sem acento). Exceções seguras saem antes.
const seguroGluten = /farinha de (mandioca|milho)|cuscuz nordestino/;
const GLUTEN = /trigo|farinha de rosca|\bpa(o|es)\b|brioche|massa|macarrao|aveia|biscoito|cuscuz marroquino|shoyu|cerveja|cevada|centeio|tender/;
const seguroLeite = /leite de coco|sem leite|cacau/;
const LEITE = /leite|manteiga|queijo|requeijao|iogurte|coalhada|nata|parmesao|mucarela|gorgonzola|ricota|chocolate|sorvete|natas/;
const CARNE = /frango|peru|pato|carne|porco|pernil|lombo|bacon|linguica|torresmo|presunto|tender|peixe|salmao|atum|tilapia|bacalhau|camarao|polvo|vongole|anchova|cordeiro|gelatina|costelinha/;
const ANIMAL = /\bovos?\b|mel$|maionese/;

const codigos = new Set();
for (const p of L.PRATOS) {
  assert.ok(p.nome && p.ideia && p.variacao && p.ingredientes.length, `linha incompleta: ${p.nome}`);
  assert.ok(!codigos.has(p.codigo), `repetido: ${p.nome}`); codigos.add(p.codigo);
  assert.ok(p.refeicoes.length && p.refeicoes.every((r) => REF.includes(r)), `refeição inválida: ${p.nome}`);
  for (const m of p.marcas) assert.ok(MARCAS.includes(m), `marca inválida ${m}: ${p.nome}`);
  const m = new Set(p.marcas);
  if (m.has('sg')) assert.deepEqual(tem(p, GLUTEN).filter((i) => !seguroGluten.test(i)), [], `tem glúten: ${p.nome}`);
  if (m.has('sl')) assert.deepEqual(tem(p, LEITE).filter((i) => !seguroLeite.test(i)), [], `tem lactose: ${p.nome}`);
  if (m.has('veg')) assert.deepEqual(tem(p, CARNE), [], `tem carne: ${p.nome}`);
  if (m.has('vegano')) assert.deepEqual(tem(p, ANIMAL), [], `não é vegano: ${p.nome}`);
  // e o contrário: prato sem nada que impeça deveria estar marcado
  if (!m.has('sg')) assert.ok(tem(p, GLUTEN).length || tem(p, /mostarda/).length, `faltou sem glúten? ${p.nome}`);
  if (!m.has('sl')) assert.ok(tem(p, LEITE).length, `faltou sem lactose? ${p.nome}`);
  if (!m.has('veg')) assert.ok(tem(p, CARNE).length, `faltou vegetariano? ${p.nome}`);
}
for (const r of REF) assert.ok(L.PRATOS.filter((p) => p.refeicoes.includes(r)).length >= 15, `poucas ideias: ${r}`);

assert.deepEqual(['03:00', '07:30', '10:10', '12:00', '16:00', '20:00'].map(L.refeicaoDaHora), ['jantar', 'cafe', 'brunch', 'almoco', 'lanche', 'jantar']);

const salvos = [{ id: 'a', codigo: 'galinhada-goiana', favorito: true, anotacao: 'Menos pequi' },
  { id: 'b', nome: 'Torta da Lenita', favorito: false, dados: { refeicoes: ['almoco'], marcas: ['vegano'], ingredientes: ['grão-de-bico'] } }];
const livro = L.montaLivro(salvos);
assert.equal(livro.length, L.PRATOS.length + 1);
assert.deepEqual(L.filtraPratos(livro, { favoritos: true }).map((p) => p.nome), ['Galinhada goiana']);
assert.deepEqual(L.filtraPratos(livro, { proprios: true, restricoes: ['sl', 'veg'] }).map((p) => p.nome), ['Torta da Lenita']);
assert.ok(L.filtraPratos(livro, { busca: 'acafrao FRANGO' }).some((p) => p.codigo === 'galinhada-goiana'));
assert.ok(L.filtraPratos(livro, { refeicao: 'almoco', restricoes: ['vegano', 'sg'], ocasiao: 'marmita' }).length >= 4);
assert.equal(new Set(L.sorteia(livro, 3)).size, 3);
console.log(`ok: ${L.PRATOS.length} ideias`, Object.fromEntries(REF.map((r) => [r, L.PRATOS.filter((p) => p.refeicoes.includes(r)).length])));
