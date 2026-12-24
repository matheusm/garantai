# Especificação de layout

Fonte: arquivo do Paper, quadros listados abaixo, exportados em 24/12/2026. O JSX em `screens/` é a cópia literal do export e serve de referência, não de código do app. Os valores com nome semântico estão em `tokens.json`.

Convenções deste documento:

- **Desenhado**: medida que existe no export ou na árvore do Paper.
- **Proposto**: não existe no Paper. É a solução sugerida para um estado que falta.
- Medidas em px do quadro: pt no iOS, dp no Android, px no site.
- Nome, domínio e identificador vêm da configuração única; nunca escreva o nome direto na tela.

| Quadro | Arquivo | Tamanho |
|---|---|---|
| 1 Minhas compras | `screens/01-minhas-compras.jsx` | 390 × 844 |
| 2 Mostrar a nota | `screens/02-mostrar-a-nota.jsx` | 390 × 844 |
| 3 Conferir compra | `screens/03-conferir-compra.jsx` | 390 × 844 |
| 4 Prazo da garantia | `screens/04-prazo-da-garantia.jsx` | 390 × 844 |
| 5 Lembrete | `screens/05-lembrete.jsx` | 390 × 844 |
| 6 Produto com a nota | `screens/06-produto-com-a-nota.jsx` | 390 × 844 |
| 7 Deu defeito | `screens/07-deu-defeito.jsx` | 390 × 844 |
| Landing B (base do site) | `screens/landing-b-nota-na-mao.jsx` | 1440 × 1584 |
| Landing A (só referência) | `screens/landing-a-aviso-antes.jsx` | 1440 × 1584 |

## 1. Linguagem visual

**Símbolo:** a etiqueta de preço que é também o sinal de conferido, escolhida em 24/12/2026. É uma forma só, com um furo, em uma cor.

- Tinta sobre amarelo é a versão principal, inclusive no ícone do app. Sobre tinta, o símbolo fica amarelo e o nome, branco.
- O nome vem em Archivo 800, com espaço entre letras de -0,02 em, à direita do símbolo.
- Não gire, não contorne e não ponha dentro de outra forma, fora o quadrado do ícone.
- O desenho mora em `apps/site/src/componentes/inicio/imagens/simbolo.ts`. Depois de mudar, rode `pnpm --filter @app/site imagens`: ele regrava ícones, favicon, imagem social e a faixa do README.

- Três superfícies chapadas: branco, amarelo `#FFD400` e tinta `#141414`. Sem sombra, degradê ou cartão flutuante.
- O amarelo marca o que importa agora: a próxima a vencer, o item escolhido, a data final, a nota. Uma faixa por tela, de borda a borda. O lembrete é a exceção: a tela inteira é amarela.
- Divisória tracejada de 1 px `#BDBDBD`, como picote de cupom.
- Raio 6 em botões e opções. Faixas e cupom têm canto reto.
- Fonte Archivo, pesos 400, 500, 600, 700 e 800. Embuta a fonte no app e hospede no próprio site, sem chamada a terceiros.
- Vermelho `#C8102E` só para vencida e erro, sempre com texto e só sobre branco.

## 2. Regras para implementar

- **Barra de status**: os 62 px do topo são desenho do iPhone. Não a reproduza; use a área segura do sistema. O conteúdo começa 8 abaixo dela.
- **Base**: os 40 px inferiores (32 com duas ações) já incluem o indicador do iPhone. Use `max(valor desenhado, área segura inferior + 8)` (proposto).
- **Altura**: 844 é o quadro, não uma altura fixa. O conteúdo rola e a ação principal fica presa embaixo.
- **Espaço entre letras**: o export usa `em`. React Native usa número absoluto: aplique `letterSpacingPx` de `tokens.json`.
- **Quebra de título**: natural. A quebra manual existe só em "dias para / acabar" e no título da landing.
- **Tracejado**: teste a borda tracejada de um só lado em iOS e Android. Se falhar, desenhe uma linha SVG de 1 px. O padrão exato do traço não consta do export.
- **Fonte por peso**: carregue cada peso usado e associe-o ao estilo; não dependa de negrito sintético.
- **Tema**: só há tema claro. Fixe o claro na primeira versão, inclusive na barra de status: texto escuro nas telas brancas e amarelas, claro na câmera.
- **Resíduo do export**: em `landing-*`, `left` e `top` negativos ou em milhares na tela dentro do telefone são posição do canvas. Ignore.

