import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { ExportedConfigWithProps } from 'expo/config-plugins';
import backupAndroid from './backupAndroid';

type Mod = (config: ExportedConfigWithProps) => Promise<unknown>;

it('grava as duas regras: banco na nuvem, arquivos só na troca de aparelho', async () => {
  const raiz = mkdtempSync(join(tmpdir(), 'regras-'));
  try {
    const config = backupAndroid({ name: 'teste', slug: 'teste' });
    const { mods } = config as unknown as { mods: { android: { dangerous: Mod } } };
    await mods.android.dangerous({
      ...config,
      modResults: {},
      modRequest: { platformProjectRoot: raiz },
    } as unknown as ExportedConfigWithProps);
    const ler = (nome: string) => readFileSync(join(raiz, 'app/src/main/res/xml', nome), 'utf8');
    const nova = ler('regras_de_copia.xml');
    const [nuvem, troca] = nova.split('</cloud-backup>');
    expect(nuvem).toContain('path="SQLite/"');
    expect(nuvem).not.toContain('anexos');
    expect(troca).toContain('path="SQLite/"');
    expect(troca).toContain('path="anexos/"');
    const antiga = ler('regras_de_backup.xml');
    expect(antiga).toContain('path="SQLite/"');
    // As chaves ficam nas preferências, que não entram em nenhuma cópia.
    expect(nova + antiga).not.toContain('sharedpref');
  } finally {
    rmSync(raiz, { recursive: true });
  }
});
