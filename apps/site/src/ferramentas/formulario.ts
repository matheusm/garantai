/**
 * Liga um formulário do HTML à lógica. Os valores ficam só na página: nada vai para o endereço, para
 * o armazenamento do navegador ou para a rede.
 */
import { mascararData, type Erros, type Valores } from './campos';

interface Formulario<C extends string> {
  readonly form: HTMLFormElement;
  readonly campos: readonly C[];
  /** Mostra o resultado e devolve `null`, ou devolve os erros por campo. */
  readonly aoEnviar: (valores: Valores<C>) => Erros<C> | null;
  /** Algum valor mudou: o resultado na tela pode estar velho. */
  readonly aoMudar: (nome: string) => void;
}

export function buscar<T extends Element>(raiz: ParentNode, seletor: string, tipo: new () => T): T {
  const elemento = raiz.querySelector(seletor);
  if (!(elemento instanceof tipo)) throw new Error(`Falta ${seletor} na página`);
  return elemento;
}

function lerValor(form: HTMLFormElement, campo: string): string {
  const item = form.elements.namedItem(campo);
  return item !== null && 'value' in item ? String(item.value) : '';
}

/** `data-quando="campo=a|b"` só aparece quando o campo tem um desses valores. */
function atualizarCondicionais(form: HTMLFormElement): void {
  for (const bloco of form.querySelectorAll<HTMLElement>('[data-quando]')) {
    const [campo = '', valores = ''] = (bloco.dataset['quando'] ?? '').split('=');
    bloco.hidden = !valores.split('|').includes(lerValor(form, campo));
  }
}

function mostrarErro(form: HTMLFormElement, campo: string, erro: string | undefined): void {
  const aviso = form.querySelector<HTMLElement>(`#${campo}-erro`);
  if (aviso === null) return;
  aviso.textContent = erro ?? '';
  aviso.hidden = erro === undefined;
  const controle = form.querySelector(`#${campo}`);
  if (erro === undefined) controle?.removeAttribute('aria-invalid');
  else controle?.setAttribute('aria-invalid', 'true');
}

function aplicarMascara(evento: Event): void {
  const { target } = evento;
  if (!(target instanceof HTMLInputElement) || !('data' in target.dataset)) return;
  const apagando = evento instanceof InputEvent && evento.inputType.startsWith('delete');
  const noFim = target.selectionStart === target.value.length;
  if (!apagando && noFim) target.value = mascararData(target.value);
}

export function ligarFormulario<C extends string>(opcoes: Formulario<C>): void {
  const { form, campos, aoEnviar, aoMudar } = opcoes;

  form.addEventListener('input', (evento) => {
    aplicarMascara(evento);
    atualizarCondicionais(form);
    const { target } = evento;
    if (target instanceof Element) aoMudar(target.getAttribute('name') ?? '');
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const valores = Object.fromEntries(
      campos.map((campo) => [campo, lerValor(form, campo)]),
    ) as Record<C, string>;
    const erros = aoEnviar(valores) ?? {};
    for (const campo of campos) mostrarErro(form, campo, (erros as Erros<C>)[campo]);
    form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  });

  atualizarCondicionais(form);
  // Fica desligado no HTML: sem JavaScript, enviar o formulário poria os dados no endereço.
  for (const botao of form.querySelectorAll('button')) botao.disabled = false;
}
