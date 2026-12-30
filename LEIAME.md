# cooky · Chef Lenita Nogueira

Gestão e controle de cozinha da Chef Lenita. Hoje: site (PWA) para lançar as horas de trabalho da Chef Lenita pelo iPhone ou computador e, no fim de cada período, gerar o relatório em PDF, o e-mail para a contratante e os dados da NFS-e (emitida à parte no Emissor Nacional do MEI).

- Endereço: https://cooky.ynfra.pro
- Hospedagem: GitHub Pages (gratuito). Dados: Supabase (gratuito), com login só para André e Lenita.
- Não depende do Claude para funcionar.

## Como funciona o cálculo (contrato de 27/10/2026)

- Horas do dia = (saída − entrada) − intervalo.
- Nota mensal = mínimo de 120 h × R$ 58,34 = R$ 7.000,80 (Cláusula 4).
- Horas extras apuradas por trimestre (Cláusula 6): o que passar do limite do trimestre (360 h, ajustável) entra na nota do mês que fecha o trimestre.
- 1º período: 27/10 a 30/11/2026. 1º trimestre: 27/10/2026 a 31/01/2027 (ajustáveis em Ajustes).
- NFS-e no 1º dia útil do mês seguinte; pagamento até o 5º dia útil (feriados nacionais considerados).

## Estrutura

- `index.html`, `styles.css`, `js/` – o site (JavaScript puro, sem etapa de build).
- `js/regras.js` – regras do contrato (testes em `tests/regras.test.mjs`, rodar com `node tests/regras.test.mjs`).
- `js/precificacao.js`, `js/orcamentos.js`, `js/nota-orcamento.js` – central de orçamentos: cálculo do preço justo, telas e dados da proposta e da nota (testes em `tests/precificacao.test.mjs`). Tabela em `banco/orcamentos.sql`.
- `js/pratos.js`, `js/receitas.js`, `receitas.css` – livro de receitas: acervo de ideias e tela (testes em `tests/pratos.test.mjs`).
- `js/cozinha.js` – regras da agenda, lista de compras, alergias, roteiro, pacotes e recebimentos (testes em `tests/cozinha.test.mjs`). Telas em `js/agenda.js`, `js/clientes.js`, `js/financeiro.js` e `js/pagina.js`; estilo em `trabalhos.css`.
- `js/tutorial.js`, `js/tutorial-textos.js`, `tutorial.css` – tutorial guiado do primeiro acesso de cada tela e formulário (testes em `tests/tutorial.test.mjs`). Tela ou botão novo: acrescentar o passo em `tutorial-textos.js`; o que se repete em várias telas leva `comum`. O que cada pessoa já viu fica nos dados da conta dela no Supabase, sem tabela.
- `cardapio.html` e `chef.html` – páginas abertas, sem login: o cliente aprova o cardápio pelo link, e a vitrine pública da Chef (posts do Instagram e pedido de orçamento). Usam só as funções liberadas em `banco/trabalhos.sql` (`js/publico.js`).
- `js/pagina.js` – tela Instagram: pedidos, ideias de post, vitrine e conexão. `js/post.js` monta as fotos e a legenda no aparelho; `js/ideias-post.js` tem as sugestões (testes em `tests/ideias-post.test.mjs`); estilo em `instagram.css`.
- `config.js` – URL e chave pública (anon) do Supabase. Vazio = modo local (dados só no aparelho).
- `banco/schema.sql` – tabelas e regras de segurança. `banco/receitas.sql` – tabela do livro de receitas (rodar depois do schema). `banco/trabalhos.sql` – clientes, agenda, pacotes, cardápios e página da Chef (rodar depois de `receitas.sql` e `orcamentos.sql`). `banco/instagram.sql` – conexão com o Instagram, vitrine e pedidos de orçamento (rodar por último; se rodar `trabalhos.sql` de novo, rode este outra vez). O código de acesso fica só no banco, e o próprio banco busca os posts a cada 6 horas e renova o acesso quando ele vence. Aceita o código do Unified Login (graph.facebook.com, permissão `instagram_basic`) e o do Instagram Login antigo.
- `banco/melhorias.sql` – limite na função pública `manter_ativo`, regras de acesso mais rápidas e índices (rodar por último, depois de `instagram.sql`; repetir se rodar outro arquivo da pasta).
- `.claude/skills/` – as skills browser-qa e postgres-patterns, copiadas de https://github.com/affaan-m/ECC (licença MIT), usadas nas revisões do cooky. Não fazem parte do site.
- `assets/` – logos do cooky e da Lenita e ícones. Cores e fontes da marca: variáveis no topo de `styles.css`.
- `vendor/` – bibliotecas (supabase-js, jsPDF, SheetJS) e fontes copiadas para o site não depender de CDN.

Dados pessoais (CPF, CNPJ, endereços) não ficam no código: são salvos no banco, na tela Ajustes.

## Configuração (uma vez)

1. **Supabase**: criar projeto gratuito → SQL Editor → rodar `banco/schema.sql` e depois o `dados-iniciais.sql` (fornecido à parte, com os dados pessoais).
2. **Usuários**: Authentication → Users → Add user (e-mail + senha, marcar “Auto Confirm”) para André e Lenita. Em Authentication → Sign In / Providers, desligar “Allow new users to sign up”. Em Authentication → URL Configuration, colocar `https://cooky.ynfra.pro` como Site URL.
3. **config.js**: colar Project URL e anon public key (Project Settings → API).
4. **GitHub Pages**: Settings → Pages → Deploy from branch `main` / root. Custom domain: `cooky.ynfra.pro`, marcar “Enforce HTTPS”.
5. **DNS** (ynfra.pro): registro `CNAME` com nome `cooky` apontando para `openhaa.github.io`.

## Instalar no iPhone

Abrir https://cooky.ynfra.pro no Safari → Compartilhar → “Adicionar à Tela de Início”.
