import { MARCOS_AVISO, MINUTOS_DO_AVISO } from '@app/core';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, FaixaAmarela, Tela, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { usePermissaoDeAvisos, type EstadoAvisos } from './usePermissaoDeAvisos';

const DIAS = `${MARCOS_AVISO.slice(0, -1).join(', ')} e ${MARCOS_AVISO.at(-1)}`;
const HORA = `${MINUTOS_DO_AVISO / 60}h`;

const SITUACOES = {
  concedida: {
    titulo: 'Avisos ligados',
    texto: 'Este aparelho deixa o app mostrar avisos.',
  },
  negada: {
    titulo: 'Avisos desligados',
    texto: 'Suas garantias continuam guardadas. Para receber avisos, ligue nos ajustes do sistema.',
  },
  'nao-pedida': {
    titulo: 'Avisos ainda não ligados',
    texto: 'Ao tocar em "Ligar avisos", o sistema pede a sua permissão.',
  },
} as const;

function situacao(estado: EstadoAvisos) {
  if (estado.tipo === 'carregando') return { titulo: 'Verificando os avisos', texto: null };
  if (estado.tipo === 'erro') {
    return {
      titulo: 'Não deu para verificar os avisos',
      texto: 'Suas garantias continuam guardadas.',
    };
  }
  if (estado.falhouAoAgendar) {
    return {
      titulo: 'Não deu para agendar os avisos',
      texto: 'A permissão está ligada, mas os avisos não foram atualizados agora.',
    };
  }
  return SITUACOES[estado.permissao];
}

export function TelaAvisos() {
  const { estado, ler, pedir } = usePermissaoDeAvisos();
  const [ocupado, setOcupado] = useState(false);
  const [semAjustes, setSemAjustes] = useState(false);
  const { titulo, texto } = situacao(estado);
  const tentarDeNovo =
    estado.tipo === 'erro' || (estado.tipo === 'pronto' && estado.falhouAoAgendar);
  const permissao = estado.tipo === 'pronto' ? estado.permissao : null;

  const executar = (acao: () => Promise<void>) => {
    setOcupado(true);
    void acao().finally(() => setOcupado(false));
  };
  const abrirAjustes = () => {
    setSemAjustes(false);
    Linking.openSettings().catch(() => setSemAjustes(true));
  };

  return (
    <Tela
      rodape={
        <>
          {tentarDeNovo && (
            <Botao titulo="Tentar de novo" ocupado={ocupado} aoTocar={() => executar(ler)} />
          )}
          {permissao === 'nao-pedida' && (
            <Botao titulo="Ligar avisos" ocupado={ocupado} aoTocar={() => executar(pedir)} />
          )}
          {(permissao === 'negada' || permissao === 'concedida') && (
            <Botao
              titulo="Abrir ajustes do sistema"
              variante={permissao === 'negada' ? 'primario' : 'contorno'}
              aoTocar={abrirAjustes}
            />
          )}
        </>
      }
    >
      <Cabecalho titulo="Avisos" apoio="Lembretes antes de a garantia acabar." />
      <FaixaAmarela style={estilos.faixa} accessibilityLiveRegion="polite">
        <Texto estilo="heading">{titulo}</Texto>
        {texto !== null && <Texto>{texto}</Texto>}
      </FaixaAmarela>
      <View style={estilos.textos}>
        <Texto>
          {`Avisamos ${DIAS} dias antes do fim, por volta das ${HORA}. O sistema pode atrasar um pouco.`}
        </Texto>
        <Texto cor="textMuted">
          O app agenda só os próximos avisos. Se você passar meses sem abri-lo, alguns podem não
          aparecer. Abrir o app atualiza a lista.
        </Texto>
        {semAjustes && (
          <Texto cor="textDanger" accessibilityLiveRegion="polite">
            Não deu para abrir os ajustes. Procure este app nos ajustes do aparelho.
          </Texto>
        )}
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  faixa: { gap: espaco.textStackGap },
  textos: {
    gap: espaco.rowGap,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: espaco.screenInline,
  },
});
