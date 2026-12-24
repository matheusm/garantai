import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { borda, cores, raio, tamanho, type Cor, type EstiloTexto } from '../tema';
import { Texto } from './Texto';

export type VarianteBotao =
  | 'primario'
  /** Amarelo, para fundo tinta. */
  | 'primarioSobreTinta'
  | 'contorno'
  | 'contornoSobreTinta'
  /** Sem fundo nem borda. */
  | 'texto'
  | 'textoSobreTinta'
  | 'textoPerigo';

export interface BotaoProps {
  titulo: string;
  aoTocar: () => void;
  variante?: VarianteBotao;
  desabilitado?: boolean;
  /** Bloqueia o toque e mostra atividade, sem mudar o tamanho. */
  ocupado?: boolean;
  /** Só quando o título não basta para quem usa leitor de tela. */
  rotulo?: string;
  /** Quando o desenho pede outro tamanho de letra. */
  estilo?: EstiloTexto;
  style?: StyleProp<ViewStyle>;
}

interface Aparencia {
  readonly fundo: string;
  readonly pressionado: string;
  readonly texto: Cor;
  readonly borda?: string;
  readonly altura: number;
}

const APARENCIAS: Readonly<Record<VarianteBotao, Aparencia>> = {
  primario: {
    fundo: cores.actionPrimary,
    pressionado: cores.actionPrimaryPressed,
    texto: 'actionPrimaryText',
    altura: tamanho.buttonPrimary,
  },
  primarioSobreTinta: {
    fundo: cores.actionOnInverse,
    pressionado: cores.background,
    texto: 'actionOnInverseText',
    altura: tamanho.buttonPrimary,
  },
  contorno: {
    fundo: 'transparent',
    pressionado: cores.skeleton,
    texto: 'text',
    borda: cores.controlBorder,
    altura: tamanho.buttonSecondary,
  },
  contornoSobreTinta: {
    fundo: 'transparent',
    pressionado: cores.actionPrimaryPressed,
    texto: 'textOnInverse',
    borda: cores.controlBorderOnInverse,
    altura: tamanho.buttonPrimary,
  },
  texto: {
    fundo: 'transparent',
    pressionado: 'transparent',
    texto: 'text',
    altura: tamanho.buttonText,
  },
  textoSobreTinta: {
    fundo: 'transparent',
    pressionado: 'transparent',
    texto: 'textOnInverse',
    altura: tamanho.toqueMinimo,
  },
  textoPerigo: {
    fundo: 'transparent',
    pressionado: 'transparent',
    texto: 'textDanger',
    altura: tamanho.buttonText,
  },
};

const SO_TEXTO: ReadonlySet<VarianteBotao> = new Set(['texto', 'textoSobreTinta', 'textoPerigo']);

export function Botao({
  titulo,
  aoTocar,
  variante = 'primario',
  desabilitado = false,
  ocupado = false,
  rotulo,
  estilo,
  style,
}: BotaoProps) {
  const aparencia = APARENCIAS[variante];
  const soTexto = SO_TEXTO.has(variante);
  const corTexto: Cor = desabilitado ? 'actionDisabledText' : aparencia.texto;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? titulo}
      accessibilityState={{ disabled: desabilitado || ocupado, busy: ocupado }}
      disabled={desabilitado || ocupado}
      onPress={aoTocar}
      style={({ pressed }) => [
        estilos.base,
        { minHeight: aparencia.altura, backgroundColor: aparencia.fundo },
        aparencia.borda !== undefined && {
          borderWidth: borda.control.width,
          borderColor: aparencia.borda,
        },
        pressed && { backgroundColor: aparencia.pressionado },
        pressed && soTexto && estilos.textoPressionado,
        desabilitado && !soTexto && estilos.desabilitado,
        variante === 'textoSobreTinta' && estilos.semFolga,
        style,
      ]}
    >
      {ocupado ? (
        <ActivityIndicator color={cores[corTexto]} />
      ) : (
        <Texto
          estilo={estilo ?? (soTexto ? 'value' : 'rowStrong')}
          cor={corTexto}
          style={estilos.titulo}
        >
          {titulo}
        </Texto>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: raio.control,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  // No visor, o texto alinha com a margem da tela.
  semFolga: { paddingHorizontal: 0, paddingVertical: 0 },
  titulo: { textAlign: 'center' },
  textoPressionado: { opacity: 0.6 },
  desabilitado: {
    backgroundColor: cores.actionDisabledBackground,
    borderColor: cores.actionDisabledBackground,
  },
});
