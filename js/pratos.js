// Acervo de ideias de pratos do livro de receitas. São ideias, não receitas completas.
//
// Cada linha: refeições | nome | ideia | ingredientes principais | marcas | variação
// - O código de cada prato vem do nome. Mudar um nome solta o favorito e a anotação dele.
// - Ingredientes: citar sempre os que têm glúten, leite, ovo ou carne; o teste
//   tests/pratos.test.mjs confere as marcas de restrição contra essa lista.
export const REFEICOES = [
  ['cafe', 'Café da manhã'], ['brunch', 'Brunch'], ['almoco', 'Almoço'], ['lanche', 'Café da tarde'],
  ['petisco', 'Entradas e petiscos'], ['jantar', 'Jantar'], ['sobremesa', 'Sobremesa'],
];
export const OCASIOES = [
  ['dia', 'Dia a dia'], ['marmita', 'Marmita'], ['visita', 'Receber visitas'], ['festa', 'Natal e festas'], ['leve', 'Refeição leve'],
];
export const RESTRICOES = [['veg', 'Vegetariano'], ['vegano', 'Vegano'], ['sg', 'Sem glúten'], ['sl', 'Sem lactose']];
export const PROTEINAS = [['ave', 'Aves'], ['carne', 'Carne bovina'], ['porco', 'Porco'], ['cordeiro', 'Cordeiro'], ['peixe', 'Peixes e frutos do mar'], ['ovo', 'Ovos']];

