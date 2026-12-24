/** Único lugar que junta as implementações de `infra/` com o resto do app. */
import { criarClienteHttp, criarConsultaSefaz, criarProvedores } from '@app/providers';
import { criarArmazemAnexos } from '../infra/anexos';
import { criarRepositorios } from '../infra/banco';
import { criarCofreChaves } from '../infra/cofre';
import { criarAgendaNotificacoes } from '../infra/notificacoes';
import { buscarNaRede, novoId, relogioDoAparelho } from '../infra/sistema';
import { criarServicos, type Servicos } from '../servicos';

export function comporServicos(): Servicos {
  const http = criarClienteHttp(buscarNaRede);
  return criarServicos({
    ...criarRepositorios(),
    anexos: criarArmazemAnexos(),
    agenda: criarAgendaNotificacoes(),
    cofre: criarCofreChaves(),
    provedores: criarProvedores({ http }),
    sefaz: criarConsultaSefaz({ http }),
    relogio: relogioDoAparelho,
    novoId,
  });
}
