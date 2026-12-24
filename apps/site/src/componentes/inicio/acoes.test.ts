import { describe, expect, it } from 'vitest';
import { acoesDoApp, appPublicado } from './acoes';

const nada = { repositorio: null, lojaIos: null, lojaAndroid: null };
const repositorio = 'https://exemplo.invalid/codigo';
const lojaIos = 'https://exemplo.invalid/ios';
const lojaAndroid = 'https://exemplo.invalid/android';

describe('botões do app', () => {
  it('não mostra botão sem endereço', () => {
    expect(acoesDoApp(nada)).toEqual([]);
    expect(appPublicado(nada)).toBe(false);
  });

  it('leva ao código enquanto não há loja', () => {
    expect(acoesDoApp({ ...nada, repositorio })).toEqual([
      { rotulo: 'Ver o código no GitHub', href: repositorio },
    ]);
    expect(appPublicado({ ...nada, repositorio })).toBe(false);
  });

  it('troca o código pela loja que existir, sem inventar a outra', () => {
    const dados = { ...nada, repositorio, lojaAndroid };
    expect(acoesDoApp(dados).map(({ href }) => href)).toEqual([lojaAndroid]);
    expect(appPublicado(dados)).toBe(true);
  });

  it('mostra as duas lojas', () => {
    expect(acoesDoApp({ repositorio, lojaIos, lojaAndroid }).map(({ href }) => href)).toEqual([
      lojaIos,
      lojaAndroid,
    ]);
  });
});
