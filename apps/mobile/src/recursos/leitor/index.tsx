/** Câmera que lê o QR Code do cupom e o código de barras da nota. Nada é gravado nem enviado. */
import { CameraView, PermissionStatus, useCameraPermissions } from 'expo-camera';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';

export type PermissaoDaCamera = 'verificando' | 'concedida' | 'negada';

/** Pede a permissão uma vez, quando `ativa`, e confere de novo quando a pessoa volta dos ajustes. */
export function usePermissaoDaCamera(ativa: boolean): PermissaoDaCamera {
  const [permissao, pedir, atualizar] = useCameraPermissions();
  const [falhou, setFalhou] = useState(false);
  const jaPediu = useRef(false);
  const naoPedida = permissao?.status === PermissionStatus.UNDETERMINED;

  useEffect(() => {
    if (!ativa || !naoPedida || jaPediu.current) return;
    jaPediu.current = true;
    pedir().catch(() => setFalhou(true));
  }, [ativa, naoPedida, pedir]);

  useEffect(() => {
    if (!ativa) return;
    const assinatura = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') atualizar().catch(() => undefined);
    });
    return () => assinatura.remove();
  }, [ativa, atualizar]);

  if (permissao?.granted) return 'concedida';
  if (falhou || permissao?.status === PermissionStatus.DENIED) return 'negada';
  return 'verificando';
}

export interface LeitorDeCodigoProps {
  /** Devolva `true` para encerrar a leitura e `false` para continuar procurando. */
  aoLer: (texto: string) => boolean;
  /** A câmera não abriu. */
  aoFalhar: () => void;
}

/**
 * Lê na imagem inteira. Só uma câmera pode ficar aberta por vez: tire este componente da tela ao
 * perder o foco e antes de abrir o scanner do sistema.
 */
export function LeitorDeCodigo({ aoLer, aoFalhar }: LeitorDeCodigoProps) {
  const encerrado = useRef(false);
  const ultimoRecusado = useRef<string | null>(null);
  return (
    <CameraView
      testID="camera"
      style={StyleSheet.absoluteFill}
      facing="back"
      barcodeScannerSettings={{ barcodeTypes: ['qr', 'code128'] }}
      onMountError={aoFalhar}
      onBarcodeScanned={({ data }) => {
        // O evento se repete enquanto o código está na imagem.
        if (encerrado.current || data === ultimoRecusado.current) return;
        if (aoLer(data)) encerrado.current = true;
        else ultimoRecusado.current = data;
      }}
    />
  );
}
