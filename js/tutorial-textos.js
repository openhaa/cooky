// Textos do tutorial guiado. Cada guia aparece sozinho no primeiro acesso à parte que ele explica.
//
// Guia: { exige?, passos }. "exige" é o alvo que precisa estar na tela (padrão: o primeiro alvo do guia).
// Passo: { alvo?, titulo, texto, digita?, toque?, comum? }
//   alvo    seletor CSS, "campo:nome" (o campo do formulário com esse name) ou "secao:texto" (o quadro com
//           esse título), "grupo:nome" (o conjunto de opções, pelo name ou pelo título) ou "pai:seletor" (o bloco
//           em volta). Uma lista destaca tudo junto. Sem alvo, o balão fica no meio da tela.
//   digita  { campo: 'exemplo' }: mostra o exemplo sendo digitado por cima do campo, sem preencher nada.
//   toque   mostra o dedo tocando no alvo.
//   comum   coisa que se repete em várias telas: é explicada uma vez só, na primeira que aparecer.

const PERIODO = { alvo: '.seletor-periodo', comum: 'periodo', titulo: 'Escolher o mês', texto: 'Aqui você troca o período. Tudo o que aparece abaixo é do período escolhido.' };
const SALVAR = { alvo: '#dialogo .acoes', comum: 'salvar', toque: '#dialogo .acoes .primario', titulo: 'Não esqueça de salvar', texto: 'Só fica guardado depois de tocar em Salvar. Cancelar fecha sem guardar nada.' };
const ETAPAS = { alvo: '.etapas', comum: 'etapas', titulo: 'Em que ponto está', texto: 'As etapas em verde já foram feitas. A próxima da fila é o que falta fazer.' };
const COPIAR = { alvo: '[data-copiar]', comum: 'copiar', toque: true, titulo: 'Copiar sem digitar', texto: 'Este botão copia o texto ao lado. Depois é só colar no site da nota: segure o dedo no campo e escolha Colar.' };
const LIMITE = { alvo: 'secao:Limite do MEI', comum: 'mei', titulo: 'Limite do MEI', texto: 'O MEI só pode faturar até um valor por ano. A barra mostra quanto já foi e quanto ainda sobra.' };

