import { DEFEITO_QUE_VOLTA, type Conserto, type DataCivil, type Id } from '@app/core';
import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import {
  aplicarMascara,
  Botao,
  Cabecalho,
  Campo,
  Tela,
  Texto,
  type CampoProps,
} from '../../componentes';
import { guardarConserto } from '../../recursos/defeito';
import { useServicos } from '../../servicos';
import { espaco } from '../../tema';
import {
  formularioDe,
  formularioMudou,
  lerRegistro,
  type CampoRegistro,
  type ErrosRegistro,
} from './registro';

export interface FormularioConsertoProps {
  alvo: { readonly compraId: Id; readonly produtoId: Id };
  nomeDoProduto: string;
  conserto: Conserto | null;
  hoje: DataCivil;
  dataCompra: DataCivil;
  aoFechar: () => void;
}

const FALHAS = {
  'nao-gravou': 'Não deu para guardar. Seus dados continuam aqui.',
  'produto-nao-existe': 'Este produto não está mais guardado neste aparelho.',
} as const;

export function FormularioConserto(props: FormularioConsertoProps) {
  const { alvo, nomeDoProduto, conserto, hoje, dataCompra, aoFechar } = props;
  const servicos = useServicos();
  const [inicial] = useState(() => formularioDe(conserto));
  const [formulario, setFormulario] = useState(inicial);
  const [erros, setErros] = useState<ErrosRegistro>({});
  const [falha, setFalha] = useState<keyof typeof FALHAS | null>(null);
  const [gravando, setGravando] = useState(false);

  const sair = (): void => {
    if (gravando) return;
    if (!formularioMudou(inicial, formulario)) {
      aoFechar();
      return;
    }
    Alert.alert('Sair sem guardar?', 'O que você escreveu aqui será perdido.', [
      { text: 'Continuar escrevendo', style: 'cancel' },
      { text: 'Sair sem guardar', style: 'destructive', onPress: aoFechar },
    ]);
  };
  // O formulário ocupa a tela toda: voltar fecha só ele, sem sair do produto.
  usePreventRemove(true, sair);

  const gravar = async (novo: Conserto | null): Promise<void> => {
    setGravando(true);
    setFalha(null);
    const resultado = await guardarConserto(servicos, alvo, novo);
    setGravando(false);
    if (resultado.ok) aoFechar();
    else setFalha(resultado.erro);
  };
  const guardar = (): void => {
    const lido = lerRegistro(formulario, hoje, dataCompra);
    setErros(lido.ok ? {} : lido.erro);
    if (lido.ok) void gravar(lido.valor);
  };
  const apagar = (): void =>
    Alert.alert('Apagar este registro?', 'As datas, o protocolo e o defeito serão apagados.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Apagar', style: 'destructive', onPress: () => void gravar(null) },
    ]);

  const campo = (nome: CampoRegistro) => ({
    value: formulario[nome],
    erro: erros[nome] ?? null,
    onChangeText: (texto: string) => {
      setFormulario((atual) => ({ ...atual, [nome]: texto }));
      setErros((atuais) => ({ ...atuais, [nome]: undefined }));
    },
  });
  const temErro = Object.values(erros).some((erro) => erro !== undefined);

  return (
    <Tela
      rodape={
        <>
          {(falha !== null || temErro) && (
            <Texto cor="textDanger" accessibilityLiveRegion="polite">
              {falha === null ? 'Confira os campos marcados.' : FALHAS[falha]}
            </Texto>
          )}
          <Botao
            titulo={falha === 'nao-gravou' ? 'Tentar de novo' : 'Guardar registro'}
            ocupado={gravando}
            aoTocar={guardar}
          />
          <Botao titulo="Cancelar" variante="texto" desabilitado={gravando} aoTocar={sair} />
        </>
      }
    >
      <Cabecalho titulo="Registro do conserto" apoio={nomeDoProduto} />
      <View style={estilos.campos}>
        <CampoDia
          rotulo="Data do pedido"
          ajuda="O primeiro dia em que você reclamou e consegue provar."
          {...campo('pedidoEm')}
        />
        <Campo
          rotulo="Defeito (opcional)"
          ajuda="O que acontece e desde quando."
          multiline
          style={estilos.variasLinhas}
          maxLength={500}
          {...campo('defeito')}
        />
        <Campo
          rotulo="Protocolo (opcional)"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={60}
          {...campo('protocolo')}
        />
        <CampoDia
          rotulo="Entrega na assistência (opcional)"
          ajuda="Se foi em outro dia, mostramos as duas contas."
          {...campo('entregueEm')}
        />
        <Campo
          rotulo="Prazo combinado, em dias (opcional)"
          ajuda="Só se houve acordo por escrito. Sem isso, a conta usa 30 dias."
          keyboardType="number-pad"
          maxLength={3}
          {...campo('prazoCombinadoDias')}
        />
        <CampoDia
          rotulo="Data da solução (opcional)"
          ajuda={`Quando o problema foi resolvido. A conta para nesse dia. ${DEFEITO_QUE_VOLTA}`}
          {...campo('resolvidoEm')}
        />
        {conserto !== null && (
          <Botao
            titulo="Apagar registro"
            variante="textoPerigo"
            desabilitado={gravando}
            aoTocar={apagar}
          />
        )}
      </View>
    </Tela>
  );
}

/** Como `CampoData`, mas entrega o texto: assim a data pela metade vira erro em vez de sumir. */
function CampoDia({ onChangeText, ...resto }: CampoProps) {
  return (
    <Campo
      {...resto}
      placeholder="dd/mm/aaaa"
      keyboardType="number-pad"
      maxLength={10}
      onChangeText={(texto) => onChangeText?.(aplicarMascara(texto))}
    />
  );
}

const estilos = StyleSheet.create({
  // Sem isso, o Android centraliza o texto na altura do campo.
  variasLinhas: { textAlignVertical: 'top' },
  campos: { gap: espaco.screenInline, paddingHorizontal: espaco.screenInline },
});
