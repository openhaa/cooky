// Tutorial guiado: destaca uma parte da tela, ofusca o resto e explica num balão.
// Não preenche nem grava nada nos formulários: os exemplos são desenhados por cima dos campos.
import { GUIAS, guiasDaTela, guiaDoFormulario } from './tutorial-textos.js';

// ---------- o que já foi visto ----------
export const VAZIO = { desde: 0, desligado: false, vistos: [] };
export const limpaEstado = (e) => ({ desde: Number(e?.desde) || 0, desligado: !!e?.desligado, vistos: Array.isArray(e?.vistos) ? [...new Set(e.vistos.filter((x) => typeof x === 'string'))] : [] });
/** Junta o que está no aparelho com o que está na conta. "desde" marca o último recomeço: o mais novo vale sozinho. */
export function juntaEstados(a, b) {
  a = limpaEstado(a); b = limpaEstado(b);
  if (a.desde !== b.desde) return a.desde > b.desde ? a : b;
  return { desde: a.desde, desligado: a.desligado || b.desligado, vistos: [...new Set([...a.vistos, ...b.vistos])] };
}
export const passosNovos = (guia, vistos) => guia.passos.filter((p) => !p.comum || !vistos.includes('c:' + p.comum));

// ---------- achar as partes da tela ----------
const visivel = (el) => !!el && el.getClientRects().length > 0;
const primeiro = (lista) => [...lista].find(visivel) || null;
function achaUm(alvo) {
  const dlg = document.getElementById('dialogo'), raiz = dlg.open ? dlg : document.getElementById('app');
  const [, tipo, resto] = alvo.match(/^(campo|secao|grupo|pai):(.+)$/s) || [null, '', alvo];
  const porNome = (n) => raiz.querySelector(`[name="${n}"]`);
  if (tipo === 'campo') { const c = porNome(resto); return [c?.closest('label') || c].find(visivel) || null; }
  if (tipo === 'secao') return primeiro([...raiz.querySelectorAll('section.cartao')].filter((s) => s.querySelector('h2, h3')?.textContent.includes(resto)));
  if (tipo === 'grupo') return primeiro([porNome(resto)?.closest('fieldset'), ...[...raiz.querySelectorAll('fieldset')].filter((f) => f.querySelector('legend')?.textContent.includes(resto))]);
  if (tipo === 'pai') return [raiz.querySelector(resto)?.parentElement].find(visivel) || null;
  return primeiro(document.querySelectorAll(resto));
}
const acha = (alvo) => [alvo].flat().filter(Boolean).map(achaUm).filter(Boolean);
const temAlvo = (p) => !p.alvo || acha(p.alvo).length > 0;
const cabe = (guia) => acha(guia.exige || guia.passos.find((p) => p.alvo)?.alvo).length > 0;

function uniao(els) {
  const rs = els.map((e) => e.getBoundingClientRect());
  return { x: Math.min(...rs.map((r) => r.left)), y: Math.min(...rs.map((r) => r.top)), r: Math.max(...rs.map((r) => r.right)), b: Math.max(...rs.map((r) => r.bottom)) };
}

const DEDO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.5V5a1.8 1.8 0 0 1 3.6 0v5l4.7.9a2.6 2.6 0 0 1 2.1 2.9l-.5 3.7A4 4 0 0 1 15 21h-2.6a4 4 0 0 1-3-1.4L5.3 15a1.6 1.6 0 0 1 2.2-2.3z" fill="#fff" stroke="#0d0d10" stroke-width="1.2" stroke-linejoin="round"/></svg>';

