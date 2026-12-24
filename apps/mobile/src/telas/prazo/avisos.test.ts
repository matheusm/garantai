import { dataCivil } from '@app/core';
import { textoDosAvisos } from './avisos';

const agora = { data: dataCivil('2026-12-24'), minutos: 12 * 60 };
const texto = (inicio: string, meses: number) =>
  textoDosAvisos({ inicio: dataCivil(inicio), meses, estendida: null }, agora);

it('lista os três avisos e o dia do primeiro', () => {
  expect(texto('2026-12-19', 12)).toBe(
    'Avisamos 45, 30 e 10 dias antes. O primeiro aviso é em 4 de novembro.',
  );
});

it('mostra o ano quando o aviso cai no ano anterior ao fim', () => {
  expect(texto('2026-12-19', 25)).toContain('em 5 de dezembro de 2028.');
});

it('omite o que já passou e conta o aviso imediato', () => {
  // Acaba em 24/01/2027: só o marco de 45 dias passou.
  expect(texto('2026-01-24', 12)).toBe(
    'Avisamos assim que você guardar e de novo 30 e 10 dias antes. O próximo é em 25 de dezembro de 2026.',
  );
  expect(texto('2026-01-10', 12)).toBe(
    'Avisamos assim que você guardar e de novo 10 dias antes. Esse aviso é em 31 de dezembro de 2026.',
  );
  expect(texto('2025-12-28', 12)).toBe('Falta pouco: avisamos assim que você guardar.');
});

it('não promete aviso de garantia vencida', () => {
  expect(texto('2025-01-10', 12)).toBe('Sem avisos: essa data já passou.');
});
