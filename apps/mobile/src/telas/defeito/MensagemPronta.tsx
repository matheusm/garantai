import {
  LIMITE_TEXTO,
  TEXTO_DO_PEDIDO,
  type ModeloMensagem,
  type PedidoConsumidor,
} from '@app/core';
import { StyleSheet, View } from 'react-native';
import {
  Botao,
  Campo,
  ItemSelecionavel,
  LinhaAcao,
  LinhaPontilhada,
  Texto,
} from '../../componentes';
import { espaco } from '../../tema';
import type { EscolhaDaMensagem } from './textos';

const MODELOS: readonly { readonly modelo: ModeloMensagem; readonly titulo: string }[] = [
  { modelo: 'pedir-conserto', titulo: 'Pedir o conserto' },
  { modelo: 'conserto-atrasado', titulo: 'O conserto passou do prazo' },
  { modelo: 'garantia-negada', titulo: 'A garantia foi recusada' },
];

const PEDIDOS: readonly PedidoConsumidor[] = ['troca', 'dinheiro', 'abatimento'];

const comMaiuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

export interface MensagemProntaProps {
  aberta: boolean;
  aoAlternar: () => void;
  escolha: EscolhaDaMensagem;
  aoEscolher: (escolha: EscolhaDaMensagem) => void;
  podeAtraso: boolean;
  texto: string;
  editada: boolean;
  /** `null` volta ao texto original. */
  aoEditar: (texto: string | null) => void;
}

export function MensagemPronta(props: MensagemProntaProps) {
  const { aberta, aoAlternar, escolha, aoEscolher, podeAtraso, texto, editada, aoEditar } = props;
  return (
    <View>
      <View style={estilos.lateral}>
        <LinhaPontilhada />
        <LinhaAcao
          titulo="Mensagem pronta"
          acao={aberta ? 'Fechar' : 'Ler e editar'}
          aoTocar={aoAlternar}
        />
      </View>
      {aberta && (
        <>
          <View accessibilityRole="radiogroup">
            {MODELOS.filter(({ modelo }) => podeAtraso || modelo !== 'conserto-atrasado').map(
              ({ modelo, titulo }) => (
                <ItemSelecionavel
                  key={modelo}
                  papel="radio"
                  titulo={titulo}
                  selecionado={modelo === escolha.modelo}
                  aoTocar={() => aoEscolher({ modelo, pedido: null })}
                />
              ),
            )}
          </View>
          {escolha.modelo === 'conserto-atrasado' && (
            <View accessibilityRole="radiogroup">
              <Texto estilo="value" style={estilos.pergunta}>
                O que você quer pedir? Escolher é opcional.
              </Texto>
              {PEDIDOS.map((pedido) => (
                <ItemSelecionavel
                  key={pedido}
                  papel="radio"
                  titulo={comMaiuscula(TEXTO_DO_PEDIDO[pedido])}
                  selecionado={pedido === escolha.pedido}
                  aoTocar={() =>
                    aoEscolher({ ...escolha, pedido: pedido === escolha.pedido ? null : pedido })
                  }
                />
              ))}
            </View>
          )}
          <View style={estilos.texto}>
            <Campo
              rotulo="Texto da mensagem"
              ajuda="Leia e corrija antes de enviar. O que você mudar aqui não fica guardado."
              multiline
              style={estilos.variasLinhas}
              value={texto}
              // Junta vários campos: com o limite de um só, o Android cortaria o texto montado.
              maxLength={4 * LIMITE_TEXTO}
              onChangeText={aoEditar}
            />
            {editada && (
              <Botao
                titulo="Voltar ao texto original"
                variante="texto"
                aoTocar={() => aoEditar(null)}
              />
            )}
            <Texto cor="textMuted">
              Guarde o protocolo, as conversas e a ordem de serviço. Só informe CPF ou endereço em
              canal oficial da empresa, se ela pedir. Se não resolver, você pode procurar o Procon
              ou o consumidor.gov.br.
            </Texto>
          </View>
        </>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  // Sem isso, o Android centraliza o texto na altura do campo.
  variasLinhas: { textAlignVertical: 'top' },
  lateral: { paddingHorizontal: espaco.screenInline },
  pergunta: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.rowBlock },
  texto: {
    gap: espaco.rowGap,
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.rowBlock,
  },
});
