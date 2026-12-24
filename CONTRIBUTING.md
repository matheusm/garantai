# Como contribuir

Correção de texto, teste em aparelho, código e fonte oficial ajudam. Ao participar, siga o [código de conduta](CODE_OF_CONDUCT.md).

## Antes de tudo: dados pessoais

**Não publique nota, CPF, chave de acesso ou chave de API** em issue, pull request, teste, log ou captura de tela. O QR Code da nota também conta. Nos testes, use dados inventados.

Se você publicou uma chave de API sem querer, troque a chave no provedor. Apagar o texto não basta.

## Mudança no código

1. Leia a [arquitetura](docs/ARCHITECTURE.md). Ela diz onde fica cada coisa.
2. Para mudança grande, abra uma issue antes e combine o caminho.
3. Rode `pnpm install` e faça a mudança com teste, inclusive do que pode dar errado.
4. Rode `pnpm check`. Se mexeu no site, rode também `pnpm build:site` e `pnpm check:site`.
5. No pull request, diga o que mudou, como você testou e o que não testou. Em mudança visual, junte uma captura com dados inventados.

Regras que as checagens cobram:

- nenhum arquivo de código com mais de 350 linhas;
- TypeScript estrito, sem desligar regra de lint nem pular teste;
- nada de `console`, porque um log pode levar chave ou dado da nota;
- cor e medida saem do tema, e nome e links saem de `packages/marca`.

## Informação jurídica

- Use fonte primária: a lei, a decisão do tribunal ou o órgão oficial. Abra o link e confira o trecho.
- Separe o que a lei diz, o que um tribunal decidiu em um caso e o que um órgão orienta.
- Não prometa resultado. Mostre as exceções junto da regra.
- Atualize a data de conferência só se você releu a fonte.

## Como incluir outro estado

A consulta direta à Sefaz fica em `packages/providers/src/sefaz/`. Hoje só atende Alagoas.

1. Abra uma nota sua pelo QR Code e veja se a página mostra os itens sem captcha. Com captcha, o estado não entra: não aceitamos código que o contorne.
2. Escreva `docs/providers/sefaz-<uf>.md` com endereços, respostas de erro, data e o que não foi verificado.
3. Crie o arquivo do estado no formato de `alagoas.ts` e registre em `ESTADOS`, em `index.ts`. Se a página for diferente, crie um leitor próprio.
4. Teste com uma página inventada, como `paginaSimulada.ts`. Nunca publique nota, chave ou CPF reais.

## Como criar um provedor

1. Leia a documentação oficial e escreva `docs/providers/<nome>.md`: formato, erros, custo, dados enviados, termos e o que não foi verificado. Use os três arquivos que já existem como modelo.
2. Acrescente o nome em `IDS_PROVEDORES`, em `packages/core/src/portos/provedorNota.ts`.
3. Crie `packages/providers/src/<nome>/` e exporte uma `DefinicaoProvedor`, o formato de `packages/providers/src/contrato.ts`.
4. Registre em `packages/providers/src/registro.ts`.
5. Explique custo e dados enviados em `apps/mobile/src/telas/provedores/textos.ts` e `apps/site/src/componentes/guia/provedores.ts`.
6. Teste com respostas simuladas: sucesso, chave recusada, falta de saldo, nota não encontrada, tempo esgotado e resposta fora do formato.

O adaptador precisa:

- usar o cliente HTTP recebido e enviar só o necessário;
- fazer um único envio por pedido, porque repetir pode cobrar de novo;
- devolver `ErroProvedor`, sem o texto cru da resposta;
- descartar dados de quem comprou;
- marcar valor ausente como `null`, nunca zero.

Enquanto ninguém consultar uma nota com chave real, a interface precisa dizer que a integração não foi testada.
