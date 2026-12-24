# Arquitetura

App sem servidor: os dados ficam no aparelho e a única chamada de rede do nosso código é a consulta de nota, opcional, com a chave da própria pessoa. No Android, o `expo-camera` usa o ML Kit para ler códigos e digitalizar documentos: a imagem fica no aparelho, mas a biblioteca envia ao Google [dados técnicos de uso](https://developers.google.com/ml-kit/android-data-disclosure). O site é estático e usa as mesmas contas do app.

## Pacotes

| Pacote | O que tem | Pode importar |
|---|---|---|
| `packages/core` | Regras, tipos, casos de uso e portos (interfaces) | nada |
| `packages/providers` | Infosimples, FiscalAPI e NFParse atrás de `ProvedorNota` | `core`, `fast-xml-parser` |
| `packages/marca` | Nome, domínio, identificador (`marca.json`) e tokens de design | nada |
| `apps/mobile` | App Expo | todos os pacotes |
| `apps/site` | Site Astro | `core` e `marca` |

Os pacotes exportam o TypeScript direto, sem etapa de build. `pnpm check:arch` recusa importação na direção errada, inclusive entre as camadas do app.

## Trocar nome, domínio ou identificador

Edite `packages/marca/src/marca.json`, rode `pnpm --filter @app/site imagens` e atualize a primeira linha do `README.md`. O escopo `@app/` é neutro para não mudar junto. Enquanto `provisorio` for `true`, o site inteiro sai com `noindex`. O domínio `.invalid` é reservado e nunca leva ao site de outra pessoa. A ordem completa para publicar está em [PUBLICAR.md](PUBLICAR.md).

## Camadas do app (`apps/mobile/src`)

| Pasta | Papel |
|---|---|
| `app/` | Rotas do expo-router. Só leem o parâmetro e desenham uma tela |
| `telas/<tela>/` | Uma tela por pasta. Uma tela não importa outra |
| `recursos/` | Função usada por mais de uma tela ou que precisa de módulo nativo |
| `componentes/` | Peças visuais sem regra de negócio |
| `servicos/` | `useServicos`, `useCompras`, `useProduto`, `useRascunho`, `useHoje` |
| `infra/` | Portos com banco, arquivos, avisos e armazenamento seguro |
| `composicao/` | Único lugar que escolhe a implementação de cada porto |
| `tema/`, `navegacao/`, `testes/` | Tokens, endereços do app e serviços falsos |

Gravar por `useServicos().compras` já atualiza as telas e refaz os avisos. Nenhuma tela chama isso à parte.

- `rascunho.alertas` leva os alertas da consulta (e o de nota fictícia do QR) até a tela de conferência.
- `guardarRascunhoComoCompra` usa `compras.guardarDoRascunho`: grava a compra e apaga o rascunho na mesma transação. Nunca faça isso em duas gravações.
- Para desistir ou trocar de rascunho, use `descartarRascunho(servicos)`: apaga também os arquivos dele, menos os que uma compra cita.
- Na abertura, `arrumarNaAbertura` tira o rascunho que já virou compra e chama `anexos.limparSobras`, que apaga anexo sem dono e cópia temporária antiga. Se o banco não puder ser lido, nada é apagado.
- `anexos.soltar(arquivo)` apaga a cópia temporária depois de guardar. Arquivo fora da pasta temporária do app fica.
- `agenda.agendados()` devolve, por id, o título e o instante. Se um dos dois mudou (nome do produto ou fuso), `agendar` recebe o mesmo id e substitui o aviso. O conteúdo do aviso leva `{ tipo, produtoId, instante }`.
- O registro de avisos guarda o instante e a entrega: `prevista`, `confirmada` ou `sem-permissao`. Sair da fila não prova que o aviso apareceu, então `agenda.mostrados(vencidos)` responde só com o que é certo. O que venceu sem prova sai de novo, uma única vez.
- `agenda.permissao()` devolve `nao-pedida` no Android enquanto o sistema ainda deixa pedir.
- `Tela` cuida da área segura, do teclado e faz o rodapé rolar quando ele passa de 40% da altura.

## Regras do domínio

- **Data** é `DataCivil` ("AAAA-MM-DD"), sem hora nem fuso. Só `momentoLocal` olha o relógio.
- **Meses**: se o dia não existe no mês final, vale o dia seguinte (Código Civil, art. 132, § 3º). 31/01 mais 1 mês é 01/03.
- **Último dia** da garantia conta como coberto: faltam 0 dias.
- **Dinheiro** é inteiro, em centavos. Valor ausente é `null`, nunca zero.
- **Chave da nota** tem 44 posições e pode ter letras no CNPJ (Nota Técnica Conjunta 2025.001). Nunca apague letras.
- **Avisos**: 45, 30 e 10 dias antes, às 10h. Se um marco já passou, sai um único aviso imediato. O sistema recebe no máximo 50 por vez.
- **Conserto**: a conta mostra datas e exceções. Nenhum texto afirma que a pessoa tem um direito.

## Erros

- Falha esperada volta em `Resultado<T, E>`.
- Portos só lançam `ErroPorto`, com `codigo`. A mensagem é técnica e não vai para a tela.
- Provedor devolve `ErroProvedor`. O código do app nunca repete uma consulta sozinho, porque pode haver cobrança. No Android, a camada de rede (OkHttp) repete por padrão; `apps/mobile/plugins/redeAndroid.ts` desliga isso. Falta conferir em build nativo e em aparelho.
- Conexão que cai depois do envio volta como `sem-internet` com `foiCobrada` nulo: a tela diz que não sabemos se houve cobrança.
- Os três provedores passam por `comum/conferencia.ts`: se o CNPJ ou o mês da resposta não bate com a chave pedida, a nota leva o alerta `dados-divergentes`. Ela não é descartada, porque pode ter sido paga.
- A consulta à Sefaz (`packages/providers/src/sefaz/`) não é um provedor: não tem chave nem custo e fica fora de `IDS_PROVEDORES`. Se a página traz a chave de outra nota, a resposta é descartada. Tudo a partir do bloco "Consumidor" é cortado antes da leitura. Se o endereço do QR é recusado, ela tenta a chave uma vez, porque não há cobrança.
- Só endereço de QR Code em site `.gov.br` vai para a NFParse. Outro endereço é recusado antes da rede.
- Chave de provedor, chave da nota e resposta nunca vão para log. `console` é proibido pelo lint.

## Comandos

| Comando | O que faz |
|---|---|
| `pnpm check` | Formatação, lint, tamanho, arquitetura, tipos e testes |
| `pnpm build:site` | Gera o site em `apps/site/dist` |
| `pnpm check:site` | Confere o site gerado: links, metadados, sitemap e tamanho |
| `pnpm --filter @app/site imagens` | Refaz logo, imagem social e ícones a partir da marca |
| `pnpm export:mobile` | Gera o pacote JavaScript de iOS e Android. Não compila o app nativo |
| `pnpm --filter @app/mobile start` | Abre o app no Expo Go |

Nenhum arquivo de código escrito à mão passa de 350 linhas (`pnpm check:lines`).

## Contratos e módulos

Estes arquivos ligam os módulos. Quem precisar mudar um deles relata a necessidade em vez de editar:

- raiz: `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `scripts/` (menos `verificar-site*.mjs`)
- `packages/core/` e `packages/marca/`
- `packages/providers/src/`: `contrato.ts`, `registro.ts`, `index.ts`, `http/`, `comum/`
- `apps/mobile/`: `package.json`, `tsconfig.json`, `jest.config.js`, `plugins/` e, em `src/`, `app/`, `componentes/`, `composicao/`, `navegacao/`, `servicos/`, `tema/`, `testes/`, `infra/sistema.ts`, `recursos/compartilhar/`
- `apps/site/`: `package.json`, `tsconfig.json`, `astro.config.ts` e, em `src/`, `content.config.ts`, `estilos/`, `layouts/`, `lib/` (menos `imagens.ts`), `componentes/*.astro`, `pages/404.astro`, `pages/robots.txt.ts`

| Módulo | Caminhos exclusivos |
|---|---|
| `provedor-infosimples` | `packages/providers/src/infosimples/` |
| `provedor-fiscalapi` | `packages/providers/src/fiscalapi/` |
| `provedor-nfparse` | `packages/providers/src/nfparse/` |
| `consulta-sefaz` | `packages/providers/src/sefaz/` |
| `app-infra` | `apps/mobile/src/infra/{banco,anexos,notificacoes,cofre}/`, `recursos/avisos/` |
| `app-captura` | `telas/{mostrarNota,receber}/`, `recursos/{leitor,arquivos}/` |
| `app-cadastro` | `telas/{consultarNota,conferirCompra,preencherAMao,prazo}/`, `recursos/cadastro/` |
| `app-acompanhar` | `telas/{compras,lembrete,produto,editarProduto}/`, `recursos/nota/` |
| `app-defeito` | `telas/defeito/`, `recursos/defeito/` |
| `app-ajustes` | `telas/{ajustes,provedores,avisos,dados,sobre}/`, `recursos/backup/` |
| `site-inicio` | `apps/site/src/pages/index.astro`, `src/componentes/inicio/`, `src/lib/imagens.ts`, `public/`, `apps/mobile/assets/`, `apps/mobile/app.config.ts` |
| `site-ferramentas` | três páginas de ferramenta em `apps/site/src/pages/`, `src/ferramentas/` |
| `site-guias` | `apps/site/src/content/guias/`, `src/pages/{[guia],sobre,privacidade}.astro`, `src/componentes/guia/` |
| `docs-e-ci` | `README.md`, `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/`, `scripts/verificar-site*.mjs` |

## Fontes das regras fiscais

Lidas em 24/12/2026:

- CNPJ com letras: [Perguntas e respostas da Receita Federal](https://www.gov.br/receitafederal/pt-br/centrais-de-conteudo/publicacoes/perguntas-e-respostas/cnpj/cnpj-alfanumerico.pdf)
- Chave de 44 posições: Nota Técnica Conjunta 2025.001 v1.00, em [cópia de terceiro](https://www.reformatributaria.com/wp-content/uploads/2025/05/CNPJ-alfanumerico.pdf)
- QR Code da NFC-e: Nota Técnica 2025.001 v1.02, em [cópia de terceiro](https://inventti.com.br/wp-content/uploads/2025/09/NT2025.001_v1.02-NFCe_qrCode_v3.pdf). Há uma versão 1.03, não lida
- Não verificado: as cópias oficiais no [portal da NF-e](https://www.nfe.fazenda.gov.br/portal/principal.aspx), que não abriu
