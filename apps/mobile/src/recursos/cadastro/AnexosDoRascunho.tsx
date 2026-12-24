import { ehErroPorto, LIMITE_ANEXO_MB, type Anexo, type ArquivoRecebido } from '@app/core';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Botao, LinhaAcao, LinhaPontilhada, Texto, useLetraAmpliada } from '../../componentes';
import { useServicos } from '../../servicos';
import { espaco } from '../../tema';
import { escolherNota, fotografarNota } from '../arquivos';
import { abrirArquivo } from '../compartilhar';
import type { EdicaoRascunho } from './useEdicaoRascunho';

function textoDaFalha(erro: unknown): string {
  const codigo = ehErroPorto(erro) ? erro.codigo : null;
  if (codigo === 'permissao-negada') {
    return 'A câmera está desligada para este app. Escolha um arquivo ou ligue a câmera nos ajustes.';
  }
  if (codigo === 'sem-espaco') return 'Falta espaço no aparelho para guardar este arquivo.';
  if (codigo === 'arquivo-grande') {
    return `Este arquivo passa de ${LIMITE_ANEXO_MB} MB. Escolha outro menor.`;
  }
  if (codigo === 'arquivo-invalido') return 'Não conseguimos abrir este arquivo. Escolha outro.';
  return 'Não deu para juntar o arquivo. Tente de novo.';
}

interface AnexosProps {
  anexos: readonly Anexo[];
  edicao: EdicaoRascunho;
}

function Falha({ texto }: { texto: string | null }) {
  if (texto === null) return null;
  return (
    <Texto cor="textDanger" accessibilityRole="alert">
      {texto}
    </Texto>
  );
}

/** Quantos arquivos já estão guardados, com toque para abrir e para tirar cada um. */
export function ArquivosGuardados({ anexos, edicao }: AnexosProps) {
  const servicos = useServicos();
  const ampliada = useLetraAmpliada();
  const [falha, setFalha] = useState<string | null>(null);
  if (anexos.length === 0) return null;

  const abrir = async (anexo: Anexo) => {
    setFalha(null);
    try {
      await abrirArquivo(servicos.anexos.uri(anexo), anexo.mime);
    } catch {
      setFalha('Não deu para abrir este arquivo.');
    }
  };
  const tirar = async (anexo: Anexo) => {
    edicao.mudar((atual) => ({
      ...atual,
      anexos: atual.anexos.filter(({ id }) => id !== anexo.id),
    }));
    // O arquivo só sai depois que o rascunho parou de apontar para ele.
    if (await edicao.concluir()) await servicos.anexos.apagar(anexo).catch(() => undefined);
  };

  return (
    <View>
      <Texto estilo="value">
        {anexos.length === 1 ? '1 arquivo guardado' : `${anexos.length} arquivos guardados`}
      </Texto>
      {anexos.map((anexo) => (
        <View key={anexo.id}>
          <View style={!ampliada && estilos.arquivo}>
            <View style={!ampliada && estilos.nome}>
              <LinhaAcao titulo={anexo.nome} acao="Abrir" aoTocar={() => void abrir(anexo)} />
            </View>
            <Botao
              variante="texto"
              titulo="Tirar"
              rotulo={`Tirar ${anexo.nome}`}
              aoTocar={() => void tirar(anexo)}
            />
          </View>
          <LinhaPontilhada />
        </View>
      ))}
      <Falha texto={falha} />
    </View>
  );
}

/** Mais fotos e PDFs da nota. Cada arquivo é copiado para o app antes de entrar no rascunho. */
export function JuntarArquivos({ edicao }: Pick<AnexosProps, 'edicao'>) {
  const servicos = useServicos();
  const [ocupado, setOcupado] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  const juntar = async (buscar: () => Promise<readonly ArquivoRecebido[]>) => {
    setOcupado(true);
    setFalha(null);
    try {
      for (const arquivo of await buscar()) {
        const anexo = await servicos.anexos.guardar(arquivo);
        edicao.mudar((atual) => ({ ...atual, anexos: [...atual.anexos, anexo] }));
        await servicos.anexos.soltar(arquivo).catch(() => undefined);
      }
    } catch (erro) {
      setFalha(textoDaFalha(erro));
    } finally {
      setOcupado(false);
    }
  };

  return (
    <View style={estilos.grupo}>
      <Botao
        variante="contorno"
        titulo="Fotografar outra página"
        ocupado={ocupado}
        aoTocar={() => void juntar(fotografarNota)}
      />
      <Botao
        variante="contorno"
        titulo="Juntar foto ou PDF"
        desabilitado={ocupado}
        aoTocar={() => void juntar(escolherNota)}
      />
      <Falha texto={falha} />
    </View>
  );
}

export function AnexosDoRascunho({ anexos, edicao }: AnexosProps) {
  return (
    <View style={estilos.grupo}>
      {anexos.length === 0 && <Texto estilo="value">Páginas da nota</Texto>}
      <ArquivosGuardados anexos={anexos} edicao={edicao} />
      <JuntarArquivos edicao={edicao} />
    </View>
  );
}

const estilos = StyleSheet.create({
  grupo: { gap: espaco.buttonGap },
  arquivo: { flexDirection: 'row', alignItems: 'center' },
  nome: { flex: 1 },
});
