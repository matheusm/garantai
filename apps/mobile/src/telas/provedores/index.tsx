import type { IdProvedor } from '@app/core';
import { DESCRICOES_PROVEDORES } from '@app/providers';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, ItemSelecionavel, Tela, Texto } from '../../componentes';
import { espaco } from '../../tema';
import { Detalhes } from './Detalhes';
import { FormularioDaChave } from './FormularioDaChave';
import { useChaves } from './useChaves';

export function TelaProvedores() {
  const { estado, recarregar } = useChaves();
  const [tocado, setTocado] = useState<IdProvedor | null>(null);
  const chaves = estado.estado === 'pronto' ? estado.chaves : null;
  const comChave = DESCRICOES_PROVEDORES.find(({ id }) => chaves?.[id]);
  const escolhido = DESCRICOES_PROVEDORES.find(({ id }) => id === tocado) ?? comChave ?? null;

  return (
    <Tela>
      <Cabecalho
        titulo="Consulta de nota"
        apoio="Opcional. Busca loja, itens e valor com uma chave sua, só quando você pedir."
      />
      <View style={estilos.texto}>
        <Texto estilo="value">
          As três integrações ainda não foram testadas com chave real. Podem falhar e gerar cobrança
          do provedor.
        </Texto>
        <Texto cor="textMuted">
          Cupom de Alagoas não precisa de chave: o app busca direto na Sefaz. Nos outros, você
          continua guardando notas por foto, PDF ou digitando.
        </Texto>
      </View>
      <View accessibilityRole="radiogroup">
        {DESCRICOES_PROVEDORES.map(({ id, nome }) => (
          <ItemSelecionavel
            key={id}
            papel="radio"
            titulo={nome}
            {...(chaves?.[id] && { detalhe: 'Com chave' })}
            selecionado={id === escolhido?.id}
            aoTocar={() => setTocado(id)}
          />
        ))}
      </View>
      <View style={estilos.conteudo}>
        {escolhido === null ? (
          <Texto cor="textMuted">
            Toque em um provedor para ver o custo, os dados enviados e os links oficiais.
          </Texto>
        ) : (
          <Detalhes descricao={escolhido} />
        )}
        {estado.estado === 'erro' && (
          <>
            <Texto estilo="value" cor="textDanger" accessibilityLiveRegion="polite">
              Não deu para ler as chaves guardadas neste aparelho.
            </Texto>
            <Botao titulo="Tentar de novo" variante="contorno" aoTocar={() => void recarregar()} />
          </>
        )}
        {escolhido !== null && chaves !== null && (
          <FormularioDaChave
            // Trocar de provedor descarta o que foi digitado e cancela um teste em andamento.
            key={escolhido.id}
            descricao={escolhido}
            guardada={chaves[escolhido.id]}
            aoMudar={() => {
              // Sem isto, apagar a única chave fecharia o provedor e levaria a mensagem junto.
              setTocado(escolhido.id);
              return recarregar();
            }}
          />
        )}
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  texto: {
    gap: espaco.textStackGap,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.rowGap,
  },
  conteudo: {
    gap: espaco.screenInline,
    paddingHorizontal: espaco.screenInline,
    paddingTop: espaco.rowGap,
  },
});
