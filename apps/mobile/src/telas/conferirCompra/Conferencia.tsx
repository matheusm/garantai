import { errosDoRascunho, formatarDataCurta, type Rascunho } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Campo, LinhaDados, LinhaPontilhada, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import {
  AlertasDaNota,
  AnexosDoRascunho,
  BotaoOutroProduto,
  CamposDaCompra,
  comPrimeiroProduto,
  DescartarRascunho,
  LinhaConsultar,
  SituacaoDoRascunho,
  textoDosErros,
  type EdicaoRascunho,
} from '../../recursos/cadastro';
import { useHoje } from '../../servicos';
import { espaco } from '../../tema';
import { ItensDaNota } from './ItensDaNota';

/** Sem lista lida da nota, o produto é um só e a pessoa digita o nome. */
const produtoDigitado = ({ origem, itens }: Rascunho): boolean =>
  itens.length === 0 || (origem !== 'provedor' && itens.length === 1);

function apoioDaTela(digitado: boolean, { origem, itens }: Rascunho): string {
  if (digitado) return 'Preencha o que faltar antes de seguir.';
  const total = itens.length;
  if (origem !== 'provedor')
    return `${total} produtos nesta compra. Confira a data antes de seguir.`;
  const achados = total === 1 ? 'Achamos 1 item' : `Achamos ${total} itens`;
  return `${achados}. Confira a data antes de seguir.`;
}

export function Conferencia({ rascunho, edicao }: { rascunho: Rascunho; edicao: EdicaoRascunho }) {
  const hoje = useHoje();
  // Decidido na entrada: os campos não podem sumir enquanto a pessoa digita neles.
  const [digitado] = useState(() => produtoDigitado(rascunho));
  const [corrigindo, setCorrigindo] = useState(
    () => digitado || rascunho.dataCompra === null || rascunho.dataCompra > hoje,
  );
  const [seguindo, setSeguindo] = useState(false);
  const pendencia = textoDosErros(errosDoRascunho(rascunho, hoje));

  const continuar = async () => {
    setSeguindo(true);
    if (await edicao.concluir()) router.push(rotas.prazo);
    setSeguindo(false);
  };

  return (
    <Tela
      rodape={
        <>
          {!corrigindo && (
            <Botao
              variante="texto"
              titulo="Corrigir ou juntar outra página"
              aoTocar={() => setCorrigindo(true)}
            />
          )}
          <Botao
            titulo="Continuar"
            desabilitado={pendencia !== null}
            ocupado={seguindo}
            aoTocar={() => void continuar()}
          />
          <SituacaoDoRascunho situacao={edicao.situacao} pendencia={pendencia} />
        </>
      }
    >
      <Cabecalho
        titulo={digitado ? 'Confira a compra' : 'Qual produto tem garantia?'}
        apoio={apoioDaTela(digitado, rascunho)}
        abaixo={espaco.headerBottomReview}
      />
      <AlertasDaNota alertas={rascunho.alertas} />
      {corrigindo ? (
        <View style={estilos.campos}>
          <CamposDaCompra rascunho={rascunho} mudar={edicao.mudar} />
          {digitado && (
            <Campo
              rotulo="Nome do produto"
              value={rascunho.itens[0]?.nome ?? ''}
              onChangeText={(nome) => edicao.mudar((atual) => comPrimeiroProduto(atual, { nome }))}
            />
          )}
        </View>
      ) : (
        <ResumoDaCompra rascunho={rascunho} />
      )}
      {!digitado && (
        <ItensDaNota
          itens={rascunho.itens}
          aoTocar={(tocado) =>
            edicao.mudar((atual) => ({
              ...atual,
              itens: atual.itens.map((item, i) =>
                i === tocado ? { ...item, escolhido: !item.escolhido } : item,
              ),
            }))
          }
        />
      )}
      {corrigindo && (
        <View style={estilos.campos}>
          {digitado ? (
            <BotaoOutroProduto rascunho={rascunho} edicao={edicao} />
          ) : (
            <Botao
              variante="contorno"
              titulo="Adicionar produto que faltou"
              aoTocar={() => router.push({ pathname: rotas.preencherAMao, params: { novo: '1' } })}
            />
          )}
          <LinhaConsultar rascunho={rascunho} />
          <AnexosDoRascunho anexos={rascunho.anexos} edicao={edicao} />
          <DescartarRascunho edicao={edicao} />
        </View>
      )}
    </Tela>
  );
}

function ResumoDaCompra({ rascunho }: { rascunho: Rascunho }) {
  const { loja, dataCompra } = rascunho;
  return (
    <View style={estilos.margem}>
      <LinhaPontilhada />
      <View style={estilos.resumo}>
        <LinhaDados rotulo="Loja" valor={loja ?? 'Não informada'} />
        <LinhaDados
          rotulo="Data da compra"
          valor={dataCompra === null ? 'Falta preencher' : formatarDataCurta(dataCompra)}
        />
      </View>
      <LinhaPontilhada />
    </View>
  );
}

const estilos = StyleSheet.create({
  margem: { paddingHorizontal: espaco.screenInline },
  resumo: { gap: espaco.buttonGap, paddingVertical: espaco.itemBlock },
  campos: {
    gap: espaco.itemBlock,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.itemBlock,
  },
});
