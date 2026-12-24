import marca from '@app/marca/marca.json';
import tokens from '@app/marca/tokens.json';
import type { ExpoConfig } from 'expo/config';

const USO_DA_CAMERA = 'Usamos a câmera para ler o código e fotografar a nota.';
const TIPOS_ACEITOS = ['application/pdf', 'image/*'];
const cor = tokens.color.semantic;

const config: ExpoConfig = {
  name: marca.nome,
  slug: marca.slug,
  scheme: marca.esquema,
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'light',
  icon: './assets/icone.png',
  platforms: ['ios', 'android'],
  ios: {
    bundleIdentifier: marca.identificador,
    // Faz os textos do próprio sistema, como o "Voltar", saírem em português.
    infoPlist: { CFBundleDevelopmentRegion: 'pt-BR', CFBundleLocalizations: ['pt-BR'] },
  },
  android: {
    package: marca.identificador,
    adaptiveIcon: {
      foregroundImage: './assets/icone-android.png',
      monochromeImage: './assets/icone-android-monocromatico.png',
      backgroundColor: cor.backgroundHighlight,
    },
    blockedPermissions: [
      'android.permission.RECORD_AUDIO',
      // O modelo do Expo pede para desenhar sobre outros apps. Só o medidor de quadros do
      // desenvolvimento usa isso, e ele tem a própria declaração.
      'android.permission.SYSTEM_ALERT_WINDOW',
    ],
  },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-sqlite',
    ['expo-secure-store', { faceIDPermission: false, configureAndroidBackup: false }],
    './plugins/backupAndroid',
    './plugins/redeAndroid',
    'expo-status-bar',
    [
      'expo-splash-screen',
      { backgroundColor: cor.backgroundHighlight, image: './assets/abertura.png', imageWidth: 160 },
    ],
    [
      'expo-camera',
      { cameraPermission: USO_DA_CAMERA, microphonePermission: false, recordAudioAndroid: false },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Usamos suas fotos só quando você escolhe a imagem de uma nota.',
        cameraPermission: USO_DA_CAMERA,
        microphonePermission: false,
      },
    ],
    [
      'expo-notifications',
      {
        enableRemoteNotifications: false,
        icon: './assets/aviso-android.png',
        color: cor.backgroundInverse,
      },
    ],
    [
      'expo-sharing',
      {
        ios: {
          enabled: true,
          extensionBundleIdentifier: `${marca.identificador}.compartilhar`,
          appGroupId: `group.${marca.identificador}`,
          activationRule: { supportsFileWithMaxCount: 5, supportsImageWithMaxCount: 5 },
        },
        android: {
          enabled: true,
          singleShareMimeTypes: TIPOS_ACEITOS,
          multipleShareMimeTypes: TIPOS_ACEITOS,
        },
      },
    ],
  ],
};

export default config;
