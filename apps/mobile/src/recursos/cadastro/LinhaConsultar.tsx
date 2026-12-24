import type { Rascunho } from '@app/core';
import { router } from 'expo-router';
import { LinhaAcao, LinhaPontilhada } from '../../componentes';
import { rotas } from '../../navegacao/rotas';

/** Volta à consulta enquanto o rascunho está aberto. Some se não há código ou se a nota já veio. */
export function LinhaConsultar({ rascunho }: { rascunho: Rascunho }) {
  if (rascunho.chaveNota === null || rascunho.origem === 'provedor') return null;
  return (
    <>
      <LinhaPontilhada />
      <LinhaAcao
        titulo="Buscar os dados desta nota"
        acao="Consultar"
        aoTocar={() => router.dismissTo(rotas.consultarNota)}
      />
      <LinhaPontilhada />
    </>
  );
}
