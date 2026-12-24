import type * as NodeCrypto from 'node:crypto';

/** Roda antes de cada arquivo de teste. Módulo nativo sem simulação do jest-expo entra aqui. */
jest.mock('expo-crypto', () => {
  const { createHash } = jest.requireActual<typeof NodeCrypto>('node:crypto');
  let n = 0;
  return {
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    randomUUID: () => `id-${++n}`,
    digest: async (_algoritmo: string, dados: Uint8Array) =>
      new Uint8Array(createHash('sha256').update(dados).digest()).buffer,
  };
});
