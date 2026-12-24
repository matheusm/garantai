import { descartarRascunho } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';
import { Botao, Texto } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { useServicos } from '../../servicos';
import type { EdicaoRascunho } from './useEdicaoRascunho';

/** Desiste da compra em andamento, com confirmação, e apaga também as fotos e os PDFs dela. */
export function DescartarRascunho({ edicao }: { edicao: EdicaoRascunho }) {
  const servicos = useServicos();
  const [falhou, setFalhou] = useState(false);

  const descartar = async () => {
    try {
      // Uma gravação em curso traria o rascunho de volta.
      await edicao.concluir();
      await descartarRascunho(servicos);
      router.dismissTo(rotas.compras);
    } catch {
      setFalhou(true);
    }
  };
  const confirmar = () => {
    setFalhou(false);
    Alert.alert(
      'Descartar esta compra?',
      'O que você preencheu e os arquivos juntados a ela serão apagados.',
      [
        { text: 'Continuar preenchendo', style: 'cancel' },
        { text: 'Descartar', style: 'destructive', onPress: () => void descartar() },
      ],
    );
  };
  return (
    <>
      <Botao variante="textoPerigo" titulo="Descartar esta compra" aoTocar={confirmar} />
      {falhou && (
        <Texto cor="textDanger" accessibilityRole="alert">
          Não deu para descartar. Tente de novo.
        </Texto>
      )}
    </>
  );
}
