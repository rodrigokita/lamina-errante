# Lâmina Errante: plano do jogo

Nome provisório. RPG de ação em pixel art para celular, em pé, em português do Brasil.
Dono do projeto: Rodrigo. Aparelho principal de teste: iPhone 17 Pro Max.

## 0. Como usar este plano (leia primeiro, Claude Code)

- Construa **uma fase por vez** (seção 12). No fim de cada fase, rode os testes, mostre o jogo funcionando e **pare para o Rodrigo testar no celular**.
- Explique tudo em português simples, sem termos técnicos quando der.
- Todos os números de balanceamento ficam em arquivos de dados (`src/dados/`), nunca espalhados no código.
- Marcas usadas aqui:
  - **[observado]**: medido no jogo de referência por prints e vídeo.
  - **[nosso]**: decisão nossa, pode ser mudada no balanceamento.
- Na dúvida entre deixar bonito e deixar gostoso de jogar, primeiro gostoso de jogar.

### Regra de originalidade (obrigatória)

A referência é o estilo de jogo de "Soul Stealer: Devouring Blade". Copiamos **mecânicas e organização de tela**, não o conteúdo.

- Não usar imagens, sons, textos, nomes, logotipo ou código do jogo de referência.
- Não extrair arquivos do aplicativo original.
- Não recriar o protagonista (velho de barba e cabelo branco), o panda de armadura nem as armas com o mesmo desenho.
- Prints do original servem só para entender a posição das coisas. Nunca recortar, redesenhar por cima ou usar como base de sprite.

## 1. Resumo em uma frase

Você anda por salas ligadas entre si, as armas atacam sozinhas, e **cada inimigo derrotado soma atributos em você para sempre**. O desafio é escolher onde ir e qual tipo de arma levar.

### Ciclo principal

1. Entrar numa sala e ler a fraqueza da região.
2. Matar inimigos e absorver atributos.
3. Matar elites para ganhar cópias de armas e peças.
4. Equipar o tipo certo.
5. Vencer o chefe, abrir região ou espaço novo.

### O que é diferente do original [nosso]

- Sem VIP, anúncio, compra, moeda paga ou espera de horas.
- Funciona sem internet.
- O quinto espaço de arma vem de missão, não de pagamento.

## 2. Tecnologia

- **TypeScript + Vite + Phaser 3** (versão estável).
- Jogo 100% no navegador, sem servidor.
- **PWA**: dá para "Adicionar à Tela de Início" no iPhone e abrir em tela cheia, inclusive sem internet.
- Testes das fórmulas com **Vitest**.
- Publicação em hospedagem estática com HTTPS (GitHub Pages ou similar).
- Só orientação em pé. Em tela larga, centralizar uma coluna com proporção de celular.

### Resolução

- Mundo com **220 pixels lógicos de largura**. No iPhone 17 Pro Max (1320 x 2868), isso dá escala inteira de 6x e altura de 478.
- Em outros aparelhos: escala inteira mais próxima, mostrando um pouco mais ou menos de cenário.
- Sprites sem suavização (`pixelArt: true`), câmera arredondada para pixel inteiro.
- Interface e textos em camada separada, em resolução nativa, para ficar legível.
- Respeitar área segura (câmera em cima, barra embaixo).
- Meta: 60 quadros por segundo com 20 inimigos na tela.

### Pastas

```
src/
  main.ts
  cenas/        Carregar, Jogo, Interface
  sistemas/     combate, absorcao, armas, respawn, mapa, missoes, salvar, audio
  entidades/    Heroi, Inimigo, Chefe, ArmaFlutuante, Npc
  dados/        balanceamento.ts, armas.ts, inimigos.ts, regioes.ts, missoes.ts, textos.ts
  ui/           painel, bolsa, minimapa, faixa, barras
arte/           fontes dos sprites e script que gera o atlas
ferramentas/    simulador de balanceamento
testes/
```

As regras em `sistemas/` devem ser funções puras, sem depender do Phaser, para dar para testar e simular.

## 3. Combate

### Controle

