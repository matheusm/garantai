import { formatarChave, urlTrazComprador, type AlertaNota, type ConsultaNota } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Tela, Texto } from '../../componentes';
import { AlertasDaNota } from '../../recursos/cadastro';
import { espaco } from '../../tema';

export interface ConfirmacaoSefazProps {
  /** "Sefaz de Alagoas" */
  nome: string;
  consulta: ConsultaNota;
  alertas: readonly AlertaNota[];
  aviso: string | null;
  aoConsultar: () => void;
  aoPreencher: () => void;
  /** Só quando há chave de provedor guardada. */
  aoUsarProvedor?: () => void;
}

/** Caminho grátis: o mesmo site que o QR Code do cupom abre. */
export function ConfirmacaoSefaz(props: ConfirmacaoSefazProps) {
  const { nome, consulta, aviso, aoUsarProvedor } = props;
  return (
    <Tela
      rodape={
        <>
          <Botao titulo="Buscar os dados" aoTocar={props.aoConsultar} />
          <Botao variante="texto" titulo="Preencher à mão" aoTocar={props.aoPreencher} />
        </>
      }
    >
      <Cabecalho titulo={`Buscar na ${nome}?`} apoio={formatarChave(consulta.nota.chave)} />
      <AlertasDaNota alertas={props.alertas} />
      <View style={estilos.detalhes}>
        {aviso !== null && <Texto accessibilityRole="alert">{aviso}</Texto>}
        <Texto>
          É grátis. O app abre a nota no site da Sefaz e preenche loja, data e produtos.
        </Texto>
        <Texto cor="textMuted">
          {`O código da nota vai só para a ${nome}, como quando você aponta a câmera para o QR Code. O app não guarda CPF, nome nem endereço que estejam nela.`}
        </Texto>
        {consulta.urlQr !== null && urlTrazComprador(consulta.urlQr) && (
          <Texto cor="textMuted">
            O endereço desta nota já traz o CPF ou CNPJ de quem comprou.
          </Texto>
        )}
      </View>
      {aoUsarProvedor && (
        <Botao variante="texto" titulo="Usar um provedor com chave" aoTocar={aoUsarProvedor} />
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  detalhes: {
    gap: espaco.itemBlock,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.itemBlock,
  },
});
