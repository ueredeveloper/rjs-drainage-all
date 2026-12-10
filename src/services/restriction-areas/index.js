import { getAuthHeaders, apiFetch } from '../auth/headers';

const url = 'https://app-sis-out-srh-backend-01-h3hkbcf5f8dubbdy.brazilsouth-01.azurewebsites.net';

/**
 * Lista as áreas de restrição de outorga ativas (centro + raio em metros).
 *
 * Cada área: { id, numeroProcesso, tipoRestricao: {id, descricao},
 * atividadeRestrita: {id, descricao}, contaminante, origemNotificacao,
 * dataNotificacao, latitude, longitude, raio, ativo, observacao, ... }
 *
 * @returns {Promise<Array<object>>}
 */
async function listRestrictionAreas() {
  const response = await apiFetch(`${url}/restriction-areas/list-all`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    throw new Error('Erro ao buscar as áreas de restrição');
  }

  return response.json();
}

/**
 * Verifica se uma coordenada está dentro de alguma área de restrição.
 *
 * @param {number} lat - Latitude decimal.
 * @param {number} lng - Longitude decimal.
 * @returns {Promise<{restrita: boolean, areas: Array<object>}>} Cada área traz
 *          também "distancia" (metros até o centro), da mais próxima para a mais distante.
 */
async function findRestrictionAreasByPoint(lat, lng) {
  const params = new URLSearchParams({ latitude: lat, longitude: lng });

  const response = await apiFetch(`${url}/restriction-areas/find-by-point?${params}`, {
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    }
  });

  if (!response.ok) {
    throw new Error('Erro ao verificar área de restrição');
  }

  return response.json();
}

export { listRestrictionAreas, findRestrictionAreasByPoint };