- Um dedo: o controle nasce onde o dedo encosta, em qualquer ponto da tela, e o centro acompanha o dedo que passa do círculo. Já foi testado fixo na tela e ficou ruim. Também aceitar WASD e setas.
- **Automático:** o botão "Auto" faz Ren caçar sozinho na sala em que está. Descansa quando a vida baixa, evita quem não consegue vencer, não enfrenta chefe, não muda de sala e não conversa (`src/sistemas/piloto.ts`). O dedo na tela manda sempre.
- Não existe botão de ataque. Cada arma ataca sozinha quando há inimigo no alcance.
- O herói pode atacar andando. Andar serve para escolher a luta e sair da área vermelha dos chefes.

### Fórmulas

```
ataqueDaArma   = copias * danoPorCopia                                  [observado]
golpe          = absorvido[tipo] + ataqueDaArma                         [observado]
danoCausado    = golpe * multTipo * (critico ? multCritico : 1)         [observado]
dps            = soma( golpe_i / recarga_i )   // sem fraqueza nem crítico [observado]
danoRecebido   = max(0, ataqueInimigo - defesa[tipoDoInimigo])          [observado]
defesa[tipo]   = absorvida[tipo] + soma(defesa das peças desse tipo)    [observado]
```

Cada arma soma só o **próprio** ataque ao atributo absorvido. Duas armas do mesmo tipo não somam o ataque uma da outra.

| Constante | Valor | Origem |
|---|---|---|
| Fraco ao tipo | x1,9 | [observado] |
| Normal | x1 | [observado] |
| Resiste ao tipo | x0,1 | [observado] |
| Crítico | x1,88 | [observado], pode ter bônus de item |
| Chance de crítico inicial | 10% | [nosso] |
| Regeneração | valor inteiro a cada 0,5 s | [observado], aproximado |
| Atributos iniciais | 100 de vida, 0,5 de regeneração | [observado], regeneração aproximada |

### Casos de teste (Vitest)

Personagem real medido: corte absorvido 1900, impacto absorvido 2010.

| Caso | Conta | Esperado |
|---|---|---|
| Ataque da espada de impacto rara | 7 cópias x 210 | 1470 |
| Ataque da lâmina de corte épica | 3 x 520 | 1560 |
| Golpe de corte | 1900 + 1560 | 3460 |
| Golpe de corte em inimigo fraco | 3460 x 1,9 | 6574 (tela: 6,58K) |
| Mesmo golpe com crítico | 6574 x 1,88 | 12359 (tela: 12,4K) |
| Impacto em inimigo resistente | (2010 + 1470) x 0,1 | 348 |
| Impacto normal com crítico | 3480 x 1,88 | 6542 (tela: 6,54K) |
| DPS com 3 armas | 3480/1,8 + 2945/1,9 + 3460/1,0 | cerca de 6943 (tela: 6,94K) |
| Defesa maior que o ataque | max(0, 7 - 2037) | 0 |

A arma verde do caso de DPS (85 por cópia, recarga 1,9 s) foi estimada.

### Tipos de dano

| Tipo | Ícone | Arma | Recarga base | Jeito de atacar [nosso] |
|---|---|---|---|---|
| Corte | lua | lâmina curva | 1,0 s | arco largo, pega vários |
| Perfuração | seta | espada reta | 1,3 s | avança em linha e atravessa |
| Impacto | três pontas | espada larga | 1,8 s | cai de cima, dano em área |

### Armas flutuantes

- A arma do espaço 1 aparece na mão do herói. As outras flutuam: fora da luta, nas costas, lado a lado, de cabo para cima e ponta para baixo, subindo e descendo juntas; na luta, deitam inclinadas logo acima da barra de vida e esperam paradas. A troca é um giro.
- Na vez dela, a arma sobe acima da cabeça e faz o golpe do tipo dela: a curva joga a ponta para trás e desce em meia-lua, a reta mira e estoca, a larga dá uma volta inteira, para no ar e cai de ponta. Depois gira no inimigo, some e reaparece girando na fileira, sem passar pelo rosto de Ren. O dano sai quando a lâmina encosta. Os ventos são transparentes e duram menos de 0,1 s.
- Os números de um mesmo inimigo formam uma coluna: o novo entra embaixo e empurra os outros.
- Cada espada tem a própria recarga, perto da do formato dela. Mais armas = mais golpes. As recargas do jogo são menores que as da tabela acima, e cada golpe vale 70% (`PESO_DO_GOLPE`): bate mais vezes, com o mesmo dano por segundo.
- A espada da mão sempre dá o primeiro golpe da luta, se alcançar o inimigo em meio segundo. Daí cada uma segue o próprio ritmo e várias podem voar juntas, mas as lâminas chegam separadas por até 0,1 s.

