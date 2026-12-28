// Monta o post: fotos no tamanho do Instagram, com a logo, e a legenda pronta para colar.
// Nada é enviado nem guardado no banco: as fotos ficam só no aparelho.
const FORMATOS = { feed: { nome: 'Post', w: 1080, h: 1350 }, story: { nome: 'Story', w: 1080, h: 1920 } };
const MAX = 10;
const guardados = new Map(); // o que está sendo montado sobrevive a trocar de aba
const estado = ({ chave, legenda }) => { if (!guardados.has(chave)) guardados.set(chave, { fotos: [], formato: 'feed', logo: true, legenda }); return guardados.get(chave); };
let logo = null;
const carrega = (src) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => erro(new Error('Não consegui abrir uma das fotos.')); i.src = src; });

export function telaPost(X, d) {
  const s = estado(d);
  return `<section class="cartao pilha" id="montaPost"><h2>Post para o Instagram</h2>
    <div class="chips" role="group" aria-label="Formato">${Object.entries(FORMATOS).map(([k, f]) => `<button type="button" class="chip" data-formato="${k}" aria-pressed="${k === s.formato}">${f.nome}</button>`).join('')}</div>
    <div class="post-fotos ${s.formato}" id="postFotos">${s.fotos.map((_, i) => `<figure><canvas data-foto="${i}" role="img" aria-label="Foto ${i + 1} como vai ficar"></canvas><figcaption><button type="button" class="btn pequeno" data-encaixe="${i}">${s.fotos[i].inteira ? 'Preencher' : 'Foto inteira'}</button><button type="button" class="btn pequeno fantasma perigo" data-tirar-foto="${i}" aria-label="Tirar foto ${i + 1}">Tirar</button></figcaption></figure>`).join('')}</div>
    <label class="btn ${s.fotos.length ? '' : 'primario'}" id="maisFotos">${s.fotos.length ? 'Mais fotos' : 'Escolher fotos'}<input type="file" id="arqPost" accept="image/*" multiple hidden></label>
    <label class="orc-marca"><input type="checkbox" id="postLogo" ${s.logo ? 'checked' : ''}> <span>Colocar a minha logo</span></label>
    <label class="campo"><span>Legenda</span><textarea name="legendaPost" rows="9">${X.esc(s.legenda)}</textarea></label>
    <p class="fraco" style="margin:0">Se a foto mostra a casa ou alguém, peça autorização antes de postar.</p>
    <div class="botoes"><button type="button" class="btn primario" id="mandarPost" ${s.fotos.length ? '' : 'disabled'}>Copiar legenda e abrir</button><button type="button" class="btn" id="copiarLegenda">Só copiar a legenda</button></div>
    <p class="fraco" style="margin:0">Escolha o Instagram na lista que abrir. Na hora da legenda, segure o dedo no campo e toque em Colar.</p>
  </section>`;
}

function desenha(c, foto, s) {
  const { w, h } = FORMATOS[s.formato], g = c.getContext('2d'), { img } = foto;
  c.width = w; c.height = h;
  const cobre = Math.max(w / img.naturalWidth, h / img.naturalHeight), cabe = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const poe = (k) => g.drawImage(img, (w - img.naturalWidth * k) / 2, (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  if (foto.inteira) { const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, '#3b1954'); f.addColorStop(1, '#0d0d10'); g.fillStyle = f; g.fillRect(0, 0, w, h); poe(cabe); } else poe(cobre);
  if (s.logo && logo) { const lw = w * 0.26, lh = lw * logo.naturalHeight / logo.naturalWidth, baixo = s.formato === 'story' ? 300 : 44; g.drawImage(logo, w - lw - 44, h - lh - baixo, lw, lh); }
}
const arquivo = (c, i) => new Promise((ok, erro) => c.toBlob((b) => (b ? ok(new File([b], `chef-lenita-${i + 1}.jpg`, { type: 'image/jpeg' })) : erro(new Error('Não consegui preparar a foto.'))), 'image/jpeg', 0.9));

export function ligarPost(X, d) {
  const { $, app, aviso, tenta } = X, s = estado(d);
  let prontos = null, vez = 0; // os arquivos ficam prontos antes do toque: o iPhone só abre o menu na hora
  const canvases = () => [...app.querySelectorAll('[data-foto]')];
  const prepara = async () => {
    const minha = ++vez; prontos = null; const bt = $('#mandarPost'); if (bt) bt.disabled = true;
    if (s.logo && !logo) logo = await carrega('assets/lenita-logo.png').catch(() => null);
    canvases().forEach((c) => desenha(c, s.fotos[c.dataset.foto], s));
    const arqs = await Promise.all(canvases().map(arquivo));
    if (minha !== vez || !bt?.isConnected) return;
    prontos = arqs; bt.disabled = !arqs.length;
  };
  const redesenha = () => { const y = window.scrollY; $('#montaPost').outerHTML = telaPost(X, d); ligarPost(X, d); window.scrollTo(0, y); };
  const leg = app.querySelector('[name=legendaPost]');
  leg.oninput = () => { s.legenda = leg.value; };
  app.querySelectorAll('[data-formato]').forEach((b) => { b.onclick = () => { s.formato = b.dataset.formato; redesenha(); }; });
  app.querySelectorAll('[data-encaixe]').forEach((b) => { b.onclick = () => { const f = s.fotos[b.dataset.encaixe]; f.inteira = !f.inteira; redesenha(); }; });
  app.querySelectorAll('[data-tirar-foto]').forEach((b) => { b.onclick = () => { s.fotos.splice(b.dataset.tirarFoto, 1); redesenha(); }; });
  $('#postLogo').onchange = (ev) => { s.logo = ev.target.checked; tenta(prepara); };
  $('#arqPost').onchange = (ev) => tenta(async () => {
    const arqs = [...ev.target.files], vagas = MAX - s.fotos.length;
    if (arqs.length > vagas) aviso(`Cabem ${MAX} fotos por post. Usei as primeiras.`, true);
    for (const a of arqs.slice(0, vagas)) { const url = URL.createObjectURL(a); try { s.fotos.push({ img: await carrega(url), inteira: false }); } catch (e) { URL.revokeObjectURL(url); throw e; } }
  }).catch(() => {}).finally(redesenha);
  $('#copiarLegenda').onclick = () => X.copiar(s.legenda);
  $('#mandarPost').onclick = () => tenta(async () => {
    if (!prontos) return;
    const copia = navigator.clipboard?.writeText(s.legenda).then(() => true, () => false); // sem esperar, para não perder o toque
    if (navigator.canShare?.({ files: prontos })) {
      try { await navigator.share({ files: prontos, title: '' }); } catch (e) { if (e.name !== 'AbortError') throw e; return; }
      if (await copia) aviso('Legenda copiada: é só colar');
      return;
    }
    for (const f of prontos) { const url = URL.createObjectURL(f), a = document.createElement('a'); a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
    aviso(await copia ? 'Fotos baixadas e legenda copiada' : 'Fotos baixadas');
  });
  if (s.fotos.length) tenta(prepara).catch(() => {});
}
