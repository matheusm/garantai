import { LIMITE_ANEXO_BYTES, type Anexo, type ArquivoRecebido } from '@app/core';
import { Directory, File, Paths } from 'expo-file-system';
import { criarArmazemAnexos } from './index';

const armazem = criarArmazemAnexos();
const bytes = (texto: string) => Uint8Array.from(texto, (letra) => letra.charCodeAt(0));
const PDF = '%PDF-1.7 teste';

const pasta = () => new Directory(Paths.document, 'anexos');
const nomes = () =>
  pasta().exists
    ? pasta()
        .list()
        .map((item) => item.name)
    : [];

function receber(conteudo: string, mudancas: Partial<ArquivoRecebido> = {}): ArquivoRecebido {
  const arquivo = new File(Paths.cache, 'recebido');
  arquivo.writeSync(bytes(conteudo));
  return { uri: arquivo.uri, nome: 'nota', mime: null, tamanhoBytes: null, ...mudancas };
}

beforeEach(() => {
  if (pasta().exists) pasta().delete();
});
afterEach(() => jest.restoreAllMocks());

describe('guardar', () => {
  it('copia para a pasta do app com caminho relativo e nome pelo id', async () => {
    const anexo = await armazem.guardar(receber(PDF, { nome: 'Nota da loja.pdf' }));
    expect(anexo).toMatchObject({
      tipo: 'pdf',
      nome: 'Nota da loja.pdf',
      mime: 'application/pdf',
      tamanhoBytes: PDF.length,
      caminho: `anexos/${anexo.id}.pdf`,
    });
    expect(new Date(anexo.criadoEm).toISOString()).toBe(anexo.criadoEm);
    expect(await armazem.lerBytes(anexo)).toEqual(bytes(PDF));
    expect(armazem.uri(anexo)).toBe(new File(Paths.document, anexo.caminho).uri);
    expect(nomes()).toEqual([`${anexo.id}.pdf`]);
  });

  it.each([
    ['JPEG', '\xff\xd8\xff\xe0', null, 'foto', 'jpg'],
    ['PNG com tipo errado', '\x89PNG\r\n\x1a\n', 'application/pdf', 'foto', 'png'],
    ['WebP', 'RIFF\0\0\0\0WEBPVP8 ', 'image/webp', 'foto', 'webp'],
    ['HEIC', '\0\0\0\x18ftypheic', 'image/heic', 'foto', 'heic'],
    [
      'XML com marca de ordem',
      '\xef\xbb\xbf<?xml version="1.0"?><nfeProc/>',
      'text/xml',
      'xml',
      'xml',
    ],
  ])('reconhece %s pelo conteúdo', async (_caso, conteudo, mime, tipo, extensao) => {
    const anexo = await armazem.guardar(receber(conteudo, { mime }));
    expect(anexo.tipo).toBe(tipo);
    expect(anexo.caminho).toBe(`anexos/${anexo.id}.${extensao}`);
  });

  it.each([
    ['vazio', '', 'application/pdf'],
    ['texto que diz ser PDF', 'olá', 'application/pdf'],
    ['página HTML', '<!doctype html><html></html>', 'text/xml'],
    ['HTML sem doctype', '<html></html>', 'text/xml'],
    ['SVG', '<svg></svg>', 'image/svg+xml'],
    ['vídeo', '\0\0\0\x18ftypisom', 'image/heic'],
  ])('recusa %s e não deixa sobra', async (_caso, conteudo, mime) => {
    await expect(armazem.guardar(receber(conteudo, { mime }))).rejects.toMatchObject({
      name: 'ErroPorto',
      codigo: 'arquivo-invalido',
    });
    expect(nomes()).toEqual([]);
  });

  it('recusa arquivo grande antes de copiar, pelo tamanho informado ou pelo real', async () => {
    const copiar = jest.spyOn(File.prototype, 'copy');
    const grande = receber(PDF, { tamanhoBytes: LIMITE_ANEXO_BYTES + 1 });
    await expect(armazem.guardar(grande)).rejects.toMatchObject({ codigo: 'arquivo-grande' });
    const mentiroso = receber(PDF.padEnd(LIMITE_ANEXO_BYTES + 1), { tamanhoBytes: 5 });
    await expect(armazem.guardar(mentiroso)).rejects.toMatchObject({ codigo: 'arquivo-grande' });
    expect(copiar).not.toHaveBeenCalled();
  });

  it('avisa quando o arquivo temporário sumiu', async () => {
    const sumido = { ...receber(PDF), uri: 'file:///mock/cache/sumiu.pdf' };
    await expect(armazem.guardar(sumido)).rejects.toMatchObject({ codigo: 'arquivo-ausente' });
  });

  it('separa falta de espaço de outra falha, sem mostrar o caminho', async () => {
    jest.spyOn(File.prototype, 'move').mockRejectedValue(new Error('file:///nome-da-pessoa'));
    const erro: unknown = await armazem.guardar(receber(PDF)).catch((e: unknown) => e);
    expect(erro).toMatchObject({ codigo: 'armazenamento-falhou', message: 'anexos.guardar' });
    expect((erro as Error).cause).toBeUndefined();
    jest.spyOn(Paths, 'availableDiskSpace', 'get').mockReturnValue(1);
    await expect(armazem.guardar(receber(PDF))).rejects.toMatchObject({ codigo: 'sem-espaco' });
    expect(nomes()).toEqual([]);
  });

  it('limpa o nome mostrado', async () => {
    const quebrado = await armazem.guardar(receber(PDF, { nome: ` a\n\u202eb${'c'.repeat(300)}` }));
    expect(quebrado.nome).toBe(`a b${'c'.repeat(117)}`);
    const vazio = await armazem.guardar(receber(PDF, { nome: ' \n ' }));
    expect(vazio.nome).toBe('arquivo.pdf');
  });
});

