// Página em que o cliente aprova o cardápio ou pede troca.
import { chama, el } from './publico.js';

const raiz = document.getElementById('conteudo'), token = location.hash.slice(1);
const mostra = (...n) => raiz.replaceChildren(...n);
const dataBR = (s) => (s ? s.split('-').reverse().join('/') : '');
const recado = (titulo, texto) => mostra(el('section', { className: 'cartao' }, el('h1', { textContent: titulo }), el('p', { className: 'mudo', textContent: texto })));

function resumo(c) {
  const r = c.resposta || { pratos: [] };
  mostra(el('h1', { textContent: 'Resposta enviada' }), el('p', { className: 'mudo', textContent: `A Chef Lenita já recebeu a sua resposta sobre ${c.titulo}. Para mudar algo, fale direto com ela.` }),
    el('section', { className: 'cartao' }, ...c.pratos.map((p, i) => el('div', { className: 'prato' }, el('b', { textContent: p.nome }), el('p', { className: 'mudo', textContent: r.pratos[i]?.ok ? 'Aprovado' : `Pediu troca${r.pratos[i]?.pedido ? `: ${r.pratos[i].pedido}` : ''}` })))));
}
function formulario(c) {
  const form = el('form', { autocomplete: 'off' });
  const pratos = c.pratos.map((p, i) => {
    const pedido = el('textarea', { name: `t${i}`, maxLength: 300, placeholder: 'O que prefere no lugar?' }), caixa = el('label', { className: 'campo', hidden: true }, el('span', { textContent: 'Pedido de troca' }), pedido);
    const op = (v, t) => { const r = el('input', { type: 'radio', name: `p${i}`, value: v, required: true }); r.onchange = () => { caixa.hidden = v === 'sim'; }; return el('label', {}, r, el('span', { textContent: t })); };
    return el('fieldset', { className: 'cartao' }, el('legend', { textContent: p.nome }), p.descricao ? el('p', { className: 'mudo', textContent: p.descricao }) : '', el('div', { className: 'escolha' }, op('sim', 'Aprovar'), op('nao', 'Pedir troca')), caixa);
  });
  const erro = el('p', { className: 'erro', role: 'alert' }), bt = el('button', { className: 'btn', textContent: 'Enviar resposta' });
  const todos = el('button', { type: 'button', className: 'btn claro', textContent: 'Aprovar tudo' });
  todos.onclick = () => form.querySelectorAll('input[value=sim]').forEach((x) => { x.checked = true; x.onchange(); });
  form.append(todos, ...pratos, el('section', { className: 'cartao' }, el('label', { className: 'campo' }, el('span', { textContent: 'Seu nome' }), el('input', { name: 'nome', maxLength: 80, required: true, autocomplete: 'name' })),
    el('label', { className: 'campo' }, el('span', { textContent: 'Algum recado? (opcional)' }), el('textarea', { name: 'comentario', maxLength: 1000 }))), erro, bt);
  form.onsubmit = async (ev) => {
    ev.preventDefault(); erro.textContent = ''; bt.disabled = true; bt.textContent = 'Enviando…';
    const v = new FormData(form), resposta = { nome: v.get('nome').trim(), comentario: v.get('comentario').trim(), pratos: c.pratos.map((_, i) => ({ ok: v.get(`p${i}`) === 'sim', pedido: v.get(`p${i}`) === 'sim' ? '' : v.get(`t${i}`).trim() })) };
    try { await chama('responder_cardapio', { p_token: token, p_resposta: resposta }); resumo({ ...c, resposta }); scrollTo(0, 0); } catch (e) { erro.textContent = e.message; bt.disabled = false; bt.textContent = 'Enviar resposta'; }
  };
  mostra(el('h1', { textContent: c.titulo }), el('p', { className: 'mudo', textContent: `${c.data ? `Cardápio para ${dataBR(c.data)}. ` : ''}Aprove cada prato ou peça uma troca.` }), form);
}
try {
  const c = token ? await chama('ver_cardapio', { p_token: token }) : null;
  if (!c) recado('Link não encontrado', 'Este link venceu ou foi trocado por outro. Peça um novo para a Chef Lenita.');
  else if (c.status === 'respondido') resumo(c); else formulario(c);
} catch (e) { recado('Não abriu', e.message); }
