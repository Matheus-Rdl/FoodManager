/* ERP COMPANY — FOODMANAGER
 * @file print-agent/desktop/physicalMode.mjs
 * @module Print Agent Desktop
 * @layer Application
 * @description EN: One-shot physical QA authorization / PT: Autorização física QA de uso único
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @status Development
 * @scope Synthetic loopback QA only; never persist physical authorization
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.2.0 | Matheus Rodrigues | FEAT | Desktop physical mode gate / Gate de modo físico desktop
 */
import {createRuntime} from '../print-agent/runtime.mjs';
import {validPhysicalKey} from '../backend/src/printing/agentDispatch.js';
import {physicalConfirmation} from '../backend/integration/nativePrintingLab.js';
const deny=()=>{throw Error('Autorização física indisponível.');};
// EN: Only a fresh, unbound desktop can select physical QA. No mode switching after any pairing attempt.
// PT: Só desktop novo e sem vínculo pode selecionar QA físico. Sem troca após tentativa de vínculo.
export function createDesktopRuntime({intervalMs=1000,platform=process.platform,confirmPhysical,makeRuntime=createRuntime}={}){
  if(typeof confirmPhysical!=='function')deny();
  let rt=makeRuntime({intervalMs}),closed=false,selecting=false,pairAttempted=false,selected=false,diagnosing=false,closeTask;
  const available=()=>platform==='win32'&&!closed&&!selecting&&!pairAttempted&&!selected&&!diagnosing&&rt.snapshot().phase==='unbound';
  const guard=()=>{if(closed||selecting)deny();};
  const snapshot=()=>({...rt.snapshot(),physicalAvailable:available()});
  async function activatePhysical(key,confirmation){
    if(!available()||!validPhysicalKey(key)||confirmation!==physicalConfirmation)deny();
    selecting=true;
    try{
      if(await confirmPhysical()!==true||closed)deny();
      const n=rt.snapshot().intervalMs;
      await rt.close();
      if(closed)deny();
      // Fail closed if constructing native runtime fails; no return to a closed simulation runtime.
      selected=true;
      try{rt=makeRuntime({intervalMs:n,physicalKey:key,confirmation:physicalConfirmation,platform});}
      catch(e){closed=true;throw e;}
      return snapshot();
    }finally{selecting=false;}
  }
  async function connect(origin,code){guard();pairAttempted=true;return rt.connect(origin,code);}
  function pause(){guard();return rt.pause();}
  function resume(){guard();return rt.resume();}
  function configure(n){guard();return rt.configure(n);}
  async function diagnose(){guard();if(diagnosing)deny();diagnosing=true;try{return await rt.diagnose();}finally{diagnosing=false;}}
  function close(){closed=true;return closeTask??=rt.close();}
  return Object.freeze({snapshot,activatePhysical,connect,pause,resume,configure,diagnose,close});
}
