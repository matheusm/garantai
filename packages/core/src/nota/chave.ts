/**
 * Chave de acesso da nota: 44 posições.
 *
 * Desde a Nota Técnica Conjunta 2025.001 (produção prevista para 06/07/2026), as 12 primeiras
 * posições do CNPJ podem ter letras: [0-9]{6}[A-Z0-9]{12}[0-9]{26}. O dígito verificador é módulo 11
 * sobre o código ASCII menos 48. Por isso "44 dígitos" pode conter letras.
 * Cópia lida em 24/12/2026: https://www.reformatributaria.com/wp-content/uploads/2025/05/CNPJ-alfanumerico.pdf
 */
import { falha, sucesso, type Resultado } from '../comum/resultado';
import { digitoModulo11 } from './modulo11';
import { ufPorCodigo, type SiglaUf } from './uf';

declare const marcaChave: unique symbol;
/** 44 caracteres já conferidos, sem espaço e em maiúsculas. */
export type ChaveAcesso = string & { readonly [marcaChave]: true };

export type TipoNota = 'nfe' | 'nfce' | 'cfe-sat' | 'outro';

export interface DadosDaChave {
  readonly chave: ChaveAcesso;
  readonly uf: SiglaUf;
  readonly ano: number;
  readonly mes: number;
  /** CNPJ do emitente. Se o emitente for pessoa física, é o CPF com zeros à esquerda. */
  readonly documentoEmitente: string;
  readonly tipo: TipoNota;
  /** Posições 21 e 22: "55" é NF-e, "65" é NFC-e e "59" é CF-e SAT. */
  readonly modelo: string;
  /** Emitida em contingência off-line: pode ainda não ter chegado à Sefaz. Só para NFC-e. */
  readonly contingencia: boolean;
}

export type ErroChave = 'vazia' | 'tamanho' | 'formato' | 'estado' | 'mes' | 'digito-verificador';

const FORMATO = /^\d{6}[A-Z0-9]{12}\d{26}$/;
const TIPOS: Readonly<Record<string, TipoNota>> = { '55': 'nfe', '65': 'nfce', '59': 'cfe-sat' };

/** Tira espaços e pontuação comuns em cópia. Não apaga letras. */
export const normalizarChave = (texto: string): string =>
  texto.replace(/[\s.\-/]/g, '').toUpperCase();

/** Lê e confere a chave. A ordem dos erros vai do mais simples de explicar ao mais específico. */
export function lerChave(texto: string): Resultado<DadosDaChave, ErroChave> {
  const chave = normalizarChave(texto);
  if (chave === '') return falha('vazia');
  if (chave.length !== 44) return falha('tamanho');
  if (!FORMATO.test(chave)) return falha('formato');
  const uf = ufPorCodigo(chave.slice(0, 2));
  if (uf === null) return falha('estado');
  const mes = Number(chave.slice(4, 6));
  if (mes < 1 || mes > 12) return falha('mes');
  if (digitoModulo11(chave.slice(0, 43)) !== Number(chave.slice(43))) {
    return falha('digito-verificador');
  }
  const modelo = chave.slice(20, 22);
  const tipo = TIPOS[modelo] ?? 'outro';
  return sucesso({
    chave: chave as ChaveAcesso,
    uf,
    ano: 2000 + Number(chave.slice(2, 4)),
    mes,
    documentoEmitente: chave.slice(6, 20),
    tipo,
    modelo,
    contingencia: tipo === 'nfce' && chave.charAt(34) === '9',
  });
}

/** Grupos de quatro, como no papel. */
export const formatarChave = (chave: string): string =>
  normalizarChave(chave).replace(/(.{4})(?=.)/g, '$1 ');