const LINHAS = `
cafe,brunch|Ovos mexidos cremosos no brioche|Ovos em fogo baixo, tirados ainda úmidos, sobre brioche tostado na manteiga e cebolinha por cima.|ovos, brioche, manteiga, cebolinha|dia,visita,veg,ovo|Finalize com salmão defumado ou cogumelos salteados.
cafe,brunch|Tapioca de queijo coalho com melaço|Massa fina e crocante nas bordas, queijo tostado por dentro e um fio de melaço de cana.|goma de tapioca, queijo coalho, melaço de cana|dia,veg,sg|Troque o melaço por tomate e orégano na versão salgada.
cafe|Cuscuz nordestino com ovo e manteiga de garrafa|Cuscuz soltinho no vapor, ovo de gema mole e manteiga de garrafa na hora de servir.|flocão de milho, ovos, manteiga de garrafa|dia,veg,sg,ovo|Acrescente carne de sol desfiada para um café reforçado.
cafe,lanche|Crepioca de frango com requeijão|Massa rápida de ovo e tapioca, dobrada com frango bem temperado e requeijão.|goma de tapioca, ovos, frango, requeijão|dia,sg,ave|Vale rechear com espinafre e ricota.
cafe,brunch|Panqueca americana com calda de frutas vermelhas|Pilha alta e fofa, calda quente de frutas e iogurte para equilibrar o doce.|farinha de trigo, leite, ovos, manteiga, frutas vermelhas, iogurte|visita,veg|No verão, use manga com maracujá.
cafe,brunch|Panqueca de banana e coco|Banana bem madura dá o doce e a liga; coco tostado dá textura.|banana, ovos, coco ralado, canela|leve,dia,veg,sg,sl,ovo|Sirva com pasta de amendoim.
cafe|Mingau de aveia com maçã caramelizada|Aveia cozida devagar, maçã dourada com canela e nozes por cima.|aveia, leite, maçã, canela, nozes, açúcar|dia,leve,veg|Troque o leite por bebida de amêndoas.
cafe,brunch|Granola de castanhas da casa com iogurte|Granola pouco doce, assada em pedaços grandes, em taça com iogurte e fruta da estação.|aveia, castanhas, mel, iogurte, frutas|dia,leve,veg|Embale em potes como presente para o cliente.
cafe,brunch|Bowl de açaí com frutas e castanhas|Açaí batido grosso, frutas cortadas na hora e castanha-do-pará laminada.|açaí, banana, morango, castanha-do-pará|leve,dia,vegano,sg|Versão paraense: sem doce, com farinha de tapioca.
cafe,brunch|Pudim de chia com leite de coco e manga|Montado na véspera em copinhos, camada de manga batida por cima.|chia, leite de coco, manga|leve,visita,vegano,sg|Troque a manga por compota de goiaba.
cafe,brunch,lanche|Pão de queijo recheado|Pão de queijo mineiro aberto ainda quente, com pernil desfiado ou requeijão.|polvilho, queijo, ovos, leite, pernil|dia,visita,sg,porco|Mini tamanho vira petisco de recepção.
cafe,lanche|Bolo de fubá cremoso|Forma sozinho uma camada de creme no meio. Bom ainda morno, com café coado.|fubá, leite, ovos, queijo, açúcar, farinha de trigo|dia,visita,veg|Pedaços de goiabada no fundo da forma.
cafe,lanche|Bolo de banana com aveia|Banana madura, canela e aveia no lugar de parte da farinha.|banana, aveia, ovos, canela, farinha de trigo|dia,leve,veg,sl|Nozes e gotas de chocolate para as crianças.
cafe,brunch|Torrada de abacate com ovo pochê|Abacate com limão, ovo de gema mole e pimenta calabresa.|pão de fermentação natural, abacate, ovos, limão|leve,visita,veg,sl,ovo|Sementes tostadas dão crocância.
cafe,brunch|Omelete de ervas com queijo de cabra|Omelete francês, liso e sem dourar, com ervas frescas.|ovos, queijo de cabra, manteiga, ervas|leve,visita,veg,sg,ovo|Sirva com salada de rúcula no brunch.
cafe,brunch|Salada de frutas com calda de hortelã|Frutas em cubos do mesmo tamanho, calda leve de hortelã e limão.|frutas da estação, hortelã, limão, açúcar|dia,leve,visita,vegano,sg|Troque a calda por água de coco com gengibre.
cafe,brunch|Rabanada assada com doce de leite|Pão dormido no leite com baunilha, assado até dourar em vez de frito.|pão, leite, ovos, canela, doce de leite|festa,visita,veg|Com vinho do Porto, fica com cara de ceia de Natal.
cafe,brunch|Beiju com coco e banana-da-terra|Beiju de tapioca úmida com coco, banana-da-terra grelhada ao lado.|goma de tapioca, coco, banana-da-terra|dia,vegano,sg|Um fio de leite de coco por cima.
brunch,almoco|Shakshuka com ovos e pimentões|Ovos cozidos no molho de tomate e pimentão, direto na frigideira à mesa.|ovos, tomate, pimentão, cebola, cominho|visita,veg,sg,sl,ovo|Queijo feta esfarelado por cima, se puder lactose.
brunch|Ovos beneditinos com couve crocante|Ovo pochê, holandesa de limão e couve frita no lugar do espinafre.|ovos, pão, manteiga, limão, couve, presunto|visita,ovo,porco|Troque o presunto por salmão ou palmito.
brunch,almoco,jantar|Quiche de alho-poró e gorgonzola|Massa amanteigada bem assada, creme leve e alho-poró suado devagar.|farinha de trigo, manteiga, ovos, creme de leite, alho-poró, gorgonzola|visita,veg|Pode ser feita na véspera e reaquecida no forno.
brunch,petisco|Tábua de queijos e frutas da estação|Queijos brasileiros de texturas diferentes, mel, castanhas, uvas e pães.|queijos, mel, castanhas, uvas, pães|visita,festa,veg|Goiabada cascão e queijo meia cura para um toque mineiro.
brunch,almoco|Salada de batatas com salmão defumado|Batatas mornas, iogurte com endro e alcaparras.|batata, salmão defumado, iogurte, endro, alcaparras|visita,leve,sg,peixe|Beterraba assada dá cor ao prato.
brunch,lanche|Waffle de pão de queijo|Massa de pão de queijo na máquina de waffle, crocante por fora e puxenta por dentro.|polvilho, queijo, ovos, leite|visita,veg,sg|Salgado com ovo frito, ou doce com goiabada.
brunch,petisco|Mini sanduíche de rosbife e mostarda|Rosbife rosado em fatias finas, rúcula e mostarda em grãos.|pão, carne bovina, mostarda, rúcula|visita,festa,sl,carne|Picles de cebola roxa no lugar da rúcula.
brunch,petisco|Frittata de abobrinha, tomate e manjericão|Assada em forma e cortada em quadrados, boa quente ou fria.|ovos, abobrinha, tomate, manjericão, parmesão|visita,marmita,leve,veg,sg,ovo|Sem o parmesão, atende quem não come lactose.
almoco,jantar|Frango assado com limão-siciliano e tomilho|Pele bem seca antes do forno para dourar, molho feito com o fundo da assadeira.|frango, limão-siciliano, tomilho, alho, azeite|dia,visita,sg,sl,ave|Batatas e cenouras assam junto e viram acompanhamento.
almoco|Galinhada goiana|Arroz cozido no caldo do frango, com açafrão-da-terra, milho e cheiro-verde.|frango, arroz, açafrão-da-terra, milho, cheiro-verde|dia,visita,marmita,sg,sl,ave|Pequi para quem gosta e conhece.
almoco|Frango com quiabo e angu|Quiabo dourado à parte para não soltar baba, angu mole de fubá.|frango, quiabo, fubá, alho|dia,visita,sg,sl,ave|Ora-pro-nóbis no lugar do quiabo.
almoco,jantar|Estrogonofe de frango com cogumelos|Frango dourado em etapas, cogumelos frescos e creme só no final.|frango, cogumelos, creme de leite, tomate, mostarda|dia,marmita,ave|Batata assada no lugar da palha deixa mais leve.
almoco|Frango grelhado com purê de mandioquinha|Peito em salmoura rápida para não ressecar, purê liso de mandioquinha.|frango, mandioquinha, azeite, ervas|dia,marmita,leve,sg,sl,ave|Molho de laranja reduzido por cima.
almoco|Escondidinho de carne-seca|Purê de mandioca, carne-seca acebolada e queijo gratinado.|carne-seca, mandioca, cebola, queijo coalho, manteiga|dia,visita,marmita,sg,carne|Em porções individuais, congela bem.
almoco,jantar|Carne de panela com mandioca|Músculo ou acém em cozimento lento, até a mandioca engrossar o molho.|carne bovina, mandioca, tomate, cebola, louro|dia,marmita,sg,sl,carne|A sobra desfiada recheia panqueca ou pastel.
almoco|Bife acebolado com arroz, feijão e couve|O clássico bem-feito: frigideira muito quente e couve cortada fininha.|carne bovina, cebola, arroz, feijão, couve|dia,marmita,sg,sl,carne|Ovo frito por cima vira bife a cavalo.
almoco|Picadinho com farofa e banana|Carne na ponta da faca, molho encorpado, banana à milanesa e ovo.|carne bovina, tomate, farinha de mandioca, banana, ovos, farinha de rosca|dia,visita,sl,carne|Banana grelhada no lugar da milanesa simplifica o preparo.
almoco|Almôndegas ao molho de tomate rústico|Carne misturada com pão umedecido para ficar macia, molho com manjericão.|carne bovina, pão, leite, ovos, tomate, manjericão|dia,marmita,carne|Sirva com polenta mole.
almoco|Feijoada em versão leve|Carnes magras, feijão-preto encorpado, laranja, couve e farofa.|feijão-preto, lombo de porco, carne-seca, laranja, couve, farinha de mandioca|visita,sg,sl,porco,carne|Versão vegetariana com abóbora e cogumelo defumado.
almoco|Lombo de porco com abacaxi grelhado|Lombo em salmoura, assado rosado, abacaxi marcado na grelha.|lombo de porco, abacaxi, alho, mel|visita,festa,sg,sl,porco|Farofa de castanhas ao lado.
almoco|Costelinha suína com goiabada picante|Assada devagar e coberta e depois caramelizada com goiabada e pimenta.|costelinha de porco, goiabada, pimenta, vinagre|visita,sg,sl,porco|Purê de batata-doce acompanha bem.
almoco|Moqueca de peixe e camarão|Montada em camadas na panela de barro, com dendê e leite de coco.|peixe branco, camarão, leite de coco, dendê, pimentão, coentro|visita,sg,sl,peixe|Na capixaba, use azeite e urucum, sem coco nem dendê.
almoco,jantar|Peixe assado em papelote com legumes|Cada pessoa abre o seu à mesa. Cozinha no próprio vapor.|peixe branco, abobrinha, tomate-cereja, limão, azeite|leve,visita,dia,sg,sl,peixe|Leite de coco e gengibre dão um ar tailandês.
almoco,jantar|Salmão grelhado com crosta de gergelim|Selado com a pele para baixo, crosta de gergelim e legumes na chapa.|salmão, gergelim, brócolis, cenoura, limão|leve,visita,sg,sl,peixe|Purê de couve-flor no lugar do arroz.
almoco|Tilápia crocante com vinagrete de manga|Filé empanado em farinha de milho e vinagrete fresco de manga.|tilápia, farinha de milho, ovos, manga, cebola roxa|dia,sg,sl,peixe|Assada no forno também fica crocante.
almoco|Bobó de camarão|Creme de mandioca com dendê e camarões postos só no fim.|camarão, mandioca, leite de coco, dendê, tomate|visita,festa,sg,sl,peixe|Cogumelos no lugar do camarão para vegetarianos.
almoco|Baião de dois cremoso|Arroz e feijão-de-corda com queijo coalho, nata e coentro.|arroz, feijão-de-corda, queijo coalho, nata, coentro|dia,visita,marmita,veg,sg|Carne de sol acebolada ao lado.
almoco,jantar|Risoto de limão-siciliano com camarão|Risoto claro e fresco, camarões selados à parte e raspas de limão.|arroz arbóreo, camarão, limão-siciliano, manteiga, parmesão, vinho branco|visita,sg,peixe|Aspargos no lugar do camarão.
almoco|Nhoque de batata com ragu de costela|Massa leve com pouca farinha, costela desfiada em molho lento.|batata, farinha de trigo, ovos, carne bovina, tomate, vinho tinto|visita,sl,carne|O ragu pode ficar pronto dois dias antes.
almoco|Lasanha de berinjela|Fatias de berinjela assadas no lugar da massa, molho de tomate e muçarela.|berinjela, tomate, muçarela, parmesão|dia,marmita,leve,veg,sg|Acrescente carne moída ou lentilha para mais sustância.
almoco|Panqueca de carne ao molho de tomate|Massa fina, recheio úmido e gratinado leve.|farinha de trigo, leite, ovos, carne bovina, tomate, queijo|dia,marmita,carne|Espinafre batido na massa deixa verde e agrada crianças.
almoco,jantar|Abobrinha recheada com quinoa|Meia abobrinha assada com quinoa, tomate, azeitona e ervas.|abobrinha, quinoa, tomate, azeitona, ervas|leve,dia,vegano,sg|Vale fazer com pimentão ou berinjela.
almoco|Curry de grão-de-bico com leite de coco|Especiarias tostadas primeiro, molho cremoso e arroz perfumado.|grão-de-bico, leite de coco, tomate, curry, arroz|dia,marmita,leve,vegano,sg|Abóbora em cubos deixa mais doce e colorido.
almoco|Moqueca de banana-da-terra e palmito|Mesmo caminho da moqueca de peixe, com banana-da-terra e palmito.|banana-da-terra, palmito, leite de coco, dendê, pimentão|visita,vegano,sg|Caju fresco na época.
almoco|Bowl de arroz integral, legumes assados e homus|Legumes de cores diferentes, homus e molho de limão.|arroz integral, abóbora, brócolis, grão-de-bico, tahine, limão|leve,marmita,dia,vegano,sg|Frango desfiado para quem come carne.
almoco|Salada Caesar com frango grelhado|Alface bem fria, croutons feitos na hora e molho de anchova.|alface, frango, pão, parmesão, anchova, ovos|leve,dia,ave,peixe|Camarão grelhado no lugar do frango.
almoco|Salada de quinoa com manga e castanha de caju|Quinoa fria e solta, manga, pepino, hortelã e castanha.|quinoa, manga, pepino, hortelã, castanha de caju|leve,marmita,vegano,sg|Camarão frio faz dela prato único.
almoco|Salpicão de frango com maçã verde|Frango desfiado grosso, maçã, cenoura e batata-palha na hora de servir.|frango, maçã verde, cenoura, maionese, ovos, batata-palha|dia,festa,sg,sl,ave|Iogurte no lugar de parte da maionese alivia o prato.
almoco|Arroz de pato com laranja|Arroz no caldo do pato, carne desfiada e pele crocante por cima.|pato, arroz, laranja, vinho tinto|visita,festa,sg,sl,ave|Com coxa de frango caipira, o custo cai bastante.
almoco|Quibe assado recheado|Camadas finas de quibe e recheio de carne com cebola e hortelã.|trigo para quibe, carne bovina, cebola, hortelã|dia,marmita,sl,carne|Quibe de abóbora com lentilha para vegetarianos.
almoco|Vaca atolada|Costela muito macia, mandioca desmanchando e cheiro-verde.|carne bovina, mandioca, tomate, cheiro-verde|dia,visita,sg,sl,carne|Agrião por cima corta a gordura.
almoco|Polenta cremosa com ragu de cogumelos|Polenta mole e cogumelos variados bem dourados.|fubá, cogumelos, tomate, vinho tinto, azeite|visita,vegano,sg|Parmesão por cima, se puder.
almoco|Macarrão de forno com frango e brócolis|Assado com molho branco leve e casquinha crocante.|macarrão, frango, brócolis, leite, manteiga, farinha de trigo, queijo|dia,marmita,ave|Atum e milho para uma versão econômica.
almoco|Feijão-tropeiro com lombo|Feijão inteiro, farinha de mandioca, ovo, couve e lombo dourado.|feijão, farinha de mandioca, ovos, couve, lombo de porco, bacon|dia,visita,marmita,sg,sl,porco|Banana-da-terra frita para acompanhar.
almoco|Iscas de frango ao molho de mostarda e mel|Molho agridoce que aguenta bem o reaquecimento.|frango, mostarda, mel, cebola|dia,marmita,sg,sl,ave|Sirva com arroz e legumes no vapor.
almoco|Carne moída com legumes e purê|Carne bem dourada, cenoura e vagem em cubinhos, purê de batata.|carne bovina, cenoura, vagem, batata, leite, manteiga|dia,marmita,sg,carne|Montada em camadas, vira torta de pastor.
jantar|Filé mignon ao molho de vinho com batata gratinada|Medalhões selados, molho reduzido e batata em camadas finas.|carne bovina, vinho tinto, batata, creme de leite, queijo|visita,festa,sg,carne|Molho de pimenta-verde no lugar do vinho.
jantar|Ravióli de abóbora com manteiga de sálvia|Recheio doce de abóbora assada, manteiga dourada e sálvia crocante.|farinha de trigo, ovos, abóbora, manteiga, sálvia, parmesão|visita,veg|Amaretto esfarelado por cima, à moda de Mântua.
jantar|Espaguete ao vôngole|Molho feito só com a água das conchas, vinho branco e salsinha.|macarrão, vôngole, vinho branco, alho, salsinha, azeite|visita,sl,peixe|Mexilhões costumam custar menos.
jantar|Risoto de cogumelos com queijo da Canastra|Cogumelos frescos e secos, finalizado com Canastra curado.|arroz arbóreo, cogumelos, queijo da Canastra, manteiga, vinho branco|visita,veg,sg|Sirva com medalhão de filé para quem come carne.
jantar|Polvo grelhado com batatas ao murro|Polvo cozido antes e marcado na grelha forte, páprica e azeite.|polvo, batata, alho, páprica, azeite|visita,festa,sg,sl,peixe|Lula recheada como alternativa mais simples.
jantar|Creme de abóbora com gengibre e coco|Aveludado, com sementes de abóbora tostadas.|abóbora, gengibre, leite de coco, sementes de abóbora|leve,dia,vegano,sg|Camarões salteados no centro para uma ocasião especial.
jantar|Caldo verde|Batata batida, couve finíssima e linguiça dourada.|batata, couve, linguiça de porco, azeite|dia,sg,sl,porco|Cogumelo defumado no lugar da linguiça.
jantar|Canja com ervas frescas|Caldo claro feito com a ave inteira, arroz, cenoura e hortelã.|frango, arroz, cenoura, hortelã|leve,dia,sg,sl,ave|Limão espremido na hora, no estilo grego.
jantar|Sopa de cebola gratinada|Cebola caramelizada sem pressa, pão e queijo gratinado.|cebola, caldo de carne bovina, manteiga, pão, queijo gruyère|visita,carne|Caldo de legumes deixa vegetariana.
jantar|Gaspacho com camarão|Sopa fria de tomate para noites quentes, camarão grelhado em cima.|tomate, pepino, pimentão, azeite, camarão|leve,visita,sg,sl,peixe|Melancia batida junto deixa mais refrescante.
jantar|Tartine de cogumelos com ovo mollet|Pão grosso tostado, cogumelos na manteiga e gema escorrendo.|pão, cogumelos, manteiga, ovos, tomilho|leve,veg,ovo|Queijo de cabra embaixo dos cogumelos.
jantar|Ceviche de peixe branco com batata-doce|Peixe muito fresco, limão na hora e batata-doce cozida para equilibrar.|peixe branco, limão, cebola roxa, coentro, batata-doce, pimenta|leve,visita,sg,sl,peixe|Versão de palmito e manga para vegetarianos.
jantar|Atum selado com salada de pepino|Lombo de atum só marcado por fora, pepino agridoce.|atum, pepino, vinagre de arroz, gergelim, shoyu|leve,visita,sl,peixe|Tamari sem trigo no lugar do shoyu atende quem evita glúten.
jantar|Frango ao molho de laranja e gengibre|Pedaços dourados, molho brilhante e arroz branco.|frango, laranja, gengibre, amido de milho, arroz|dia,sg,sl,ave|Brócolis e castanha completam o prato.
jantar|Penne ao pesto de manjericão e tomate assado|Pesto feito na hora, tomates assados até adocicar.|macarrão, manjericão, castanhas, parmesão, tomate, azeite|dia,veg|Pesto de rúcula com castanha-do-pará.
jantar|Wrap de folhas com carne desfiada|Folhas de alface firmes no lugar do pão, carne temperada e vinagrete.|alface, carne bovina, tomate, cebola, limão|leve,dia,sg,sl,carne|Aproveita a sobra da carne de panela.
jantar|Berinjela à parmegiana assada|Sem fritura: fatias assadas, tomate e queijo gratinado.|berinjela, farinha de rosca, ovos, tomate, muçarela, parmesão|dia,visita,veg|Também funciona com chuchu ou abobrinha.
jantar|Cordeiro assado com hortelã e cuscuz marroquino|Carré ou paleta com ervas, cuscuz com frutas secas.|cordeiro, hortelã, alho, cuscuz marroquino, damasco, amêndoas|visita,festa,sl,cordeiro|Quinoa no lugar do cuscuz tira o glúten.
jantar|Bacalhau com natas|Lascas grandes, batata em cubos e creme gratinado.|bacalhau, batata, creme de leite, leite, farinha de trigo, cebola|visita,festa,peixe|Em porções individuais, vai direto do forno à mesa.
almoco,jantar|Bacalhau à Gomes de Sá|Lascas de bacalhau, batata, cebola, azeitonas, ovo e bastante azeite.|bacalhau, batata, cebola, azeitonas, ovos, azeite|visita,festa,sg,sl,peixe|Grão-de-bico entra bem no meio das batatas.
almoco,jantar|Peru de Natal com molho de laranja|Salmoura de ervas na véspera, assado coberto e dourado no fim.|peru, laranja, ervas, manteiga|festa,sg,ave|Só o peito, recheado e enrolado, para famílias pequenas.
almoco,jantar|Tender com cravo e abacaxi|Riscado em losangos, cravos e glacê de abacaxi com mostarda.|tender de porco, abacaxi, mostarda, cravo, açúcar mascavo|festa,porco,sl|Glacê de maracujá no lugar do abacaxi.
almoco,jantar|Pernil assado com ervas e laranja|Marinado de um dia para o outro, forno baixo por horas.|pernil de porco, laranja, alho, louro, vinho branco|festa,visita,sg,sl,porco|A sobra vira sanduíche com molho do assado.
almoco,jantar|Arroz de festa com castanhas e frutas secas|Arroz solto com amêndoas, damasco, uva-passa à parte e salsinha.|arroz, amêndoas, damasco, uva-passa, salsinha|festa,vegano,sg|Arroz selvagem misturado dá contraste.
almoco,jantar|Farofa de castanhas e banana-passa|Farinha de mandioca bem torrada, cebola dourada e castanhas.|farinha de mandioca, castanhas, banana-passa, cebola, azeite|festa,visita,vegano,sg|Bacon para quem come carne.
almoco,jantar|Lentilha de Ano-Novo com legumes|Lentilha inteira, cenoura, salsão e louro, servida morna.|lentilha, cenoura, salsão, louro, azeite|festa,marmita,dia,vegano,sg|Linguiça defumada em rodelas, à parte.
almoco,jantar|Wellington de cogumelos e castanhas|Massa folhada dourada, recheio firme de cogumelos. Prato principal para quem não come carne.|massa folhada de trigo, manteiga, cogumelos, castanhas, espinafre, ovos|festa,visita,veg|Massa folhada sem manteiga e sem ovo deixa vegano.
petisco|Bolinho de bacalhau|Mais bacalhau do que batata, frito na hora.|bacalhau, batata, ovos, salsinha|visita,festa,sg,sl,peixe|Aïoli de limão para acompanhar.
petisco|Dadinho de tapioca com geleia de pimenta|Tapioca com queijo coalho, crocante por fora.|tapioca granulada, leite, queijo coalho, geleia de pimenta|visita,festa,veg,sg|Melaço de cana no lugar da geleia.
petisco|Bruschetta de tomate e manjericão|Tomate temperado na última hora para o pão ficar crocante.|pão, tomate, manjericão, alho, azeite|visita,dia,vegano|Figo com presunto cru e queijo de cabra.
petisco|Croquete de costela|Costela desfiada no próprio caldo reduzido, empanada em farinha fina.|carne bovina, farinha de trigo, farinha de rosca, ovos, leite, manteiga|visita,festa,carne|Croquete de jaca verde para vegetarianos.
petisco|Coxinha de frango com massa de mandioca|Massa macia de mandioca, tamanho de uma mordida.|frango, mandioca, manteiga, ovos, farinha de mandioca|visita,festa,sg,ave|Recheio de queijo com alho-poró.
petisco|Camarão no coco com molho de manga|Empanado em coco ralado grosso, molho agridoce de manga.|camarão, coco ralado, ovos, amido de milho, manga|visita,festa,sg,sl,peixe|Tiras de peixe no lugar do camarão reduzem o custo.
petisco|Homus de beterraba com palitos de legumes|Cor forte na mesa e boa opção para restrições.|grão-de-bico, beterraba, tahine, limão, cenoura, pepino|leve,visita,vegano,sg|Homus tradicional com páprica defumada.
petisco|Espetinho caprese|Tomate-cereja, muçarela de búfala, manjericão e redução de balsâmico.|tomate-cereja, muçarela de búfala, manjericão, vinagre balsâmico|visita,festa,leve,veg,sg|Melão com presunto cru no mesmo formato.
petisco|Carpaccio com alcaparras e parmesão|Carne muito fresca em fatias finíssimas, rúcula e limão.|carne bovina, alcaparras, parmesão, rúcula, limão|visita,sg,carne|Carpaccio de beterraba ou de abobrinha.
petisco|Tartar de salmão com abacate|Cubos pequenos, montado em aro ou em colheres individuais.|salmão, abacate, limão, cebolinha, gergelim|visita,festa,leve,sg,sl,peixe|Atum com manga.
petisco|Caldinho de feijão com torresmo|Servido em copinho, cheiro-verde e pimenta à parte.|feijão, alho, bacon, torresmo de porco|visita,sg,sl,porco|Sem o porco, finalize com couve crisp.
petisco|Ceviche de manga e palmito em copinhos|Porção individual fria, fácil de circular em recepção.|manga, palmito, limão, cebola roxa, coentro|visita,leve,vegano,sg|Pimenta dedo-de-moça para dar vida.
petisco|Mini quibe com coalhada|Quibe frito pequeno e coalhada temperada com hortelã.|trigo para quibe, carne bovina, cebola, coalhada, hortelã|visita,festa,carne|Quibe assado em forminhas para menos fritura.
petisco|Pastel de forno de palmito|Massa que desmancha, recheio cremoso de palmito.|farinha de trigo, manteiga, ovos, palmito, leite|visita,dia,veg|Frango com requeijão é o mais pedido.
petisco,lanche|Empadinha de camarão|Massa podre fina e recheio úmido com camarão inteiro.|farinha de trigo, manteiga, ovos, camarão, leite, tomate|visita,festa,peixe|Palmito ou queijo para variar a bandeja.
petisco|Torradinhas com patê de berinjela|Berinjela queimada na chama, tahine e limão.|berinjela, tahine, limão, alho, pão|visita,dia,vegano|Romã por cima nas festas de fim de ano.
petisco|Queijo brie assado com mel e nozes|Quente e derretendo, com pão tostado ao lado.|queijo brie, mel, nozes, pão|visita,festa,veg|Geleia de damasco e alecrim.
lanche,cafe|Bolo de cenoura com cobertura de chocolate|Massa úmida e cobertura que craquela.|cenoura, ovos, farinha de trigo, óleo, chocolate, leite|dia,visita,veg|Em forminhas para lancheira ou evento.
lanche|Bolo de laranja com casca|A laranja inteira batida dá perfume; calda quente por cima.|laranja, ovos, farinha de trigo, óleo, açúcar|dia,visita,veg,sl|Papoula na massa.
lanche|Scones com geleia e creme|Mexa pouco na massa e sirva quente, para um chá da tarde.|farinha de trigo, manteiga, leite, geleia, creme de leite|visita,veg|Queijo e cebolinha na versão salgada.
lanche|Biscoito de polvilho caseiro|Leve e crocante, dura dias em pote fechado.|polvilho azedo, ovos, óleo, leite|dia,veg,sg|Erva-doce ou parmesão na massa.
lanche|Pão de batata recheado|Massa fofinha, recheio de requeijão com frango.|farinha de trigo, batata, leite, ovos, manteiga, frango, requeijão|dia,visita,ave|Mini pães para cesta de café.
lanche|Torta salgada de liquidificador com legumes|Prática, aproveita legumes que já estão na geladeira.|farinha de trigo, leite, ovos, óleo, tomate, milho, ervilha, queijo|dia,marmita,veg|Sardinha ou frango desfiado.
lanche|Cookies de aveia e chocolate|Borda crocante e centro macio, tirados do forno ainda moles.|aveia, farinha de trigo, manteiga, ovos, chocolate, açúcar mascavo|dia,visita,veg|Castanha-do-pará com chocolate branco.
lanche|Bolinho de chuva com banana|Pedaços de banana na massa, canela e açúcar.|farinha de trigo, leite, ovos, banana, canela, açúcar|dia,veg|Assado em forminhas para menos fritura.
lanche|Sanduíche natural de frango com cenoura|Pão macio, frango úmido e ervas frescas.|pão, frango, cenoura, maionese, ovos, salsinha|dia,leve,sl,ave|Atum com maçã e salsão.
lanche,cafe|Panqueca de aveia com pasta de amendoim|Lanche reforçado para antes ou depois do treino.|aveia, ovos, banana, pasta de amendoim|leve,dia,veg,sl,ovo|Geleia sem açúcar no lugar do amendoim.
lanche|Broa de milho com erva-doce|Casca rachada, miolo macio, ótima com manteiga.|fubá, farinha de trigo, leite, ovos, manteiga, erva-doce|dia,visita,veg|Goiabada no centro.
lanche|Bolo de mandioca com coco|Mandioca crua ralada, coco e fundo puxento.|mandioca, coco ralado, leite de coco, ovos, açúcar|dia,visita,veg,sg,sl|Queijo ralado na massa, para quem pode lactose.
sobremesa|Mousse de maracujá com calda da fruta|Leve e azedinha, em taças individuais.|maracujá, creme de leite, leite condensado|dia,visita,veg,sg|Suspiro quebrado por cima.
sobremesa|Pudim de leite sem furinhos|Mistura sem espuma, coada, em banho-maria baixo.|leite, leite condensado, ovos, açúcar|dia,visita,festa,veg,sg|Doce de leite ou pistache na mistura.
sobremesa|Mousse de chocolate com azeite e flor de sal|Só chocolate amargo sem leite, ovos e azeite.|chocolate amargo sem leite, ovos, azeite, flor de sal|visita,veg,sg,sl|Raspas de laranja.
sobremesa|Romeu e Julieta de colher|Creme de queijo e goiabada derretida em camadas.|queijo cremoso, creme de leite, goiabada|dia,visita,veg,sg|Farofa de castanha entre as camadas.
sobremesa|Torta de limão com merengue maçaricado|Base crocante, creme bem azedo e merengue dourado.|biscoito de trigo, manteiga, limão, leite condensado, ovos, açúcar|visita,festa,veg|Mini tortinhas para mesa de doces.
sobremesa|Cocada cremosa de forno|Servida quente com sorvete, em cumbuca.|coco, ovos, leite, açúcar, manteiga, sorvete|visita,veg,sg|Maracujá ou abacaxi para cortar o doce.
sobremesa|Abacaxi grelhado com especiarias|Canela, cravo e um toque de cachaça; sobremesa leve e barata.|abacaxi, canela, cravo, açúcar mascavo, cachaça|leve,dia,festa,vegano,sg|Sorvete de coco ao lado.
sobremesa|Panna cotta com frutas vermelhas|Pouca gelatina para tremer no prato, calda ácida.|creme de leite, leite, gelatina, frutas vermelhas, açúcar|visita,festa,sg|Calda de caju ou de jabuticaba.
sobremesa|Petit gâteau de doce de leite|Assado na hora, centro escorrendo, sorvete de creme.|doce de leite, ovos, farinha de trigo, manteiga, sorvete|visita,veg|Chocolate com pimenta.
sobremesa|Pavê de Natal com nozes e chocolate|Camadas de creme, biscoito no café e nozes, feito na véspera.|biscoito de trigo, leite, ovos, chocolate, nozes, creme de leite|festa,veg|Em taças, facilita servir muita gente.
sobremesa|Pavlova com frutas tropicais|Merengue crocante por fora e macio por dentro, manga, kiwi e maracujá.|ovos, açúcar, creme de leite, manga, maracujá|festa,visita,veg,sg|Creme de coco no lugar do chantilly tira a lactose.
sobremesa|Torta de maçã rústica|Massa dobrada à mão, maçã com canela e sorvete.|farinha de trigo, manteiga, maçã, canela, sorvete|visita,dia,veg|Pera com gengibre.
sobremesa|Creme de papaia com cassis|Clássico de restaurante, pronto em minutos.|mamão papaia, sorvete de creme, licor de cassis|dia,visita,veg,sg|Com iogurte congelado, fica mais leve.
sobremesa|Arroz-doce com raspas de limão|Cremoso, servido morno ou frio, canela na hora.|arroz, leite, leite condensado, canela, limão|dia,festa,veg,sg|Leite de coco e coco queimado.
sobremesa|Sorvete de banana com cacau|Banana congelada batida até virar creme, sem açúcar.|banana, cacau em pó|leve,dia,vegano,sg|Pasta de amendoim ou morango.
sobremesa|Brigadeirão|Pudim denso de chocolate, brilhante e fácil de cortar.|leite condensado, creme de leite, ovos, chocolate, manteiga|dia,festa,veg,sg|Granulado de chocolate de verdade por cima.
sobremesa|Peras ao vinho tinto|Cozidas inteiras com especiarias, calda reduzida.|pera, vinho tinto, canela, anis-estrelado, açúcar|visita,festa,vegano,sg|Mascarpone ao lado, para quem pode lactose.
`;