## 3. Componentes que se repetem

| Componente | Medidas desenhadas | Onde |
|---|---|---|
| `ScreenTitle` | margem lateral 24, topo 8; título 34/38 peso 700; apoio 16/24 `#595959`; distância 8 (6 na tela 6) | 1, 3, 4, 6, 7 |
| `PrimaryButton` | altura 56, raio 6, fundo tinta, texto 17/22 peso 600 branco | 1, 3 a 7 |
| `PrimaryButton` sobre tinta | mesmo tamanho, fundo amarelo, texto tinta | 2 |
| `OutlineButton` | borda 1,5; raio 6; texto 17/22 peso 600; altura 52 com borda `#767676` na tela 6; altura 56 com borda branca na tela 2 | 2, 6 |
| `TextButton` | sem fundo, centralizado; altura 44 (tela 2), 48 (3, 7), 52 (5); texto 16/22 peso 600, ou 17/22 na tela 5 | 2, 3, 5, 7 |
| `HighlightBand` | amarelo de borda a borda, margem lateral 24 | 1, 3, 4, 6, 7 |
| `PurchaseRow` | respiro vertical 16, espaço 16; nome 17/22 peso 600; data 15/20; dias 17/22 peso 700; divisória embaixo, menos na última | 1 |
| `DataRow` | rótulo 16/22 `#595959`, valor 16/22 peso 600; respiro 14 na tela 6; pilha com espaço 10 na tela 3 | 3, 6 |
| `SelectableItem` | respiro 18 × 24, espaço 14, ícone 24, altura 60 | 3 |
| `OptionButton` | altura 52, raio 6, espaço 8; escolhido em tinta sem borda; os outros com borda 1,5 `#767676` | 4 |
| `ReceiptPreview` | faixa de 262 com topo 24; papel 270 × 300 cortado pela faixa; respiro 20; espaço 10 | 6, landing |
| `StepRow` | respiro 16, espaço 4; nome 17/22 peso 700; texto 16/24 `#595959` | 7 |
| `ScannerFrame` | 270 × 270, cantos de 52 com traço 4 amarelo | 2 |
| `PhoneFrame` | 410 × 864, respiro 10, raio 52; tela 390 × 844, raio 42 | landing |

Unifique `TextButton` em 48 de altura mínima (proposto). A diferença visual é pequena e atende às duas plataformas.

## 4. Telas do app

Altura dos blocos na ordem em que aparecem. O bloco marcado "flex" ocupa a sobra.

### 1. Minhas compras

| Bloco | Altura | Detalhe |
|---|---|---|
| Status | 62 | sistema |
| Título | 66 | respiro 8 / 20 |
| Próxima a vencer | 198 | amarelo; respiro 20 / 22; nome 16/22 peso 600; número 120/112 peso 800, espaço 12, unidade 18/22 peso 600 com 14 embaixo; data 16/22 |
| Lista | 406 flex | topo 8; linhas de 77, 77 e 76 |
| Ação | 112 | respiro 16 / 40; "Guardar uma nota" |

- Destaque: a garantia ativa que termina primeiro. Lista: ativas por data crescente e, depois, vencidas da mais recente para a mais antiga (proposto).
- A faixa e cada linha abrem a tela 6. A linha inteira é tocável.
- Vencida: nome em `#595959` e "Vencida" em vermelho.
- Flexão: "1 dia"; no último dia, "Último dia" (proposto).

### 2. Mostrar a nota

Fundo tinta. Topo 134 (respiro 64 da borda, espaço 10), visor 474 flex, outras formas 236 (espaço 16, base 32).

- "Cancelar" 16/24 peso 500, texto branco. Título 32/36 peso 700.
- Botões lado a lado, altura 56, espaço 10: "Fotografar" amarelo e "Foto ou PDF" com borda branca, que pergunta "Fotos" ou "Arquivos".
- "Preencher à mão" fica sempre visível, inclusive sem câmera e sem internet.
- O QR desenhado é ilustração. Na tela real, a câmera ocupa o fundo e a moldura fica por cima. O código de barras da nota é largo: aceite a leitura em toda a imagem, não só dentro da moldura (proposto).
- Sobre a câmera, mantenha uma área tinta sólida atrás do título e do bloco inferior, para não depender da imagem para o contraste (proposto).

### 3. Conferir compra

