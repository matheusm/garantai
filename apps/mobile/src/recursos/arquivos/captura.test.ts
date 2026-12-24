import { ErroPorto, lerCodigo, novoRascunho, preencherComCodigo, type Anexo } from '@app/core';
import { AGORA, servicosFalsos } from '../../testes/servicosFalsos';
import {
  explicarErro,
  guardarComoRascunho,
  juntarAoRascunho,
  rascunhoEmAberto,
  resumoDoRascunho,
  rotaDoRascunho,
  trocarRascunho,
} from './captura';

// Chave fictícia publicada para homologação.
const CHAVE = '35261199999999000191650010000000011000000017';

const anexo = (nome: string): Anexo => ({
  id: nome,
  tipo: nome.endsWith('.jpg') ? 'foto' : 'pdf',
  nome,
  mime: 'application/pdf',
  tamanhoBytes: 1,
  caminho: `anexos/${nome}`,
  criadoEm: AGORA.toISOString(),
});
const arquivo = (nome: string) => ({ uri: `file:///${nome}`, nome, mime: null, tamanhoBytes: 1 });
const antigo = {
  ...novoRascunho('antigo', 'pdf', AGORA),
  loja: 'Loja de teste',
  anexos: [anexo('antigo.pdf')],
};

function montar() {
  const base = servicosFalsos();
  const apagados: string[] = [];
  const soltos: string[] = [];
  const servicos = servicosFalsos({
    anexos: {
      ...base.anexos,
      guardar: async ({ nome }) => {
        if (nome.endsWith('.doc')) throw new ErroPorto('arquivo-invalido', 'tipo');
        if (nome.startsWith('cheio')) throw new ErroPorto('sem-espaco', 'disco');
        return anexo(nome);
      },
      apagar: async ({ nome }) => void apagados.push(nome),
      soltar: async ({ nome }) => void soltos.push(nome),
    },
  });
  return { servicos, apagados, soltos };
}

it('rascunho sem nenhum dado não conta como aberto', () => {
  expect(rascunhoEmAberto(null)).toBeNull();
  expect(rascunhoEmAberto(novoRascunho('a', 'manual', AGORA))).toBeNull();
  expect(rascunhoEmAberto(antigo)).toBe(antigo);
  expect(resumoDoRascunho(antigo)).toBe('Loja de teste, 1 arquivo');
  expect(resumoDoRascunho({ ...antigo, loja: null, anexos: [] })).toBe(
    'Compra sem loja e sem data',
  );
});

it('não troca sem a pessoa aceitar e, ao trocar, apaga os arquivos do antigo', async () => {
  const { servicos, apagados } = montar();
  await servicos.rascunho.salvar(antigo);
  const novo = novoRascunho('novo', 'manual', AGORA);
  expect(await trocarRascunho(servicos, novo, null)).toBe(false);
  expect(await servicos.rascunho.ler()).toBe(antigo);
  expect(apagados).toEqual([]);
  expect(await trocarRascunho(servicos, novo, 'antigo')).toBe(true);
  expect(await servicos.rascunho.ler()).toBe(novo);
  expect(apagados).toEqual(['antigo.pdf']);
});

it('guarda os aceitos, conta os recusados e escolhe a origem', async () => {
  const { servicos } = montar();
  const fotos = await guardarComoRascunho(servicos, [arquivo('a.jpg'), arquivo('b.doc')], null);
  expect(fotos).toMatchObject({
    situacao: 'guardados',
    recusados: ['b.doc'],
    rascunho: { origem: 'foto', anexos: [{ nome: 'a.jpg' }] },
  });
  const aceita = (await servicos.rascunho.ler())!.id;
  const mistos = [arquivo('a.jpg'), arquivo('c.pdf')];
  expect(await guardarComoRascunho(servicos, mistos, aceita)).toMatchObject({
    rascunho: { origem: 'pdf' },
  });
});

it('com todos recusados, o rascunho em aberto fica como estava', async () => {
  const { servicos } = montar();
  await servicos.rascunho.salvar(antigo);
  expect(await guardarComoRascunho(servicos, [arquivo('b.doc')], 'antigo')).toEqual({
    situacao: 'todos-recusados',
    recusados: ['b.doc'],
  });
  expect(await servicos.rascunho.ler()).toBe(antigo);
});

it('falha no meio não deixa arquivo solto nem mexe no rascunho', async () => {
  const { servicos, apagados } = montar();
  await servicos.rascunho.salvar(antigo);
  const arquivos = [arquivo('a.pdf'), arquivo('cheio.pdf')];
  await expect(guardarComoRascunho(servicos, arquivos, 'antigo')).rejects.toMatchObject({
    codigo: 'sem-espaco',
  });
  expect(apagados).toEqual(['a.pdf']);
  expect(await servicos.rascunho.ler()).toBe(antigo);

  // Sem a escolha da pessoa, a cópia também é desfeita.
  const espera = await guardarComoRascunho(servicos, [arquivo('d.pdf')], null);
  expect(espera).toEqual({ situacao: 'falta-escolher' });
  expect(apagados).toEqual(['a.pdf', 'd.pdf']);
});

it('junta sem perder o que já estava preenchido', async () => {
  const { servicos, apagados, soltos } = montar();
  await servicos.rascunho.salvar(antigo);
  await juntarAoRascunho(servicos, [arquivo('a.pdf')], 'antigo');
  const atual = await servicos.rascunho.ler();
  expect(atual).toMatchObject({ id: 'antigo', loja: 'Loja de teste' });
  expect(atual?.anexos.map(({ nome }) => nome)).toEqual(['antigo.pdf', 'a.pdf']);
  expect(await juntarAoRascunho(servicos, [arquivo('b.pdf')], 'outro')).toEqual({
    situacao: 'falta-escolher',
  });
  expect(apagados).toEqual(['b.pdf']);
  // A cópia temporária de "b" continua lá: sem ela, a pessoa não teria o que guardar depois de escolher.
  expect(soltos).toEqual(['a.pdf']);
});

it('a próxima tela depende do que já se sabe e da chave de provedor', async () => {
  const codigo = lerCodigo(CHAVE);
  if (!codigo.ok) throw new Error('chave de teste inválida');
  const vazio = novoRascunho('a', 'codigo', AGORA);
  const lido = preencherComCodigo(vazio, codigo.valor);
  const { cofre } = servicosFalsos();
  const semChave = servicosFalsos();
  const ler = async (id: string) => (id === 'nfparse' ? { segredo: 'teste', via: null } : null);
  const comChave = servicosFalsos({ cofre: { ...cofre, ler } });
  const quebrado = servicosFalsos({
    cofre: { ...cofre, ler: () => Promise.reject(new Error('cofre')) },
  });
  expect(await rotaDoRascunho(comChave, lido)).toBe('/guardar/consulta');
  expect(await rotaDoRascunho(semChave, lido)).toBe('/guardar/conferir');
  expect(await rotaDoRascunho(quebrado, lido)).toBe('/guardar/conferir');
  expect(await rotaDoRascunho(comChave, { ...lido, alertas: ['ficticia'] })).toBe(
    '/guardar/conferir',
  );
  expect(await rotaDoRascunho(comChave, vazio)).toBe('/guardar/manual');
});

it('explica a falta de espaço e não mostra a mensagem técnica', () => {
  expect(explicarErro(new ErroPorto('sem-espaco', 'ENOSPC')).titulo).toBe(
    'Falta espaço no aparelho',
  );
  expect(JSON.stringify(explicarErro(new Error('SQLITE_FULL')))).not.toContain('SQLITE');
});
