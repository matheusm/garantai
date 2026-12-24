import type { Rascunho } from '@app/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinhaAcao, LinhaPontilhada, Texto } from '../../componentes';
import {
  explicarErro,
  rascunhoEmAberto,
  resumoDoRascunho,
  rotaDoRascunho,
} from '../../recursos/arquivos/captura';
import { useRascunho, useServicos } from '../../servicos';
import { espaco } from '../../tema';

/** Compra que a pessoa começou e não guardou. Sem isto, só apareceria ao começar outra. */
export function CompraEmAberto() {
  const salvo = useRascunho();
  const aberto = salvo.estado === 'pronto' ? rascunhoEmAberto(salvo.valor) : null;
  return aberto === null ? null : <Continuar rascunho={aberto} />;
}

function Continuar({ rascunho }: { rascunho: Rascunho }) {
  const servicos = useServicos();
  const [erro, setErro] = useState<string | null>(null);
  const continuar = () =>
    rotaDoRascunho(servicos, rascunho).then(
      (rota) => router.push(rota),
      (motivo: unknown) => setErro(explicarErro(motivo).texto),
    );
  return (
    <View style={estilos.bloco}>
      <LinhaAcao
        titulo={`Você não terminou de guardar: ${resumoDoRascunho(rascunho)}`}
        acao="Continuar"
        aoTocar={() => void continuar()}
      />
      {erro !== null && (
        <Texto estilo="caption" cor="textDanger" accessibilityRole="alert">
          {erro}
        </Texto>
      )}
      <LinhaPontilhada />
    </View>
  );
}

const estilos = StyleSheet.create({
  bloco: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.titleTop },
});
