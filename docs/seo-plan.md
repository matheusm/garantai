# Plano de SEO do site

Fontes consultadas em 24/12/2026. O que não foi confirmado está marcado como **não verificado**.
Nome, domínio e identificador são provisórios: aqui aparecem como `{NOME}` e `{SITE}` e devem vir da configuração única do projeto.

## 1. Estratégia

**Quem chega:** alguém com um aparelho que acabou de dar defeito. Quase ninguém procura um app para guardar notas.

**O que o site faz:** resolve a dúvida ou a tarefa ali mesmo, de graça e sem cadastro. Só depois oferece o app, para a próxima vez.

Decisões:

1. As três ferramentas são o centro. Os artigos explicam e levam a elas.
2. Foco inicial: garantia sem nota, nota perdida, conserto acima de 30 dias e garantia negada.
3. Páginas de marca (Samsung, Apple, Electrolux) ficam fora. A busca existe, mas os sites das próprias marcas são os concorrentes.
4. No máximo 12 páginas indexáveis. Uma página nova só entra com pergunta própria, fonte oficial e algo que as atuais não resolvem. Se duas disputam a mesma pergunta, juntam-se.
5. Não há garantia de posição, de tráfego nem de aparecer em resumo de IA.

**Limite dos dados:** a escolha dos temas vem do Google Trends e do autocompletar, que não mostram volume. Volume mensal e posição real no Brasil: **não verificados**. O Search Console vai corrigir as prioridades (seção 9).

## 2. Mapa de páginas (12)

Todas usam `https://{SITE}` + URL, com barra final. Os títulos abaixo têm até 60 caracteres e não levam o nome do site.
As fontes estão na seção 5, pelo código entre colchetes.

| # | URL | Tipo | Publicação |
|---|---|---|---|
| 1 | `/` | Início e app | Fase 1 |
| 2 | `/calculadora-de-garantia/` | Ferramenta | Fase 1 |
| 3 | `/conserto-mais-de-30-dias/` | Ferramenta | Fase 1 |
| 4 | `/mensagem-para-acionar-garantia/` | Ferramenta | Fase 1 |
| 5 | `/garantia-sem-nota-fiscal/` | Guia | Fase 1 |
| 6 | `/perdi-a-nota-fiscal/` | Guia | Fase 1 |
| 7 | `/garantia-negada/` | Guia | Fase 1 |
| 8 | `/defeito-depois-da-garantia/` | Guia | Fase 2 |
| 9 | `/como-acionar-a-garantia/` | Guia | Fase 2 |
| 10 | `/garantia-legal-contratual-e-estendida/` | Guia | Fase 2 |
| 11 | `/sobre/` | Confiança e ajuda | Fase 1 |
| 12 | `/privacidade/` | Confiança | Fase 1 |

### 1. `/`
- **Intenção:** conhecer ou baixar o app; quem procura pelo nome.
- **Título:** Guarde notas e garantias no celular, de graça
- **Descrição:** App grátis e de código aberto para guardar notas de compra e garantias no próprio celular. Sem conta. Avisos antes do fim do prazo.
- **H1:** Suas notas e garantias à mão quando o aparelho der defeito
- **Responde:** O que o app faz? É grátis mesmo? Onde ficam meus dados? Funciona sem chave de consulta?
- **Links:** 2, 3, 4 em destaque ("Deu defeito agora?"); 5, 6, 7; 11; 12; repositório.
- **Dados estruturados:** `WebSite` (`name`, `url`) e `Organization` (`name`, `url`, `logo`, `sameAs` do repositório).
- **Fontes:** nenhuma afirmação jurídica nesta página.

### 2. `/calculadora-de-garantia/`
- **Intenção:** "até quando vai minha garantia".
- **Título:** Calculadora de garantia: veja quando o prazo termina
- **Descrição:** Informe a data de entrega e o prazo do fabricante e veja as datas da garantia legal, da contratual e da estendida. Grátis e sem cadastro.
- **H1:** Calculadora de fim da garantia
- **Responde:** Quando termina minha garantia? Conta da compra ou da entrega? A garantia legal soma com a do fabricante? E se o defeito estava escondido?
- **Links:** 8 (prazo vencido), 10 (tipos), 4 (acionar), 1.
- **Dados estruturados:** `BreadcrumbList`.
- **Fontes:** [CDC] arts. 24, 26 e 50; [CC] art. 132; [IDEC-PRAZOS]; [ALMG]; [TJDFT].

### 3. `/conserto-mais-de-30-dias/`
- **Intenção:** "assistência técnica demora mais de 30 dias".
- **Título:** Conserto passou de 30 dias? Conte o prazo e veja o que fazer
- **Descrição:** Conte os dias de conserto na garantia, veja o que o CDC prevê após 30 dias e conheça as exceções. Grátis e sem cadastro.
- **H1:** Contador do prazo de conserto
- **Responde:** De quando conto os 30 dias? O prazo recomeça se o defeito volta? O que posso escolher depois? Em que casos não preciso esperar? E se o aparelho já voltou consertado?
- **Links:** 4 (mensagem de prazo vencido), 7, 9.
- **Dados estruturados:** `BreadcrumbList`.
- **Fontes:** [CDC] art. 18; [STJ-30]; [STJ-2024]; [STJ-REPARO]; [STJ-CELULAR]; [IDEC-PRAZOS]; [IDEC-DEFEITO].

