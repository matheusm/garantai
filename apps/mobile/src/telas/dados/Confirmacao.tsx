import { formatarDataLonga, momentoLocal } from '@app/core';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, FaixaAmarela, Tela, Texto } from '../../componentes';
import { contar, type BackupAberto } from '../../recursos/backup';
import { useCompras } from '../../servicos';
import { espaco } from '../../tema';
import { RecadoNaTela } from './RecadoNaTela';
import { textoCompras, textoContagem } from './textos';
import type { Recado } from './useBackup';

export interface ConfirmacaoProps {
  backup: BackupAberto;
  ocupado: boolean;
  recado: Recado | null;
  aoConfirmar: () => void;
  aoDesistir: () => void;
}

/** Última parada antes de trocar os dados. Até aqui nada foi gravado. */
export function Confirmacao({ backup, ocupado, recado, ...acoes }: ConfirmacaoProps) {
  const compras = useCompras();
  const atuais = compras.estado === 'pronto' ? compras.valor.length : null;
  const feitoEm = formatarDataLonga(momentoLocal(new Date(backup.criadoEm)).data);
  return (
    <Tela
      rodape={
        <>
          <Botao
            titulo={atuais === 0 ? 'Restaurar este backup' : 'Trocar meus dados'}
            ocupado={ocupado}
            aoTocar={acoes.aoConfirmar}
          />
          <Botao
            titulo="Cancelar"
            variante="texto"
            desabilitado={ocupado}
            aoTocar={acoes.aoDesistir}
          />
        </>
      }
    >
      <Cabecalho titulo="Restaurar este backup?" />
      <FaixaAmarela style={estilos.faixa}>
        <Texto estilo="heading">{`Backup de ${feitoEm}`}</Texto>
        <Texto>{textoContagem(contar(backup.compras))}</Texto>
      </FaixaAmarela>
      <View style={estilos.textos}>
        <Texto>
          {atuais === 0
            ? 'Não há compras guardadas neste aparelho.'
            : atuais === null
              ? 'Todas as compras e notas deste aparelho serão apagadas e trocadas pelas do backup.'
              : `Neste aparelho há ${textoCompras(atuais)}. Tudo, inclusive as notas, será apagado e trocado pelo backup.`}
        </Texto>
        {atuais !== 0 && (
          <Texto cor="textMuted">
            Não dá para desfazer. Se precisar dos dados atuais, cancele e exporte antes.
          </Texto>
        )}
        <RecadoNaTela recado={recado} />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  faixa: { gap: espaco.textStackGap },
  textos: {
    gap: espaco.rowGap,
    paddingHorizontal: espaco.screenInline,
    paddingVertical: espaco.screenInline,
  },
});
