/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersIntegratedUi.test.js
 * @module Orders QA
 * @layer Test
 * @description EN: Persistent two-browser orders / PT: Pedidos persistentes em dois navegadores
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.7
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.7 | Matheus Rodrigues | TEST | Preserve focus during passive polling / Preservar foco durante consultas passivas
 * @history 2026-12-29 | 0.1.6 | Matheus Rodrigues | TEST | Final physical QA / QA físico final
 * @history 2026-12-29 | 0.1.5 | Matheus Rodrigues | FEAT | Authorized simulated recovery / Recuperação simulada autorizada
 * @history 2026-12-29 | 0.1.4 | Matheus Rodrigues | FIX | Synchronize injected history failure / Sincronizar falha injetada do histórico
 * @history 2026-12-29 | 0.1.3 | Matheus Rodrigues | FIX | History remains open on failed read and submit / Histórico permanece aberto durante falha de consulta e solicitação
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FEAT | Simulated manual print integration / Integração simulada da impressão manual
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | FEAT | Integrated payments / Pagamentos integrados
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {rm} from 'node:fs/promises';
import {chromium} from 'playwright';
import {startLab} from './lab27.js';
import {startIntegratedAgentLab} from './agentIntegratedLab.js';
import {createRuntime} from '../../print-agent/runtime.mjs';
import {createLabApi,loginLabOwner} from './qaLabFixtures.js';
import {buildOrdersLab,seedOrdersLab,authorizeSecondBrowser} from './ordersIntegratedLab.js';

