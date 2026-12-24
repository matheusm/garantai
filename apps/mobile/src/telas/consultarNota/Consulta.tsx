import { formatarChave, type AlertaNota, type ConsultaNota, type IdFonte } from '@app/core';
import { DESCRICOES_PROVEDORES } from '@app/providers';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';
import { useServicos } from '../../servicos';
import { Confirmacao } from './Confirmacao';
import { ConfirmacaoSefaz } from './ConfirmacaoSefaz';
import { ErroDaConsulta } from './ErroDaConsulta';
import { lerProvedoresComChave, type ProvedoresComChave } from './provedoresComChave';
import { useConsulta } from './useConsulta';

export function Consulta({
  consulta,
  alertas,
}: {
  consulta: ConsultaNota;
  alertas: readonly AlertaNota[];
}) {
  const { cofre, sefaz } = useServicos();
  const nomeSefaz = sefaz.nomePara(consulta.nota);
  /** A pessoa preferiu um provedor, ou a Sefaz não resolveu. */
  const [semSefaz, setSemSefaz] = useState(false);
  const [comChave, setComChave] = useState<ProvedoresComChave>({ estado: 'carregando' });
  const { etapa, consultar, cancelar, gravar, recomecar } = useConsulta(consulta);

  // Ao voltar dos ajustes, a chave pode ter sido criada, trocada ou apagada.
  useFocusEffect(
    useCallback(() => {
      let naTela = true;
      void lerProvedoresComChave(cofre).then((lidos) => {
        if (naTela) setComChave(lidos);
      });
      return () => {
        naTela = false;
      };
    }, [cofre]),
  );

  const nomeDo = (id: IdFonte): string =>
    id === 'sefaz'
      ? (nomeSefaz ?? 'Sefaz')
      : (DESCRICOES_PROVEDORES.find((provedor) => provedor.id === id)?.nome ?? '');
  const preencherAMao = () => {
    if (etapa.tipo === 'consultando') cancelar();
    router.push(rotas.preencherAMao);
  };
  const verChave = () => {
    recomecar();
    router.push(rotas.provedores);
  };

  if (etapa.tipo === 'confirmar' && nomeSefaz !== null && !semSefaz) {
    return (
      <ConfirmacaoSefaz
        nome={nomeSefaz}
        consulta={consulta}
        alertas={alertas}
        aviso={etapa.aviso}
        aoConsultar={() => void consultar('sefaz')}
        aoPreencher={preencherAMao}
        {...(comChave.estado === 'pronto' &&
          comChave.provedores.length > 0 && { aoUsarProvedor: () => setSemSefaz(true) })}
      />
    );
  }
  if (etapa.tipo === 'confirmar') {
    return (
      <Confirmacao
        consulta={consulta}
        alertas={alertas}
        aviso={etapa.aviso}
        comChave={comChave}
        aoConsultar={(id) => void consultar(id)}
        aoPreencher={preencherAMao}
        aoVerChaves={verChave}
      />
    );
  }
  if (etapa.tipo === 'consultando') {
    return (
      <Tela
        rodape={
          <>
            <Botao titulo="Preencher à mão" aoTocar={preencherAMao} />
            <Botao variante="texto" titulo="Cancelar" aoTocar={cancelar} />
          </>
        }
      >
        <Cabecalho
          titulo="Consultando a nota"
          apoio={`${formatarChave(consulta.nota.chave)}\n\n${etapa.provedor === 'sefaz' ? `Buscando na ${nomeDo('sefaz')}.` : `A resposta da ${nomeDo(etapa.provedor)} pode demorar alguns minutos.`}`}
        />
      </Tela>
    );
  }
  if (etapa.tipo === 'nao-gravou') {
    return (
      <Tela rodape={<Botao titulo="Guardar" aoTocar={() => void gravar(etapa.nota)} />}>
        <Cabecalho
          titulo="A nota foi lida, mas não deu para guardar"
          apoio="Fique nesta tela e toque em Guardar. A nota não será consultada de novo."
        />
      </Tela>
    );
  }
  return (
    <ErroDaConsulta
      erro={etapa.erro}
      provedor={nomeDo(etapa.erro.provedor)}
      aoPreencher={preencherAMao}
      aoRepetir={() => void consultar(etapa.erro.provedor)}
      aoVerChave={verChave}
      aoRecomecar={() => {
        if (etapa.erro.provedor === 'sefaz') setSemSefaz(true);
        recomecar();
      }}
    />
  );
}
