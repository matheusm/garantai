import {
  formatarChave,
  urlTrazComprador,
  type AlertaNota,
  type ConsultaNota,
  type IdProvedor,
} from '@app/core';
import type { DescricaoProvedor } from '@app/providers';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import {
  Botao,
  Cabecalho,
  ItemSelecionavel,
  LinhaAcao,
  LinhaPontilhada,
  Tela,
  Texto,
} from '../../componentes';
import { AlertasDaNota } from '../../recursos/cadastro';
import { espaco } from '../../tema';
import { motivoParaNaoUsar, type ProvedoresComChave } from './provedoresComChave';
import { AVISO_INTEGRACAO } from './textos';

export interface ConfirmacaoProps {
  consulta: ConsultaNota;
  alertas: readonly AlertaNota[];
  aviso: string | null;
  comChave: ProvedoresComChave;
  aoConsultar: (id: IdProvedor) => void;
  aoPreencher: () => void;
  aoVerChaves: () => void;
}

/** Aparece antes de cada consulta: diz o que sai do aparelho e quanto isso pode custar. */
export function Confirmacao(props: ConfirmacaoProps) {
  const { consulta, comChave, aoConsultar, aoPreencher, aoVerChaves } = props;
  const [preferido, setPreferido] = useState<IdProvedor | null>(null);
  const provedores = comChave.estado === 'pronto' ? comChave.provedores : [];
  const servem = provedores.filter((p) => motivoParaNaoUsar(p, consulta) === null);
  const escolhido = servem.find(({ id }) => id === preferido) ?? servem[0] ?? null;

  return (
    <Tela
      rodape={
        escolhido === null ? (
          <>
            <Botao titulo="Preencher à mão" aoTocar={aoPreencher} />
            {comChave.estado !== 'carregando' && (
              <Botao
                variante="texto"
                titulo={provedores.length === 0 ? 'Cadastrar uma chave' : 'Ver chaves'}
                aoTocar={aoVerChaves}
              />
            )}
          </>
        ) : (
          <>
            <Botao
              titulo={`Consultar com a ${escolhido.nome}`}
              aoTocar={() => aoConsultar(escolhido.id)}
            />
            <Botao variante="texto" titulo="Preencher à mão" aoTocar={aoPreencher} />
          </>
        )
      }
    >
      <Cabecalho titulo="Consultar a nota?" apoio={formatarChave(consulta.nota.chave)} />
      <AlertasDaNota alertas={props.alertas} />
      {props.aviso !== null && (
        <Texto accessibilityRole="alert" style={estilos.aviso}>
          {props.aviso}
        </Texto>
      )}
      {servem.length > 1 && (
        <View accessibilityRole="radiogroup" accessibilityLabel="Provedor da consulta">
          {servem.map(({ id, nome }) => (
            <ItemSelecionavel
              key={id}
              papel="radio"
              titulo={nome}
              selecionado={id === escolhido?.id}
              aoTocar={() => setPreferido(id)}
            />
          ))}
        </View>
      )}
      <View style={estilos.detalhes}>
        {escolhido === null ? (
          <SemProvedor comChave={comChave} consulta={consulta} />
        ) : (
          <Condicoes provedor={escolhido} urlQr={consulta.urlQr} />
        )}
      </View>
    </Tela>
  );
}

function Condicoes({ provedor, urlQr }: { provedor: DescricaoProvedor; urlQr: string | null }) {
  const [linkFalhou, setLinkFalhou] = useState(false);
  return (
    <>
      <Bloco titulo="O que sai do aparelho" texto={provedor.avisoDePrivacidade} />
      {provedor.precisaDoQr && urlQr !== null && urlTrazComprador(urlQr) && (
        <Texto estilo="value">
          Nesta nota, o endereço traz o CPF ou CNPJ de quem comprou, e ele vai junto.
        </Texto>
      )}
      <Bloco titulo="Quanto pode custar" texto={provedor.avisoDeCusto} />
      <Bloco
        titulo="Antes de confiar"
        texto={[AVISO_INTEGRACAO, provedor.avisoDeUso, provedor.avisoDeCobertura]
          .filter((texto) => texto !== null)
          .join(' ')}
      />
      <View>
        <LinhaPontilhada />
        <LinhaAcao
          titulo={`Preços no site da ${provedor.nome}`}
          acao="Abrir"
          aoTocar={() => {
            setLinkFalhou(false);
            Linking.openURL(provedor.paginaDePrecos).catch(() => setLinkFalhou(true));
          }}
        />
        <LinhaPontilhada />
      </View>
      {linkFalhou && (
        <Texto cor="textDanger" accessibilityRole="alert">
          {`Não deu para abrir. O endereço é ${provedor.paginaDePrecos}`}
        </Texto>
      )}
    </>
  );
}

function SemProvedor({ comChave, consulta }: Pick<ConfirmacaoProps, 'comChave' | 'consulta'>) {
  if (comChave.estado === 'carregando') return null;
  if (comChave.estado === 'erro') {
    return <Texto cor="textDanger">Não deu para ler as suas chaves neste aparelho.</Texto>;
  }
  if (comChave.provedores.length === 0) {
    return (
      <Texto>
        Buscar os itens da nota pede uma chave sua em um provedor de consulta, que pode cobrar. É
        opcional: dá para preencher à mão.
      </Texto>
    );
  }
  return comChave.provedores.map((provedor) => (
    <Texto key={provedor.id}>{motivoParaNaoUsar(provedor, consulta)}</Texto>
  ));
}

function Bloco({ titulo, texto }: { titulo: string; texto: string }) {
  return (
    <View style={estilos.bloco}>
      <Texto estilo="value">{titulo}</Texto>
      <Texto>{texto}</Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  aviso: { paddingHorizontal: espaco.screenInline, paddingBottom: espaco.itemBlock },
  detalhes: {
    gap: espaco.itemBlock,
    paddingHorizontal: espaco.screenInline,
    paddingBottom: espaco.itemBlock,
  },
  bloco: { gap: espaco.textStackTight },
});
