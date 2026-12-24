import { Platform, StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, LinhaPontilhada, Tela, Texto } from '../../componentes';
import { LIMITE_TOTAL_MB, tamanhoDosAnexos } from '../../recursos/backup';
import { useCompras } from '../../servicos';
import { espaco } from '../../tema';
import { Confirmacao } from './Confirmacao';
import { RecadoNaTela } from './RecadoNaTela';
import { textoDoTamanho } from './textos';
import { useBackup } from './useBackup';

export function TelaDados() {
  const { tarefa, recado, passouDoLimite, aberto, ...acoes } = useBackup();
  const { exportar, escolher, restaurar, desistir } = acoes;
  const compras = useCompras();
  const semCompras = compras.estado === 'pronto' && compras.valor.length === 0;
  const ocupados = compras.estado === 'pronto' ? tamanhoDosAnexos(compras.valor) : 0;
  const soDados = passouDoLimite || ocupados > LIMITE_TOTAL_MB * 1024 * 1024;

  if (aberto !== null) {
    return (
      <Confirmacao
        backup={aberto}
        ocupado={tarefa === 'restaurando'}
        recado={recado}
        aoConfirmar={() => void restaurar(aberto)}
        aoDesistir={desistir}
      />
    );
  }
  return (
    <Tela>
      <Cabecalho
        titulo="Seus dados"
        apoio="Leve suas compras e notas para outro aparelho ou guarde uma cópia."
      />
      <View style={estilos.blocos}>
        <RecadoNaTela recado={recado} />
        <Texto estilo="heading" accessibilityRole="header">
          Exportar
        </Texto>
        <Texto>
          Cria um arquivo ZIP com as compras, os prazos e as notas. O arquivo não tem senha: quem
          tiver acesso a ele consegue ver tudo. Guarde em um lugar seguro.
        </Texto>
        <Texto cor="textMuted">
          As chaves de consulta e a compra que você ainda está preenchendo não entram.
        </Texto>
        {ocupados > 0 && <Texto cor="textMuted">{textoDoTamanho(ocupados)}</Texto>}
        {semCompras && <Texto cor="textMuted">Ainda não há compras para exportar.</Texto>}
        <Botao
          titulo="Exportar backup"
          ocupado={tarefa === 'compartilhando'}
          desabilitado={semCompras || (tarefa !== null && tarefa !== 'compartilhando')}
          aoTocar={() => void exportar('compartilhando')}
        />
        {Platform.OS === 'android' && (
          <Botao
            titulo="Salvar em uma pasta"
            variante="contorno"
            ocupado={tarefa === 'salvando'}
            desabilitado={semCompras || (tarefa !== null && tarefa !== 'salvando')}
            aoTocar={() => void exportar('salvando')}
          />
        )}
        {soDados && (
          <Botao
            titulo="Exportar só os dados"
            variante="contorno"
            desabilitado={semCompras || tarefa !== null}
            aoTocar={() => void exportar('compartilhando', true)}
          />
        )}
        <LinhaPontilhada />
        <Texto estilo="heading" accessibilityRole="header">
          Restaurar
        </Texto>
        <Texto>
          Troca as compras deste aparelho pelas de um backup. Antes de trocar, o app confere o
          arquivo e pede a sua confirmação.
        </Texto>
        <Botao
          titulo="Escolher backup"
          variante="contorno"
          ocupado={tarefa === 'lendo'}
          desabilitado={tarefa !== null && tarefa !== 'lendo'}
          aoTocar={() => void escolher()}
        />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  blocos: { gap: espaco.rowGap, paddingHorizontal: espaco.screenInline },
});
