/* ERP COMPANY — FOODMANAGER
 * @file src/people/history.js
 * @module People
 * @layer Application
 * @description EN: Scoped individual history / PT: Histórico individual por escopo
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 */
import { HttpProblem } from '../core/http/problem.js';
import { validId } from './model.js';

const groups=Object.freeze({person:['person.created','person.edited'], account:['account.created','account.suspended','account.reactivated','account.passwordReset','account.sessionsRevoked','account.terminated','account.permissionsChanged']});
const life=['startAbsence','changeExpectedReturn','returnFromAbsence','terminate','rehire'];
const types=['all','person','bond','lifecycle','account','bond.created','bond.edited',...life,...groups.person,...groups.account];
const operator=v=>typeof v==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(v);
const stamp=v=>Number.isSafeInteger(v) && v>=0 && v<=8640000000000000;
const str=v=>typeof v==='string' ? v.slice(0,160) : null;
const date=v=>typeof v==='string' && /^\d{4}-\d{2}-\d{2}$/.test(v)?v:null;
const status=v=>['active','vacation','leave','terminated','suspended'].includes(v)?v:null;
const PAGE=30, EXPORT=300;
export const historyAccess=ctx=>typeof ctx?.allow==='function' && ['staff.read','staff.private','staff.link','audit.business'].every(k=>ctx.allow(k)===true);
const keys=(v,expected)=>v && typeof v==='object' && !Array.isArray(v) && Object.keys(v).sort().join(',')===expected;
function cursorValid(v) {
  return keys(v,'at,id,source') && stamp(v.at) && ['audit','bond'].includes(v.source) &&
    typeof v.id==='string' && v.id.length>0 && v.id.length<=512;
}
export function validateHistory(input) {
  if (!keys(input,'actor,cursor,export,from,id,to,type') || !validId(input.id) || !types.includes(input.type) ||
      !(input.actor===null || operator(input.actor)) || !(input.from===null || stamp(input.from)) ||
      !(input.to===null || stamp(input.to)) || (input.from!==null && input.to!==null && input.from>=input.to) ||
      typeof input.export!=='boolean' || !(input.cursor===null || cursorValid(input.cursor)) || (input.export && input.cursor!==null)) throw new HttpProblem(422);
  return input;
}
// EN: Strict projection: no private notes, reasons, account names, secrets or raw records.
// PT: Projeção estrita: sem observações, motivos restritos, usuários, segredos ou registros brutos.
export function bondSnapshot(record) {
  if (!record) return null;
  const snapshot=record.snapshot ?? {};
  const lifeState=record.lifecycle;
  return {kind:str(snapshot.kind ?? record.kind),start:date(snapshot.start ?? record.start),
    functions:[snapshot.primary,...(Array.isArray(snapshot.extra)?snapshot.extra:[])].filter(v=>typeof v==='string').map(str),
    status:status(lifeState?.status ?? 'active'), absenceStart:date(lifeState?.absence?.start),
    expectedReturn:date(lifeState?.absence?.expectedReturn), terminationDate:date(lifeState?.termination?.date)};
}
export function projectBond(row,previous) {
  const current=row.record;
  const type=life.includes(current.lifecycleEvent?.type)?current.lifecycleEvent.type:row.action==='created'?'bond.created':'bond.edited';
  return {id:row._id,source:'bond',at:row.at,actor:operator(row.actor)?row.actor:null,type,
    effectiveDate:date(current.lifecycleEvent?.effectiveDate),before:bondSnapshot(previous?.record),after:bondSnapshot(current)};
}
export function projectAudit(row) {
  const account=groups.account.includes(row.event);
  return {id:row._id,source:'audit',at:row.at,actor:operator(row.actor)?row.actor:null,type:row.event,
    effectiveDate:null,before:account && status(row.before)?{status:status(row.before)}:null,
    after:account && status(row.after)?{status:status(row.after)}:null};
}
// EN: Stable cross-source cursor, including equal timestamps. PT: Cursor estável inclusive em horários iguais.
export function cursorClause(cursor,source) {
  if (!cursor) return {};
  const same=source===cursor.source?{at:cursor.at,_id:{$lt:cursor.id}}:source<cursor.source?{at:cursor.at}:null;
  return {$or:[{at:{$lt:cursor.at}},...(same?[same]:[])]};
}
export const mergeHistory=(a,b,limit)=>[...a,...b].sort((x,y)=>y.at-x.at || (x.source<y.source?1:x.source>y.source?-1:0) || (x.id<y.id?1:x.id>y.id?-1:0)).slice(0,limit);
export async function individualHistory(db,ctx,input) {
  validateHistory(input);
  if (!historyAccess(ctx)) throw new HttpProblem(403);
  const {id,actor,from,to,type,cursor}=input;
  const scope={company:ctx.company,unit:ctx.unit,labUnit:ctx.labUnit ?? null};
  const persons=db.collection('people_v1');
  // EN: Never follow a shared person into another unit. PT: Nunca seguir pessoa compartilhada para outra unidade.
  const person=await persons.findOne({...scope,_id:id},{projection:{_id:1,code:1,'value.name':1}});
  if (!person) throw new HttpProblem(404);
  const common={...(actor?{actor}:{}),...(from!==null || to!==null?{at:{...(from!==null?{$gte:from}:{}),...(to!==null?{$lt:to}:{})}}:{})};
  const limit=input.export?EXPORT:PAGE;
  const collection=db.collection('catalogs_v1');
  const prefix=JSON.stringify([ctx.company,ctx.unit])+':';
  const bondScope={...scope,_id:{$gte:prefix,$lt:prefix+'~'},'record.type':'assignment','record.id':id};
  const bondType=type==='bond'?{'record.lifecycleEvent':{$exists:false}}:type==='lifecycle'?{'record.lifecycleEvent.type':{$in:life}}:life.includes(type)?{'record.lifecycleEvent.type':type}:type==='bond.created'?{'record.lifecycleEvent':{$exists:false},action:'created'}:type==='bond.edited'?{'record.lifecycleEvent':{$exists:false},action:'edited'}:{};
  const readBonds=['all','bond','lifecycle','bond.created','bond.edited',...life].includes(type);
  const allEvents=[...groups.person,...groups.account];
  const events=type==='all'?allEvents:Object.hasOwn(groups,type)?groups[type]:allEvents.includes(type)?[type]:[];
  const bonds=readBonds?await collection.find({...bondScope,...common,...bondType,...cursorClause(cursor,'bond')},
    {projection:{_id:1,revision:1,actor:1,at:1,action:1,'record.snapshot.kind':1,'record.snapshot.start':1,'record.snapshot.primary':1,'record.snapshot.extra':1,'record.kind':1,'record.start':1,'record.lifecycle.status':1,'record.lifecycle.absence.start':1,'record.lifecycle.absence.expectedReturn':1,'record.lifecycle.termination.date':1,'record.lifecycleEvent.type':1,'record.lifecycleEvent.effectiveDate':1}}).sort({at:-1,_id:-1}).limit(limit+1).toArray():[];
  const audit=events.length?await db.collection('security_audit_v1').find({company:ctx.company,unit:ctx.unit,target:id,channel:'business',result:'success',event:{$in:events},...common,...cursorClause(cursor,'audit')},
    {projection:{_id:1,at:1,event:1,actor:1,before:1,after:1}}).sort({at:-1,_id:-1}).limit(limit+1).toArray():[];
  // EN: Select page first, then load predecessors only for visible professional events.
  // PT: Selecionar a página antes de buscar versões anteriores dos eventos profissionais visíveis.
  const raw=mergeHistory(bonds.map(row=>({id:row._id,source:'bond',at:row.at,row})),audit.map(row=>({id:row._id,source:'audit',at:row.at,row})),limit+1);
  if (raw.some(r=>!stamp(r.at) || typeof r.id!=='string')) throw new HttpProblem(503);
  const more=raw.length>limit;
  if(input.export && more) throw new HttpProblem(422);
  const rows=[];
  for (const item of raw.slice(0,limit)) {
    if (item.source==='audit') rows.push(projectAudit(item.row));
    else {
      const previous=await collection.findOne({...bondScope,revision:{$lt:item.row.revision}},
        {sort:{revision:-1},projection:{'record.snapshot.kind':1,'record.snapshot.start':1,'record.snapshot.primary':1,'record.snapshot.extra':1,'record.kind':1,'record.start':1,'record.lifecycle.status':1,'record.lifecycle.absence.start':1,'record.lifecycle.absence.expectedReturn':1,'record.lifecycle.termination.date':1}});
      rows.push(projectBond(item.row,previous));
    }
  }
  const actors=[...new Set(rows.map(r=>r.actor).filter(Boolean))];
  const operators=actors.length?await persons.find({...scope,_id:{$in:actors}},{projection:{_id:1,'value.name':1}}).toArray():[];
  const names=new Map(operators.map(p=>[p._id,str(p.value?.name)]));
  for(const row of rows) row.operator=names.get(row.actor) || row.actor || null;
  await ctx.trail.record(input.export?'person.historyExport':'person.historyRead',{actor:ctx.actor,deviceId:ctx.deviceId,target:id},true);
  const last=rows.at(-1);
  return {person:{id,code:person.code,name:str(person.value?.name)},rows,next:more?{at:last.at,id:last.id,source:last.source}:null};
}
