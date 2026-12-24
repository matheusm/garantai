import { momentoLocal } from '@app/core';
import { buscar, ligarFormulario } from './formulario';
import { CAMPOS_MENSAGEM, montarMensagemPronta } from './mensagem';

export function ligarPaginaDeMensagem(): void {
  const estado = buscar(document, '#estado', HTMLElement);
  const pronta = buscar(document, '#pronta', HTMLElement);
  const aviso = buscar(document, '#aviso-prazo', HTMLElement);
  const copia = buscar(document, '#copia', HTMLElement);
  const caixa = buscar(document, '#mensagem', HTMLTextAreaElement);

  /** O texto como saiu da ferramenta. Se a caixa está diferente, a pessoa editou. */
  let montada = '';
  /** Algum campo mudou depois de montar. */
  let velha = false;
  const editada = (): boolean => !pronta.hidden && caixa.value !== montada;

  const atualizarEstado = (): void => {
    const texto = editada()
      ? `${velha ? 'Você mudou os dados. ' : ''}Montar a mensagem de novo substitui as suas edições.`
      : velha
        ? 'Você mudou os dados. Monte a mensagem de novo para atualizar.'
        : 'Mensagem pronta. Leia, edite se precisar e copie.';
    // Só escreve quando muda, para o leitor de tela não repetir o aviso a cada tecla.
    if (estado.textContent !== texto) estado.textContent = texto;
  };

  const esconder = (): void => {
    pronta.hidden = true;
    caixa.value = '';
    aviso.textContent = '';
    estado.textContent = '';
  };

  ligarFormulario({
    form: buscar(document, '#ferramenta', HTMLFormElement),
    campos: CAMPOS_MENSAGEM,
    aoMudar(nome) {
      if (pronta.hidden) return;
      velha = true;
      if (nome === 'modelo' && !editada()) esconder();
      else atualizarEstado();
    },
    aoEnviar(valores) {
      const r = montarMensagemPronta(valores, momentoLocal(new Date()).data);
      if (!r.ok) {
        // Com erro não há texto novo: o que a pessoa editou continua na tela.
        if (!editada()) esconder();
        return r.erro;
      }
      caixa.value = r.valor.texto;
      montada = caixa.value;
      velha = false;
      aviso.textContent = r.valor.aviso ?? '';
      copia.textContent = '';
      pronta.hidden = false;
      atualizarEstado();
      estado.scrollIntoView({ block: 'start' });
      return null;
    },
  });

  caixa.addEventListener('input', atualizarEstado);

  const copiar = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(caixa.value);
      copia.textContent = 'Mensagem copiada. Agora cole no canal da empresa.';
    } catch {
      caixa.focus();
      caixa.select();
      copia.textContent =
        'O navegador não deixou copiar. O texto está selecionado: use a opção Copiar do aparelho.';
    }
  };
  buscar(document, '#copiar', HTMLButtonElement).addEventListener('click', () => void copiar());
}
