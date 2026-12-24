import type { Id } from '@app/core';

/** Todos os endereços do app. As telas navegam por aqui, nunca com texto solto. */
export const rotas = {
  compras: '/',
  mostrarNota: '/guardar',
  consultarNota: '/guardar/consulta',
  conferirCompra: '/guardar/conferir',
  preencherAMao: '/guardar/manual',
  prazo: '/guardar/prazo',
  receber: '/receber',
  ajustes: '/ajustes',
  provedores: '/ajustes/provedores',
  avisos: '/ajustes/avisos',
  dados: '/ajustes/dados',
  sobre: '/ajustes/sobre',
  produto: (id: Id) => `/produto/${encodeURIComponent(id)}` as const,
  editarProduto: (id: Id) => `/produto/${encodeURIComponent(id)}/editar` as const,
  defeito: (id: Id) => `/produto/${encodeURIComponent(id)}/defeito` as const,
  lembrete: (id: Id) => `/lembrete/${encodeURIComponent(id)}` as const,
} as const;