export const GUIAS = {
  // ---------- início ----------
  inicio: { exige: '[data-ponto="iniciar"]', passos: [
    { imagem: 'assets/lenita-ilustracao.png', titulo: 'Oi, Chef! Este é o cooky', texto: 'Ele guarda suas horas, receitas, clientes e orçamentos. Em cada tela nova, um balão como este mostra para que serve cada parte.' },
    { alvo: '[data-ponto="iniciar"]', toque: true, titulo: 'Chegou ao trabalho? Toque aqui', texto: 'O cooky anota a hora e o lugar sozinho. Se o celular perguntar sobre a localização, toque em Permitir.' },
    { alvo: ['#esqueciEntrada', '#diaCompleto'], titulo: 'Esqueceu de marcar?', texto: 'O primeiro botão serve para dizer a que horas você começou hoje. O segundo lança um dia inteiro que já passou.' },
    { alvo: 'secao:Período de', titulo: 'Como está o seu mês', texto: 'As horas já feitas, o valor da nota e o dia de emitir. Você não preenche nada aqui: os números mudam sozinhos.' },
    { alvo: 'secao:trimestre', titulo: 'Horas do trimestre', texto: 'A cada três meses, as horas que passarem do limite do contrato são pagas a mais. A barra mostra quanto falta.' },
    { alvo: 'nav.abas', titulo: 'Trocar de tela', texto: 'Toque em um destes desenhos para mudar de tela. Início traz você de volta para cá.' },
    { alvo: 'nav.lateral', titulo: 'Trocar de tela', texto: 'Clique em um destes nomes para mudar de tela. Início traz você de volta para cá.' },
    { alvo: '#abrirMais', toque: true, titulo: 'O resto fica em Mais', texto: 'As telas que não cabem na barra estão aqui dentro, junto com os Ajustes.' },
    { alvo: '#comoUsar', toque: true, titulo: 'Ficou em dúvida?', texto: 'Toque em Como usar, em qualquer tela, para ver a explicação dela de novo. Pode ver quantas vezes quiser.' },
  ] },
  'ponto-aberto': { exige: '[data-ponto="encerrar"]', passos: [
    { alvo: '[data-ponto="pausar"]', toque: true, titulo: 'Vai parar um pouco?', texto: 'Toque aqui quando sair para o intervalo. O botão vira Voltar do intervalo, para tocar quando retornar.' },
    { alvo: '[data-ponto="encerrar"]', toque: true, titulo: 'Terminou o dia?', texto: 'Toque aqui na hora de ir embora. O cooky faz a conta das horas.' },
    { alvo: '.ponto p a[data-editar]', titulo: 'Marcou errado?', texto: 'Por aqui você corrige os horários de hoje. Nada se perde.' },
  ] },
  'form-esqueci': { passos: [
    { alvo: 'campo:entrada', digita: { entrada: '09:00' }, titulo: 'A hora em que começou', texto: 'Toque no campo e escolha a hora em que você chegou.' },
    { alvo: 'campo:temInt', titulo: 'Já fez intervalo?', texto: 'Se sim, marque aqui. Aparecem dois campos: quando parou e quando voltou.' },
    { alvo: 'campo:jaSaiu', titulo: 'Já terminou?', texto: 'Marque só se o trabalho de hoje acabou. Se ainda está trabalhando, deixe sem marcar.' },
    SALVAR,
  ] },

  // ---------- horas ----------
  horas: { exige: '.seletor-periodo', passos: [
    PERIODO,
    { alvo: '.principal section.cartao:nth-of-type(1)', titulo: 'Total do período', texto: 'A soma das horas deste período, já sem os intervalos.' },
    { alvo: '.principal section.cartao:nth-of-type(2)', titulo: 'Seus dias de trabalho', texto: 'Cada dia fica em uma linha. Toque na linha para ver, corrigir ou excluir.' },
    { alvo: '#novo', toque: true, titulo: 'Lançar um dia', texto: 'Use o + para lançar um dia que não foi marcado na tela Início.' },
  ] },
  'form-horas': { passos: [
    { alvo: 'campo:data', titulo: 'Que dia foi?', texto: 'Já vem com a data de hoje. Toque para trocar.' },
    { alvo: ['campo:entrada', 'campo:saida'], digita: { entrada: '09:00', saida: '16:00' }, titulo: 'Entrada e saída', texto: 'A hora em que chegou e a hora em que foi embora.' },
    { alvo: 'campo:temInt', titulo: 'Intervalo', texto: 'Marque se parou para descansar ou comer. Os campos do horário aparecem logo abaixo.' },
    { alvo: '#dialogo .segmento', titulo: 'Onde foi', texto: 'Local principal é a casa da contratante. Se cozinhou em outro lugar, escolha Outro endereço.' },
    { alvo: 'pai:#totalDia', titulo: 'A conta sai sozinha', texto: 'Aqui aparece o total de horas do dia assim que a entrada e a saída estiverem preenchidas.' },
    SALVAR,
  ] },

  // ---------- receitas ----------
  receitas: { exige: '#buscaPrato', passos: [
    { alvo: '.chips.rolagem', titulo: 'Escolha a refeição', texto: 'Este é o seu livro de ideias de pratos. Toque em uma refeição e a lista de pratos muda.' },
    { alvo: '#buscaPrato', digita: { buscaPrato: 'camarão' }, titulo: 'Procurar um prato', texto: 'Escreva o nome do prato ou um ingrediente que você tem em casa.' },
    { alvo: 'pai:#abreFiltros', titulo: 'Deixar a lista menor', texto: 'Favoritos mostra os que você marcou. Meus pratos, os que você criou. Em Filtros estão ocasião, proteína e restrições.' },
    { alvo: '#sortear', toque: true, titulo: 'Sem ideia hoje?', texto: 'Toque aqui e o cooky escolhe três sugestões para você.' },
    { alvo: '.pratos .abrir', toque: true, titulo: 'Abrir um prato', texto: 'Toque no prato para ver a ideia, os ingredientes e guardar uma anotação sua.' },
    { alvo: '.pratos .favorito', toque: true, titulo: 'Guardar nos favoritos', texto: 'O coração guarda o prato para você achar depois.' },
    { alvo: '#novoPrato', toque: true, titulo: 'Colocar um prato seu', texto: 'Use o + para guardar no livro um prato que você criou.' },
  ] },
  'form-anotacao': { passos: [
    { alvo: 'campo:anotacao', digita: { anotacao: 'A cliente prefere sem coentro' }, titulo: 'Sua anotação', texto: 'Escreva o que quiser lembrar sobre este prato. Só vocês veem. Depois toque em Salvar anotação.' },
  ] },
  'form-receita': { passos: [
    { alvo: 'campo:nome', digita: { nome: 'Risoto de abóbora' }, titulo: 'Nome do prato', texto: 'É o nome que vai aparecer no seu livro.' },
    { alvo: 'grupo:refeicoes', titulo: 'Quando ele é servido', texto: 'Toque em uma refeição ou mais. É preciso escolher pelo menos uma.' },
    { alvo: 'campo:ingredientes', digita: { ingredientes: 'abóbora, arroz arbóreo, parmesão' }, titulo: 'Ingredientes principais', texto: 'Separe com vírgula. Se este prato entrar em um cardápio da agenda, eles já vão junto.' },
    { alvo: 'grupo:Restrições', titulo: 'Quem pode comer', texto: 'Marque só o que tem certeza, como sem glúten. Isso ajuda a achar o prato pelo filtro.' },
    SALVAR,
  ] },

  // ---------- orçamentos ----------
  orcamentos: { exige: 'a[href="#orcamentos/novo"]', passos: [
    { alvo: 'a[href="#orcamentos/novo"]', toque: true, titulo: 'Quanto cobrar por um trabalho?', texto: 'Toque aqui quando alguém pedir um preço. Você descreve o trabalho e o cooky calcula o preço justo.' },
    LIMITE,
    { alvo: '.principal section.cartao:last-of-type', titulo: 'Seus orçamentos', texto: 'Todos ficam guardados aqui. Toque em um para mandar a proposta, anotar a nota ou o pagamento.' },
    { alvo: 'a[href="#orcamentos/valores"]', titulo: 'Meus valores', texto: 'Quanto vale a sua hora, o quilômetro do carro e os acréscimos. Já vem preenchido e raramente precisa mudar.' },
  ] },
  'orcamento-form': { exige: '#forc', passos: [
    { alvo: '.orc-tipos', titulo: 'Que trabalho é?', texto: 'Comece por aqui. Ao escolher, vários campos abaixo já vêm com um palpite. É só ajustar.' },
    { alvo: ['campo:quantidade', 'campo:dias'], digita: { quantidade: '12', dias: '1' }, titulo: 'Quantidade e dias', texto: 'Para quantas pessoas (ou quantas marmitas por dia) e em quantos dias.' },
    { alvo: 'campo:descricao', digita: { descricao: 'Entrada, cordeiro com duas guarnições e sobremesa' }, titulo: 'O que será feito', texto: 'Escreva como se explicasse para o cliente. Este texto vai na proposta.' },
    { alvo: 'secao:Tempo dela', titulo: 'Seu tempo tem valor', texto: 'Conte tudo: planejar, comprar, cozinhar, servir e o caminho. Uma hora e meia se escreve 1,5.' },
    { alvo: 'secao:Ingredientes e materiais', titulo: 'O que vai gastar', texto: 'Diga quem compra os ingredientes. Se for você, coloque o valor. Sem ele o preço sai baixo demais.' },
    { alvo: 'campo:c_nome', digita: { c_nome: 'Maria Souza' }, titulo: 'Para quem é', texto: 'Só o nome já basta para a proposta. O resto pode ficar para a hora da nota.' },
    { alvo: '#resultado', titulo: 'O preço aparece aqui', texto: 'O cooky mostra o preço justo, o mínimo para não sair perdendo e um valor para começar a conversa.' },
    { alvo: 'campo:valorManual', titulo: 'Quer cobrar outro valor?', texto: 'Escreva aqui o valor que decidiu. Se deixar vazio, vale o preço justo.' },
    { alvo: '#forc button.primario', toque: true, titulo: 'Guardar o orçamento', texto: 'Toque aqui no final. Na tela seguinte você manda a proposta para o cliente.' },
  ] },
  'orcamento-valores': { exige: '#fval', passos: [
    { alvo: '#fval section', titulo: 'A base de todos os preços', texto: 'Estes números entram na conta de todo orçamento novo. Os orçamentos já salvos não mudam.' },
    { alvo: 'campo:hora', titulo: 'O valor da sua hora', texto: 'É o número mais importante. Se aumentar aqui, os próximos preços sobem juntos.' },
    { alvo: '#padrao', titulo: 'Mexeu e se arrependeu?', texto: 'Este botão volta tudo para os valores sugeridos.' },
  ] },
  orcamento: { exige: '#pdfProposta', passos: [
    ETAPAS,
    { alvo: '#pdfProposta', toque: true, titulo: 'Mandar para o cliente', texto: 'Cria a proposta em PDF, pronta para enviar. O cliente não vê suas horas nem sua margem.' },
    { alvo: 'pai:[data-status="aprovado"]', titulo: 'O que o cliente respondeu?', texto: 'Quando ele responder, toque em Cliente aprovou ou Cliente recusou. Assim nada fica esquecido.' },
    { alvo: 'secao:2. Emitir a nota', titulo: 'A nota fiscal', texto: 'A nota é feita no site ou aplicativo do governo. O cooky deixa os dados prontos e mostra o passo a passo.' },
    COPIAR,
    { alvo: 'secao:3. Pagamento', titulo: 'Recebeu? Anote', texto: 'Escolha o dia e toque em Marcar como pago. O valor vai sozinho para o Financeiro.' },
  ] },
  'orcamento-aceite': { exige: '#porAgenda', passos: [
    { alvo: '#fsinal', titulo: 'O sinal', texto: 'Quando o cliente pagar a primeira parte, confira o valor e a data e toque em Registrar sinal.' },
    { alvo: '#porAgenda', toque: true, titulo: 'Reservar o dia', texto: 'Leva este trabalho para a sua agenda com os dados do orçamento já preenchidos.' },
  ] },

  // ---------- agenda ----------
  agenda: { exige: '#novoTrab', passos: [
    { alvo: '.principal section.cartao:nth-of-type(1)', titulo: 'Seu calendário', texto: 'Os dias com trabalho ficam em roxo. Toque em um dia para ver o que tem ou marcar algo novo. As setas trocam o mês.' },
    { alvo: '.principal section.cartao:nth-of-type(2)', titulo: 'Trabalhos do mês', texto: 'Toque em um trabalho para montar o cardápio, a lista de compras e o roteiro do dia.' },
    { alvo: '#novoTrab', toque: true, titulo: 'Marcar um trabalho', texto: 'Use para um almoço, uma festa ou uma entrega de marmitas. As horas da contratante continuam na tela Início.' },
    { alvo: 'a[href="#agenda/compras"]', titulo: 'Compras da semana', texto: 'Junta em uma lista só os ingredientes de todos os trabalhos dos próximos 7 dias.' },
    { alvo: '#diasContrato', titulo: 'Dias do contrato', texto: 'Diga em que dias da semana você costuma estar na contratante. O cooky avisa se marcar outra coisa junto.' },
  ] },
  'form-trabalho': { passos: [
    { alvo: 'campo:cliente_id', titulo: 'De quem é o trabalho', texto: 'Escolha o cliente. As alergias e o endereço dele vêm junto. Se ainda não tem ficha, deixe Sem ficha.' },
    { alvo: 'campo:titulo', digita: { titulo: 'Almoço de aniversário' }, titulo: 'O que é', texto: 'Um nome curto para você reconhecer na agenda.' },
    { alvo: ['campo:data', 'campo:data_fim'], titulo: 'Quando', texto: 'Se for um dia só, preencha apenas a primeira data. A outra se ajusta sozinha.' },
    { alvo: ['campo:hora_servir', 'campo:hora_chegada'], digita: { hora_servir: '13:00' }, titulo: 'A hora de servir', texto: 'Com ela o cooky calcula a que horas chegar e quando começar cada prato.' },
    { alvo: 'campo:pessoas', digita: { pessoas: '12' }, titulo: 'Quantas pessoas', texto: 'Este número acerta as quantidades da lista de compras.' },
    { alvo: 'campo:repetir', titulo: 'Acontece toda semana?', texto: 'Escolha aqui e o cooky marca todas as datas de uma vez.' },
    SALVAR,
  ] },
  'form-dias-contrato': { passos: [
    { alvo: '#dialogo .chips', titulo: 'Seus dias na contratante', texto: 'Toque nos dias em que costuma ir. Tocar de novo desmarca. Eles ganham uma bolinha azul no calendário.' },
    SALVAR,
  ] },
  trabalho: { exige: '.trab-abas', passos: [
    { alvo: '.principal section.cartao:nth-of-type(1)', titulo: 'O trabalho', texto: 'Aqui estão o cliente e o lugar. Toque no endereço para abrir o mapa, ou em Editar para mudar algo.' },
    { alvo: '#calendario', titulo: 'Lembrete no celular', texto: 'Coloca este trabalho no calendário do seu celular, que avisa você no dia.' },
    { alvo: '.trab-abas', titulo: 'As partes do trabalho', texto: 'Cardápio, compras, roteiro, o que levar e o post. Comece pelo cardápio: as outras usam o que estiver nele.' },
    { alvo: '#novoPrato', toque: true, titulo: 'Montar o cardápio', texto: 'Adicione um prato de cada vez. Se algum tiver algo a que o cliente é alérgico, aparece um aviso amarelo.' },
    { alvo: '[data-st="feito"]', titulo: 'Quando terminar', texto: 'Depois do trabalho, toque aqui para ele sair da lista do que falta fazer.' },
  ] },
  'cardapio-link': { exige: '#criarLink', passos: [
    { alvo: 'secao:Aprovação do cliente', toque: '#criarLink', titulo: 'O cliente aprova pelo celular', texto: 'Crie o link e mande para ele. Ele aprova ou pede troca, e a resposta aparece aqui e na tela Início.' },
  ] },
  'form-prato': { passos: [
    { alvo: 'campo:nome', digita: { nome: 'Escondidinho de carne' }, titulo: 'Qual prato', texto: 'Escreva o nome ou escolha um do seu livro de receitas. Os do livro já trazem os ingredientes.' },
    { alvo: 'campo:ingredientes', digita: { ingredientes: '2 kg de mandioca\n1 kg de carne-seca\n3 cebolas' }, titulo: 'Ingredientes e quantidades', texto: 'Um em cada linha, com a quantidade na frente. É daqui que sai a lista de compras.' },
    { alvo: 'campo:base', digita: { base: '6' }, titulo: 'Para quantas pessoas', texto: 'Diga para quantas pessoas são essas quantidades. O cooky aumenta ou diminui para o trabalho.' },
    { alvo: ['campo:duracaoMin', 'campo:antesMin'], digita: { duracaoMin: '90', antesMin: '15' }, titulo: 'Tempo em minutos', texto: 'Quanto leva para fazer e quantos minutos antes precisa estar pronto. É daqui que sai o roteiro.' },
    SALVAR,
  ] },
  compras: { exige: '[data-comprado]', passos: [
    { alvo: '.trab-check label', toque: '[data-comprado]', titulo: 'Já pegou? Marque', texto: 'As quantidades já estão certas para o número de pessoas. No mercado, toque no item e ele fica riscado.' },
    { alvo: '[data-setor]', titulo: 'Está no lugar errado?', texto: 'Aqui você diz em que parte do mercado o item fica. O cooky lembra da próxima vez.' },
    { alvo: 'pai:#copiarCompras', titulo: 'Mandar a lista', texto: 'Envie pelo WhatsApp para quem vai fazer as compras.' },
  ] },
  'roteiro-hora': { exige: '#informarHora', passos: [
    { alvo: '#informarHora', toque: true, titulo: 'Falta a hora de servir', texto: 'Informe a que horas a comida vai para a mesa. O cooky diz quando começar cada prato.' },
  ] },
  roteiro: { exige: '.trab-roteiro', passos: [
    { alvo: 'secao:Roteiro do dia', titulo: 'O que fazer e a que horas', texto: 'Siga de cima para baixo. O cooky fez a conta a partir da hora de servir e do tempo de cada prato.' },
  ] },
  levar: { exige: '#flevar', passos: [
    { alvo: 'secao:O que levar', titulo: 'Para não esquecer nada', texto: 'A lista já vem pronta, sem o que a cozinha do cliente tem. Marque o que já separou.' },
    { alvo: '#flevar', digita: { nome: 'faca de pão' }, titulo: 'Falta alguma coisa?', texto: 'Escreva o item e toque em Incluir. O × tira um item da lista.' },
  ] },

  // ---------- clientes ----------
  clientes: { exige: '#novoCliente', passos: [
    { alvo: '#novoCliente', toque: true, titulo: 'Guardar um cliente', texto: 'Crie uma ficha para cada cliente. O cooky lembra das alergias, dos gostos e do endereço por você.' },
    { alvo: '#listaClientes', titulo: 'Suas fichas', texto: 'Os clientes aparecem aqui com as alergias em destaque. Toque em um nome para abrir a ficha.' },
  ] },
  'form-cliente': { passos: [
    { alvo: 'campo:nome', digita: { nome: 'Maria Souza' }, titulo: 'Só o nome é obrigatório', texto: 'Preencha o resto aos poucos, quando souber. Dá para completar a ficha depois.' },
    { alvo: 'grupo:alergias', titulo: 'Alergias', texto: 'Toque em todas que o cliente tem. O cooky avisa se um prato do cardápio puder fazer mal.' },
    { alvo: ['campo:gosta', 'campo:naoGosta'], digita: { gosta: 'Peixe, comida mineira', naoGosta: 'Coentro' }, titulo: 'O gosto da casa', texto: 'Anote o que o cliente ama e o que não quer ver no prato.' },
    { alvo: 'grupo:equipamentos', titulo: 'O que a cozinha tem', texto: 'Marque o que já existe na casa. Assim a lista do que levar fica menor.' },
    { alvo: 'campo:whatsapp', digita: { whatsapp: '11 90000-0000' }, titulo: 'WhatsApp', texto: 'Com o número aqui, você manda proposta e cardápio com um toque.' },
    SALVAR,
  ] },
  cliente: { exige: '#marcar', passos: [
    { alvo: 'pai:#marcar', titulo: 'Atalhos deste cliente', texto: 'Marque um trabalho para ele ou complete a ficha. Com o telefone e o endereço salvos, aparecem também WhatsApp e Mapa.' },
    { alvo: 'secao:Pacotes', titulo: 'Pacotes', texto: 'Para quem paga vários dias de uma vez. O cooky conta os dias usados e avisa quando está acabando.' },
    { alvo: 'secao:Trabalhos', titulo: 'Tudo o que já fez para ele', texto: 'Os trabalhos passados e os marcados. Toque em um para rever o cardápio.' },
  ] },
  'form-pacote': { passos: [
    { alvo: ['campo:nome', 'campo:total'], digita: { nome: '5 dias de marmitas', total: '5' }, titulo: 'O que o cliente comprou', texto: 'Dê um nome e diga quantos dias estão no pacote.' },
    { alvo: 'campo:validade', titulo: 'Até quando vale', texto: 'Se tiver prazo, coloque aqui. Se não tiver, deixe vazio.' },
    { alvo: '#dinheiro', digita: { valor: '1.500,00' }, titulo: 'Valor e pagamento', texto: 'Quanto custou e o dia em que foi pago. Sem a data, ele aparece como falta receber no Financeiro.' },
    SALVAR,
  ] },

  // ---------- financeiro ----------
  financeiro: { exige: '#selAno', passos: [
    { alvo: '.principal > .grade-2', titulo: 'Seu dinheiro em dois números', texto: 'O que já recebeu no ano e o que ainda falta receber. Você só olha: tudo vem das outras telas.' },
    LIMITE,
    { alvo: 'secao:Falta receber', titulo: 'Quem ainda não pagou', texto: 'O que passou da data aparece como vencido. Toque na linha para abrir e anotar o pagamento.' },
    { alvo: 'secao:Recebido em', titulo: 'O que já entrou', texto: 'Os pagamentos, separados por mês.' },
    { alvo: '#selAno', titulo: 'Ver outro ano', texto: 'Toque aqui para trocar o ano.' },
  ] },

  // ---------- reembolsos ----------
  reembolsos: { exige: '#novaDesp', passos: [
    PERIODO,
    { alvo: '.principal section.cartao:nth-of-type(2)', titulo: 'Gastos para receber de volta', texto: 'O que você pagou do seu bolso para a contratante, como ingredientes ou uma viagem. Toque na linha para corrigir.' },
    { alvo: '#novaDesp', toque: true, titulo: 'Anotar um gasto', texto: 'Use o + logo depois de pagar e guarde o comprovante. Ele vai junto com o relatório do mês.' },
  ] },
  'form-reembolso': { passos: [
    { alvo: '#dialogo .segmento', titulo: 'Que gasto foi?', texto: 'Deslocamento é viagem para fora do local principal. Insumos são ingredientes e materiais.' },
    { alvo: ['campo:descricao', 'campo:valor'], digita: { descricao: 'Pedágio e combustível', valor: '86,40' }, titulo: 'O que foi e quanto custou', texto: 'Uma frase curta e o valor do comprovante, com vírgula nos centavos.' },
    SALVAR,
  ] },

  // ---------- fechamento ----------
  fechamentos: { exige: '.principal .lista', passos: [
    { alvo: '.principal section.cartao', titulo: 'Fechar o mês', texto: 'Quando o mês acabar, ele fica como pronto para fechar. Toque nele para gerar o relatório e receber o pagamento.' },
  ] },
  fechar: { exige: '#fechar', passos: [
    { alvo: 'secao:Prévia do fechamento', titulo: 'Confira antes', texto: 'As horas do período e o valor da nota, já calculados pelas regras do contrato.' },
    { alvo: '#previa', titulo: 'Ver sem compromisso', texto: 'Mostra como o relatório vai ficar. Não fecha nada.' },
    { alvo: '#fechar', toque: true, titulo: 'Fechar de verdade', texto: 'Toque só depois do último dia de trabalho do período. As horas ficam travadas para ninguém mudar sem querer.' },
  ] },
  fechado: { exige: '#compartilhar', passos: [
    ETAPAS,
    { alvo: '#compartilhar', toque: true, titulo: '1. O relatório', texto: 'Cria o PDF com as horas para mandar por e-mail ou WhatsApp.' },
    { alvo: 'ol.passos', titulo: '2. A nota fiscal', texto: 'A nota é feita no site do governo. Siga estes passos com o site aberto.' },
    COPIAR,
    { alvo: '#fnota', digita: { numero: '12' }, titulo: 'O número da nota', texto: 'Depois de emitir, escreva o número aqui e toque em Salvar.' },
    { alvo: 'secao:3. E-mail', titulo: '3. Avisar a contratante', texto: 'O texto já está pronto. Anexe o relatório e a nota, envie e toque em Marcar como enviado.' },
    { alvo: 'secao:4. Pagamento', titulo: '4. Caiu na conta?', texto: 'Escolha o dia em que recebeu e toque em Marcar como pago. Pronto, o mês está resolvido.' },
    { alvo: 'pai:#reabrir', titulo: 'Fechou com algo errado?', texto: 'Por aqui dá para reabrir, corrigir as horas e fechar de novo.' },
  ] },

  // ---------- Instagram ----------
  pagina: { exige: '#vitrine', passos: [
    { alvo: '#ideias', toque: '[data-fazer]', titulo: 'Sem ideia do que postar?', texto: 'O cooky sugere pela época do ano e pelos seus trabalhos. Toque em Montar o post e a legenda já vem escrita.' },
    { alvo: '#vitrine', titulo: 'Sua vitrine', texto: 'Uma página para os clientes, com os seus posts. Você continua postando no Instagram e ela se atualiza sozinha.' },
    { alvo: '#publicar', titulo: 'Mostrar para o mundo', texto: 'Este botão põe a vitrine no ar ou tira. No ar, qualquer pessoa com o endereço pode ver e pedir orçamento.' },
    { alvo: '#fpag', titulo: 'Os textos', texto: 'Conte quem você é, o que faz e onde atende. Depois toque em Salvar textos.' },
  ] },
  'instagram-pedidos': { exige: '[data-orcar]', passos: [
    { alvo: '#pedidos', toque: '[data-orcar]', titulo: 'Chegou um pedido', texto: 'Alguém pediu orçamento pela vitrine. Toque em Fazer orçamento: a ficha e o formulário já vêm preenchidos.' },
  ] },
  post: { exige: '#montaPost', passos: [
    { alvo: '#maisFotos', toque: true, titulo: 'Escolha as fotos', texto: 'Pegue do celular. O cooky ajusta o tamanho e coloca a sua logo no canto.' },
    { alvo: 'campo:legendaPost', titulo: 'A legenda', texto: 'Já vem pronta, mas é sua: mude o que quiser. O nome do cliente nunca aparece.' },
    { alvo: '#mandarPost', titulo: 'Levar para o Instagram', texto: 'A legenda é copiada e abre uma lista de aplicativos. Escolha o Instagram e cole a legenda lá.' },
  ] },

  // ---------- ajustes ----------
  ajustes: { exige: '#fcfg', passos: [
    { alvo: '#menuTelas', titulo: 'Menu mais simples', texto: 'Desmarque o que você não usa e ele some do menu. Nada é apagado: marque de novo e ele volta.' },
    { alvo: 'secao:Contrato', titulo: 'Os números do contrato', texto: 'Já estão certos e entram em todas as contas. Só mude se o contrato mudar.' },
    { alvo: '#usarLocal', titulo: 'Onde fica o trabalho', texto: 'Toque uma vez, estando na casa da contratante. Assim o cooky sabe quando você está no local principal.' },
    { alvo: ['secao:Lenita (prestadora)', 'secao:Contratante (tomadora)'], titulo: 'Dados para a nota', texto: 'Seus dados e os da contratante. Eles vão para o relatório e para a nota.' },
    { alvo: '#fcfg > button.primario', toque: true, titulo: 'Guardar as mudanças', texto: 'Mudou algo acima? Toque aqui para valer.' },
    { alvo: '#exportar', titulo: 'Guardar uma cópia', texto: 'Baixa uma planilha com tudo o que está no cooky. Vale fazer de vez em quando.' },
    { alvo: 'secao:Explicações das telas', titulo: 'Estes balões', texto: 'Aqui você desliga as explicações ou pede para ver todas de novo.' },
  ] },
};

