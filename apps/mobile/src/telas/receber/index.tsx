import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, FaixaAmarela, Tela, Texto } from '../../componentes';
import { explicarRecusa, resumoDoRascunho, TIPOS_ACEITOS } from '../../recursos/arquivos/captura';
import { cores } from '../../tema';
import { useRecebimento } from './useRecebimento';

export function TelaReceber() {
  const { estado, juntar, trocar, continuar, escolherOutro, desistir } = useRecebimento();
  switch (estado.tipo) {
    case 'guardando':
      return (
        <Tela>
          <Cabecalho titulo="Recebendo o arquivo" />
          <View accessibilityLiveRegion="polite">
            <ActivityIndicator
              accessibilityLabel="Guardando o arquivo"
              color={cores.text}
              size="large"
            />
          </View>
        </Tela>
      );
    case 'escolher': {
      const { aberto } = estado;
      return (
        <Aviso
          titulo="Você tem uma compra em aberto"
          apoio="O arquivo que chegou é da mesma compra?"
          acoes={
            <>
              <Botao titulo="Juntar a esta compra" aoTocar={() => juntar(aberto)} />
              <Botao variante="contorno" titulo="Começar outra" aoTocar={() => trocar(aberto)} />
              <Botao variante="texto" titulo="Não guardar o arquivo" aoTocar={desistir} />
            </>
          }
        >
          <FaixaAmarela style={estilos.faixa}>
            <Texto estilo="rowBold">{resumoDoRascunho(aberto)}</Texto>
            <Texto>Se começar outra, os dados e os arquivos desta serão apagados.</Texto>
          </FaixaAmarela>
        </Aviso>
      );
    }
    case 'recusados': {
      const { titulo, texto } = explicarRecusa(estado.nomes);
      const { rascunho } = estado;
      return (
        <Aviso
          titulo={titulo}
          apoio={texto}
          acoes={
            rascunho === null ? (
              <>
                <Botao titulo="Escolher outro" aoTocar={escolherOutro} />
                <Botao variante="texto" titulo="Agora não" aoTocar={desistir} />
              </>
            ) : (
              <Botao
                titulo="Continuar com os outros"
                rotulo="Continuar com os outros arquivos, que já foram guardados"
                aoTocar={() => continuar(rascunho)}
              />
            )
          }
        />
      );
    }
    case 'erro':
      return (
        <Aviso
          titulo={estado.mensagem.titulo}
          apoio={estado.mensagem.texto}
          acoes={
            <>
              <Botao titulo="Tentar de novo" aoTocar={estado.repetir} />
              <Botao variante="texto" titulo="Não guardar o arquivo" aoTocar={desistir} />
            </>
          }
        />
      );
    case 'ilegivel':
      return (
        <Aviso
          titulo="Não conseguimos abrir este arquivo"
          apoio={`Compartilhe de novo ou escolha o arquivo por aqui. ${TIPOS_ACEITOS}`}
          acoes={
            <>
              <Botao titulo="Escolher outro" aoTocar={escolherOutro} />
              <Botao variante="texto" titulo="Agora não" aoTocar={desistir} />
            </>
          }
        />
      );
    case 'vazio':
      return (
        <Aviso
          titulo="Nenhum arquivo chegou"
          apoio="No outro app, abra a nota, toque em Compartilhar e escolha este app. Você também pode escolher o arquivo por aqui."
          acoes={<Botao titulo="Guardar uma nota" aoTocar={escolherOutro} />}
        />
      );
  }
}

function Aviso({
  titulo,
  apoio,
  acoes,
  children,
}: {
  titulo: string;
  apoio: string;
  acoes: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Tela rodape={acoes}>
      <View accessibilityLiveRegion="polite">
        <Cabecalho titulo={titulo} apoio={apoio} />
      </View>
      {children}
    </Tela>
  );
}

const estilos = StyleSheet.create({ faixa: { gap: 4 } });
