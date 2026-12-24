/** Transforma os tokens de design em variáveis CSS. O resultado é gravado em estilos/tokens.css. */
import { tokens } from '@app/marca';

const kebab = (nome: string): string => nome.replace(/[A-Z]/g, (l) => `-${l.toLowerCase()}`);

const bloco = (prefixo: string, valores: Readonly<Record<string, string | number>>): string[] =>
  Object.entries(valores).map(
    ([nome, valor]) =>
      `  --${prefixo}-${kebab(nome)}: ${typeof valor === 'number' && valor !== 0 ? `${valor}px` : valor};`,
  );

/** Texto em rem: acompanha o tamanho de letra que a pessoa escolheu no navegador. */
const rem = (px: number): string => `${px / 16}rem`;

export function gerarTokensCss(): string {
  const textos = Object.entries(tokens.typography.site).flatMap(([nome, t]) => [
    `  --texto-${kebab(nome)}: ${t.fontWeight} ${rem(t.fontSize)} / ${rem(t.lineHeight)} var(--fonte-archivo);`,
    `  --espacamento-${kebab(nome)}: ${t.letterSpacingEm}em;`,
  ]);
  const css = [
    '/* Gerado de packages/marca/src/tokens.json. Não edite: rode `pnpm --filter @app/site tokens`. */',
    ':root {',
    ...bloco('cor', { ...tokens.color.semantic, ...tokens.proposto.color }),
    ...bloco('espaco', tokens.space.semantic),
    ...bloco('raio', tokens.radius),
    `  --divisoria: ${tokens.border.divider.width}px dashed ${tokens.border.divider.color};`,
    `  --borda-controle: ${tokens.border.control.width}px;`,
    `  --altura-controle: ${tokens.size.siteControl}px;`,
    `  --toque-minimo: ${tokens.size.touchMin}px;`,
    `  --foco-largura: ${tokens.proposto.border.focusWidth}px;`,
    `  --foco-afastamento: ${tokens.proposto.border.focusOffset}px;`,
    ...textos,
    '}',
    '',
  ].join('\n');
  // O Prettier escreve cor em minúsculas; assim o arquivo gerado e o formatado são iguais.
  return css.replace(/#[0-9A-F]{6}\b/g, (cor) => cor.toLowerCase());
}