### Sensação de impacto

- Parada de 40 a 60 ms no golpe crítico e na morte do chefe.
- Inimigo pisca branco, recua um pouco e solta partículas.
- Número de dano sobe com o ícone do tipo. Verde = fraco, branco = normal, vermelho = resiste. Estrela = crítico.
- "Desvio" em azul quando o inimigo esquiva.
- Tremor leve de tela, com opção de desligar.
- Bordas da tela avermelhadas ao levar dano.

## 4. Absorção (coração do jogo)

- Todo inimigo mostra **em cima da barra de vida** o ícone e o valor do que ele dá.
- Ao morrer, vira rastros de luz que voam até o herói. O atributo sobe na hora e fica para sempre.
- Aparece "+4" com o ícone perto do herói.
- Plantas e objetos cortáveis também dão atributo. São seguros e ensinam a mecânica.
- Atributos absorvíveis: vida, regeneração, dano dos três tipos, defesa dos três tipos.
- Elite mostra o ícone de uma arma ou peça no lugar do número: dá **uma cópia** dela. Só elites e chefes deixam itens.

Ao lado da barra do inimigo ficam os ícones de tipo: verde se é fraco, vermelho se resiste. Tipo normal não aparece.

## 5. Itens

### Raridades [nosso a ordem completa; observadas: cinza, verde, azul (Raro), roxo (Épico)]

| Raridade | Cor | Cópias para evoluir |
|---|---|---|
| Comum | cinza | 30 |
| Incomum | verde | 35 |
| Raro | azul | 40 |
| Épico | roxo | 40 |
| Lendário | dourado | 20 |
| Mítico | vermelho | 5 |

No original são 110 a 130 cópias. Reduzimos porque não vendemos nada.

### Dano por cópia [nosso, inspirado nos valores medidos]

| Raridade | Corte (1,0 s) | Perfuração (1,3 s) | Impacto (1,8 s) |
|---|---|---|---|
| Comum | 10 | 13 | 18 |
| Incomum | 40 | 52 | 72 |
| Raro | 130 | 170 | 235 |
| Épico | 380 | 420 | 600 |
| Lendário | 1.100 | 1.400 | 2.000 |
| Mítico | 4.500 | 4.000 a 4.500 | 4.200 a 6.500 |

No jogo as armas batem 4/3 mais rápido (0,75 s, 1,0 s e 1,35 s). Chefes e elites têm 4/3 da vida, para a luta durar o mesmo, e os comuns, 2,2 vezes: na região atual levam alguns golpes, e nas antigas caem com um.

O dano por segundo fica igual entre os tipos. O que muda é o jeito de bater e a fraqueza.

### Evolução

- Juntou as cópias, aparece o botão "Evoluir": ganha 1 estrela (até 5), consome as cópias menos 1 e multiplica o dano por cópia por 2,2 [nosso].
- Se isso deixar a arma mais fraca naquele momento, avisar antes e mostrar o antes e depois.
- A primeira evolução libera a segunda habilidade.

### Habilidades (da raridade Épico para cima já vêm com uma)

| Habilidade [nome nosso] | Efeito |
|---|---|
| Sede | Ao causar crítico, 10% de chance de curar 9% da vida máxima |
| Ritmo | Cada ataque dá 5% de velocidade a esta arma, até 10 vezes, por 30 s |
| Tremor | Impacto deixa o inimigo tonto por 0,5 s (chefe: só lento) |
| Olho Clínico | +25% de dano no tipo fraco |
| Eco | 15% de chance de repetir o golpe com metade do dano |

Os dois primeiros efeitos foram observados; os demais são nossos.

### Espaços

