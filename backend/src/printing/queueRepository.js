/* ERP COMPANY — FOODMANAGER
 * @file src/printing/queueRepository.js
 * @module Printing
 * @layer Infrastructure
 * @description EN: Scoped durable queue and atomic leases / PT: Fila durável delimitada e reservas atômicas
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.3
 * @status Development
 * @scope MVP — synthetic only
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Manual print intent backend / Backend de solicitações manuais de impressão
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | FEAT | Persistent print jobs / Tarefas persistentes
 */
import {queueEnabled,queueScope,queueHash} from './queueModel.js';
import {check} from '../orders/model.js';
export const queueCollection='print_jobs_v1';
const readConcern={level:'majority'},writeConcern={w:'majority',j:true};
const indexed=new WeakMap();
const fifo={createdAt:1,orderId:1,eventRevision:1,viaOrder:1,_id:1};
async function ensureIndexes(db){
  if(!indexed.has(db))indexed.set(db,(async()=>{
    const jobs=db.collection(queueCollection);
    await jobs.createIndex({company:1,unit:1,labUnit:1,state:1,...fifo},{name:'print_fifo'});
    await jobs.createIndex({company:1,unit:1,labUnit:1,orderId:1,eventRevision:1,viaOrder:1},{name:'print_order_history'});
    await jobs.createIndex({company:1,unit:1,labUnit:1,state:1,leaseUntil:1},{name:'print_lease'});
    await db.collection('orders_v1').createIndex({company:1,unit:1,labUnit:1,createdAt:1,_id:1},{name:'print_outbox_pending',partialFilterExpression:{'printOutbox.0':{$exists:true}}});
    await db.collection('orders_v1').createIndex({company:1,unit:1,labUnit:1,createdAt:1,_id:1},{name:'manual_print_outbox_pending',partialFilterExpression:{'manualPrintOutbox.0':{$exists:true}}});
  })().catch(e=>{indexed.delete(db);throw e;}));
  await indexed.get(db);
}
export function printQueueStore(connections,ctx){
  check(queueEnabled(ctx),403);const s=queueScope(ctx);
  async function collections(){const db=await connections.getDatabase(s.company);check(db.databaseName==='foodmanager_test_alpha',403);await ensureIndexes(db);return {jobs:db.collection(queueCollection),orders:db.collection('orders_v1')};}
  const get=async id=>(await collections()).jobs.findOne({...s,_id:id},{readConcern});
  async function pendingOrders(limit){return (await collections()).orders.find({...s,'printOutbox.0':{$exists:true}},{readConcern,projection:{_id:1,company:1,unit:1,labUnit:1,id:1,number:1,date:1,shift:1,createdAt:1,printOutbox:1}}).sort({createdAt:1,_id:1}).limit(limit).toArray();}
  async function put(job,guard){
    const {jobs}=await collections();check(job.company===s.company&&job.unit===s.unit&&job.labUnit===s.labUnit,403);await guard();
    try{await jobs.insertOne(job,{writeConcern});}catch(e){if(e.code!==11000)throw e;}
    // EN: Verify majority-visible identity even after duplicate key; never acknowledge a conflict.
    // PT: Verificar identidade visível em maioria mesmo após duplicidade; nunca reconhecer conflito.
    const found=await get(job._id);check(found?.hash===job.hash&&queueHash(found.payload)===job.hash&&found.via===job.via&&found.event===job.event&&found.eventRevision===job.eventRevision&&found.orderId===job.orderId&&found.operationId===job.operationId,409);
  }
  async function acknowledge(rowId,eventId,guard){const {orders}=await collections();await guard();await orders.updateOne({...s,_id:rowId},{$pull:{printOutbox:{id:eventId}}},{writeConcern});}
  async function pendingManualOrders(limit){return (await collections()).orders.find({...s,'manualPrintOutbox.0':{$exists:true}},{readConcern,projection:{_id:1,company:1,unit:1,labUnit:1,id:1,number:1,date:1,shift:1,manualPrintOutbox:1,manualPrintRequests:1}}).sort({createdAt:1,_id:1}).limit(limit).toArray();}
  async function acknowledgeManual(rowId,operationId,guard){const {orders}=await collections();await guard();await orders.updateOne({...s,_id:rowId},{$pull:{manualPrintOutbox:{operationId}}},{writeConcern});}
  async function reserve(station,token,at,leaseUntil,guard,manual=false){const {jobs}=await collections();await guard();return jobs.findOneAndUpdate({...s,state:'pending',...(manual?{}:{event:{$ne:'manual'}})},{$set:{state:'reserved',station,token,leaseUntil},$inc:{attempts:1},$push:{history:{state:'reserved',at,actor:station}}},{sort:fifo,returnDocument:'after',writeConcern});}
  async function transition(id,filter,patch,entry,guard){const {jobs}=await collections();await guard();return jobs.findOneAndUpdate({...s,_id:id,...filter},{$set:patch,$push:{history:entry}},{returnDocument:'after',writeConcern});}
  async function expired(state,at,limit){return (await collections()).jobs.find({...s,state,leaseUntil:{$lte:at}},{readConcern,projection:{_id:1,state:1,station:1,token:1,leaseUntil:1,attempts:1}}).sort({leaseUntil:1,_id:1}).limit(limit).toArray();}
  async function forOrder(orderId){const {jobs}=await collections();const rows=await jobs.find({...s,orderId},{readConcern,projection:{_id:0,event:1,eventRevision:1,operationId:1,via:1,state:1,attempts:1,createdAt:1,resolution:1}}).sort({eventRevision:1,viaOrder:1,_id:1}).limit(401).toArray();check(rows.length<=400&&rows.filter(j=>j.event!=='manual').length<=200,409);return rows;}
  return {pendingOrders,pendingManualOrders,put,acknowledge,acknowledgeManual,get,reserve,transition,expired,forOrder};
}