### 4. `/mensagem-para-acionar-garantia/`
- **Intenção:** "o que escrever para a loja ou o fabricante".
- **Título:** Mensagem para acionar a garantia: modelo pronto e grátis
- **Descrição:** Preencha os dados do produto e copie uma mensagem para a loja, o fabricante ou a assistência. O texto é montado no seu navegador.
- **H1:** Gerador de mensagem para acionar a garantia
- **Responde:** O que escrever? Para quem mandar? Que dados incluir? Como guardar a prova? E se não responderem?
- **Links:** 3, 5, 7, 9.
- **Dados estruturados:** `BreadcrumbList`.
- **Fontes:** [CDC] arts. 18, 26 § 2º e 50; [CONSUMIDOR]; [IDEC-DEFEITO].

### 5. `/garantia-sem-nota-fiscal/`
- **Intenção:** o aparelho deu defeito e a pessoa não tem a nota.
- **Título:** Garantia sem nota fiscal: o que pode comprovar a compra
- **Descrição:** Sem a nota? Veja que outros comprovantes reunir, o que orientam os órgãos de defesa do consumidor e como pedir o conserto.
- **H1:** Deu defeito e estou sem a nota fiscal
- **Responde:** Posso pedir a garantia sem nota? Que comprovantes ajudam? Ganhei de presente, e agora? O que faço se recusarem?
- **Links:** 6 (recuperar), 4 (mensagem), 7 (recusa).
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [CDC] arts. 24 e 26; [PROCON-JP]; [PROCON-AM]; [CONSUMIDOR]. Não escrever "a nota nunca é necessária": o termo do fabricante pode pedir documentos. Aparelho de presente: sem fonte oficial localizada; **não verificado**, não publicar a resposta sem uma.

### 6. `/perdi-a-nota-fiscal/`
- **Intenção:** recuperar o documento, com ou sem defeito.
- **Título:** Perdi a nota fiscal: como conseguir a segunda via
- **Descrição:** Passos para recuperar a nota: conta da loja, e-mail, código de 44 números, consulta no estado e pedido à loja.
- **H1:** Como recuperar uma nota fiscal perdida ou apagada
- **Responde:** Onde procurar primeiro? A loja precisa ajudar? Dá para consultar pelo CPF? O papel apagou, e agora? Como evitar da próxima vez?
- **Links:** 5, 4 (pedido de segunda via), 1.
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [IDEC-NOTA]; [PROCON-AM]; [NFCE-PR]; [NFCE-SC]. Dizer que o Idec e o Procon-AM defendem a segunda via, mas reconhecem que não há lei específica. A consulta por CPF varia por estado: listar só estados conferidos, com data.

### 7. `/garantia-negada/`
- **Intenção:** a empresa recusou, em geral por "mau uso" ou "fora do prazo".
- **Título:** Garantia negada por mau uso ou prazo: o que fazer
- **Descrição:** A empresa recusou o conserto? Veja como pedir a recusa por escrito, que provas reunir e onde reclamar de graça.
- **H1:** Negaram a garantia. E agora?
- **Responde:** Posso pedir o motivo por escrito? E se disserem que foi mau uso? A loja pode me mandar só para o fabricante? Onde reclamar?
- **Links:** 4 (pedido de laudo), 8 (prazo vencido), 3, 9.
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [CDC] arts. 6º VIII, 18 e 26 § 2º; [STJ-LOJA]; [STJ-VIDA-UTIL]; [CONSUMIDOR]. A inversão do ônus da prova depende do juiz: não apresentar como automática.

### 8. `/defeito-depois-da-garantia/`
- **Intenção:** "a garantia venceu e o produto quebrou".
- **Título:** Defeito depois da garantia: ainda dá para reclamar?
- **Descrição:** Entenda o que é defeito oculto, o que o STJ já decidiu sobre a vida útil do produto e quais provas ajudam no seu caso.
- **H1:** O aparelho quebrou depois da garantia
- **Responde:** O que é defeito oculto? De quando conta o prazo? O que é vida útil? Existe tabela de vida útil? O que pesa contra mim?
- **Links:** 2, 7, 4.
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [CDC] art. 26 § 3º; [STJ-VIDA-UTIL]; [TJDFT]; [ALMG]. Tabela oficial de vida útil: não localizada, **não verificado**; não inventar anos por produto.

### 9. `/como-acionar-a-garantia/`
- **Intenção:** "como acionar garantia", inclusive de compra em marketplace.
- **Título:** Como acionar a garantia de um produto, passo a passo
- **Descrição:** Quem procurar, o que levar, o que pedir por escrito e onde reclamar se não resolver. Vale para loja física, site e marketplace.
- **H1:** Como acionar a garantia, passo a passo
- **Responde:** Procuro a loja ou o fabricante? O que levo? O que a ordem de serviço deve ter? Comprei em marketplace, e agora? Onde reclamar?
- **Links:** 4, 3, 5, 7, 2, 10.
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [CDC] art. 18; [STJ-LOJA]; [PROCON-ES]; [IDEC-DEFEITO]; [CONSUMIDOR]. Citar marcas ou lojas só como exemplo no texto, sem página própria.

