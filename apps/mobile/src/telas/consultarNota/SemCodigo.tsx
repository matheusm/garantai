import { router } from 'expo-router';
import { Botao, Cabecalho, Tela } from '../../componentes';
import { rotas } from '../../navegacao/rotas';

/** Rascunho de foto, PDF ou digitação: não há o que consultar. */
export function SemCodigo() {
  return (
    <Tela
      rodape={
        <>
          <Botao
            titulo="Ler o código da nota"
            aoTocar={() => router.dismissTo(rotas.mostrarNota)}
          />
          <Botao
            variante="texto"
            titulo="Preencher à mão"
            aoTocar={() => router.dismissTo(rotas.preencherAMao)}
          />
        </>
      }
    >
      <Cabecalho
        titulo="Falta o código da nota"
        apoio="Para consultar, o app precisa do QR Code ou da chave de acesso."
      />
    </Tela>
  );
}
