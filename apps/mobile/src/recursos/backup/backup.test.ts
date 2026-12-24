import type { Anexo, Compra } from '@app/core';
import {
  compraFicticia,
  comprasEmMemoria,
  produtoFicticio,
  rascunhoEmMemoria,
} from '@app/core/testes';
import { novoRascunho } from '@app/core';
import { strFromU8, strToU8, unzipSync, zipSync, type Zippable } from 'fflate';
import { createHash } from 'node:crypto';
import { abrirBackup, type BackupAberto } from './abrir';
import { DADOS, LIMITES, MANIFESTO, nomeDeAnexoValido } from './formato';
import { montarBackup } from './montar';
import { restaurarBackup } from './restaurar';

const AGORA = new Date('2026-12-24T15:00:00.000Z');
const sha = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const sha256 = async (bytes: Uint8Array) => sha(bytes);

const anexo = (id: string, mudancas: Partial<Anexo> = {}): Anexo => ({
  id,
  tipo: 'pdf',
  nome: 'nota.pdf',
  mime: 'application/pdf',
  tamanhoBytes: 4,
  caminho: `anexos/${id}.pdf`,
  criadoEm: AGORA.toISOString(),
  ...mudancas,
});
const COMPRA = compraFicticia({
  anexos: [anexo('a1'), anexo('a2')],
  produtos: [
    produtoFicticio({
      quantidade: 1.5,
      garantia: {
        id: 'g1',
        inicio: compraFicticia().dataCompra,
        meses: 12,
        estendida: { tipo: 'meses', meses: 6 },
      },
      conserto: {
        pedidoEm: compraFicticia().dataCompra,
        entregueEm: null,
        prazoCombinadoDias: null,
        resolvidoEm: null,
        protocolo: 'P-1',
        defeito: 'Não liga',
      },
    }),
  ],
});
const conteudo = (id: string) => strToU8(`%PDF ${id}`);

async function criarZip(compras: readonly Compra[] = [COMPRA]): Promise<Uint8Array> {
  const montado = await montarBackup({
    compras,
    lerAnexo: async ({ id }) => conteudo(id),
    sha256,
    agora: AGORA,
  });
  if (!montado.ok) throw new Error(montado.erro);
  return montado.valor.zip;
}

/** Refaz o ZIP com mudanças. O manifesto acompanha, a menos que `manifesto` diga outra coisa. */
async function adulterar(
  mudar: (arquivos: Zippable) => void,
  manifesto: (m: Record<string, unknown>) => void = () => undefined,
): Promise<Uint8Array> {
  const arquivos: Zippable = { ...unzipSync(await criarZip()) };
  mudar(arquivos);
  const { [MANIFESTO]: original, ...resto } = arquivos;
  const m = JSON.parse(strFromU8(original as Uint8Array)) as Record<string, unknown>;
  m.arquivos = Object.entries(resto).map(([nome, bytes]) => ({
    nome,
    tamanhoBytes: (bytes as Uint8Array).length,
    sha256: sha(bytes as Uint8Array),
  }));
  manifesto(m);
  return zipSync({ ...resto, [MANIFESTO]: strToU8(JSON.stringify(m)) });
}
const comDados = (dados: unknown) =>
  adulterar((arquivos) => {
    arquivos[DADOS] = strToU8(JSON.stringify(dados));
  });

describe('montar e abrir', () => {
  it('devolve as mesmas compras e os mesmos arquivos', async () => {
    const aberto = await abrirBackup(await criarZip(), sha256);
    expect(aberto).toMatchObject({
      ok: true,
      valor: { criadoEm: AGORA.toISOString(), compras: [COMPRA] },
    });
    const { arquivos } = (aberto as { valor: BackupAberto }).valor;
    expect([...arquivos.keys()].sort()).toEqual(['anexos/a1.pdf', 'anexos/a2.pdf']);
    expect(strFromU8(arquivos.get('anexos/a2.pdf')!)).toBe('%PDF a2');
  });

  it('segue sem o arquivo que sumiu e diz quantos faltaram', async () => {
    const montado = await montarBackup({
      compras: [COMPRA],
      lerAnexo: async ({ id }) => (id === 'a1' ? null : conteudo(id)),
      sha256,
      agora: AGORA,
    });
    if (!montado.ok) throw new Error(montado.erro);
    expect(montado.valor).toMatchObject({ ausentes: 1, contagem: { compras: 1, anexos: 1 } });
    expect((await abrirBackup(montado.valor.zip, sha256)).ok).toBe(true);
  });

  it('para quando um arquivo existe, mas não pode ser lido', async () => {
    const lerAnexo = () => Promise.reject(new Error('disco'));
    await expect(
      montarBackup({ compras: [COMPRA], lerAnexo, sha256, agora: AGORA }),
    ).rejects.toThrow('disco');
  });

  it('não cria backup vazio, grande demais ou que ele mesmo recusaria', async () => {
    const lerAnexo = jest.fn();
    const montar = (compras: readonly Compra[]) =>
      montarBackup({ compras, lerAnexo, sha256, agora: AGORA });
    expect(await montar([])).toEqual({ ok: false, erro: 'vazio' });
    const enorme = compraFicticia({ anexos: [anexo('a1', { tamanhoBytes: LIMITES.total + 1 })] });
    expect(await montar([enorme])).toEqual({ ok: false, erro: 'grande-demais' });
    const torta = compraFicticia({ anexos: [anexo('a1', { caminho: '../fora.pdf' })] });
    expect(await montar([torta])).toEqual({ ok: false, erro: 'dados-invalidos' });
    expect(lerAnexo).not.toHaveBeenCalled();
  });
});

