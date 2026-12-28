// Vitrine pública da Chef: posts do Instagram e pedido de orçamento.
import { chama, el } from './publico.js';

const raiz = document.getElementById('conteudo');
const linhas = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean);
const seguro = (u) => /^https:\/\//.test(u || '');
const TIPOS = [['chef', 'Chef na minha casa'], ['evento', 'Festa ou evento'], ['marmita', 'Marmitas'], ['semana', 'Comida para a semana'], ['outro', 'Outro']];

function cartaoPost(p) {
  const titulo = linhas(p.legenda)[0]?.slice(0, 110) || '', insta = seguro(p.permalink) ? p.permalink : '#';
  const quadro = el('div', { className: 'quadro' });
  const semImagem = () => quadro.replaceChildren(el('a', { className: 'so-link', href: insta, target: '_blank', rel: 'noopener', textContent: 'Ver no Instagram' }));
  if (!seguro(p.imagem)) semImagem();
  else {
    const img = el('img', { referrerPolicy: 'no-referrer', loading: 'lazy', alt: titulo || 'Prato da Chef Lenita' }); img.onerror = semImagem; img.src = p.imagem;
    if (p.tipo === 'VIDEO' && seguro(p.video)) {
      const b = el('button', { type: 'button', className: 'tocar' }, img); b.setAttribute('aria-label', `Tocar vídeo${titulo ? `: ${titulo}` : ''}`);
      b.onclick = () => { const v = el('video', { controls: true, autoplay: true, playsInline: true, poster: p.imagem, src: p.video }); v.onerror = semImagem; quadro.replaceChildren(v); };
      quadro.append(b);
    } else quadro.append(el('a', { className: p.tipo === 'VIDEO' ? 'tocar' : '', href: insta, target: '_blank', rel: 'noopener' }, img));
  }
  return el('figure', {}, quadro, titulo ? el('figcaption', { textContent: titulo }) : '');
}

function formulario(tel) {
  const campo = (rot, props, tag = 'input') => el('label', { className: 'campo' }, el('span', { textContent: rot }), el(tag, props));
  const hoje = new Date(), min = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const erro = el('p', { className: 'erro', role: 'alert' }), bt = el('button', { className: 'btn', textContent: 'Enviar pedido' });
  const tipos = el('fieldset', { className: 'tipos' }, el('legend', { textContent: 'O que você procura?' }), el('div', { className: 'escolha' }, ...TIPOS.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: 'tipo', value: v, required: true }), el('span', { textContent: t })))));
  const isca = el('input', { name: 'site', tabIndex: -1, autocomplete: 'off' }); isca.setAttribute('aria-hidden', 'true'); isca.className = 'isca';
  const form = el('form', { className: 'cartao' }, tipos,
    el('div', { className: 'dupla' }, campo('Data, se já souber', { type: 'date', name: 'data', min }), campo('Quantas pessoas', { name: 'pessoas', inputMode: 'numeric', maxLength: 4, pattern: '[0-9]*' })),
    campo('Cidade', { name: 'cidade', maxLength: 80, autocomplete: 'address-level2' }),
    campo('Alergias ou restrições (opcional)', { name: 'alergias', maxLength: 300, placeholder: 'Ex.: camarão, sem glúten' }),
    campo('Conte o que imagina (opcional)', { name: 'mensagem', maxLength: 1000 }, 'textarea'),
    el('div', { className: 'dupla' }, campo('Seu nome', { name: 'nome', required: true, minLength: 2, maxLength: 80, autocomplete: 'name' }), campo('WhatsApp, com DDD', { name: 'whatsapp', type: 'tel', required: true, maxLength: 20, autocomplete: 'tel-national' })), isca,
    el('label', { className: 'autoriza' }, el('input', { type: 'checkbox', name: 'autoriza', required: true }), el('span', { textContent: 'Autorizo a Chef Lenita a guardar estes dados, inclusive alergias, só para responder e preparar este pedido.' })), erro, bt);
  const caixa = el('section', { id: 'pedido' }, el('h2', { textContent: 'Peça um orçamento' }), form);
  form.onsubmit = async (ev) => {
    ev.preventDefault(); erro.textContent = ''; bt.disabled = true; bt.textContent = 'Enviando…';
    const v = Object.fromEntries([...new FormData(form)].map(([k, x]) => [k, x.trim()])); v.autoriza = form.autoriza.checked;
    try {
      await chama('pedir_orcamento', { p_pedido: v });
      const nomeTipo = TIPOS.find(([k]) => k === v.tipo)[1], texto = [`Olá, Chef Lenita! Sou ${v.nome} e acabei de pedir um orçamento pela sua página.`, nomeTipo + (v.data ? `, ${v.data.split('-').reverse().join('/')}` : '') + (v.pessoas ? `, ${v.pessoas} pessoas` : '') + '.'].join('\n');
      caixa.replaceChildren(el('h2', { tabIndex: -1, textContent: 'Pedido enviado' }), el('div', { className: 'cartao' }, el('p', { textContent: `Obrigada, ${v.nome.split(/\s+/)[0]}! A Chef Lenita vai ver o seu pedido e responder pelo WhatsApp.` }),
        tel ? el('a', { className: 'btn claro', href: `https://wa.me/${tel}?text=${encodeURIComponent(texto)}`, target: '_blank', rel: 'noopener', textContent: 'Avisar também pelo WhatsApp' }) : ''));
      caixa.scrollIntoView(); caixa.querySelector('h2').focus({ preventScroll: true });
    } catch (e) { erro.textContent = e.message; bt.disabled = false; bt.textContent = 'Enviar pedido'; }
  };
  return caixa;
}

