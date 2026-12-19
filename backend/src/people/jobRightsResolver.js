/* ERP COMPANY — FOODMANAGER
 * @file src/people/jobRightsResolver.js
 * @module People
 * @layer Application
 * @description EN: Resolve current professional permissions / PT: Resolver permissões profissionais atuais
 * @author Matheus Rodrigues
 * @created 2026-12-19
 * @lastModified 2026-12-19
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.18.0-rc.2
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Shared grants validation / Validação compartilhada de concessões
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
 */

import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { validJobGrants } from '../auth/managedAccount.js';
import { validId } from './model.js';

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

    // EN: Only the active primary job supplies account permissions.
    // PT: Somente a função principal ativa fornece permissões à conta.
    const assignments = state.assignments.filter(a => a.id === actor);
    if (assignments.length !== 1) return [];

    const primary = assignments[0].primary;
    if (!validId(primary)) return [];

    const jobs = state.entries.filter(j => j.id === primary &&
      j.type === 'job_function' && j.active === true);
    if (jobs.length !== 1) return [];

    const actions = jobs[0].actions ?? [];

    // EN: Reject invalid or non-delegable permissions without granting access.
    // PT: Recusar permissões inválidas ou não delegáveis sem conceder acesso.
    if (!validJobGrants(actions)) {
      throw new HttpProblem(503);
    }

    return [...actions];
  };
}