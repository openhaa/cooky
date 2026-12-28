// Página pública da Chef.
import { chama, el } from './publico.js';

const raiz = document.getElementById('conteudo');
const linhas = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
try {
  const p = await chama('pagina_chef');
  if (!p) raiz.replaceChildren(el('p', { className: 'mudo centro', textContent: 'Esta página ainda não está no ar.' }));
  else {
    const d = String(p.whatsapp || '').replace(/\D/g, ''), tel = d.length === 10 || d.length === 11 ? '55' + d : d.length >= 12 ? d : '';
    const insta = (String(p.instagram || '').match(/^(?:https?:\/\/(?:www\.)?instagram\.com\/)?@?([\w.]+)/) || [])[1];
    const contato = () => el('div', { className: 'botoes' }, tel ? el('a', { className: 'btn', href: `https://wa.me/${tel}?text=${encodeURIComponent('Olá, Chef Lenita! Vi a sua página e gostaria de um orçamento.')}`, target: '_blank', rel: 'noopener', textContent: 'Pedir orçamento no WhatsApp' }) : '',
      insta ? el('a', { className: 'btn claro', href: `https://www.instagram.com/${insta}`, target: '_blank', rel: 'noopener', textContent: 'Instagram' }) : '');
    const fotos = (p.fotos || []).filter((f) => /^data:image\/jpeg;base64,/.test(f.imagem)), servicos = linhas(p.servicos);
    raiz.replaceChildren(el('section', { className: 'abertura' }, el('h1', { textContent: 'Lenita Nogueira' }), el('p', { className: 'detalhe', textContent: 'Chef de Cozinha' }), ...linhas(p.apresentacao).map((x) => el('p', { textContent: x })), p.regiao ? el('p', { className: 'mudo', textContent: `Atende em ${p.regiao}` }) : '', contato()),
      ...(servicos.length ? [el('section', {}, el('h2', { textContent: 'O que eu faço' }), el('ul', { className: 'servicos' }, ...servicos.map((x) => el('li', { textContent: x }))))] : []),
      ...(fotos.length ? [el('section', { className: 'galeria' }, ...fotos.map((f) => el('figure', {}, el('img', { src: f.imagem, alt: f.legenda || 'Prato da Chef Lenita', loading: 'lazy' }), f.legenda ? el('figcaption', { textContent: f.legenda }) : '')))] : []),
      ...((p.cardapios || []).length ? [el('section', {}, el('h2', { textContent: 'Cardápios' }), el('div', { className: 'cardapios' }, ...p.cardapios.map((c) => el('article', { className: 'cartao' }, el('h3', { textContent: c.nome }), ...(c.itens || []).map((x) => el('p', { textContent: x }))))))] : []),
      el('section', { className: 'centro' }, el('h2', { textContent: 'Vamos cozinhar?' }), contato()));
  }
} catch (e) { raiz.replaceChildren(el('p', { className: 'mudo centro', textContent: e.message })); }