try {
  const p = await chama('pagina_chef');
  if (!p) raiz.replaceChildren(el('p', { className: 'mudo centro', textContent: 'Esta página ainda não está no ar.' }));
  else {
    const d = String(p.whatsapp || '').replace(/\D/g, ''), tel = d.length === 10 || d.length === 11 ? '55' + d : d.length >= 12 ? d : '';
    const insta = (String(p.instagram || '').match(/^(?:https?:\/\/(?:www\.)?instagram\.com\/)?@?([\w.]+)/) || [])[1];
    const zap = (cls) => (tel ? el('a', { className: cls, href: `https://wa.me/${tel}?text=${encodeURIComponent('Olá, Chef Lenita! Vi a sua página e gostaria de um orçamento.')}`, target: '_blank', rel: 'noopener', textContent: 'WhatsApp' }) : '');
    const contato = () => el('div', { className: 'botoes' }, p.pedidos ? el('a', { className: 'btn', href: '#pedido', textContent: 'Pedir orçamento' }) : '', zap(p.pedidos ? 'btn claro' : 'btn'),
      insta ? el('a', { className: 'btn claro', href: `https://www.instagram.com/${insta}`, target: '_blank', rel: 'noopener', textContent: 'Instagram' }) : '');
    const posts = p.posts || [], servicos = linhas(p.servicos);
    const ids = (location.hash.match(/^#pratos=([\w,]+)$/) || [])[1]?.split(',') || [], escolhidos = ids.map((id) => posts.find((x) => x.id === id)).filter(Boolean);
    const demais = posts.filter((x) => !escolhidos.includes(x));
    const galeria = (titulo, l) => (l.length ? el('section', {}, el('h2', { textContent: titulo }), el('div', { className: 'galeria-insta' }, ...l.map(cartaoPost))) : '');
    // Quem chega pela proposta vê primeiro os pratos escolhidos para ele.
    raiz.replaceChildren(el('section', { className: 'abertura' }, el('h1', { textContent: 'Lenita Nogueira' }), el('p', { className: 'detalhe', textContent: 'Chef de Cozinha' }), ...linhas(p.apresentacao).map((x) => el('p', { textContent: x })), p.regiao ? el('p', { className: 'mudo', textContent: `Atende em ${p.regiao}` }) : '', escolhidos.length ? '' : contato()),
      ...[galeria('Pratos escolhidos para você', escolhidos),
        servicos.length ? el('section', {}, el('h2', { textContent: 'O que eu faço' }), el('ul', { className: 'servicos' }, ...servicos.map((x) => el('li', { textContent: x })))) : '',
        galeria(escolhidos.length ? 'Mais da cozinha' : 'Da minha cozinha', demais),
        (p.cardapios || []).length ? el('section', {}, el('h2', { textContent: 'Cardápios' }), el('div', { className: 'cardapios' }, ...p.cardapios.map((c) => el('article', { className: 'cartao' }, el('h3', { textContent: c.nome }), ...(c.itens || []).map((x) => el('p', { textContent: x })))))) : '',
        p.pedidos ? formulario(tel) : el('section', { className: 'centro' }, el('h2', { textContent: 'Vamos cozinhar?' }), contato())].filter(Boolean));
    if (location.hash === '#pedido') document.getElementById('pedido')?.scrollIntoView();
  }
} catch (e) { raiz.replaceChildren(el('p', { className: 'mudo centro', textContent: e.message })); }
