// Cache do "esqueleto" do site para abrir rápido e funcionar com internet fraca.
// Os dados vêm sempre do Supabase (rede); só os arquivos do site ficam em cache.
const VERSAO = 'cooky-v7';
const ARQUIVOS = ['./', 'index.html', 'styles.css', 'config.js', 'manifest.webmanifest',
  'js/app.js', 'js/regras.js', 'js/dados.js', 'js/relatorio.js',
  'receitas.css', 'js/receitas.js', 'js/pratos.js',
  'orcamentos.css', 'js/orcamentos.js', 'js/precificacao.js', 'js/nota-orcamento.js',
  'trabalhos.css', 'js/cozinha.js', 'js/clientes.js', 'js/agenda.js', 'js/financeiro.js', 'js/pagina.js', 'instagram.css', 'js/post.js', 'js/ideias-post.js',
  'tutorial.css', 'js/tutorial.js', 'js/tutorial-textos.js',
  'publico.css', 'js/publico.js', 'chef.html', 'js/chef.js', 'cardapio.html', 'js/cardapio.js',
  'vendor/supabase.js', 'vendor/jspdf.umd.min.js', 'vendor/jspdf.plugin.autotable.min.js',
  'assets/cooky-logo.png', 'assets/cooky-horizontal.png', 'assets/lenita-monograma.png', 'assets/lenita-logo.png', 'assets/lenita-ilustracao.png',
  'assets/icon-192.png', 'assets/apple-touch-icon.png', 'favicon.ico',
  'vendor/fontes/playfair-display-latin-wght-normal.woff2', 'vendor/fontes/plus-jakarta-sans-latin-wght-normal.woff2',
  'vendor/fontes/cormorant-garamond-latin-wght-italic.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSAO).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Rede primeiro (para receber atualizações), cache se estiver sem internet.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(VERSAO).then((c) => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
