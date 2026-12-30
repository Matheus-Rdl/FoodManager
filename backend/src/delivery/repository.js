/* ERP COMPANY — FOODMANAGER
 * @file src/delivery/repository.js
 * @module Delivery
 * @layer Data
 * @description EN: Immutable delivery event streams / PT: Sequências imutáveis de eventos do Delivery
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope 43.3
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Atomic history and revision / Histórico e revisão atômicos
 */
import {isDeepStrictEqual} from 'node:util';
import {HttpProblem} from '../core/http/problem.js';
import {exact,initialMinimum,minimumValue,regionValue,validId} from './model.js';
export const collections=Object.freeze({regions:'delivery_regions_v1',minimum:'delivery_settings_v1'});
const limit=100;
const failure=()=>{throw new HttpProblem(503)};
const recordValid=r=>exact(r,['id','name','sub','feeCents','active'])&&validId(r.id)&&regionValue({name:r.name,sub:r.sub,feeCents:r.feeCents,active:r.active});
// EN: Native unique _id serializes each stream, without multi-document transactions.
// PT: _id único nativo serializa cada sequência, sem transações entre documentos.
export function deliveryStore(connections,ctx,kind){
  if(!Object.hasOwn(collections,kind))throw new TypeError();
  const {company,unit,labUnit,actor,deviceId,trail,operator}=ctx;
  if(![company,unit,actor,deviceId].every(v=>typeof v==='string'&&v.length>0))throw new TypeError();
  const regional=kind==='regions',source=collections[kind],lab=labUnit??null;
  const prefix=JSON.stringify(regional?[company,unit,lab]:[company,lab])+':';
  const filter={company,labUnit:lab,...(regional?{unit}:{}),_id:{$gte:prefix,$lt:prefix+'~'}};
  const db=async()=>(await connections.getDatabase(company)).collection(source);
  const idFor=n=>prefix+String(n).padStart(16,'0');
  async function load(){
    const regions=new Map(),history=[];let minimum=initialMinimum(),revision=0;
    const cursor=(await db()).find(filter,{projection:{_id:1,revision:1,unit:1,actor:1,operator:1,at:1,type:1,id:1,from:1,to:1}}).sort({_id:1});
    for await(const row of cursor){
      if(row.revision!==++revision||row._id!==idFor(revision)||typeof row.actor!=='string'||!Number.isSafeInteger(row.at)||typeof row.unit!=='string')failure();
      if(regional){
        const old=regions.get(row.id)??null;
        if(!recordValid(row.to)||row.to.id!==row.id||!isDeepStrictEqual(row.from,old)||row.type!==(old?'edit':'create')||isDeepStrictEqual(old,row.to))failure();
        regions.set(row.id,row.to);
      }else{
        if(row.type!=='minimum'||!minimumValue(row.to)||!isDeepStrictEqual(row.from,minimum)||isDeepStrictEqual(row.from,row.to))failure();
        minimum=row.to;
      }
      history.push({revision:row.revision,type:row.type,...(regional?{id:row.id}:{}),from:row.from,to:row.to,actor:row.actor,operator:typeof row.operator==='string'?row.operator:row.actor,at:row.at});
      if(history.length>limit)history.shift();
    }
    return {revision,...(regional?{regions:[...regions.values()]}:{minimum}),history:history.reverse()};
  }
  async function append(revision,change,verify){
    const {required,...data}=change;
    const doc={_id:idFor(revision),company,unit,labUnit:lab,actor,operator:typeof operator==='string'?operator:actor,deviceId,at:Date.now(),revision,...data};
    const event=await trail.stage(doc,regional?'delivery.region.'+(data.type==='create'?'created':'edited'):'delivery.minimum.saved',{actor,deviceId,target:regional?data.id:'delivery-minimum',historyIndex:revision},true);
    await verify(required);
    try{await(await db()).insertOne(doc,{writeConcern:{w:'majority',j:true}})}catch(error){if(error.code===11000)throw new HttpProblem(409);throw error}
    await trail.publish(source,doc,event);
  }
  return {load,append};
}
