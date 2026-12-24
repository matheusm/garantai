import Svg, { Line } from 'react-native-svg';
import { borda } from '../tema';

/** Divisória de picote. É SVG porque o React Native não desenha bem borda tracejada de um só lado. */
export function LinhaPontilhada({ cor = borda.divider.color }: { cor?: string }) {
  return (
    <Svg
      width="100%"
      height={borda.divider.width}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Line
        x1="0"
        y1={borda.divider.width / 2}
        x2="100%"
        y2={borda.divider.width / 2}
        stroke={cor}
        strokeWidth={borda.divider.width}
        strokeDasharray="3 3"
      />
    </Svg>
  );
}
