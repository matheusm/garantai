import { Botao, Texto } from '../../componentes';
import { Painel } from './Painel';

/** Vem antes do pedido do sistema, que só aparece uma vez e não explica o motivo. */
export function PainelPermissao({
  aoPermitir,
  aoRecusar,
  aoFechar,
}: {
  aoPermitir: () => void;
  aoRecusar: () => void;
  aoFechar: () => void;
}) {
  return (
    <Painel titulo="Quer um aviso antes de a garantia acabar?" aoFechar={aoFechar}>
      <Texto>
        Com a sua permissão, o aparelho avisa a tempo de testar o produto e pedir o conserto. A
        compra é guardada de qualquer jeito.
      </Texto>
      <Botao titulo="Permitir avisos" aoTocar={aoPermitir} />
      <Botao variante="texto" titulo="Guardar sem avisos" aoTocar={aoRecusar} />
    </Painel>
  );
}