Status 62; título 140 (respiro 8 / 24, espaço 8); compra 92 (divisória em cima e embaixo, respiro 18, espaço 10); itens 368 flex, 60 cada; ações 182 (espaço 4, base 40).

- Escolhido: faixa amarela, círculo tinta com sinal amarelo, nome peso 600, preço em tinta.
- Não escolhido: círculo com traço 1,5 `#767676`, nome peso 500, preço `#595959`.
- Nome cresce e quebra linha; preço não encolhe.
- O ícone parece caixa de seleção. Permita escolher vários: cada produto escolhido segue para o próprio prazo (proposto). Sem escolha, "Continuar" fica desabilitado.
- "Rascunho salvo" só aparece depois que a gravação local terminar.
- Loja e data são editáveis em "Corrigir ou juntar outra página".
- Preencher à mão mostra os arquivos já guardados, com "Abrir" e "Tirar", e "Adicionar outro produto desta nota" (proposto).

### 4. Prazo da garantia

Status 62; título 144 (respiro 8 / 28); opções 52; complementos 202 flex (topo 10, espaço 18); resultado 264 em amarelo (respiro 26 / 28, espaço 4); ação 120 (respiro 24 / 40).

- Opções 3, 12, 24 e Outro, em meses. As três primeiras têm peso flex 1; "Outro", 1,4.
- "Comprou garantia estendida?" com "Somar": linha de 56 com divisória em cima e embaixo. A linha inteira é o alvo de toque.
- Resultado: "Vale até" 16/22 peso 600; dia e mês 76/76 peso 800; ano 34/38 peso 700; aviso 16/24 com topo 14.
- "Recebeu em outro dia? Mudar" troca o início da conta por uma data entre a compra e hoje. Para a data final caber sem rolar, o título tem 18 embaixo, e não 28, e "em meses" fica no texto de apoio (proposto).
- A data muda na hora. O texto de aviso vem do cálculo real e omite avisos que já passaram.
- Nada vem marcado como certeza: o prazo é o que a pessoa leu no certificado. Se 12 vier pré-selecionado, a tela deve pedir a conferência.

### 5. Lembrete

Fundo amarelo. Contagem 374 (topo 72), o que fazer 310 flex (topo 36, espaço 14), ações 160 (espaço 12, base 40).

- Frase 18/26 peso 600; número 220/200 peso 800; complemento 34/38 peso 700, com quebra.
- Mesma tela para 45, 30 e 10 dias. O número é sempre o de hoje: um aviso aberto depois mostra os dias que restam.
- As perguntas da geladeira são exemplo. Para outro produto, use: "Liga normalmente? Faz barulho estranho? Todas as funções respondem?" (proposto).
- "Encontrei um defeito" abre a tela 7. "Está tudo funcionando" registra o teste e fecha. "Agora não" fecha sem registrar (proposto).

### 6. Produto com a nota

Status 62; título 134 (espaço 6, respiro 8 / 20); nota 262; ações da nota 80 (respiro 20 / 8, espaço 10); dados 194 flex; ação 112 (respiro 16 / 40).

- Cupom: loja 17/22 peso 700, data 15/20, itens 15/20, total 17/22 peso 700. Divisórias com 12 de respiro acima do texto.
- Tocar no cupom abre o arquivo inteiro. O cupom é um resumo, não a nota: use o rótulo de acessibilidade "Resumo da nota. Abrir original".
- Com foto ou PDF, mostre a miniatura do arquivo no mesmo papel de 270 de largura (proposto).
- "Juntar outro arquivo" e "Trocar ou tirar este arquivo" ficam junto da nota. Compra com mais de um produto tem também "Tirar só este produto". Trocar e tirar pedem confirmação (proposto).
- "Baixar PDF" só aparece se houver PDF. Com foto, o texto é "Salvar foto" (proposto).

### 7. Deu defeito

Status 62; título 138 (espaço 8, respiro 8 / 22); pronto para enviar 94 em amarelo (respiro 20, espaço 4); passos 410 flex (topo 6; 83, 83 e 106); ações 140 (espaço 4, base 32).

- A faixa lista só o que existe. Sem número de série: "Nota e data da compra" e, abaixo, a ação "Adicionar número de série".
- "Enviar mensagem" abre o compartilhamento do sistema com nota e mensagem. O app não envia nada sozinho nem sabe se o envio foi concluído.
- O prazo só conta depois que a pessoa registra a data em que entregou o aparelho ou reclamou.

