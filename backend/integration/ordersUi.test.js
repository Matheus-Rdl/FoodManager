/* ERP COMPANY — FOODMANAGER
 * @file integration/ordersUi.test.js
 * @module Pedidos
 * @layer Tests
 * @description EN: Orders standalone React browser QA / PT: QA do frontend React de pedidos
 * @author Matheus Rodrigues
 * @created 2026-12-27
 * @lastModified 2026-12-27
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.4
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-27 | 0.1.4 | Matheus Rodrigues | FEAT | Unified QA and order editing / QA unificado e edição de pedidos
 * @history 2026-12-27 | 0.1.2 | Matheus Rodrigues | TEST | Metric and filter panel regression / Regressão dos indicadores e filtros
 * @history 2026-12-27 | 0.1.1 | Matheus Rodrigues | TEST | Verify columns and distinct views / Conferir colunas e modos distintos
 * @history 2026-12-27 | 0.1.0 | Matheus Rodrigues | TEST | Responsive Orders QA / QA responsivo de Pedidos
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {chromium} from 'playwright'
import {createTabletServer,loadAssets} from './pdvTabletLab.js'
test('36.1 React Orders: navigation, filters, edit, responsive layout and 50 orders',{timeout:180000},async t=>{
 const root=await mkdtemp(join(tmpdir(),'fm-orders-ui-'));let server,browser
 t.after(async()=>{try{await browser?.close()}finally{if(server){server.close();server.closeAllConnections()}await rm(root,{recursive:true,force:true})}})
 const frontend=fileURLToPath(new URL('../../frontend/',import.meta.url)),build=spawnSync(process.execPath,[join(frontend,'node_modules','vite','bin','vite.js'),'build','--config','vite.tablet.config.mjs','--mode','qa-pdv-tablet','--outDir',root],{cwd:frontend,stdio:'inherit',timeout:90000});assert.equal(build.status,0)
 server=createTabletServer({host:'127.0.0.1',tablet:'127.0.0.2',port:0},await loadAssets(root));await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)})
 const url=`http://127.0.0.1:${server.address().port}/`;browser=await chromium.launch();const page=await browser.newPage({viewport:{width:1366,height:768}}),errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(url)||r.url().includes('/api/'))requests.push(r.url())})
 await page.addInitScript(()=>Object.defineProperty(document,'fullscreenEnabled',{configurable:true,value:false}));await page.goto(url+'#qa-legacy-orders')
 const pdv=page.getByRole('region',{name:'PDV — laboratório QA'}),center=page.getByRole('region',{name:'Central de Pedidos'});await pdv.getByRole('button',{name:'Tela cheia',exact:true}).click();await pdv.getByRole('button',{name:'Pedidos 6',exact:true}).click();await center.waitFor();assert.ok(await pdv.getByRole('button',{name:'Sair da tela cheia'}).isVisible())
 const results=center.locator('.fm-orders-results'),cards=results.locator('.fm-order');assert.equal(await cards.count(),6)
 // Indicators are their own navigation: no redundant chips or clear button.
 await center.getByRole('button',{name:/Prontos/}).click();assert.equal(await cards.count(),2);assert.equal(await center.locator('.fm-orders-chips').count(),0)
 await center.getByRole('button',{name:/Ativos/}).click();assert.equal(await cards.count(),6)
 await center.getByRole('button',{name:'+ Filtrar',exact:true}).click();const panel=center.getByRole('region',{name:'Filtros adicionais'});await panel.getByRole('button',{name:'Salão',exact:true}).click();await panel.getByRole('button',{name:'Aguardando preparo',exact:true}).click();await panel.getByRole('button',{name:'Pago',exact:true}).click();assert.equal(await cards.count(),1)
 await center.getByRole('button',{name:/Fila e preparo/}).click();assert.equal(await cards.count(),1);assert.equal(await center.getByRole('button',{name:'Indicador ×',exact:true}).count(),0)
 for(const [width,height] of [[1366,768],[1024,768],[800,1280],[600,900],[520,820],[390,844],[844,390]]){
  await page.setViewportSize({width,height});const shape=await panel.evaluate(el=>{const r=el.getBoundingClientRect();return {height:r.height,overflow:el.scrollWidth>el.clientWidth+1,clipped:[...el.querySelectorAll('button')].some(b=>b.scrollWidth>b.clientWidth+1)}});assert.ok(shape.height>0,`${width}: painel acessível`);assert.equal(shape.overflow,false);assert.equal(shape.clipped,false)
  const last=panel.getByRole('button',{name:'Pendente',exact:true});await last.scrollIntoViewIfNeeded();await last.click();assert.equal(await last.getAttribute('aria-pressed'),'true');await panel.getByRole('button',{name:'Pago',exact:true}).click();assert.equal(await cards.count(),1)
 }
 await page.setViewportSize({width:1366,height:768});await center.getByRole('button',{name:'Limpar filtros',exact:true}).click();assert.equal(await cards.count(),3);assert.equal(await center.locator('.fm-orders-chips').count(),0);assert.equal(await center.getByRole('button',{name:/Fila e preparo/}).getAttribute('aria-pressed'),'true');await center.getByRole('button',{name:/Ativos/}).click();assert.equal(await cards.count(),6);await center.getByRole('button',{name:'Fechar filtros',exact:true}).click()
 await center.getByRole('button',{name:'Detalhes do pedido #042'}).click();await page.getByRole('button',{name:'Editar pedido'}).click();const edit=pdv.getByRole('region',{name:'Editando #042'});await edit.waitFor();assert.ok(await center.isVisible());await edit.getByRole('spinbutton').fill('2');await edit.getByLabel('Justificativa').fill('QA');page.once('dialog',d=>void d.accept());await edit.getByRole('button',{name:'Salvar alteração fictícia'}).click();await center.waitFor();assert.match(await page.getByRole('dialog',{name:'Pedido #042'}).innerText(),/2 ×/);await page.getByRole('button',{name:'Fechar detalhes'}).click()
 for(let i=0;i<44;i++)await center.getByRole('button',{name:'+ Simular chegada'}).click();assert.equal(await cards.count(),50)
 for(const [width,height] of [[1920,1080],[1366,768],[1024,768],[800,1280],[600,900],[520,820],[390,844]]){
  await page.setViewportSize({width,height});let cardsHeight,compactHeight
  for(const mode of ['cards','list','compact']){
   await center.getByLabel('Visualização').selectOption(mode)
   const layout=await results.evaluate(el=>{
    const items=[...el.querySelectorAll('.fm-order')],first=items[0],head=first.querySelector('.fm-order-top'),meta=first.querySelector('.fm-order-meta'),visible=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=='hidden';
    return {width:el.closest('.fm-orders').clientWidth,columns:items.filter(x=>Math.abs(x.getBoundingClientRect().top-first.getBoundingClientRect().top)<1).length,height:first.getBoundingClientRect().height,overflow:el.scrollWidth>el.clientWidth+1,scroll:el.scrollHeight>el.clientHeight,clipped:items.some(x=>x.scrollHeight>x.clientHeight+2||x.scrollWidth>x.clientWidth+2),qty:visible(first.querySelector('.fm-order-card-count')),total:visible(first.querySelector('.fm-order-bottom strong')),sameRow:Math.abs(head.getBoundingClientRect().top-meta.getBoundingClientRect().top)<3||head.getBoundingClientRect().bottom>meta.getBoundingClientRect().top+1}
   })
   const expected=mode==='list'?1:width>=601&&width<=900&&height>width&&layout.width>=470?2:width>=901&&width<=1100&&width>height&&layout.width>=740?3:layout.width>=1450?5:layout.width>=1000?4:layout.width>=740?3:layout.width>=470?2:1
   assert.equal(layout.columns,expected,`${width} ${mode}: colunas em ${layout.width}px`);assert.equal(layout.overflow,false,`${width} ${mode}`);assert.equal(layout.clipped,false,`${width} ${mode}`);assert.equal(layout.scroll,true)
   assert.equal(layout.qty,mode==='cards');assert.equal(layout.total,mode!=='compact')
   if(mode==='cards')cardsHeight=layout.height;if(mode==='compact')compactHeight=layout.height
   await cards.last().scrollIntoViewIfNeeded();assert.ok(await cards.last().getByRole('button',{name:/Detalhes do pedido/}).isVisible())
   if(mode==='list'){assert.equal(await cards.first().locator('.fm-order-items').isVisible(),layout.width>900);assert.equal(layout.sameRow,layout.width>420)}
  }
  assert.ok(compactHeight<cardsHeight,`${width}: compacto deve ocupar menos altura que cards`)
 }
 await pdv.getByRole('button',{name:'PDV',exact:true}).click();assert.ok(await pdv.getByRole('button',{name:'Sair da tela cheia'}).isVisible());await pdv.getByRole('button',{name:'Pedidos 50',exact:true}).click();assert.equal(await cards.count(),50);assert.deepEqual(errors,[]);assert.deepEqual(requests,[])
})