| Espaço | Como abre |
|---|---|
| Arma 1 | começo |
| Arma 2 | chefe da Região 1 |
| Arma 3 | missão da Região 3 |
| Cabeça | chefe da Região 4 |
| Corpo | chefe da Região 5 |
| Arma 4 | missão da Região 6 |
| Arma 5 | topo da Torre |

Peças de defesa também têm tipo e sobem por cópia. Elas aparecem aos poucos, como no original [observado: a primeira só na Região 5 de lá]:

| Peça | Lugar | Raridade | Defende de | Por cópia | Onde |
|---|---|---|---|---|---|
| Chapéu de Palha | cabeça | Comum | Corte | 50 | 4-4 e 5-2 |
| Elmo de Seda | cabeça | Incomum | Corte | 90 | 5-3 |
| Colete de Couro | corpo | Comum | Perfuração | 60 | 5-4 e 6-2 |
| Elmo da Maré | cabeça | Raro | Perfuração | 120 | 6-3 |
| Couraça de Brasa | corpo | Raro | Perfuração | 120 | 6-3 |
| Couraça de Casco | corpo | Épico | Corte | 350 | 6-4 |
| Elmo da Lua | cabeça | Épico | Impacto | 350 | Torre |

A bolsa mostra as que faltam como sombra, com o lugar onde cada uma cai.

A peça vestida aparece no Ren em todos os movimentos, no retrato e na bolsa, e **substitui** o visual de origem, nunca vai por cima dele. O elmo toma o lugar da cabeça inteira (cabelo, rosto e máscara de raposa somem). A couraça troca o corpo do pescoço aos pés (somem casaco, cinto, calça e cachecol). Cada peça tem silhueta própria. O halo em volta cresce com a raridade, e do épico em diante ele pulsa. Peça nova precisa de desenho próprio em `src/arte/armaduras.ts`.

## 6. Mundo

### Estrutura

- Cada região tem seis **salas retangulares** ligadas por passagens. As de 1 a 4 formam o caminho principal; as 5 e 6 são ramais (`src/dados/ramais.ts`): atalhos que contornam uma sala e desvios com um **baú** que abre uma vez só, depois que o guarda cai. A sala do chefe só se alcança pela sala 3.
- Aos ramais se chega por escadas no fundo ou na frente da sala. A escada só vale para quem anda na direção dela.
- A sala é mais larga que a tela; a câmera segue o herói e para nas bordas.
- Passagem = dois lampiões com luz no meio. Trancada = escura, com cadeado e o motivo escrito ("Vença o chefe da Região 1").
- Sala 1-1 tem o santuário onde o herói renasce.

### Cenário em camadas (de trás para frente)

1. Céu e montanhas, quase parados
2. Árvores distantes, movimento lento
3. Arbustos no limite do chão
4. Chão andável, cerca de metade da altura da tela
5. Beira com grama escura
6. Água com reflexo ondulando, atrás dos espaços de arma

### Regiões [nomes e temas nossos]

| Nº | Região | Cores | Inimigos usam | Fraqueza | Chefe |
|---|---|---|---|---|---|
| 1 | Vale das Glicínias | lilás, verde claro | Corte | nenhuma | Capitão Renegado |
| 2 | Campos de Junco | dourado, azul | Corte | Perfuração | Lanceiro do Brejo |
| 3 | Passo do Trovão | cinza azulado, amarelo | Perfuração | Impacto | Guardião de Bronze |
| 4 | Bambuzal da Lua | azul profundo, verde | Impacto | Corte | Tecelã Noturna |
| 5 | Termas de Brasa | vinho, laranja | Corte | Perfuração | Ogro das Caldeiras |
| 6 | Mangue dos Lampiões | verde água, preto | Perfuração | Corte | Barqueiro sem Rosto |

- O chefe da Região 1 resiste a Corte de leve (x0,5). O herói vence absorvendo e subindo a arma.
- Cada chefe entrega a primeira arma do tipo que é fraqueza da região seguinte.
- Chefes e inimigos de missão podem ter fraqueza diferente da região. Os ícones ao lado da barra sempre dizem a verdade.

