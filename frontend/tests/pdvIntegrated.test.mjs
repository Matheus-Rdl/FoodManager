/* ERP COMPANY — FOODMANAGER
 * @file tests/pdvIntegrated.test.mjs
 * @module PDV
 * @layer Tests
 * @description EN: Integrated catalog contracts / PT: Contratos do catálogo integrado
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.1 | Matheus Rodrigues | TEST | Integrated cart boundary / Fronteira do carrinho integrado
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | TEST | Read-only integration and scope / Integração somente leitura e escopo
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {runInNewContext} from 'node:vm'
import {createPdvCatalogApi,operationalCatalog,samePdvScope,catalogError} from '../src/features/pdv/pdvCatalogApi.js'
import {groupProducts,filterProducts,contextualFilter} from '../src/features/pdv/catalogModel.js'
const row=(code,fields={})=>({id:randomUUID(),code,name:'Item '+code,priceCents:1234,active:true,availability:'available',kind:'product',productKind:'prepared',category:'Personalizados',subcategory:'',filling:'Queijo',brand:'',flavor:'',volume:'',...fields})
const snapshot=rows=>({revision:3,rights:{read:true,disable:false,enable:false,extraDisable:false,extraEnable:false},rows})
const ok=data=>({status:200,json:async()=>({success:true,data})})
test('34.2 • projection preserves cents, IDs and unavailable products; extras separate',()=>{const rows=[row(1,{availability:'pending'}),row(2,{kind:'extra',productKind:null}),row(3,{availability:'manual'})];const result=operationalCatalog(snapshot(rows));assert.deepEqual(result.products,[rows[0],rows[2]]);assert.deepEqual(result.extras,[rows[1]]);assert.equal(result.revision,3);assert.equal(result.rights,undefined)})
test('34.2 • malformed projection fails closed, not an empty or fake catalog',()=>{const a=row(1);for(const r of [[{...a,priceCents:1.5}],[{...a,active:false}],[{...a,kind:'unknown'}],[{...a,availability:'bad'}],[a,{...a,code:2}],[a,row(1)]])assert.throws(()=>operationalCatalog(snapshot(r)));assert.throws(()=>operationalCatalog({...snapshot([]),rights:{}}))})
test('34.2 • explicit product kind and dynamic categories, accent search, codes and exact grouping',()=>{const a=row(1,{category:'Bebidas',name:'Pão',filling:'Queijo'}),b=row(2,{productKind:'beverage',category:'Diversos',brand:'Marca A',filling:''}),c=row(3,{category:'Diversos',filling:'Carne',availability:'next'});const rows=[a,b,c];assert.equal(filterProducts(rows,{query:'pao'})[0],a);assert.deepEqual(filterProducts(rows,{query:'02'}),[b]);assert.equal(contextualFilter([a]).label,'Recheio');assert.equal(contextualFilter([b]).label,'Marca');assert.equal(contextualFilter([b,c]).label,'Marca / Recheio');assert.equal(groupProducts(rows).flatMap(g=>g.details.flatMap(d=>d.rows)).length,3);assert.deepEqual(filterProducts(rows,{category:'Diversos',detail:'Carne'}),[c])})
test('34.2 • API makes only authorized same-origin GET after open and never retries',async()=>{const calls=[],api=createPdvCatalogApi(async(...args)=>{calls.push(args);return ok(snapshot([]))});assert.deepEqual(Object.keys(api),['read']);for(const status of ['closed','checking',null])assert.equal(await api.read({status}),null);assert.equal(calls.length,0);assert.deepEqual(await api.read({status:'open'}),{revision:3,products:[],extras:[]});const [[path,o]]=calls;assert.equal(path,'/api/v1/products/menu');assert.equal(o.method,'GET');assert.equal(o.credentials,'same-origin');assert.equal(o.cache,'no-store');assert.equal(o.redirect,'error');assert.equal(o.body,undefined);for(const status of [401,403,503]){let count=0;await assert.rejects(createPdvCatalogApi(async()=>{count++;return {status}}).read({status:'open'}),{status});assert.equal(count,1)}})
test('34.2 • cancelled reads cannot return a projection',async()=>{const abort=new AbortController();let calls=0;const api=createPdvCatalogApi(async()=>{calls++;abort.abort();return ok(snapshot([]))});await assert.rejects(api.read({status:'open'},abort.signal),{name:'AbortError'});await assert.rejects(api.read({status:'open'},abort.signal),{name:'AbortError'});assert.equal(calls,1)})
test('34.2 • exact authenticated scope, including unit and company; denial distinct from expiry',()=>{const scope={company:'alpha',unit:'u',operator:'owner'};assert.ok(samePdvScope(scope,{...scope}));for(const key of Object.keys(scope))assert.equal(samePdvScope(scope,{...scope,[key]:'other'}),false);assert.equal(samePdvScope({},{}),false);assert.equal(samePdvScope(scope,null),false);assert.match(catalogError({status:403}),/não autorizado/);assert.match(catalogError({status:401}),/Sessão encerrada/)})
test('34.2 • integrated graph does not import simulation or persist draft',()=>{const root='../src/features/';const read=p=>readFileSync(new URL(root+p,import.meta.url),'utf8');const ui=['pdv/PdvIntegrated.jsx','pdv/PdvCatalog.jsx','pdv/catalogModel.js','pdv/pdvCatalogApi.js','pdv/PdvSheet.jsx','pdv/PdvCartPresentation.jsx','pdv/cartApi.js','pdv/cartController.js','cash/CashIntegrated.jsx'].map(read).join('\n');assert.doesNotMatch(ui,/from ['"][^'"]*(previewModel|PdvPreview|PdvPresentation)|localStorage|sessionStorage|indexedDB|window\.print/);assert.match(read('pdv/PdvIntegrated.jsx'),/readOnly:false/);assert.match(read('pdv/PdvIntegrated.jsx'),/controller.command/);assert.match(read('pdv/PdvIntegrated.jsx'),/blocked:blocked\|\|!d/);assert.match(read('pdv/PdvIntegrated.jsx'),/<button disabled className="pdv-primary">Finalização bloqueada/);assert.match(read('cash/CashIntegrated.jsx'),/samePdvScope\(scope,session\)/);assert.match(read('cash/CashIntegrated.jsx'),/setCatalog\(null\)/)})

// EN: Execute the actual controller function with test transports and observable state sinks.
// PT: Executar a função real do controlador com transportes de teste e estados observáveis.
function controller({cash,menu,session,scope={company:'alpha',unit:'u',operator:'owner'}}){
  const src=readFileSync(new URL('../src/features/cash/CashIntegrated.jsx',import.meta.url),'utf8')
  const code=src.slice(src.indexOf('  async function operate('),src.indexOf('  const refresh='))
  const state={},calls=[],running={current:null},live={current:true},uncertain={current:false};const next={status:'open',operator:scope.operator,rights:{},detail:null}
  const env={scope,AbortController,navigator:{onLine:true},running,live,uncertain,snapshot:null,samePdvScope,catalogError,lock:value=>{state.lock=value},api:{read:async()=>{calls.push('cash');return cash?cash():next}},catalogApi:{read:async()=>{calls.push('menu');return menu?menu():{revision:1,products:[],extras:[]}}},sessionApi:{read:async()=>{calls.push('session');return session?session():{...scope,pages:['sales']}}}}
  for(const key of ['Busy','Snapshot','Catalog','Dialog','Checked','MenuError','Error'])env['set'+key]=v=>{state[key]=typeof v==='function'?v(state[key]):v}
  return {state,calls,running,operate:runInNewContext(`(${code.trim()})`,env)}
}
test('34.2 • controller publishes only after scope confirmation and clears unauthorized menu',async()=>{
  const a=controller({});await a.operate();assert.deepEqual(a.calls,['cash','menu','session']);assert.equal(a.state.Snapshot.status,'open');assert.equal(a.state.Catalog.revision,1)
  const denied=controller({menu:()=>{throw Object.assign(new Error(),{status:403})}});await denied.operate();assert.equal(denied.state.Catalog,null);assert.equal(denied.state.Snapshot.status,'open');assert.match(denied.state.MenuError,/não autorizado/)
  const wrong=controller({session:()=>({company:'alpha',unit:'other',operator:'owner',pages:['sales']})});await wrong.operate();assert.equal(wrong.state.Catalog,null);assert.equal(wrong.state.Snapshot,null);assert.equal(wrong.state.lock,true)
  const revoked=controller({session:()=>({company:'alpha',unit:'u',operator:'owner',pages:['overview']})});await revoked.operate();assert.equal(revoked.state.Catalog,null);assert.equal(revoked.state.Snapshot,null)
  const closed=controller({cash:()=>({status:'closed',operator:'owner',rights:{},detail:null})});await closed.operate();assert.deepEqual(closed.calls,['cash','session']);assert.equal(closed.state.Catalog,null)
})
test('34.2 • controller suppresses concurrent or aborted response and handles expiry',async()=>{
  let resolve;const pending=new Promise(r=>{resolve=r});const a=controller({menu:()=>pending});const first=a.operate();await Promise.resolve();await a.operate();assert.deepEqual(a.calls,['cash','menu']);a.running.current.abort();resolve({revision:2});await first;assert.equal(a.state.Catalog,undefined);assert.equal(a.state.Snapshot,undefined)
  const expired=controller({menu:()=>{throw Object.assign(new Error(),{status:401})}});await expired.operate();assert.equal(expired.state.Catalog,null);assert.equal(expired.state.lock,true)
})
