import {
  fimDaGarantia,
  formatarChave,
  formatarDataCurta,
  formatarReais,
  type Compra,
  type Produto,
} from '@app/core';
import { marca } from '@app/marca';
import { cores } from '../../tema';

const ENTIDADES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

/** Nome de loja e de produto vêm da nota ou da pessoa: nunca entram no HTML sem passar aqui. */
const escapar = (texto: string): string => texto.replace(/[&<>"']/g, (c) => ENTIDADES[c] ?? '');

const linha = (rotulo: string, valor: string | null): string =>
  valor === null ? '' : `<tr><th>${escapar(rotulo)}</th><td>${escapar(valor)}</td></tr>`;

const reais = (centavos: number | null): string | null =>
  centavos === null ? null : formatarReais(centavos);

const tabelaDoProduto = (produto: Produto): string => `<h2>${escapar(produto.nome)}</h2><table>
${linha('Quantidade', produto.quantidade === 1 ? null : String(produto.quantidade).replace('.', ','))}
${linha('Valor', reais(produto.valorCentavos))}
${linha('Número de série', produto.numeroSerie)}
${linha('Garantia até', produto.garantia && formatarDataCurta(fimDaGarantia(produto.garantia)))}
</table>`;

/** Documento de uma compra, para virar PDF. Só leva o que a pessoa guardou. */
export function htmlDoResumo(compra: Compra): string {
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>Resumo da compra</title><style>
body{font-family:system-ui,sans-serif;color:${cores.text};background:${cores.background};margin:40px}
h1{font-size:28px;margin:0 0 8px}h2{font-size:18px;margin:28px 0 8px}
p{color:${cores.textMuted};margin:0 0 20px}
table{width:100%;border-collapse:collapse}
th,td{border-bottom:1px dashed ${cores.divider};padding:10px 0;text-align:left;vertical-align:top}
th{color:${cores.textMuted};font-weight:400;width:40%}td{font-weight:600;overflow-wrap:anywhere}
</style></head><body>
<h1>Resumo da compra</h1>
<p>Feito no app ${escapar(marca.nome)} com os dados guardados pela pessoa. Não é a nota fiscal e não a substitui.</p>
<table>
${linha('Loja', compra.loja)}
${linha('Data da compra', formatarDataCurta(compra.dataCompra))}
${linha('Total da nota', reais(compra.totalCentavos))}
${linha('Código da nota', compra.chaveNota && formatarChave(compra.chaveNota))}
</table>
${compra.produtos.map(tabelaDoProduto).join('\n')}
</body></html>`;
}
