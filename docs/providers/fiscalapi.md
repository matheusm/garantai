# FiscalAPI (fiscalapi.com.br)

Referência para escrever o adaptador. Todas as páginas foram lidas em **24/12/2026**.

O que foi testado: só uma chamada sem chave de API, que devolveu 403 como documentado. Nenhuma consulta com chave foi feita, nem de homologação. Tudo o mais aqui é o que a empresa publica, não comportamento observado.

## Resumo para o adaptador

| Item | Valor | Fonte |
| --- | --- | --- |
| URL base | `https://api.fiscalapi.com.br` | [OpenAPI][openapi] (`servers`) |
| Autenticação | cabeçalho `X-API-Key` | [Autenticação][auth] |
| NFC-e (modelo 65), nota completa | `POST /api/consultar-nfce` | [NFC-e][nfce] |
| NFC-e, só a situação | `POST /api/consultar-nfce-situacao` | [Situação][situacao] |
| NF-e (modelo 55), só com a chave da nota | `POST /api/consultar-nfe-xml-sem-certificado` | [NF-e sem certificado][nfe-sem] |
| Entrada | só a chave de 44 posições; a URL do QR não é aceita | [NFC-e][nfce], [QR Code][qr] |
| Certificado digital | não precisa nas três rotas acima | [NFC-e][nfce], [NF-e sem certificado][nfe-sem] |
| Tempo máximo | a API encerra em 95 s; use pelo menos 100 s no cliente | [NFC-e][nfce] |
| Custo mínimo com dado real | plano a partir de R$ 50/mês | [Planos e limites][planos] |
| Teste sem custo | chave `fapi_test_...`, mesma URL, dados fictícios | [Homologação][homolog] |

Pontos que afetam o produto:

