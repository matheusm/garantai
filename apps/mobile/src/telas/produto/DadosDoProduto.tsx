import { formatarChave, formatarDataCurta, formatarReais, type SituacaoGarantia } from '@app/core';
import { Fragment, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinhaDados, LinhaPontilhada, Texto } from '../../componentes';
import { copiarTexto } from '../../recursos/compartilhar';
import type { ProdutoAberto } from '../../recursos/nota';
import { espaco, tamanho } from '../../tema';

export interface DadosDoProdutoProps extends ProdutoAberto {
  situacao: SituacaoGarantia | null;
  aoCorrigir: () => void;
}

export function DadosDoProduto({ compra, produto, situacao, aoCorrigir }: DadosDoProdutoProps) {
  const linhas: (readonly [string, ReactNode])[] = [
    [
      'garantia',
      situacao ? (
        <Dado
          rotulo={situacao.estado === 'vencida' ? 'Garantia valeu até' : 'Garantia até'}
          valor={formatarDataCurta(situacao.fim)}
        />
      ) : (
        <Acao rotulo="Garantia" acao="Adicionar" aoTocar={aoCorrigir} />
      ),
    ],
    [
      'serie',
      produto.numeroSerie === null ? (
        <Acao rotulo="Número de série" acao="Adicionar" aoTocar={aoCorrigir} />
      ) : (
        <Dado rotulo="Número de série" valor={produto.numeroSerie} />
      ),
    ],
  ];
  // Com foto, o cupom não aparece, e estes dados não estariam em outro lugar da tela.
  if (compra.anexos.some(({ tipo }) => tipo === 'foto')) {
    linhas.push(
      ['loja', <Dado key="loja" rotulo="Loja" valor={compra.loja ?? 'Não informada'} />],
      [
        'compra',
        <Dado key="compra" rotulo="Compra" valor={formatarDataCurta(compra.dataCompra)} />,
      ],
    );
    if (produto.valorCentavos !== null) {
      linhas.push([
        'valor',
        <Dado key="valor" rotulo="Valor" valor={formatarReais(produto.valorCentavos)} />,
      ]);
    }
  }
  if (produto.testadoEm !== null) {
    linhas.push([
      'teste',
      <Dado key="teste" rotulo="Último teste" valor={formatarDataCurta(produto.testadoEm)} />,
    ]);
  }
  if (compra.chaveNota !== null) {
    linhas.push(['codigo', <CodigoDaNota key="codigo" chave={compra.chaveNota} />]);
  }
  return (
    <View style={estilos.bloco}>
      {linhas.map(([nome, linha], indice) => (
        <Fragment key={nome}>
          {indice > 0 && <LinhaPontilhada />}
          {linha}
        </Fragment>
      ))}
    </View>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <View style={estilos.dado}>
      <LinhaDados rotulo={rotulo} valor={valor} />
    </View>
  );
}

function Acao({ rotulo, acao, aoTocar }: { rotulo: string; acao: string; aoTocar: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${rotulo}, ${acao}`}
      onPress={aoTocar}
      style={({ pressed }) => [estilos.dado, estilos.acao, pressed && estilos.pressionada]}
    >
      <Texto estilo="label" cor="textMuted">
        {rotulo}
      </Texto>
      <Texto estilo="value">{acao}</Texto>
    </Pressable>
  );
}

function CodigoDaNota({ chave }: { chave: string }) {
  const [estado, setEstado] = useState<'Copiar' | 'Copiado' | 'Não deu para copiar'>('Copiar');
  const copiar = () =>
    copiarTexto(chave).then(
      () => setEstado('Copiado'),
      () => setEstado('Não deu para copiar'),
    );
  return (
    <View>
      <Acao rotulo="Código da nota" acao={estado} aoTocar={() => void copiar()} />
      <Texto estilo="caption" selectable style={estilos.codigo}>
        {formatarChave(chave)}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: espaco.screenInline },
  dado: { paddingVertical: espaco.rowDetailBlock },
  acao: {
    minHeight: tamanho.toqueMinimo,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: espaco.rowGap,
  },
  codigo: { paddingBottom: espaco.rowDetailBlock },
  pressionada: { opacity: 0.6 },
});
