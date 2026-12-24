import { marca } from '@app/marca';

export interface Topico {
  readonly titulo: string;
  readonly texto: string;
}

/** Só o que o código faz hoje. Mudou o comportamento, muda aqui e na página de privacidade do site. */
export const PRIVACIDADE: readonly Topico[] = [
  {
    titulo: 'Onde ficam seus dados',
    texto: `As compras, as notas e os prazos ficam guardados neste aparelho. O ${marca.nome} não tem conta nem servidor próprio.`,
  },
  {
    titulo: 'Fotos das notas',
    texto:
      'A foto é guardada como veio da câmera ou da galeria. Ela pode levar junto o local e a hora em que foi feita, e isso acompanha a foto quando você a envia ou exporta.',
  },
  {
    titulo: 'Cópia feita pelo sistema',
    texto:
      'No Android, com o backup do aparelho ligado, o sistema pode copiar as compras e os prazos para a sua conta Google. As fotos e os arquivos das notas ficam fora dessa cópia: para eles, use o backup em ZIP. No iPhone, os dados e os arquivos podem entrar no backup do iCloud ou do computador. Você controla isso nos ajustes do sistema.',
  },
  {
    titulo: 'Câmera no Android',
    texto:
      'No Android, o leitor de código e o scanner de documentos usam o ML Kit, uma biblioteca do Google. A leitura acontece no aparelho, e nem a imagem nem o que foi lido vai para o Google. A biblioteca envia ao Google dados técnicos de uso, como modelo do aparelho, versão do app, identificadores do aparelho ou da instalação e códigos de erro.',
  },
  {
    titulo: 'Consulta de nota',
    texto:
      'Para cupom de Alagoas, quando você pede, o endereço do QR Code ou o código da nota vai para o site da Sefaz do estado. O app descarta CPF, nome e endereço que a página mostra. Nos outros casos, se você cadastrar uma chave e pedir uma consulta, o código ou o endereço do QR Code da nota vai para o provedor escolhido. O provedor também recebe a sua chave e segue as regras dele. O app não consulta sozinho.',
  },
  {
    titulo: 'Chaves dos provedores',
    texto:
      'Ficam no armazenamento seguro do sistema e não entram no backup em ZIP. No iPhone, uma chave pode continuar guardada depois de desinstalar o app. Para evitar isso, apague a chave em "Consulta de nota" antes.',
  },
  {
    titulo: 'Compartilhar e exportar',
    texto:
      'O app só abre o menu do sistema. Quem escolhe o destino é você. O backup em ZIP não tem senha.',
  },
];

export const AVISO_JURIDICO =
  'As datas são contas feitas com o que você informou. O app não dá orientação jurídica nem confirma se você tem direito a conserto, troca ou devolução.';
