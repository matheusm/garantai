import type { Id } from '@app/core';
import { usePreventRemove } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Campo, CampoData, Tela, Texto } from '../../componentes';
import { ComProduto, fecharTela, MensagemDeErro, type ProdutoAberto } from '../../recursos/nota';
import { useHoje, useServicos } from '../../servicos';
import { espaco } from '../../tema';
import {
  abrirFormulario,
  aplicarFormulario,
  errosDoFormulario,
  mudarDataCompra,
  type Formulario,
} from './formulario';

export interface TelaEditarProdutoProps {
  produtoId: Id;
}

export function TelaEditarProduto({ produtoId }: TelaEditarProdutoProps) {
  return (
    <ComProduto id={produtoId}>
      {(aberto) => <Correcao key={aberto.produto.id} {...aberto} />}
    </ComProduto>
  );
}

function Correcao({ compra, produto }: ProdutoAberto) {
  const { compras, relogio, novoId } = useServicos();
  const hoje = useHoje();
  const [inicial] = useState(() => abrirFormulario(compra, produto));
  const [form, setForm] = useState(inicial);
  const [saindo, setSaindo] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [gravacao, setGravacao] = useState<'parada' | 'gravando' | 'falhou'>('parada');
  const mudar = (parte: Partial<Formulario>) => setForm((atual) => ({ ...atual, ...parte }));

  const mudou = JSON.stringify(form) !== JSON.stringify(inicial);
  const liberarSaida = usePreventRemove(mudou && !saindo, ({ repeat }) => {
    Alert.alert('Descartar alterações?', 'O que você mudou aqui ainda não foi guardado.', [
      { text: 'Continuar editando', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: () => {
          setSaindo(true);
          repeat();
        },
      },
    ]);
  });

  // Os erros só aparecem depois da primeira tentativa, e somem assim que a pessoa corrige.
  const erros = tentou ? errosDoFormulario(form, hoje) : {};
  const temErros = Object.keys(erros).length > 0;

  const guardar = async () => {
    setTentou(true);
    if (Object.keys(errosDoFormulario(form, hoje)).length > 0) return;
    setGravacao('gravando');
    try {
      const contexto = { agora: relogio.agora(), novoId };
      await compras.salvar(aplicarFormulario(form, { compra, produto }, contexto));
      setSaindo(true);
      liberarSaida();
      fecharTela();
    } catch {
      setGravacao('falhou');
    }
  };

  const paraTodos =
    compra.produtos.length > 1 ? 'Vale para todos os produtos desta compra.' : undefined;
  return (
    <Tela
      rodape={
        <>
          {temErros && <MensagemDeErro texto="Confira os campos marcados em vermelho." />}
          {gravacao === 'falhou' && !temErros && (
            <MensagemDeErro texto="Não deu para guardar. Seus dados continuam aqui." />
          )}
          <Botao
            titulo={gravacao === 'falhou' ? 'Tentar de novo' : 'Guardar'}
            ocupado={gravacao === 'gravando'}
            aoTocar={() => void guardar()}
          />
        </>
      }
    >
      <Cabecalho titulo="Corrigir produto" />
      <View style={estilos.campos}>
        <Campo
          rotulo="Nome do produto"
          value={form.nome}
          erro={erros.nome ?? null}
          onChangeText={(nome) => mudar({ nome })}
        />
        <Campo
          rotulo="Número de série (opcional)"
          ajuda="Costuma estar na etiqueta do aparelho."
          value={form.numeroSerie}
          autoCapitalize="characters"
          autoCorrect={false}
          onChangeText={(numeroSerie) => mudar({ numeroSerie })}
        />
        <Campo
          rotulo="Valor (opcional)"
          value={form.valor}
          erro={erros.valor ?? null}
          keyboardType="decimal-pad"
          onChangeText={(valor) => mudar({ valor })}
        />
        <Campo
          rotulo="Loja (opcional)"
          ajuda={paraTodos}
          value={form.loja}
          onChangeText={(loja) => mudar({ loja })}
        />
        <CampoData
          rotulo="Data da compra"
          ajuda={paraTodos}
          valor={form.dataCompra}
          erro={erros.dataCompra ?? null}
          aoMudar={(data) => setForm((atual) => mudarDataCompra(atual, data))}
        />
        <Texto estilo="heading" accessibilityRole="header" style={estilos.secao}>
          Garantia
        </Texto>
        <Campo
          rotulo="Prazo do fabricante, em meses"
          ajuda="Use o prazo do certificado ou do manual. Deixe em branco para não cadastrar garantia."
          value={form.meses}
          erro={erros.meses ?? null}
          keyboardType="number-pad"
          maxLength={3}
          onChangeText={(meses) => mudar({ meses })}
        />
        <CampoData
          rotulo="Início da garantia"
          ajuda="O dia da entrega ou, sem ela, o da compra."
          valor={form.inicio}
          erro={erros.inicio ?? null}
          aoMudar={(inicio) => mudar({ inicio, inicioSegueCompra: false })}
        />
        <Estendida form={form} erro={erros.estendida ?? null} mudar={mudar} />
      </View>
    </Tela>
  );
}

interface EstendidaProps {
  form: Formulario;
  erro: string | null;
  mudar: (parte: Partial<Formulario>) => void;
}

function Estendida({ form: { estendida }, erro, mudar }: EstendidaProps) {
  if (estendida.tipo === 'meses') {
    return (
      <Campo
        rotulo="Garantia estendida, em meses (opcional)"
        ajuda="Os meses a mais, depois do prazo do fabricante."
        value={estendida.meses}
        erro={erro}
        keyboardType="number-pad"
        maxLength={3}
        onChangeText={(meses) => mudar({ estendida: { tipo: 'meses', meses } })}
      />
    );
  }
  return (
    <View>
      <CampoData
        rotulo="Garantia estendida até"
        valor={estendida.fim}
        erro={erro}
        aoMudar={(fim) => mudar({ estendida: { tipo: 'ate', fim } })}
      />
      <Botao
        titulo="Tirar garantia estendida"
        variante="texto"
        aoTocar={() => mudar({ estendida: { tipo: 'meses', meses: '' } })}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  campos: { gap: 20, paddingHorizontal: espaco.screenInline },
  secao: { marginTop: espaco.titleTop },
});
