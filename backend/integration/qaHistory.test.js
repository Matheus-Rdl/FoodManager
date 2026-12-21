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
import { historyPayload, emptyHistoryFilters, snapshotFields } from '../../frontend/src/features/people/historyModel.js';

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

test('QA rápido • histórico real HTTP/MongoDB sem configuração manual de navegador ou usuário', { timeout: 180000 }, async t => {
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
      assert.ok((await data(await owner.send('/api/v1/people'),'Equipe')).access.history,'Direito de histórico');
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
    await t.test('Histórico, antes/depois, filtros, dados do PDF e privacidade',async()=>{
      const history=(input=filters,exporting=false)=>people('/history',historyPayload(person.id,input,null,exporting)).then(r=>data(r,'Consultar histórico'));
      const all=await history();
      for(const type of ['person.created','bond.created','bond.edited','account.created','startAbsence','returnFromAbsence','account.suspended','terminate','rehire'])assert.ok(all.rows.some(r=>r.type===type),'Evento esperado: '+type);
      const edited=all.rows.find(r=>r.type==='bond.edited');
      assert.deepEqual(edited.before.functions,['Atendimento QA']);
      assert.deepEqual([...edited.after.functions].sort(),['Atendimento QA','Entrega QA'].sort());
      const ended=all.rows.find(r=>r.type==='terminate');
      assert.ok(snapshotFields(ended.after).some(([k,v])=>k==='Situação'&&v==='Encerrado'));
      const selected=await history({...filters,type:'terminate',actor:ended.actor},true);
      assert.equal(selected.rows.length,1);assert.equal(selected.rows[0].type,'terminate');
      assert.equal(selected.person.code,person.code);
      // No actual printing in this HTTP-only test. / Sem impressão real neste teste HTTP.
      const serialized=JSON.stringify([all,selected]);
      for(const secret of [privateMarker,account.password,password,'passwordHash','11900000000'])assert.ok(!serialized.includes(secret),'Dado restrito ausente');
    });
    assert.ok((await owner.auth.logout()).ended,'Encerrar sessão de QA');
  } finally {
    // EN: Always attempt cleanup even if a scenario fails. PT: Tentar limpar mesmo se um cenário falhar.
    try { await lab?.close(); } finally { await rm(root,{recursive:true,force:true}); }
  }
});
