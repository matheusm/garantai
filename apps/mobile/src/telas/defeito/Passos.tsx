import { StyleSheet, View } from 'react-native';
import { LinhaPontilhada, Texto } from '../../componentes';
import { espaco } from '../../tema';

const PASSOS = [
  { titulo: 'Registre o defeito', texto: 'Grave um vídeo e anote quando começou.' },
  {
    titulo: 'Fale com a loja, a assistência ou o fabricante',
    texto: 'Peça e guarde o número do protocolo.',
  },
  {
    titulo: 'Acompanhe o conserto',
    texto:
      'Em geral, o prazo é de 30 dias, mas há exceções. Anote a data do pedido e avisamos quando esse prazo passar.',
  },
] as const;

export function Passos() {
  return (
    <View style={estilos.passos}>
      {PASSOS.map(({ titulo, texto }) => (
        <View key={titulo}>
          <View accessible style={estilos.passo}>
            <Texto estilo="rowBold">{titulo}</Texto>
            <Texto cor="textMuted">{texto}</Texto>
          </View>
          <LinhaPontilhada />
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  passos: { paddingHorizontal: espaco.screenInline, paddingTop: espaco.lineGapWide },
  passo: { gap: espaco.lineGap, paddingVertical: espaco.rowBlock },
});
