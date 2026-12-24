# NFParse: referência para o adaptador

Leitura das fontes: **2026-12-24**. Nenhuma chamada autenticada foi feita: não criamos conta nem enviamos POST. Tudo abaixo vem de páginas públicas ou de GET, HEAD e OPTIONS sem chave. "Não verificado" indica o que não foi possível confirmar.

## Fontes

| Sigla | URL | O que é |
|---|---|---|
| S1 | https://nfparse.com.br/ | Página do produto, única documentação no site próprio |
| S2 | https://nfparse.com.br/signup | Página de cadastro (somente lida) |
| S3 | https://rapidapi.com/shoc90/api/nfparse-nf-e-parser-api | Anúncio no RapidAPI. Os dados estão no JSON embutido no HTML |
| S4 | https://rapidapi.com/rapid-assets/api-spotlights/api_187cbd62-3f69-4df1-8da2-0f1e1f3dbbf0/93eb10cd-4405-4b64-9a76-d23a124167cdspotlight.pdf | PDF anexado ao anúncio: captura de tela de uma resposta, criada em 2026-05-20 |
| S5 | https://www.tabnews.com.br/shoc/como-parsear-nf-e-e-nfc-e-em-javascript-e-por-que-e-mais-complexo-do-que-parece | Artigo do autor da API |
| S6 | https://docs.rapidapi.com/docs/configuring-api-security | Autenticação do RapidAPI |
| S7 | https://docs.rapidapi.com/docs/response-headers | Cabeçalhos de resposta do RapidAPI |
| S8 | https://rapidapi.com/page/terms | Termos do RapidAPI, atualizados em 2026-05-13 |
| S9 | https://docs.rapidapi.com/docs/keys-and-key-rotation | Chaves do RapidAPI |
| S10 | https://nfparse.com.br/api/parse | O próprio endpoint, só com GET, HEAD e OPTIONS |

Não há OpenAPI nem página de documentação encontrada. Responderam 404: `/docs`, `/api-docs`, `/openapi.json`, `/api/openapi.json`, `/swagger.json`, `/llms.txt`, `/status`, `/terms`, `/termos`, `/terms-of-service`, `/privacy` e `/privacidade`, todas em https://nfparse.com.br. O [sitemap](https://nfparse.com.br/sitemap.xml) lista só S1 e S2. A busca por `nfparse` no npm não achou SDK (https://registry.npmjs.org/-/v1/search?text=nfparse&size=5).

## Duas vias de acesso

É oferecida **direto e via RapidAPI**. As chaves não são intercambiáveis segundo os esquemas documentados: cada via usa cabeçalhos próprios.

| | Direta | RapidAPI |
|---|---|---|
| Método e URL | `POST https://nfparse.com.br/api/parse` (S1) | `POST https://nfparse-nf-e-parser-api.p.rapidapi.com/api/parse` (host e rota em S3) |
| Autenticação | `Authorization: Bearer nfp_...` (S1) | `X-RapidAPI-Key: <chave>` e `X-RapidAPI-Host: nfparse-nf-e-parser-api.p.rapidapi.com` (S6; host em S3) |
| Conteúdo | `Content-Type: application/json` (S1) | `Content-Type: application/json` (deduzido do corpo JSON em S4) |
| Origem da chave | Cadastro em S2; prefixo `nfp_` (S1) | Aplicativo no painel do RapidAPI (S6, S9) |
| Erros | Códigos HTTP (S1) | "Sempre retorna HTTP 200"; ler `ok` (S3) |