### Marcadores e retorno dos inimigos [nosso o tempo]

Onde morreu um grupo fica uma bandeira com contador.

| O quê | Volta em |
|---|---|
| Plantas e inimigos comuns | 45 s |
| Elite | 8 min |
| Chefe já vencido | 10 min |

O tempo conta com o jogo fechado. No original chega a horas; aqui nunca passa de 10 minutos.

### Números iniciais por região [nosso, ajustar com o simulador]

Números pequenos, como no original: +1 por comum no começo e 100 a 200 num chefe das últimas regiões.

| Região | Vida do comum | Ataque | Dano absorvido | Vida absorvida |
|---|---|---|---|---|
| 1 | 50 | 12 | 1 | 10 |
| 2 | 350 | 60 | 1 | 20 |
| 3 | 1.500 | 260 | 2 | 45 |
| 4 | 4.500 | 1.000 | 3 | 90 |
| 5 | 10.000 | 3.200 | 5 | 180 |
| 6 | 22.000 | 8.500 | 8 | 350 |

- Raro: 1,8x a vida, 1,25x o ataque, 5x a absorção. Um em cada oito inimigos normais nasce raro.
- Elite: 4x a vida, 1,3x o ataque, uma cópia de arma ou peça e nenhum atributo.
- Chefe: 50x a 160x a vida, 9x a 12x o ataque (vitória em 18 a 30 s), 25x a absorção, uma arma garantida.
- Regeneração absorvida: 2% da vida absorvida. Defesa absorvida: 5% da vida absorvida. Dano é sempre inteiro: a planta às vezes dá +1 e no resto das vezes dá vida.
- Metade dos inimigos dá dano, um terço dá vida, o resto divide regeneração e defesa.

## 7. Inimigos e chefes

Tamanho do herói e dos comuns: cerca de 40 pixels de altura. Elite: 50. Chefe: 70 a 90.

### Troca direta de golpes [pedido do dono do jogo]

Vence quem tem mais dano, vida e defesa. Inimigo chega perto e bate no próprio ritmo, sem aviso no chão, e o golpe começado sempre pega. Quem foge atirando é perseguido cada vez mais depressa. `testes/ritmo.test.ts` garante que ninguém vence um chefe só na paciência. Quando ninguém está lutando com Ren, a vida dele volta depressa (6% por segundo).

### As quatro classes

| Classe | Como se reconhece | O que dá |
|---|---|---|
| Normal | tamanho do Ren | atributo |
| Raro | roupa azul, um pouco maior, luz azul no chão | cinco vezes mais atributo |
| Elite | maior, luz roxa no chão, barra larga | uma cópia de arma ou peça |
| Chefe | enorme, barra no topo | muita força e os melhores itens |

A cor também aparece na moldura da barra e no mapa.

### Comportamentos

| Tipo | Como age |
|---|---|
| Planta | parada, não ataca |
| Espadachim | persegue e bate |
| Lanceiro | bate de um pouco mais longe |
| Bruto | lento, golpe mais forte |
| Arqueiro | atira de longe, aguenta pouco |
| Veloz | rápido, 40% de chance de desvio |

### Chefes

- Barra de vida grande no topo com nome e ícones de tipo.
- Troca golpes como os outros e, a cada 5 s, solta um **especial** avisado com uma área vermelha, 2,5x mais forte. Sair dela ajuda em luta parelha, mas não substitui força. Abaixo de 50% da vida tudo fica mais rápido.
- Capitão: giro. Lanceiro do Brejo: salto. Guardião, Tecelã, Ogro e Barqueiro: raio, teia, fogo e água em cima do herói (três na fúria). Rubro: investida.
- Ao perder, a tela diz quanto faltou da vida dele.
- Se o herói sair da sala ou morrer, o chefe recupera a vida.
- Ao vencer: câmera lenta, cena em silhueta preta sobre papel claro por 1,5 s, faixa com o prêmio.

### Morte do herói

- Tela fica cinza, aparece "Caiu" em pincelada vermelha, 2 s depois renasce na 1-1.
- Não perde nada.
- Mostrar uma dica útil baseada na luta: "Suas armas causaram só 10%: troque o tipo" ou "Faltou defesa de corte".

