// @vitest-environment jsdom
/** Comportamento na tela, com o mínimo de HTML que as três páginas têm. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CAMPOS_CONSERTO, montarConserto } from './conserto';
import { ligarPaginaDeConta } from './paginaConta';
import { ligarPaginaDeMensagem } from './paginaMensagem';

const achar = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;
const texto = (campo: string): string =>
  `<div><input id="${campo}" name="${campo}" /><p id="${campo}-erro" hidden></p></div>`;

function digitar(id: string, valor: string): void {
  const campo = achar<HTMLInputElement>(id);
  campo.value = valor;
  campo.setSelectionRange(valor.length, valor.length);
  campo.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
}
function escolher(nome: string, valor: string): void {
  const opcao = document.querySelector<HTMLInputElement>(`[name="${nome}"][value="${valor}"]`)!;
  opcao.checked = true;
  opcao.dispatchEvent(new Event('input', { bubbles: true }));
}
const enviar = (): void => achar<HTMLButtonElement>('enviar').click();

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2026, 11, 24, 12), toFake: ['Date'] });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => vi.useRealTimers());

describe('página de conta', () => {
  beforeEach(() => {
    document.body.innerHTML = `<form id="ferramenta">
      ${texto('pedidoEm').replace('<input', '<input data-data')}${texto('entregueEm')}
      <input type="radio" name="voltou" value="nao" checked /><input type="radio" name="voltou" value="sim" />
      <div id="bloco" data-quando="voltou=sim">${texto('resolvidoEm')}</div>
      <button id="enviar" disabled>Contar</button></form><div id="resultado"></div>`;
    ligarPaginaDeConta(CAMPOS_CONSERTO, (v, { data }) => montarConserto(v, data));
  });

  it('liga o botão, mascara a data, calcula e limpa quando algo muda', () => {
    expect(achar<HTMLButtonElement>('enviar').disabled).toBe(false);
    digitar('pedidoEm', '23112026');
    expect(achar<HTMLInputElement>('pedidoEm').value).toBe('23/11/2026');
    enviar();
    expect(achar('resultado').textContent).toContain('Dia 31');
    digitar('entregueEm', '1');
    expect(achar('resultado').textContent).toBe('');
  });

  it('mostra o erro em texto, leva o foco ao campo e depois limpa', () => {
    enviar();
    const campo = achar<HTMLInputElement>('pedidoEm');
    expect(document.activeElement).toBe(campo);
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(achar('pedidoEm-erro').hidden).toBe(false);
    expect(achar('pedidoEm-erro').textContent).toContain('Informe a data');
    digitar('pedidoEm', '20/12/2026');
    enviar();
    expect(achar('pedidoEm-erro').hidden).toBe(true);
    expect(campo.hasAttribute('aria-invalid')).toBe(false);
  });

  it('mostra o campo que depende da escolha', () => {
    expect(achar('bloco').hidden).toBe(true);
    escolher('voltou', 'sim');
    expect(achar('bloco').hidden).toBe(false);
  });

  it('não muda o endereço nem usa armazenamento ou rede', () => {
    const gravar = vi.spyOn(Storage.prototype, 'setItem');
    const rede = vi.spyOn(globalThis, 'fetch');
    const antes = location.href;
    digitar('pedidoEm', '20/12/2026');
    enviar();
    expect(location.href).toBe(antes);
    expect(history.length).toBe(1);
    expect(gravar).not.toHaveBeenCalled();
    expect(rede).not.toHaveBeenCalled();
  });
});

describe('página de mensagem', () => {
  const copiar = vi.fn<(texto: string) => Promise<void>>();
  beforeEach(() => {
    copiar.mockReset().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: copiar },
      configurable: true,
    });
    document.body.innerHTML = `<form id="ferramenta">
      <input type="radio" name="modelo" value="pedir-conserto" checked />
      <input type="radio" name="modelo" value="conserto-atrasado" />
      ${texto('produto')}${texto('dataReclamacao')}<button id="enviar" disabled>Montar</button></form>
      <p id="estado"></p><p id="aviso-prazo"></p><div id="pronta" hidden><p id="copia"></p>
      <textarea id="mensagem"></textarea><button id="copiar" type="button">Copiar</button></div>`;
    ligarPaginaDeMensagem();
  });

  it('trata o que a pessoa digita como texto', () => {
    digitar('produto', '<img src=x onerror=alert(1)>');
    enviar();
    expect(achar<HTMLTextAreaElement>('mensagem').value).toContain('<img src=x');
    expect(document.querySelector('img')).toBeNull();
  });

  it('copia o texto editado', async () => {
    digitar('produto', 'uma TV');
    enviar();
    expect(achar('pronta').hidden).toBe(false);
    achar<HTMLTextAreaElement>('mensagem').value = 'editado';
    achar('copiar').click();
    await vi.waitFor(() => expect(achar('copia').textContent).toContain('copiada'));
    expect(copiar).toHaveBeenCalledWith('editado');
  });

  it('se não puder copiar, seleciona o texto e explica', async () => {
    copiar.mockRejectedValue(new Error('negado'));
    digitar('produto', 'uma TV');
    enviar();
    achar('copiar').click();
    await vi.waitFor(() => expect(achar('copia').textContent).toContain('não deixou copiar'));
    const caixa = achar<HTMLTextAreaElement>('mensagem');
    expect(caixa.selectionEnd).toBe(caixa.value.length);
  });

  it('leva ao começo do resultado, para a mensagem não ficar abaixo da tela', () => {
    digitar('produto', 'uma TV');
    enviar();
    const rolar = vi.mocked(Element.prototype.scrollIntoView);
    expect(rolar).toHaveBeenCalledExactlyOnceWith({ block: 'start' });
    expect(rolar.mock.contexts).toEqual([achar('estado')]);
  });

  it('avisa antes de trocar um texto editado e só troca quando a pessoa monta de novo', () => {
    const caixa = achar<HTMLTextAreaElement>('mensagem');
    digitar('produto', 'uma TV');
    enviar();
    caixa.value = 'editado';
    caixa.dispatchEvent(new Event('input', { bubbles: true }));
    expect(achar('estado').textContent).toContain('substitui as suas edições');
    digitar('produto', 'duas TVs');
    expect(achar('estado').textContent).toMatch(/Você mudou os dados.*substitui as suas edições/);
    escolher('modelo', 'conserto-atrasado');
    enviar();
    expect(achar('pronta').hidden).toBe(false);
    expect(caixa.value).toBe('editado');
    escolher('modelo', 'pedir-conserto');
    enviar();
    expect(caixa.value).toContain('Comprei duas TVs');
    expect(achar('estado').textContent).not.toContain('edições');
  });

  it('avisa que ficou velha e some ao trocar de modelo ou dar erro', () => {
    digitar('produto', 'uma TV');
    enviar();
    digitar('produto', 'uma TV nova');
    expect(achar('estado').textContent).toContain('Você mudou os dados');
    escolher('modelo', 'conserto-atrasado');
    expect(achar('pronta').hidden).toBe(true);
    enviar();
    expect(achar('pronta').hidden).toBe(true);
    expect(document.activeElement).toBe(achar('dataReclamacao'));
  });
});