describe('recusas ao abrir', () => {
  const recusa = async (zip: Uint8Array | Promise<Uint8Array>) => {
    const aberto = await abrirBackup(await zip, sha256);
    return aberto.ok ? 'aceito' : aberto.erro;
  };

  it('o ZIP refeito sem mudança é aceito, então as recusas abaixo vêm da mudança', async () => {
    expect(await recusa(adulterar(() => undefined))).toBe('aceito');
  });

  it('arquivo que não é ZIP, ZIP comum e ZIP cortado', async () => {
    expect(await recusa(strToU8('%PDF-1.7 isto não é um zip, é outra coisa'))).toBe('nao-e-backup');
    expect(await recusa(new Uint8Array())).toBe('nao-e-backup');
    expect(await recusa(zipSync({ 'foto.jpg': strToU8('x') }))).toBe('nao-e-backup');
    const inteiro = await criarZip();
    expect(await recusa(inteiro.slice(0, inteiro.length - 40))).toBe('corrompido');
  });

  it.each([
    '../fora.pdf',
    'anexos/../../fora.pdf',
    '/etc/fora.pdf',
    'anexos\\..\\fora.pdf',
    'anexos/sub/a.pdf',
    'outro.txt',
  ])('nome %s', async (nome) => {
    const zip = await adulterar((arquivos) => {
      arquivos[nome] = strToU8('x');
    });
    expect(strFromU8(zip, true)).toContain(nome);
    expect(await recusa(zip)).toBe('nome-invalido');
  });

  it('versão mais nova é percebida mesmo com arquivos desconhecidos', async () => {
    const zip = adulterar(
      (arquivos) => {
        arquivos['novidade.bin'] = strToU8('x');
      },
      (m) => {
        m.versao = 2;
      },
    );
    expect(await recusa(zip)).toBe('versao-nova');
  });

  it.each([
    ['formato', 'outro'],
    ['versao', 0],
    ['versao', '1'],
    ['criadoEm', 'ontem'],
    ['arquivos', null],
  ])('manifesto com %s = %s', async (campo, valor) => {
    const zip = adulterar(
      () => undefined,
      (m) => {
        m[campo] = valor;
      },
    );
    expect(await recusa(zip)).toBe('nao-e-backup');
  });

  it('SHA-256, tamanho ou lista de arquivos diferente', async () => {
    type Itens = { nome: string; tamanhoBytes: number; sha256: string }[];
    const mexer = (mudar: (itens: Itens) => void) =>
      adulterar(
        () => undefined,
        (m) => mudar(m.arquivos as Itens),
      );
    expect(await recusa(mexer((itens) => (itens[0]!.sha256 = '0'.repeat(64))))).toBe('corrompido');
    expect(await recusa(mexer((itens) => itens[0]!.tamanhoBytes++))).toBe('corrompido');
    expect(await recusa(mexer((itens) => itens.pop()))).toBe('corrompido');
    expect(await recusa(mexer((itens) => itens.push(itens[0]!)))).toBe('corrompido');
  });

  it('anexo que falta ou que nenhuma compra usa', async () => {
    const semUm = adulterar((arquivos) => {
      delete arquivos['anexos/a1.pdf'];
    });
    expect(await recusa(semUm)).toBe('corrompido');
    const sobrando = adulterar((arquivos) => {
      arquivos['anexos/a3.pdf'] = strToU8('x');
    });
    expect(await recusa(sobrando)).toBe('corrompido');
  });

  it('conteúdo que cresce demais ao descomprimir', async () => {
    const bomba = adulterar((arquivos) => {
      arquivos['anexos/a1.pdf'] = new Uint8Array(LIMITES.total + 1);
    });
    expect((await bomba).length).toBeLessThan(LIMITES.zip);
    expect(await recusa(bomba)).toBe('grande-demais');
  });

  it('backup sem compras', async () => {
    const zip = adulterar((arquivos) => {
      delete arquivos['anexos/a1.pdf'];
      delete arquivos['anexos/a2.pdf'];
      arquivos[DADOS] = strToU8('{"compras":[]}');
    });
    expect(await recusa(zip)).toBe('vazio');
  });

  const [p] = COMPRA.produtos;
  it.each<[string, unknown]>([
    ['sem lista', {}],
    ['data que não existe', { compras: [{ ...COMPRA, dataCompra: '2026-02-31' }] }],
    ['ano que estoura o calendário', { compras: [{ ...COMPRA, dataCompra: '9999-01-01' }] }],
    ['valor quebrado', { compras: [{ ...COMPRA, totalCentavos: 10.5 }] }],
    ['chave da nota inválida', { compras: [{ ...COMPRA, chaveNota: '123' }] }],
    ['link que não é da internet', { compras: [{ ...COMPRA, urlNota: 'file:///x' }] }],
    ['compra repetida', { compras: [COMPRA, { ...COMPRA, anexos: [], produtos: [] }] }],
    ['produto repetido', { compras: [{ ...COMPRA, produtos: [p, p] }] }],
    [
      'garantia sem meses',
      { compras: [{ ...COMPRA, produtos: [{ ...p, garantia: { ...p!.garantia, meses: 0 } }] }] },
    ],
    ['caminho para fora', { compras: [{ ...COMPRA, anexos: [anexo('a1', { caminho: '../x' })] }] }],
  ])('dados: %s', async (_nome, dados) => {
    expect(await recusa(comDados(dados))).toBe('dados-invalidos');
  });

  it('dados que não são JSON', async () => {
    const zip = adulterar((arquivos) => {
      arquivos[DADOS] = strToU8('{');
    });
    expect(await recusa(zip)).toBe('corrompido');
  });
});

