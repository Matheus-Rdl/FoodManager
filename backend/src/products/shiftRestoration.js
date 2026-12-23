/* ERP COMPANY — FOODMANAGER
 * @file src/products/shiftRestoration.js
 * @module Products
 * @layer Application
 * @description EN: Reconcile a persisted cash opening / PT: Conciliar abertura persistida do Caixa
 * @author Matheus Rodrigues
 * @created 2026-12-23
 * @lastModified 2026-12-23
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-23 | 0.1.0 | Matheus Rodrigues | FEAT | Idempotent menu restoration / Restauração idempotente do Cardápio
 */
import { HttpProblem } from '../core/http/problem.js';
import { catalogStore } from '../catalogs/repository.js';
import { eligibleNextShift } from './model.js';

// EN: Internal continuation of an already authorized opening; never accepts client timestamps or IDs.
// PT: Continuação interna de abertura já autorizada; nunca aceita horários ou IDs do cliente.
export async function restoreMenuForOpening(connections,ctx,doc,verify){
  const scope={company:ctx.company,unit:ctx.unit,labUnit:ctx.labUnit??null};
  if(doc.company!==scope.company||doc.unit!==scope.unit||(doc.labUnit??null)!==scope.labUnit)throw new HttpProblem(503);
  const event={...scope,id:doc.state.shift.id,openedAt:doc.state.shift.openedAt};
  const store=catalogStore(connections,{...ctx,actor:doc.actor,deviceId:doc.deviceId});
  // EN: Only a proven revision conflict is retried; uncertain writes are reconciled on a later read.
  // PT: Só conflito comprovado de revisão é repetido; gravação incerta é conciliada em leitura posterior.
  for(let attempt=0;attempt<8;attempt++){
    const state=await store.load(undefined,{level:'majority'});
    if(state.restoredShifts.has(event.id)){
      if(state.restoredShifts.get(event.id)!==event.openedAt)throw new HttpProblem(503);
      return;
    }
    const changes=[state.products,state.extras].flatMap(records=>{
      const ids=new Set(eligibleNextShift(records,event,scope));
      return records.filter(p=>ids.has(p.id)).map(p=>({id:p.id,type:p.type,previousRevision:p.revision,previous:'next',next:'available'}));
    });
    try{
      await store.append(state.revision+1,{record:{type:'menu_shift_restoration',id:event.id,openedAt:event.openedAt,changes},action:'availabilityRestored'},async()=>{
        const current=await verify();
        if(current.company!==scope.company||current.unit!==scope.unit||(current.labUnit??null)!==scope.labUnit||current.actor!==ctx.actor||current.deviceId!==ctx.deviceId)throw new HttpProblem(403);
      });
      return;
    }catch(error){if(!(error instanceof HttpProblem&&error.status===409))throw error;}
  }
  throw new HttpProblem(503);
}
