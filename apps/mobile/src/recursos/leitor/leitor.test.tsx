import { act, render, renderHook } from '@testing-library/react-native';
import { useCameraPermissions, type CameraViewProps } from 'expo-camera';
import { AppState } from 'react-native';
import { LeitorDeCodigo, usePermissaoDaCamera } from './index';

let camera: CameraViewProps = {};
jest.mock('expo-camera', () => ({
  CameraView: (props: CameraViewProps) => {
    camera = props;
    return null;
  },
  PermissionStatus: { UNDETERMINED: 'undetermined', DENIED: 'denied', GRANTED: 'granted' },
  useCameraPermissions: jest.fn(),
}));

const pedir = jest.fn();
const atualizar = jest.fn();
const permissao = (status: string | null) =>
  jest
    .mocked(useCameraPermissions)
    .mockReturnValue([
      status === null ? null : { status, granted: status === 'granted' },
      pedir,
      atualizar,
    ] as unknown as ReturnType<typeof useCameraPermissions>);

beforeEach(() => {
  jest.clearAllMocks();
  pedir.mockResolvedValue(undefined);
  atualizar.mockResolvedValue(undefined);
});

it('lê QR e Code 128, ignora o mesmo código recusado e para no primeiro aceito', async () => {
  const aoLer = jest.fn((texto: string) => texto === 'bom');
  await render(<LeitorDeCodigo aoLer={aoLer} aoFalhar={jest.fn()} />);
  expect(camera.barcodeScannerSettings).toEqual({ barcodeTypes: ['qr', 'code128'] });
  const ler = (data: string) =>
    camera.onBarcodeScanned?.({ data } as Parameters<
      NonNullable<CameraViewProps['onBarcodeScanned']>
    >[0]);
  ['ruim', 'ruim', 'bom', 'bom', 'outro'].forEach(ler);
  expect(aoLer.mock.calls).toEqual([['ruim'], ['bom']]);
});

it('pede a permissão uma vez, só quando a câmera é necessária', async () => {
  permissao('undetermined');
  const { result, rerender } = await renderHook(
    ({ ativa }: { ativa: boolean }) => usePermissaoDaCamera(ativa),
    { initialProps: { ativa: false } },
  );
  expect(pedir).not.toHaveBeenCalled();
  await rerender({ ativa: true });
  await rerender({ ativa: false });
  await rerender({ ativa: true });
  expect(pedir).toHaveBeenCalledTimes(1);
  expect(result.current).toBe('verificando');
  permissao('granted');
  await rerender({ ativa: true });
  expect(result.current).toBe('concedida');
});

it('não insiste depois da recusa e confere de novo ao voltar dos ajustes', async () => {
  const assinar = jest.spyOn(AppState, 'addEventListener');
  permissao('denied');
  const { result } = await renderHook(() => usePermissaoDaCamera(true));
  expect(result.current).toBe('negada');
  expect(pedir).not.toHaveBeenCalled();
  await act(async () => assinar.mock.calls.at(-1)?.[1]('active'));
  expect(atualizar).toHaveBeenCalledTimes(1);
});

it('falha ao pedir vira "negada", sem espera sem fim', async () => {
  permissao('undetermined');
  pedir.mockRejectedValue(new Error('sistema'));
  const { result } = await renderHook(() => usePermissaoDaCamera(true));
  expect(result.current).toBe('negada');
});
