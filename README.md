# Garantaí

![Marca do Garantaí: uma etiqueta de preço em forma de sinal de conferido](docs/imagens/marca.png)

[![Verificar](https://github.com/matheusm/garantai/actions/workflows/verificar.yml/badge.svg)](https://github.com/matheusm/garantai/actions/workflows/verificar.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)
[![Contribuições são bem-vindas](https://img.shields.io/badge/contribui%C3%A7%C3%B5es-bem--vindas-brightgreen.svg)](CONTRIBUTING.md)

**App open source e grátis para guardar nota fiscal, controlar a garantia dos produtos e ser avisado antes de ela acabar.** Lê o QR Code do cupom (NFC-e) e o código de barras da nota (NF-e). Para iPhone e Android, sem conta e sem anúncio.

<p>
  <img src="docs/imagens/lista.png" width="240" alt="Tela Minhas compras: fone de ouvido com 58 dias para a garantia acabar">
  <img src="docs/imagens/prazo.png" width="240" alt="Tela Quanto tempo de garantia, com opções de 3, 12 e 24 meses">
  <img src="docs/imagens/defeito.png" width="240" alt="Tela Vamos acionar a garantia, com os passos e o botão Enviar para a assistência">
</p>

> **Em construção, e aceitando contribuições.** O app ainda não está nas lojas e o site não está publicado. As telas acima são do simulador do iPhone, com dados inventados. Falta testar em aparelho físico e no Android.

**In English:** Garantaí is a free, open-source warranty tracker and receipt keeper for Brazil. It is an Expo (React Native) app for iOS and Android plus an Astro website. It reads the QR code on Brazilian receipts (NFC-e), stores them on the device, reminds you before a warranty ends and helps you prepare a repair request. No account and no server of our own. Receipts from the state of Alagoas can be looked up directly on the public tax office (Sefaz) page; other lookups are optional and use your own API key. Under development; the interface and docs are in Portuguese. Contributions are welcome.

**Vá direto:** [ler nota fiscal pelo QR Code](docs/ler-nota-fiscal-pelo-qr-code.md) · [quais estados funcionam](docs/providers/sefaz-estados.md) · [rodar o projeto](#como-rodar-e-testar) · [contribuir](#como-ajudar) · [perguntas frequentes](#perguntas-frequentes)

## Deu defeito agora?

O site tem três ferramentas grátis, sem cadastro. O que você digita não sai do navegador. Enquanto ele não é publicado, elas só abrem [pelo código](#como-rodar-e-testar).

| Ferramenta | Para quê | Endereço no site |
|---|---|---|
| [Calculadora de garantia](apps/site/src/pages/calculadora-de-garantia.astro) | Ver até quando vai cada garantia | `/calculadora-de-garantia/` |
| [Prazo de conserto](apps/site/src/pages/conserto-mais-de-30-dias.astro) | Contar os dias e ver as exceções | `/conserto-mais-de-30-dias/` |
| [Mensagem pronta](apps/site/src/pages/mensagem-para-acionar-garantia.astro) | Escrever para a loja, a marca ou a assistência | `/mensagem-para-acionar-garantia/` |

## Baixar

Ainda não há versão para baixar. Para experimentar, [rode pelo código](#como-rodar-e-testar).

## O que faz e o que não faz

**Faz**

- Guarda foto, PDF ou XML da nota, com loja, produto, valor e número de série.
- Lê o QR Code ou o código de barras da nota pela câmera.
- Conta o prazo e agenda avisos 45, 30 e 10 dias antes do fim da garantia.
- Quando dá defeito, junta a nota e uma mensagem para você enviar e acompanha os dias de conserto.
- Exporta e restaura tudo em um arquivo ZIP de até 100 MB. Acima disso, exporta só os dados, sem os arquivos.

**Não faz**

- Não lê os dados de uma foto ou PDF sozinho. Sem consulta de nota, você preenche à mão.
- Não envia nada à loja por você. Ele abre o menu de compartilhar do celular.
- Não sincroniza entre aparelhos.
- Não diz se você tem direito a conserto, troca ou devolução.

## Privacidade

**Fica no aparelho:** compras, arquivos das notas e prazos. As chaves de provedor ficam no armazenamento seguro do sistema. O projeto não tem conta, servidor nem anúncio, e quem o mantém não recebe dados de uso.

**Pode sair do aparelho:**

- **Cópia do sistema.** Com o backup do Android ligado, o sistema pode copiar as compras e os prazos para a sua conta Google, sem as fotos e os arquivos das notas. No iPhone, os dados e os arquivos podem entrar no backup do iCloud ou do computador. Não conte só com isso para recuperar as notas: exporte uma cópia pelo app.
- **Consulta na Sefaz.** Só quando você pede, e só para cupom (NFC-e) de Alagoas. O endereço do QR Code ou o código da nota vai para o site da Sefaz do estado. O app descarta CPF, nome e endereço que a página mostra.
- **Consulta em um provedor.** Só quando você pede. O código ou o endereço do QR Code da nota e a sua chave vão para o provedor escolhido.
- **O que você compartilha ou exporta.** O ZIP não tem senha e não leva as chaves de provedor.
- **Dados técnicos da câmera, no Android.** O leitor de código e o scanner de documentos usam o ML Kit, do Google. A leitura acontece no aparelho, mas a biblioteca envia ao Google [dados técnicos de uso](https://developers.google.com/ml-kit/android-data-disclosure), como modelo do aparelho, versão do app, identificadores do aparelho ou da instalação e códigos de erro.

## Consulta direta na Sefaz

Para cupom (NFC-e) de **Alagoas**, o app busca loja, data, itens e valor na página pública que o QR Code abre. É grátis e não pede chave. Não é uma API oficial: se a página mudar ou passar a pedir captcha, a consulta falha e você preenche à mão. Foi testada com uma nota real, em 24/12/2026. Veja a [pesquisa](docs/providers/sefaz-al.md) e [como incluir outro estado](CONTRIBUTING.md#como-incluir-outro-estado).

## Provedores de consulta

Servem para os outros estados e para NF-e. São opcionais. Eles buscam loja, itens e valor da nota. Você contrata o serviço, usa a sua própria chave e paga direto à empresa. O código do app nunca consulta nem repete uma consulta sozinho. No Android, a repetição automática da camada de rede foi desligada, mas isso ainda não foi conferido em aparelho.

**Nenhuma das três integrações foi testada com chave real.** Elas podem falhar e gerar cobrança. As informações abaixo foram lidas em 24/12/2026 e podem mudar.

| Provedor | O que envia | Custo | Detalhes |
|---|---|---|---|
| [Infosimples](https://infosimples.com/consultas/precos/) | Código da nota | Cobra um mínimo por mês enquanto houver saldo. Nota não encontrada também é cobrada | [Pesquisa](docs/providers/infosimples.md) |
| [FiscalAPI](https://fiscalapi.com.br/precos/) | Código da nota. Em NF-e, ela o repassa à MeuDanfe | Pede plano pago. Repetir a consulta cobra de novo | [Pesquisa](docs/providers/fiscalapi.md) |
| [NFParse](https://nfparse.com.br/) | Endereço do QR Code, que pode trazer o CPF informado na compra | Plano grátis com limite por mês. Erro pode descontar do limite | [Pesquisa](docs/providers/nfparse.md) |

Nenhuma das três empresas confirmou, até agora, se aceita o uso da sua chave em um app de terceiro como este. Na NFParse, não achamos termos de uso nem política de privacidade.

## Como rodar e testar

Você precisa do Node 24.3 ou mais novo e do pnpm 10. Na pasta do projeto:

```sh
pnpm install
pnpm --filter @app/site dev        # site no navegador
pnpm --filter @app/mobile start    # app no Expo Go, com SDK 58
```

O Expo Go não recebe arquivos pelo menu Compartilhar. Isso exige compilar o app. Para iOS, o Expo SDK 58 pede Xcode 26.4 ou mais novo. Veja [o que cada caminho permite testar](docs/research/expo-58.md#5-como-validar-nesta-máquina).

```sh
pnpm check            # formatação, lint, arquitetura, tipos e testes
pnpm build:site       # gera o site
pnpm check:site       # confere links, títulos, sitemap e peso do site gerado
pnpm export:mobile    # gera o JavaScript do app, sem compilar a parte nativa
```

Os testes usam serviços e respostas simulados. O fluxo do GitHub que compila Android e iOS, [app-nativo.yml](.github/workflows/app-nativo.yml), **ainda não foi executado**.

## Estrutura

| Pasta | O que tem |
|---|---|
| `apps/mobile` | App Expo |
| `apps/site` | Site Astro |
| `packages/core` | Regras de garantia, prazo, nota e avisos, sem framework |
| `packages/providers` | Consulta de nota nos três provedores |
| `packages/marca` | Nome, domínio, links e cores |

Leia a [arquitetura](docs/ARCHITECTURE.md) antes de mexer no código. Quem mantém o projeto encontra em [PUBLICAR.md](docs/PUBLICAR.md) o que falta para o lançamento. Para incluir outro serviço de consulta, siga [Como criar um provedor](CONTRIBUTING.md#como-criar-um-provedor).

## Perguntas frequentes

### Existe app open source para guardar nota fiscal e controlar garantia?

Sim, este. O código é aberto, com licença MIT. Ele ainda não está nas lojas: por enquanto, você precisa rodar pelo código.

### Como ler os dados de uma nota fiscal pelo QR Code?

O QR Code do cupom traz a chave de acesso e abre a página da Sefaz do estado. A chave sozinha dá estado, mês, CNPJ e tipo da nota. Loja, itens e valor dependem dessa página ou de um serviço pago. O passo a passo está em [Como ler nota fiscal pelo QR Code](docs/ler-nota-fiscal-pelo-qr-code.md).

### A Sefaz tem API para consultar nota pela chave de acesso?

Não encontramos API oficial aberta ao público que faça isso. Em Alagoas, a página pública do QR Code pode ser lida sem captcha. Veja a [situação de cada estado](docs/providers/sefaz-estados.md).

### A nota fiscal mostra o prazo de garantia?

Não há um campo próprio para isso. Algumas lojas escrevem o prazo no texto livre. Procure no manual ou no certificado do produto. O app pergunta o prazo e faz a conta.

### Meus dados vão para algum servidor?

O projeto não tem servidor. As notas ficam no aparelho. As exceções, como a consulta que você pede, estão em [Privacidade](#privacidade).

## Como ajudar

**Este projeto é aberto e aceita contribuições de qualquer pessoa**, inclusive de quem não programa. O que mais ajuda agora:

- **Testar uma nota sua, do seu estado.** RS, PR, PE, MS e AM são os mais promissores. Conte só o resultado no modelo [Testei no meu estado](https://github.com/matheusm/garantai/issues/new?template=testei-no-meu-estado.yml).
- **Testar no Android** ou em um iPhone físico.
- **Revisar os textos sobre direito do consumidor**, com fonte oficial.
- **Escrever código ou texto.** Comece pelo [CONTRIBUTING.md](CONTRIBUTING.md) e pelas [issues para começar](https://github.com/matheusm/garantai/issues?q=is%3Aissue+is%3Aopen+label%3A%22good+first+issue%22).

Achou uma falha de segurança? Siga o [SECURITY.md](SECURITY.md) e não abra um relato público.

Tudo o que você escreve em uma issue é público. **Não publique nota, QR Code, CPF, chave de acesso ou chave de API.**

## Aviso jurídico e licença

O conteúdo é informação geral, não consultoria jurídica. As datas são contas feitas com o que você informou, e o resultado depende do seu caso. Nenhum advogado revisou os textos até agora. Em caso de dúvida, procure o Procon, a Defensoria Pública ou um advogado.

O código usa a [licença MIT](LICENSE). A fonte Archivo usa a [SIL Open Font License 1.1](apps/site/public/licencas/archivo-OFL.txt).
