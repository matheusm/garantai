import {
  calcularPrazoConserto,
  DEFEITO_OCULTO,
  fimDaGarantia,
  formatarDataLonga,
  type Compra,
  type DataCivil,
  type Produto,
} from '@app/core';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, LinhaAcao, Tela, Texto } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { espaco } from '../../tema';
import { AcompanharConserto } from './AcompanharConserto';
import { FaixaPronto } from './FaixaPronto';
import { MensagemPronta } from './MensagemPronta';
import { Passos } from './Passos';
import {
  prazoPassou,
  itensProntos,
  nomeDoAnexo,
  textoDaMensagem,
  type EscolhaDaMensagem,
} from './textos';
import { useEnvio } from './useEnvio';

export interface PainelDefeitoProps {
  compra: Compra;
  produto: Produto;
  hoje: DataCivil;
  rascunho: RascunhoMensagem;
  aoMudarRascunho: (rascunho: RascunhoMensagem) => void;
  aoRegistrar: () => void;
}

export interface RascunhoMensagem {
  readonly escolha: EscolhaDaMensagem;
  /** `null` até a pessoa abrir ou fechar a mensagem. */
  readonly aberta: boolean | null;
  /** Do texto montado para o texto que a pessoa escreveu no lugar. */
  readonly edicoes: Readonly<Record<string, string>>;
}

const PEDIR_CONSERTO: EscolhaDaMensagem = { modelo: 'pedir-conserto', pedido: null };
export const MENSAGEM_INICIAL: RascunhoMensagem = {
  escolha: PEDIR_CONSERTO,
  aberta: null,
  edicoes: {},
};

export function PainelDefeito(props: PainelDefeitoProps) {
  const { compra, produto, hoje, rascunho, aoMudarRascunho, aoRegistrar } = props;
  const envio = useEnvio(compra);

  const { conserto, garantia } = produto;
  const fim = garantia && fimDaGarantia(garantia);
  const vencida = fim !== null && fim < hoje;
  const pedidoNoPrazo = conserto !== null && fim !== null && conserto.pedidoEm <= fim;
  const conta = conserto && calcularPrazoConserto(conserto, hoje);
  const podeAtraso = conta !== null && conta.ok && prazoPassou(conta.valor);
  const escolha =
    rascunho.escolha.modelo === 'conserto-atrasado' && !podeAtraso
      ? PEDIR_CONSERTO
      : rascunho.escolha;
  const aberta = rascunho.aberta ?? podeAtraso;

  const temArquivo = envio.arquivos.length > 0;
  const montada = textoDaMensagem(escolha, {
    compra,
    produto,
    temArquivo,
    semPrazo: vencida && !pedidoNoPrazo,
  });
  const mensagem = rascunho.edicoes[montada] ?? montada;
  const editar = (texto: string | null): void =>
    aoMudarRascunho({
      ...rascunho,
      edicoes: { ...rascunho.edicoes, [montada]: texto ?? montada },
    });
  const corrigirProduto = (): void => router.push(rotas.editarProduto(produto.id));

  return (
    <Tela
      rodape={
        <>
          {envio.recado && (
            <Texto cor={envio.recado.erro ? 'textDanger' : 'text'} accessibilityLiveRegion="polite">
              {envio.recado.texto}
            </Texto>
          )}
          <Botao
            titulo="Enviar mensagem"
            ocupado={envio.ocupado}
            aoTocar={() => envio.enviar(mensagem)}
          />
          <Botao
            titulo="Copiar mensagem pronta"
            variante="texto"
            desabilitado={envio.ocupado}
            aoTocar={() => envio.copiar(mensagem)}
          />
        </>
      }
    >
      <Cabecalho
        titulo={vencida ? 'O que fazer agora' : 'Vamos acionar a garantia'}
        apoio={produto.nome}
        abaixo={espaco.headerBottomSteps}
      />
      {vencida && (
        <View style={estilos.nota}>
          <Texto>
            {pedidoNoPrazo
              ? `O prazo que você cadastrou acabou em ${formatarDataLonga(fim)}. O pedido registrado é de antes disso.`
              : 'O prazo que você cadastrou acabou. Ainda pode valer a pena falar com a loja ou o fabricante.'}
          </Texto>
          {!pedidoNoPrazo && <Texto>{DEFEITO_OCULTO}</Texto>}
        </View>
      )}
      {garantia === null && (
        <View style={estilos.lateral}>
          <LinhaAcao
            titulo="O prazo da garantia não está cadastrado"
            acao="Adicionar"
            aoTocar={corrigirProduto}
          />
        </View>
      )}
      <FaixaPronto
        itens={itensProntos({
          arquivo: temArquivo,
          codigo: compra.chaveNota !== null,
          serie: produto.numeroSerie !== null,
        })}
        {...(produto.numeroSerie === null && { aoAdicionarSerie: corrigirProduto })}
      />
      <Passos />
      <AcompanharConserto conserto={conserto} hoje={hoje} aoEditar={aoRegistrar} />
      <MensagemPronta
        aberta={aberta}
        aoAlternar={() => aoMudarRascunho({ ...rascunho, aberta: !aberta })}
        escolha={escolha}
        aoEscolher={(nova) => aoMudarRascunho({ ...rascunho, escolha: nova })}
        podeAtraso={podeAtraso}
        texto={mensagem}
        editada={mensagem !== montada}
        aoEditar={editar}
      />
      {envio.arquivos.some(({ tipo }) => tipo === 'foto') && (
        <Texto cor="textMuted" style={estilos.arquivos}>
          A foto da nota pode levar junto o local e a hora em que foi feita.
        </Texto>
      )}
      {envio.arquivos.length > 1 && (
        <View style={estilos.arquivos}>
          <Texto cor="textMuted">
            {`A nota tem ${envio.arquivos.length} arquivos. O envio leva um por vez, começando pelo primeiro.`}
          </Texto>
          {envio.arquivos.map((anexo, posicao) => (
            <LinhaAcao
              key={anexo.id}
              titulo={nomeDoAnexo(anexo, posicao + 1)}
              acao="Enviar só este"
              aoTocar={() => envio.enviarArquivo(anexo)}
            />
          ))}
        </View>
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  nota: {
    gap: espaco.textStackGap,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.screenInline,
  },
  lateral: { paddingHorizontal: espaco.screenInline },
  arquivos: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.rowBlock },
});
