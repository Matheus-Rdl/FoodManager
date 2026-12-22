/* ERP COMPANY — FOODMANAGER
 * @file tests/qaProductFixtures.test.js
 * @module QA
 * @layer Test
 * @description EN: Isolated product fixture contracts / PT: Contratos dos exemplos isolados
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @version 0.2.0
 * @created 2026-12-21
 * @lastModified 2026-12-22
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Extra fixture contracts / Contratos de exemplos de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Product fixture isolation contracts / Contratos de isolamento dos exemplos de produtos
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {seedQaProducts,seedQaExtras} from '../integration/qaProductFixtures.js';
import {createLabApi} from '../integration/qaLabFixtures.js';
const scope={company:'alpha',unit:'lab_'+'a'.repeat(24),username:'owner_qa'};
function mock(){let state={revision:0,rights:{create:true,fillings:true,disable:true},rows:[],categories:[],fillings:[]};let writes=0;const api={get:async p=>p.endsWith('/session')?scope:state,post:async(p,b)=>{assert.equal(b.revision,state.revision);writes++;state.revision++;if(p.endsWith('/catalogs'))state.categories.push({...b.value,id:'c'+writes});else if(p.endsWith('/fillings'))state.fillings.push({...b.value,id:'f'+writes});else if(p.endsWith('/status'))state.rows.find(r=>p.includes('/'+r.id+'/')).active=b.active;else assert.fail('unexpected route');return state;},create:async(p,b)=>{assert.equal(p,'/api/v1/products');assert.equal(b.revision,state.revision);writes++;state.revision++;assert.ok(!Object.hasOwn(b.value,'code'));state.rows.push({...b.value,id:'p'+writes,active:true,availability:'pending'});return state;}};return {api,state,writes:()=>writes};}
test('53 examples via API only, exact revision, all pending sale, no extras',async()=>{const m=mock();assert.equal(await seedQaProducts(m.api,scope),53);assert.equal(m.state.categories.length,3);assert.equal(m.state.fillings.length,11);assert.equal(m.state.rows.filter(p=>p.kind==='beverage').length,4);assert.equal(m.state.rows.filter(p=>!p.active).length,1);assert.equal(m.state.rows[0].name,'Carne QA');assert.equal(m.writes(),68);});
test('non-lab, wrong session, non-empty snapshot or missing rights prevents seeding',async()=>{const m=mock();await assert.rejects(seedQaProducts(m.api,{...scope,unit:'commercial'}));m.state.rows.push({});await assert.rejects(seedQaProducts(m.api,scope));m.state.rows=[];m.state.rights.create=false;await assert.rejects(seedQaProducts(m.api,scope));await assert.rejects(seedQaProducts(m.api,{...scope,username:'foreign'}));assert.equal(m.writes(),0);});
test('scope change during fixture is detected before next write',async()=>{const m=mock();const original=m.api.get;m.api.get=async p=>p.endsWith('/session')&&m.writes()>0?{...scope,unit:'other'}:original(p);await assert.rejects(seedQaProducts(m.api,scope));assert.equal(m.writes(),1);});
test('lab creation expects 201 and does not accept redirect',async()=>{const calls=[];const api=createLabApi({fetch:async(url,opts)=>{calls.push([url,opts]);return {status:()=>201,json:async()=>({success:true,data:{ok:true}}),dispose:async()=>{}}}},'http://127.0.0.1:45678');assert.deepEqual(await api.create('/api/v1/products',{}),{ok:true});assert.equal(calls[0][1].maxRedirects,0);});

function extraMock(){const rights={read:true,create:true};const products={revision:68,rights:{extraRead:true},rows:Array.from({length:53},(_,i)=>({code:i+1,availability:'pending'}))};const view={revision:68,rights,rows:[]};let writes=0;return {view,products,get writes(){return writes},api:{get:async path=>path.endsWith('/session')?scope:path.endsWith('/extras')?view:products,create:async(path,b)=>{assert.equal(path,'/api/v1/products/extras');assert.equal(b.revision,view.revision);assert.deepEqual(Object.keys(b.value).sort(),['description','name','priceCents']);writes++;view.revision++;view.rows.push({...b.value,code:53+writes,active:true,availability:'pending'});return view;}}};}
test('31.3 • four extras only via API after 53 products, codes 54–57',async()=>{const m=extraMock();assert.equal(await seedQaExtras(m.api,scope),4);assert.equal(m.writes,4);assert.deepEqual(m.view.rows.map(r=>r.code),[54,55,56,57]);assert.ok(m.view.rows.every(r=>r.priceCents===600));});
test('31.3 • extra seed blocks wrong scope, nonempty catalog and lost authority',async()=>{const m=extraMock();await assert.rejects(seedQaExtras(m.api,{...scope,unit:'real'}));m.view.rows.push({});await assert.rejects(seedQaExtras(m.api,scope));m.view.rows=[];m.view.rights.create=false;await assert.rejects(seedQaExtras(m.api,scope));assert.equal(m.writes,0);});