const POR_FORMULARIO = { fl: 'form-horas', fe: 'form-esqueci', fd: 'form-reembolso', fp: 'form-receita', fnota: 'form-anotacao',
  ftr: 'form-trabalho', fdc: 'form-dias-contrato', fpr: 'form-prato', fcli: 'form-cliente', fpac: 'form-pacote' };

/** Guias da tela, na ordem em que devem aparecer. O "exige" de cada um decide se ele cabe no momento. */
export function guiasDaTela(nome, arg) {
  switch (nome) {
    case 'horas': return ['horas'];
    case 'receitas': return ['receitas'];
    case 'orcamentos': return !arg ? ['orcamentos'] : arg === 'valores' ? ['orcamento-valores'] : arg === 'novo' || arg.startsWith('editar-') ? ['orcamento-form'] : ['orcamento', 'orcamento-aceite'];
    case 'agenda': return !arg ? ['agenda'] : arg === 'compras' ? ['compras'] : ['trabalho', 'cardapio-link', 'compras', 'roteiro-hora', 'roteiro', 'levar', 'post'];
    case 'clientes': return arg ? ['cliente'] : ['clientes'];
    case 'financeiro': return ['financeiro'];
    case 'reembolsos': return ['reembolsos'];
    case 'fechamento': return arg ? ['fechar', 'fechado'] : ['fechamentos'];
    case 'pagina': return arg ? ['post'] : ['instagram-pedidos', 'pagina'];
    case 'ajustes': return ['ajustes'];
    default: return ['inicio', 'ponto-aberto'];
  }
}
export const guiaDoFormulario = (idForm) => (POR_FORMULARIO[idForm] ? [POR_FORMULARIO[idForm]] : []);
