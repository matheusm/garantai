# Sefaz de Alagoas: página pública da NFC-e

Observado em 24/12/2026, com uma nota real que o dono consultou. Nenhum dado dessa nota está no repositório. **Não é uma API oficial** e pode mudar sem aviso.

## Pedidos

| Caminho | Pedido | Observação |
|---|---|---|
| Endereço do QR Code | `GET https://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp?p=<chave>\|2\|1\|...` | É o que a câmera do celular abre |
| Chave de acesso | `POST https://nfce.sefaz.al.gov.br/consultarNFCe.htm` com `tipoAmbiente=1&chaveAcesso=<44>` | Formulário comum |

- Não apareceu captcha e não foi preciso cookie. Resposta em cerca de 0,1 s.
- Com `http`, o site devolveu 403. O app troca para `https`.
- A consulta do site [Economiza Alagoas](https://economizaalagoas.sefaz.al.gov.br/consultaNotaFiscal.htm) tem reCAPTCHA. O app não a usa nem tenta contornar.

## Resposta

HTML, sempre com status 200, inclusive nos erros.

| Dado | Onde está |
|---|---|
| Loja | `div.txtTopo` |
| CNPJ | texto "CNPJ:" |
| Itens | linhas de `table#tabResult`: `.txtTit`, `.Rqtd`, `.RvlUnit`, `.valor` |
| Total | `.totalNumb.txtMax` |
| Emissão e protocolo | `#infos` |
| Chave | `span.chave` |

A partir do título "Consumidor" vêm CPF, nome e endereço. O leitor corta esse trecho antes de ler.

| Mensagem | Quando apareceu | Erro no app |
|---|---|---|
| "Nota Fiscal não encontrada." | chave válida, mas inventada | `nota-nao-encontrada` |
| "URL inválida." ou "1 ou mais parâmetros inválidos." | QR incompleto ou com código errado | `codigo-recusado` |

## Não verificado

- Nota com muitos itens, com desconto, cancelada, em contingência ou de homologação.
- Limite de consultas e regra do site sobre leitura por aplicativo.
- API oficial do [Economiza Alagoas](https://economizaalagoas.sefaz.al.gov.br/desenvolvedor.htm): a página a descreve como pesquisa de preços. O manual não abriu (403), então não sabemos se consulta uma nota.
