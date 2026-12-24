import {
  AVISO_JURIDICO,
  calcularPrazoConserto,
  DEFEITO_QUE_VOLTA,
  EXCECOES_CONSERTO,
  formatarDataNumerica,
  formatarDiaMes,
  somarDias,
  type Conserto,
  type DataCivil,
  type PrazoConserto,
} from '@app/core';
import { StyleSheet, View } from 'react-native';
import { LinhaAcao, LinhaDados, LinhaPontilhada, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { TEXTO_DO_ERRO } from './registro';
import { prazoPassou, TEXTO_ALTERNATIVAS, textoDaContagem, tituloDaContagem } from './textos';
import { usePermissaoAvisos } from './usePermissaoAvisos';

export interface AcompanharConsertoProps {
  conserto: Conserto | null;
  hoje: DataCivil;
  aoEditar: () => void;
}

/** Registro do conserto e, junto do resultado, todas as exceções e o aviso jurídico. */
export function AcompanharConserto({ conserto, hoje, aoEditar }: AcompanharConsertoProps) {
  if (conserto === null) {
    return (
      <View style={estilos.bloco}>
        <LinhaAcao titulo="Data do pedido e protocolo" acao="Anotar" aoTocar={aoEditar} />
      </View>
    );
  }
  const conta = calcularPrazoConserto(conserto, hoje);
  return (
    <View style={estilos.bloco}>
      <LinhaAcao titulo="Registro do conserto" acao="Editar" aoTocar={aoEditar} />
      {conserto.protocolo !== null && <LinhaDados rotulo="Protocolo" valor={conserto.protocolo} />}
      {conserto.defeito !== null && <LinhaDados rotulo="Defeito" valor={conserto.defeito} />}
      {conserto.resolvidoEm !== null && (
        <LinhaDados rotulo="Resolvido em" valor={formatarDataNumerica(conserto.resolvidoEm)} />
      )}
      {conta.ok ? (
        <Resultado prazo={conta.valor} hoje={hoje} />
      ) : (
        <View style={estilos.grupo}>
          <Texto estilo="rowBold">Não deu para contar o prazo</Texto>
          <Texto cor="textDanger">{TEXTO_DO_ERRO[conta.erro]}</Texto>
        </View>
      )}
    </View>
  );
}

function Resultado({ prazo, hoje }: { prazo: PrazoConserto; hoje: DataCivil }) {
  return (
    <>
      {prazo.combinado && (
        <LinhaDados rotulo="Prazo combinado por escrito" valor={`${prazo.prazoDias} dias`} />
      )}
      {prazo.contagens.map((contagem) => (
        <View key={contagem.marco} accessible style={estilos.grupo}>
          <Texto estilo="rowBold">{tituloDaContagem(contagem)}</Texto>
          <Texto>{textoDaContagem(contagem, prazo)}</Texto>
        </View>
      ))}
      <Texto cor="textMuted">
        {prazo.contagens.length > 1
          ? 'A lei não detalha o dia em que a conta começa, por isso mostramos as duas. O primeiro dia não conta.'
          : 'O primeiro dia não conta.'}
      </Texto>
      {!prazo.resolvido && <AvisoDoPrazo prazo={prazo} hoje={hoje} />}
      {prazo.resolvido && <Texto>{DEFEITO_QUE_VOLTA}</Texto>}
      {prazoPassou(prazo) && <Texto>{TEXTO_ALTERNATIVAS}</Texto>}
      <Excecoes />
    </>
  );
}

/** O aviso segue a conta desde o pedido e sai no dia seguinte ao fim dela. */
function AvisoDoPrazo({ prazo, hoje }: { prazo: PrazoConserto; hoje: DataCivil }) {
  const { permissao, falhou, ligar } = usePermissaoAvisos();
  const avisoEm = somarDias(prazo.contagens[0].completaEm, 1);
  if (avisoEm <= hoje || permissao === null) return null;
  if (permissao === 'concedida') {
    return (
      <Texto cor="textMuted">{`Avisamos em ${formatarDiaMes(avisoEm)}, pela conta desde o pedido.`}</Texto>
    );
  }
  return (
    <View>
      <Texto>Os avisos estão desligados neste aparelho.</Texto>
      <LinhaAcao titulo="Avisar quando o prazo passar" acao="Ligar avisos" aoTocar={ligar} />
      {falhou && (
        <Texto cor="textDanger" accessibilityLiveRegion="polite">
          Não deu para ligar os avisos. Tente pelos ajustes do aparelho.
        </Texto>
      )}
    </View>
  );
}

function Excecoes() {
  return (
    <View>
      <Texto estilo="heading" accessibilityRole="header">
        Exceções que mudam essa conta
      </Texto>
      {EXCECOES_CONSERTO.map(({ codigo, titulo, texto, base }, posicao) => (
        <View key={codigo}>
          {posicao > 0 && <LinhaPontilhada />}
          <View accessible style={[estilos.grupo, estilos.excecao]}>
            <Texto estilo="value">{titulo}</Texto>
            <Texto cor="textMuted">{texto}</Texto>
            <Texto estilo="caption" cor="textMuted">
              {base}
            </Texto>
          </View>
        </View>
      ))}
      <Texto estilo="caption">{AVISO_JURIDICO}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { gap: espaco.rowGap, paddingHorizontal: espaco.screenInline },
  grupo: { gap: espaco.lineGap },
  excecao: { paddingVertical: espaco.rowBlock },
});