- A URL da via RapidAPI foi montada a partir do host e da rota publicados em S3; não foi chamada.
- O texto pós-cadastro de S2 usa `https://nfparse.vercel.app/api/parse` ([código da página](https://nfparse.com.br/_next/static/chunks/app/signup/page-0e3bf0f9ccec1dfc.js)). Use o domínio principal, que é o documentado em S1.
- O OPTIONS em S10 devolve `access-control-allow-headers: Content-Type, Authorization, X-RapidAPI-Proxy-Secret`. Esse segredo é acrescentado pelo RapidAPI ao falar com o fornecedor (https://docs.rapidapi.com/docs/additional-request-headers). **O app nunca deve enviá-lo.**
- GET e HEAD em S10 devolvem 405, sem corpo.

## Requisição

| Campo | Tipo | Obrigatório | Descrição |
|---|---|---|---|
| `url` | string | sim | URL da nota no portal da Sefaz estadual (S1) |

- S3 orienta usar a URL completa do QR Code, com `?p=` ou `?chNFe=`.
- **Chave de 44 dígitos sozinha não é documentada.** S5 diz que é possível montar a URL a partir da chave, mas isso é uma explicação geral, não um recurso da API. Com só a chave, o adaptador deve recusar antes de gastar uma consulta.

Exemplo copiado de S1:

```bash
curl -X POST https://nfparse.com.br/api/parse \
  -H "Authorization: Bearer nfp_sua_chave" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://nfce.sefaz.pe.gov.br/nfce/consulta?p=..."}'
```

## Resposta de sucesso

Exemplo de S1 (ilustrativo; os totais dos itens não somam `total_amount`):

```json
{
  "ok": true,
  "invoice": {
    "store_fantasy": "Atacadão",
    "store_cnpj": "75315333000109",
    "total_amount": 214.87,
    "issued_at": "2026-05-19T11:22:00-03:00",
    "state": "Pernambuco"
  },
  "items": [
    { "name": "Arroz Branco", "ean": "7896006716113", "qty": 5, "unit": "kg", "unit_price": 4.98, "total_price": 24.90 },
    { "name": "Frango Peito", "qty": 2.346, "unit": "kg", "unit_price": 19.90, "discount": 5.00, "total_price": 41.68 }
  ]
}
```

Exemplo mais completo, transcrito da captura em S4. Ela mostra "200 OK", 4 chaves na raiz, 11 em `invoice` e 9 no primeiro item. A chave da nota foi mascarada aqui por ser de uma compra real:

```text
ok: true
uf: "26"
invoice:
  access_key: "<44 dígitos>"
  store_name: "CIA BRASILEIRA DE DISTRIBUICAO"
  store_fantasy: "MENEZES DRUMONT"
  store_cnpj: "47508411240033"
  store_address: "Rua Menezes Drumont,, 000170 - Madalena - RECIFE/PE"
  total_amount: 85.18
  total_items: 5
  issued_at: "2026-05-05T09:15:55-03:00"
  state: "Pernambuco"
  uf: "26"
  raw_url: "https://nfce.sefaz.pe.gov.br:444/nfce-web/consultarNFCe?p=<chave>%7C3%7C1"
items[0]:
  n: 1
  name: "Banana Pacovan Kg"
  ean: null
  qty: 1.28
  unit: "kg"
  unit_price: 6.99
  gross_total: 8.95
  discount: 0        (linha cortada na borda; leitura provável)
  (9ª chave fora da imagem; provavelmente total_price, que aparece em S1)
```

`uf` é o código numérico em texto ("26"), não a sigla.

## Mapa de campos

| Nosso campo | Campo NFParse | Fonte | Observação |
|---|---|---|---|
| `loja` | `invoice.store_fantasy`, senão `invoice.store_name` | S1, S4 | Preferência nossa. O nome fantasia pode ser o da filial |
| `cnpj` | `invoice.store_cnpj` | S1, S4 | Texto com 14 dígitos, sem pontuação |
| data de emissão | `invoice.issued_at` | S1, S4 | ISO 8601 com fuso |
| `itens[].nome` | `items[].name` | S1, S4 | S1 fala em "nome normalizado": pode diferir do cupom |
| `itens[].quantidade` | `items[].qty` | S1, S4 | Número, pode ser decimal |
| `itens[].valor unitário` | `items[].unit_price` | S1, S4 | |
| `itens[].total` | `items[].total_price` | S1 | Líquido, já com `discount`. Sem ele: `gross_total - discount` |
| `total` | `invoice.total_amount` | S1, S4 | Se é o valor final pago em todos os casos: não verificado |

Número de série do aparelho não aparece em nenhum exemplo.

## Cobertura

- **Modelos:** NF-e (55) e NFC-e (65) (S3). Só há exemplo de NFC-e.
- **UFs, com contradição entre as fontes:** S1 afirma as 27. S3 detalha:
  - suporte completo: BA, PE, AM, MG, PR, RS, GO, MT, MS "e outros";
  - via portal HTML, "em expansão": **SP, RJ, SC**;
  - "em breve": demais estados.

  Trate S3 como a leitura prudente e não prometa SP, RJ ou SC na interface. Cobertura real por UF: não verificada.
- **Certificado digital:** nenhuma fonte pede. Os únicos requisitos citados são chave e URL (S1). Se a NF-e modelo 55 funciona sem ele em todos os portais: não verificado.

## Erros

Via direta (S1):

| HTTP | Significado |
|---|---|
| 200 | Leitura feita |
| 400 | URL inválida ou campo obrigatório ausente |
| 401 | Chave inválida ou não informada |
| 422 | URL válida, mas nenhum item extraído |
| 429 | Limite mensal atingido |
| 504 | Tempo esgotado na consulta à Sefaz |

Via RapidAPI (S3): HTTP 200 sempre, com `ok: false` e `error` descrevendo o motivo (URL inválida, estado em expansão, Sefaz indisponível). Erros gerados pelo próprio RapidAPI antes de chegar à NFParse (chave inválida, sem assinatura, cota): formato não verificado.

O corpo dos erros na via direta não é documentado. Não há lista de valores de `error`, nem confirmação de que seja sempre texto.

## Limites e tempo

| Plano | Preço por mês | Consultas por mês | Fonte |
|---|---|---|---|
| Free (direto) / BASIC (RapidAPI) | US$ 0 | 100 | S1, S3 |
| PRO | US$ 4,99 | 1.000 | S1, S3 |
| ULTRA | US$ 19 | 10.000 | S1, S3 |

Preços lidos em 2026-12-24. No RapidAPI o limite dos três planos é rígido (`limitType: "hard"`) e o excedente tem preço 0 (S3). Na via direta, os planos pagos são contratados por e-mail, com atualização da chave em até 24 h (S1). Contador direto zera a cada 30 dias (S1).

- **Limite por minuto:** não documentado na via direta. Em S3 há um limite configurado no BASIC, mas desativado.
- **Se consulta com erro desconta da cota:** via direta não verificado; no RapidAPI, "a call to any endpoint is one request" (S3).
- **Cota restante:** o RapidAPI documenta `x-ratelimit-requests-limit`, `-remaining` e `-reset`, este em segundos (S7), sujeitos à configuração da API. Na via direta, não verificado.
- **Tempo de resposta:** S1 diz "< 3s" de média e, na mesma página, "entre 1s e 4s", com limite de 20 s. O RapidAPI exibe latência média de 6.421 (unidade não informada, provavelmente ms) e taxa de sucesso média de 50 (S3), sem informar o tamanho da amostra.

## Termos e privacidade

- **NFParse:** nenhum termo de uso ou política de privacidade encontrado (404 acima), e `termsOfService` é nulo em S3. Portanto, **uso em app de terceiros com a chave do próprio usuário: não verificado**, sem permissão nem proibição escrita. Contato publicado em S1: contato@nfparse.com.br.
- **RapidAPI (S8):** as condições de uso de cada API são "between API Providers and API Consumers (not Rapid)". O acesso é "non-transferable, non-sublicensable"; exige cadastro e mais de 18 anos. Não localizamos cláusula específica sobre chave do próprio usuário em app de terceiros.
- **Chave do RapidAPI:** é usada em toda a conta (S9), então um vazamento alcança outras APIs assinadas pela pessoa.
- **Dados:** S1 afirma que nada da nota é guardado. Não há política que detalhe registros de acesso. A interface deve avisar que a URL da nota sai do aparelho para a NFParse e, nessa via, também para o RapidAPI.

## O que tratar de forma defensiva

1. **Via explícita.** Guardar `direta` ou `rapidapi` junto da chave; não adivinhar. O prefixo `nfp_` serve só para avisar de possível troca.
2. **Sucesso exige tudo:** status 2xx, JSON válido, `ok === true`, `invoice` objeto e `items` lista. Aplicar a mesma regra nas duas vias, pois S1 e S3 divergem sobre códigos HTTP.
3. **`error` incerto:** aceitar texto, objeto ou ausência. Não decidir o fluxo pelo texto e não mostrá-lo cru; usar "falha do provedor" como padrão.
4. **Corpo que não é JSON:** HTML da hospedagem, corpo vazio ou erro do RapidAPI com outro formato.
5. **401** vira `chave-recusada` nas duas vias. **403** vira `chave-recusada` na via direta e `sem-acesso` no RapidAPI, onde também pode ser falta de assinatura, inclusive no plano grátis (não verificado). A mensagem cita as duas causas.
6. **429** vira "limite atingido", sem repetição automática. Ler `x-ratelimit-*` só se existir e for numérico.
7. **Tempo limite próprio acima de 20 s** (sugestão: 30 s), com cancelamento. Repetir só por ação da pessoa, porque a tentativa pode descontar da cota.
8. **Campos ausentes ou nulos:** `ean` é nulo em S4, `discount` falta em um item de S1 e `total_price` não aparece em S4. Validar todos e ignorar campos extras.
9. **Números:** aceitar número finito e texto numérico; recusar `NaN` e negativos. Ausência não vira zero. Converter para centavos com arredondamento.
10. **Não recalcular nem reprovar por soma:** em S1, 2,346 x 19,90 - 5,00 dá 41,69, e o exemplo traz 41,68. Prevalece o valor do provedor.
11. **Data:** validar o ISO e manter o dia do fuso informado, sem converter para UTC, para não deslocar o início da garantia.
12. **CNPJ:** manter como texto, remover pontuação e aceitar ausência. Não presumir só números, por causa do CNPJ alfanumérico.
13. **Conferir a nota:** se `access_key` vier e a chave for conhecida, comparar; divergência é erro.
14. **UF:** tratar `uf` como código numérico em texto. Não bloquear estados no app; avisar que SP, RJ e SC podem falhar.
15. **Lista vazia:** `ok: true` com `items: []` equivale ao 422. Oferecer os dados da loja, se houver, e completar à mão.
16. **Validar a URL antes do envio:** http ou https, com `p` ou `chNFe`, e só em site `.gov.br`. Um QR Code falso levaria a empresa a abrir qualquer endereço. A recusa acontece no aparelho, sem enviar nada. Preservar porta (S4 usa `:444`) e codificação (`%7C`), sem normalizar.
17. **Documento de quem comprou:** o endereço pode trazer CPF ou CNPJ, em `cDest` na versão 1 e em `idDest` na contingência da versão 3. Ele faz parte do endereço assinado, então não é removido: a tela avisa antes da consulta.
18. **Proteger a chave:** só HTTPS, sem registrar cabeçalhos, URL da nota ou resposta; não seguir redirecionamento para outro domínio com a chave.
19. **Contrato sem versão:** nenhuma política de mudança encontrada. Isolar o mapeamento e cair sempre no cadastro manual.

Antes de anunciar esta integração como testada, alguém com chave própria deve confirmar as duas vias, o corpo de cada erro, a 9ª chave do item e uma nota de SP.
