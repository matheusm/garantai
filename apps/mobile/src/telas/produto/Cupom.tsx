import { formatarDataCurta, formatarReais, type Compra } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { LinhaPontilhada, Texto } from '../../componentes';
import type { EstiloTexto } from '../../tema';

/** Só o nome da loja, a data e os valores guardados. É um resumo, não a nota. */
export function Cupom({ compra }: { compra: Compra }) {
  return (
    <>
      <Texto estilo="rowBold">{compra.loja ?? 'Loja não informada'}</Texto>
      <Texto estilo="caption" cor="textMuted">
        {formatarDataCurta(compra.dataCompra)}
      </Texto>
      <LinhaPontilhada />
      {compra.produtos.map((produto) => (
        <Valor
          key={produto.id}
          nome={produto.nome}
          // Como no desenho, o "R$" aparece só no total.
          valor={
            produto.valorCentavos === null
              ? null
              : formatarReais(produto.valorCentavos).replace('R$ ', '')
          }
          estilo="caption"
        />
      ))}
      {compra.totalCentavos !== null && (
        <>
          <LinhaPontilhada />
          <Valor nome="Total" valor={formatarReais(compra.totalCentavos)} estilo="rowBold" />
        </>
      )}
    </>
  );
}

interface ValorProps {
  nome: string;
  valor: string | null;
  estilo: EstiloTexto;
}

function Valor({ nome, valor, estilo }: ValorProps) {
  return (
    <View style={estilos.valor}>
      <Texto estilo={estilo} style={estilos.nome}>
        {nome}
      </Texto>
      {valor !== null && <Texto estilo={estilo}>{valor}</Texto>}
    </View>
  );
}

const estilos = StyleSheet.create({
  valor: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 12,
    paddingTop: 2,
  },
  nome: { flexShrink: 1 },
});
