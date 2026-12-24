# Expo SDK 58: como implementar cada recurso

Levantado em 24/12/2026 na documentação da versão 58 (`docs.expo.dev/versions/v58.0.0/`), no changelog, nas issues do Expo e no código dos pacotes publicados no npm.

Como ler: "documentado" vem da documentação; "no código" foi lido no pacote publicado; "não verificado" não foi confirmado. **Nada aqui foi instalado, compilado ou executado.** Os trechos são mínimos e precisam passar pelo `tsc` do projeto.

## 1. O que decidir antes de começar

1. **O Xcode 26.3 desta máquina está abaixo do mínimo.** O SDK 58 pede [Xcode 26.4+](https://docs.expo.dev/versions/v58.0.0/#support-for-android-and-ios-versions). Há [relatos de falha exatamente com o 26.3](https://github.com/expo/expo/issues/52754), ainda abertos em 23/12/2026, e a equipe [recusou dar suporte a ele](https://github.com/expo/expo/pull/50784). Opções na seção 5.
2. **Não rode `expo run:ios` nem `expo prebuild` de iOS sem `--no-install`.** No código, o Expo CLI 58 instala o CocoaPods sozinho, sem perguntar, quando não o encontra. Isso violaria a regra de não instalar nada global.
3. **O caminho imediato é o Expo Go 58 no simulador.** Não usa CocoaPods nem compila código nativo, e o simulador [não exige login](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/). Cobre quase tudo, menos câmera e o recebimento pelo menu Compartilhar.
4. **OCR fica fora da primeira versão** (seção 4).
5. **Receber PDF pelo Compartilhar é experimental** e exige build próprio. O botão "Escolher arquivo" precisa ser sempre um caminho completo.

## 2. Base do projeto

| Item | Versão para o SDK 58 |
| --- | --- |
| `expo` | `~58.1.5` |
| `react-native` / `react` | `0.88.2` / `19.3.0` |
| Node | 22.13+, 24.3+ ou 26+ (a máquina tem 24.14.0) |
| iOS / Android mínimos | 16.4 / 7 |
| `compileSdk` / `targetSdk` | 37 / 36 |

Versões dos pacotes: arquivo [`bundledNativeModules.json` do expo 58.1.5](https://unpkg.com/expo@58.1.5/bundledNativeModules.json).

- Instale com `pnpm expo install <pacote>`, que escolhe a versão compatível. Fixe o SDK 58: o SDK 59 está em beta, e a tag `next` do npm já aponta para ele.
- O Metro reconhece o monorepo sozinho. O modo isolado do pnpm é aceito desde o SDK 54; se uma biblioteca falhar, use `nodeLinker: hoisted` no `pnpm-workspace.yaml` ([guia](https://docs.expo.dev/guides/monorepos/)).
- Mantenha uma só versão de `react`, `react-native` e módulos Expo no monorepo.

## 3. Resumo por recurso

| Recurso | Pacote | Expo Go | Simulador iOS | Recomendação |
| --- | --- | --- | --- | --- |
| Ler QR e Code 128 | `expo-camera ~58.0.15` | Sim | Não, só aparelho | Usar `CameraView` |
| Fotografar várias páginas | `expo-camera` (`scanDocumentAsync`) | Incluído; fluxo não testado | Não | Usar, com `expo-image-picker` de reserva |
| Escolher imagem | `expo-image-picker ~58.0.10` | Sim | Galeria sim, câmera não | Usar |
| Escolher PDF | `expo-document-picker ~58.0.5` | Sim | Sim | Usar |
| Receber pelo Compartilhar | `expo-sharing ~58.0.25` | **Não** | Com build próprio | Usar, marcado como experimental |
| Banco | `expo-sqlite ~58.0.20` | Sim | Sim | Usar, migrações próprias |
| Chave do provedor | `expo-secure-store ~58.0.4` | Sim | Sim | Usar |
| Avisos | `expo-notifications ~58.1.12` | Sim, os locais | Sim | Usar, com janela móvel |
| Gerar PDF | `expo-print ~58.0.9` | Sim | Sim | Usar |
| Enviar arquivo | `expo-sharing` | Sim | Sim | Usar |
| Arquivos e visualização | `expo-file-system ~58.0.18` | Sim | Sim | Usar a API nova |
| Copiar texto | `expo-clipboard ~58.0.4` | Sim | Sim | Usar |
| Backup | `file-system` + `fflate 0.8.4` | Sim | Sim | ZIP com JSON e anexos |
| Rotas | `expo-router ~58.1.2` | Sim | Sim | Usar |
| Fonte Archivo | `expo-font ~58.0.12` + `@expo-google-fonts/archivo 0.4.2` | Só com `useFonts` | Sim | `useFonts` |
| Testes | `jest-expo ~58.0.18` | n/a | n/a | Jest no app, Vitest nos pacotes |
| OCR | nenhum | Não | n/a | Fora da primeira versão |

### 3.1 Câmera: QR e Code 128

```tsx
import { CameraView, useCameraPermissions } from 'expo-camera';

const [permission, requestPermission] = useCameraPermissions();
const lido = useRef(false);

<CameraView
  style={{ flex: 1 }}
  facing="back"
  barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128'] }}
  onBarcodeScanned={({ type, data }) => {
    if (lido.current) return; // o evento se repete a cada quadro
    lido.current = true;
    aoLer(type, data);
  }}
/>
```

- **Permissões:** `CAMERA` no Android e `NSCameraUsageDescription` no iOS. O microfone vem ligado por padrão; desligue-o na configuração (seção 6).
- **iOS:** compile com `barcodeScannerEnabled` ligado, que é o padrão.
- **Android:** usa ML Kit `barcode-scanning` embutido no app (no código), sem baixar modelo.
- Só uma câmera pode ficar ativa. Desmonte a tela ao perder o foco.
- **Ler código de uma foto:** `Camera.scanFromURLAsync(uri, ['qr'])` funciona nas duas, mas **no iOS só lê QR**. Code 128 em foto funciona só no Android, e a barra precisa ocupar quase toda a imagem. Não prometa isso no iOS.
- **Recomendação:** `CameraView` própria. Não use `launchScanner`: no Android ele depende do Google Play Services, e a tela é do sistema. Ofereça sempre a digitação dos 44 números.
- A leitura do Code 128 longo da nota em papel precisa de teste em aparelho real (não verificado).

### 3.2 Foto e várias páginas

```ts
import { CameraView } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';

if (CameraView.isDocumentScannerAvailable) {
  const r = await CameraView.scanDocumentAsync({ quality: 0.8, requestPdf: true });
  // null quando a pessoa cancela; r.pages: string[]; r.pdfUri?: string
} else {
  const p = await ImagePicker.requestCameraPermissionsAsync();
  if (p.granted) await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
}
```

- **iOS:** scanner VisionKit. **Android:** scanner do ML Kit, que exige Google Play Services e [1,7 GB de RAM](https://developers.google.com/ml-kit/vision/doc-scanner/android). A versão embutida é `16.0.0-beta1` (no código).
- `quality` não tem efeito no Android.
- As páginas saem na pasta de **cache**. Copie para `Paths.document` na hora.
- Trate erro além de `null`: o código rejeita a promessa se a tela for recriada durante a captura.
- **Reserva:** `launchCameraAsync`, uma foto por vez, com o botão "Adicionar página".

### 3.3 Escolher imagem e PDF

```ts
import * as DocumentPicker from 'expo-document-picker';

const doc = await DocumentPicker.getDocumentAsync({
  type: ['application/pdf', 'image/*'],
  copyToCacheDirectory: true,
  multiple: true,
});
if (!doc.canceled) doc.assets.forEach(({ uri, name, mimeType, size }) => {});

const img = await ImagePicker.launchImageLibraryAsync({
  mediaTypes: ['images'], allowsMultipleSelection: true, quality: 0.8,
});
```

- Abrir a galeria só para imagens não exige pedir permissão.
- Mantenha `copyToCacheDirectory: true`; sem isso, a leitura imediata pode falhar.
- Confira tipo e tamanho antes de guardar. `mimeType` e `size` são opcionais.
- Há uma [issue aberta no iOS](https://github.com/expo/expo/issues/53827): após uma falha de apresentação, as próximas chamadas também são rejeitadas. Não abra o seletor enquanto um modal fecha.

**Guardar e abrir o arquivo:**

```ts
import { Directory, File, Paths } from 'expo-file-system';

const pasta = new Directory(Paths.document, 'anexos');
pasta.create({ intermediates: true, idempotent: true });
const destino = new File(pasta, `${id}.pdf`);
await new File(uri).copy(destino);

if (await destino.canPreview()) await destino.preview({ title: 'Nota' });
```

- No banco, guarde só o caminho **relativo** (`anexos/<id>.pdf`). O caminho absoluto do app pode mudar no iOS após atualização ou restauração (conhecimento da plataforma, não consultado aqui).
- `preview` usa Quick Look no iOS. No Android abre outro app, e pode não haver nenhum: ofereça "Compartilhar" no lugar.
- No SDK 58, `File.write()` passou a ser assíncrono, e as funções antigas só existem em `expo-file-system/legacy`.

### 3.4 Receber PDF pelo menu Compartilhar

Configuração do plugin na seção 6. Recebimento:

```tsx
// src/app/+native-intent.ts
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    return new URL(path).hostname === 'expo-sharing' ? '/receber' : path;
  } catch {
    return '/';
  }
}

// src/app/receber.tsx
import { useIncomingShare } from 'expo-sharing';
const { resolvedSharedPayloads, isResolving, error, clearSharedPayloads } = useIncomingShare();
// copie contentUri para Paths.document e só depois chame clearSharedPayloads()
```

- **Estado:** o Expo marca como [experimental](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/#sharing-to-your-app-from-other-apps). No iOS, a extensão abre o app principal, algo que a Apple não apoia oficialmente e que pode parar de funcionar.
- **iOS:** cria uma extensão e um App Group (`group.<identificador>`). A assinatura em aparelho precisa aceitar App Groups; não verifiquei se conta Apple gratuita basta.
- **Android:** cria filtros de intent `SEND` e `SEND_MULTIPLE`.
- **PDF e imagem são aceitos** pela extensão do iOS (no código). **XML da nota, não:** a versão 58.0.25 trata texto apenas como texto puro e descarta o arquivo. A [correção](https://github.com/expo/expo/pull/53188) ainda é rascunho. Receba XML pelo seletor.
- Use `scheme` como texto, não lista: [lista gera configuração inválida](https://github.com/expo/expo/issues/53496).
- Declare `extensionBundleIdentifier` e `activationRule`. Um [PR aberto](https://github.com/expo/expo/pull/49583) aponta que os padrões da documentação não batem com o código.
- **Alternativa:** `expo-share-intent 9.0.0`, de terceiros, compatível com o SDK 58. Mantenha a entrada atrás de uma interface para poder trocar. Não use os dois juntos.

### 3.5 SQLite e migrações

```ts
import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const migracoes: string[] = [/* SQL da versão 1, 2, 3... */];

export async function migrar(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const linha = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  for (let v = linha?.user_version ?? 0; v < migracoes.length; v++) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      await tx.execAsync(migracoes[v]);
      await tx.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}
```

- Sem permissões. Mesmo comportamento nas duas plataformas.
- Dentro de `withExclusiveTransactionAsync`, use somente `tx`. Ela não existe na web.
- **Chaves estrangeiras:** essa transação abre outra conexão (no código), e `foreign_keys` vale por conexão e não muda no meio de uma transação (regra do SQLite). Não conte com `ON DELETE CASCADE` ali; apague os filhos explicitamente e teste.
- Nunca monte SQL com texto da pessoa em `execAsync`, que não escapa valores. Use `runAsync` com `?`.
- **Recomendação:** SQL numerado e `PRAGMA user_version`, sem ORM. O `core` define a interface do repositório; o app a implementa.
- `useSQLCipher` existe, mas não funciona no Expo Go. Deixe fora da primeira versão e não diga que o banco é criptografado pelo app.

### 3.6 SecureStore

```ts
import * as SecureStore from 'expo-secure-store';

await SecureStore.setItemAsync('provedor.infosimples.chave', chave, {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
});
const chave = await SecureStore.getItemAsync('provedor.infosimples.chave');
await SecureStore.deleteItemAsync('provedor.infosimples.chave');
```

- **iOS:** Keychain. **A chave pode continuar no aparelho depois de desinstalar o app.** Ofereça "Apagar chave" e, na primeira abertura de uma instalação nova, limpe chaves antigas.
- **Android:** SharedPreferences cifrado pelo Keystore; some ao desinstalar. O plugin já exclui esses dados do backup do Android.
- Valores acima de cerca de 2 KB já foram recusados por versões do iOS. Guarde só a chave.
- Não use `requireAuthentication` na primeira versão: não funciona no Expo Go com biometria disponível, e o dado se perde se a biometria mudar.
- A chave nunca entra em banco, log, backup ou mensagem de erro.

### 3.7 Avisos locais (45, 30 e 10 dias antes)

```ts
import * as Notifications from 'expo-notifications';

if (Platform.OS === 'android') {
  await Notifications.setNotificationChannelAsync('garantias', {
    name: 'Fim de garantia', importance: Notifications.AndroidImportance.DEFAULT,
  });
}
const { granted } = await Notifications.requestPermissionsAsync();

await Notifications.scheduleNotificationAsync({
  identifier: `${garantiaId}:45`, // fixo: permite cancelar e recriar
  content: { title: 'Garantia perto do fim', body, data: { url: `/garantia/${garantiaId}` } },
  trigger: {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: dataDoAviso, // sempre no futuro
    channelId: 'garantias',
  },
});
```

**Permissões**

- Android 13+: o pedido só aparece depois de existir um canal. Crie o canal antes.
- iOS: leia `ios.status`, não só o `status` geral, porque existe autorização provisória.
- Peça ao salvar a primeira garantia, explicando o motivo. Se for negada, o app segue e mostra os prazos na tela inicial.

**Limite de 64 no iOS**

- A Apple diz que o sistema [mantém as 64 mais próximas e descarta o resto](https://developer.apple.com/documentation/uikit/uilocalnotification). O texto está na página da API antiga; não achei o número na página atual de `UNUserNotificationCenter`.
- Com três avisos por garantia, 22 garantias já passam do limite.
- **Solução:** o banco guarda a verdade; o sistema recebe só uma janela com os próximos avisos. Use 50 como teto nas duas plataformas.

**Reagendamento**

1. O `core` calcula a lista completa: função pura, recebe "agora", descarta o passado, ordena e corta em 50.
2. O app compara com `getAllScheduledNotificationsAsync()`, cancela o que sobra e cria o que falta.
3. Rode ao abrir o app, ao voltar ao primeiro plano, ao criar, editar ou apagar garantia, após restaurar backup e após mudar a permissão.
4. Junte avisos do mesmo dia para economizar vagas.

Limitação: quem tem muitas garantias e passa meses sem abrir o app só recebe os avisos que couberam na janela.

**Android**

- Reinício e atualização do app: a biblioteca reagenda sozinha (escuta `BOOT_COMPLETED` e `MY_PACKAGE_REPLACED`, no código).
- Sem uso por meses, o Android pode [hibernar o app](https://developer.android.com/topic/performance/app-hibernation), e os avisos não são recriados sozinhos. Forçar a parada também pode cancelá-los. Reabrir o app corrige, pelo passo 3.
- **Não peça alarme exato.** `USE_EXACT_ALARM` é [restrito pela Google Play](https://support.google.com/googleplay/android-developer/answer/13161072) a alarmes e calendários. Sem a permissão, o aviso chega em horário aproximado, o que basta aqui.

**Outros pontos**

- No iOS, o gatilho `DATE` vira um intervalo em segundos (no código). Se a pessoa mudar de fuso, a hora local muda até o próximo reagendamento.
- Agende para 10h no horário local, não à meia-noite.
- No SDK 58, avisos com o app aberto aparecem por padrão.
- Ao tocar no aviso, abra `data.url` com `addNotificationResponseReceivedListener` e `getLastNotificationResponse()`; valide a rota antes.
- No plugin, use `enableRemoteNotifications: false`: o app só usa avisos locais e dispensa a permissão de push da Apple.

### 3.8 Exportar PDF e compartilhar

```ts
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

const { uri } = await Print.printToFileAsync({ html, width: 595, height: 842 }); // A4 a 72 ppi
if (await Sharing.isAvailableAsync()) {
  await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
}
```

- Sem permissões. O arquivo sai no cache, com nome gerado; copie para um nome legível antes de compartilhar.
- O padrão é o papel Carta, por isso o tamanho A4 explícito.
- **iOS:** imagem local por caminho não funciona no HTML. Use base64 (`await file.base64()`) nas duas plataformas, com fotos reduzidas.
- `margins` só vale no iOS; no Android use CSS. Confira as quebras de página em cada uma.
- **Escape todo texto** vindo da pessoa ou do provedor antes de montar o HTML.
- `expo-print` não junta PDFs existentes. Na primeira versão, gere o resumo e compartilhe o PDF original à parte. `shareAsync` envia um arquivo por vez.
- No iPad, informe `anchor`.

### 3.9 Copiar texto

```ts
import * as Clipboard from 'expo-clipboard';
await Clipboard.setStringAsync(codigoDaNota);
```

- Sem permissões. Para dado sensível no Android, há `android.isSensitive`.
- Não leia a área de transferência ao abrir o app. Para colar, espere o toque da pessoa.

### 3.10 Backup e restauração

**Formato:** um ZIP com `manifest.json` (formato, versão, data, quantidade e SHA-256 dos arquivos), `dados.json` e `anexos/`. É melhor que copiar o `.db`: dá para validar, migrar versões antigas e testar no `core` sem aparelho.

```ts
import { zipSync, unzipSync, strToU8 } from 'fflate';

const zip = zipSync({
  'manifest.json': strToU8(JSON.stringify(manifesto)),
  'dados.json': strToU8(JSON.stringify(dados)),
  [`anexos/${id}.pdf`]: [await anexo.bytes(), { level: 0 }],
});
const arquivo = new File(Paths.cache, 'backup-2026-12-24.zip');
await arquivo.write(zip);
await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/zip', UTI: 'public.zip-archive' });
```

**Restauração, nesta ordem:**

1. Escolher o arquivo com `expo-document-picker`.
2. Conferir versão, tamanhos e hashes; recusar nomes com `..` ou caminho absoluto.
3. Gravar os anexos numa pasta temporária.
4. Mostrar o que será trocado e pedir confirmação.
5. Gravar o banco numa transação e mover os anexos. Em erro, manter os dados atuais.
6. Refazer os avisos.

- `fflate` é JavaScript puro, mas o uso no Hermes **não foi verificado**. Tudo passa pela memória: meça com 100 MB e avise acima do limite escolhido.
- As chaves dos provedores ficam fora do backup, e a tela precisa dizer isso.
- O ZIP não tem senha. Avise que ele contém as notas da pessoa.
- No Android, `shareAsync` pode não oferecer "salvar na pasta" em todo aparelho; `Directory.pickDirectoryAsync()` é a alternativa.

**Backup do sistema:** o Android copia dados do app para o Google Drive da pessoa por padrão, com [limite de 25 MB](https://developer.android.com/identity/data/autobackup). Acima disso, para de copiar. No iOS, a pasta de documentos costuma entrar no backup do iCloud (não verificado aqui). Portanto, **não escreva "os dados nunca saem do aparelho"**. Para impedir no Android, use `android.allowBackup: false`; em alguns fabricantes a transferência direta entre aparelhos continua. Isso é uma decisão de produto: privacidade estrita ou recuperação ao trocar de celular.

### 3.11 expo-router

```sh
pnpm expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
```

- `"main": "expo-router/entry"`, rotas em `src/app`, `scheme` definido e `experiments.typedRoutes: true`.
- Funciona igual nas duas plataformas e no Expo Go.
- Testes não podem ficar dentro de `src/app`.
- No SDK 58, a saída web padrão é `server`. O site usa Astro, então não ative a web no app.
- Se usar abas nativas com ícones `md` no Android, instale também `expo-symbols`.

### 3.12 Fonte Archivo

```tsx
import { useFonts } from 'expo-font';
import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';

const [prontas, erro] = useFonts({ Archivo_400Regular, Archivo_600SemiBold, Archivo_700Bold });
// use fontFamily: 'Archivo_700Bold', sem fontWeight
```

- O pacote traz pesos de 100 a 900, com itálicos. Importe por subpasta para não embutir todos.
- Segure a tela de abertura com `expo-splash-screen` até `prontas || erro`.
- **Recomendação:** `useFonts`, porque funciona no Expo Go. O plugin `expo-font` carrega mais rápido, mas exige build próprio; troque depois, se fizer diferença.
- Evite a fonte variável: a faixa de pesos muda entre iOS e Android, e versões abaixo do Android 10 mostram só o peso padrão.
- A licença da fonte é OFL-1.1. Inclua o arquivo `LICENSE_FONT` nos créditos.

### 3.13 Testes

| Onde | Ferramenta |
| --- | --- |
| `packages/core` e `packages/providers` | Vitest 5, sem Expo |
| `apps/mobile` | `jest-expo ~58.0.18`, Jest 30, `@testing-library/react-native` 14 |

```json
{
  "jest": {
    "preset": "jest-expo",
    "transformIgnorePatterns": [
      "node_modules/(?!(.pnpm|(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|standard-navigation))"
    ]
  }
}
```

- O SDK 58 [exige Jest 30](https://docs.expo.dev/develop/unit-testing/). A biblioteca de testes 14 pede também `test-renderer ^1.0.0`; não use `react-test-renderer`.
- `renderRouter`, de `expo-router/testing-library`, agora é assíncrono: use `await`.
- `jest-expo` simula o código nativo. Ele não prova que câmera, avisos ou SQLite funcionam no aparelho.
- Teste no `core`: datas de aviso, corte em 50, mudança de fuso, fim de mês, leitura do código de 44 números, validação do backup e HTML escapado.

## 4. OCR: deixar fora da primeira versão

As duas plataformas têm a base: o ML Kit [reconhece português](https://developers.google.com/ml-kit/vision/text-recognition/v2/languages) e o iOS tem o Vision. O problema está nos módulos que fazem a ponte. O Expo não tem um oficial.

| Módulo | Última versão | Situação |
| --- | --- | --- |
| `expo-text-extractor` | 2.0.0, 28/02/2026 | Vision + ML Kit. Desenvolvido com SDK 54. No iOS, o código não define português nem trata erro do reconhecimento. Devolve só texto, sem posição |
| `@react-native-ml-kit/text-recognition` | 2.0.0, 01/09/2025 | Muito usado, mas mais de um ano sem versão nova |
| `@infinitered/react-native-mlkit-text-recognition` | 5.0.1, 25/11/2025 | Mais de um ano sem versão nova; repositório ativo |
| `react-native-vision-camera-ocr-plus` | 2.1.2, 04/11/2026 | Ativo, mas obriga a trocar a câmera por VisionCamera 5 e mais módulos |
| `rn-mlkit-ocr` | 0.4.0, 12/12/2026 | Recente, porém pré-1.0 e pouco usado |
| `expo-mlkit-ocr` | 0.2.7, 06/05/2026 | Pré-1.0 e pouco usado |

Nenhum foi confirmado com o SDK 58, e todos exigem build próprio. Um valor ou uma data lida errado também gera aviso errado. O código da nota, a foto e a digitação cobrem a primeira versão.

Se voltar ao assunto, prefira um módulo Expo próprio e pequeno (Vision com `pt-BR` e ML Kit), sempre com confirmação da pessoa. Meça antes com cupons reais.

## 5. Como validar nesta máquina

Situação: macOS 26.6.2, Xcode 26.3, simuladores iOS 26.2, sem CocoaPods, Java ou Android SDK.

### Agora, sem instalar nada global

```sh
pnpm -r test
pnpm -r exec tsc --noEmit
cd apps/mobile
pnpm exec expo install --check
pnpm exec expo config --type introspect          # confere permissões e plugins
pnpm exec expo export --platform ios             # confere o pacote JavaScript
pnpm exec expo export --platform android         # idem, sem Android SDK
pnpm exec expo start --ios                       # abre no Expo Go do simulador
```

O Expo publica o Expo Go 58.0.9 para simulador ([lista de versões](https://api.expo.dev/v2/versions/latest)); o CLI oferece a instalação no simulador. Se `expo-dev-client` estiver instalado, use `expo start --go`.

`expo export` não prova que o app nativo compila. Para ver o projeto Android gerado sem compilar, rode `expo prebuild --platform android --no-install` numa cópia descartável.

| Prova | Expo Go no simulador | Precisa de mais |
| --- | --- | --- |
| Telas, rotas, fonte, SQLite, SecureStore | Sim | |
| Escolher PDF ou imagem, exportar, copiar, backup | Sim | |
| Avisos locais e toque no aviso | Sim | Confirmar em aparelho |
| QR, Code 128, scanner de páginas | Não | Aparelho físico |
| Receber pelo Compartilhar | Não | Build próprio |
| Ícone, permissões e textos finais | Não | Build próprio |

O Expo Go usa as permissões e o identificador dele, não os do app.

### iPhone físico

O Expo Go em iPhone físico [exige a mesma conta Expo](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/) no aparelho e no CLI. Login é decisão e ação do dono do projeto.

### Build próprio de iOS

1. **Recomendado:** o dono atualiza o Xcode para 26.4 ou mais novo e instala o CocoaPods. O macOS atual é Tahoe, requisito citado para o 26.4.
2. **Contorno com o Xcode 26.3:** `pnpm patch` em `expo-modules-jsi`. Conferi que a versão 58.0.24 ainda tem o trecho que falha. Pessoas relatam que a correção [compila e abre no simulador com o 26.3](https://github.com/expo/expo/issues/52754). Não testei aqui, não há apoio oficial e ainda é preciso ter CocoaPods.
3. **Swift Package Manager não resolve:** no SDK 58 é experimental. A opção `ios.useCocoaPods: false` só aparece na documentação do SDK 59 e não existe no CLI 58.1.27.

### Android sem SDK local

1. **Celular Android com Expo Go 58:** leia o QR do `expo start`. [Não exige login](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/) nem Java. Prova câmera, scanner, avisos e arquivos.
2. **GitHub Actions**, quando o dono publicar o repositório: a imagem [Ubuntu 24.04](https://github.com/actions/runner-images/blob/main/images/ubuntu/Ubuntu2404-Readme.md) traz Java 17 e Android SDK 37; a [macOS 26](https://github.com/actions/runner-images/blob/main/images/macos/macos-26-arm64-Readme.md) traz Xcode 26.4 a 26.6 e CocoaPods. É o melhor caminho para compilar as duas versões.
3. **Expo Build (EAS):** também compila, mas exige conta.

Até um desses rodar, o correto é dizer **"Android não testado em aparelho"**. No build de release, o SDK 58 liga o R8 por padrão; teste o APK final, não só o de desenvolvimento.

### Roteiro mínimo em aparelho, nas duas plataformas

- Ler QR de NFC-e e Code 128 de DANFE em papel, com pouca luz.
- Fotografar três páginas, fechar o app e reabrir.
- Compartilhar um PDF a partir de e-mail, arquivos e WhatsApp, com o app aberto e fechado.
- Agendar aviso para daqui a 5 minutos, reiniciar o aparelho e tocar no aviso.
- Criar 30 garantias e conferir no máximo 50 avisos pendentes.
- Exportar backup, desinstalar, reinstalar e restaurar.
- Negar câmera e avisos: o app precisa continuar útil.

## 6. Configuração inicial sugerida

Nome, esquema e identificador vêm de um só arquivo. Os valores abaixo são provisórios.

```ts
// apps/mobile/app.config.ts
import type { ExpoConfig } from 'expo/config';
import { marca } from './marca'; // { nome, slug, esquema, identificador, dominio }

const config: ExpoConfig = {
  name: marca.nome,
  slug: marca.slug,
  scheme: marca.esquema, // texto, nunca lista
  platforms: ['ios', 'android'],
  ios: { bundleIdentifier: marca.identificador },
  android: {
    package: marca.identificador,
    blockedPermissions: ['android.permission.RECORD_AUDIO'],
  },
  experiments: { typedRoutes: true },
  plugins: [
    'expo-router',
    'expo-sqlite',
    'expo-secure-store',
    ['expo-camera', {
      cameraPermission: 'Usamos a câmera para ler o código e fotografar a nota.',
      microphonePermission: false,
      recordAudioAndroid: false,
    }],
    ['expo-image-picker', {
      photosPermission: 'Usamos suas fotos só quando você escolhe a imagem de uma nota.',
      cameraPermission: 'Usamos a câmera para ler o código e fotografar a nota.',
      microphonePermission: false,
    }],
    ['expo-notifications', { enableRemoteNotifications: false }],
    ['expo-sharing', {
      ios: {
        enabled: true,
        extensionBundleIdentifier: `${marca.identificador}.compartilhar`,
        appGroupId: `group.${marca.identificador}`,
        activationRule: { supportsFileWithMaxCount: 5, supportsImageWithMaxCount: 5 },
      },
      android: {
        enabled: true,
        singleShareMimeTypes: ['application/pdf', 'image/*'],
        multipleShareMimeTypes: ['application/pdf', 'image/*'],
      },
    }],
  ],
};
export default config;
```

- `microphonePermission: false` é aceito pelos dois plugins de câmera (no caso de `expo-camera`, conferido só nos tipos do pacote). Confirme com `expo config --type introspect` que não sobrou `NSMicrophoneUsageDescription`.
- `supportsFileWithMaxCount` aceita qualquer arquivo, não só PDF. O app deve recusar outros tipos com uma mensagem clara.
- Trocar identificador depois de publicar cria outro app e perde acesso aos dados. Feche o nome antes da primeira publicação.

## 7. Não verificado

- Instalação, compilação e execução de qualquer trecho.
- Expo Go 58.0.9 abrindo nos simuladores iOS 26.2 desta máquina.
- Correção do `expo-modules-jsi` com Xcode 26.3.
- Code 128 de nota brasileira em papel; scanner de páginas dentro do Expo Go.
- App Groups com conta Apple gratuita.
- `fflate` no Hermes e o consumo de memória com muitos anexos.
- Limite de 64 na documentação atual de `UNUserNotificationCenter`: [página consultada](https://developer.apple.com/documentation/usernotifications/unusernotificationcenter), sem o número.
- Pasta de documentos no backup do iCloud.
- OCR em português com qualquer módulo da seção 4.
