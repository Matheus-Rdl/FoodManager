/* ERP COMPANY — FOODMANAGER
 * @file integration/agentIntegrated.test.js
 * @module Printing QA
 * @layer Tests
 * @description EN: HTTP orders and independent simulated agent / PT: Pedidos HTTP e agente simulado independente
 * @author Matheus Rodrigues
 * @created 2026-12-28
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.5
 * @status Development
 * @scope Synthetic MongoDB only; no physical transport
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | TEST | Final physical QA / QA físico final
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-28 | 0.1.2 | Matheus Rodrigues | FEAT | Bounded integrated physical proof / Prova física integrada delimitada
 * @history 2026-12-28 | 0.1.1 | Matheus Rodrigues | TEST | Monitor MongoDB projection / Projeção MongoDB do monitor
 * @history 2026-12-28 | 0.1.0 | Matheus Rodrigues | TEST | Integrated order proof / Prova de pedidos integrada
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {request as httpRequest} from 'node:http';
import {setTimeout as delay} from 'node:timers/promises';
import {startLab} from './lab27.js';
import {startIntegratedAgentLab} from './agentIntegratedLab.js';
import {createAgentStatusClient} from '../src/printing/agentStatusClient.js';
import {createRuntime} from '../../print-agent/runtime.mjs';
import {physicalConfirmation} from './nativePrintingLab.js';
import {createAgentDispatch} from '../src/printing/agentDispatch.js';
const auth='/api/v1/auth',pdv='/api/v1/pdv/workspaces',products='/api/v1/products',menuPath=products+'/menu';
// EN: A fresh socket per request avoids stale pooled connections after lab restart.
// PT: Uma conexão por requisição evita reutilizar sockets após reinício do laboratório.
function readHttp(url, {method, headers, body}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest(url, {method, headers: {...headers, Connection:'close'}, agent:false, signal:AbortSignal.timeout(30000)}, res => {
      const chunks=[];
      res.on('data', chunk => chunks.push(chunk));
      res.once('error', reject);
      res.once('end', () => resolve({status:res.statusCode, headers:res.headers, text:Buffer.concat(chunks).toString('utf8')}));
    });
    req.once('error', reject);
    req.end(body);
  });
}
// EN: No credentials, bodies, cookies or query values in diagnostics; no redirects or replay.
// PT: Sem credenciais, corpos, cookies ou valores de consulta no diagnóstico; sem redirecionar ou repetir.
function client(origin) {
  const lab=new URL(origin);
  assert.equal(lab.protocol,'http:');assert.equal(lab.hostname,'127.0.0.1');assert.ok(lab.port);
  assert.equal(lab.origin,origin);
  const cookies=new Map();let sequence=0;
  return async(path,{method='GET',body,status=200,foreign=false}={})=>{
    const url=new URL(path,origin);assert.equal(url.origin,origin);
    const route=url.pathname.replace(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi,':id');
    const label=`HTTP #${++sequence} ${method} ${route}`;
    const data=body===undefined?undefined:JSON.stringify(body);
    let res;
    try {
      res=await readHttp(url,{method,headers:{Origin:foreign?'https://invalid.example':origin,Cookie:[...cookies].map(([k,v])=>k+'='+v).join('; '),...(data===undefined?{}:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(data)})},body:data});
    } catch(error) {
      const code=error?.code??error?.name??'UNKNOWN';
      throw new Error(`${label}: transport failed (${/^[A-Za-z0-9_]+$/.test(code)?code:'UNKNOWN'})`);
    }
    for(const raw of res.headers['set-cookie']??[]){const pair=raw.split(';')[0],at=pair.indexOf('='),k=pair.slice(0,at),v=pair.slice(at+1);if(v)cookies.set(k,v);else cookies.delete(k);}
    assert.equal(res.status,status,label);assert.match(res.headers['cache-control']??'',/no-store/,label);
    if(status===204)return;
    let payload;try {payload=JSON.parse(res.text);} catch {throw new Error(`${label}: invalid JSON response`);}
    if(status<300){assert.equal(payload.success,true,label);return payload.data;}
    assert.equal(payload.status,status,label);
  };
}
const post=(request,path,body,status=200)=>request(path,{method:'POST',body,status});
const login=(request,account)=>post(request,auth+'/login',{username:account.username,password:account.password});
const logout=request=>post(request,auth+'/logout',undefined,204);
const operation=(w,action,input,operationId=randomUUID())=>({operationId,expectedRevision:w.revision,action,input});
const orders='/api/v1/orders';

async function waitFor(check){const deadline=Date.now()+30000;while(Date.now()<deadline){if(await check())return;await delay(100);}throw Error('Critério de integração não confirmado no prazo.');}
for(const variant of ['simulation','legacyPhysical','finalPhysical']){const physical=variant!=='simulation',finalPhysical=variant==='finalPhysical';test(finalPhysical?'42.5 • real HTTP/MongoDB physical recovery, signed rotation and shared cap with native double':physical?'41.5.7.1 • real HTTP PC/tablet, MongoDB and physical UI runtime with injected native double; no paper':'41.5.5 • real HTTP PC/tablet, MongoDB outbox, independent agent and rotation; no physical send',{timeout:300000},async()=>{
  let lab,other,channel,agent,run,runtime,old,fresh;const sent=[];
  try{
    lab=await startLab(null,{cashQa:true,printingQa:true});other=await startLab(null,{printingQa:true});
    channel=await startIntegratedAgentLab(lab.printing,{intervalMs:250,physical,finalPhysical});
    const a=client(lab.origin),b=client(lab.origin),owner=lab.accounts[0],attendant=lab.accounts[5];
    await post(a,auth+'/devices/activate',{username:owner.username,password:owner.password,code:lab.code});await login(a,owner);
    const categories=await post(a,'/api/v1/catalogs',{id:null,type:'product_category',revision:0,value:{name:'Categoria QA',description:'',active:true,color:'#013e34',position:1,parentId:'',expenseId:''}});
    const p=(await post(a,products,{revision:categories.revision,value:{name:'Pastel QA',description:'',kind:'prepared',categoryId:categories.entries.find(x=>x.type==='product_category').id,subcategoryId:null,fillingId:null,beverage:null,priceCents:1400}},201)).rows[0];
    const menu=await a(menuPath);await post(a,menuPath+'/'+p.id+'/availability',{revision:menu.revision,kind:'product',availability:'available'});
    const config=await post(a,'/api/v1/catalogs/payments',{id:null,revision:0,value:{method:'cash',name:'Dinheiro',active:true,position:1,channels:['dineIn','takeaway']}});const methodId=config.entries.find(m=>m.method==='cash').id;
    await post(a,'/api/v1/cash/open',{revision:0});
    const pending=await post(b,auth+'/devices/request',{username:owner.username,password:owner.password});await post(a,auth+'/devices/approve',{id:pending.id,confirm:true,name:'Tablet QA',purpose:'PDV',expiresAt:null});await login(b,attendant);
    async function draft(request,mode){let w=await post(request,pdv,{correlationId:randomUUID()},201);const path=pdv+'/'+w.id+'/commands';w=(await post(request,path,operation(w,'createDraft',{mode}))).workspace;const draftId=w.drafts[0].id;w=(await post(request,path,operation(w,'add',{draftId,productId:p.id,qty:2,extras:[],removal:'',note:'QA'}))).workspace;return {workspaceId:w.id,draftId,expectedRevision:w.revision,operationId:randomUUID(),customerName:''};}
    const first=await draft(a,'dineIn'),second=await draft(b,'takeaway');
    const {order}=await post(a,orders+'/confirm',first,201);
    // EN: No client connected yet; durable jobs materialize nevertheless. PT: Sem agente conectado; tarefas persistidas mesmo assim.
    await waitFor(async()=>{const rows=await lab.printing.inspectPrintJobs();return rows.length===2&&rows.every(r=>r.state==='pending');});
    async function connect(connection){const c=createAgentStatusClient(connection.origin,{allowIntegrated:true});await c.activate(connection.activation);return c;}
    const transport={probe:async()=>true,send:async({id,bytes})=>{assert.ok(Buffer.isBuffer(bytes));assert.ok(!sent.includes(id));sent.push(id);return {state:'accepted',jobId:sent.length};}};
    if(physical){runtime=createRuntime({physicalKey:channel.connection.physicalKey,confirmation:physicalConfirmation,platform:'win32',makeTransport:()=>transport,intervalMs:250});await runtime.connect(channel.connection.origin,channel.connection.activation);runtime.resume();}
    else{old=await connect(channel.connection);agent=createAgentDispatch({client:old,transport,integrated:true});run=agent.run({intervalMs:250});void run.catch(()=>{});}
    const accepted=async n=>{const rows=await lab.printing.inspectPrintJobs();return rows.length===n&&rows.every(r=>r.state==='accepted');};
    await waitFor(()=>accepted(2));
    if(finalPhysical){
      await runtime.close();runtime=null;
      const path=orders+'/'+order.id+'/printing',before=(await lab.cashQa.inspectOrders()).find(o=>o.id===order.id);
      const request={operationId:randomUUID(),expectedRevision:before.revision,event:'original',eventRevision:0,vias:['kitchen'],reason:'QA reimpressão física'};
      await post(a,path,request);await waitFor(async()=> (await lab.printing.inspectPrintJobs()).some(r=>r.state==='pending'&&r.event==='manual'));
      const bind=async(connection,adapter)=>{const r=createRuntime({physicalKey:connection.physicalKey,confirmation:physicalConfirmation,platform:'win32',makeTransport:()=>adapter,intervalMs:250});await r.connect(connection.origin,connection.activation);return r;};
      const session=await channel.rotate();runtime=await bind(session,{...transport,send:async({id})=>{assert.ok(!sent.includes(id));sent.push(id);throw Error('QA native double: result unknown');}});assert.equal(runtime.snapshot().physicalAttempts,2);runtime.resume();await waitFor(()=>runtime.snapshot().phase==='blocked'&&runtime.snapshot().counts.uncertain===1);assert.equal(runtime.snapshot().physicalAttempts,3);assert.equal(sent.length,3);await runtime.close();runtime=null;await assert.rejects(channel.rotate());await assert.rejects(channel.injectQaOutcome('uncertain'));
      const recovery={operationId:randomUUID(),expectedRevision:before.revision,event:'original',eventRevision:0,via:'kitchen',targetOperationId:request.operationId,expectedState:'uncertain',decision:'unknown',reason:'QA inconclusivo'};await post(a,path+'/recovery',recovery);await assert.rejects(channel.rotate());
      const missing={...recovery,operationId:randomUUID(),decision:'missing',reason:'QA ausência confirmada'};await post(a,path+'/recovery',missing);await post(a,path+'/recovery',missing);await post(a,path+'/recovery',{...missing,operationId:randomUUID()},409);await waitFor(async()=> (await lab.printing.inspectPrintJobs()).some(r=>r.resolution?.decision==='missing'));
      runtime=await bind(await channel.rotate(),transport);assert.equal(runtime.snapshot().physicalAttempts,3);assert.equal(runtime.snapshot().counts.resolved,1);runtime.resume();await waitFor(()=>runtime.snapshot().counts.accepted===3);assert.equal(runtime.snapshot().physicalAttempts,4);
      const both={...request,operationId:randomUUID(),vias:['kitchen','customer']};await post(a,path,both);await waitFor(()=>runtime.snapshot().phase==='blocked'&&runtime.snapshot().physicalAttempts===6);assert.equal(sent.length,6);assert.equal(new Set(sent).size,6);
      await post(a,path,{...request,operationId:randomUUID()});await waitFor(async()=> (await lab.printing.inspectPrintJobs()).some(r=>r.state==='pending'));await assert.rejects(channel.rotate());assert.equal(sent.length,6);
      const history=await a(path);assert.equal(history.manual.find(r=>r.operationId===request.operationId).items[0].state,'uncertain');assert.equal(history.manual.find(r=>r.operationId===missing.operationId).items[0].state,'accepted');const after=(await lab.cashQa.inspectOrders()).find(o=>o.id===order.id);assert.equal(after.revision,before.revision);assert.equal(after.totalCents,before.totalCents);assert.deepEqual(after.ledger,before.ledger);assert.equal((await other.printing.inspectPrintJobs()).length,0);return;
    }
    await post(b,orders+'/confirm',second,201);await post(a,orders+'/confirm',first,201);await waitFor(()=>accepted(4));
    if(physical){const body={operationId:randomUUID(),expectedRevision:0,event:'original',eventRevision:0,vias:['kitchen'],reason:'QA bloqueio físico'};await post(a,orders+'/'+order.id+'/printing',body);}
    // EN: Agent offline, financial changes and payment through real HTTP. PT: Agente offline, alterações e pagamento via HTTP real.
    if(physical){runtime.pause();await waitFor(()=>runtime.snapshot().phase==='paused');}else{agent.stop();await run;run=null;}
    const fp=orders+'/'+order.id+'/financial',cmd=(expectedRevision,action,input)=>({operationId:randomUUID(),expectedRevision,action,input});
    await post(a,fp,cmd(0,'receive',{methodId,terminalId:null,amountCents:1000,tenderCents:1000,confirmed:true}));
    const edit=cmd(1,'edit',{commands:[{action:'increase',input:{lineId:order.lines[0].id,qty:1}}],note:'QA',reason:'QA edição'});
    const preview=await post(a,fp+'/preview',edit);await post(a,fp,{...edit,input:{...edit.input,expectedMenuRevision:preview.menuRevision}});
    await post(a,fp,cmd(2,'cancel',{reason:'QA cancelamento'}));
    await logout(a);await logout(b);
    await waitFor(async()=>{const rows=await lab.printing.inspectPrintJobs();return rows.length===6&&rows.filter(r=>r.state==='pending').length===2;});
    if(physical){await assert.rejects(channel.rotate());assert.equal(sent.length,4);runtime.resume();await waitFor(()=>runtime.snapshot().phase==='blocked'&&runtime.snapshot().counts.accepted===6);assert.equal(runtime.snapshot().physicalAttempts,6);}
    else{const rotated=await channel.rotate();await assert.rejects(old.status());fresh=await connect(rotated);agent=createAgentDispatch({client:fresh,transport,integrated:true});run=agent.run({intervalMs:250});void run.catch(()=>{});await waitFor(()=>accepted(6));agent.stop();await run;run=null;}
    const jobs=await lab.printing.inspectPrintJobs();assert.equal(sent.length,6);assert.equal(new Set(sent).size,6);
    assert.deepEqual(jobs.map(j=>j.event+':'+j.via).sort(),['cancel:kitchen','change:kitchen','original:customer','original:customer','original:kitchen','original:kitchen']);
    assert.ok((await lab.cashQa.inspectOrders()).every(o=>o.printOutbox.length===0));if(physical)assert.equal((await lab.cashQa.inspectOrders()).find(o=>o.id===order.id).manualPrintRequests.length,1);assert.equal((await other.printing.inspectPrintJobs()).length,0);
    if(!physical)assert.equal((await fresh.status()).counts.accepted,6);const monitor=physical?runtime.snapshot():await fresh.monitor();assert.equal(monitor.counts.accepted,6);assert.equal(monitor.rows.length,6);assert.equal(new Set(monitor.rows.map(r=>r.key)).size,6);assert.ok(monitor.rows.every(r=>Number.isSafeInteger(r.number)&&r.number>0&&Number.isSafeInteger(r.at)&&r.state==='accepted'&&!('payload' in r)));if(!physical){
      await login(a,owner);const before=(await lab.cashQa.inspectOrders()).find(o=>o.id===order.id),path=orders+'/'+order.id+'/printing';
      const request={operationId:randomUUID(),expectedRevision:before.revision,event:'original',eventRevision:0,vias:['kitchen','customer'],reason:'QA nova via'};
      await post(a,path,request);await post(a,path,request);await post(a,path,{...request,operationId:randomUUID()},409);
      const firstManual={...request,operationId:randomUUID(),event:'cancel',eventRevision:before.revision,vias:['customer']};await post(a,path,firstManual);
      agent=createAgentDispatch({client:fresh,transport,integrated:true});run=agent.run({intervalMs:250});void run.catch(()=>{});await waitFor(()=>accepted(9));
      let history=await a(path);assert.equal(history.automatic.length,4);assert.equal(history.manual.length,2);assert.ok(history.manual.every(r=>r.items.every(i=>i.state==='accepted')));assert.equal(history.manual[1].items[0].kind,'firstManual');
      await post(a,path,{...request,operationId:randomUUID(),vias:['kitchen']});await logout(a);await waitFor(()=>accepted(10));agent.stop();await run;run=null;
      const after=(await lab.cashQa.inspectOrders()).find(o=>o.id===order.id);assert.equal(after.revision,before.revision);assert.equal(after.totalCents,before.totalCents);assert.deepEqual(after.ledger,before.ledger);assert.equal(after.manualPrintRequests.length,3);assert.equal(sent.length,10);assert.equal(new Set(sent).size,10);assert.equal((await fresh.monitor()).rows.filter(r=>r.event==='manual').length,4);
      // EN: Real durable recovery, old session revoked, no physical send. PT: Recuperação durável real, vínculo anterior revogado, sem papel.
      await login(a,owner);const failedRequest={...request,operationId:randomUUID(),vias:['kitchen']};await post(a,path,failedRequest);
      await waitFor(async()=> (await lab.printing.inspectPrintJobs()).some(r=>r.state==='pending'));
      const injected=await channel.injectQaOutcome('uncertain');assert.equal(injected.via,'kitchen');await assert.rejects(fresh.status());
      const recovery={operationId:randomUUID(),expectedRevision:before.revision,event:'original',eventRevision:0,via:'kitchen',targetOperationId:failedRequest.operationId,expectedState:'uncertain',decision:'unknown',reason:'QA sem confirmação'};
      await post(a,path+'/recovery',recovery);const blocked=await connect(await channel.rotate());assert.equal((await blocked.status()).counts.uncertain,1);const stopped=createAgentDispatch({client:blocked,transport,integrated:true});await assert.rejects(stopped.cycle());
      const missing={...recovery,operationId:randomUUID(),decision:'missing',reason:'QA via ausente'};await post(a,path+'/recovery',missing);await post(a,path+'/recovery',missing);await post(a,path+'/recovery',{...missing,operationId:randomUUID()},409);
      await waitFor(async()=> (await lab.printing.inspectPrintJobs()).some(r=>r.resolution?.decision==='missing'));
      const prior=await blocked.monitor();assert.equal(prior.counts.resolved,1);assert.equal(prior.counts.uncertain,0);await assert.rejects(stopped.cycle());fresh=await connect(await channel.rotate());await assert.rejects(blocked.status());agent=createAgentDispatch({client:fresh,transport,integrated:true});assert.equal((await agent.cycle()).state,'accepted');assert.equal((await agent.cycle()).state,'idle');assert.equal(sent.length,11);assert.equal(new Set(sent).size,11);
      const finalHistory=await a(path);assert.equal(finalHistory.manual.find(r=>r.operationId===failedRequest.operationId).items[0].state,'uncertain');assert.equal(finalHistory.manual.find(r=>r.operationId===missing.operationId).items[0].state,'accepted');assert.equal(finalHistory.manual.find(r=>r.operationId===recovery.operationId).decision,'unknown');const finalOrder=(await lab.cashQa.inspectOrders()).find(o=>o.id===order.id);assert.equal(finalOrder.revision,before.revision);assert.equal(finalOrder.totalCents,before.totalCents);assert.deepEqual(finalOrder.ledger,before.ledger);

    }
    await channel.close();if(physical)await waitFor(()=>runtime.snapshot().phase==='offline');else await assert.rejects(fresh.status());
  }finally{await runtime?.close();agent?.stop();await run?.catch(()=>{});try{await channel?.close();}finally{try{await other?.close();}finally{await lab?.close();}}}
});
}
