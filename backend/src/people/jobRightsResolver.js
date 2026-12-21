/* ERP COMPANY — FOODMANAGER
 * @file src/people/jobRightsResolver.js
 * @module People
 * @layer Application
 * @description EN: Resolve current professional permissions / PT: Resolver permissões profissionais atuais
 * @author Matheus Rodrigues
 * @created 2026-12-19
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Shared grants validation / Validação compartilhada de concessões
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
 */

import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { validJobGrants } from '../auth/managedAccount.js';
import { validId } from './model.js';
import { stateOf } from './absence.js';

export function createJobRightsResolver(connections, context) {
  const { company, unit, labUnit } = context;
  const scope = { company, unit, labUnit: labUnit ?? null };

  return async function resolveJobRights(input) {
    // EN: Never resolve permissions outside the trusted server scope.
    // PT: Nunca resolver permissões fora do escopo confiável do servidor.
    if (!input || input.company !== company || input.unit !== unit ||
      (input.labUnit ?? null) !== (labUnit ?? null) ||
      !validId(input.actor)) throw new HttpProblem(403);

    const actor = input.actor;
    const db = await connections.getDatabase(company);
    const people = db.collection('people_v1');

    // EN: An inactive or missing person receives no professional permissions.
    // PT: Uma pessoa inativa ou inexistente não recebe permissões profissionais.
    const person = await people.findOne({ ...scope, _id: actor, active: true }, { projection: { _id: 1 } });
    if (!person) return [];

    const store = catalogStore(connections, { ...context, actor });
    const state = await store.load();

    const assignments = state.assignments.filter(a => a.id === actor);
    if (assignments.length !== 1) return [];
    const professional=stateOf(assignments[0]);
    if (input.enforceLifecycle===true && (professional.status==='terminated' || professional.absence?.suspendAccess===true)) throw new HttpProblem(403);
    if (professional.status==='terminated') return [];
    return grantsFor(state.entries, assignments[0]);
  };
}

// EN: Keep pre-30.5 access until an authorized review of a multi-job link.
// PT: Preservar o acesso anterior até revisão autorizada de vínculos múltiplos.
export const needsReview = link => !!link?.extra?.length && link.cumulative !== true;
export function linkedJobs(link) {
  if (!link) return [];
  if (!Array.isArray(link.extra)) throw new HttpProblem(503);
  const ids = link.primary === null && !link.extra.length ? [] : [link.primary,...link.extra];
  if (!ids.every(validId) || new Set(ids).size !== ids.length) throw new HttpProblem(503);
  return ids;
}

export function grantsFor(entries, link) {
  const ids = linkedJobs(link);
  const keys = new Set();
  for (const id of needsReview(link) ? ids.slice(0,1) : ids) {
    const matches = entries.filter(j=>j.id===id && j.type==='job_function' && j.active===true);
    if (!matches.length) continue;
    const actions = matches[0].actions ?? [];
    if (matches.length!==1 || !validJobGrants(actions)) throw new HttpProblem(503);
    for (const action of actions) keys.add(action);
  }
  return [...keys].sort();
}