### 10. `/garantia-legal-contratual-e-estendida/`
- **Intenção:** entender as diferenças, muitas vezes antes de aceitar a estendida.
- **Título:** Garantia legal, do fabricante e estendida: as diferenças
- **Descrição:** Compare as três garantias: quem oferece, quando começa, quanto dura e como desistir da garantia estendida.
- **H1:** Garantia legal, contratual e estendida
- **Responde:** Qual é obrigatória? Quando cada uma começa? A estendida é seguro? Posso desistir dela?
- **Links:** 2, 8, 9.
- **Dados estruturados:** `Article` e `BreadcrumbList`.
- **Fontes:** [CDC] arts. 24, 26 e 50; [SUSEP]; [IDEC-PRAZOS].

### 11. `/sobre/`
- **Intenção:** saber quem faz, como confere e onde pedir ajuda.
- **Título:** Quem faz este projeto e como conferimos as informações
- **Descrição:** Projeto aberto e gratuito. Veja como escolhemos as fontes, quando revisamos os textos e como avisar sobre um erro.
- **H1:** Sobre o projeto
- **Responde:** Quem mantém? Quem ganha com isso? Como os textos são feitos, com ou sem IA? Quem revisou? Como corrijo um erro? Como peço ajuda com o app?
- **Links:** 1, 12, repositório, histórico de correções.
- **Dados estruturados:** `BreadcrumbList`.
- **Fontes:** as do próprio projeto. Só citar revisor que exista e autorize.