## 5. Textos que mudam em relação ao Paper

O JSX em `screens/` mantém o texto original. Implemente a coluna da direita.

| Lugar | No Paper | Usar |
|---|---|---|
| Tela 7, conserto | Em geral, o prazo é de 30 dias. Avisamos você se passar disso. | Em geral, o prazo é de 30 dias, mas há exceções. Anote a data do pedido e avisamos quando esse prazo passar. |
| Tela 6, série vazia | valor preenchido | "Adicionar", como ação, sem marcar como erro |
| Tela 7, faixa sem série | Nota, data da compra e número de série | Nota e data da compra |
| Tela 2, apoio | cita o nome do app | nome vindo da configuração |
| Tela 2, botão | Escolher PDF | Foto ou PDF |
| Tela 7, botão | Enviar para a assistência | Enviar mensagem |
| Landing, h1 | Deu defeito? A nota está na mão. | Deu defeito? Ache a nota e acione a garantia. |
| Landing, menu | Entrar na lista | Ver no GitHub |
| Landing, formulário | campo de e-mail, "Quero testar" | botões das lojas quando existirem; até lá, "Ver o código no GitHub" |
| Landing, nota | Avisamos quando abrir. | Grátis, de código aberto e sem conta. |
| Landing, passo 3 | Nota, data e número de série prontos para enviar | Nota e data prontas para enviar, com o passo a passo do que fazer. |
| Landing, fechamento | Suas notas ficam no seu iPhone e no seu iCloud. | Suas notas ficam no seu aparelho. |

- **Número de série**: nunca nas telas 3 ou 4. O pedido aparece na tela 6, depois de guardar, e pode ser ignorado.
- **Formulário de e-mail**: sai porque não há servidor nem conta.
- **iCloud**: sai porque o app também é Android e não há sincronização decidida. Se o sistema incluir os dados no backup do aparelho, a página de privacidade precisa explicar.
- **Consulta com chave própria**: ao consultar, o código da nota vai ao provedor escolhido. Diga isso antes da primeira consulta e na página de privacidade.
- **Base das exceções**: o [Código de Defesa do Consumidor](https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm), art. 18, fixa máximo de 30 dias no § 1º, permite combinar de 7 a 180 dias no § 2º e dispensa a espera em casos como produto essencial no § 3º. O exemplo do quadro é uma geladeira, que pode ser discutida como essencial. O app não deve decidir isso.

## 6. Site

Referência em 1440, a partir da Landing B.

| Bloco | Altura | Medidas |
|---|---|---|
| Menu | 86 | amarelo; respiro 28 × 80; nome 26/30 peso 800; link 17/24 peso 600 |
| Hero | 720 | amarelo; respiro lateral 80, topo 56, espaço 64; corta o telefone embaixo |
| Chamada | 806 de largura | topo 32, espaço 28; h1 92/90 peso 800; texto 21/32, máximo 560; ações 60 de altura, espaço 10, máximo 580 |
| Como funciona | 490 | respiro 112 × 80, espaço 80; h2 52/54, coluna 420; passos com título 24/32 em 220, espaço 32, texto 18/30 |
| Fechamento | 288 | tinta; respiro 88 × 80; h2 52/56 branco, máximo 760; botão amarelo 60 |

Responsivo (proposto; o Paper só tem 1440):

- Largura máxima do conteúdo: 1280, centralizada. As faixas de cor seguem de borda a borda.
- De 768 a 1199: lateral 40; h1 `clamp(56px, 6.4vw, 92px)` com altura de linha 0,98; telefone reduzido a 320 de largura.
- Abaixo de 768: uma coluna, lateral 24; h1 `clamp(40px, 12vw, 56px)`, h2 36/40, texto 18/28; telefone abaixo da chamada e cortado; seção com 64 de respiro; título do passo acima do texto; botões em largura total.
- O h1 novo é mais longo. Em 1440, teste três linhas em 806 de largura e reduza até 80 se passar disso. Não fixe a altura de 720: use altura mínima.
- Telefone é decoração: HTML com `aria-hidden` ou imagem com `alt`. Os botões dentro dele não recebem foco.
- Link do menu tem 24 de altura no desenho; dê a ele área de 44 ou mais.
- Páginas de conteúdo: mesma faixa amarela no topo, uma coluna de até 680, texto 18/30, seções separadas pela divisória tracejada.
- O nome provisório também precisa sair da configuração em título, metadados e dados estruturados.

