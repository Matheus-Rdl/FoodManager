/* ERP COMPANY — FOODMANAGER
 * @file tests/qaProductFixtures.test.js
 * @module QA
 * @layer Test
 * @description EN: Isolated product fixture contracts / PT: Contratos dos exemplos isolados
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @created 2026-12-21
 * @lastModified 2026-12-23
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.4.0 | Matheus Rodrigues | TEST | Combined menu fixture / Fixture conjunta de Cardápio
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Extra fixture contracts / Contratos de exemplos de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Product fixture isolation contracts / Contratos de isolamento dos exemplos de produtos
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {seedQaProducts,seedQaExtras,seedQaMenu} from '../integration/qaProductFixtures.js';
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

function menuMock(){
 const view={revision:72,rights:{read:true,enable:true,disable:true,extraEnable:true,extraDisable:true},rows:Array.from({length:56},(_,i)=>({id:'row'+i,kind:i<52?'product':'extra',active:true,availability:'pending'}))};let writes=0;
 const api={get:async path=>path.endsWith('/session')?scope:view,post:async(path,body)=>{assert.equal(body.revision,view.revision);const row=view.rows.find(r=>path.endsWith('/'+r.id+'/availability'));assert.ok(row);assert.equal(row.kind,body.kind);row.availability=body.availability;view.revision++;writes++;return view;}};
 return {view,api,writes:()=>writes};
}
test('32.2 • lab menu seeds only active items, distinct states and extra scope via API',async()=>{const m=menuMock();assert.equal(await seedQaMenu(m.api,scope),56);assert.equal(m.writes(),55);assert.equal(m.view.rows.filter(x=>x.availability==='available').length,53);assert.equal(m.view.rows.filter(x=>x.availability==='pending').length,1);assert.equal(m.view.rows.filter(x=>x.availability==='next').length,1);assert.equal(m.view.rows.filter(x=>x.availability==='manual').length,1);});
test('32.2 • lab menu rejects prior availability, foreign scope and changed authority before next write',async()=>{const m=menuMock();await assert.rejects(seedQaMenu(m.api,{...scope,unit:'commercial'}));m.view.rows[0].availability='available';await assert.rejects(seedQaMenu(m.api,scope));m.view.rows[0].availability='pending';m.view.rights.extraEnable=false;await assert.rejects(seedQaMenu(m.api,scope));assert.equal(m.writes(),0);m.view.rights.extraEnable=true;const original=m.api.get;m.api.get=async path=>path.endsWith('/session')&&m.writes()>0?{...scope,unit:'foreign'}:original(path);await assert.rejects(seedQaMenu(m.api,scope));assert.equal(m.writes(),1);});
 test('33.3 • combined lab also blocks one extra until next shift',async()=>{const m=menuMock();assert.equal(await seedQaMenu(m.api,scope,{includeExtraNext:true}),56);assert.equal(m.view.rows.filter(r=>r.availability==='next').length,2);assert.equal(m.view.rows.filter(r=>r.kind==='extra'&&r.availability==='next').length,1);assert.equal(m.writes(),55);});