### 12. `/privacidade/`
- **Intenção:** conferir o que acontece com os dados; também atende às lojas de apps.
- **Título:** Privacidade: o que fica no aparelho e o que sai dele
- **Descrição:** Sem conta e sem anúncio. Entenda o que fica no celular e o que pode sair dele: cópia do sistema, consulta de nota e dados técnicos no Android.
- **H1:** Política de privacidade
- **Responde:** O que vocês coletam? O que vai para Infosimples, FiscalAPI ou NFParse? O que a câmera envia ao Google no Android? Como apago tudo? O site guarda o que digito?
- **Links:** 1, 11.
- **Dados estruturados:** `BreadcrumbList`.
- **Fontes:** o código do projeto, as políticas dos três provedores e os [termos](https://developers.google.com/ml-kit/terms) e a [lista de dados](https://developers.google.com/ml-kit/android-data-disclosure) do ML Kit. Conferir com o comportamento real antes de publicar.

## 3. Ferramentas

Regras comuns:
- Rodam no navegador. Nada do que a pessoa digita vai para servidor, URL, `localStorage` ou registro de erro.
- As contas de data vêm de `packages/core`, as mesmas do app. O site não repete a regra.
- O HTML já traz a explicação e um exemplo resolvido. Sem JavaScript, a página ainda ensina a contar.
- Rótulos visíveis, teclado, resultado em região `aria-live`, erros em texto, data no formato brasileiro.
- Todo resultado mostra: datas usadas, regra aplicada, exceções, fonte e aviso jurídico curto.

### 3.1 Calculadora de fim da garantia
**Entradas:** data de entrega; tipo do bem (durável ou não durável); prazo do termo do fabricante e data em que ele começa, se houver; início e fim da estendida, copiados da apólice.

**Saídas, em linhas separadas:**
1. Garantia legal para defeito aparente: 90 dias (durável) ou 30 dias (não durável), da entrega. Art. 26.
2. Garantia do fabricante: data final conforme o termo.
3. Estendida: as datas da apólice, sem deduzir.
4. Avisos do app: 45, 30 e 10 dias antes.

**Contagem:** exclui o dia inicial e inclui o final; meses e anos terminam no dia de mesmo número ou, se ele não existir, no dia seguinte (art. 132 do Código Civil). A regra de feriado não é aplicada: a tela recomenda não deixar para o último dia.

**Exceções exibidas:**
- Defeito oculto: o prazo legal começa quando o defeito fica evidente (art. 26, § 3º).
- Legal somada à do fabricante: a lei não explica a conta. A orientação do Procon da ALMG soma os prazos, o TJDFT tem decisões que iniciam o prazo legal após a garantia contratual, e o STJ decidiu, no AgInt no REsp 2.016.080 (2023), que ele não corre durante a garantia contratual. Esse caso era de um veículo zero-quilômetro apresentado com defeitos várias vezes no período; lemos o trecho na página do TJDFT, não o acórdão inteiro. Mostrar como "possibilidade", nunca como data garantida.
- A data de início varia entre fontes (entrega na lei; compra ou emissão da nota em alguns materiais). Usar a entrega e avisar.

**Teste mínimo:** 31 de janeiro mais 1 mês; 29 de fevereiro mais 1 ano; virada de ano; data futura; fim antes do início; sem termo do fabricante.

### 3.2 Contador do prazo de conserto
**Entradas:** data da primeira reclamação registrada; data de entrada na assistência, se diferente; se já voltou consertado; se é o mesmo defeito; prazo combinado por escrito, se houver.

**Saídas:** dia da contagem, data em que os 30 dias se completam e próximo passo. O dia inicial não conta.

**Marco inicial:** a lei não o detalha no § 1º. O Idec fala em 30 dias "a partir da reclamação" ([IDEC-PRAZOS], texto de 2018). O STJ decidiu, em dois casos de defeito que voltou ([STJ-30] e [STJ-2024]), que a conta é corrida desde a primeira manifestação do defeito, sem reiniciar a cada conserto. A ferramenta conta da primeira reclamação que a pessoa consegue provar e, se houver outra data, mostra as duas contas.

**Não confirmado:** ao reler a página do Procon-ES em 24/12/2026, não achamos nela o dia em que os 30 dias começam. Não a use como fonte da conta a partir da entrega à assistência.

**Depois do prazo sem solução,** o consumidor pode escolher (art. 18, § 1º):
- outro produto da mesma espécie, em perfeitas condições;
- o dinheiro de volta, corrigido, sem prejuízo de eventuais perdas e danos;
- abatimento proporcional do preço.

**Exceções obrigatórias na tela, não só no rodapé:**

| Situação | O que dizer | Base |
|---|---|---|
| Prazo combinado | Pode ser de 7 a 180 dias. Em contrato de adesão, exige cláusula separada e concordância expressa do consumidor. | Art. 18, § 2º |
| Troca de peças compromete a qualidade ou as características, ou diminui o valor | O consumidor pode usar as alternativas sem esperar. | Art. 18, § 3º |
| Produto essencial | Também dispensa a espera, mas a lei não traz lista. O Idec cita geladeira e fogão. | Art. 18, § 3º; [IDEC-DEFEITO] |
| Celular | Não é automaticamente essencial. A Terceira Turma do STJ decidiu, por maioria, que depende do caso. | [STJ-CELULAR] |
| Consertado após 30 dias e usado por muito tempo | O STJ já negou a devolução do dinheiro num caso assim. | [STJ-REPARO] |
| Não há produto igual para a troca | Pode haver outro de espécie, marca ou modelo diverso, com acerto da diferença. | Art. 18, § 4º |

**Textos proibidos no resultado:** "você tem direito a", "a loja é obrigada a devolver", "causa ganha". Usar "a lei prevê", "você pode pedir".

**Teste mínimo:** dias 0, 29, 30 e 31; prazo de 7 e de 180; prazo fora dessa faixa; duas datas de início; já consertado.

### 3.3 Gerador de mensagem
Modelo fixo com lacunas. Sem IA, sem analisar o caso e sem cobrar. A pessoa lê, edita e copia. Não há envio pelo site.

**Lacunas:** destinatário, produto, modelo, data da compra, data de entrega, comprovante disponível, defeito, data da primeira reclamação, prazo combinado por escrito, protocolo, pedido escolhido. Campo vazio some da frase. Não pedir CPF, endereço nem número de cartão; avisar para enviá-los só em canal oficial, se pedirem.

**A. Pedir o conserto**
> Olá. Comprei {produto}, modelo {modelo}, em {data da compra}, e ele foi entregue em {data de entrega}. Desde {data do defeito}, apresenta este problema: {defeito}. Peço o conserto pela garantia. Tenho este comprovante: {comprovante}. Por favor, informem o número de protocolo, o local de atendimento e o prazo. Peço resposta por escrito.

**B. Conserto acima de 30 dias**
> Olá. Reclamei do defeito em {produto} em {data da primeira reclamação}, protocolo {protocolo}. O problema ainda não foi resolvido. O art. 18, § 1º, do Código de Defesa do Consumidor prevê alternativas quando o defeito não é sanado em 30 dias. Peço {pedido escolhido}. Se entenderem que se aplica outro prazo, enviem o motivo e o documento por escrito.

Se houve prazo combinado por escrito, de 7 a 180 dias, a frase da lei muda:
> Combinamos por escrito o prazo de {dias} dias. O art. 18, §§ 1º e 2º, do Código de Defesa do Consumidor permite combinar esse prazo e prevê alternativas quando o defeito não é sanado dentro dele.

**C. Garantia negada**
> Olá. O conserto de {produto} pela garantia foi recusado em {data}, protocolo {protocolo}. Peço, por escrito, o motivo da recusa, o laudo ou relatório técnico, se houver, e as fotos usadas na análise. Peço também que o caso seja reavaliado.

**D. Segunda via da nota**
> Olá. Comprei {produto} nessa loja em {data da compra} e perdi a nota fiscal. Peço a segunda via ou o código de acesso da nota. Posso comprovar a compra com {comprovante}. Por favor, confirmem o recebimento deste pedido.

O modelo B só aparece com data informada e mostra antes as exceções da seção 3.2. Abaixo da mensagem: guardar protocolo, prints e ordem de serviço. Se não resolver: consumidor.gov.br (exige conta gov.br e empresa participante; a empresa tem até 10 dias para responder) ou o Procon do estado. Não citar o índice de 81,43% como taxa de solução: ele inclui reclamações sem avaliação do consumidor.

## 4. Regras de conteúdo

Estrutura de cada guia: resposta em até três frases, próximo passo, ferramenta, detalhes, exceções, fontes com data, data da revisão. Sem contagem mínima de palavras.

- Toda afirmação jurídica tem link para a fonte, na mesma seção.
- Separar "a lei diz", "o STJ decidiu neste caso" e "o Idec ou o Procon orienta".
- Quando as fontes divergem, dizer que divergem.
- IA pode ajudar no rascunho. Uma pessoa confere cada fato, título, descrição e texto alternativo. O `/sobre/` conta como foi feito.
- `dateModified` só muda com alteração relevante. Rever a cada seis meses e quando houver decisão nova.
- Antes da publicação, um advogado deve revisar as páginas 2 a 10. Sem essa revisão, o texto não pode dizer que foi revisado por especialista.

**Aviso, visível perto do resultado e no fim das páginas 2 a 10:**
> Informação geral, não consultoria jurídica. O resultado depende do seu caso, dos documentos e do contrato. Em caso de dúvida, procure o Procon, a Defensoria Pública ou um advogado.

### Proibido
- Avaliação, nota, depoimento ou número de usuários inventado, comprado ou incentivado sem aviso.
- Copiar nota da App Store ou do Google Play para `aggregateRating`.
- FAQ enganosa: pergunta que ninguém faz, resposta que não está visível, resposta que esconde exceção, ou `FAQPage` para tentar ganhar espaço.
- Páginas em massa por marca, cidade, loja, produto ou estado, inclusive geradas por IA.
- Promessa de posição no Google, de dinheiro de volta ou de resultado jurídico.
- Compra ou troca de links, comentários automáticos, domínios-satélite, texto oculto.
- Contagem regressiva falsa ou medo para forçar a instalação.
- Aparentar vínculo com Idec, Procon, STJ, governo ou marcas.

## 5. Fontes oficiais

| Código | Uso | URL |
|---|---|---|
| CDC | Lei 8.078/1990, arts. 6º, 18, 24, 26, 49 e 50 | https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm |
| CC | Código Civil, art. 132 (contagem) | https://www.planalto.gov.br/ccivil_03/leis/2002/l10406compilada.htm |
| STJ-30 | REsp 1.684.132: 30 dias corridos, sem reiniciar | https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias-antigas/2018/2018-11-07_06-53_Sucessivas-manifestacoes-do-defeito-autorizam-consumidor-a-exigir-dinheiro-de-volta-em-30-dias-corridos.aspx |
| STJ-2024 | REsp 2.101.225: 30 dias desde a primeira manifestação; alternativas depois | https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2024/04032024-Consumidor-pode-exigir-medidas-reparatorias-apos-30-dias-do-prazo-para-conserto-do-produto-com-defeito.aspx |
| STJ-REPARO | REsp 2.103.427 (06/2024, por maioria): sem devolução após conserto e uso por cerca de quatro anos | https://scon.stj.jus.br/jurisprudencia/externo/informativo/?acao=pesquisarumaedicao&livre=%270020E%27.cod. |
| STJ-CELULAR | REsp 2.226.610 (notícia de 03/09/2026, por maioria) | https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/2026/03092026-Comprador-de-celular-defeituoso-nao-esta-dispensado-automaticamente-de-aguardar-prazo-legal-para-conserto.aspx |
| STJ-LOJA | REsp 1.568.938: a loja recebe e encaminha à assistência | https://www.stj.jus.br/sites/portalp/Paginas/Comunicacao/Noticias/18092020-Para-Terceira-Turma--comerciante-tem-o-dever-de-encaminhar-produto-defeituoso-a-assistencia-tecnica.aspx |
| STJ-VIDA-UTIL | REsp 1.787.287 (14/12/2021): vida útil e defeito oculto; ementa lida | https://stj.jus.br/websecstj/cgi/revista/REJ.cgi/ITA?seq=2128585&tipo=0&nreg=201802473322&dt=20211216&formato=PDF&salvar=false |
| TJDFT | Início do prazo após a garantia contratual; traz trecho do STJ, AgInt no REsp 2.016.080 | https://www.tjdft.jus.br/consultas/jurisprudencia/jurisprudencia-em-temas/cdc-na-visao-do-tjdft-1/decadencia-e-prescricao-no-cdc/decadencia-vicio-do-produto-ou-servico/inicio-do-prazo-decadencial-apos-o-encerramento-da-garantia-contratual |
| CONSUMIDOR | Como reclamar no consumidor.gov.br (atualizada em 26/10/2026) | https://www.gov.br/mj/pt-br/assuntos/noticias/consumidor-gov-br-saiba-como-registrar-uma-reclamacao-pela-plataforma |
| SUSEP | Garantia estendida: seguro, início e desistência em 7 dias | https://www.gov.br/susep/pt-br/assuntos/meu-futuro-seguro/seguros-previdencia-e-capitalizacao/seguros/seguro-de-garantia-estendida |
| IDEC-DEFEITO | Produto com defeito (atualizada em 13/03/2026) | https://idec.org.br/dicas-e-direitos/direito-do-consumidor-produto-com-defeito |
| IDEC-PRAZOS | Tipos e prazos de garantia; 30 dias a partir da reclamação (atualizada em 15/03/2018) | https://idec.org.br/em-acao/em-foco/garantia-entenda-os-prazos-para-reclamar-de-produto-com-defeito |
| IDEC-NOTA | Nota perdida (atualizada em 29/10/2019) | https://idec.org.br/dicas-e-direitos/perdi-nota-fiscal-e-agora |
| PROCON-AM | Segunda via e prova de compra (16/12/2026) | https://www.agenciaamazonas.am.gov.br/noticias/procon-am-orienta-sobre-troca-de-produtos-defeitos-e-segunda-via-de-nota-fiscal/ |
| PROCON-ES | Ordem de serviço e entrega à assistência | https://procon.es.gov.br/o-produto-apresentou-defeito-dentro-do-prazo |
| PROCON-JP | Garantia sem nota (08/03/2020) | https://www.joaopessoa.pb.gov.br/noticias/nota-fiscal-nao-e-documento-indispensavel-para-solicitar-a-garantia-de-um-produto-alerta-procon-jp/ |
| ALMG | Soma da garantia legal e contratual | https://www.almg.gov.br/servicos/procon/dicas/dica/Garantia/ |
| NFCE-PR | Consulta de nota do consumidor no Paraná | https://www.fazenda.pr.gov.br/servicos/Economia-e-Financas/Documentos-fiscais-eletronicos/Consultar-NFC-e-nota-fiscal-do-consumidor-eletronica-gzNEE1NO |
| NFCE-SC | Consulta de nota do consumidor em Santa Catarina | https://www.sef.sc.gov.br/servicos/consultar-nota-fiscal-de-consumidor-eletronica-nfce |

Ordem de peso: lei, STJ, órgão federal, Procon, Idec. O Idec é uma associação, não um órgão público. As notícias do STJ foram lidas, mas não o inteiro teor de todos os acórdãos.

NFCE-PR e NFCE-SC pedem o código de 44 números; as páginas não oferecem busca por CPF. O site do Planalto abriu na leitura, mas recusou a checagem automática de links: conferir à mão. Portal nacional da NF-e: **não verificado**, erro de certificado em https://www.nfe.fazenda.gov.br/portal/principal.aspx (sem leitura).

## 6. Dados estruturados

| Tipo | Onde | Observação |
|---|---|---|
| `WebSite` | Só em `/` | Nome do site: `name` e `url` |
| `Organization` | Só em `/` | Sem endereço ou telefone inventado |
| `BreadcrumbList` | Páginas 2 a 12 | Exige pelo menos dois itens; trilha também visível |
| `Article` | Páginas 5 a 10 | `headline`, `image`, `author` (`Organization` do projeto, ligado ao `/sobre/`), `datePublished` e `dateModified` com fuso |

**Não usar:**
- `FAQPage`: o Google deixou de mostrar esse resultado em 07/05/2026 e removeu a documentação em 15/06/2026. Perguntas continuam úteis como texto.
- `HowTo`: não está na galeria atual de recursos aceitos.
- `SoftwareApplication` ou `WebApplication`, por enquanto: o resultado de app exige `aggregateRating` ou `review`. Sem avaliações reais, dadas pelos usuários e visíveis na página, não há o que marcar.
- `QAPage`: não é uma página em que usuários respondem perguntas.

O JSON-LD só descreve o que está visível. Dado estruturado válido não garante destaque.

## 7. Requisitos técnicos

Versões no npm em 24/12/2026: `astro` 7.5.3 (Node 22.23.4 ou superior) e `@astrojs/sitemap` 3.7.8.

**Configuração**
- `output: 'static'`, `site` lido da configuração única, `trailingSlash: 'always'` e `build.format: 'directory'`.
- Domínio próprio na raiz. Em subpasta, o `robots.txt` e o nome do site no Google não funcionam como esperado.
- Conteúdo em `src/content/`, com esquema em `src/content.config.ts`. O build falha se faltar título, descrição, H1, fonte ou data, se o título passar de 60 caracteres ou se houver título repetido.
- O limite de 60 é regra nossa. O Google não fixa tamanho e corta conforme a tela.
- Ferramentas com `<script>` comum do Astro, que aceita TypeScript e importação de pacotes. Não é preciso React no site. Importar `packages/core` pelo workspace: **não verificado** na documentação; testar no primeiro build.

**Rastreamento**
- `@astrojs/sitemap` gera `sitemap-index.xml` e `sitemap-0.xml`. Usar `filter` para excluir páginas `noindex` e `serialize` para o `lastmod` dos guias, igual a `revisadoEm`. As outras páginas não guardam data própria e saem sem `lastmod`. Não usar a data do build. O Google ignora `priority` e `changefreq`.
- `src/pages/robots.txt.ts` com `Sitemap: {SITE}/sitemap-index.xml`, sem bloquear CSS ou JS.
- Canonical absoluto para a própria página, no HTML, igual ao endereço do sitemap e dos links internos. Uma só versão: HTTPS e um único host.
- Página 404 com status 404 real, `noindex` e links para as ferramentas.
- Mudança de URL com 301 na hospedagem. Sem adaptador, `redirects` do Astro gera só `meta refresh`.
- Prévias publicadas com `noindex`. Resultado de ferramenta nunca vira URL.

**Página**
- `lang="pt-BR"`, um H1, cabeçalhos em ordem, link com texto claro, trilha visível, Open Graph com imagem própria de 1200 por 630.
- Todo guia recebe ao menos dois links internos, e nenhuma página fica a mais de dois cliques do início.
- Imagens por `<Image />` ou `<Picture />` do Astro, com dimensões e `alt`. A imagem principal não usa `loading="lazy"`.
- Fontes locais pela opção `fonts` do Astro; pré-carregar no máximo uma.
- Sem analytics, pixel, banner de cookies, mapa, vídeo incorporado ou fonte externa.
- CSP por `security.csp` do Astro, testada com `astro build` e `astro preview`. Não funciona em `dev` nem com `<ClientRouter />`.
- Meta de acessibilidade: WCAG 2.2 AA.

**Resumos de IA do Google:** valem as mesmas bases do SEO: página indexada, com trecho permitido, conteúdo próprio e útil. Não criar `llms.txt`, texto picotado nem marcação especial para isso. O usuário deve conferir no Search Console se o site está incluído nos recursos de IA.

**Nome:** Garantaí, escolhido em 24/12/2026. Nesse dia, `garantai.com.br` e `garantai.app` estavam livres e a busca do INPI não mostrou marca igual ou parecida. Isso não garante o registro da marca. Registrar o domínio **antes** da indexação.

## 8. Metas de desempenho

Limites "bons" do Google, no percentil 75 de visitas reais, separados por celular e computador. As metas de laboratório são nossas e mais apertadas.

| Medida | Limite do Google | Meta do projeto |
|---|---|---|
| LCP | até 2,5 s | até 1,8 s em celular simulado |
| INP | até 200 ms | até 100 ms em campo; TBT até 100 ms em laboratório |
| CLS | até 0,1 | até 0,02 |
| JavaScript inicial, comprimido | sem limite | 0 KB nos guias; até 30 KB nas ferramentas |
| HTML e CSS, comprimidos | sem limite | até 50 KB |
| Peso total da primeira visita | sem limite | até 300 KB; até 500 KB em `/` |
| Lighthouse no celular | não é critério de posição | 95 ou mais em desempenho; 92 em SEO, pelo motivo abaixo; 95 ou mais em acessibilidade |

**Por que 92 em SEO, e não 100:** a CSP usa `connect-src 'none'`, que impede o navegador de enviar o que a pessoa digita. O Lighthouse baixa o `robots.txt` de dentro da página, esbarra na mesma regra e acusa "robots.txt is not valid", com a explicação "CSP violation". O arquivo está correto, e o Google o lê direto. Não afrouxe a CSP por causa disso. Qualquer outra falha de SEO é problema de verdade. Medido com o Lighthouse 13.9.1 em uma cópia sem `noindex`; na fase provisória, o `noindex` derruba a nota ainda mais. Para conferir o resto, meça uma cópia local com `connect-src 'self'`.

O Lighthouse não mede INP. Site novo pode não ter dados de campo suficientes: nesse caso, relatar "sem dados", não "aprovado".

**Verificações antes de publicar:**
1. Build e testes sem erro, sem link interno quebrado.
2. Títulos, descrições, canonicals e H1 únicos.
3. URLs do sitemap respondem 200, são indexáveis e iguais ao canonical.
4. JSON-LD validado no Teste de Pesquisa Aprimorada, sem avaliação nem FAQ.
5. Links das fontes abertos à mão: parte dos sites oficiais bloqueia robôs.
6. Lighthouse nas páginas 1, 2, 3, 4 e 5.
7. Rede inspecionada enquanto as ferramentas são usadas: nenhum dado digitado sai.
8. Aviso jurídico e exceções visíveis em tela de 360 px.

## 9. Medição sem rastrear ninguém

O projeto não usa analytics. O usuário acompanha:
- **Search Console:** impressões, cliques, consultas, indexação e relatório de IA generativa.
- **Bing Webmaster Tools:** opcional.
- **GitHub:** visitas agregadas, estrelas e issues.
- **Lojas de apps:** números agregados do próprio painel.

Uso das ferramentas não será medido. É uma perda aceita pela decisão de privacidade.

| Quando | Olhar | Decidir |
|---|---|---|
| 2 semanas | Indexação e erros | Corrigir a parte técnica |
| 8 semanas | Consultas com impressão | Ajustar título e resposta à pergunta real |
| 3 meses | Páginas sem impressão | Melhorar, juntar ou manter com motivo |
| 6 meses | Cliques por página | Escolher uma melhoria; página nova só dentro do limite de 12 |

Esses prazos são sugestões de rotina, não previsão de resultado.

## 10. GitHub como porta de entrada

**Descrição do repositório:** App grátis e aberto para guardar notas fiscais e garantias no celular. iOS e Android, sem conta e sem servidor.

**Campo Website:** `https://{SITE}/`

**Tópicos** (até 20; minúsculas, números e hifens; até 50 caracteres): `nota-fiscal`, `garantia`, `nfce`, `nfe`, `direito-do-consumidor`, `brasil`, `warranty`, `warranty-tracker`, `receipts`, `receipt-scanner`, `expo`, `react-native`, `typescript`, `sqlite`, `astro`, `offline-first`, `local-first`, `privacy`, `android`, `ios`.

**README, nesta ordem:**
1. Nome, uma frase do problema e uma imagem real do app.
2. "Deu defeito agora?", com links para as três ferramentas.
3. Baixar para iPhone e Android. Sem selo de loja antes de o app estar publicado.
4. O que faz e o que não faz.
5. Privacidade: o que fica no aparelho e o que vai ao provedor escolhido.
6. Provedores: opcionais, cada pessoa usa a própria chave.
7. Como rodar e testar.
8. Estrutura do monorepo e como criar um provedor.
9. Como contribuir, relatar falha de segurança e corrigir uma informação jurídica.
10. Aviso jurídico e licença.

README em português, com um resumo curto em inglês. Modelos de issue: erro no app, erro em informação jurídica, novo provedor. Todos devem alertar: **não publique nota, CPF, chave de acesso ou chave de API**.

Links do GitHub servem para pessoas acharem o projeto. Não contar com eles para ganhar posição.

## 11. Divulgação: só o usuário executa

Nenhum agente publica, cria conta, envia formulário ou manda mensagem.

**Antes**
- [ ] Escolher nome e domínio; consultar o INPI.
- [ ] Pedir a revisão de um advogado nas páginas 2 a 10.
- [ ] Testar as ferramentas com cinco pessoas, ao menos duas com um defeito real.
- [ ] Criar o repositório público e conferir que não há chave nem dado pessoal no histórico.

**Lançamento**
- [ ] Publicar o site e verificar o domínio no Search Console por DNS, sem script.
- [ ] Enviar `sitemap-index.xml` e inspecionar `/` e as três ferramentas.
- [ ] Preencher descrição, site e tópicos do GitHub; criar a primeira versão.
- [ ] Publicar nas lojas com o mesmo nome e link para `/privacidade/` e `/sobre/`.
- [ ] No formulário de segurança dos dados da Google Play, declarar o que o ML Kit coleta, conforme a [lista do Google](https://developers.google.com/ml-kit/android-data-disclosure).
- [ ] Contar em perfil próprio por que o projeto existe, dizendo que é o autor.

**Depois, um canal por vez**
- [ ] Comunidades de tecnologia e código aberto do Brasil: mostrar o código e pedir crítica. Ler as regras de cada uma antes.
- [ ] Comunidades de consumidor: responder à dúvida inteira ali; só pôr o link se ajudar e for permitido, avisando da autoria.
- [ ] Procons, Defensorias, bibliotecas e projetos de extensão: oferecer as ferramentas como material gratuito, sem pedir troca de links.
- [ ] Imprensa de tecnologia e consumo: mandar uma demonstração curta, sem número inventado.
- [ ] Listas abertas de projetos (por exemplo, Expo e apps com dados locais): propor inclusão se o projeto cumprir os critérios.
- [ ] Datas úteis: semana da Black Friday, volta das festas e 15 de março, Dia do Consumidor.

Pedir avaliação só a quem usou, sem oferecer nada em troca e sem sugerir a nota.

**Texto-base, para adaptar:**
> Fiz um app grátis e de código aberto para guardar notas e garantias no celular. Não tem conta nem servidor. O site também tem três ferramentas para quem já está com um aparelho com defeito: calcular a garantia, contar o prazo do conserto e montar a mensagem para a loja. Críticas e correções são bem-vindas: {SITE}

## 12. Pendências

1. Nome, domínio e marca definitivos.
2. Revisão jurídica, sobretudo do marco inicial dos 30 dias e da soma das garantias.
3. Fonte oficial para garantia de produto recebido de presente.
4. Lista por estado da consulta de nota pelo CPF.
5. Volume de busca e concorrência real no Google Brasil.
6. Hospedagem com suporte a 301, 404 real e HTTPS no domínio próprio.

## 13. Documentação técnica consultada

- Dados estruturados aceitos: https://developers.google.com/search/docs/appearance/structured-data/search-gallery
- Fim do resultado de FAQ e outras mudanças: https://developers.google.com/search/updates
- App: https://developers.google.com/search/docs/appearance/structured-data/software-app
- Avaliações: https://developers.google.com/search/docs/appearance/structured-data/review-snippet
- Artigo: https://developers.google.com/search/docs/appearance/structured-data/article
- Trilha: https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
- Nome do site: https://developers.google.com/search/docs/appearance/site-names
- Conteúdo útil: https://developers.google.com/search/docs/fundamentals/creating-helpful-content
- Conteúdo com IA: https://developers.google.com/search/docs/fundamentals/using-gen-ai-content
- Recursos de IA na Busca: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Políticas de spam: https://developers.google.com/search/docs/essentials/spam-policies
- Títulos: https://developers.google.com/search/docs/appearance/title-link
- Sitemaps: https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap
- Canonical: https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls
- Core Web Vitals: https://developers.google.com/search/docs/appearance/core-web-vitals e https://web.dev/articles/vitals
- Astro, sitemap: https://docs.astro.build/en/guides/integrations-guide/sitemap/
- Astro, configuração: https://docs.astro.build/en/reference/configuration-reference/
- Astro, coleções: https://docs.astro.build/en/guides/content-collections/
- Astro, scripts: https://docs.astro.build/en/guides/client-side-scripts/
- Astro, fontes: https://docs.astro.build/en/guides/fonts/
- Tópicos do GitHub: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/classifying-your-repository-with-topics