describe('sobras', () => {
  const temporario = (nome: string, conteudo = PDF): File => {
    const [subpasta = ''] = nome.split('/');
    new Directory(Paths.cache, subpasta).create({ intermediates: true, idempotent: true });
    const arquivo = new File(Paths.cache, nome);
    arquivo.writeSync(bytes(conteudo));
    return arquivo;
  };
  const doArquivo = ({ uri }: File) => ({ uri, nome: 'n', mime: null, tamanhoBytes: null });

  it('nada fica no aparelho depois de guardar e apagar uma nota', async () => {
    const origem = temporario('DocumentPicker/nota.pdf');
    const anexo = await armazem.guardar(doArquivo(origem));
    // A pessoa ainda pode precisar escolher: a cópia só sai quando a nota já tem dono.
    expect(origem.exists).toBe(true);
    await armazem.soltar(doArquivo(origem));
    expect(origem.exists).toBe(false);
    await armazem.apagar(anexo);
    expect(nomes()).toEqual([]);
  });

  it('soltar nunca apaga o que está fora da pasta temporária', async () => {
    const original = new File(Paths.document, 'original.pdf');
    original.writeSync(bytes(PDF));
    await armazem.soltar(doArquivo(original));
    await armazem.soltar({
      ...doArquivo(original),
      uri: `${Paths.cache.uri}/../document/original.pdf`,
    });
    expect(original.exists).toBe(true);
  });

  it('ao abrir, apaga anexo sem dono e cópia pela metade, e mantém os citados', async () => {
    pasta().create({ intermediates: true });
    const antigos = ['citado.pdf', 'solto.pdf', 'metade.parcial', 'x.pdf.parcial'];
    for (const nome of antigos) new File(pasta(), nome).writeSync(bytes(PDF));
    const agora = await armazem.guardar(receber(PDF));
    await armazem.limparSobras(new Set(['anexos/citado.pdf']));
    expect(nomes().sort()).toEqual(['citado.pdf', `${agora.id}.pdf`].sort());
  });

  it('ao abrir, limpa as pastas temporárias, menos o que acabou de ser compartilhado', async () => {
    const caminhos = ['DocumentPicker', 'DocumentScanner', 'ImagePicker', 'Print', 'backup'];
    const velhos = caminhos.map((nome) => temporario(`${nome}/velho.pdf`));
    const alheio = temporario('expo-sharing/recebido.pdf');
    await armazem.limparSobras(new Set());
    expect(velhos.map(({ exists }) => exists)).toEqual([false, false, false, false, false]);
    expect(alheio.exists).toBe(true);

    const zip = temporario('backup/novo.zip');
    jest.spyOn(File.prototype, 'lastModified', 'get').mockReturnValue(Date.now() - 60_000);
    await armazem.limparSobras(new Set());
    expect(zip.exists).toBe(true);
  });

  it('no iPhone, limpa também a cópia que o seletor de arquivos deixa fora do cache', async () => {
    const raiz = 'file:///mock/document/aparelho';
    jest.spyOn(Paths, 'cache', 'get').mockReturnValue(new Directory(`${raiz}/Library/Caches`));
    const criar = (caminho: string): File => {
      const arquivo = new File(`${raiz}/tmp/${caminho}`);
      arquivo.parentDirectory.create({ intermediates: true, idempotent: true });
      arquivo.writeSync(bytes(PDF));
      return arquivo;
    };
    const copia = criar('dev.exemplo-Inbox/nota.pdf');
    const alheio = criar('outra/arquivo.pdf');
    await armazem.limparSobras(new Set());
    expect([copia.exists, alheio.exists]).toEqual([false, true]);
  });
});