test('36.3 • React/MongoDB: independent devices, confirmation recovery, operational state and restart',{timeout:300000},async t=>{
  const root=await buildOrdersLab();let lab,browser,channel,runtime;
  t.after(async()=>{try{await runtime?.close();await channel?.close();await browser?.close()}finally{try{await lab?.close()}finally{await rm(root,{recursive:true,force:true})}}});
  lab=await startLab(root,{cashQa:true,printingQa:true});browser=await chromium.launch();channel=await startIntegratedAgentLab(lab.printing,{intervalMs:250});runtime=createRuntime({intervalMs:250});await runtime.connect(channel.connection.origin,channel.connection.activation);runtime.resume();
  const pc=await browser.newContext({viewport:{width:1366,height:768}}),tablet=await browser.newContext({viewport:{width:800,height:1280},hasTouch:true});
  await tablet.addInitScript(()=>{window.__fmQaDeviceProfile='tablet'});
  const a=createLabApi(pc.request,lab.origin),b=createLabApi(tablet.request,lab.origin),owner=lab.accounts[0];
  const scope=await loginLabOwner(a,owner,lab.code);await seedOrdersLab(a,scope);await authorizeSecondBrowser(a,b,owner,lab.accounts[8]);
  const page=await pc.newPage(),second=await tablet.newPage(),errors=[];for(const p of [page,second])p.on('pageerror',e=>errors.push(e.name));
  await Promise.all([page.goto(lab.origin+'/vendas'),second.goto(lab.origin+'/vendas')]);
  const nav=p=>p.locator('.pdv-header').getByRole('button',{name:/^Pedidos/});
  await nav(second).click({timeout:30000});const center=second.getByRole('region',{name:'Central de Pedidos'});await center.waitFor();await center.getByRole('button',{name:'+ Filtrar',exact:true}).click();await center.getByRole('button',{name:'Salão',exact:true}).click();await center.getByRole('button',{name:'Fechar filtros',exact:true}).click();
  // EN: Hold a real GET in flight, verify the same focused element and type without locator refocus.
  // PT: Reter um GET real em trânsito, conferir o mesmo elemento focado e digitar sem refoco do locator.
  async function typingDuringRead(p,field,path,prefix,suffix,blockedButton=null){
    await p.bringToFront();await field.fill(prefix);await field.focus();
    const handle=await field.elementHandle();assert.ok(handle);let entered,release;
    const started=new Promise(r=>entered=r),gate=new Promise(r=>release=r);
    const matches=url=>path.test(url.pathname),handler=async route=>{if(route.request().method()!=='GET')return route.continue();entered();await gate;await route.continue()};
    await p.route(matches,handler,{times:1});
    let timeout;try{
      await Promise.race([started,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Consulta periódica não observada: '+path)),25000)})]);
      if(blockedButton)await p.waitForFunction(el=>el.disabled,await blockedButton.elementHandle(),{timeout:5000});
      assert.equal(await handle.evaluate(el=>el.isConnected&&!el.disabled&&document.activeElement===el),true,'O campo deve manter o foco durante a consulta');
      await p.keyboard.type(suffix,{delay:30});assert.equal(await field.inputValue(),prefix+suffix);
      const response=p.waitForResponse(r=>matches(new URL(r.url()))&&r.request().method()==='GET'&&r.status()===200,{timeout:20000});release();await response;
      if(blockedButton)await p.waitForFunction(el=>!el.disabled,await blockedButton.elementHandle(),{timeout:15000});
      assert.equal(await handle.evaluate(el=>el.isConnected&&!el.disabled&&document.activeElement===el),true,'O campo deve manter o foco após a consulta');assert.equal(await field.inputValue(),prefix+suffix);
    }finally{clearTimeout(timeout);release();await p.unroute(matches,handler);await handle.dispose()}
  }
  const cart=page.getByRole('region',{name:'Pedido atual'}),catalog=page.getByRole('region',{name:'Catálogo PDV'});
  const product=(await a.get('/api/v1/products/menu')).rows.find(r=>r.kind==='product'&&r.availability==='available');assert.ok(product);
  const newDraft=()=>page.getByRole('button',{name:'Novo pedido',exact:true}).click();
  const add=async()=>{await catalog.getByRole('textbox',{name:'Pesquisar produto ou código'}).fill(product.name);await catalog.getByRole('button',{name:'Adicionar '+product.name,exact:true}).click();await cart.locator('.pdv-total').getByText((product.priceCents/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}),{exact:true}).waitFor()};
  await newDraft();await add();
  await catalog.getByRole('button',{name:'Personalizar '+product.name,exact:true}).click();const personalization=page.getByRole('dialog',{name:'Personalizar produto'});
  await typingDuringRead(page,personalization.getByRole('textbox',{name:'Retirar ingredientes'}),/^\/api\/v1\/cash\/current$/,'Sem ','cebola',personalization.getByRole('button',{name:'Adicionar ao pedido'}));
  await personalization.getByRole('button',{name:'Cancelar',exact:true}).click();
  const confirmButton=cart.getByRole('button',{name:'Confirmar pedido',exact:true});
  await typingDuringRead(page,cart.getByRole('textbox',{name:'Nome do cliente (opcional)'}),/^\/api\/v1\/cash\/current$/,'Cliente ','fictício QA',confirmButton);
  await typingDuringRead(page,cart.getByRole('textbox',{name:'Observações do pedido'}),/^\/api\/v1\/pdv\/workspaces\/[^/]+$/,'Observação ','fictícia QA',confirmButton);
  // EN: Lose only the HTTP response, not the committed request. PT: Perder somente a resposta HTTP, não a gravação.
  let dropped=0;await page.route('**/api/v1/orders/confirm',async route=>{const response=await route.fetch({maxRedirects:0});assert.equal(response.status(),201);dropped++;await route.abort()},{times:1});
  await cart.getByRole('button',{name:'Confirmar pedido',exact:true}).click();
  const recovery=page.getByRole('button',{name:'Consultar situação',exact:true}),confirmed=page.getByText('Pedido #001 confirmado no servidor.',{exact:true});await recovery.or(confirmed).first().waitFor({timeout:30000});if(!await confirmed.isVisible()){try{await recovery.click({timeout:4000})}catch(e){if(!await confirmed.isVisible())throw e}}
  await confirmed.waitFor({timeout:30000});assert.equal(dropped,1);
  async function cancelGeometry(detail){
    const cancel=detail.getByRole('button',{name:'Cancelar pedido',exact:true}),back=detail.getByRole('button',{name:'Voltar aos pedidos',exact:true});await cancel.waitFor({state:'visible'});await back.waitFor({state:'visible'});const a=await cancel.boundingBox(),b=await back.boundingBox();assert.ok(a&&b);assert.ok(Math.abs(a.x-b.x)<=1,'Cancel alignment');assert.ok(Math.abs(a.width-b.width)<=1,'Cancel width');assert.ok(Math.abs(a.height-b.height)<=1,'Cancel height');
  }
  const row=center.locator('.fm-order').filter({hasText:'#001'});await row.waitFor({timeout:30000});assert.equal(await center.locator('.fm-order').count(),1);
  const tabletSearch=center.getByRole('textbox',{name:'Pesquisar número ou cliente'});await typingDuringRead(second,tabletSearch,/^\/api\/v1\/orders\/current\/0$/,'00','1');await tabletSearch.fill('');
  await row.getByRole('button',{name:'Detalhes do pedido #001'}).click();const detail=second.getByRole('dialog',{name:'Pedido #001'});await detail.getByText('Observações: Observação fictícia QA',{exact:true}).waitFor();assert.equal(await detail.getByRole('button',{name:'Editar no PDV'}).count(),0);assert.equal(await detail.getByRole('button',{name:'Receber (simulação)'}).count(),0);await cancelGeometry(detail);await detail.getByRole('button',{name:'Fechar detalhes'}).click();
  await row.getByRole('button',{name:'Iniciar preparo'}).click();await row.getByText('Em preparação',{exact:true}).waitFor();
  await nav(page).click();const pcRow=page.getByRole('region',{name:'Central de Pedidos'}).locator('.fm-order').filter({hasText:'#001'});await pcRow.getByText('Em preparação',{exact:true}).waitFor({timeout:30000});
  await pcRow.getByRole('button',{name:'Marcar como pronto'}).click();await row.getByText('Pronto',{exact:true}).waitFor({timeout:30000});await row.getByRole('button',{name:'Confirmar atendimento'}).click();await row.getByText('Concluído',{exact:true}).waitFor();await pcRow.getByText('Concluído',{exact:true}).waitFor({timeout:30000});
  await row.getByText('Pagamento pendente',{exact:true}).waitFor();let stored=await lab.cashQa.inspectOrders();assert.equal(stored.length,1);assert.equal(stored[0].state,'completed');assert.equal(stored[0].payment,'unpaid');
  await pcRow.getByRole('button',{name:/Pagamentos do pedido #001/}).click();const payment=page.getByRole('dialog',{name:'Pagamentos · #001'});await payment.getByRole('button',{name:'Dinheiro',exact:true}).click();
  await typingDuringRead(page,payment.getByRole('textbox',{name:'Valor deste pagamento (R$)',exact:true}),/^\/api\/v1\/orders\/current\/0$/,'1,','00');await payment.getByRole('button',{name:'Voltar aos pedidos'}).click();assert.equal((await lab.cashQa.inspectOrders())[0].payment,'unpaid');
  await lab.cashQa.restartHttp();await second.reload();await nav(second).click();await center.getByRole('button',{name:'+ Filtrar',exact:true}).click();await center.getByRole('button',{name:'Salão',exact:true}).click();await center.getByRole('button',{name:'Fechar filtros',exact:true}).click();await row.getByText('Concluído',{exact:true}).waitFor({timeout:30000});stored=await lab.cashQa.inspectOrders();assert.equal(stored.length,1);assert.equal(stored[0].number,1);
  await pcRow.getByRole('button',{name:'Detalhes do pedido #001'}).click();const pcDetail=page.getByRole('dialog',{name:'Pedido #001'});
  await cancelGeometry(pcDetail);await pcDetail.getByRole('button',{name:'Reimpressão',exact:true}).click();const print=page.getByRole('dialog',{name:'Reimpressão — Pedido #001'});
  const production=print.getByRole('checkbox',{name:/Via de produção/}),reason=print.getByRole('textbox',{name:'Motivo da reimpressão'}),history=print.locator('details'),summary=history.locator('summary');
  await production.check({timeout:30000});await typingDuringRead(page,reason,/^\/api\/v1\/orders\/current\/0$/,'QA ','reimpressão',print.getByRole('button',{name:'Solicitar impressão',exact:true}));await summary.click();assert.equal(await history.evaluate(el=>el.open),true);
  // EN: Synchronize on the actual injected response, not on the generic unavailable state.
  // PT: Sincronizar pela resposta injetada real, não pelo estado genérico de indisponibilidade.
  await page.bringToFront();
  await history.locator('.fm-order-print-history').first().waitFor({timeout:30000});
  const printingRead=url=>/^\/api\/v1\/orders\/[^/]+\/printing$/.test(url.pathname);
  let failedReads=0,releaseReads;const readGate=new Promise(resolve=>{releaseReads=resolve});
  const failRead=async route=>{
    if(route.request().method()!=='GET'){await route.continue();return}
    if(failedReads===0){failedReads++;await route.fulfill({status:503,contentType:'application/json',body:'{}'});return}
    await readGate;await route.continue();
  };
  try{
    await Promise.all([page.waitForResponse(r=>printingRead(new URL(r.url()))&&r.request().method()==='GET'&&r.status()===503,{timeout:30000}),page.route(printingRead,failRead)]);
    assert.equal(failedReads,1,'Uma leitura deve receber a falha HTTP injetada');
    await print.getByText('Consulta não confirmada.',{exact:true}).waitFor({timeout:30000});
    await history.getByText('Histórico indisponível até a próxima consulta confirmada.',{exact:true}).waitFor({timeout:30000});
    assert.equal(await history.evaluate(el=>el.open),true);assert.equal(await history.locator('.fm-order-print-history').count(),0);
  }finally{releaseReads();await page.unroute(printingRead,failRead)}
  await history.locator('.fm-order-print-history').first().waitFor({timeout:30000});
  await reason.waitFor({timeout:30000});assert.equal(await reason.inputValue(),'QA reimpressão');assert.equal(await production.isChecked(),true);assert.equal(await history.evaluate(el=>el.open),true);
  await print.getByRole('button',{name:'Solicitar impressão',exact:true}).click();await print.getByText('Solicitação registrada. Acompanhe o estado no histórico.',{exact:true}).waitFor();
  const manual=history.locator('.fm-order-print-history').filter({hasText:'Reimpressão · Pedido original · Via de produção'});
  await manual.getByText(/Aceita pelo transporte/).waitFor({timeout:30000});assert.equal(await history.evaluate(el=>el.open),true);
  // EN: Close and reopen explicitly after refresh. PT: Recolher e reabrir explicitamente após atualização.
  await summary.click();assert.equal(await history.evaluate(el=>el.open),false);await summary.click();await manual.getByText(/Aceita pelo transporte/).waitFor();
  await print.getByRole('button',{name:'Voltar ao pedido'}).click();await pcDetail.getByRole('button',{name:'Fechar detalhes'}).click();assert.equal((await lab.cashQa.inspectOrders())[0].manualPrintRequests.length,1);
  await runtime.close();await pcRow.getByRole('button',{name:'Detalhes do pedido #001'}).click();await pcDetail.getByRole('button',{name:'Reimpressão',exact:true}).click();
  await print.getByRole('checkbox',{name:/Via de produção/}).check({timeout:30000});await print.getByRole('textbox',{name:'Motivo da reimpressão'}).fill('QA tentativa incerta');await print.getByRole('button',{name:'Solicitar impressão',exact:true}).click();await print.getByText('Solicitação registrada. Acompanhe o estado no histórico.',{exact:true}).waitFor();
  // Wait for actual persistent queue row, not the outbox placeholder.
  const end=Date.now()+30000;while(!(await lab.printing.inspectPrintJobs()).some(j=>j.state==='pending')){assert.ok(Date.now()<end,'Tarefa pendente não materializada');await new Promise(r=>setTimeout(r,100));}
  assert.equal((await channel.injectQaOutcome('uncertain')).via,'kitchen');await print.getByRole('button',{name:'Recuperar — Via de produção',exact:true}).click({timeout:30000});
  await print.getByRole('radio',{name:'Não consegui confirmar'}).check();await print.getByRole('textbox',{name:'Observação obrigatória'}).fill('QA sem confirmação');await print.getByRole('button',{name:'Registrar conferência',exact:true}).click();await print.getByText('Conferência registrada. Nenhuma nova impressão solicitada.',{exact:true}).waitFor();
  await print.getByRole('button',{name:'Recuperar — Via de produção',exact:true}).click({timeout:30000});await print.getByRole('radio',{name:'Localizei a via impressa'}).check();await print.getByRole('textbox',{name:'Observação obrigatória'}).fill('QA via localizada em simulação');await print.getByRole('button',{name:'Registrar conferência',exact:true}).click();await print.getByText('Via localizada pelo operador',{exact:true}).waitFor({timeout:30000});
  const rows=await lab.printing.inspectPrintJobs();assert.equal(rows.length,4);assert.equal(rows.filter(j=>j.state==='uncertain'&&j.resolution?.decision==='found').length,1);const renewed=await channel.rotate();runtime=createRuntime({intervalMs:250});await runtime.connect(renewed.origin,renewed.activation);runtime.resume();assert.equal(runtime.snapshot().counts.resolved,1);assert.equal((await lab.cashQa.inspectOrders())[0].manualPrintRequests.length,4);assert.deepEqual(errors,[]);
});
