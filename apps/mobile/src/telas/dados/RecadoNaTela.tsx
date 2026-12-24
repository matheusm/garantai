import { Texto } from '../../componentes';
import type { Recado } from './useBackup';

export function RecadoNaTela({ recado }: { recado: Recado | null }) {
  if (recado === null) return null;
  return (
    <Texto estilo="value" cor={recado.erro ? 'textDanger' : 'text'}>
      {recado.texto}
    </Texto>
  );
}
