/* ERP COMPANY — FOODMANAGER
 * @file src/orders/repository.js
 * @module Orders
 * @layer Infrastructure
 * @description EN: Atomic orders and daily numbering / PT: Pedidos atômicos e numeração diária
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.5
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Persistent print queue / Fila persistente de impressão
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Financial backend and targeted QA / Backend financeiro e QA direcionado
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | FEAT | Atomic orders and daily numbering / Pedidos atômicos e numeração diária
 */
import {HttpProblem} from '../core/http/problem.js';
import {scope,key,check} from './model.js';
export const source='orders_v1';
const writeConcern={w:'majority',j:true};
const readConcern={level:'majority'};
const indexed=new WeakMap();
async function index(db){
  if(!indexed.has(db))indexed.set(db,(async()=>{
    const coll=db.collection(source);
    await coll.createIndex({company:1,unit:1,labUnit:1,date:1,number:1},{unique:true,name:'orders_daily_number'});
    await coll.createIndex({company:1,unit:1,labUnit:1,actor:1,'confirmation.operationId':1},{unique:true,name:'orders_confirmation'});
    await coll.createIndex({company:1,unit:1,labUnit:1,shift:1,number:1},{name:'orders_shift'});
  })().catch(e=>{indexed.delete(db);throw e;}));
  await indexed.get(db);
}
export function orderStore(connections,ctx){
  const s=scope(ctx);
  async function collection(){const db=await connections.getDatabase(s.company);check(db.databaseName==='foodmanager_test_alpha',403);await index(db);return db.collection(source);}
  const get=async id=>(await collection()).findOne({...s,_id:key(ctx,id)},{readConcern});
  const byOperation=async(actor,operationId)=>(await collection()).findOne({...s,actor,'confirmation.operationId':operationId},{readConcern});
  async function insert(row,verify){
    const coll=await collection();
    for(let n=0;n<32;n++){
      const prior=await get(row.id)??await byOperation(row.actor,row.confirmation.operationId);
      if(prior)return prior;
      const last=await coll.findOne({...s,date:row.date},{sort:{number:-1},projection:{number:1},readConcern});
      const number=(last?.number??0)+1;check(Number.isSafeInteger(number)&&number>0,503);
      const doc={...row,number};await verify();
      try{await coll.insertOne(doc,{writeConcern});return doc;}
      catch(error){if(error.code!==11000)throw new HttpProblem(503);}
      // EN: Duplicate key is definitive; retry only number contention, never ambiguous writes.
      // PT: Chave duplicada é definitiva; repetir só disputa de número, jamais gravação incerta.
    }
    throw new HttpProblem(409);
  }
  async function change(row,patch,verify){
    const coll=await collection();await verify();
    // EN: CAS plus receipt/history/audit in one write. PT: CAS com recibo, histórico e auditoria em uma gravação.
    const result=await coll.updateOne({...s,_id:row._id,revision:row.revision,state:row.state,payment:row.payment},{$set:{state:patch.state,updatedAt:patch.at},$inc:{revision:1},$push:{history:patch.history,receipts:patch.receipt,auditPending:patch.audit}},{writeConcern});
    if(result.matchedCount!==1)throw new HttpProblem(409);
    return {...row,state:patch.state,updatedAt:patch.at,revision:row.revision+1,history:[...row.history,patch.history],receipts:[...row.receipts,patch.receipt]};
  }
  async function changeFinancial(row,next,patch,verify){
    const coll=await collection();
    const fields=Object.fromEntries(['state','lines','note','totalCents','receivedCents','payment','discountCents','ledger','printIntent'].map(k=>[k,next[k]??(k==='discountCents'?0:'')]));
    fields.updatedAt=patch.at;
    const printEvent=next.printOutbox?.find(e=>e.revision===row.revision+1);
    const candidate={...row,...fields,...(printEvent?{printOutbox:[...(row.printOutbox??[]),printEvent]}:{}),revision:row.revision+1,history:[...row.history,patch.history],receipts:[...row.receipts,patch.receipt],auditPending:[...(row.auditPending??[]),patch.audit]};
    // EN: Bound document size; preserve journal instead of truncating. PT: Limitar tamanho, sem truncar histórico.
    check(Buffer.byteLength(JSON.stringify(candidate))<=4*1024*1024,409);
    await verify();let result;
    try{result=await coll.updateOne({...s,_id:row._id,revision:row.revision,state:row.state,payment:row.payment},{$set:fields,$inc:{revision:1},$push:{history:patch.history,receipts:patch.receipt,auditPending:patch.audit,...(printEvent?{printOutbox:printEvent}:{})}},{writeConcern});}
    catch{throw new HttpProblem(503);}
    if(result.matchedCount!==1)throw new HttpProblem(409);
    return candidate;
  }
  // EN: Independent print CAS; never increment the business revision or mutate financial fields.
  // PT: CAS independente de impressão; não incrementar revisão comercial nem alterar campos financeiros.
  async function appendManualPrint(row,intent,audit,verify,schedule=true){
    const coll=await collection(),printRevision=row.manualPrintRevision??0;
    check(Number.isSafeInteger(printRevision)&&printRevision>=0&&printRevision<100,409);
    check(Buffer.byteLength(JSON.stringify({...row,manualPrintRequests:[...(row.manualPrintRequests??[]),intent],manualPrintOutbox:[...(row.manualPrintOutbox??[]),intent],auditPending:[...(row.auditPending??[]),audit]}))<=4*1024*1024,409);
    await verify();let result;
    try{result=await coll.updateOne({...s,_id:row._id,revision:row.revision,manualPrintRevision:row.manualPrintRevision===undefined?{$exists:false}:printRevision},{$inc:{manualPrintRevision:1},$push:{manualPrintRequests:intent,...(schedule?{manualPrintOutbox:intent}:{}),auditPending:audit}},{writeConcern});}
    catch{throw new HttpProblem(503);}
    check(result.matchedCount===1,409);
  }
  async function list(shift,after,limit){return (await collection()).find({...s,shift,number:{$gt:after}},{readConcern}).sort({number:1}).limit(limit).toArray();}
  const financialRows=async shift=>(await collection()).find({...s,shift},{readConcern,projection:{_id:0,id:1,state:1,'lines.lineCents':1,discountCents:1,receivedCents:1,ledger:1}}).limit(1001).toArray();
  return {get,byOperation,insert,change,changeFinancial,appendManualPrint,list,financialRows};
}
