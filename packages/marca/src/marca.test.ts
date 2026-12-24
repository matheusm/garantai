import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { marca, urlDoSite } from './index';

const ler = (caminho: string) =>
  JSON.parse(readFileSync(new URL(caminho, import.meta.url), 'utf8')) as unknown;

describe('marca', () => {
  it('tem identificador aceito por iOS e Android', () => {
    expect(marca.identificador).toMatch(/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/);
  });

  it('tem esquema e domínio sem protocolo', () => {
    expect(marca.esquema).toMatch(/^[a-z][a-z0-9]*$/);
    expect(marca.dominio).not.toContain('/');
    expect(urlDoSite).toBe(`https://${marca.dominio}`);
  });

  it('não deixa sair da fase provisória com domínio reservado', () => {
    if (marca.dominio.endsWith('.invalid')) expect(marca.provisorio).toBe(true);
  });

  it('usa os mesmos tokens documentados no design', () => {
    expect(ler('./tokens.json')).toEqual(ler('../../../docs/design/tokens.json'));
  });
});