describe('anexo conhecido', () => {
  const anexo: Anexo = {
    id: 'a1',
    tipo: 'pdf',
    nome: 'nota.pdf',
    mime: 'application/pdf',
    tamanhoBytes: PDF.length,
    caminho: 'anexos/a1.pdf',
    criadoEm: '2026-02-06T12:00:00.000Z',
  };

  it('recria, substitui e apaga; apagar de novo não é erro', async () => {
    expect(await armazem.existe(anexo)).toBe(false);
    await armazem.gravarBytes(anexo, bytes('%PDF-velho'));
    await armazem.gravarBytes(anexo, bytes(PDF));
    expect(await armazem.lerBytes(anexo)).toEqual(bytes(PDF));
    expect(nomes()).toEqual(['a1.pdf']);
    await armazem.apagar(anexo);
    await armazem.apagar(anexo);
    expect(await armazem.existe(anexo)).toBe(false);
    await expect(armazem.lerBytes(anexo)).rejects.toMatchObject({ codigo: 'arquivo-ausente' });
  });

  it('conteúdo de outro tipo não substitui o que existe', async () => {
    await armazem.gravarBytes(anexo, bytes(PDF));
    await expect(armazem.gravarBytes(anexo, bytes('\xff\xd8\xff'))).rejects.toMatchObject({
      codigo: 'arquivo-invalido',
    });
    expect(await armazem.lerBytes(anexo)).toEqual(bytes(PDF));
  });

  it.each(['../SQLite/dados.db', 'anexos/../instalacao', '/etc/hosts', 'anexos/a/b.pdf', ''])(
    'caminho %j não sai da pasta',
    async (caminho) => {
      const falso = { ...anexo, caminho };
      const recusa = { name: 'ErroPorto', codigo: 'arquivo-invalido' };
      await expect(armazem.gravarBytes(falso, bytes(PDF))).rejects.toMatchObject(recusa);
      await expect(armazem.lerBytes(falso)).rejects.toMatchObject(recusa);
      await expect(armazem.apagar(falso)).rejects.toMatchObject(recusa);
      expect(await armazem.existe(falso)).toBe(false);
      expect(armazem.uri(falso)).toBe(new File(Paths.document, 'anexos/recusado').uri);
    },
  );
});
