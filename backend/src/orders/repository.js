/* ERP COMPANY — FOODMANAGER
 * @file src/orders/repository.js
 * @module Orders
 * @layer Infrastructure
 * @description EN: Atomic orders and daily numbering / PT: Pedidos atômicos e numeração diária
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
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
  async function list(shift,after,limit){return (await collection()).find({...s,shift,number:{$gt:after}},{readConcern}).sort({number:1}).limit(limit).toArray();}
  return {get,byOperation,insert,change,list};
}
