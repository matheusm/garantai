import { formatarChave, lerCodigo, normalizarChave, type CodigoLido } from '@app/core';
import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Campo, Tela } from '../../componentes';
import { espaco } from '../../tema';
import { erroDaChave, TAMANHO_DA_CHAVE } from './textos';

/** Só agrupa o que parece chave. Endereço colado do QR code fica como veio. */
const agrupar = (texto: string): string =>
  /^[\dA-Z\s.\-/]*$/i.test(texto) && normalizarChave(texto).length <= TAMANHO_DA_CHAVE
    ? formatarChave(texto)
    : texto;

export interface DigitarChaveProps {
  aoLer: (codigo: CodigoLido) => void;
  aoVoltar: () => void;
  aoPreencher: () => void;
}

export function DigitarChave({ aoLer, aoVoltar, aoPreencher }: DigitarChaveProps) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  // No Android, voltar fecha a digitação, não a tela inteira.
  useEffect(() => {
    const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
      aoVoltar();
      return true;
    });
    return () => assinatura.remove();
  }, [aoVoltar]);

  function mudar(novo: string): void {
    // Agrupar durante uma correção no meio jogaria o cursor para o fim.
    setTexto(novo.startsWith(texto) ? agrupar(novo) : novo);
    setErro(null);
  }

  function conferir(): void {
    const codigo = lerCodigo(texto);
    if (codigo.ok) aoLer(codigo.valor);
    else setErro(erroDaChave(codigo.erro, texto));
  }

  return (
    <Tela
      rodape={
        <>
          <Botao titulo="Usar esta chave" aoTocar={conferir} />
          <Botao variante="texto" titulo="Preencher à mão" aoTocar={aoPreencher} />
          <Botao variante="texto" titulo="Voltar para a câmera" aoTocar={aoVoltar} />
        </>
      }
    >
      <Cabecalho
        titulo="Digite a chave da nota"
        apoio="São 44 posições, em grupos de quatro, perto do código de barras ou do QR code. Pode haver letras."
      />
      <View style={estilos.campo}>
        <Campo
          rotulo="Chave de acesso"
          ajuda={`${normalizarChave(texto).length} de ${TAMANHO_DA_CHAVE}`}
          erro={erro}
          value={texto}
          onChangeText={mudar}
          onBlur={() => setTexto(agrupar(texto))}
          onSubmitEditing={conferir}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect={false}
          spellCheck={false}
          multiline
          submitBehavior="blurAndSubmit"
          returnKeyType="done"
        />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({ campo: { paddingHorizontal: espaco.screenInline } });
