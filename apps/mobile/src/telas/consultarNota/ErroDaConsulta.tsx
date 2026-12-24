import type { ErroProvedor } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, FaixaAmarela, Tela, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { ehProblemaDeChave, motivoDoErro, textoDaCobranca, textoDaEspera } from './textos';

export interface ErroDaConsultaProps {
  erro: ErroProvedor;
  provedor: string;
  aoPreencher: () => void;
  aoRepetir: () => void;
  aoVerChave: () => void;
  /** Volta à escolha do provedor, para quando repetir não adianta. */
  aoRecomecar: () => void;
}

export function ErroDaConsulta(props: ErroDaConsultaProps) {
  const { erro, provedor } = props;
  const semInternet = erro.codigo === 'sem-internet';
  const detalhes = [textoDaEspera(erro), textoDaCobranca(erro, provedor)].filter(
    (texto) => texto !== null,
  );
  return (
    <Tela
      rodape={
        <>
          <Botao
            titulo={semInternet ? 'Guardar assim' : 'Preencher à mão'}
            aoTocar={props.aoPreencher}
          />
          <SegundaAcao {...props} />
        </>
      }
    >
      <Cabecalho titulo="Não deu para consultar a nota" apoio={motivoDoErro(erro, provedor)} />
      <FaixaAmarela>
        <Texto estilo="heading">O código ficou salvo</Texto>
        <Texto>Ele está no rascunho desta compra.</Texto>
      </FaixaAmarela>
      <View style={estilos.detalhes}>
        {detalhes.map((texto) => (
          <Texto key={texto}>{texto}</Texto>
        ))}
        {erro.codigoOrigem !== null && (
          <Texto estilo="caption" cor="textMuted">
            {`Código do erro: ${erro.codigoOrigem}`}
          </Texto>
        )}
        {erro.idDoPedido !== null && (
          <Texto estilo="caption" cor="textMuted" selectable>
            {`Número do pedido, para o suporte da ${provedor}: ${erro.idDoPedido}`}
          </Texto>
        )}
      </View>
    </Tela>
  );
}

function SegundaAcao({ erro, aoRepetir, aoVerChave, aoRecomecar }: ErroDaConsultaProps) {
  if (ehProblemaDeChave(erro)) {
    return <Botao variante="texto" titulo="Ver chave" aoTocar={aoVerChave} />;
  }
  if (erro.podeRepetir) {
    return <Botao variante="texto" titulo="Tentar de novo" aoTocar={aoRepetir} />;
  }
  return <Botao variante="texto" titulo="Ver outras opções" aoTocar={aoRecomecar} />;
}

const estilos = StyleSheet.create({
  detalhes: {
    gap: espaco.textStackGap,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: espaco.itemBlock,
  },
});