describe('restaurar', () => {
  const antiga = compraFicticia({ id: 'antiga', anexos: [anexo('a1'), anexo('velho')] });

  async function preparar() {
    const aberto = await abrirBackup(await criarZip(), sha256);
    if (!aberto.ok) throw new Error(aberto.erro);
    const disco = new Map([
      ['anexos/a1.pdf', 'atual'],
      ['anexos/velho.pdf', 'atual'],
    ]);
    let n = 0;
    const portos = {
      compras: comprasEmMemoria([antiga]),
      rascunho: rascunhoEmMemoria(),
      anexos: {
        gravarBytes: jest.fn(async (a: Anexo, bytes: Uint8Array) => {
          disco.set(a.caminho, strFromU8(bytes));
        }),
        apagar: jest.fn(async (a: Anexo) => void disco.delete(a.caminho)),
      },
      novoId: () => `novo-${++n}`,
    };
    return { backup: aberto.valor, disco, portos };
  }

  it('troca as compras, grava com nomes novos e tira os arquivos antigos', async () => {
    const { backup, disco, portos } = await preparar();
    await restaurarBackup(portos, backup);
    const [compra] = await portos.compras.listar();
    expect(compra).toMatchObject({ id: 'compra-1', produtos: COMPRA.produtos });
    expect(compra!.anexos).toMatchObject([
      { id: 'novo-1', caminho: 'anexos/novo-1.pdf', nome: 'nota.pdf', tamanhoBytes: 7 },
      { id: 'novo-2', caminho: 'anexos/novo-2.pdf' },
    ]);
    expect(compra!.anexos.every(({ caminho }) => nomeDeAnexoValido(caminho))).toBe(true);
    expect([...disco]).toEqual([
      ['anexos/novo-1.pdf', '%PDF a1'],
      ['anexos/novo-2.pdf', '%PDF a2'],
    ]);
  });

  it.each(['arquivo', 'banco'])('falha no %s deixa tudo como estava', async (onde) => {
    const { backup, disco, portos } = await preparar();
    const falhar = () => Promise.reject(new Error(onde));
    if (onde === 'arquivo') {
      const gravar = portos.anexos.gravarBytes.getMockImplementation()!;
      portos.anexos.gravarBytes.mockImplementationOnce(gravar).mockImplementationOnce(falhar);
    } else {
      portos.compras.substituirTudo = falhar;
    }
    await expect(restaurarBackup(portos, backup)).rejects.toThrow(onde);
    expect(await portos.compras.listar()).toEqual([antiga]);
    expect([...disco]).toEqual([
      ['anexos/a1.pdf', 'atual'],
      ['anexos/velho.pdf', 'atual'],
    ]);
  });

  it('não apaga arquivo que o rascunho aberto usa', async () => {
    const { backup, disco, portos } = await preparar();
    await portos.rascunho.salvar({
      ...novoRascunho('r1', 'pdf', AGORA),
      anexos: [anexo('velho')],
    });
    await restaurarBackup(portos, backup);
    expect(disco.has('anexos/velho.pdf')).toBe(true);
    expect(disco.has('anexos/a1.pdf')).toBe(false);
  });

  it('arquivo antigo que não sai não desfaz a restauração', async () => {
    const { backup, portos } = await preparar();
    portos.anexos.apagar.mockRejectedValue(new Error('disco'));
    await restaurarBackup(portos, backup);
    expect((await portos.compras.listar()).map(({ id }) => id)).toEqual(['compra-1']);
  });
});