## 8. Personagens e missões [nossos]

**Herói:** Ren, ronin jovem, cabelo preto curto, cachecol azul comprido que balança ao andar, máscara de raposa presa do lado da cabeça.

| Personagem | Onde | Função |
|---|---|---|
| Dona Tomo, ferreira | 1-2 | conduz a história, ensina armas e evolução, forja a Alvorada |
| Kiba, caçadora | Região 3 | missão "Rastro dos Lobos": 4 lobos, um por vez, em salas sorteadas. Abre a Arma 3 |
| Kiba, de novo | Região 4 | "Rastro da Sombra": três sombras e um alfa. Cada etapa dá força para sempre |
| Corujão, bibliotecário | 1-3 | guarda o Livro das Técnicas e a entrada da Torre |
| Barqueira Umi | Região 6 | missão que abre a Arma 4 |

- História curta: Ren perde um duelo contra um guerreiro de lâmina vermelha, acorda no vale e descobre que sua espada bebe a força dos inimigos.
- A derrota do começo é roteirizada.
- Falas de no máximo duas linhas, com retrato e opção de pular.
- Missão ativa aparece embaixo do minimapa e marca "!" na sala certa.

### Forja

- Cinco materiais, um por região: Casca de Rio (Lanceiro, R2), Dente de Trovão (Kiba, R3), Presa da Sombra (Kiba, R4), Carvão Sem Fim (Ogro, R5) e Óleo de Vagalume (Umi, R6).
- Com os cinco, a lâmina Alvorada sai na hora, sem espera. Sem ela, a Torre para no andar 29.
- Quem já tinha feito as missões antes da forja existir só precisa falar com Dona Tomo.
- A arma de cada chefe vencido fica fincada ao lado do Corujão, com a conta em cima.

### Livro das Técnicas

- Encontrado apagado; restaura com Tinta Rara, que cai do Guarda-Lua, elite da Região 4.
- Tinta comum cai de qualquer inimigo e compra técnicas permanentes.
- Três caminhos com 6 técnicas cada: Lâmina (crítico, velocidade), Sangue (vida, cura), Vento (desvio, andar mais rápido).
- Custo da técnica: 30 x 1,8 ^ nível.

### Conteúdo posterior

- **Torre:** abre após 6 chefes. 30 andares, uma luta por andar, sem espera.
- **Caçada Sombria:** 3 minutos, quantas vezes quiser, aberta depois do Capitão, com Dona Tomo.
  - Cada etapa é um bando de cinco demônios e depois o chefe da noite. A seguinte é mais forte (vida x1,35, ataque x1,18), e vencer uma devolve 25% da vida.
  - Um chefe por dia da semana, cada um com seu poder: Casco Velho (casca que segura golpes), Mãe das Raízes (se cura), Três Brasas (fogo em três lugares), Dama Sanguessuga (rouba vida), Mil Caras (troca de fraqueza), Rainha Lacraia (veneno) e Tambor da Noite (chama demônios). Quem já caiu uma vez pode ser caçado em qualquer dia.
  - Recorde pessoal por chefe, em etapas. Metas pagas uma vez só, nas etapas 3, 5, 7 e 10. A da etapa 10 é uma mítica e pede os seis chefes do mapa: Meia-Noite (corte), Espinho Lunar (perfuração) ou Lua Cheia (impacto).
  - Prêmio de toda caçada: 1 cópia a cada 3 etapas, até 2. Depois da Torre, as cópias são de míticas. Cair não perde nada.
  - Sem ranking, obrigação diária ou espera.

## 9. Telas

### Durante o jogo

- **Canto superior esquerdo:** retrato e nome; embaixo, configurações.
- **Canto superior direito:** minimapa com a sala atual contornada, pontos vermelhos para inimigos, ícones de chefe, arma e missão. Toque para ampliar.
- **Direita, no meio:** botão Bolsa com aviso de novidade.
- **Onde o dedo tocar:** controle virtual, semitransparente. Embaixo da Bolsa, o botão "Auto".
- **Embaixo:** 5 espaços de arma + cabeça + corpo, com cadeado nos fechados. Tocar no fechado explica como abrir.
- Barras de vida com número em cima do herói e dos inimigos.

