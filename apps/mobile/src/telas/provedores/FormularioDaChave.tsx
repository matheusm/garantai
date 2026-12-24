import type { DescricaoProvedor } from '@app/providers';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Botao, Campo, LinhaDados, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { EscolhaDaVia } from './EscolhaDaVia';
import { avisoDaVia } from './textos';
import { useAcoesDaChave } from './useAcoesDaChave';
import type { ChaveGuardada } from './useChaves';

export interface FormularioDaChaveProps {
  descricao: DescricaoProvedor;
  guardada: ChaveGuardada | null;
  aoMudar: () => Promise<void>;
}

function textoGuardada({ final, via }: ChaveGuardada, { vias }: DescricaoProvedor): string {
  const chave = final === null ? 'Guardada' : `Termina em ${final}`;
  const nomeDaVia = vias.find(({ id }) => id === via)?.nome;
  return nomeDaVia === undefined ? chave : `${chave} (${nomeDaVia})`;
}

/** Os erros aparecem só depois de a pessoa tentar guardar. */
function conferir(segredo: string, via: string | null, descricao: DescricaoProvedor) {
  return {
    chave:
      segredo === ''
        ? 'Cole a chave criada no site do provedor'
        : /\s/.test(segredo)
          ? 'A chave não pode ter espaço no meio'
          : null,
    via: descricao.vias.length > 0 && via === null ? 'Escolha onde você criou a chave' : null,
  };
}

export function FormularioDaChave({ descricao, guardada, aoMudar }: FormularioDaChaveProps) {
  const { id, nome, vias } = descricao;
  const { acao, recado, guardar, apagar, testar, podeTestar } = useAcoesDaChave(id, aoMudar);
  const [texto, setTexto] = useState('');
  const [via, setVia] = useState(guardada?.via ?? null);
  const [tentou, setTentou] = useState(false);
  const segredo = texto.trim();
  const aviso = avisoDaVia(id, segredo, via);
  const erros = conferir(segredo, via, descricao);

  const aoGuardar = async () => {
    setTentou(true);
    if (erros.chave !== null || erros.via !== null) return;
    if (await guardar(segredo, via)) {
      setTexto('');
      setTentou(false);
    }
  };
  const confirmarApagar = () =>
    Alert.alert(
      'Apagar a chave?',
      `Ela sai só deste aparelho. Para cancelar a chave de vez, use o site da ${nome}.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Apagar chave', style: 'destructive', onPress: () => void apagar() },
      ],
    );

  return (
    <View style={estilos.formulario}>
      {guardada !== null && (
        <LinhaDados rotulo="Sua chave" valor={textoGuardada(guardada, descricao)} />
      )}
      {vias.length > 0 && (
        <View style={estilos.via}>
          <Texto estilo="value">Onde você criou a chave</Texto>
          <EscolhaDaVia vias={vias} escolhida={via} aoEscolher={setVia} />
          {tentou && erros.via !== null && (
            <Texto estilo="caption" cor="textDanger" accessibilityLiveRegion="polite">
              {erros.via}
            </Texto>
          )}
        </View>
      )}
      <Campo
        rotulo={guardada === null ? `Chave da ${nome}` : `Nova chave da ${nome}`}
        ajuda="Fica no armazenamento seguro deste aparelho. Só sai em uma consulta ou teste que você pedir."
        erro={tentou ? erros.chave : null}
        value={texto}
        onChangeText={setTexto}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="off"
        autoCorrect={false}
        spellCheck={false}
        importantForAutofill="no"
        textContentType="none"
        editable={acao === null}
      />
      {aviso !== null && (
        <Texto estilo="value" accessibilityLiveRegion="polite">
          {aviso}
        </Texto>
      )}
      {recado !== null && (
        <Texto estilo="value" cor={recado.erro ? 'textDanger' : 'text'}>
          {recado.texto}
        </Texto>
      )}
      <Botao
        titulo="Guardar chave"
        ocupado={acao === 'guardando'}
        desabilitado={acao !== null && acao !== 'guardando'}
        aoTocar={() => void aoGuardar()}
      />
      {guardada !== null && podeTestar && (
        <Botao
          titulo="Testar chave guardada"
          variante="contorno"
          ocupado={acao === 'testando'}
          desabilitado={acao !== null && acao !== 'testando'}
          aoTocar={() => void testar()}
        />
      )}
      {guardada !== null && (
        <Botao
          titulo="Apagar chave"
          variante="textoPerigo"
          ocupado={acao === 'apagando'}
          desabilitado={acao !== null && acao !== 'apagando'}
          aoTocar={confirmarApagar}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  formulario: { gap: espaco.rowGap },
  via: { gap: espaco.textStackGap },
});
