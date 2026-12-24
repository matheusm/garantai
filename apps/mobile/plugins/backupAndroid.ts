/**
 * Regras do backup do Android. Sem elas valeriam as do expo-secure-store, que só copiam
 * preferências: o banco com as compras ficaria de fora.
 *
 * Na nuvem vai só o banco. O Android desiste da cópia inteira quando o app passa de 25 MB, e poucas
 * fotos bastam para isso. Na troca direta de aparelho, que não tem esse limite, vão também os
 * arquivos. O que não está listado não é copiado, inclusive as chaves dos provedores.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { AndroidConfig, withAndroidManifest, withDangerousMod } from 'expo/config-plugins';
import type { ExpoConfig } from 'expo/config';

const BANCO = '<include domain="file" path="SQLite/"/>';
const ARQUIVOS = '<include domain="file" path="anexos/"/>';
const CABECALHO = '<?xml version="1.0" encoding="utf-8"?>\n';

export const REGRAS: Readonly<Record<string, string>> = {
  // Android 12 em diante.
  regras_de_copia: `${CABECALHO}<data-extraction-rules>
  <cloud-backup>
    ${BANCO}
  </cloud-backup>
  <device-transfer>
    ${BANCO}
    ${ARQUIVOS}
  </device-transfer>
</data-extraction-rules>
`,
  // Até o Android 11, uma regra só vale para a nuvem e para a troca de aparelho.
  regras_de_backup: `${CABECALHO}<full-backup-content>
  ${BANCO}
</full-backup-content>
`,
};

export default function backupAndroid(config: ExpoConfig): ExpoConfig {
  const comRegras = withDangerousMod(config, [
    'android',
    (mod) => {
      const pasta = join(mod.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      mkdirSync(pasta, { recursive: true });
      for (const [nome, xml] of Object.entries(REGRAS)) {
        writeFileSync(join(pasta, `${nome}.xml`), xml);
      }
      return mod;
    },
  ]);
  return withAndroidManifest(comRegras, (mod) => {
    const app = AndroidConfig.Manifest.getMainApplicationOrThrow(mod.modResults);
    app.$['android:allowBackup'] = 'true';
    app.$['android:fullBackupContent'] = '@xml/regras_de_backup';
    app.$['android:dataExtractionRules'] = '@xml/regras_de_copia';
    return mod;
  });
}
