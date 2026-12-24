import { situacaoDaGarantia, trocarProduto, type Id } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Botao, Tela, Texto } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import {
  ComProduto,
  fecharTela,
  MensagemDeErro,
  NumeroGigante,
  type ProdutoAberto,
} from '../../recursos/nota';
import { useHoje, useServicos } from '../../servicos';
import { espaco, tamanho } from '../../tema';
import { textosDoLembrete } from './textos';

/** Tela baixa usa um número menor (SPEC, seção 8). */
const TELA_BAIXA = 700;
const NUMERO_EM_TELA_BAIXA = 160;

export interface TelaLembreteProps {
  produtoId: Id;
}

export function TelaLembrete({ produtoId }: TelaLembreteProps) {
  return <ComProduto id={produtoId}>{(aberto) => <Lembrete {...aberto} />}</ComProduto>;
}

function Lembrete({ compra, produto }: ProdutoAberto) {
  const { compras, relogio } = useServicos();
  const hoje = useHoje();
  const [gravacao, setGravacao] = useState<'parada' | 'gravando' | 'falhou'>('parada');
  const situacao = produto.garantia && situacaoDaGarantia(produto.garantia, hoje);
  const textos = textosDoLembrete(produto.nome, situacao);

  const registrarTeste = async () => {
    setGravacao('gravando');
    try {
      await compras.salvar(trocarProduto(compra, { ...produto, testadoEm: hoje }, relogio.agora()));
      fecharTela();
    } catch {
      setGravacao('falhou');
    }
  };

  return (
    <Tela
      fundo="amarelo"
      rodape={
        <>
          {gravacao === 'falhou' && (
            <MensagemDeErro texto="Não deu para registrar o teste. Tente de novo." cor="text" />
          )}
          <Botao
            titulo="Encontrei um defeito"
            aoTocar={() => router.push(rotas.defeito(produto.id))}
          />
          <Botao
            titulo="Está tudo funcionando"
            estilo="rowStrong"
            variante="texto"
            ocupado={gravacao === 'gravando'}
            aoTocar={() => void registrarTeste()}
            style={estilos.segundaAcao}
          />
          <Botao
            titulo="Agora não"
            variante="texto"
            desabilitado={gravacao === 'gravando'}
            aoTocar={fecharTela}
          />
        </>
      }
    >
      <Contagem {...textos} />
      <View style={estilos.oQueFazer}>
        <Texto estilo="heading" accessibilityRole="header">
          {textos.subtitulo}
        </Texto>
        <Texto estilo="bodyLarge">{textos.orientacao}</Texto>
      </View>
    </Tela>
  );
}

interface ContagemProps {
  frase: string;
  numero: number | null;
  complemento: string;
}

function Contagem({ frase, numero, complemento }: ContagemProps) {
  const { width, height, fontScale } = useWindowDimensions();
  const rotulo = [frase, numero, complemento].filter((parte) => parte !== null).join(' ');
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={numero === null ? `${frase}. ${complemento}` : rotulo}
      style={estilos.contagem}
    >
      <Texto estilo="reminderLead">{frase}</Texto>
      {numero !== null && (
        <NumeroGigante
          valor={numero}
          estilo="countdownFull"
          larguraLivre={width - 2 * espaco.screenInline}
          ampliacao={fontScale}
          desejado={height < TELA_BAIXA ? NUMERO_EM_TELA_BAIXA : undefined}
        />
      )}
      <Texto estilo="title">{complemento}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  // 72 no desenho, menos os 62 da barra de status.
  contagem: { paddingHorizontal: espaco.screenInline, paddingTop: 10 },
  oQueFazer: { gap: 14, paddingHorizontal: espaco.screenInline, paddingTop: 36 },
  // A base já separa as ações em 4; o desenho pede 12.
  segundaAcao: { minHeight: tamanho.buttonTextReminder, marginTop: 8 },
});
