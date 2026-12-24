import { formatarDataCurta, type DataCivil, type PrazoGarantia, type Rascunho } from '@app/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, LinhaAcao, LinhaPontilhada, Tela, Texto } from '../../componentes';
import type { EdicaoRascunho } from '../../recursos/cadastro';
import { espaco } from '../../tema';
import { mesesPorExtenso, OpcoesDePrazo } from './OpcoesDePrazo';
import { PainelEntrega } from './PainelEntrega';
import { PainelMeses } from './PainelMeses';
import { PainelPermissao } from './PainelPermissao';
import { Resultado } from './Resultado';
import { useGuardar } from './useGuardar';

export interface PrazosProps {
  rascunho: Rascunho;
  dataCompra: DataCivil;
  /** De onde a garantia conta: o dia da entrega ou, sem ele, o da compra. */
  inicio: DataCivil;
  /** Posições dos produtos escolhidos. Cada um tem o próprio prazo. */
  escolhidos: readonly number[];
  edicao: EdicaoRascunho;
  aoGuardar: (rascunho: Rascunho | null) => void;
}

export function Prazos(props: PrazosProps) {
  const { rascunho, dataCompra, inicio, escolhidos, edicao, aoGuardar } = props;
  const [passo, setPasso] = useState(0);
  const [painel, setPainel] = useState<'outro' | 'estendida' | 'entrega' | null>(null);
  const guardar = useGuardar(edicao, aoGuardar);
  const { avisos } = guardar;

  const atual = Math.min(passo, escolhidos.length - 1);
  const indice = escolhidos[atual] ?? 0;
  const item = rascunho.itens[indice];
  const prazo = item?.prazo ?? null;
  const ultimo = atual === escolhidos.length - 1;
  const mesesAMais = prazo?.estendida?.tipo === 'meses' ? prazo.estendida.meses : null;

  const mudarPrazo = (novo: PrazoGarantia | null) => {
    setPainel(null);
    edicao.mudar((antes) => ({
      ...antes,
      itens: antes.itens.map((i, posicao) => (posicao === indice ? { ...i, prazo: novo } : i)),
    }));
  };
  const escolherMeses = (meses: number) =>
    mudarPrazo({ meses, estendida: prazo?.estendida ?? null });
  const avancar = () => {
    if (ultimo) void guardar.tentar();
    else setPasso(atual + 1);
  };

  const guardarOuTentar = guardar.falha === null ? 'Guardar' : 'Tentar de novo';
  return (
    <Tela
      // Produto novo, tela do começo: sem isto, a rolagem do anterior continuaria.
      key={atual}
      rodape={
        <>
          {guardar.falha !== null && (
            <Texto cor="textDanger" accessibilityRole="alert">
              {guardar.falha}
            </Texto>
          )}
          <Botao
            titulo={ultimo ? guardarOuTentar : 'Próximo produto'}
            desabilitado={prazo === null}
            ocupado={guardar.ocupado}
            aoTocar={avancar}
          />
          {prazo === null && (
            <Botao
              variante="texto"
              titulo={ultimo ? 'Guardar sem prazo' : 'Seguir sem prazo'}
              desabilitado={guardar.ocupado}
              aoTocar={avancar}
            />
          )}
          {atual > 0 && (
            <Botao
              variante="texto"
              titulo="Produto anterior"
              desabilitado={guardar.ocupado}
              aoTocar={() => setPasso(atual - 1)}
            />
          )}
        </>
      }
    >
      <Cabecalho
        titulo="Quanto tempo de garantia?"
        apoio="Em meses. Está no manual ou no certificado."
        // Menos que no desenho: a linha da entrega entrou depois, e a data final precisa caber.
        abaixo={espaco.itemBlock}
      />
      <View style={estilos.corpo}>
        <View style={estilos.produto}>
          <Texto estilo="heading">{item?.nome}</Texto>
          {escolhidos.length > 1 && (
            <Texto estilo="caption" cor="textMuted">
              {`Produto ${atual + 1} de ${escolhidos.length}`}
            </Texto>
          )}
        </View>
        <OpcoesDePrazo
          meses={prazo?.meses ?? null}
          aoEscolher={escolherMeses}
          aoPedirOutro={() => setPainel('outro')}
        />
        <View>
          <LinhaPontilhada />
          <LinhaAcao
            titulo={
              inicio === dataCompra
                ? 'Recebeu em outro dia?'
                : `Recebido em ${formatarDataCurta(inicio)}`
            }
            acao="Mudar"
            acaoForte
            aoTocar={() => setPainel('entrega')}
          />
          <LinhaPontilhada />
          {prazo !== null && (
            <LinhaAcao
              titulo={
                mesesAMais === null
                  ? 'Comprou garantia estendida?'
                  : `Garantia estendida: mais ${mesesPorExtenso(mesesAMais)}`
              }
              acao={mesesAMais === null ? 'Somar' : 'Mudar'}
              acaoForte
              aoTocar={() => setPainel('estendida')}
            />
          )}
          {prazo !== null && <LinhaPontilhada />}
        </View>
      </View>
      <Resultado
        inicio={inicio}
        contaDaEntrega={inicio !== dataCompra}
        prazo={prazo}
        permissao={avisos.permissao}
        vaiPedirPermissao={guardar.primeiraGarantia}
        aoLigarAvisos={() => void avisos.ligar()}
      />
      {painel === 'entrega' && (
        <PainelEntrega
          dataCompra={dataCompra}
          inicial={inicio === dataCompra ? null : inicio}
          aoConfirmar={(recebidoEm) => {
            setPainel(null);
            edicao.mudar((antes) => ({ ...antes, recebidoEm }));
          }}
          aoFechar={() => setPainel(null)}
        />
      )}
      {painel === 'outro' && (
        <PainelMeses
          titulo="Outro prazo"
          ajuda="Um ano são 12 meses."
          inicial={prazo?.meses ?? null}
          aoConfirmar={escolherMeses}
          aoFechar={() => setPainel(null)}
        />
      )}
      {painel === 'estendida' && prazo !== null && (
        <PainelMeses
          titulo="Garantia estendida"
          ajuda="Quantos meses ela soma ao prazo do fabricante."
          inicial={mesesAMais}
          aoConfirmar={(meses) => mudarPrazo({ ...prazo, estendida: { tipo: 'meses', meses } })}
          aoFechar={() => setPainel(null)}
          {...(mesesAMais !== null && {
            aoTirar: () => mudarPrazo({ ...prazo, estendida: null }),
          })}
        />
      )}
      {guardar.explicando && (
        <PainelPermissao
          aoPermitir={() => void guardar.permitirEGuardar()}
          aoRecusar={() => void guardar.guardarSemPedir()}
          aoFechar={guardar.desistir}
        />
      )}
    </Tela>
  );
}

const estilos = StyleSheet.create({
  corpo: {
    flexGrow: 1,
    gap: espaco.itemBlock,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.itemBlock,
  },
  produto: { gap: espaco.textStackTight },
});
