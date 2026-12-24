import { momentoLocal, type MomentoLocal, type Resultado } from '@app/core';
import type { Erros, Valores } from './campos';
import { buscar, ligarFormulario } from './formulario';
import { limparResultado, mostrarResultado } from './resultado';
import type { Visao } from './visao';

/** Calculadora e contador de conserto: o formulário e a região do resultado, logo abaixo dele. */
export function ligarPaginaDeConta<C extends string>(
  campos: readonly C[],
  montar: (valores: Valores<C>, agora: MomentoLocal) => Resultado<Visao, Erros<C>>,
): void {
  const regiao = buscar(document, '#resultado', HTMLElement);
  ligarFormulario({
    form: buscar(document, '#ferramenta', HTMLFormElement),
    campos,
    aoMudar: () => limparResultado(regiao),
    aoEnviar(valores) {
      // O relógio é lido a cada envio: a página pode ter ficado aberta de um dia para o outro.
      const r = montar(valores, momentoLocal(new Date()));
      if (r.ok) mostrarResultado(regiao, r.valor);
      else limparResultado(regiao);
      return r.ok ? null : r.erro;
    },
  });
}
