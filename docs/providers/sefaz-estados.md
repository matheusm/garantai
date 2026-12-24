# Consulta pública da NFC-e nos outros estados

Pesquisa de 24/12/2026. **Só Alagoas foi testada com nota real** ([detalhes](sefaz-al.md)). Nos outros 26, usamos uma chave inventada: ela mostra a página de erro, o captcha ou o bloqueio, mas não prova que uma nota de verdade abre.

Estas páginas não são APIs oficiais e podem mudar sem aviso.

## Situação

- **Provável**: o endereço do QR Code respondeu sem captcha e há código aberto que lê, ou diz ler, notas dali.
- **Depende do QR**: só um QR Code real decide.
- **Captcha**: apareceu antes da nota.
- **Bloqueio**: o site recusou o pedido ou exigiu login. Vale para o nosso teste, com `curl` em uma só rede. O celular de um morador pode ter outro resultado.

População em milhões, na estimativa de 2026 do [IBGE](https://servicodados.ibge.gov.br/api/v3/agregados/6579/periodos/-1/variaveis/9324?localidades=N3%5Ball%5D). "Leitor" diz se o leitor de Alagoas serve; "?" é não verificado.

| UF | Pop. | Situação | Certeza | Leitor | O que se viu |
|---|---|---|---|---|---|
| AL | 3,2 | **Funciona** | alta | sim | Nota real lida, sem captcha |
| RS | 11,2 | Provável | média | ? | GET simples. Código aberto indica as mesmas classes. Muda a mensagem de erro |
| PR | 12,0 | Provável | média | não | GET simples. O nome do item está em `txtTit2` |
| PE | 9,6 | Provável | média | ? | GET simples. A nota pode vir em XML, e não em HTML |
| MS | 2,9 | Provável | média | ? | GET simples. Código aberto indica as mesmas classes |
| AM | 4,4 | Provável | baixa | ? | GET simples, em ISO-8859-1. A evidência de nota aberta é de 2023 |
| CE | 9,3 | Provável | média | não | POST com resposta JSON e HTML dentro. Só respondeu em `http`: o certificado foi recusado |
| GO | 7,5 | Depende do QR | média | não | Mais de um pedido, com cookie. Há relato de 403 para quem não parece navegador |
| SE | 2,3 | Depende do QR | média | não | Relatos opostos sobre notas reais. A data tem outro rótulo |
| DF | 3,0 | Depende do QR | baixa | ? | QR inventado, v2 ou v3, foi para uma página com Turnstile |
| RR | 0,8 | Depende do QR | média | ? | Sem captcha. O CSS indica outro leiaute |
| TO | 1,6 | Depende do QR | média | não | POST interno que devolve XML, não chamado por nós. O QR v3 pode exigir captcha |
| BA | 14,9 | Depende do QR | média | não | QR v2 sem captcha; v3 foi para o captcha. Só respondeu em `http` |
| MG | 21,5 | Captcha | alta | não | Turnstile no QR |
| SC | 8,3 | Captcha | alta | ? | Turnstile no QR; `robots.txt` pede que robôs não acessem nada |
| RO | 1,8 | Captcha | alta | ? | Captcha de imagem no QR |
| PB | 4,2 | Captcha | média | ? | reCAPTCHA no formulário que o QR abre |
| PI | 3,4 | Captcha | média | não | hCaptcha na página que o QR abre |
| SP | 46,2 | Bloqueio | média | ? | "Request Rejected", com status 200 |
| RJ | 17,2 | Bloqueio | média | ? | Aviso de bloqueio por IP, com status 200 |
| PA | 8,8 | Bloqueio | média | ? | 410 até na página inicial. A causa não foi confirmada |
| MA | 7,0 | Bloqueio | média | ? | 403 do firewall. Certificado recusado em `https` |
| ES | 4,2 | Bloqueio | média | ? | O QR foi para um formulário da SVRS, e o envio dele pede login |
| MT | 4,0 | Bloqueio | baixa | ? | "Requisição Bloqueada", com status 200 |
| RN | 3,5 | Bloqueio | média | ? | 403 do firewall. Há relato de captcha no QR |
| AC | 0,9 | Bloqueio | média | ? | 403 do firewall. Certificado recusado em `https` |
| AP | 0,8 | Fora do ar | média | ? | 404 no QR e na chave. O portal da Sefaz abre |

## Endereços do QR Code

Conferidos na tabela da [sped-nfe](https://github.com/nfephp-org/sped-nfe/blob/master/storage/wsnfe_4.00_mod65.xml), salvo nota. Todos terminam em `.gov.br`. Onde o cupom traz `http` e o `https` responde, a tabela mostra `https`.

| UF | Endereço, antes de `?p=` |
|---|---|
| AC | `http://www.sefaznet.ac.gov.br/nfce/qrcode` |
| AL | `https://nfce.sefaz.al.gov.br/QRCode/consultarNFCe.jsp` |
| AM | `https://sistemas.sefaz.am.gov.br/nfceweb/consultarNFCe.jsp` |
| AP | `https://www.sefaz.ap.gov.br/nfce/nfcep.php` |
| BA | `http://nfe.sefaz.ba.gov.br/servicos/nfce/qrcode.aspx` |
| CE | `http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html` (1) |
| DF | `https://www.fazenda.df.gov.br/nfce/qrcode` |
| ES | `https://app.sefaz.es.gov.br/ConsultaNFCe/qrcode.aspx` |
| GO | `https://nfeweb.sefaz.go.gov.br/nfeweb/sites/nfce/danfeNFCe` |
| MA | `http://www.nfce.sefaz.ma.gov.br/portal/consultarNFCe.jsp` |
| MG | `https://portalsped.fazenda.mg.gov.br/portalnfce/sistema/qrcode.xhtml` |
| MS | `https://www.dfe.ms.gov.br/nfce/qrcode/` (2) |
| MT | `https://www.sefaz.mt.gov.br/nfce/consultanfce` |
| PA | `https://appnfc.sefa.pa.gov.br/portal/view/consultas/nfce/nfceForm.seam` |
| PB | `https://www.sefaz.pb.gov.br/nfce` |
| PE | `https://nfce.sefaz.pe.gov.br/nfce/consulta` |
| PI | `https://www.sefaz.pi.gov.br/nfce/qrcode` |
| PR | `https://www.fazenda.pr.gov.br/nfce/qrcode` |
| RJ | `https://consultadfe.fazenda.rj.gov.br/consultaNFCe/QRCode` |
| RN | `https://nfce.sefaz.rn.gov.br/consultarNFCe.aspx` (3) |
| RO | `https://www.nfce.sefin.ro.gov.br/consultanfce/consulta.jsp` |
| RR | `https://portalweb.sefaz.rr.gov.br/nfce/servlet/qrcode` (4) |
| RS | `https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx` (5) |
| SC | `https://sat.sef.sc.gov.br/nfce/consulta` |
| SE | `https://nfce.sefaz.se.gov.br/nfce/qrcode` (6) |
| SP | `https://www.nfce.fazenda.sp.gov.br/qrcode` |
| TO | `https://www.sefaz.to.gov.br/nfce/qrcode` |

1. A página não traz a nota. O [script dela](http://nfce.sefaz.ce.gov.br/js/app.js) faz `POST` em `/nfce/api/notasFiscal/qrcodev2/` ou `/qrcodev3/`.
2. Sem a barra final, o site volta para `http`.
3. Endereço novo, na [cópia da tabela do ENCAT de 15/12/2026](https://github.com/LMPrado-DZ23/open_notas_br/blob/HEAD/sources/oficiais/nfce-qrcode-uf-2026-12-15/qrcode-por-uf.html). A sped-nfe ainda traz `nfce.set.rn.gov.br`, que não respondeu.
4. Destino do redirecionamento de `www.sefaz.rr.gov.br/nfce/servlet/qrcode`. O endereço da sped-nfe deu 404.
5. Redireciona para `https://dfe-portal.svrs.rs.gov.br/Dfe/QrCodeNFce`, que também responde direto.
6. O cupom traz `www.nfce.se.gov.br`, com certificado inválido. Este é o endereço com certificado válido.

## O que falta

Um morador de cada estado precisa testar **uma nota própria**, no próprio celular. Não publique nem envie o QR Code, a chave, a foto ou a página: eles identificam a compra e podem trazer CPF. Basta informar:

- estado, data do teste e versão do QR Code (o número depois da primeira barra vertical);
- se a nota abriu no navegador e se pediu captcha ou login;
- se o app leu, ou qual erro mostrou;
- o formato: HTML ou XML, e se existem `tabResult`, `txtTit`, `Rqtd`, `RvlUnit`, `valor`, `txtMax` e `infos`.

Também não sabemos, em nenhum destes estados, como fica a nota cancelada, em contingência ou com desconto, nem o limite de consultas.

## Ordem sugerida

Primeiro a facilidade, depois a população.

1. **RS, PR, PE, MS e AM**: um GET em `https`. Bastam uma nota real e ajustes no leitor. Em PE, antes é preciso saber se a resposta é XML.
2. **GO, SE, DF e RR**: o QR Code real decide se vale fazer. GO exige mais de um pedido.
3. **CE, BA e TO**: há uma decisão antes do código. CE e BA só responderam sem criptografia. TO usa um endereço interno, sem documentação.
4. **SP, RJ, PA, MA, ES, MT, RN, AC e AP**: testar no celular de um morador. Se o app for recusado, parar.
5. **MG, SC, PB, PI e RO**: fora da leitura automática. A pessoa preenche à mão ou abre o site.

SP e RJ somam 63 milhões de pessoas, então vale pedir logo o teste do item 4 nesses dois.

### Cuidados no código

- Não disfarçar o app de navegador, não desligar a validação do certificado e não trocar a versão do QR Code para fugir da verificação.
- Não tentar a consulta pela chave quando o QR Code falhar: vimos captcha ou login nela em AM, BA, CE, DF, ES, GO, MG, MS, PB, PE, PI, PR, RR, SC, SE e TO. Hoje `EstadoSefaz` exige `pedidoDaChave`; ele teria de ser opcional.
- SP, RJ e MT bloqueiam com status 200. Reconhecer o texto, para não virar "nota não encontrada".
- Cada estado tem sua mensagem de nota inexistente, e o leitor atual só conhece a de Alagoas.
- O cliente HTTP do app recusa redirecionamento. No RS, ir direto ao endereço da SVRS (nota 5); em SE, a `https://nfce.sefaz.se.gov.br/portal/qrcode.jsp`. DF exige um caso próprio.
- O cliente lê a resposta como UTF-8, mas AM usa ISO-8859-1.
- Cortar os dados de quem comprou antes de ler, também em XML e JSON.

## APIs oficiais

Não encontramos API oficial aberta que leia uma nota pela chave. **Esta seção não teve segunda conferência.**

| Serviço | O que faz | Acesso |
|---|---|---|
| [Economiza Alagoas](https://economizaalagoas.sefaz.al.gov.br/desenvolvedor.htm) | Pesquisa de preços, com API | Manual não abriu |
| [Menor Preço Brasil](https://estado.rs.gov.br/desenvolvido-no-rs-aplicativo-menor-preco-brasil-ja-comparou-40-bilhoes-de-notas-fiscais-para-15-estados-e-df) (RS e outros) | Pesquisa de preços | Login gov.br; API não encontrada |
| Menor Preço, do Nota Paraná | Pesquisa de preços | API sem documentação oficial encontrada. Um projeto aberto relata que o estado negou a coleta automatizada |
| [Preço da Hora Bahia](https://precodahora.ba.gov.br/) | Pesquisa de preços | [Termos](https://precodahora.ba.gov.br/termos/termosecondicoes.pdf) só permitem uso pessoal e proíbem redistribuir |
| [Busca Preço](https://buscapreco.sefaz.am.gov.br/home) (AM) | Pesquisa de preços | Carrega reCAPTCHA. Tem "Dados Abertos", que não abrimos |
| Apps de PE, PB, MA e GO | Pesquisa de preços (em GO, combustíveis) | API não encontrada |
| `NFCeDownloadXML` (SP) | Baixa o XML pela chave | Certificado digital da própria empresa emitente |

**NF-e (modelo 55):** o [portal nacional](https://www.nfe.fazenda.gov.br/portal/consultaRecaptcha.aspx?tipoConsulta=resumo&tipoConteudo=7PhJ+gAVw2g=) tem hCaptcha, a [SVRS](https://dfe-portal.svrs.rs.gov.br/NFE/Consulta) exige login e MG tem Turnstile. Em SC, o formulário não mostrou captcha, mas a ajuda oficial cita um e o `robots.txt` proíbe robôs.

## Como foi testado

Em 24/12/2026, com `curl` e o User-Agent padrão dele, em uma só rede, com chave inventada de dígito válido. Nenhum captcha foi resolvido e nenhum bloqueio foi contornado. Uma segunda rodada refez ao menos um pedido em cada estado.

### Divergências

Vale a leitura mais cautelosa.

| UF | Pesquisa | Conferência | Ficou |
|---|---|---|---|
| ES | Depende do QR | O endereço desvia para a SVRS até sem chave | Bloqueio |
| PB | Depende do QR | Com o cookie da sessão, aparece reCAPTCHA | Captcha |
| TO | Provável | O servidor não foi testado; o QR v3 é duvidoso | Depende do QR |
| BA | Depende do QR | O v3 leva ao captcha | Depende do QR, só no v2 |
| PE | Leiaute parecido com o de AL | Evidência mais recente aponta XML | Não verificado |
| RS, RJ, PI | Certeza alta | Sem nota real | Média |
| AM, MT | Certeza média | Evidência velha (AM); um só tipo de pedido (MT) | Baixa |

### Sem segunda conferência

- Captcha na consulta pela chave em AM, CE, DF, GO, MG, MS, PE, PR e RR.
- Certificado recusado em `https` em AC, BA, CE e MA.
- CE: o `POST` do QR v3. PR: o QR v3. RR e TO: os redirecionamentos.
- PI: o script do hCaptcha. O aviso de captcha na página foi conferido.
- Quase todos os `robots.txt`; os termos de uso não foram procurados a fundo.

### Código aberto consultado

Serve de indício, não de prova: só lemos o código, e nada foi copiado. Procuramos chaves de nota nos arquivos ligados abaixo e não achamos; os dois arquivos em que apareceu uma sequência de 44 dígitos ficaram sem link.

- RS: [mercado-em-caixinhas](https://github.com/Matheuszl/mercado-em-caixinhas/blob/HEAD/src/lib/nfce-parse.ts), [api-cadastro-despesas](https://github.com/EduardoBllc/api-cadastro-despesas/blob/HEAD/app/services/nfce.py)
- PR, PE e MG: [cashola](https://github.com/matheushrc/cashola/tree/HEAD/src/models/nfce)
- MS: [atacadao-best-price](https://github.com/vini1009/atacadao-best-price/blob/HEAD/lib/receipt.ts)
- AM: [consultaNFE](https://github.com/ymoreiratiti/consultaNFE/blob/HEAD/src/consulta/am.ts)
- CE: [Homeowner](https://github.com/AbnerWillclefy/Homeowner/blob/HEAD/backend/internal/nfce/parse.go)
- GO: [finance.rb](https://github.com/RickHPotter/finance.rb/blob/HEAD/app/services/fiscal_receipts/goias_lookup.rb), [Mana](https://github.com/mana0206/Mana/blob/HEAD/lib/nfce.ts)
- SE: [divisor-contas](https://github.com/pedroeq-hash/divisor-contas/blob/HEAD/lib/nfce_reader.rb) lê; [getNF](https://github.com/SandroRoque/getNF/blob/HEAD/docs/decisions.md) relata recusa
- TO: [raiz](https://github.com/marcioecom/raiz/blob/HEAD/apps/api/internal/sefaz/sefaz.go)
- BA: [pynfce](https://github.com/matheuscas/pynfce/blob/HEAD/pynfce/states/ba.py)
- PA: [pontov3](https://github.com/AnderCSilva84/pontov3/blob/HEAD/CUPONS_FISCAIS.md)
- RN e outros: [meu-preco](https://github.com/pedromarquetti/meu-preco/blob/HEAD/internal/nfce/registry.go)
