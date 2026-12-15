/** ERP COMPANY — FOODMANAGER
 * @file FoodManager_T09_Fila.cjs
 * @module Printing PoC
 * @layer Experimental local backend + UI
 * @description Persistent queue and idempotency / Fila persistente e idempotência.
 * @author ERP Company (protótipo assistido)
 * @created 2026-12-15
 * @lastModified 2026-12-15
 * @modifiedBy ERP Company (protótipo assistido)
 * @version 0.1.0
 * @status Experimental
 * @scope T09 — SIMULATED transport only; not production.
 * @erpCore Adaptable
 */
'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
let DatabaseSync;
try { ({DatabaseSync}=require('node:sqlite')); } catch { console.error('Requer Node.js 22.13+ com node:sqlite ou Node.js 24. Verifique: node -v'); process.exit(1); }
const orderId='POC-027';
function createApp(dbPath, port=8766) {
  const db=new DatabaseSync(dbPath);
  db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, confirmed_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), via INTEGER NOT NULL, status TEXT NOT NULL CHECK(status IN ('pending','processing','sent','failed','uncertain')), attempts INTEGER NOT NULL DEFAULT 0, UNIQUE(order_id,via));
    CREATE TABLE IF NOT EXISTS emissions(id INTEGER PRIMARY KEY, job_id TEXT NOT NULL REFERENCES jobs(id), created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, message TEXT NOT NULL, created_at TEXT NOT NULL);`);
  const token=crypto.randomBytes(32).toString('hex');
  const nonce=crypto.randomBytes(18).toString('base64');
  const now=()=>new Date().toISOString();
  const event=m=>db.prepare('INSERT INTO events(message,created_at) VALUES(?,?)').run(m,now());
  const tx=f=>{db.exec('BEGIN IMMEDIATE');try{const r=f();db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}};
  const state=()=>({orders:db.prepare('SELECT * FROM orders').all(),jobs:db.prepare('SELECT j.*, (SELECT count(*) FROM emissions e WHERE e.job_id=j.id) AS emissions FROM jobs j ORDER BY via').all(),events:db.prepare('SELECT * FROM events ORDER BY id DESC LIMIT 30').all()});
  const confirm=()=>tx(()=>{
    const created=db.prepare('INSERT OR IGNORE INTO orders VALUES(?,?)').run(orderId,now()).changes===1;
    if(created){for(const via of [1,2])db.prepare('INSERT INTO jobs(id,order_id,via,status) VALUES(?,?,?,?)').run(`${orderId}-${via}`,orderId,via,'pending');}
    event(created?'Pedido confirmado: 2 tarefas criadas.':'Solicitacao repetida: pedido existente; nenhuma tarefa nova.');return {created,...state()};
  });
  function reserve(){return tx(()=>{const j=db.prepare("SELECT * FROM jobs WHERE status='pending' ORDER BY via LIMIT 1").get();if(!j)return null;db.prepare("UPDATE jobs SET status='processing',attempts=attempts+1 WHERE id=? AND status='pending'").run(j.id);event(`Via ${j.via}: reservada.`);return j;});}
  function mark(j,status,message){tx(()=>{if(db.prepare("UPDATE jobs SET status=? WHERE id=? AND status='processing'").run(status,j.id).changes!==1)throw Error('Estado incompatível');event(message);});}
  // BUSINESS-RULE: transporte externo não é atômico com a fila. O simulador registra
  // a saída separadamente para reproduzir perda de confirmação; não imprime nada.
  function processJobs(mode){
    if(!['normal','fail2','uncertain2','interrupt2'].includes(mode))throw Error('Modo inválido');
    let j;while((j=reserve())){
      if(j.via===2&&mode==='fail2'){mark(j,'failed','Via 2: falha simulada antes do envio; nenhuma saída.');break;}
      if(j.via===2&&mode==='interrupt2'){tx(()=>event('Via 2: interrupção simulada após reserva; reinicie o servidor.'));break;}
      tx(()=>{db.prepare('INSERT INTO emissions(job_id,created_at) VALUES(?,?)').run(j.id,now());event(`Via ${j.via}: saída SIMULADA registrada.`);});
      if(j.via===2&&mode==='uncertain2'){mark(j,'uncertain','Via 2: saída simulada ocorreu, mas confirmação foi perdida.');break;}
      mark(j,'sent',`Via ${j.via}: envio simulado aceito.`);
    }
    return state();
  }
  const retry=via=>tx(()=>{if(db.prepare("UPDATE jobs SET status='pending' WHERE via=? AND status='failed'").run(via).changes!==1)throw Error('Somente falha conhecida antes do envio pode ser recuperada.');event(`Via ${via}: retorno à fila autorizado.`);return state();});
  const resolve=(via,decision)=>tx(()=>{
    const j=db.prepare("SELECT * FROM jobs WHERE via=? AND status='uncertain'").get(via);if(!j)throw Error('A via não está em estado incerto.');
    const n=db.prepare('SELECT count(*) AS n FROM emissions WHERE job_id=?').get(j.id).n;
    if(decision==='sent'&&n>0){db.prepare("UPDATE jobs SET status='sent' WHERE id=?").run(j.id);}
    else if(decision==='notSent'&&n===0){db.prepare("UPDATE jobs SET status='pending' WHERE id=?").run(j.id);}
    else throw Error('Decisão incompatível com a evidência simulada.');
    event(`Via ${via}: resultado incerto resolvido manualmente (${decision}).`);return state();
  });
  const reset=()=>tx(()=>{db.exec('DELETE FROM emissions; DELETE FROM jobs; DELETE FROM orders; DELETE FROM events;');event('Cenário fictício reiniciado.');return state();});
  let origin;
  const page=()=>`<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>FoodManager T09</title><style>body{font:15px system-ui,sans-serif;background:#faf7f2;color:#292524;max-width:900px;margin:24px auto;padding:16px}main,section{background:white;border:1px solid #ead8c5;border-radius:10px;padding:16px;margin:12px 0}h1,h2{margin:4px 0 12px}button{background:#a83f28;color:white;border:0;border-radius:6px;padding:10px;margin:4px;cursor:pointer;font:inherit}button.alt{background:#475569}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #ddd;text-align:left;padding:8px}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#f5f5f4;padding:12px;max-height:260px;overflow:auto}small{color:#57534e}</style><main><h1>FoodManager — T09</h1><p>Fila SQLite persistente · Pedido fictício #027 · <strong>TRANSPORTE SIMULADO</strong> (nenhum PRN ou impressão real).</p><section><h2>1. Confirmação do pedido</h2><button id="confirm">Confirmar #027 (repetir à vontade)</button><button id="parallel">8 solicitações simultâneas</button><button id="refresh" class="alt">Atualizar situação</button><p><small>O botão permanece disponível de propósito. A proteção é no backend.</small></p></section><section><h2>2. Processamento</h2><button id="fail2">Simular falha antes da via 02</button><button id="normal">Processar pendentes</button><button id="retry">Recuperar via 02 (falha conhecida)</button><button id="uncertain2">Simular confirmação perdida na via 02</button><button id="interrupt2">Simular interrupção após reserva da via 02</button><p><small>Os dois últimos cenários exigem uma fila nova. Para interrupção, reinicie o servidor antes de resolver.</small></p><button id="resolveSent" class="alt">Via 02 incerta: saída verificada</button><button id="resolveNotSent" class="alt">Via 02 incerta: não enviada, verificado</button></section><section><h2>3. Evidências</h2><p id="counts"></p><table><thead><tr><th>Via</th><th>Estado</th><th>Tentativas</th><th>Saídas simuladas</th></tr></thead><tbody id="jobs"></tbody></table><pre id="result">Aguardando...</pre><pre id="events"></pre><button id="reset" class="alt">Reiniciar somente cenário fictício</button></section></main><script nonce="${nonce}">const token=${JSON.stringify(token)};const el=id=>document.getElementById(id);const labels={pending:'Pendente',processing:'Processando',sent:'Enviada (simulação)',failed:'Falha antes do envio',uncertain:'Resultado incerto'};
async function api(url,body){const r=await fetch(url,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json','X-Test-Token':token},body:body===undefined?undefined:JSON.stringify(body)});const data=await r.json();if(!r.ok)throw Error(data.error);return data;}
function render(s){el('counts').textContent='Pedidos: '+s.orders.length+' | Tarefas: '+s.jobs.length+' | Saídas simuladas: '+s.jobs.reduce((a,j)=>a+j.emissions,0);el('jobs').replaceChildren(...s.jobs.map(j=>{const tr=document.createElement('tr');for(const x of [j.via===1?'01 — Produção':'02 — Cliente',labels[j.status],j.attempts,j.emissions]){const td=document.createElement('td');td.textContent=x;tr.append(td);}return tr;}));el('events').textContent=s.events.map(e=>e.created_at+' '+e.message).join('\\n');}
async function refresh(){render(await api('/state'));}async function run(f){try{const r=await f();el('result').textContent=typeof r==='string'?r:(r&&'created' in r?(r.created?'Pedido criado.':'Pedido existente; nenhuma tarefa duplicada.'):'Operação concluída.');}catch(e){el('result').textContent='ERRO: '+e.message;}finally{try{await refresh();}catch(e){el('result').textContent+='\\n'+e.message;}}}
el('confirm').onclick=()=>run(()=>api('/confirm',{}));el('parallel').onclick=()=>run(async()=>{const r=await Promise.all(Array.from({length:8},()=>api('/confirm',{})));return '8 requisições HTTP: '+r.filter(x=>x.created).length+' criação(ões), '+r.filter(x=>!x.created).length+' repetição(ões).';});el('refresh').onclick=()=>run(refresh);for(const mode of ['normal','fail2','uncertain2','interrupt2'])el(mode).onclick=()=>run(()=>api('/process',{mode}));el('retry').onclick=()=>run(async()=>{await api('/retry',{via:2});return api('/process',{mode:'normal'});});el('resolveSent').onclick=()=>run(()=>api('/resolve',{via:2,decision:'sent'}));el('resolveNotSent').onclick=()=>run(()=>api('/resolve',{via:2,decision:'notSent'}));el('reset').onclick=()=>{if(confirm('Apagar apenas os dados fictícios deste teste?'))run(()=>api('/reset',{}));};refresh().catch(e=>el('result').textContent=e.message);</script></html>`;
  const server=http.createServer(async(req,res)=>{
    res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'`);
    const send=(code,obj)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(obj));};
    if(req.headers.host!==new URL(origin).host)return send(403,{error:'Host recusado'});
    try{
      if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});return res.end(page());}
      if(req.method==='GET'&&req.url==='/state')return send(200,state());
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-test-token']!==token||req.headers['content-type']!=='application/json')return send(403,{error:'Solicitação recusada'});
      let body='';for await(const chunk of req){body+=chunk;if(body.length>4096)return send(413,{error:'Corpo muito grande'});}
      const b=JSON.parse(body);let r;
      switch(req.url){case '/confirm':r=confirm();break;case '/process':r=processJobs(b.mode);break;case '/retry':r=retry(b.via);break;case '/resolve':r=resolve(b.via,b.decision);break;case '/reset':r=reset();break;default:return send(404,{error:'Rota inexistente'});}
      send(200,r);
    }catch(e){send(409,{error:e.message});}
  });
  return {token, get origin(){return origin;}, async start(){await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>{server.removeListener('error',reject);resolve();});});origin='http://127.0.0.1:'+server.address().port;try{tx(()=>{const n=db.prepare("UPDATE jobs SET status='uncertain' WHERE status='processing'").run().changes;if(n)event(`${n} tarefa(s) interrompida(s) marcadas como incertas ao iniciar.`);});}catch(e){await this.close();throw e;}return origin;},async close(){await new Promise(r=>{server.close(r);server.closeAllConnections();});db.close();}};
}
async function selfTest(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'foodmanager-t09-'));const file=path.join(dir,'test.sqlite');let app;
 const start=async()=>{app=createApp(file,0);await app.start();};
 const api=async(url,body,expected=200)=>{const r=await fetch(app.origin+url,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{Origin:app.origin,'X-Test-Token':app.token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,expected);return r.json();};
 try{await start();let s;const page=await fetch(app.origin);assert.equal(page.status,200);const html=await page.text();new Function(html.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1]);
 const bad=await fetch(app.origin+'/confirm',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});assert.equal(bad.status,403);console.log('OK 1 — POST sem autorização recusado');
 let results=await Promise.all(Array.from({length:8},()=>api('/confirm',{})));assert.equal(results.filter(r=>r.created).length,1);s=await api('/state');assert.equal(s.orders.length,1);assert.equal(s.jobs.length,2);console.log('OK 2 — 8 requisições HTTP concorrentes: 1 pedido, 2 tarefas');
 s=await api('/process',{mode:'fail2'});assert.deepEqual(s.jobs.map(j=>[j.status,j.emissions]),[['sent',1],['failed',0]]);console.log('OK 3 — falha conhecida apenas na via 02');
 s=await api('/confirm',{});assert.equal(s.created,false);assert.equal(s.jobs.length,2);console.log('OK 4 — repetição após falha não cria tarefas');
 await app.close();await start();s=await api('/state');assert.deepEqual(s.jobs.map(j=>[j.status,j.emissions]),[['sent',1],['failed',0]]);console.log('OK 5 — estado preservado após reiniciar servidor');
 await api('/retry',{via:2});s=await api('/process',{mode:'normal'});assert.deepEqual(s.jobs.map(j=>[j.status,j.emissions,j.attempts]),[['sent',1,1],['sent',1,2]]);console.log('OK 6 — recuperação só da via 02');
 await Promise.all(Array.from({length:5},()=>api('/process',{mode:'normal'})));s=await api('/state');assert.deepEqual(s.jobs.map(j=>j.emissions),[1,1]);console.log('OK 7 — processamento repetido não duplica saídas');
 await api('/reset',{});await api('/confirm',{});s=await api('/process',{mode:'uncertain2'});assert.deepEqual(s.jobs.map(j=>[j.status,j.emissions]),[['sent',1],['uncertain',1]]);await api('/retry',{via:2},409);s=await api('/process',{mode:'normal'});assert.equal(s.jobs[1].emissions,1);await api('/resolve',{via:2,decision:'notSent'},409);s=await api('/resolve',{via:2,decision:'sent'});assert.equal(s.jobs[1].status,'sent');console.log('OK 8 — resultado incerto não é reenviado; resolução manual');
 await api('/reset',{});await api('/confirm',{});s=await api('/process',{mode:'interrupt2'});assert.equal(s.jobs[1].status,'processing');await app.close();await start();s=await api('/state');assert.equal(s.jobs[1].status,'uncertain');assert.equal(s.jobs[1].emissions,0);await api('/resolve',{via:2,decision:'notSent'});s=await api('/process',{mode:'normal'});assert.deepEqual(s.jobs.map(j=>j.emissions),[1,1]);console.log('OK 9 — reserva interrompida recuperada sem duplicação');
 await app.close();app=null;console.log('9/9 verificações aprovadas (transporte simulado).');
 }finally{if(app)await app.close().catch(()=>{});fs.rmSync(dir,{recursive:true,force:true});}
}
if(process.argv.includes('--self-test'))selfTest().catch(e=>{console.error(e);process.exitCode=1;});else{
 const file=path.join(__dirname,'FoodManager_T09_Fila.sqlite');const app=createApp(file);app.start().then(url=>console.log(`T09: abra ${url} no Chrome.\nBanco de teste: ${file}\nTransporte SIMULADO; nenhum PRN. Ctrl+C para encerrar.`)).catch(e=>{console.error(e.message);process.exitCode=1;});
 process.once('SIGINT',()=>app.close().then(()=>process.exit(0)));
}