### Entrada de região

Faixa em pincelada preta por 3 s: nome da região, "Inimigos usam [ícone]" e "Fraqueza [ícone]".

### Bolsa

- Em cima, painel de madeira escura: DPS, vida, regeneração; depois três danos e três defesas. O que vem das peças aparece em verde ao lado.
- No meio, abas Arma e Armadura. Grade de 5 colunas sobre papel claro, fundo da cor da raridade, ícone do tipo no canto, número de cópias embaixo.
- Embaixo, espaços equipados, filtros por tipo e botão "Melhor combinação".
- Segurar um espaço fixa a peça.
- **Melhoria nossa:** "Melhor combinação" usa a fraqueza da região atual. No original isso não acontece e atrapalha o jogador.

### Detalhe da arma

Raridade, tipo, nome, ataque atual e próximo, dano por cópia, recarga, habilidades (com a trancada visível), botões Evoluir e Equipar.

### Mapa ampliado

Salas coloridas por região, ligações, cadeados, contadores de retorno em anel. Arrastar para mover. Depois da Região 2, tocar num santuário descoberto viaja até ele.

### Configurações

Música, efeitos, tremor de tela, "Destravar personagem", exportar e importar progresso.

### Números

1.234 vira "1,23K"; depois M, B, T. Sempre vírgula decimal.

## 10. Arte e som

### Estilo

- Pixel art detalhada, contorno escuro (não preto puro), luz vindo de cima à esquerda.
- Paleta de até 32 cores por região, com uma cor dominante forte.
- Efeitos de golpe em branco com uma cor de destaque.
- Interface: madeira escura, papel claro, pincelada preta e carimbo.

### Animações mínimas

| Quem | Quadros |
|---|---|
| Herói | parado 6, correr 8, atacar 5, dano 2, cair 6 |
| Inimigo comum | parado 4, andar 6, atacar 5, morrer 4 |
| Chefe | parado 6, andar 6, cada ataque 7, morrer 8 |

### De onde vêm os sprites

1. Fases 1 e 2: formas simples provisórias, com os tamanhos corretos.
2. Fase 3, escolher com o Rodrigo entre:
   - pacotes prontos com licença que permita uso (guardar nome, link e licença em `arte/LICENCAS.md`);
   - sprites próprios feitos em editor de pixel art;
   - sprites desenhados por código. É o caminho mais barato, mas com resultado mais simples.
3. Trocar a arte não pode exigir mudança no código: tudo por nome no atlas.

Este é o maior risco do projeto. Código fica pronto rápido; arte boa é o que dá trabalho.

### Som

Efeitos curtos para golpe por tipo, crítico, absorção, subida de cópia, evolução, chefe e morte. Música por região com licença livre. Áudio só começa após o primeiro toque, regra do iPhone.

## 11. Progresso salvo

- Salvar em IndexedDB a cada 10 s, ao trocar de sala, ao ganhar item e quando o app vai para segundo plano.
- Guardar versão do arquivo e converter progresso antigo quando o formato mudar.
- Manter o salvamento anterior como reserva.
- Versão 8: os números do jogo encolheram. Quem vinha de antes tem a força passada para o mesmo ponto do caminho novo (`src/sistemas/escala.ts`), e o progresso antigo fica guardado inteiro no aparelho.
- Exportar e importar por código de texto. Avisar que limpar os dados do navegador apaga o progresso.

## 12. Fases de construção

### Fase 1: base jogável com formas simples
Projeto criado, controle, uma sala, câmera, uma arma, espadachim, planta, absorção, barras, números de dano, morte e renascimento.
**Pronto quando:** todos os testes da seção 3 passam e dá para jogar no iPhone por 5 minutos sem travar.

### Fase 2: Região 1 completa
Salas 1-1 a 1-4, minimapa, inimigo armado, cópias, bolsa, equipar, chefe com dois ataques, retorno dos inimigos, salvar, introdução.
**Pronto quando:** dá para começar do zero, vencer o chefe e ganhar a Arma 2 em 10 a 20 minutos, e fechar e abrir sem perder nada.

