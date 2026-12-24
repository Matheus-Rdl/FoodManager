/* ERP COMPANY — FOODMANAGER
 * @file integration/cashQaControls.js
 * @module Cash
 * @layer Tests
 * @description EN: Scoped cash integration fault harness / PT: Injeção delimitada de falhas do Caixa integrado
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | TEST | Isolated catalog failure and observation / Falha e observação isoladas do catálogo
 */
import {HttpProblem} from '../src/core/http/problem.js';

// EN: Test-only dependency decorator; no failpoints, global driver mutation, or HTTP control.
// PT: Decorador exclusivo do teste; sem failpoints, mutação global do driver ou controle HTTP.
export function createCashQaControls(connections,scope){
  const {company,unit}=scope;
  if(company!=='alpha'||!/^lab_[a-f0-9]{24}$/.test(unit))throw new Error('Synthetic scope required');
  const filter={company,unit,labUnit:unit};
  let mode=null,hits=0,sample=null;
  async function database(id){
    if(id!==company)throw new Error('Synthetic company required');
    const db=await connections.getDatabase(id);
    if(db.databaseName!=='foodmanager_test_alpha')throw new Error('Test database required');
    return db;
  }
  const bound=(target,key)=>{const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;};
  const decorated={...connections,async getDatabase(id){
    const db=await database(id);
    return new Proxy(db,{get(target,key){
      if(key!=='collection')return bound(target,key);
      return (...args)=>{
        const collection=target.collection(...args);
        if(args[0]!=='catalogs_v1')return collection;
        return new Proxy(collection,{get(coll,prop){
          if(prop!=='insertOne')return bound(coll,prop);
          return async(doc,options)=>{
            if(doc.record?.type!=='menu_shift_restoration')return coll.insertOne(doc,options);
            if(Object.entries(filter).some(([k,v])=>doc[k]!==v))throw new Error('Foreign restoration refused');
            sample=structuredClone(doc);
            if(mode==='before'){hits++;throw new HttpProblem(503);}
            const result=await coll.insertOne(doc,options);
            if(mode==='after'){hits++;throw new HttpProblem(503);}
            return result;
          };
        }});
      };
    }});
  }};
  return {connections:decorated,
    setFault(value){if(![null,'before','after'].includes(value))throw new Error('Unknown test fault');mode=value;},
    hits:()=>hits,
    sample:()=>sample===null?null:structuredClone(sample),
    async inspect(){
      const db=await database(company);
      const openings=await db.collection('cash_sessions_v1').find({...filter,action:'open'},{projection:{_id:0,revision:1,'state.shift.id':1,'state.shift.openedAt':1}}).toArray();
      const markers=await db.collection('catalogs_v1').find({...filter,'record.type':'menu_shift_restoration'},{projection:{_id:0,revision:1,record:1}}).toArray();
      return {openings,markers};
    },
    async inspectAudit(shiftId,revision){
      if(typeof shiftId!=='string'||!Number.isSafeInteger(revision)||revision<1)throw new Error('Invalid marker identity');
      const db=await database(company);
      const marker=await db.collection('catalogs_v1').findOne({...filter,'record.type':'menu_shift_restoration','record.id':shiftId,revision},{projection:{_id:0,auditPending:1}});
      if(!marker)throw new Error('Marker not found');
      const rows=await db.collection('security_audit_v1').find({company,unit,result:'success',historyIndex:revision,event:{$in:['menu.shiftRestored','product.availabilityChanged','product.extra.availabilityChanged']}},{projection:{_id:0,event:1,target:1}}).toArray();
      return {pending:(marker.auditPending??[]).length,rows};
    }};
}