export function criaTutorial({ D, esc, aviso }) {
  let estado = { ...VAZIO }, chave = null, relogio = 0;
  const pulados = new Set(); // "Pular" vale até a próxima vez que o cooky for aberto
  let vivo = null;           // tutorial em andamento

  // ---------- guardar ----------
  const lerAparelho = () => { try { return JSON.parse(localStorage.getItem(chave) || 'null'); } catch { return null; } };
  const guardaAparelho = () => { try { localStorage.setItem(chave, JSON.stringify(estado)); } catch { /* sem espaço */ } };
  function guarda() { guardaAparelho(); D.salvarTutorial(estado).catch((e) => console.warn('tutorial:', e.message)); }
  /** Lê o que a pessoa já viu. A conta guarda junto, para não repetir no outro aparelho. */
  async function iniciar(usuario) {
    chave = 'cooky-tutorial-' + (usuario?.id || 'local'); pulados.clear();
    estado = limpaEstado(lerAparelho());
    try { estado = juntaEstados(estado, await D.lerTutorial()); guardaAparelho(); } catch (e) { console.warn('tutorial:', e.message); }
  }

  // ---------- quando aparece ----------
  function agenda(ids, vale) {
    clearTimeout(relogio);
    if (!chave || estado.desligado || !ids.length) return;
    relogio = setTimeout(() => {
      if (vivo || !vale()) return;
      const id = ids.filter((x) => cabe(GUIAS[x])).find((x) => !estado.vistos.includes(x));
      if (!id || pulados.has(id)) return;
      comeca([id], passosNovos(GUIAS[id], estado.vistos), true);
    }, 450);
  }
  const dlgAberto = () => document.getElementById('dialogo').open;
  function tela(nome, arg) { if (dlgAberto()) return; const h = location.hash; agenda(guiasDaTela(nome, arg), () => !dlgAberto() && location.hash === h); }
  /** Chamado sempre que um diálogo abre: põe o botão de ajuda e explica na primeira vez. */
  function dialogo(dlg) {
    fim();
    const idForm = dlg.querySelector('form')?.id, ids = guiaDoFormulario(idForm);
    if (ids.length) {
      dlg.insertAdjacentHTML('afterbegin', '<button type="button" class="tut-ajuda" aria-label="Como usar">?</button>');
      dlg.querySelector('.tut-ajuda').onclick = () => rever(ids);
    }
    agenda(ids, () => dlg.open && dlg.querySelector('form')?.id === idForm);
  }
  function rever(ids) {
    clearTimeout(relogio);
    const cabem = ids.filter((id) => cabe(GUIAS[id]));
    if (!cabem.length) return aviso('Esta parte ainda não tem explicação.');
    comeca(cabem, cabem.flatMap((id) => GUIAS[id].passos), false);
  }

  // ---------- o balão ----------
  function comeca(ids, passos, primeiraVez) {
    passos = passos.filter(temAlvo);
    if (!passos.some((p) => p.alvo)) return;
    fim();
    const cx = document.createElement('dialog');
    cx.id = 'tutorial'; cx.setAttribute('aria-labelledby', 'tutTitulo'); cx.setAttribute('aria-describedby', 'tutTexto');
    cx.innerHTML = `<i class="tut-vidro"></i><i class="tut-vidro"></i><i class="tut-vidro"></i><i class="tut-vidro"></i><div class="tut-foco"></div><div class="tut-exemplos" aria-hidden="true"></div><div class="tut-dedo" aria-hidden="true">${DEDO}</div>
      <div class="tut-balao"><div class="tut-corpo"></div>
        <div class="tut-botoes"><button type="button" class="btn pequeno" data-t="volta">Voltar</button><button type="button" class="btn pequeno primario" data-t="vai"></button></div>
        <div class="tut-sair">${primeiraVez ? '<button type="button" data-t="pular">Pular explicação</button><button type="button" data-t="nunca">Nunca mais mostrar</button>' : '<button type="button" data-t="fechar">Fechar explicação</button>'}</div></div>`;
    document.body.appendChild(cx);
    const dlg = document.getElementById('dialogo'), rolo = dlg.open ? dlg : document.scrollingElement;
    vivo = { cx, ids, passos, primeiraVez, i: 0, rolo, topo: rolo.scrollTop, foco: null, hash: location.hash, quadro: 0, relogios: [] };
    if (rolo !== dlg) document.body.style.paddingBottom = '60vh'; // folga para o fim da página também subir
    cx.showModal();
    cx.addEventListener('cancel', (e) => { e.preventDefault(); sai('pular'); });
    cx.addEventListener('click', (e) => {
      const t = e.target.closest('[data-t]')?.dataset.t;
      if (t === 'vai' || (!t && e.target.closest('.tut-foco'))) anda(1);
      else if (t === 'volta') anda(-1);
      else if (t) sai(t);
    });
    cx.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') anda(1); if (e.key === 'ArrowLeft') anda(-1); });
    mostra();
    const gira = () => { if (!vivo || vivo.cx !== cx) return; if (location.hash !== vivo.hash) return fim(); desenha(); vivo.quadro = requestAnimationFrame(gira); };
    gira();
  }
  function anda(n) {
    if (Date.now() - vivo.mudou < 350) return; // toque duplo não pula um balão
    const j = vivo.i + n;
    if (j < 0) return;
    if (j >= vivo.passos.length) return sai('fim');
    vivo.i = j; mostra();
  }
  function sai(como) {
    const v = vivo; if (!v) return;
    if (v.primeiraVez && como === 'pular') v.ids.forEach((id) => pulados.add(id));
    if (como === 'fim' || como === 'nunca') {
      const comuns = v.passos.slice(0, como === 'fim' ? undefined : v.i + 1).filter((p) => p.comum).map((p) => 'c:' + p.comum);
      const vistos = [...new Set([...estado.vistos, ...v.ids, ...comuns])];
      if (vistos.length !== estado.vistos.length) { estado = { ...estado, vistos }; guarda(); }
    }
    fim();
    v.rolo.scrollTo({ top: v.topo, behavior: calmo() ? 'auto' : 'smooth' });
    if (como === 'nunca') aviso('Certo. Para rever, toque em Como usar.');
  }
  function fim() {
    const v = vivo; if (!v) return;
    vivo = null; cancelAnimationFrame(v.quadro); v.relogios.forEach(clearTimeout);
    v.cx.close(); v.cx.remove();
    document.body.style.paddingBottom = ''; document.getElementById('dialogo').style.transform = '';
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) document.activeElement.blur(); // não abre o teclado sozinho
  }
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function mostra() {
    const v = vivo, p = v.passos[v.i], $ = (s) => v.cx.querySelector(s), ultimo = v.i === v.passos.length - 1;
    v.relogios.forEach(clearTimeout); v.relogios = [];
    v.mudou = Date.now(); v.parado = 0; v.pronto = false; v.antes = null;
    $('.tut-balao').classList.remove('visivel'); $('.tut-exemplos').innerHTML = ''; $('.tut-dedo').classList.remove('visivel');
    $('.tut-corpo').innerHTML = `${p.imagem ? `<img src="${esc(p.imagem)}" alt="">` : ''}<h2 id="tutTitulo">${esc(p.titulo)}</h2><p id="tutTexto">${esc(p.texto)}</p>${p.digita ? '<p class="tut-nota">O que aparece em lilás é só um exemplo. Nada foi preenchido.</p>' : ''}
      ${v.passos.length > 1 ? `<div class="tut-conta"><span class="tut-barra"><i style="width:${((v.i + 1) / v.passos.length) * 100}%"></i></span>${v.i + 1} de ${v.passos.length}</div>` : ''}`;
    $('[data-t="volta"]').hidden = v.i === 0;
    $('[data-t="vai"]').textContent = ultimo ? 'Entendi' : 'Próximo';
    $('[data-t="vai"]').focus({ preventScroll: true });
    if (p.alvo) rolaAte(acha(p.alvo));
  }
  const janelaDoRolo = () => {
    if (vivo.rolo.id === 'dialogo') { const r = vivo.rolo.getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; }
    return { x: 0, y: 0, r: innerWidth, b: innerHeight };
  };
  function rolaAte(els) {
    if (!els.length) return;
    if (vivo.rolo.id === 'dialogo') vivo.rolo.style.transform = '';
    for (let e = els[0]; e && e !== vivo.rolo; e = e.parentElement) if (getComputedStyle(e).position === 'fixed') return;
    const j = janelaDoRolo(), a = uniao(els), alt = a.b - a.y, tem = j.b - j.y;
    // alvo pequeno fica perto do meio, mas alto o bastante para o balão caber embaixo; alvo grande encosta no topo
    const balao = vivo.cx.querySelector('.tut-balao').offsetHeight, sobe = innerHeight - balao - 50 - alt - j.y;
    const topo = Math.max(16, Math.min((tem - alt) / 2, sobe));
    const falta = a.y - j.y - topo, resta = vivo.rolo.scrollHeight - vivo.rolo.clientHeight - vivo.rolo.scrollTop;
    // formulário curto não rola o bastante: sobe a caixa inteira só enquanto este balão está aberto
    if (vivo.rolo.id === 'dialogo' && falta > resta && a.b - resta + balao + 50 > innerHeight && a.y - resta < balao + 50) vivo.rolo.style.transform = `translateY(${resta - falta}px)`;
    vivo.rolo.scrollBy({ top: falta, behavior: calmo() ? 'auto' : 'smooth' });
  }

  // ---------- desenho, a cada quadro ----------
  function desenha() {
    const v = vivo, p = v.passos[v.i], els = p.alvo ? acha(p.alvo) : [];
    const W = innerWidth, H = innerHeight, F = 8, $ = (s) => v.cx.querySelector(s);
    let alvo = null;
    if (els.length) {
      const a = uniao(els), j = janelaDoRolo();
      alvo = { x: Math.max(a.x - F, j.x + 3, 3), y: Math.max(a.y - F, j.y + 3, 3), r: Math.min(a.r + F, j.r - 3, W - 3), b: Math.min(a.b + F, j.b - 3, H - 3) };
      if (alvo.b < alvo.y || alvo.r < alvo.x) alvo = null; // ainda fora da janela, a caminho
    }
    const marca = alvo ? [alvo.x, alvo.y, alvo.r, alvo.b].map(Math.round).join() : '-';
    v.parado = marca === v.antes ? v.parado + 1 : 0; const mexeu = v.antes !== marca; v.antes = marca;
    if (!v.pronto && (v.parado >= 5 || Date.now() - v.mudou > 2500)) { v.pronto = true; v.balao = null; exemplos(p); }
    if (v.pronto && (mexeu || !v.balao || v.balao.W !== W || v.balao.H !== H)) v.balao = poeBalao(alvo, W, H);
    if (alvo && v.balao?.corta) alvo.b = Math.max(alvo.y + 44, Math.min(alvo.b, v.balao.corta));

    // o foco desliza de um alvo para o outro
    const meta = alvo || { x: W / 2, y: H / 2, r: W / 2, b: H / 2 }, agora = performance.now(), passo = calmo() || !v.foco ? 1 : 1 - Math.exp((v.instante - agora) / 70);
    v.instante = agora;
    const f = v.foco ||= { ...meta };
    for (const k of ['x', 'y', 'r', 'b']) { f[k] += (meta[k] - f[k]) * passo; if (Math.abs(meta[k] - f[k]) < 0.5) f[k] = meta[k]; }
    const poe = (el, x, y, w, h) => { el.style.transform = `translate(${x}px, ${y}px)`; el.style.width = Math.max(0, w) + 'px'; el.style.height = Math.max(0, h) + 'px'; };
    const [cima, baixo, esq, dir] = v.cx.querySelectorAll('.tut-vidro');
    poe(cima, 0, 0, W, f.y); poe(baixo, 0, f.b, W, H - f.b); poe(esq, 0, f.y, f.x, f.b - f.y); poe(dir, f.r, f.y, W - f.r, f.b - f.y);
    poe($('.tut-foco'), f.x, f.y, f.r - f.x, f.b - f.y);
    $('.tut-foco').classList.toggle('sem-alvo', !p.alvo);

    for (const g of $('.tut-exemplos').children) {
      const c = campoDoExemplo(g.dataset.campo)?.getBoundingClientRect(); g.hidden = !c || !alvo || c.bottom > alvo.b + 1 || c.top < alvo.y;
      if (!g.hidden) poe(g, c.left, c.top, c.width, c.height);
    }
    const botao = v.pronto && p.toque && (p.toque === true ? els[0] : acha(p.toque)[0]);
    $('.tut-dedo').classList.toggle('visivel', !!botao);
    if (botao) { const r = botao.getBoundingClientRect(); $('.tut-dedo').style.transform = `translate(${Math.min(r.left + r.width / 2, W - 36)}px, ${Math.min(r.top + r.height / 2, H - 40)}px)`; }
  }
  function poeBalao(a, W, H) {
    const b = vivo.cx.querySelector('.tut-balao'), w = b.offsetWidth, h = b.offsetHeight, M = 12, V = 16;
    const lim = (n, max) => Math.max(M, Math.min(n, max));
    const est = getComputedStyle(vivo.cx), cima = M + (parseFloat(est.paddingTop) || 0), baixo = M + (parseFloat(est.paddingBottom) || 0);
    let x, y, corta = 0;
    if (!a) { x = (W - w) / 2; y = Math.max(cima, (H - h) / 2); }
    else {
      x = lim((a.x + a.r) / 2 - w / 2, W - w - M); y = lim((a.y + a.b) / 2 - h / 2, H - h - baixo);
      if (a.b + V + h <= H - baixo) y = a.b + V;
      else if (a.y - V - h >= cima) y = a.y - V - h;
      else if (a.r + V + w <= W - M) x = a.r + V;
      else if (a.x - V - w >= M) x = a.x - V - w;
      else { y = H - h - baixo; corta = y - V; } // alvo maior que a tela: o balão fica embaixo e o destaque termina antes dele
    }
    b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.add('visivel');
    return { W, H, corta };
  }

  // ---------- exemplo sendo digitado ----------
  const campoDoExemplo = (n) => { const dlg = document.getElementById('dialogo'), raiz = dlg.open ? dlg : document.getElementById('app'); return raiz.querySelector(`[name="${n}"]`) || raiz.querySelector('#' + n); };
  function exemplos(p) {
    if (!p.digita) return;
    const v = vivo, area = v.cx.querySelector('.tut-exemplos'); let espera = 250;
    for (const [n, texto] of Object.entries(p.digita)) {
      const real = campoDoExemplo(n); if (!real) continue;
      const g = document.createElement('div'); g.dataset.campo = n; g.innerHTML = '<span></span>'; g.classList.toggle('linhas', real.tagName === 'TEXTAREA'); area.appendChild(g);
      const s = g.firstChild;
      if (calmo()) { s.textContent = texto; continue; }
      for (let i = 1; i <= texto.length; i++) v.relogios.push(setTimeout(() => { s.textContent = texto.slice(0, i); }, espera += 45));
      espera += 250;
    }
  }

  return {
    iniciar, tela, dialogo, parar: () => { clearTimeout(relogio); chave = null; fim(); },
    reverTela: (nome, arg) => rever(guiasDaTela(nome, arg)),
    ligado: () => !estado.desligado,
    /** Liga ou desliga os balões automáticos. Religar conta como recomeço, para valer também no outro aparelho. */
    liga(sim) { estado = { desde: sim ? Date.now() : estado.desde, desligado: !sim, vistos: estado.vistos }; guarda(); },
    recomeca() { pulados.clear(); estado = { desde: Date.now(), desligado: false, vistos: [] }; guarda(); },
  };
}
