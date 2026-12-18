/* ERP COMPANY — FOODMANAGER
 * @file src/settings/postal.js
 * @module Settings
 * @layer Service
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import { HttpProblem } from '../core/http/problem.js';

export async function lookupPostal(zip, request = fetch) {
  if (typeof zip !== 'string' || !/^\d{8}$/.test(zip)) throw new HttpProblem(422);
  // EN: Fixed host, no redirects or forwarded credentials. PT: Destino fixo, sem redirecionar ou repassar credenciais.
  try {
    const result = await request('https://viacep.com.br/ws/' + zip + '/json/', {
      redirect: 'error', signal: AbortSignal.timeout(4000), credentials: 'omit',
    });
    if (!result.ok) throw new Error();
    const body = await result.json();
    if (body.erro === true || body.erro === 'true') return null;
    if (body.cep?.replace('-', '') !== zip) throw new Error();
    const address = {};
    for (const [key, field] of Object.entries({ street: 'logradouro', district: 'bairro', city: 'localidade', uf: 'uf' })) {
      const value = body[field];
      if (typeof value === 'string' && value.trim() && value.length <= 150 && !/\p{Cc}/u.test(value)) address[key] = value.trim();
    }
    if (!address.city || !/^[A-Z]{2}$/.test(address.uf)) throw new Error();
    return address;
  } catch { throw new HttpProblem(503); }
}
