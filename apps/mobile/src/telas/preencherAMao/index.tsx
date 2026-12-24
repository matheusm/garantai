import {
  errosDoRascunho,
  formatarReais,
  limparTexto,
  novoRascunho,
  paraCentavos,
  type Rascunho,
} from '@app/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, Cabecalho, Campo, LinhaAcao, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import {
  AlertasDaNota,
  ArquivosGuardados,
  BotaoOutroProduto,
  CamposDaCompra,
  ComRascunho,
  comNovoProduto,
  comPrimeiroProduto,
  DescartarRascunho,
  JuntarArquivos,
  LinhaConsultar,
  SituacaoDoRascunho,
  useEdicaoRascunho,
  type EdicaoRascunho,
} from '../../recursos/cadastro';
import { useHoje, useServicos } from '../../servicos';
import { espaco } from '../../tema';

const VAZIO: Pick<Rascunho, 'loja' | 'dataCompra'> = { loja: null, dataCompra: null };

export function TelaPreencherAMao() {
  const edicao = useEdicaoRascunho();
  const { novo } = useLocalSearchParams<{ novo?: string }>();
  const { rascunho } = edicao;
  if (rascunho.estado !== 'pronto') {
    return <ComRascunho estado={rascunho}>{() => null}</ComRascunho>;
  }
  const atual = rascunho.valor;
  if (atual !== null && novo === '1') return <NovoProduto edicao={edicao} />;
  // Sem rascunho, começa vazia: digitar à mão não depende de nota lida.
  return <Formulario rascunho={atual} edicao={edicao} />;
}

const valorInvalido = (texto: string): boolean =>
  limparTexto(texto) !== null && paraCentavos(texto) === null;

const textoDoValor = (centavos: number | null | undefined): string =>
  typeof centavos === 'number' ? formatarReais(centavos).replace('R$ ', '') : '';

function CampoValor({
  valor,
  aoMudar,
  editavel = true,
}: {
  valor: string;
  aoMudar: (texto: string) => void;
  editavel?: boolean;
}) {
  return (
    <Campo
      editable={editavel}
      rotulo="Valor pago"
      ajuda="Opcional"
      keyboardType="decimal-pad"
      placeholder="0,00"
      value={valor}
      onChangeText={aoMudar}
      erro={valorInvalido(valor) ? 'Escreva um valor como 1.299,90 ou deixe em branco.' : null}
    />
  );
}

function Formulario({ rascunho, edicao }: { rascunho: Rascunho | null; edicao: EdicaoRascunho }) {
  const { novoId, relogio } = useServicos();
  const hoje = useHoje();
  const [valor, setValor] = useState(() => textoDoValor(rascunho?.itens[0]?.valorCentavos));
  const [tentou, setTentou] = useState(false);
  const [seguindo, setSeguindo] = useState(false);
  const nome = rascunho?.itens[0]?.nome ?? '';
  const outros = Math.max(0, (rascunho?.itens.length ?? 0) - 1);

  const mudar = (transformar: (atual: Rascunho) => Rascunho) =>
    edicao.mudar(transformar, () => novoRascunho(novoId(), 'manual', relogio.agora()));

  const continuar = async () => {
    setTentou(true);
    if (rascunho === null) return;
    // Com vários produtos, a escolha é feita na lista: aqui ela travaria sem explicar o motivo.
    const erros = errosDoRascunho(rascunho, hoje);
    if (erros.some((erro) => outros === 0 || erro !== 'falta-produto')) return;
    if (valorInvalido(valor)) return;
    setSeguindo(true);
    // Com vários produtos, a lista mostra quais entram antes de pedir o prazo de cada um.
    if (await edicao.concluir()) router.push(outros > 0 ? rotas.conferirCompra : rotas.prazo);
    setSeguindo(false);
  };

  return (
    <Tela
      rodape={
        <>
          <Botao titulo="Continuar" ocupado={seguindo} aoTocar={() => void continuar()} />
          {rascunho !== null && <SituacaoDoRascunho situacao={edicao.situacao} />}
        </>
      }
    >
      <Cabecalho titulo="Preencha a compra" apoio="Só o produto e a data são obrigatórios." />
      {rascunho !== null && <AlertasDaNota alertas={rascunho.alertas} />}
      <View style={estilos.campos}>
        {rascunho !== null && <ArquivosGuardados anexos={rascunho.anexos} edicao={edicao} />}
        <Campo
          rotulo="Produto"
          value={nome}
          onChangeText={(texto) => mudar((atual) => comPrimeiroProduto(atual, { nome: texto }))}
          erro={tentou && limparTexto(nome) === null ? 'Preencha o nome do produto.' : null}
        />
        <CamposDaCompra rascunho={rascunho ?? VAZIO} mudar={mudar} cobrarData={tentou} />
        <CampoValor
          valor={valor}
          aoMudar={(texto) => {
            setValor(texto);
            mudar((atual) => comPrimeiroProduto(atual, { valorCentavos: paraCentavos(texto) }));
          }}
        />
        {outros > 0 && (
          <LinhaAcao
            titulo={
              outros === 1 ? 'Mais 1 produto nesta compra' : `Mais ${outros} produtos nesta compra`
            }
            acao="Ver"
            aoTocar={() => router.push(rotas.conferirCompra)}
          />
        )}
        <BotaoOutroProduto rascunho={rascunho} edicao={edicao} />
        {rascunho !== null && (
          <>
            <JuntarArquivos edicao={edicao} />
            <LinhaConsultar rascunho={rascunho} />
            <DescartarRascunho edicao={edicao} />
          </>
        )}
      </View>
    </Tela>
  );
}

/** Mais um produto da mesma nota. Só grava ao confirmar, e segue para a lista. */
function NovoProduto({ edicao }: { edicao: EdicaoRascunho }) {
  const [nome, setNome] = useState('');
  const [valor, setValor] = useState('');
  const [tentou, setTentou] = useState(false);
  const [adicionado, setAdicionado] = useState(false);

  const adicionar = async () => {
    setTentou(true);
    if (limparTexto(nome) === null || valorInvalido(valor)) return;
    if (!adicionado) {
      edicao.mudar((atual) => comNovoProduto(atual, { nome, valorCentavos: paraCentavos(valor) }));
      setAdicionado(true);
    }
    if (await edicao.concluir()) router.dismissTo(rotas.conferirCompra);
  };

  return (
    <Tela
      rodape={
        <>
          <Botao titulo="Adicionar" aoTocar={() => void adicionar()} />
          <SituacaoDoRascunho situacao={edicao.situacao} />
        </>
      }
    >
      <Cabecalho titulo="Adicione o produto" apoio="Ele entra na mesma compra, já escolhido." />
      <View style={estilos.campos}>
        <Campo
          rotulo="Produto"
          value={nome}
          editable={!adicionado}
          onChangeText={setNome}
          erro={tentou && limparTexto(nome) === null ? 'Preencha o nome do produto.' : null}
        />
        <CampoValor valor={valor} aoMudar={setValor} editavel={!adicionado} />
      </View>
    </Tela>
  );
}

const estilos = StyleSheet.create({
  campos: { gap: espaco.itemBlock, paddingHorizontal: espaco.screenInline },
});
