import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';
import { rotas } from '../../navegacao/rotas';
import { cores, tamanho, tipografia } from '../../tema';

const DENTES = [0, 45, 90, 135, 180, 225, 270, 315];

export function BotaoAjustes() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Ajustes"
      onPress={() => router.push(rotas.ajustes)}
      style={({ pressed }) => [estilos.botao, pressed && estilos.pressionado]}
    >
      <Svg width={tamanho.radio} height={tamanho.radio} viewBox="0 0 24 24">
        {DENTES.map((angulo) => (
          <Line
            key={angulo}
            x1={12}
            y1={5}
            x2={12}
            y2={1.5}
            stroke={cores.text}
            strokeWidth={3.5}
            transform={`rotate(${angulo} 12 12)`}
          />
        ))}
        <Circle cx={12} cy={12} r={6} fill="none" stroke={cores.text} strokeWidth={3} />
      </Svg>
    </Pressable>
  );
}

const SOBRA_VERTICAL = (tamanho.toqueMinimo - (tipografia.title.lineHeight ?? 0)) / 2;

const estilos = StyleSheet.create({
  botao: {
    width: tamanho.toqueMinimo,
    height: tamanho.toqueMinimo,
    alignItems: 'center',
    justifyContent: 'center',
    // A área de toque passa do desenho sem empurrar o título nem sair da margem de 24.
    marginVertical: -SOBRA_VERTICAL,
    marginRight: -(tamanho.toqueMinimo - tamanho.radio) / 2,
  },
  pressionado: { opacity: 0.6 },
});
