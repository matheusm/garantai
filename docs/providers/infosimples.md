# Infosimples (infosimples.com)

Referência para escrever o adaptador. Todas as páginas foram lidas em **24/12/2026**, com a API na versão 2.2.42.

O que foi testado: só uma chamada sem token, que devolveu o código 601. Nenhuma nota foi consultada. Tudo o mais aqui é o que a empresa publica, salvo quando o texto diz "relato de terceiro".

## Resumo para o adaptador

| Item | Valor | Fonte |
| --- | --- | --- |
| URL base | `https://api.infosimples.com/api/v2/consultas/` | [Documentação][docs] |
| Método e corpo | `POST`, `application/x-www-form-urlencoded`; volta JSON | [Documentação][docs] |
| Autenticação | campo `token` no corpo, não em cabeçalho | [Documentação][docs] |
| NFC-e (modelo 65) | `sefaz/nfce`, parâmetro `nfce` | [NFC-e unificada][nfce] |
| NF-e (modelo 55) | `sefaz/nfe`, parâmetro `nfe` | [NF-e unificada][nfe] |
| Entrada | envie os 44 dígitos; URL do QR Code: não verificado | [Entrada](#entrada-chave-ou-url-do-qr) |
| Certificado digital | não precisa, mas ES e DF pedem login GOV.BR | [NFC-e unificada][nfce] |
| Tempo máximo | `timeout` de 15 a 600 segundos | [Documentação][docs] |
| Custo mínimo | **R$ 100 por mês enquanto houver saldo** | [Preços][precos] |
| Teste sem custo | crédito de R$ 100 que vence em até 30 dias | [Preços][precos] |

**Recomendação: usar as duas APIs unificadas, e não as APIs por UF.** O motivo está em [Unificada ou por UF](#unificada-ou-por-uf).

Pontos que afetam o produto:

1. **O uso pessoal sai caro.** Se a pessoa consultar uma nota por mês, ainda assim o saldo perde até R$ 100 naquele mês. Mostre isso antes de pedir a chave.
2. **HTTP 200 não significa sucesso.** O resultado está no campo `code` do corpo.
3. **A documentação diz para não chamar a API direto do frontend**, e os termos exigem aprovação para compartilhar a chave com terceiros. Veja [Termos](#termos-e-uso-em-app-de-terceiros).
4. **A consulta pode demorar minutos.** Veja [Limites e tempo](#limites-e-tempo-de-resposta).

## Fontes técnicas

- As páginas HTML em `api.infosimples.com/consultas/docs` pedem login. As versões `.md` são públicas: o [llms.txt][llms] aponta para elas e o [robots.txt](https://api.infosimples.com/robots.txt) as libera.
- Documentação geral: [pt-BR.md][docs]. Cada serviço tem a sua, no formato `https://api.infosimples.com/consultas/docs/pt-BR/<serviço>.md`.
- OpenAPI: **não verificado**. O [llms.txt][llms] cita `https://api.infosimples.com/openapi.json`, que devolveu 401 sem login.
- Mudanças: <https://api.infosimples.com/mudancas>
- Não encontramos SDK oficial de NFC-e. O [infosimples-sdk](https://github.com/alanmatiasdev/infosimples-sdk) para Node é de terceiro, e o README não lista SEFAZ. Chame a rota direto.

## Unificada ou por UF

| | Unificada `sefaz/nfce` | Por UF, como `sefaz/sp/nfce` |
| --- | --- | --- |
| Rotas para manter | 1 | 27 UFs, com nomes diferentes (`nfce`, `nfce-completa`, `nfce-resumida`, `nfce-svrs`) |
| Formato publicado | 1 | pelo menos 4 |
| Dados | resumidos: loja, itens, valores e pagamento | alguns estados trazem dados completos, como impostos |
| Preço | adicional igual ao da UF da nota | adicional da própria UF |

Fontes: [NFC-e unificada][nfce], [catálogo][catalogo] e a página `.md` de cada UF.

Para este app, os dados resumidos bastam e o preço adicional segue o da UF. Formatos por UF que o adaptador evita:

- A maioria usa o mesmo formato da unificada, mas AM, BA, DF, GO, MS, MT, PR e RR trazem `normalizado_valor_total_do_produto` em vez de `normalizado_valor_total_produto`. ([exemplo do AM](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/am/nfce.md))
- [SP](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/sp/nfce.md) e [CE](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/ce/nfce.md) usam o formato da NF-e.
- [MG](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/mg/nfce-resumida.md) usa `produtos_servicos`, `valores` e `emitente.razao_social`.
- [RS (SVRS)](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/rs/nfce-svrs.md) usa `dados_emitente` e `dados_produtos_servicos`.

A documentação da unificada publica um só exemplo. Não verificamos se ela converte mesmo todos os estados para aquele formato.

## Autenticação

- O `token` vai no corpo de cada `POST`. ([Documentação][docs])
- A pessoa cria e gerencia tokens em <https://api.infosimples.com/administracao/tokens>. ([README do SDK de terceiro](https://github.com/alanmatiasdev/infosimples-sdk))
- O token pode ter limite de valor em reais por mês. ([Mudanças][mudancas]) Vale sugerir um token só para o app, com limite baixo.

### Validar o token sem gastar

O endpoint da conta não tem custo. ([Conta][conta])

- URL: `https://api.infosimples.com/api/admin/account`, com o parâmetro `token`.
- **A fonte diverge sobre o método:** a tabela diz `GET`, mas o exemplo em Python usa `POST`. Prefira testar `POST` primeiro, porque com `GET` o token iria na URL e poderia parar em registros de acesso.
- Sucesso traz `data[0].balance`, `min_bill`, `current_usage` e `default_timeout`. Também traz nome e CNPJ ou CPF mascarado do titular: não guarde.
- Token inválido devolve `code: 601`.

## NFC-e: `POST sefaz/nfce`

### Parâmetros

([Documentação][docs], [NFC-e unificada][nfce])

| Campo | Obrigatório | Observação |
| --- | --- | --- |
| `token` | sim | chave de autenticação |
| `nfce` | sim | a descrição na fonte é só "Nfce" |
| `timeout` | não | segundos, de 15 a 600; sem ele, vale o padrão da conta |
| `ignore_site_receipt` | não | `1` deixa `site_receipts` vazio |
| `login_cpf`, `login_senha` | só ES e DF | login GOV.BR da pessoa |
| `pkcs12_cert`, `pkcs12_pass` | só ES e DF | alternativa ao login, com certificado A1 criptografado |

**Não peça a senha do GOV.BR nem certificado no app.** Em ES e DF, ofereça foto, PDF ou digitação.

Envie `ignore_site_receipt=1`: não usamos o arquivo, e assim não se gera um link com a nota, que ficaria disponível por 7 dias.

### Entrada: chave ou URL do QR

- O exemplo de resposta mostra `nfce` com 44 dígitos. ([NFC-e unificada][nfce])
- A página de SP descreve o parâmetro como "Chave de Acesso NFCe, começando com 35 (SP)". ([SP](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/sp/nfce.md))
- **Não verificado:** se `nfce` aceita a URL do QR Code. Nenhuma página lida diz isso. O adaptador deve extrair a chave da URL no aparelho.
- **Não verificado:** se aceita chave com CNPJ alfanumérico.

### Requisição

Exemplo da fonte, em Python, reduzido aos campos que usaremos. ([NFC-e unificada][nfce])

```python
url = 'https://api.infosimples.com/api/v2/consultas/sefaz/nfce'
args = {
  "nfce":    "VALOR_DO_PARAMETRO_NFCE",
  "token":   "INFORME_AQUI_O_TOKEN_DA_CHAVE_DE_ACESSO",
  "timeout": "600"
}
response = requests.post(url, args)
```

### Resposta, copiada da fonte

Dados fictícios. ([NFC-e unificada][nfce])

```json
{
  "code": 200,
  "code_message": "A requisição foi processada com sucesso.",
  "errors": [],
  "header": {
    "api_version": "v2",
    "api_version_full": "2.2.6-20230403091239",
    "product": "Consultas",
    "service": "sefaz/nfce",
    "parameters": {
      "nfce": "11111111111111111111111111111111111111111111"
    },
    "client_name": "Minha Empresa",
    "token_name": "Token de Produção",
    "billable": true,
    "price": "0.2",
    "requested_at": "2023-04-03T15:02:36.000-03:00",
    "elapsed_time_in_milliseconds": 523,
    "remote_ip": "111.111.111.111",
    "signature": "U2FsdGVkX193lZG/lwx0Z031OoKiFtjGAll4yQwz62hkBIZFDEb2gWgJDCfz7I4TiFoU1M+lg1rMi9x1WxBOyw=="
  },
  "data_count": 1,
  "data": [
    {
      "cancelada": false,
      "consumidor": {
        "cpf": "123.456.789-01",
        "nome": "Exemplo de Nome"
      },
      "emitente": {
        "cnpj": "12.345.678/9012-34",
        "endereco": "Avenida Paulista, 807. São Paulo. SP. Brasil.",
        "nome_razao_social": "Exemplo de Nome"
      },
      "formas_pagamento": [
        {
          "forma_pagamento": "Cartão de Crédito",
          "valor_pago": "37,50",
          "normalizado_valor_pago": 37.5
        },
        {
          "forma_pagamento": "Troco",
          "valor_pago": "NaN",
          "normalizado_valor_pago": 0.0
        }
      ],
      "informacoes_nota": {
        "ambiente": "Produção",
        "chave_acesso": "1111 1111 1111 1111 1111 1111 1111 1111 1111 1111 1111",
        "data_autorizacao": "11/11/1111 às 11:11:11-03:00",
        "data_emissao": "1111-11-11",
        "hora_autorizacao": "11:11:11",
        "hora_emissao": "11:11:11",
        "numero": "1111111111",
        "protocolo_autorizacao": "143230454883781",
        "serie": "8",
        "tipo_emissao": "Exemplo de Texto",
        "versao_xlst": "1.10",
        "versao_xml": "4.00"
      },
      "mensagem": "Exemplo de mensagem",
      "normalizado_quantidade_total_items": 1.0,
      "normalizado_tributos_totais": 3.23,
      "normalizado_valor_a_pagar": 37.5,
      "normalizado_valor_desconto": 8.5,
      "normalizado_valor_total": 46.0,
      "produtos": [
        {
          "codigo": "111",
          "nome": "Exemplo de Nome",
          "quantidade": "2",
          "unidade": "UN",
          "valor_unitario": "23",
          "valor_total_produto": "46,00",
          "normalizado_quantidade": 2.0,
          "normalizado_valor_unitario": 23.0,
          "normalizado_valor_total_produto": 46.0
        }
      ],
      "quantidade_total_items": "2,0000",
      "tributos_totais": "3,23",
      "valor_a_pagar": "37,50",
      "valor_desconto": "8,50",
      "valor_total": "46,00",
      "site_receipt": "https://www.exemplo.com/exemplo-de-url"
    }
  ],
  "site_receipts": [
    "https://www.exemplo.com/exemplo-de-url"
  ]
}
```

### Mapa de campos

A partir de `data[0]`. A fonte não publica quais campos podem ser nulos.

| Nosso campo | Campo na resposta | Observação |
| --- | --- | --- |
| `loja` | `emitente.nome_razao_social` | razão social; não há nome fantasia |
| `cnpj` | `emitente.cnpj` | vem com pontuação; tire tudo que não for letra ou número |
| data de emissão | `informacoes_nota.data_emissao` | `AAAA-MM-DD` no exemplo; `hora_emissao` vem separada |
| `itens[].nome` | `produtos[].nome` | |
| `itens[].quantidade` | `produtos[].normalizado_quantidade` | número; pode ser fração |
| `itens[].valorUnitario` | `produtos[].normalizado_valor_unitario` | número, em reais |
| `itens[].total` | `produtos[].normalizado_valor_total_produto` | número, em reais |
| `total` | `normalizado_valor_a_pagar` | já com desconto; reserva: `normalizado_valor_total` menos `normalizado_valor_desconto` |

Usar `valor_a_pagar` como `total` é escolha nossa: no exemplo, 46,00 menos 8,50 de desconto dá 37,50. Útil também: `cancelada`, para avisar a pessoa. Não guarde `consumidor`, que traz CPF e nome.

## NF-e: `POST sefaz/nfe`

Parâmetros específicos: só `nfe`, a chave de acesso. Não pede certificado. ([NF-e unificada][nfe])

A API tenta trazer os dados completos. Se não conseguir, traz os resumidos. ([NF-e unificada][nfe]) Em 17/03/2021, a empresa registrou que a maioria das notas voltava resumida, com exceção de SC e parte do PR. ([Mudanças][mudancas]) Se isso ainda vale: não verificado.

- `nfe_completa` diz se a resposta é completa ou resumida.
- Na resumida, `nfe` continua preenchido, os dados resumidos vêm em `resumida` e os outros campos voltam vazios. ([Mudanças][mudancas], versões 1.14.5 e 1.14.7)

Trecho da resposta completa, copiado da fonte e cortado. ([NF-e unificada][nfe])

```json
{
  "emitente": {
    "nome": "Nome de Exemplo",
    "nome_fantasia": "Nome de Exemplo",
    "cnpj": "11.111.111/1111-11",
    "normalizado_cnpj": "11111111111111"
  },
  "nfe": {
    "modelo": "55",
    "data_emissao": "11/11/1111 11:11:11-11:11",
    "valor_total": "8.774,00",
    "normalizado_valor_total": 8774.0,
    "situacao": "AUTORIZADA"
  },
  "nfe_completa": true,
  "produtos": [
    {
      "num": "1",
      "descricao": "Exemplo de texto",
      "qtd": 1.0,
      "unidade": "UN",
      "valor": "8.774,00",
      "normalizado_valor": 8774.0,
      "quantidade_comercial": "1,1111",
      "valor_unitario_comercial": "8.774,0000000000"
    }
  ],
  "resumida": {}
}
```

O exemplo da unificada traz `resumida` vazio. O conteúdo aparece na página da consulta [Receita Federal / NFE][rfnfe]; supor que a unificada usa o mesmo formato é **inferência, não verificada**. Trecho copiado de lá:

```json
{
  "nfe": { "data_emissao": "11/11/1111 11:11:11-11:11" },
  "emitente": { "nome": "Nome de Exemplo", "normalizado_cnpj": "11111111111111" },
  "produtos": [
    {
      "num": "1",
      "descricao": "Exemplo de texto",
      "quantidade": "1.1",
      "unidade_comercial": "PC",
      "valor_unidade": "",
      "valor_produto": "808,72"
    }
  ],
  "valor_total": "402,72"
}
```

### Mapa de campos da NF-e

| Nosso campo | Completa | Resumida |
| --- | --- | --- |
| `loja` | `emitente.nome_fantasia`, ou `emitente.nome` | `resumida.emitente.nome`, ou `nfe.emitente.nome` |
| `cnpj` | `emitente.normalizado_cnpj` | `resumida.emitente.normalizado_cnpj`, ou `nfe.emitente.normalizado_cnpj` |
| data de emissão | `nfe.data_emissao` (`DD/MM/AAAA HH:MM:SS-fuso`) | `resumida.nfe.data_emissao`, ou `nfe.data_emissao` |
| `itens[].nome` | `produtos[].descricao` | `resumida.produtos[].descricao` |
| `itens[].quantidade` | `produtos[].qtd`, ou `quantidade_comercial` | `resumida.produtos[].quantidade` |
| `itens[].valorUnitario` | `produtos[].valor_unitario_comercial` (texto) | `resumida.produtos[].valor_unidade`, vazio no exemplo |
| `itens[].total` | `produtos[].normalizado_valor` | `resumida.produtos[].valor_produto` (texto) |
| `total` | `nfe.normalizado_valor_total` | `resumida.valor_total`, ou `nfe.normalizado_valor_total` |

`nfe.situacao` traz a situação da nota. A fonte só mostra o valor `AUTORIZADA`.

A consulta `receita-federal/nfe` aceita certificado A1 para baixar o XML. ([Receita Federal / NFE][rfnfe]) Não precisamos dela.

## Estados

- A empresa diz que a unificada de NFC-e atende "qualquer UF do Brasil". ([Página da consulta][site-nfce])
- O [catálogo][catalogo] tem APIs de NFC-e para as 27 UFs.
- **ES e DF exigem login GOV.BR**, por CPF e senha ou certificado A1. ([NFC-e unificada][nfce])
- **RS é ambíguo.** A rota SVRS aceita login GOV.BR ([RS SVRS](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/rs/nfce-svrs.md)); a resumida só pede a chave ([RS resumida](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/rs/nfce-resumida.md)). Qual a unificada usa: não verificado.
- **As fontes divergem sobre ES.** A página do site lista o portal do ES entre as fontes; a documentação em `.md` não lista, embora cite ES no login.
- NF-e: a documentação não limita UF. Os portais citados são CE, SC e o nacional. ([NF-e unificada][nfe])
- Idade máxima da nota: não verificado, nenhuma página lida informa.

## Códigos de resposta

A tabela é a da [documentação][docs]; a coluna "No app" é proposta nossa.

| `code` | Significado | Cobra | No app |
| --- | --- | --- | --- |
| 200 | sucesso | sim | ler `data[0]` |
| 600 | erro inesperado | não | repetir uma vez |
| 601 | token não autenticado | não | pedir para conferir a chave |
| 602 | serviço inválido na URL | não | erro nosso |
| 603 | token sem autorização, inativo ou com limite de uso | não | orientar a ver o token no painel |
| 604 | consulta não validada antes da pesquisa | não | conferir a chave da nota |
| 605 | passou do `timeout` | não | oferecer nova tentativa |
| 606 | faltou parâmetro obrigatório | **sim** | não repetir |
| 607 | parâmetro inválido | **sim** | não repetir |
| 608 | parâmetro recusado pela origem | **sim** | não repetir |
| 609 | tentativas na origem excedidas | não | tentar mais tarde |
| 610 | falha no CAPTCHA | não | repetir uma vez |
| 611 | dados incompletos na origem | **sim** | oferecer foto ou digitação |
| 612 | origem não retornou dados | **sim** | nota não encontrada; não repetir |
| 613 | bloqueio pela origem | não | tentar mais tarde |
| 614 | erro inesperado na origem | não | tentar mais tarde |
| 615 | origem indisponível | não | tentar mais tarde |
| 617 | sobrecarga de uso do serviço | não | tentar mais tarde |
| 618 | origem sobrecarregada | não | tentar mais tarde |
| 619 | parâmetro mudou na origem | **sim** | não repetir |
| 620 | erro que não deve mudar em breve | **sim** | não repetir |
| 621 | falha ao gerar o arquivo de visualização | não | enviar `ignore_site_receipt=1` |
| 622 | mesma consulta repetida várias vezes | não | parar de repetir |

- O 616 não aparece na tabela. Não há código próprio para saldo esgotado: não verificado qual volta nesse caso.
- A documentação manda definir um limite de tentativas. ([Documentação][docs])
- Ela também diz para **nunca mostrar o conteúdo de `errors` a usuários**. O app deve usar textos próprios, escolhidos por `code`. ([Documentação][docs])

Resposta real a um `POST sefaz/nfce` sem token, em 24/12/2026. **O status HTTP foi 200.** IP e assinaturas foram retirados:

```json
{"code":601,"code_message":"Não foi possível se autenticar com o token informado.","errors":[],"header":{"api_version":"v2","api_version_full":"2.2.42-20261223180444","product":"Consultas","service":null,"parameters":null,"client_name":null,"token_name":null,"billable":false,"price":"0.0","requested_at":"2026-12-24T01:00:23.045-03:00","elapsed_time_in_milliseconds":null},"data_count":0,"data":[],"site_receipts":[]}
```

## Limites e tempo de resposta

- `timeout`: de 15 a 600 segundos. O tempo do cliente HTTP precisa ser maior que ele. ([Documentação][docs])
- Tempo típico publicado: nenhum. Os exemplos mostram 523 ms na unificada ([NFC-e unificada][nfce]) e 34,6 s em MG ([MG](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/mg/nfce-resumida.md)).
- **Relato de terceiro:** um projeto que usa a rota de MG diz que cada nota leva "de 1 a mais de 5 minutos" e recomenda `timeout` de pelo menos 300. (<https://github.com/JonathanThomaz/fiscal-notes-reader-infosimples>)
- Consultas por minuto ou simultâneas: não verificado, a documentação geral não informa número.
- Disponibilidade prometida: até 95% do tempo no mês, sem contar falhas dos sites de origem. ([Termos do serviço][termos-consultas], 3)

O tempo real pode ser lido sem custo em `https://api.infosimples.com/api/admin/service`, com `token` e `service=sefaz/nfce`. A resposta traz `paused`, `success_rate` e `duration_ms` da última hora, com limite de 100 chamadas por hora por serviço. ([Status do serviço][status])

### Consulta assíncrona

Serve para celular, porque o sistema pode encerrar uma conexão longa quando o app sai da tela. ([API assíncrona][async])

- Criar: `POST https://api.infosimples.com/api-async/v2/sefaz/nfce`. Volta `request_id` e `status: "pending"`.
- Buscar: `GET https://api.infosimples.com/api-async/v2/show`, com `token` e `request_id`. `status` vira `finished` ou `error`, e `response` traz a resposta comum.
- O `timeout` mínimo aqui é 600 segundos. O pedido fica guardado por 7 dias.
- Sem servidor próprio, só resta perguntar de tempos em tempos. A fonte sugere 30 segundos, mas marca o uso sem `callback_url` como "não recomendado".
- O `GET` leva o token na URL: não registre essa URL em lugar nenhum.

Sugestão: começar pela consulta comum e deixar a assíncrona para uma segunda etapa, se o tempo real for de minutos.

## Preço, lido em 24/12/2026

Preço por consulta = preço base da faixa + adicional da API. ([Preços][precos], [tabela em JSON][regras])

| Consultas no mês | Preço base |
| --- | --- |
| 1 a 500 | R$ 0,22 |
| 501 a 2.000 | R$ 0,18 |
| 2.001 a 5.000 | R$ 0,16 |

As faixas seguintes caem até R$ 0,06, a partir de 100.001.

Adicional de NFC-e, igual ao da UF da nota ([catálogo][catalogo]):

| Adicional | UFs |
| --- | --- |
| nenhum | AC, AM, AP, BA, CE, PR, RN; RS na rota resumida |
| R$ 0,04 | AL, ES, GO, MA, MG, MS, MT, PA, PB, PE, PI, RJ, RR, SC, SE, SP, TO |
| R$ 0,06 | RO |
| R$ 0,08 | DF; RS na rota SVRS |

- **As fontes divergem sobre o PR:** o catálogo traz zero, mas as [mudanças][mudancas] de 18/12/2026 anunciam R$ 0,04.
- **NF-e unificada:** o catálogo traz zero de adicional. Uma [mudança][mudancas] anunciada em 08/01/2024 falava em R$ 0,06. Vale o `header.price` de cada resposta.

Cobrança ([Preços][precos]):

- Pré-pago, por PIX ou boleto. Sem mensalidade, mas com **franquia mínima de R$ 100 por mês**.
- Se o consumo do mês for menor, a diferença sai do saldo, até onde ele der. Isso vale também para mês sem consulta nenhuma, se houver saldo.
- Conta sem uso e sem saldo não paga nada.
- O saldo vence após 12 meses sem recarga e não é reembolsável. ([Termos gerais][termos], 13.6 e 13.7)
- O crédito inicial de R$ 100 vence em até 30 dias e tem limite baixo de consultas por serviço, sem número publicado. ([Termos gerais][termos], 4.4)
- Nota não encontrada **cobra**.

Exemplo: 10 notas de SP num mês somam R$ 2,60, mas o saldo pode cair R$ 100.

## Termos e uso em app de terceiros

Termos gerais de 22/09/2026 e termos do serviço de 05/11/2026. Isto é um resumo de leitura, não parecer jurídico.

**Os termos não citam o caso de um app feito por outra pessoa em que cada um usa a própria chave.** O que encontramos:

- **A favor:** o cliente pode "desenvolver e comercializar soluções próprias que se integram com a Plataforma". ([Termos gerais][termos], 3.7) Aqui o app não é do cliente, e sim um projeto aberto.
- **Contra:** o cliente não pode compartilhar as informações de acesso, que incluem tokens. Para compartilhar com prestadores ou pessoas autorizadas, precisa avisar antes para a empresa aprovar. ([Termos gerais][termos], Definições e 3.6) No nosso desenho o token fica no aparelho e vai só para a Infosimples. Se isso conta como compartilhar, os termos não esclarecem.
- **Contra:** "Você não deve integrar a API da Infosimples diretamente no frontend da sua aplicação". A empresa pede um servidor no meio, para não expor o token. ([Documentação][docs], seção CORS) CORS é regra de navegador e não atinge o app nativo, mas a orientação sobre o token continua. Um uso do app na web não funcionaria.
- Quem contrata declara ser maior de 18 anos e autorizado pelo responsável legal "da sua empresa". ([Termos gerais][termos], abertura) Já a definição de cliente inclui pessoa natural, e a [API de conta][conta] prevê titular pessoa física.
- O cliente deve tratar as documentações como confidenciais. ([Termos gerais][termos], 8.4) Este arquivo usa só páginas públicas, mas o ponto merece entrar na pergunta à empresa.
- A empresa pode suspender a conta se achar o caso de uso desalinhado às suas diretrizes. ([Termos gerais][termos], 15.5)

Pendência: pedir confirmação por escrito em `suporte@infosimples.com.br` antes de anunciar a integração. Nenhum contato foi feito.

### Privacidade, para avisar no app

- A chave da nota sai do aparelho e vai para a Infosimples. A resposta pode trazer CPF e nome do consumidor.
- Dados pessoais trocados com o cliente são removidos após 7 dias corridos, com exceções legais. ([Privacidade][privacidade], 8.2 e 9.1)
- Pode haver processamento nos Estados Unidos. ([Privacidade][privacidade], 5.2.1)

A tela da chave precisa dizer isso, porque "os dados ficam no aparelho" deixa de ser verdade por completo com este provedor ligado.

## O que tratar de forma defensiva

Por falta de documentação, por divergência entre fontes ou por risco de cobrança:

1. **Resultado:** decidir por `code`, nunca pelo status HTTP. Exigir `code === 200` e `data[0]` presente. Código desconhecido vira erro genérico, sem repetir.
2. **Corpo que não é JSON:** aceitar, por exemplo, uma página de erro de rede. Sem `code` legível e com status fora de 2xx, o erro é traduzido pelo status: 429 vira `limite-atingido`, 408 e 504 viram `tempo-esgotado`, outro 5xx vira `provedor-indisponivel` e o resto, `resposta-inesperada`. A cobrança fica como não informada.
3. **Entrada:** enviar só os 44 caracteres da chave, extraídos no aparelho. Não enviar a URL do QR.
4. **Validar antes da rede:** tamanho, dígito verificador e modelo. `65` vai para `sefaz/nfce`, `55` para `sefaz/nfe`, outro valor não gera chamada. Os códigos 606, 607 e 608 cobram.
5. **ES e DF:** avisar antes da chamada que o estado exige login GOV.BR e oferecer outro caminho. Não fixar essa lista no meio do código, porque ela muda.
6. **Números:** as fontes trazem valores `normalizado_*` errados nos próprios exemplos por UF. Em [RR](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/rr/nfce.md), `"21.78"` virou `2178.0`. No [TO](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/to/nfce.md), `"1.0"` virou `10.0`. No [AM](https://api.infosimples.com/consultas/docs/pt-BR/sefaz/am/nfce.md), o total do item vem `0.0` ao lado de `"319,60"`. Comparar quantidade vezes valor unitário com o total e, se não bater, reler o texto original. Se ainda não bater, pedir conferência à pessoa.
7. **Texto de número:** aceitar vírgula ou ponto decimal, `R$`, vazio e `"NaN"`.
8. **Nome do campo de total do item:** aceitar `normalizado_valor_total_produto` e `normalizado_valor_total_do_produto`.
9. **Tipos trocados:** na NF-e, alguns `normalizado_*` vêm como texto (`"1111.1"`). Converter sempre.
10. **Data:** aceitar `AAAA-MM-DD`, `DD/MM/AAAA` e `DD/MM/AAAA HH:MM:SS` com ou sem fuso. Guardar o dia como está escrito, sem converter para UTC. Sem data válida, pedir à pessoa.
11. **Total:** usar o valor a pagar e não exigir que a soma dos itens bata com ele.
12. **Campos ausentes:** qualquer um pode vir nulo, vazio ou faltar. Aceitar lista de itens vazia e deixar tudo editável.
13. **NF-e resumida:** checar `nfe_completa` e ler `resumida`. O formato dela na unificada não foi confirmado.
14. **Nota cancelada:** avisar quando `cancelada` for `true`. Na NF-e, avisar quando `nfe.situacao` não for `AUTORIZADA`.
15. **Chave devolvida:** comparar só os caracteres da chave com a que foi pedida; ela pode vir com espaços ou pontuação.
16. **Tempo:** enviar `timeout` explícito e usar no cliente um limite maior. Permitir cancelar. Não está documentado se há cobrança quando o cliente desiste antes; não repetir sozinho nesse caso.
17. **Repetição:** no máximo uma automática, e só para código sem cobrança. O 622 pune repetição.
18. **Não pagar duas vezes:** guardar o resultado no aparelho e nunca refazer sozinho uma consulta que deu certo.
19. **Custo:** ler `header.billable` e `header.price` (texto) em vez de calcular o preço no app. Avisar da franquia de R$ 100 antes de salvar a chave.
20. **Token:** guardar no armazenamento seguro, enviar só para `api.infosimples.com` e nunca registrar corpo, URL ou `header`, que repete a chave da nota e o IP.
21. **Mensagens:** nunca mostrar `errors`. Usar texto próprio por `code`.
22. **Saldo esgotado:** o código não está documentado. No 603, citar saldo e limite do token como causas possíveis.

[docs]: https://api.infosimples.com/consultas/docs/pt-BR.md
[nfce]: https://api.infosimples.com/consultas/docs/pt-BR/sefaz/nfce.md
[nfe]: https://api.infosimples.com/consultas/docs/pt-BR/sefaz/nfe.md
[rfnfe]: https://api.infosimples.com/consultas/docs/pt-BR/receita-federal/nfe.md
[conta]: https://api.infosimples.com/consultas/docs/pt-BR/conta.md
[status]: https://api.infosimples.com/consultas/docs/pt-BR/api-status.md
[async]: https://api.infosimples.com/consultas/docs/pt-BR/assincrona.md
[llms]: https://infosimples.com/llms.txt
[mudancas]: https://api.infosimples.com/mudancas
[site-nfce]: https://infosimples.com/consultas/sefaz-nfce/
[precos]: https://infosimples.com/consultas/precos/
[regras]: https://infosimples.com/pricing-rules.json
[catalogo]: https://infosimples.com/consultas/apis.json
[termos]: https://storage.googleapis.com/infosimples-termos/2026-09-22/termos-gerais-da-infosimples.pdf
[termos-consultas]: https://storage.googleapis.com/infosimples-termos/2026-11-05/termos-especificos-do-servico-de-automacao-de-consultas.pdf
[privacidade]: https://storage.googleapis.com/infosimples-termos/2026-08-21/politica-de-privacidade-e-protecao-de-dados-pessoais.pdf