### Fase 3: arte e sensação
Arte da Região 1, herói animado, efeitos, faixa de região, tela de vitória, sons.
**Pronto quando:** o Rodrigo aprovar o visual no celular.

### Fase 4: tipos e Região 2
Três tipos, fraqueza e resistência, armas flutuantes, "Melhor combinação", evolução, habilidades.
**Pronto quando:** trocar para o tipo certo muda claramente a luta.

### Fase 5: Regiões 3 e 4
Missão dos lobos, desvio, espaço de cabeça, defesa por tipo, Livro das Técnicas, viagem rápida.

### Fase 6: Regiões 5 e 6, Torre e Caçada
Espaços restantes, conteúdo final, ajuste geral.

### Antes da Fase 7: espadas com vida
Cada formato tem postura, corrida e golpe próprios (`src/arte/pegadas.ts`): curva na cintura, sem bainha, com a mão no cabo (o golpe é um saque: sai com a lâmina para baixo, corta na horizontal e volta), e a corrida é de passada longa, com o tronco à frente, reta em guarda de esgrima, larga no ombro com duas mãos. Ren respira parado, A silhueta diz o tipo de dano em qualquer raridade: corte é katana comprida e estreita (proporções reais: um arco só e bem suave, cabo longo, guarda pequena, bico curto), perfuração é espada reta de dois fios, esmagamento é lâmina larguíssima e pesada. Nenhuma katana passa muito da altura do Ren. Quanto mais rara, mais trabalhada (`src/arte/espadas.ts`): reflexo na rara, halo e runas na épica e na lendária, cabo de cabeça de dragão e raios na mítica. Cada espada deixa a própria marca no inimigo, pequena e rápida: o golpe não pode esconder a luta.

### Antes da Fase 7: movimento contínuo e caminhos
Ren é desenhado de novo a cada quadro da tela, misturando as poses (`src/arte/ren.ts`), e as armas nunca pulam de um lugar para outro: a fluidez é a que o aparelho permitir, 60 ou 120 quadros por segundo. As regiões ganharam doze salas, com bifurcações, atalhos e baús, e o mapa mostra as fileiras.

### Fase 7: acabamento
PWA sem internet, desempenho, tutorial revisado, créditos e licenças.

Não começar as Regiões 3 em diante antes de a Região 1 estar divertida.

## 13. Simulador de balanceamento

Criar em `ferramentas/` um robô que joga usando as mesmas funções puras, sem gráfico, e informa por região: tempo até vencer o chefe, mortes, cópias por arma e atributos.

O robô não se perde, não conversa e não erra o caminho: uma pessoa leva bem mais.

| Região | Tempo do robô até vencer o chefe |
|---|---|
| 1 | 16 a 18 min |
| 2 | cerca de 30 min |
| 3 | cerca de 1 h |
| 4 | cerca de 1h10 |
| 5 | cerca de 1h20 |
| 6 | cerca de 1h45 |
| Torre | cerca de 2h30 |

Regras de saúde do balanceamento:

- Com o tipo certo, inimigo comum da região atual morre em 2 a 4 golpes.
- Com o tipo resistido, a luta fica claramente inviável, e a tela explica o motivo.
- Um chefe derrota quem chega cedo demais, mas perde para quem deu 2 ou 3 voltas na região.
- O jogador nunca fica sem nada útil para fazer.

Os valores da seção 6 foram ajustados com o robô, e `testes/ritmo.test.ts` segura o ritmo.

## 14. O que não sabemos do original

- Fórmula de crítico, de desvio e chances exatas de queda.
- Técnicas do livro e conteúdo depois da Região 5.
- Regras detalhadas da caçada.

Nesses pontos vale o que está escrito aqui como [nosso].

## 15. Primeira mensagem para colar no Claude Code

> Leia o PLANO.md inteiro. Vamos construir só a Fase 1. Antes de programar, me diga em português simples o que você vai fazer e se achou algo contraditório no plano. Depois crie o projeto, faça os testes da seção 3 passarem e me explique como abrir o jogo no meu iPhone. Pare no fim da Fase 1 para eu testar.
