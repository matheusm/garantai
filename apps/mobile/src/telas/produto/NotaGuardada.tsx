import type { Anexo, Compra } from '@app/core';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Botao, LinhaAcao, Texto, useLetraAmpliada } from '../../componentes';
import { MensagemDeErro, principalPrimeiro } from '../../recursos/nota';
import { espaco } from '../../tema';
import { Papel, PapelAusente } from './Papel';
import { useNota, type NotaAberta } from './useNota';

const TITULO_SALVAR: Readonly<Record<Anexo['tipo'], string>> = {
  pdf: 'Baixar PDF',
  foto: 'Salvar foto',
  xml: 'Baixar XML',
};

/** Mostra um arquivo por vez. Quando a compra tem vários, a linha de baixo passa para o próximo. */
export function NotaGuardada({ compra }: { compra: Compra }) {
  const anexos = principalPrimeiro(compra.anexos);
  const [posicao, setPosicao] = useState(0);
  const indice = posicao < anexos.length ? posicao : 0;
  const anexo = anexos[indice] ?? null;
  return (
    <>
      <Arquivo key={anexo?.id ?? 'sem-arquivo'} compra={compra} anexo={anexo} />
      {anexos.length > 1 && (
        <View style={estilos.lateral}>
          <LinhaAcao
            titulo={`Arquivo ${indice + 1} de ${anexos.length}`}
            acao="Ver próximo"
            aoTocar={() => setPosicao((indice + 1) % anexos.length)}
          />
        </View>
      )}
    </>
  );
}

const perguntarTroca = ({ escolher, tirar }: NotaAberta) =>
  Alert.alert(
    'Trocar ou tirar este arquivo?',
    'O arquivo atual será apagado do app. Os dados da compra continuam guardados.',
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Trocar', onPress: escolher },
      { text: 'Tirar', style: 'destructive', onPress: tirar },
    ],
  );

function Arquivo({ compra, anexo }: { compra: Compra; anexo: Anexo | null }) {
  const nota = useNota(compra, anexo);
  const ampliada = useLetraAmpliada();
  const disponivel = nota.ausente ? null : anexo;
  const botao = ampliada ? undefined : estilos.botaoAoLado;
  return (
    <>
      {nota.ausente ? (
        <PapelAusente />
      ) : (
        <Papel
          compra={compra}
          anexo={anexo}
          uri={nota.uri}
          aoAbrir={nota.abrir}
          aoFalharImagem={nota.marcarAusente}
        />
      )}
      <View style={[estilos.lateral, estilos.acoes]}>
        <View style={!ampliada ? estilos.ladoALado : estilos.empilhados}>
          <Botao
            titulo={disponivel ? 'Compartilhar' : 'Compartilhar resumo'}
            variante="contorno"
            ocupado={nota.ocupada === 'compartilhar'}
            aoTocar={nota.compartilhar}
            style={botao}
          />
          {disponivel ? (
            <Botao
              titulo={TITULO_SALVAR[disponivel.tipo]}
              variante="contorno"
              ocupado={nota.ocupada === 'salvar'}
              aoTocar={nota.salvar}
              style={botao}
            />
          ) : (
            <Botao
              titulo={nota.ausente ? 'Escolher outro' : 'Juntar nota'}
              variante="contorno"
              ocupado={nota.ocupada === 'escolher'}
              aoTocar={nota.escolher}
              style={botao}
            />
          )}
        </View>
        {anexo !== null && (
          <View>
            <Botao
              titulo="Juntar outro arquivo"
              variante="texto"
              ocupado={nota.ocupada === 'juntar'}
              aoTocar={nota.juntar}
            />
            <Botao
              titulo="Trocar ou tirar este arquivo"
              variante="texto"
              ocupado={nota.ocupada === 'tirar' || (!nota.ausente && nota.ocupada === 'escolher')}
              aoTocar={() => perguntarTroca(nota)}
            />
          </View>
        )}
        {nota.erro !== null && <MensagemDeErro texto={nota.erro} />}
        {nota.aviso !== null && <Texto accessibilityLiveRegion="polite">{nota.aviso}</Texto>}
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  lateral: { paddingHorizontal: espaco.screenInline },
  acoes: { gap: espaco.buttonGap, paddingTop: 20, paddingBottom: 8 },
  ladoALado: { flexDirection: 'row', gap: espaco.buttonGap },
  empilhados: { gap: espaco.buttonGap },
  botaoAoLado: { flex: 1 },
});