1. **O uso pessoal sai caro.** As consultas grátis só valem no painel. Pela API, dado real pede plano ou créditos extras. ([Planos e limites][planos])
2. **NFC-e e NF-e têm contratos diferentes.** A NFC-e volta em JSON pronto. A NF-e volta como XML dentro de `resultados[0].xml`.
3. **As regras de cobrança também mudam.** NFC-e não encontrada não cobra. NF-e não encontrada **cobra**, se a chave da nota for válida.
4. **A documentação manda não expor a chave de API no frontend**, e os termos não tratam do nosso caso. Veja [Termos](#termos-e-uso-em-app-de-terceiros).

## Identidade: não confundir

- A empresa deste documento é a `fiscalapi.com.br`, brasileira, CNPJ 68.178.106/0001-13. ([Termos][termos], rodapé)
- `fiscalapi.com` é outro produto, de faturamento CFDI 4.0 no México. (<https://fiscalapi.com/>)
- No npm e no GitHub, os nomes oficiais da brasileira levam `-br`: pacote `fiscalapi-br`, organização `fiscalapi-br`. ([SDKs][sdks])

## Fontes técnicas

- OpenAPI 3.1: <https://docs.fiscalapi.com.br/openapi.json>
- Documentação inteira em texto: <https://docs.fiscalapi.com.br/llms-full.txt>
- SDK Node, licença MIT: <https://github.com/fiscalapi-br/fiscalapi-node>. O README diz que **ainda não há método para NFC-e nem para NF-e sem certificado**. O adaptador deve chamar a rota REST direto.

## Autenticação

- Chave de produção no formato `fapi_...`; de homologação, `fapi_test_...`. ([Autenticação][auth], [Homologação][homolog])
- A chave inteira aparece uma única vez, na criação. ([Autenticação][auth])
- Uma conta pode ter várias chaves com nome e revogar uma sem afetar as outras. Vale sugerir uma chave só para o app. ([Autenticação][auth])
- Saldo e limite por minuto são da conta, não da chave. ([Autenticação][auth])
- Chave ausente, inválida ou revogada: `403`, `title: "API_KEY_ERROR"`. Não é `401`. ([Autenticação][auth])

Resposta real a um `POST /api/consultar-nfce` sem chave, em 24/12/2026 (a resposta também trouxe os cabeçalhos `x-request-id` e `x-fiscalapi-ambiente: producao`):

```json
{"type":"urn:fiscalapi:error:api_key_error","title":"API_KEY_ERROR","status":403,"detail":"API key missing","instance":"https://api.fiscalapi.com.br/api/consultar-nfce","request_id":"","timestamp":"2026-12-24T03:57:23.382448+00:00","errors":null}
```

### Validar a chave sem gastar

`GET /api/saldo` não consome saldo, responde mesmo com saldo zerado e aceita até 60 chamadas por minuto. Serve para o botão "testar chave". ([Consultar saldo][saldo])

```json
{
  "consultas_restantes": 1500,
  "notas_restantes": 500,
  "creditos": {
    "plano": 97.5,
    "extras": 0.0,
    "guardados": 0.0,
    "disponivel": 97.5
  }
}
```

`creditos` pode vir `null`. Com chave de homologação, a resposta é de uma conta de teste fixa. `notas_restantes` se refere a XML de NF-e, não a NFC-e. ([Consultar saldo][saldo])

## NFC-e: `POST /api/consultar-nfce`

### Parâmetros

Corpo JSON, com `Content-Type: application/json`. ([NFC-e][nfce])

| Campo | Tipo | Obrigatório | Observação |
| --- | --- | --- | --- |
| `chave` | string | sim | 44 posições, modelo 65. Aceita CNPJ alfanumérico. Separadores são ignorados. |
| `xml_montado` | boolean | não | Padrão `false`. Não precisamos dele. |

Campo extra devolve `422`. **As fontes divergem:** a página aceita `xml_montado`, mas o [OpenAPI][openapi] só declara `chave`, com `additionalProperties: false`. Envie só `chave`.

### Da URL do QR Code para a chave

A API recebe só a chave, não o link. ([QR Code][qr])

- QR Code versões 2 e 3: a chave é o primeiro dado de `p=`, antes de `|`.
- Versão 1: parâmetro `chNFe=`.
- Formato: `[0-9]{6}[0-9A-Z]{12}[0-9]{26}`. O CNPJ dentro da chave pode ter letras.
- Posições 21 e 22: `65` é NFC-e, `55` é NF-e. `59` é CF-e do SAT, que a rota de NFC-e não atende.
- Posição 35 igual a `9`: emitida em contingência, pode ainda não ter sido transmitida.
- A própria empresa recomenda não abrir o link do QR: extraia a chave e descarte o resto.

O dígito verificador é módulo 11, com pesos de 2 a 9 da direita para a esquerda e valor do caractere igual ao código ASCII menos 48. Rodamos esse cálculo nas chaves de teste abaixo e todas passaram. ([QR Code][qr])

### Requisição, copiada da fonte

([NFC-e][nfce])

```bash
curl --max-time 100 -X POST "https://api.fiscalapi.com.br/api/consultar-nfce" \
  -H "X-API-Key: fapi_sua_chave_aqui" \
  -H "Content-Type: application/json" \
  -d '{"chave":"35261199999999000191650010000000011000000017"}'
```

### Resposta, copiada da fonte

Dados fictícios de homologação. ([NFC-e][nfce])

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "chave": "35261199999999000191650010000000011000000017",
  "status": "ok",
  "mensagem": "",
  "creditos_cobrados": 0,
  "situacao": {
    "codigo": "autorizada",
    "protocolo": "135265500286899",
    "autorizada_em": "2026-11-15T10:00:05-03:00",
    "cancelada_em": null,
    "conferida_em": "2026-11-15T10:00:50-03:00"
  },
  "nota": {
    "chave": "35261199999999000191650010000000011000000017",
    "numero": "1",
    "serie": "1",
    "emissao": "2026-11-15T10:00:00-03:00",
    "emitente": {
      "cnpj": "99999999000191",
      "razao_social": "EMPRESA DE HOMOLOGACAO 0191 LTDA",
      "inscricao_estadual": "109214267482",
      "endereco": "RUA DE HOMOLOGACAO, 100",
      "municipio": "SAO PAULO",
      "uf": "SP"
    },
    "consumidor": null,
    "itens": [
      {
        "codigo": "HOMOLOG-1",
        "descricao": "PRODUTO DE HOMOLOGACAO 1",
        "quantidade": 1.0,
        "unidade": "UN",
        "valor_unitario": 25.9,
        "valor_total": 25.9
      }
    ],
    "valor_total": 25.9,
    "desconto": null,
    "valor_pago": 25.9,
    "troco": 0.0,
    "tributos_aproximados": null,
    "pagamentos": [
      { "forma": "Dinheiro", "valor": 25.9 }
    ]
  },
  "xml": null,
  "tipo_xml": null
}
```

Nota não encontrada também volta com HTTP `200`: `status: "nao_encontrado"`, `mensagem: "Nota não encontrada."` e `situacao`, `nota`, `xml` e `tipo_xml` nulos. ([NFC-e][nfce])

### Valores de `status`

Decida por `status`, não por `mensagem`. ([NFC-e][nfce])

| `status` | Significado | Cobra |
| --- | --- | --- |
| `ok` | nota em `nota`, situação em `situacao`; inclui nota cancelada | sim |
| `nao_encontrado` | não existe, foi denegada, é antiga demais ou está em contingência não transmitida | não |
| `erro` | não deu para trazer agora; `situacao` pode vir preenchida | não |
| `uf_indisponivel` | nota completa não disponível no estado | não |

`situacao.codigo` pode ser `autorizada`, `cancelada`, `denegada` ou `desconhecida`. O [OpenAPI][openapi] lista também `nao_existe`.

### Mapa de campos

Tipos e obrigatoriedade conforme o [OpenAPI][openapi] (`NfceNotaOut`, `EmitenteOut`, `ItemOut`).

| Nosso campo | Campo na resposta | Tipo | Pode faltar? |
| --- | --- | --- | --- |
| `loja` | `nota.emitente.razao_social` | string | não. É a razão social; não há campo de nome fantasia |
| `cnpj` | `nota.emitente.cnpj` | string sem pontuação nos exemplos | não |
| data de emissão | `nota.emissao` | ISO 8601 com fuso | **sim, pode ser `null`** |
| `itens[].nome` | `nota.itens[].descricao` | string | não |
| `itens[].quantidade` | `nota.itens[].quantidade` | number | não |
| `itens[].valorUnitario` | `nota.itens[].valor_unitario` | number, em reais | não |
| `itens[].total` | `nota.itens[].valor_total` | number, em reais | não |
| `total` | `nota.valor_total` | number, "valor a pagar da nota" | não |

Úteis: `situacao.codigo` (avisar nota cancelada), `nota.desconto` e `nota.itens[].unidade`.

O CPF do consumidor vem mascarado. Não precisamos guardar `consumidor`. ([NFC-e][nfce])

### Estados e idade da nota

([NFC-e][nfce])

- **Nota completa, 24 UFs:** AL, AM, AP, BA, CE, DF, GO, MA, MG, MS, MT, PA, PB, PE, PI, PR, RJ, RN, RO, RS, SC, SE, SP, TO.
- **Só a situação:** AC, ES, RR. A nota completa volta `uf_indisponivel`, sem cobrança.
- **Idade:** em geral, últimos 6 meses. Em SC e PB, até 5 anos. A rota de situação cobre os últimos 6 meses.

A nota pode vir de uma leitura guardada pela FiscalAPI por até 180 dias; `situacao.conferida_em` diz quando a situação foi conferida. ([Termos][termos], 2.5)

## NF-e: `POST /api/consultar-nfe-xml-sem-certificado`

Corpo com **um único campo**, `chave`, modelo 55. Enviar `certificado` ou `senha` devolve `422`. ([NF-e sem certificado][nfe-sem])

Requisição, copiada da fonte:

```bash
curl -X POST "https://api.fiscalapi.com.br/api/consultar-nfe-xml-sem-certificado" \
  -H "X-API-Key: fapi_sua_chave_aqui" \
  -H "Content-Type: application/json" \
  -d '{"chave":"35261199999999000191550010000000011000000014"}'
```

Resposta, copiada da fonte (o XML está abreviado lá):

```json
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "total": 1,
  "com_dado": 1,
  "creditos_cobrados": 3,
  "resultados": [
    {
      "chave": "35261199999999000191550010000000011000000014",
      "status": "ok",
      "mensagem": "Nota encontrada.",
      "xml": "<nfeProc versao=\"4.00\" ...>...</nfeProc>",
      "assinado": false,
      "tipo_xml": "leitura"
    }
  ]
}
```

- `status`: `ok`, `nao_encontrado` ou `erro`.
- A raiz do XML pode ser `nfeProc` ou `NFe`, e a ordem dos campos não é garantida.
- O XML não traz a situação atual da nota, como um cancelamento. ([Termos][termos], 7)
- UFs e idade máxima da nota nesta rota: **não verificado**. A [página da rota][nfe-sem] e a [página do produto](https://fiscalapi.com.br/xml-nfe-sem-certificado/) não informam.

### Mapa de campos do XML

**Não verificado na FiscalAPI:** ela não publica um XML completo de exemplo. Os caminhos abaixo são os do leiaute nacional da NF-e 4.00, escritos de memória. A fonte oficial (<https://www.nfe.fazenda.gov.br/portal/principal.aspx>) respondeu com redirecionamento e o leiaute não foi lido. Confirme com o XML de homologação antes de publicar o adaptador.

| Nosso campo | Caminho a partir de `infNFe` |
| --- | --- |
| `loja` | `emit/xNome` (ou `emit/xFant`, se houver) |
| `cnpj` | `emit/CNPJ` (emitente pode ter `CPF`) |
| data de emissão | `ide/dhEmi` |
| `itens[].nome` | `det[]/prod/xProd` |
| `itens[].quantidade` | `det[]/prod/qCom` |
| `itens[].valorUnitario` | `det[]/prod/vUnCom` |
| `itens[].total` | `det[]/prod/vProd` |
| `total` | `total/ICMSTot/vNF` |

### Rota com certificado: não usar

`POST /api/consultar-nfe-xml` exige certificado A1 e senha. Quando o titular é o destinatário, o padrão registra eventos de manifestação na SEFAZ em nome dele, que a FiscalAPI não pode desfazer. Não serve para este app. ([Termos][termos], 2.1)

## Erros

Os erros abaixo não são cobrados. ([Tratamento de erros][erros], [NFC-e][nfce], [NF-e sem certificado][nfe-sem])

| HTTP | Código | O que fazer no app |
| --- | --- | --- |
| 400 | `PARAMETRO_AUSENTE`, `CHAVE_INVALIDA` | pedir para conferir a chave; não repetir |
| 402 | `LIMITE_ATINGIDO` | saldo não cobre, ou conta sem plano (`motivo: "SEM_PLANO"`); não repetir |
| 403 | `API_KEY_ERROR` | chave de API ausente, inválida ou revogada |
| 403 | `ACESSO_NEGADO`, `IP_NAO_PERMITIDO`, `PRODUTO_NAO_LIBERADO`, `ROTA_SEM_HOMOLOGACAO` | não dizer que a chave é inválida |
| 409 | `TERMS_UPDATE_REQUIRED` | aceitar os novos termos no painel deles |
| 422 | sem código; `detail` é uma lista, em inglês | erro nosso no corpo da requisição |
| 429 | `RATE_LIMIT_EXCEEDED`, `CONSULTAS_SIMULTANEAS`, `LIMITE_FALHAS_DIARIO` | esperar o `Retry-After` |
| 500 | `type` termina em `internal_error`; `title` varia | tentar mais uma vez |
| 502, 503 | vários; `FEATURE_UNDER_REVIEW` (503) nas rotas de nota | repetir com intervalo crescente |
| 504 | `TIMEOUT` | repetir com intervalo crescente |

São três formatos de corpo. ([Tratamento de erros][erros])

1. `application/problem+json`: código em `title`, mensagem em `detail`.
2. `application/json`: código em `error`, mensagem em `message`. Sempre no `504`; às vezes no `429`.
3. Validação `422`: `detail` é uma lista, sem código.

Leitura recomendada pela fonte:

```javascript
const body = await response.json();
const codigo = body.title ?? body.error; // ex.: "PARAMETRO_AUSENTE"; no 422 não há código
const mensagem = typeof body.detail === "string" ? body.detail : body.message;
```

`request_id` pode vir vazio; nesse caso, use o cabeçalho `X-Request-ID`. ([Tratamento de erros][erros])

## Limites e tempo de resposta

| Item | NFC-e | NF-e sem certificado |
| --- | --- | --- |
| Notas por requisição | 1 | 1 |
| Por minuto, por conta | 30, em qualquer plano | 20 Starter, 60 Pro, 120 Enterprise |
| Em andamento, por conta | 6 | 10 |
| Tempo publicado | poucos segundos; até 60 s em alguns estados | alguns segundos; na hora se já consultada |
| Encerramento pela API | 95 s (`504`) | 95 s (`504`) |

Fontes: [NFC-e][nfce], [NF-e sem certificado][nfe-sem]. Homologação: 30 por minuto por conta ([Homologação][homolog]). Conta sem plano: 5 por minuto ([Planos e limites][planos]).

`GET /api/status/disponibilidade` é público e sem chave. Em 24/12/2026 às 03:57 UTC, trazia `nfce` como `funcionando`, com `tempo_mediano_ms: 100`, sem separar por UF. O valor não distingue nota nova de nota guardada, então não o trate como tempo típico. (<https://api.fiscalapi.com.br/api/status/disponibilidade>)

Não há garantia de nível de serviço. ([Termos][termos], 6)

## Preço, lido em 24/12/2026

Fontes: [Preços][precos] e [Planos e limites][planos] (atualizada em 18/12/2026).

| Plano | Mensalidade | NFC-e completa | NFC-e situação | NF-e sem certificado |
| --- | --- | --- | --- | --- |
| Starter | R$ 50 | R$ 0,20 | R$ 0,04 | R$ 0,30 (R$ 0,36 com extras) |
| Pro | R$ 130 | R$ 0,13 | R$ 0,025 | R$ 0,195 (R$ 0,255 com extras) |
| Enterprise | R$ 250 | R$ 0,07 | R$ 0,01 | R$ 0,05 (R$ 0,05 com extras) |

- A mensalidade vira créditos: 1 crédito vale R$ 1.
- Créditos extras: a partir de R$ 20, só para quem tem plano ativo. Não vencem e continuam valendo depois que o plano acaba. ([Planos e limites][planos]; [Termos][termos], 3)
- O preço da NFC-e com créditos extras não está publicado; aparece no painel e no campo `preco` do erro `402`. ([Planos e limites][planos])
- Conta que nunca assinou tem 10 consultas grátis por mês **só no painel**. Elas incluem a situação da NFC-e, não a nota completa nem a NF-e sem certificado. ([Planos e limites][planos])
- No cartão, o plano renova sozinho até o cancelamento. ([Termos][termos], 3)

Quando a repetição cobra ([NFC-e][nfce], [NF-e sem certificado][nfe-sem]):

- Consultar de novo uma nota encontrada **cobra de novo**, nas duas rotas.
- NFC-e não encontrada: repetir devolve o mesmo resultado, sem cobrança, por 10 minutos (nota do mês atual ou anterior) ou 24 horas.
- NF-e não encontrada: a primeira consulta cobra; repetir não cobra por 1 hora ou 24 horas, pelo mesmo critério.

## Homologação

A chave de teste não pede plano, usa a mesma URL e nunca desconta créditos. É preciso ter conta. O cenário sai do CNPJ dentro da chave da nota. ([Homologação][homolog])

| Cenário | Chave NFC-e | Resultado |
| --- | --- | --- |
| 0001 | `35261199999999000191650010000000011000000017` | `ok`, 1 item |
| 0002 | `35261199999999000272650010000000011000000010` | `ok`, 3 itens, consumidor empresa |
| 0003 | `35261199999999000353650010000000011000000012` | `ok`, `cancelada` |
| 0004 | `35261199999999000434650010000000011000000015` | `nao_encontrado` |
| 0005 | `35261199999999000515650010000000011000000018` | `erro` |
| 0006 | `35261199999999000604650010000000011000000015` | `erro` |
| 0007 | `35261199999999000787650010000000011000000013` | igual ao 0001, em cerca de 20 s |
| 0008 | `35261199999999000868650010000000011000000016` | `402 LIMITE_ATINGIDO` |

Para NF-e, a chave `35261199999999000191550010000000011000000014` devolve um XML fictício com 1 item. A homologação não confere a cobertura por estado: `uf_indisponivel` precisa de teste com resposta simulada. ([Homologação][homolog])

## Termos e uso em app de terceiros

Vigência: 16/12/2026. ([Termos][termos]) Isto é um resumo de leitura, não parecer jurídico.

**Os termos não dizem nem que pode nem que não pode** usar a própria chave num app feito por outra pessoa. O que encontramos de relevante:

- Seção 4: proíbe "entrega ou cessão da chave de API a outra pessoa jurídica ou a terceiros não autorizados". No nosso desenho, a chave fica no aparelho e vai só para a FiscalAPI. Se isso conta como cessão, os termos não esclarecem.
- Seção 4: proíbe revender ou redistribuir os dados como banco de dados próprio ou produto concorrente.
- Seção 1: quem tem a conta responde por manter as credenciais em sigilo.
- Seção 2.5 (NFC-e) e 2.2 (NF-e sem certificado): quem consulta declara interesse legítimo na operação e base legal na LGPD para tratar os dados pessoais da nota.
- A [documentação][auth] diz: "Nunca exponha sua API Key no frontend ou em repositórios públicos. Use variáveis de ambiente no servidor." O guia de Node diz para não chamar a API do navegador, porque a chave daria acesso ao saldo a qualquer visitante (<https://docs.fiscalapi.com.br/docs/guias/node-lote>). Nada foi encontrado sobre app de celular em que cada pessoa usa a própria chave.

Pendência: pedir confirmação por escrito à FiscalAPI antes de anunciar a integração. Nenhum contato foi feito.

### Privacidade, para avisar no app

- Cada consulta fica registrada com conta, chave da nota, data e resultado, inclusive depois da exclusão da conta, já com identificador anonimizado. ([Privacidade][privacidade])
- A NFC-e lida fica 180 dias num armazenamento cifrado da FiscalAPI, compartilhado entre os clientes, com o CPF mascarado. ([Privacidade][privacidade])
- Na NF-e, ela guarda a chave e o arquivo XML, cifrado. O arquivo é compartilhado entre as contas que consultaram a mesma nota. ([Privacidade][privacidade])
- Na NF-e sem certificado, a rota que o app usa, a chave da nota vai também para a **MeuDanfe**, que devolve o XML. ([Privacidade][privacidade])
- Na NFC-e, em parte dos estados, um "provedor de conexão no Brasil" leva o pedido com a chave da nota. Se a página do estado não for cifrada, a resposta passa por ele com os dados do consumidor sem máscara. ([Privacidade][privacidade])

Relido em 24/12/2026, na versão da política atualizada em 23/12/2026.

Portanto, "os dados ficam no aparelho" deixa de ser verdade por completo quando a pessoa liga este provedor. A tela da chave precisa dizer isso.

## O que tratar de forma defensiva

Por falta de documentação, por divergência entre fontes ou por risco de cobrança:

1. **Corpo da requisição:** enviar só `chave`. As fontes divergem sobre `xml_montado`.
2. **Modelo da nota:** ler as posições 21 e 22 antes de chamar. `65` vai para NFC-e, `55` para NF-e, outro valor não gera chamada.
3. **Chave local:** validar tamanho, formato alfanumérico e dígito verificador antes da rede. Não apagar letras da chave.
4. **HTTP 200 não é sucesso:** exigir `status === "ok"` e `nota` não nula. `status` desconhecido vira erro genérico, sem quebrar.
5. **Situação:** aceitar valor desconhecido em `situacao.codigo`. `desconhecida` não significa autorizada. Avisar quando for `cancelada`.
6. **`uf_indisponivel`:** não fixar a lista de UFs como bloqueio, porque ela pode mudar. Oferecer foto ou digitação.
7. **Data nula:** `nota.emissao` pode ser `null`. Pedir a data à pessoa; a chave da nota só informa ano e mês.
8. **Fuso:** guardar o dia da compra como está no texto ISO, sem converter para UTC.
9. **Nome da loja:** só vem a razão social. Deixar a pessoa editar.
10. **Itens:** aceitar lista vazia e quantidade fracionada. Não há limite de tamanho documentado.
11. **Valores:** converter para centavos com arredondamento e não exigir que a soma dos itens bata com o total. Há `desconto`, e a regra para acréscimos não está documentada.
12. **Não pagar duas vezes:** guardar o resultado `ok` no aparelho e nunca repetir sozinho uma consulta que deu certo.
13. **Tempo:** esperar pelo menos 100 s e permitir cancelar. Não está documentado se há cobrança quando o cliente desiste antes da resposta; não repetir sozinho nesse caso.
14. **NF-e não encontrada cobra:** avisar antes da consulta e não repetir sozinho.
15. **`creditos_cobrados`:** é uma unidade antiga, não reais. Não mostrar como preço. Usar só para saber se houve cobrança (`0` ou não).
16. **Erros:** ler `title`, `error` e `detail` em lista. Aceitar corpo que não é JSON. Código desconhecido: decidir pelo status HTTP.
17. **403:** só `API_KEY_ERROR` quer dizer chave inválida. Os outros têm mensagem própria.
18. **`Retry-After`:** pode faltar ou ser longo (limite diário de falhas, cujo número não é publicado). Não deixar a tela presa.
19. **XML da NF-e:** aceitar raiz `nfeProc` ou `NFe` e namespace, sem depender da ordem. Desligar entidades externas e limitar o tamanho. Confirmar o mapa com o XML de homologação.
20. **Chave de teste:** detectar `fapi_test_` ou o cabeçalho `X-FiscalAPI-Ambiente: homologacao` e marcar o resultado como fictício.
21. **Registros:** nunca gravar a chave de API nem a chave da nota em log. Para suporte, mostrar o `request_id`.
22. **Preços e links:** não fixar preço no código. Mostrar o link da página de preços.

## Não verificado

- Comportamento real com chave válida, em homologação ou produção.
- Conteúdo real do XML da NF-e, UFs atendidas e idade máxima nessa rota.
- Se a chave própria em app de terceiros é aceita.
- Preço da NFC-e com créditos extras.
- Número do limite diário de falhas.
- Cobrança quando o cliente encerra a conexão antes da resposta.

[openapi]: https://docs.fiscalapi.com.br/openapi.json
[auth]: https://docs.fiscalapi.com.br/docs/getting-started/authentication
[homolog]: https://docs.fiscalapi.com.br/docs/getting-started/homologacao
[sdks]: https://docs.fiscalapi.com.br/docs/getting-started/sdks
[nfce]: https://docs.fiscalapi.com.br/docs/nfce/consultar-nfce
[situacao]: https://docs.fiscalapi.com.br/docs/nfce/consultar-nfce-situacao
[nfe-sem]: https://docs.fiscalapi.com.br/docs/nfe/consultar-nfe-xml-sem-certificado
[saldo]: https://docs.fiscalapi.com.br/docs/referencia/consultar-saldo
[erros]: https://docs.fiscalapi.com.br/docs/referencia/error-handling
[planos]: https://docs.fiscalapi.com.br/docs/referencia/plans-and-limits
[precos]: https://fiscalapi.com.br/precos/
[termos]: https://fiscalapi.com.br/termos/
[privacidade]: https://fiscalapi.com.br/privacidade/
[qr]: https://fiscalapi.com.br/blog/ler-qr-code-nfce-tirar-chave-de-acesso/
