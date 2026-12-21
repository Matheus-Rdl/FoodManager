/* ERP COMPANY — FOODMANAGER
 * @file integration/qaHistory.test.js
 * @module People
 * @layer Tests
 * @description EN: Headless isolated history smoke test / PT: Teste rápido isolado de histórico sem navegador
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | TEST | Automatic QA fixture / Preparação automática de QA
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { historyPayload, emptyHistoryFilters } from '../../frontend/src/features/people/historyModel.js';

// EN: Same-origin HTTP with independent cookie storage; no bypass, no credential logging.
// PT: HTTP de mesma origem com cookies independentes; sem atalhos de segurança nem registro de credenciais.
function client(origin, initial = new Map()) {
  const cookies = new Map(initial);
  async function send(path, options = {}) {
    assert.ok(path.startsWith('/api/v1/'), 'Rota local obrigatória');
    const response = await fetch(origin + path, { ...options, redirect: 'error',
      signal: options.signal ?? AbortSignal.timeout(15000),
      headers: { ...options.headers, origin, cookie: [...cookies].map(([k,v])=>`${k}=${v}`).join('; ') } });
    for (const line of response.headers.getSetCookie()) {
      const pair = line.split(';',1)[0];
      const at = pair.indexOf('=');
      const key = pair.slice(0,at), value = pair.slice(at+1);
      if (value) cookies.set(key,value); else cookies.delete(key);
    }
    return response;
  }
  const post = (path, data) => send(path, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  return { send, post, auth:createAuthApi(send), deviceCookies:()=>new Map([...cookies].filter(([key])=>key.startsWith('fm_device_'))) };
}
async function data(response, label) {
  assert.equal(response.status,200,label);
  return (await response.json()).data;
}

test('QA rápido • ciclo e proteção de histórico HTTP/MongoDB', { timeout: 180000 }, async t => {
  // EN: startLab enforces the test registry and database, generates a unique unit and cleans it up.
  // PT: startLab exige registro e banco de teste, gera unidade exclusiva e efetua a limpeza.
  const root = await mkdtemp(join(tmpdir(),'fm-qa-history-'));
  let lab;
  try {
    await writeFile(join(root,'index.html'),'<title>FoodManager QA HTTP</title>');
    lab = await startLab(root);
    const owner = client(lab.origin), admin = lab.accounts[0];
    const people = (path, value) => owner.post('/api/v1/people'+path,value);
    const catalog = async()=>data(await owner.send('/api/v1/catalogs'),'Consultar catálogo');
    const filters = emptyHistoryFilters();
    await t.test('Ativação e login automáticos com recusa anônima', async()=>{
      assert.equal((await owner.send('/api/v1/people')).status,401);
      assert.ok((await owner.auth.login(admin.username,admin.password,lab.code)).activated,'Ativação');
      assert.equal((await owner.auth.login(admin.username,admin.password)).operator,admin.username,'Login');
      assert.equal((await data(await owner.send('/api/v1/people'),'Equipe')).access.history,false,'Histórico comercial oculto');
    });
    // EN: Create fixtures exclusively through existing authorized endpoints.
    // PT: Criar dados fictícios exclusivamente pelas rotas autorizadas existentes.
    const person = await data(await people('',{id:null,revision:0,value:{name:'Profissional QA fictício',phone:'11900000000'}}),'Criar pessoa');
    async function job(name,actions){
      await data(await owner.post('/api/v1/catalogs',{id:null,type:'job_function',revision:(await catalog()).revision,value:{name,active:true,description:'',color:'#013E34',position:1,sector:'QA',actions}}),'Criar função');
      const found=(await catalog()).entries.find(j=>j.name===name);
      assert.ok(found,'Função cadastrada');return found.id;
    }
    const one=await job('Atendimento QA',['order.dineIn']);
    const two=await job('Entrega QA',['order.delivery']);
    const start=new Date(Date.now()-7*86400000).toISOString().slice(0,10);
    const work=()=>people('/work',{id:person.id}).then(r=>data(r,'Consultar vínculo'));
    async function assign(jobIds){
      return data(await people('/assign',{id:person.id,revision:(await catalog()).revision,value:{kind:'CLT',start,jobIds}}),'Salvar vínculo');
    }
    await assign([one]);await assign([one,two]);
    const name='qa_hist_'+randomUUID().replaceAll('-','');
    const account=await data(await people('/account/create',{id:person.id,username:name}),'Criar conta de teste');
    const restricted=client(lab.origin,owner.deviceCookies());
    const password=randomUUID()+'!7';
    await t.test('Conta fictícia, primeiro acesso e histórico negado ao perfil restrito',async()=>{
      assert.ok((await restricted.auth.login(account.username,account.password)).first,'Primeiro acesso');
      assert.equal((await restricted.auth.change(password,password)).operator,account.username,'Troca de senha');
      assert.equal((await restricted.post('/api/v1/people/history',historyPayload(person.id,filters))).status,403,'Negar histórico sem direitos');
    });
    async function change(command){const current=await work();return data(await people('/lifecycle',{id:person.id,revision:current.revision,command}),'Alterar situação: '+command.type);}
    const day=(await work()).lifecycle.today;
    await t.test('Ausência, suspensão e retorno sem restabelecimento de acesso',async()=>{
      assert.equal((await work()).lifecycle.suspendAccessAvailable,true,'Suspensão autorizada');
      await change({type:'startAbsence',status:'vacation',start:day,expectedReturn:day,suspendAccess:true});
      assert.equal((await work()).lifecycle.status,'vacation');
      assert.ok((await restricted.auth.read()).denied,'Sessão revogada');
      await change({type:'returnFromAbsence',date:day});
      assert.equal((await work()).lifecycle.status,'active');
      assert.ok((await restricted.auth.login(account.username,password)).denied,'Acesso continua suspenso');
    });
    const privateMarker='QA_OBSERVACAO_RESTRITA';
    await t.test('Desligamento e recontratação no laboratório',async()=>{
      await change({type:'terminate',date:day,reason:'Teste de QA',notes:privateMarker});
      assert.equal((await work()).lifecycle.status,'terminated');
      await change({type:'rehire',kind:'CLT',start:day,jobIds:[one,two]});
      assert.equal((await work()).lifecycle.status,'active');
      assert.equal((await data(await people('/detail',{id:person.id}),'Consultar pessoa')).code,person.code);
      assert.ok((await restricted.auth.login(account.username,password)).denied,'Recontratação não reativa conta');
    });
    await t.test('Histórico comercial e PDF bloqueados, inclusive proprietário',async()=>{
      assert.equal((await people('/history',historyPayload(person.id,filters))).status,403);
      assert.equal((await people('/history',historyPayload(person.id,filters,null,true))).status,403);
      assert.deepEqual((await work()).history,[]);
    });
    assert.ok((await owner.auth.logout()).ended,'Encerrar sessão de QA');
  } finally {
    // EN: Always attempt cleanup even if a scenario fails. PT: Tentar limpar mesmo se um cenário falhar.
    try { await lab?.close(); } finally { await rm(root,{recursive:true,force:true}); }
  }
});