export const normaliza = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const codigoDe = (nome) => normaliza(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const lista = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

// Vegano é sempre também vegetariano e sem lactose.
export function completaMarcas(marcas) {
  const m = new Set(marcas);
  if (m.has('vegano')) { m.add('veg'); m.add('sl'); }
  return [...m];
}
export function leLinha(l) {
  const [refeicoes, nome, ideia, ingredientes, marcas, variacao] = l.split('|').map((x) => x.trim());
  return { codigo: codigoDe(nome), nome, ideia, ingredientes: lista(ingredientes), refeicoes: lista(refeicoes), marcas: completaMarcas(lista(marcas)), variacao };
}
export const PRATOS = LINHAS.trim().split('\n').map(leLinha);

// ---------- lógica do livro (sem tela, para poder testar) ----------
export function refeicaoDaHora(hhmm) {
  const h = Number(String(hhmm).slice(0, 2));
  if (h >= 4 && h < 10) return 'cafe';
  if (h >= 10 && h < 11) return 'brunch';
  if (h >= 11 && h < 15) return 'almoco';
  if (h >= 15 && h < 18) return 'lanche';
  return 'jantar';
}
// Junta o acervo com o que foi salvo: favoritos/anotações (com codigo) e pratos próprios (sem codigo).
export function montaLivro(salvos) {
  const porCodigo = new Map(salvos.filter((s) => s.codigo).map((s) => [s.codigo, s]));
  const proprios = salvos.filter((s) => !s.codigo).map((s) => {
    const d = s.dados || {};
    return { chave: s.id, id: s.id, proprio: true, nome: s.nome || '', ideia: d.ideia || '', ingredientes: d.ingredientes || [],
      refeicoes: d.refeicoes || [], marcas: completaMarcas(d.marcas || []), variacao: d.variacao || '', favorito: !!s.favorito, anotacao: s.anotacao || '' };
  });
  const acervo = PRATOS.map((p) => {
    const s = porCodigo.get(p.codigo);
    return { ...p, chave: p.codigo, id: s?.id, proprio: false, favorito: !!s?.favorito, anotacao: s?.anotacao || '' };
  });
  return [...proprios, ...acervo];
}
// filtro: { refeicao, ocasiao, restricoes: [], proteina, busca, favoritos, proprios }
export function filtraPratos(livro, f) {
  const termos = normaliza(f.busca).split(/\s+/).filter(Boolean);
  return livro.filter((p) => {
    if (f.refeicao && !p.refeicoes.includes(f.refeicao)) return false;
    if (f.ocasiao && !p.marcas.includes(f.ocasiao)) return false;
    if (f.proteina && !p.marcas.includes(f.proteina)) return false;
    if ((f.restricoes || []).some((r) => !p.marcas.includes(r))) return false;
    if (f.favoritos && !p.favorito) return false;
    if (f.proprios && !p.proprio) return false;
    if (!termos.length) return true;
    const texto = normaliza([p.nome, p.ideia, p.variacao, p.anotacao, ...p.ingredientes].join(' '));
    return termos.every((t) => texto.includes(t));
  });
}
export function sorteia(lista_, n, aleatorio = Math.random) {
  const a = [...lista_];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(aleatorio() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, n);
}
