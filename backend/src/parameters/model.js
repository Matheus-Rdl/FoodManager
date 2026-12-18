/* ERP COMPANY — FOODMANAGER
 * @file src/parameters/model.js
 * @module Parameters
 * @layer Domain
 * @description EN: Job parameters / PT: Parâmetros de funções
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.17.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 0.17.0-rc.1 | Matheus Rodrigues | FEAT | Parameter API / API de parâmetros por função
 */

import { HttpProblem } from '../core/http/problem.js';
import { prepare, profiles } from '../catalogs/model.js';

// EN: Closed registry. PT: A chave externa nunca seleciona um campo arbitrário do documento.
export const profile = Object.freeze({
  key:'people.suggestedProfile', module:'people', scope:'function',
  label:'Perfil sugerido', description:'Orienta o cadastro da conta sem conceder acesso.',
  type:'select', options:profiles, defaultValue:'',
});
export function snapshot({revision,entries},history) {
  const items = entries.filter(row => row.type === 'job_function').map(row => ({
    id:row.id, name:row.name, active:row.active, value:row.profile,
    origin:row.profile === profile.defaultValue ? 'default' : 'function',
  }));
  return {definition:profile, revision, items, history};
}

export function changeProfile({revision,entries},input) {
  if (revision !== input.revision) throw new HttpProblem(409);
  const job = entries.find(row => row.type === 'job_function' && row.id === input.id);
  if (!job) throw new HttpProblem(404);
  if (!job.active) throw new HttpProblem(409);
  if (input.key !== profile.key || !profiles.includes(input.value)) throw new HttpProblem(422);
  if (job.profile === input.value) return null;
  // EN: Retain only domain fields. PT: Não persistir contagens nem metadados de leitura.
  const {name,description,active,color,position,sector,id,type} = job;
  return prepare(entries,{id,type,value:{name,description,active,color,position,sector,profile:input.value}});
}

export function historyPage(rows) {
  const versions = rows.slice(0,20).map(({revision,actor,at,record},index) => ({
    revision,actor,at,value:record.profile,previous:rows[index+1]?.record.profile ?? null,
  }));
  return {versions,nextBefore:rows.length > 20 ? versions.at(-1).revision : null};
}
