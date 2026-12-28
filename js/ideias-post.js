// Legendas e lembretes do que postar no Instagram.
// Funções puras, sem tela nem banco (testes em tests/ideias-post.test.mjs).
import * as R from './regras.js';

const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const fecho = (regiao) => [regiao ? `Atendo em ${regiao}.` : '', 'Orçamento pelo link da bio.'].filter(Boolean).join(' ');
const MARCAS = '#personalchef #chefemcasa #cozinhaafetiva #comidadeverdade';
export const montaLegenda = (texto, regiao = '') => `${texto}\n\n${fecho(regiao)}\n\n${MARCAS}`;

/** Só os pratos: nome do cliente, endereço e título do trabalho nunca entram no post. */
export function legendaDoTrabalho(t, regiao = '') {
  const pratos = (t.dados?.pratos || []).map((p) => p.nome).filter(Boolean);
  return montaLegenda(pratos.length ? `Teve ${lista(pratos.map((p) => p.charAt(0).toLowerCase() + p.slice(1)))} por aqui.\n\nQual desses pratos você queria na sua mesa?` : 'Mais um dia de cozinha afetiva, com criatividade e técnica.', regiao);
}

const domingo = (ano, mes, n) => { const p = `${ano}-${String(mes).padStart(2, '0')}-01`; return R.somaDias(p, ((7 - new Date(p + 'T00:00:00Z').getUTCDay()) % 7) + (n - 1) * 7); };
/** Datas em que as pessoas procuram chef, com quantos dias antes vale começar a postar. */
export function datasDoAno(ano) {
  return [
    { id: 'pascoa', nome: 'Páscoa', data: R.pascoa(ano), antes: 28, tema: 'Mostre um prato de peixe ou a sobremesa do almoço de Páscoa', texto: 'A Páscoa está chegando e a agenda já abriu.\n\nQue tal aproveitar o almoço em família sem passar o dia na cozinha?' },
    { id: 'maes', nome: 'Dia das Mães', data: domingo(ano, 5, 2), antes: 28, tema: 'Mostre um almoço especial, com mesa posta', texto: 'No Dia das Mães, quem sempre cozinha merece sentar à mesa.\n\nEu cuido do almoço e vocês aproveitam o dia juntos.' },
    { id: 'namorados', nome: 'Dia dos Namorados', data: `${ano}-06-12`, antes: 21, tema: 'Mostre um jantar para dois', texto: 'Um jantar a dois, em casa, sem fila e sem louça.\n\nJá pensou no Dia dos Namorados?' },
    { id: 'junina', nome: 'São João', data: `${ano}-06-24`, antes: 30, tema: 'Mostre um prato de festa junina', texto: 'Milho, amendoim e cheirinho de festa junina.\n\nQual comida de São João não pode faltar para você?' },
    { id: 'pais', nome: 'Dia dos Pais', data: domingo(ano, 8, 2), antes: 21, tema: 'Mostre uma carne ou um prato de panela', texto: 'O almoço do Dia dos Pais pode ser em casa, com calma e comida boa.\n\nQual é o prato preferido do seu pai?' },
    { id: 'criancas', nome: 'Dia das Crianças', data: `${ano}-10-12`, antes: 18, tema: 'Mostre um prato colorido que criança gosta', texto: 'Comida de verdade que criança come com gosto.\n\nQual prato faz sucesso com os pequenos da sua casa?' },
    { id: 'natal', nome: 'Natal', data: `${ano}-12-25`, antes: 45, tema: 'Mostre a cuca de Natal ou um prato da ceia', texto: 'Já dá para sentir o cheirinho de Natal na cozinha.\n\nEncomendas e ceias com agenda aberta. Garanta a sua data.' },
    { id: 'anonovo', nome: 'Ano-Novo', data: `${ano}-12-31`, antes: 6, tema: 'Mostre um prato leve para a virada', texto: 'Uma mesa bonita e leve para começar bem o ano.\n\nO que não pode faltar na sua virada?' },
  ];
}
const DA_SEMANA = [
  { id: 'bastidores', titulo: 'Mostre os bastidores', porque: 'Uma foto das mãos na massa ou da bancada aproxima as pessoas de você.', texto: 'Antes do prato bonito tem muito preparo, carinho e técnica.\n\nVocê gosta de ver os bastidores da cozinha?' },
  { id: 'marmitas', titulo: 'Mostre as marmitas', porque: 'Muita gente organiza a comida da semana no fim de semana.', texto: 'A semana fica mais leve quando a comida já está pronta.\n\nMarmitas feitas com ingredientes frescos e porcionadas para você.' },
  { id: 'dica', titulo: 'Dê uma dica rápida', porque: 'Dica simples é o tipo de post que as pessoas guardam.', texto: 'Dica da Chef: (escreva aqui uma dica curta)\n\nSalve este post para não esquecer.' },
  { id: 'prato', titulo: 'Mostre o prato preferido', porque: 'Perguntar o gosto de quem segue rende comentários.', texto: 'Este é um dos pratos que mais gosto de fazer.\n\nE o seu prato preferido, qual é?' },
];
const dias = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Até três ideias, da mais para a menos urgente. "feitas" são as que ela já marcou. */
export function ideiasDePost({ hoje, trabalhos = [], posts = [], feitas = [], regiao = '' }) {
  const l = [], ano = Number(hoje.slice(0, 4));
  const recentes = trabalhos.filter((t) => t.status === 'feito' && t.dados?.pratos?.length && t.data_fim <= hoje && dias(t.data_fim, hoje) <= 10).sort((a, b) => b.data_fim.localeCompare(a.data_fim));
  for (const t of recentes) l.push({ id: `trabalho-${t.id}`, trabalho: t.id, titulo: `Mostre os pratos de ${t.titulo}`, porque: 'As fotos de um trabalho recente mostram o que você faz de verdade.', legenda: legendaDoTrabalho(t, regiao) });
  for (const d of datasDoAno(ano)) {
    const falta = dias(hoje, d.data);
    if (falta >= 0 && falta <= d.antes) l.push({ id: `${d.id}-${ano}`, titulo: d.tema, porque: falta === 0 ? `Hoje é ${d.nome}.` : `${falta === 1 ? 'Falta 1 dia' : `Faltam ${falta} dias`} para ${d.nome}.`, legenda: montaLegenda(d.texto, regiao) });
  }
  const semana = Math.floor(Date.parse(hoje) / 6048e5), s = DA_SEMANA[semana % DA_SEMANA.length];
  const ultimo = posts.map((p) => p.publicado_em?.slice(0, 10)).filter(Boolean).sort().at(-1), parado = ultimo ? dias(ultimo, hoje) : 0;
  l.push({ id: `${s.id}-${semana}`, titulo: s.titulo, porque: parado >= 10 ? `Faz ${parado} dias que não sai post novo. ${s.porque}` : s.porque, legenda: montaLegenda(s.texto, regiao) });
  return l.filter((x) => !feitas.includes(x.id)).slice(0, 3);
}
