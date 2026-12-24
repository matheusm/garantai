# Como ler nota fiscal pelo QR Code (NFC-e e NF-e)

Guia para quem quer obter loja, data, itens e valor de uma nota fiscal brasileira em um app ou script. Pesquisa de 24/12/2026, feita para o [Garantaí](../README.md), app open source de notas e garantias.

## Resposta curta

1. O QR Code do cupom (NFC-e) é um endereço da Sefaz do estado, com a **chave de acesso** de 44 posições.
2. A chave dá estado, ano, mês, CNPJ de quem emitiu e tipo da nota. **Não dá itens nem valor.**
3. Os itens vêm da página pública da Sefaz ou de um serviço pago. Não encontramos API oficial aberta que leia uma nota pela chave.
4. A página muda por estado: em alguns abre direto, em outros há captcha ou bloqueio.

## O que há na chave de acesso

| Posições | O que é |
|---|---|
| 1 e 2 | Código do estado |
| 3 a 6 | Ano e mês da emissão |
| 7 a 20 | CNPJ do emitente. Pode ter letras |
| 21 e 22 | Modelo: `65` é NFC-e, `55` é NF-e e `59` é CF-e SAT |
| 23 a 25 | Série |
| 26 a 34 | Número da nota |
| 35 | Forma de emissão. Na NFC-e, `9` é contingência |
| 36 a 43 | Código numérico |
| 44 | Dígito verificador, módulo 11 |

O código que lê e confere isso, em TypeScript e sem dependência de framework, está em [`packages/core/src/nota`](../packages/core/src/nota). Ele não está publicado no npm; a licença MIT permite copiar.

## O que há no QR Code

- **Versões 2 e 3:** `?p=<chave>|<versão>|<ambiente>|...`
- **Versão 1:** `?chNFe=<chave>&...&dhEmi=<data em hexadecimal>&vNF=<total>&...`
- **Emitida em contingência:** traz também o dia e o valor total.

O endereço pode trazer o CPF de quem comprou. Trate o QR Code como dado pessoal.

## Caminho 1: a página pública da Sefaz

É grátis e não pede chave de API, mas não é uma API oficial e pode mudar sem aviso.

- **Alagoas funciona.** Um `GET` no endereço do QR Code devolve HTML com loja, data, itens e valor, sem captcha. Testado com uma nota real. [Detalhes](providers/sefaz-al.md) e [código](../packages/providers/src/sefaz).
- **RS, PR, PE, MS, AM e CE são prováveis**, ainda sem teste com nota real.
- **MG, SC, PB, PI e RO mostraram captcha.** Este projeto não contorna captcha.
- **SP, RJ e outros recusaram nosso teste.** No celular de um morador pode ser diferente.

A tabela completa, com os endereços dos 26 estados e do DF, está em [Consulta pública da NFC-e nos outros estados](providers/sefaz-estados.md).

## Caminho 2: um serviço de consulta

Preços lidos nos sites em 24/12/2026. **Nenhum foi testado por nós com chave real.**

| Serviço | O que precisa | Para testar | Pesquisa |
|---|---|---|---|
| [Infosimples](https://infosimples.com/consultas/precos/) | Chave de acesso | Crédito inicial, com validade. Depois, mínimo mensal | [infosimples.md](providers/infosimples.md) |
| [FiscalAPI](https://fiscalapi.com.br/precos/) | Chave de acesso | Chave de teste só com dados de teste. Nota real pede plano pago | [fiscalapi.md](providers/fiscalapi.md) |
| [NFParse](https://nfparse.com.br/) | Endereço do QR Code | Plano grátis com limite por mês | [nfparse.md](providers/nfparse.md) |

Há um adaptador para cada um em [`packages/providers`](../packages/providers), com o mesmo formato de resposta.

## NF-e de compra pela internet

A NF-e (modelo 55) não tem o QR Code do cupom. O DANFE traz a chave em código de barras. No [portal nacional](https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=resumo&tipoConteudo=7PhJ+gAVw2g=), a consulta tem captcha. Se você tem o **XML**, os itens já estão nele: peça à loja.

## A nota mostra o prazo de garantia?

Não há um campo próprio. Algumas lojas escrevem no texto livre. O prazo costuma estar no manual ou no certificado.

## Cuidados

- Consulte só notas suas, uma por vez e a pedido da pessoa.
- A página pode mostrar CPF, nome e endereço. Descarte antes de guardar.
- Não publique QR Code, chave, foto ou página de uma nota em issue, teste ou log.
- Não contorne captcha nem bloqueio.

## Ajude a completar

Mora em um estado sem teste? Use uma nota sua e conte só o resultado em [Testei no meu estado](https://github.com/matheusm/garantai/issues/new?template=testei-no-meu-estado.yml). Para escrever o leitor, veja [Como incluir outro estado](../CONTRIBUTING.md#como-incluir-outro-estado).
