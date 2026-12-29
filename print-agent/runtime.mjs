/* ERP COMPANY — FOODMANAGER
 * @file print-agent/runtime.mjs
 * @module Print Agent
 * @layer Application
 * @description EN: Independent simulated runtime / PT: Núcleo independente simulado
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope Synthetic laboratory; explicit bounded physical integration; no production
 * @erpCore Adaptable
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Bounded physical recovery QA / QA físico delimitado de recuperação
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | INIT | Independent simulated runtime / Núcleo independente simulado
 */
import {createAgentStatusClient} from '../backend/src/printing/agentStatusClient.js';
import {createAgentDispatch,integratedMode,integratedPhysicalMode,integratedPhysicalBudget,validPhysicalKey,verifyPhysicalProof} from '../backend/src/printing/agentDispatch.js';
import {monitorStates} from '../backend/src/printing/agentMonitor.js';
import {boundedPhysicalTransport,physicalConfirmation} from '../backend/integration/nativePrintingLab.js';
import {createWindowsSpooler} from '../backend/src/printing/windowsSpooler.js';
const fail=()=>{throw Error('Operação indisponível.');};
const intervalValid=n=>Number.isSafeInteger(n)&&n>=250&&n<=10000;
export function createRuntime({physicalKey,confirmation,onPhysicalResult=()=>{},platform=process.platform,makeTransport=()=>createWindowsSpooler({enableDispatch:true}),makeClient=origin=>createAgentStatusClient(origin,{allowIntegrated:true,integratedPhysicalKey:physicalKey}),probe=async()=>process.platform==='win32'?await createWindowsSpooler().probe():null,intervalMs=1000}={}){
  const physical=physicalKey!==undefined;
  if(typeof onPhysicalResult!=='function'||!intervalValid(intervalMs)||physical&&(!validPhysicalKey(physicalKey)||confirmation!==physicalConfirmation||platform!=='win32'))fail();
  const nativeAdapter=physical?makeTransport():null;
  const native=physical?boundedPhysicalTransport(nativeAdapter,{confirmation,platform,budget:integratedPhysicalBudget}):null;
  let origin=null,client,agent,data=null,phase='unbound',desired=false,busy=false,closed=false,connecting=false,task=Promise.resolve(),timer,lastSync=null,diagnostic='not_checked',probing=false,sequence=0;
  const blocked=()=>!!data&&(['uncertain','reserved','sending'].some(s=>data.counts[s]>0)||physical&&(native.exhausted||(data.physicalAttempts??0)>=integratedPhysicalBudget||data.counts.failed>0));
  function snapshot(){return {phase,connected:!!data&&phase!=='offline'&&phase!=='unbound'&&!closed,origin,intervalMs,lastSync,diagnostic,probing,mode:physical?'physical':'simulation',physicalAttempts:data?.physicalAttempts??native?.attempts??0,physicalBudget:physical?integratedPhysicalBudget:0,printer:'ELGIN i9 FULL 2(USB)',company:data?.company??null,unit:data?.unit??null,station:data?.station??null,counts:data?.counts??Object.fromEntries(monitorStates.map(s=>[s,0])),rows:data?.rows??[],stale:!!data&&(phase==='offline'||closed)};}
  function schedule(){clearTimeout(timer);if(!closed&&client&&phase!=='offline')timer=setTimeout(()=>{task=tick();},intervalMs);}
  function state(){if(blocked()||agent?.stopped)desired=false;phase=closed?'closed':phase==='offline'?'offline':blocked()||agent?.stopped?'blocked':desired?'running':'paused';}
  async function refresh(){const m=await client.monitor();if(data&&(m.station!==data.station||m.unit!==data.unit||m.company!==data.company||data.physicalAttempts!==undefined&&(m.physicalAttempts===undefined||m.physicalAttempts<data.physicalAttempts)))fail();data=m;lastSync=Date.now();}
  async function tick(){if(closed||busy||!client)return;busy=true;
    try{await refresh();state();if(desired&&!blocked()&&!closed&&(!physical||data.counts.pending>0)){const r=await agent.cycle();if(physical&&['accepted','uncertain'].includes(r.state))onPhysicalResult({state:r.state,via:r.via,event:r.event,nativeJobId:r.nativeJobId});if(physical)diagnostic=r.state==='unavailable'?'unavailable':r.state==='accepted'||r.state==='idle'?'available':diagnostic;if(r.state==='uncertain'||agent.stopped)desired=false;await refresh();if(agent.stopped){desired=false;phase='blocked';}else state();}}
    catch{desired=false;agent?.stop();phase='offline';}
    finally{busy=false;if(!desired&&phase==='pausing')state();schedule();}
  }
  async function connect(address,code){if(closed||connecting||client||typeof address!=='string'||typeof code!=='string')fail();connecting=true;
    try{const c=makeClient(address);await c.activate(code);const s=await c.status();if(s.mode!==(physical?integratedPhysicalMode:integratedMode)||s.dispatchEnabled!==true||physical&&(!verifyPhysicalProof(physicalKey,'status',s,s)||(!Object.hasOwn(s,'physicalAttempts')&&s.counts.accepted!==0)))fail();const m=await c.monitor();if(m.station!==s.station||m.unit!==s.unit||m.company!==s.company||physical&&m.physicalAttempts!==s.physicalAttempts||closed)fail();client=c;origin=address;data=m;lastSync=Date.now();agent=createAgentDispatch({client,integrated:true,integratedPhysical:physical,physicalKey,canReserve:()=>desired&&!closed,transport:native??{probe:async()=>true,send:async()=>({state:'accepted',jobId:++sequence})}});state();schedule();}finally{connecting=false;}
  }
  function pause(){if(closed||!client||phase==='offline')fail();desired=false;if(busy)phase='pausing';else state();return snapshot();}
  function resume(){if(closed||!client||phase!=='paused'||blocked()||agent.stopped)fail();desired=true;state();if(!busy)schedule();return snapshot();}
  function configure(n){if(closed||desired||phase==='pausing'||!intervalValid(n))fail();intervalMs=n;if(!busy)schedule();return snapshot();}
  async function diagnose(){if(closed||probing||physical&&busy)fail();probing=true;try{const r=await (nativeAdapter?nativeAdapter.probe():probe());diagnostic=r===true?'available':r===false?'unavailable':'not_supported';}catch{diagnostic='unavailable';}finally{probing=false;}return snapshot();}
  async function close(){closed=true;desired=false;clearTimeout(timer);await task;agent?.stop();native?.stop();phase='closed';}
  return Object.freeze({snapshot,connect,pause,resume,configure,diagnose,close});
}
