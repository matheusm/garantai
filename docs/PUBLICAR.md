# O que falta para publicar

São os passos que só o dono do projeto pode fazer, na ordem. Custos e exigências foram lidos nos sites oficiais em **24/12/2026**. Confira de novo no dia.

## 1. Nome, domínio e identificador

- [x] Escolher o nome: **Garantaí**. Em 24/12/2026, não achamos marca igual ou parecida na busca do [INPI](https://busca.inpi.gov.br/pePI/) nem app com esse nome nas duas lojas. A busca não garante o registro.
- [ ] Escolher o título das lojas. A App Store aceita [de 2 a 30 caracteres][apple-info].
- [ ] Registrar um domínio próprio. Preço do `.br`: não verificado; veja no [Registro.br](https://registro.br/).
- [ ] Definir o identificador, como `br.com.seudominio.app`. Ele é definitivo: a Apple [não deixa trocar depois do primeiro envio][apple-info], e no Google Play ele é [único e permanente][play-pacote].
- [ ] Preencher domínio e identificador em `packages/marca/src/marca.json`, menos `provisorio` e os links das lojas. Depois, rodar `pnpm --filter @app/site imagens` e atualizar o `README.md`.

## 2. Revisão jurídica

- [ ] Pedir a um advogado que leia os guias e as ferramentas do site, a política de privacidade e estes textos do app: contagem do conserto, exceções, mensagens prontas e garantia vencida.
- [ ] Conferir em especial a soma da garantia legal com a contratual e o início dos 30 dias.

## 3. Provedores de consulta

Os três são opcionais. Nenhum foi testado com chave real.

- [ ] Perguntar por escrito a cada um se a pessoa pode usar a própria chave em um app de terceiros. Na NFParse, não encontramos termos nem política de privacidade.
- [ ] Testar com chave e nota suas: chave certa, chave errada, nota encontrada e não encontrada. Anotar o que foi cobrado. Preços e dúvidas abertas: [Infosimples](providers/infosimples.md), [FiscalAPI](providers/fiscalapi.md) e [NFParse](providers/nfparse.md).
- [ ] No Android, em build próprio, derrubar a conexão no meio da consulta e conferir em um servidor de teste que chegou **um** pedido só. O Expo Go não prova isso.
- [ ] Tirar do app o provedor que não autorizar ou não funcionar. Só depois do teste, retirar o aviso de "não testado".

Nunca coloque chave, nota ou resposta real no repositório.

## 4. Repositório e GitHub Actions

- [x] Criar o [repositório público](https://github.com/matheusm/garantai), sem chave, nota nem dado pessoal nos arquivos.
- [x] Preencher `repositorio` em `marca.json`. É ele que dá o canal de contato do site e o link do app.
- [ ] Ligar **Private vulnerability reporting** em [Settings, Advanced Security][gh-relato]. Sem isso, o botão citado no `SECURITY.md` não aparece.
- [ ] Ver o fluxo **Verificar** passar. Depois, rodar **App nativo** à mão, na aba Actions. Nenhum dos dois rodou até hoje. Em repositório público, os executores padrão são [gratuitos][gh-custo].
- [ ] Trocar o aviso "nunca executado" dos dois arquivos pela data e pelo resultado.

## 5. Site e Search Console

- [ ] Escolher a hospedagem. O site é estático: publique a pasta `apps/site/dist`, na raiz do domínio e com HTTPS. Não ligue contador de visitas nem script da hospedagem; a política diz que não há.
- [ ] Mudar `provisorio` para `false`. Isso libera o site para o Google e mostra no app o link da política. Rodar `pnpm check`, `pnpm build:site` e `pnpm check:site` antes de publicar.
- [ ] Abrir o site no ar e usar as três ferramentas, no celular e no computador.
- [ ] No Search Console, criar a propriedade do domínio e confirmar com um [registro no DNS][sc-dns], que precisa continuar lá. Enviar `sitemap-index.xml`.

O restante da lista está no [plano de SEO](seo-plan.md#11-divulgação-só-o-usuário-executa).

## 6. Lojas

### Contas

| | Apple | Google |
|---|---|---|
| Custo | [US$ 99 por ano][apple-conta], em moeda local onde houver | [US$ 25, uma vez][play-conta] |
| Exige | Maioridade e autenticação em dois fatores | 18 anos, documento e cartão no seu nome; conta pessoal também confirma um [aparelho Android][play-conta] |
| Atenção | Em conta individual, seu [nome legal aparece como vendedor][apple-conta] | Conta pessoal criada depois de 13/11/2023 precisa de teste fechado com [12 pessoas por 14 dias seguidos][play-teste] |

### Build

- [ ] Usar Xcode 26.4 ou mais novo, [exigido pelo Expo 58][expo-versoes], e CocoaPods. A Apple pede [Xcode 26 e SDK do iOS 26][apple-sdk]; o Google, [Android 16 (API 36)][play-api], que já é o alvo do Expo 58.
- [ ] Escolher como gerar as versões assinadas: na própria máquina ou no serviço do Expo, que exige conta e tem [cota grátis][expo-preco]. O projeto ainda não tem `eas.json` nem assinatura configurada.
- [ ] Guardar as chaves de assinatura fora do repositório, com cópia.
- [ ] Na conta Apple, registrar o identificador, o da extensão (`.compartilhar`) e o App Group (`group.` + identificador).
- [ ] Testar a versão final, não só a de desenvolvimento, em iPhone e Android físicos, com o [roteiro mínimo](research/expo-58.md#roteiro-mínimo-em-aparelho-nas-duas-plataformas).

### Envio

- [ ] Preparar capturas reais com dados fictícios, descrição, página de suporte (`/sobre/`) e política (`/privacidade/`). As duas lojas pedem [política no app e na ficha][apple-regras], e o Google pede também [um contato e quem publica][play-politica].
- [ ] **Apple, privacidade:** responder às [etiquetas][apple-privacidade] contando o que os provedores de consulta recebem.
- [ ] **Google, segurança dos dados:** o formulário é [obrigatório e inclui bibliotecas][play-dados]. Declarar o que o [ML Kit envia][mlkit]. Essa página não cita o scanner de documentos; confira antes de responder.
- [ ] Responder à classificação indicativa nas duas lojas e, no Google, a [público-alvo, anúncios e acesso ao app][play-conteudo].
- [ ] Na nota para a revisão, explicar que não há login, que a consulta é opcional e usa chave da própria pessoa, e que dá para testar tudo preenchendo à mão.
- [ ] Depois da aprovação, preencher `lojaIos` e `lojaAndroid` em `marca.json` e publicar o site de novo.

Vai distribuir o APK também fora do Google Play? A [verificação de desenvolvedor do Android][android-verificacao] começou no Brasil em 30/09/2026 para as lojas participantes e será ampliada em 2027.

[apple-info]: https://developer.apple.com/help/app-store-connect/reference/app-information/app-information/
[apple-conta]: https://developer.apple.com/support/enrollment/
[apple-sdk]: https://developer.apple.com/news/upcoming-requirements/
[apple-regras]: https://developer.apple.com/app-store/review/guidelines/#data-collection-and-storage
[apple-privacidade]: https://developer.apple.com/app-store/app-privacy-details/
[play-pacote]: https://support.google.com/googleplay/android-developer/answer/9859152?hl=pt-BR
[play-conta]: https://support.google.com/googleplay/android-developer/answer/6112435?hl=pt-BR
[play-teste]: https://support.google.com/googleplay/android-developer/answer/14151465?hl=pt-BR
[play-api]: https://support.google.com/googleplay/android-developer/answer/11926878?hl=pt-BR
[play-politica]: https://support.google.com/googleplay/android-developer/answer/10144311?hl=pt-BR
[play-dados]: https://support.google.com/googleplay/android-developer/answer/10787469?hl=pt-BR
[play-conteudo]: https://support.google.com/googleplay/android-developer/answer/9859455?hl=pt-BR
[mlkit]: https://developers.google.com/ml-kit/android-data-disclosure
[android-verificacao]: https://developer.android.com/developer-verification
[expo-versoes]: https://docs.expo.dev/versions/latest/
[expo-preco]: https://expo.dev/pricing
[gh-relato]: https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository
[gh-custo]: https://docs.github.com/en/billing/concepts/product-billing/github-actions
[sc-dns]: https://support.google.com/webmasters/answer/9008080?hl=pt-BR