## 7. Estados que faltam desenhar

Tudo nesta seção é proposto e usa os componentes acima.

| Estado | Solução |
|---|---|
| **Vazio** (1) | Título igual. Faixa amarela com "Guarde sua primeira nota" em 34/38 e "Leia o código, tire uma foto ou escolha o PDF." em 16/24. Botão no mesmo lugar. Sem ilustração. |
| **Carregando lista** (1) | Nada até 300 ms. Depois, faixa e três linhas em `#E6E6E6` nas mesmas medidas, sem brilho animado. |
| **Consultando nota** (2 → 3) | "Consultando a nota" como título, o código lido em 16/24 e "Preencher à mão" ativo. "Cancelar" interrompe. Anuncie a mudança ao leitor de tela. |
| **Código lido, sem chave** | Vá para a tela 3 com os dados que o próprio código traz e os demais campos vazios. Título: "Confira a compra". Sem tratar como erro. |
| **Erro na consulta** | Título "Não deu para consultar a nota"; motivo em uma frase; faixa amarela "O código ficou salvo". Principal: "Preencher à mão". Texto: "Tentar de novo". |
| **Chave recusada ou sem saldo** | Mesma tela. Só diga qual dos dois ocorreu se o provedor informar. Texto: "Ver chave". Nunca exiba a chave inteira. |
| **Nenhum item achado** (3) | Mantenha loja e data. No lugar da lista, campo "Nome do produto". |
| **Sem permissão de câmera** (2) | Fundo tinta, sem moldura. "A câmera está desligada para este app" em 20/26 branco, com o botão amarelo "Abrir ajustes" no centro. "Foto ou PDF" e "Preencher à mão" seguem embaixo; "Fotografar" some. |
| **Permissão ainda não pedida** (2) | Peça ao entrar na tela, que já explica o uso. Se for negada, use o estado acima. |
| **Sem internet** | Lista, nota e avisos funcionam sem mudança. Só a consulta avisa que está sem internet. O código fica no rascunho aberto, para tentar de novo na mesma tela ou retomar por "Minhas compras". Compra já guardada não é consultada depois, então a tela não promete isso. |
| **Avisos desligados** (4, 1) | Na tela 4: "Os avisos estão desligados neste aparelho." no lugar do texto do aviso e a ação "Ligar avisos". A garantia é guardada do mesmo jeito. |
| **Vencida** (6) | Apoio "Garantia vencida em 3 out 2026" em vermelho sobre branco. Faixa da nota continua amarela. "Deu defeito" continua disponível. |
| **Vencida** (7) | Título "O que fazer agora". Texto: "O prazo que você cadastrou acabou. Ainda pode valer a pena falar com a loja ou o fabricante." Sem afirmar que há ou não direito. |
| **Todas vencidas** (1) | Sem número grande. Faixa: "Nenhuma garantia ativa" em 20/26, e a lista abaixo. |
| **Prazo já vencido no cadastro** (4) | "Valeu até" no lugar de "Vale até" e "Sem avisos: essa data já passou." O botão "Guardar" segue ativo. |
| **Erro ao guardar** (4) | Mensagem em vermelho sobre branco, acima do botão: "Não deu para guardar. Seus dados continuam aqui." Botão: "Tentar de novo". |
| **Arquivo inválido ou ausente** (2, 6) | "Não conseguimos abrir este arquivo" e "Escolher outro". Os dados da compra permanecem. |

Estados de controle: pressionado `#333333` no botão tinta; desabilitado fundo `#E6E6E6` com texto `#595959`; campo com altura 56, borda 1,5 `#767676`, raio 6 e rótulo visível acima; erro com borda vermelha e texto embaixo.

## 8. Texto grande e tela pequena

Proposto. Conferir em 320 × 568, 360 × 640 e 390 × 844, e no maior tamanho de texto do sistema.

