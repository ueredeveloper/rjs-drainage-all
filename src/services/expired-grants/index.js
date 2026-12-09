import { getAuthHeaders, apiFetch } from '../auth/headers';

const url = 'https://app-sis-out-srh-backend-01-h3hkbcf5f8dubbdy.brazilsouth-01.azurewebsites.net';

/**
 * Busca outorgas vencidas de um tipo, com paginação.
 * O vencimento é calculado no backend com a data do dia.
 *
 * @param {string} tipo - subterranea | superficial | barragem | lancamento_efluentes | lancamento_pluviais
 * @param {number} pagina - Página, a partir de 1.
 * @param {number} tamanho - Registros por página (máx. 500).
 * @returns {Promise<{tipo: string, pagina: number, tamanho: number, total: number, total_paginas: number, dados: Array<object>}>}
 */
async function findExpiredGrants(tipo, pagina = 1, tamanho = 30) {
  const params = new URLSearchParams({ tipo, pagina, tamanho });

  const response = await apiFetch(`${url}/expired-grants/find-expired-grants?${params}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    throw new Error('Erro ao buscar outorgas vencidas');
  }

  return response.json();
}

export { findExpiredGrants };
