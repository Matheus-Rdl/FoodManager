/* ERP COMPANY — FOODMANAGER
 * @file src/people/lifecycle.js
 * @module People
 * @layer Domain
 * @description EN: Professional lifecycle transitions / PT: Transições do ciclo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.19.0
 * @status Development — isolated draft, not connected to runtime
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | FEAT | Lifecycle domain draft / Rascunho do domínio do ciclo profissional
 */

import { HttpProblem } from '../core/http/problem.js';
import { object, text, validId } from './model.js';

export const professionalStatuses = Object.freeze(['active','vacation','leave','terminated']);
const absent = status => status === 'vacation' || status === 'leave';
const ensure = (ok,status=422) => { if (!ok) throw new HttpProblem(status); };
const date = value => typeof value === 'string' && /^[1-9]\d{3}-\d\d-\d\d$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
const fields = (value,keys) => object(value) && Object.keys(value).length === keys.length &&
  keys.every(key => Object.hasOwn(value,key));
const onOrAfter = (value,earliest) => date(value) && value >= earliest;

// EN: Calendar dates come from the trusted application clock. No implicit UTC/local conversion.
// PT: Datas civis vêm do relógio confiável da aplicação. Sem conversão UTC/local implícita.
export function newLifecycle(linkId,start) {
  ensure(validId(linkId) && date(start));
  return {linkId,start,status:'active',absence:null,termination:null};
}

function validState(state) {
  if (!fields(state,['linkId','start','status','absence','termination']) ||
      !validId(state.linkId) || !date(state.start) || !professionalStatuses.includes(state.status)) return false;
  if (absent(state.status)) {
    const a=state.absence;
    return state.termination===null && fields(a,['start','expectedReturn','suspendAccess']) &&
      onOrAfter(a.start,state.start) && onOrAfter(a.expectedReturn,a.start) && typeof a.suspendAccess==='boolean';
  }
  if (state.status==='terminated') {
    const t=state.termination;
    return state.absence===null && fields(t,['date','reason','notes']) && onOrAfter(t.date,state.start) &&
      typeof t.reason==='string' && t.reason.trim().length>0 && t.reason.length<=120 &&
      typeof t.notes==='string' && t.notes.length<=500;
  }
  return state.absence===null && state.termination===null;
}

// EN: Domain decisions only. The application must independently authorize, check pending duties,
// protect administrative continuity, serialize writes and enforce the unit-scoped access intent.
// PT: Somente decisões de domínio. A aplicação deve autorizar, verificar pendências,
// proteger a continuidade administrativa, serializar escritas e aplicar o efeito por unidade.
// EN: Internal before/after records are not API projections; termination notes are restricted.
// PT: Antes/depois internos não são projeções da API; observações de desligamento são restritas.
export function transitionLifecycle(state,command,today) {
  ensure(validState(state),503);
  ensure(date(today),503);
  ensure(object(command) && typeof command.type==='string');
  const before=structuredClone(state);
  let after=structuredClone(state), accessIntent='none';
  const actualDate = (value,earliest) => onOrAfter(value,earliest) && value<=today;

  switch (command.type) {
    case 'startAbsence': {
      ensure(fields(command,['type','status','start','expectedReturn','suspendAccess']) &&
        absent(command.status) && actualDate(command.start,state.start) &&
        onOrAfter(command.expectedReturn,command.start) && typeof command.suspendAccess==='boolean');
      ensure(state.status==='active',409);
      after.status=command.status;
      after.absence={start:command.start,expectedReturn:command.expectedReturn,suspendAccess:command.suspendAccess};
      if (command.suspendAccess) accessIntent='suspendUnit';
      break;
    }
    case 'changeExpectedReturn': {
      ensure(fields(command,['type','expectedReturn']) && date(command.expectedReturn));
      ensure(absent(state.status),409);
      ensure(onOrAfter(command.expectedReturn,state.absence.start));
      ensure(command.expectedReturn!==state.absence.expectedReturn,409);
      after.absence.expectedReturn=command.expectedReturn;
      break;
    }
    case 'returnFromAbsence': {
      ensure(fields(command,['type','date']) && date(command.date));
      ensure(absent(state.status),409);
      ensure(actualDate(command.date,state.absence.start));
      after.status='active';
      after.absence=null;
      // EN: Never reactivate credentials as a side effect of a professional return.
      // PT: Nunca reativar credenciais como efeito colateral do retorno profissional.
      if (state.absence.suspendAccess) accessIntent='requireAuthorization';
      break;
    }
    case 'terminate': {
      ensure(fields(command,['type','date','reason','notes']) &&
        actualDate(command.date,state.absence?.start ?? state.start));
      ensure(state.status!=='terminated',409);
      const reason=text(command.reason,120), notes=text(command.notes,500);
      ensure(reason.length>0);
      after.status='terminated';
      after.absence=null;
      after.termination={date:command.date,reason,notes};
      accessIntent='revokeUnit';
      break;
    }
    case 'rehire': {
      ensure(fields(command,['type','linkId','start']) && validId(command.linkId) && date(command.start));
      ensure(state.status==='terminated',409);
      ensure(command.linkId!==state.linkId && actualDate(command.start,state.termination.date));
      // EN: A new professional link; the application keeps the existing person and account identity.
      // PT: Novo vínculo profissional; a aplicação mantém a identidade da pessoa e da conta.
      after=newLifecycle(command.linkId,command.start);
      accessIntent='requireAuthorization';
      break;
    }
    default: throw new HttpProblem(422);
  }
  ensure(validState(after),503);
  return {before,after,event:command.type,accessIntent,
    effectiveDate:command.date ?? command.start ?? today};
}

// EN: An alert is advisory; it never changes status or restores access.
// PT: O alerta é informativo; nunca altera situação nem restabelece acesso.
export function returnDue(state,today) {
  ensure(validState(state) && date(today),503);
  return absent(state.status) && state.absence.expectedReturn<=today;
}