- Texto comum acompanha o tamanho do sistema sem teto. Alturas de botão e linha viram mínimas, com 12 de respiro vertical.
- Os números gigantes têm teto de 1,2 vez: repetem uma informação que também está escrita e acompanha o sistema. Os títulos (`title` e `titleScanner`) têm teto de 1,6 vez: em 1,8, "Refrigerador" partia no iPhone 17. O corpo não tem teto.
- "45" em 120 mede 139 de largura no Paper. Três dígitos precisam de redução: ajuste à largura livre, com mínimo de 72. Em 320 há 272 úteis.
- Número do lembrete: ajuste à largura, com mínimo de 120. Em tela com menos de 700 de altura, use 160/148.
- Data da tela 4: uma linha, ajustada à largura, com mínimo de 48.
- A partir de 1,5 vez: linhas viram coluna, com dias, preço, valor ou ação abaixo do nome; botões lado a lado ficam empilhados; opções de prazo passam a 2 × 2.
- Moldura da câmera: `min(270, largura - 96, altura livre - 32)`. Em tela baixa, ela encolhe antes dos botões.
- Se o rodapé com ações passar de 40% da altura, ele rola junto com o conteúdo.
- Nome de produto nunca é cortado nas telas 3, 6 e 7. Na lista, até duas linhas com texto normal e sem limite com texto grande.

## 9. Toque, contraste e leitura de tela

Alvo mínimo: 44 × 44 pt no iOS e 48 × 48 dp no Android. Pontos abaixo disso no desenho:

| Elemento | Altura desenhada | Correção |
|---|---|---|
| "Cancelar" | 24 | área de 48, sem mudar a posição visual |
| "Somar" | 22 | a linha de 56 inteira recebe o toque |
| "Preencher à mão" | 44 | 48 |
| "Adicionar" número de série | 22 na linha de 50 | a linha inteira recebe o toque |
| Link do menu do site | 24 | 44 ou mais |

| Par | Razão | Uso |
|---|---|---|
| Tinta sobre branco | 18,42 | livre |
| Tinta sobre amarelo | 12,87 | livre |
| `#595959` sobre branco | 7,00 | livre |
| `#595959` sobre amarelo | 4,89 | passa em 4,5; prefira tinta |
| Vermelho sobre branco | 5,88 | livre |
| Vermelho sobre amarelo | 4,11 | não usar em texto normal |
| Vermelho sobre tinta | 3,13 | não usar em texto normal |
| `#767676` sobre branco | 4,54 | borda de controle |
| `#BDBDBD` sobre branco | 1,88 | só divisória decorativa |
| Amarelo sobre branco | 1,43 | nunca como único sinal |

Razões calculadas pela fórmula de contraste da WCAG a partir das cores do export.

- Escolha tem ícone e estado de acessibilidade, além da cor. Vencida tem sempre a palavra.
- Opção de prazo é lida como "12 meses, selecionado", não apenas "12".
- A faixa da tela 1 é lida como uma frase: "Geladeira Frost Free 375 L, 45 dias para acabar, vence em 6 de fevereiro de 2027".
- Foco no site: contorno de 3 com afastamento de 2, em tinta sobre branco e amarelo, e amarelo sobre tinta.
- Respeite a opção de reduzir movimento. Nenhuma tela depende de animação.

## 10. Telas necessárias que o Paper não tem

- **Ajustes**: título padrão e linhas de 56 com divisória: consulta de nota, avisos, exportar dados, privacidade e código aberto. Entrada na tela 1, à direita do título, com área de 48.
- **Seus dados**: mostra quanto as fotos e os PDFs ocupam. Acima do limite do backup, oferece "Exportar só os dados" e diz quantos arquivos ficam de fora.
- **Consulta de nota**: Infosimples, FiscalAPI e NFParse no padrão `SelectableItem`; campo de chave oculto; "Guardar chave" e "Apagar chave". Diga que a chave fica neste aparelho e que o provedor pode cobrar.
- **Preenchimento e correção**: loja, data, produto e valor opcional, em campos de 56.
- **Outro prazo e garantia estendida**: painel inferior com um campo numérico em meses e botão principal.
- **Voltar**: o Paper só mostra "Cancelar". Use a navegação do sistema, com área mínima acima, sobre a margem de 24.
- **Apagar compra**: ação de texto no fim da tela 6, em vermelho sobre branco, com confirmação que avisa que a nota guardada também será apagada.

## 11. Aceite visual

1. Compare cada tela em 390 × 844 com o quadro do Paper, descontando a barra de status e os textos da seção 5.
2. Confira tamanho, peso e cor no código contra `tokens.json`, não por captura.
3. Percorra os estados da seção 7 e os tamanhos da seção 8.
4. Navegue com VoiceOver e TalkBack do cadastro até o envio.
