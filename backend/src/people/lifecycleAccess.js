/* ERP COMPANY — FOODMANAGER
 * @file src/people/lifecycleAccess.js
 * @module People
 * @layer Application
 * @description EN: Conservative access effects for professional transitions / PT: Efeitos de acesso conservadores nas transições profissionais
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.0
 * @status Development — laboratory validation pending
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Professional access safeguards / Proteções de acesso profissional
 */
import { randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { canManageProfessionalAccount } from '../auth/managedAccount.js';
import { rights } from './model.js';
import { grantsFor } from './jobRightsResolver.js';
import { stateOf } from './absence.js';

export const lifecycleAccessBlocked = state => state?.status === 'terminated' ||
  (['vacation','leave'].includes(state?.status) && state.absence?.suspendAccess === true);
export const mayManageLifecycleAccess = (ctx,id) => ctx.actor !== id && rights(ctx).manageAccount && rights(ctx).edit;
// EN: The current backend has no operational liability providers. Only the existing synthetic lab may close links.
// PT: O backend atual não tem provedores de pendências operacionais. Somente o laboratório sintético existente pode encerrar vínculos.
export const isolatedLifecycleLab = ctx => ctx.labUnit === ctx.unit && /^lab_[a-f0-9]{24}$/.test(ctx.unit ?? '');
export function hasLocalResponsibilities(state,id) {
  return state.assignments.some(a=>a.id!==id && a.manager===id && stateOf(a).status!=='terminated');
}
// EN: Never touch a protected or multi-unit account. A wholly foreign account is left unchanged.
// PT: Nunca alterar uma conta protegida ou multiunidade. Conta exclusivamente de outra unidade fica intacta.
export function lifecycleAccount(linked,ctx,id,state,current) {
  if (!mayManageLifecycleAccess(ctx,id)) throw new HttpProblem(403);
  if (!Array.isArray(linked) || linked.length>1) throw new HttpProblem(409);
  const account=linked[0];
  if (!account) return null;
  if (account.actor!==id || account.company!==ctx.company || !Array.isArray(account.units) ||
      !Array.isArray(account.access) || account.units.length===0 || new Set(account.units).size!==account.units.length ||
      account.access.length!==account.units.length || !account.units.every(unit=>typeof unit==='string' && unit && account.access.filter(b=>b?.unit===unit).length===1)) throw new HttpProblem(409);
  if (!account.units.includes(ctx.unit)) return null;
  if (!canManageProfessionalAccount(account,ctx,id,grantsFor(state.entries,current))) throw new HttpProblem(403);
  return account;
}
// EN: Revoke before the link write. A failed second write must never restore access automatically.
// PT: Revogar antes de gravar o vínculo. Uma segunda gravação com falha jamais restaura acesso automaticamente.
// EN: Called only inside the existing per-person queue. Account CAS also arbitrates login/password writes.
// PT: Chamado apenas dentro da fila existente por pessoa. CAS da conta também arbitra login e senha.
export async function suspendLifecycleAccount({accounts,ctx,id,state,current,verify,terminate}) {
  for(let attempt=0;attempt<32;attempt++) {
    const fresh=await verify();
    const account=lifecycleAccount(await accounts.byActor(id),fresh,id,state,current);
    if (!account) return;
    if (typeof account.revision!=='string' || !account.revision || !Array.isArray(account.sessions)) throw new HttpProblem(503);
    if (!account.active && !account.sessions.length && !account.firstGrant && !account.temporary && (!terminate || !account.passwordHash)) return;
    const previous=account.revision;
    const before=account.active?'active':'suspended';
    account.active=false;
    account.sessions=[];
    delete account.firstGrant;
    delete account.temporary;
    if (terminate) delete account.passwordHash;
    account.revision=randomUUID();
    const event=await ctx.trail.stage(account,'account.suspended',{actor:fresh.actor,target:id,deviceId:fresh.deviceId,action:'suspend',before,after:'suspended'},true);
    const latest=await verify();
    if (latest.actor!==fresh.actor || latest.rights!==fresh.rights || !mayManageLifecycleAccess(latest,id)) throw new HttpProblem(403);
    if (await accounts.save(account,previous)) {
      await ctx.trail.publish('auth_accounts_v1',account,event);
      return;
    }
  }
  throw new HttpProblem(503);
}
