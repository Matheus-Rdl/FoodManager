/* ERP COMPANY — FOODMANAGER
 * @file tests/productsIntegrated.test.mjs
 * @module Products
 * @layer Test
 * @description EN: Integrated product contracts / PT: Contratos de produtos integrados
 * @author Matheus Rodrigues
 * @modifiedBy Matheus Rodrigues
 * @version 0.5.0
 * @created 2026-12-21
 * @lastModified 2026-12-23
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-23 | 0.5.0 | Matheus Rodrigues | TEST | Real shift restoration notice / Aviso de restauração real por expediente
 * @history 2026-12-22 | 0.4.0 | Matheus Rodrigues | TEST | Operational menu scenarios and fixtures / Cenários e exemplos do cardápio operacional
 * @history 2026-12-22 | 0.3.0 | Matheus Rodrigues | TEST | Price confirmation and persistence scenarios / Cenários de confirmação e persistência de preços
 * @history 2026-12-22 | 0.2.0 | Matheus Rodrigues | TEST | Extra UI contract tests / Testes de contratos da interface de acréscimos
 * @history 2026-12-21 | 0.1.0 | Matheus Rodrigues | INIT | Integrated product contracts / Contratos integrados de produtos
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createProductsApi,createExtrasApi,validateSnapshot,validateExtrasSnapshot,productError,validateMenuSnapshot,createMenuApi} from '../src/features/products/productsApi.js'
import {displayRows,listProducts,productDraft,productValue,extraDraft,extraValue,menuDestinations,menuTabs} from '../src/features/products/integratedModel.js'
const id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0')
const snapshot=()=>({revision:8,rights:{read:true,create:true,edit:true,classify:true,disable:true,enable:true,fillings:true,price:true},categories:[{id:id(1),name:'Refeições',parentId:'',active:true},{id:id(2),name:'Subcategoria',parentId:id(1),active:true},{id:id(3),name:'Bebidas',parentId:'',active:true}],fillings:[{id:id(4),name:'Carne',active:true}],rows:[{id:id(5),code:100,name:'Pastel',description:'',kind:'prepared',categoryId:id(1),subcategoryId:id(2),fillingId:id(4),beverage:null,priceCents:1400,active:true,availability:'pending',revision:1}]})
const draft=()=>({...productDraft(),categoryId:id(1),name:'Pastel QA',price:'14,50',fillingId:id(4)})
test('snapshot requires explicit rights, identity and pending availability',()=>{assert.equal(validateSnapshot(snapshot()).revision,8);for(const change of [s=>delete s.rights.price,s=>delete s.rights.edit,s=>s.rights.read=false,s=>s.rows[0].code=0,s=>s.rows[0].availability='invalid',s=>s.rows.push({...s.rows[0],id:id(8)}),s=>s.rows[0].priceCents=0.1]){const s=snapshot();change(s);assert.throws(()=>validateSnapshot(s))}})
test('display joins IDs and filters by identity, not labels',()=>{const s=snapshot();s.categories.push({id:id(7),name:'Refeições',active:true,parentId:''});const rows=displayRows(s);assert.equal(rows[0].category,'Refeições');assert.equal(rows[0].subcategory,'Subcategoria');assert.equal(listProducts(rows,{category:id(7)}).length,0);assert.equal(listProducts(rows,{category:id(1),filling:id(4),search:'100'}).length,1)})
test('create sends exact commercial fields and cents; no code, scope or revision inside value',()=>{const v=productValue({...draft(),id:id(8),code:1,company:'foreign'},snapshot());assert.deepEqual(Object.keys(v).sort(),['name','description','categoryId','subcategoryId','fillingId','kind','beverage','priceCents'].sort());assert.equal(v.priceCents,1450)})
test('beverage independent from category name; no stale filling',()=>{const d={...draft(),kind:'beverage',brand:'Marca QA',flavor:'Uva',volume:'350 ml'};assert.throws(()=>productValue(d,snapshot()));d.fillingId='';assert.deepEqual(productValue(d,snapshot()).beverage,{brand:'Marca QA',flavor:'Uva',volume:'350 ml'});assert.equal(productValue({...draft(),categoryId:id(3)},snapshot()).kind,'prepared')})
test('inactive category, invalid child and inactive filling fail closed',()=>{const s=snapshot();s.fillings[0].active=false;assert.throws(()=>productValue(draft(),s));assert.throws(()=>productValue({...draft(),categoryId:id(3),subcategoryId:id(2),fillingId:''},s));s.categories[0].active=false;assert.throws(()=>productValue({...draft(),fillingId:''},s))})
test('edit does not send price, code or identity',()=>{const s=snapshot(),p=s.rows[0];s.rights.price=false;const value=productValue({...productDraft(p),name:'Novo',price:'99,00',code:8},s,p);assert.equal(value.name,'Novo');assert.equal(Object.hasOwn(value,'priceCents'),false);assert.equal(Object.hasOwn(value,'code'),false)})
test('distinct edit and classification rights are enforced; no no-op',()=>{const s=snapshot(),p=s.rows[0],d=productDraft(p);assert.throws(()=>productValue(d,s,p));s.rights.classify=false;assert.throws(()=>productValue({...d,subcategoryId:''},s,p));assert.equal(productValue({...d,name:'Outro'},s,p).name,'Outro');s.rights.edit=false;s.rights.classify=true;assert.throws(()=>productValue({...d,name:'Outro'},s,p));assert.equal(productValue({...d,subcategoryId:''},s,p).subcategoryId,null)})
test('API uses exact paths, methods, payload and same-origin credentials',async()=>{const calls=[],api=createProductsApi(async(url,opts)=>{calls.push([url,opts]);return {status:opts.method==='POST'&&url.endsWith('/products')?201:200,json:async()=>({success:true,data:snapshot()})}});await api.read();const v=productValue(draft(),snapshot());await api.create(8,v);await api.edit(id(5),8,{name:'x'});await api.status(id(5),9,false);await api.filling(null,10,{name:'Queijo',active:true});assert.deepEqual(calls.map(([url,o])=>[url,o.method]),[['/api/v1/products','GET'],['/api/v1/products','POST'],['/api/v1/products/'+id(5),'PATCH'],['/api/v1/products/'+id(5)+'/status','POST'],['/api/v1/products/fillings','POST']]);for(const [,o] of calls){assert.equal(o.credentials,'same-origin');assert.equal(o.mode,'same-origin');assert.equal(o.redirect,'error');assert.equal(o.cache,'no-store');assert.ok(o.signal)}assert.deepEqual(JSON.parse(calls[1][1].body),{revision:8,value:v});assert.throws(()=>api.edit('../invalid',8,{}));assert.equal(calls.length,5)})
test('conflicts, denial, malformed payload and uncertain writes never retry',async()=>{for(const status of [401,403,409,422,503]){let n=0;const api=createProductsApi(async()=>{n++;return {status}});await assert.rejects(api.create(0,{}),e=>e.status===status);assert.equal(n,1)}let n=0;const api=createProductsApi(async()=>{n++;throw Error('network')});await assert.rejects(api.create(0,{}));assert.equal(n,1);assert.match(productError({},true),/confira se a operação/);await assert.rejects(createProductsApi(async()=>({status:200,json:async()=>({success:true,data:{}})})).read())})
test('integrated component contains no preview fallback or role selector; shared menu and normal route',()=>{const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');const ui=read('../src/features/products/ProductsIntegrated.jsx'),router=read('../src/routes/router.jsx'),auth=read('../src/features/auth/context/AuthContext.jsx');assert.doesNotMatch(ui,/initialPreview|applyPreview|Perfil simulado|localStorage|sessionStorage/);assert.match(ui,/ProductPresentation/);assert.match(ui,/setSnapshot\(null\)/);assert.match(ui,/inFlight\.current/);assert.match(router,/ProductsIntegrated\.jsx/);assert.match(router,/MODE === 'qa-products'/);assert.match(auth,/key=\{JSON.stringify\(\[session.company, session.unit, session.operator\]\)\}/)})

const extras=()=>({revision:8,rights:{read:true,create:true,edit:true,disable:true,enable:true,price:true},rows:[{id:id(6),code:54,name:'Queijo QA',description:'',priceCents:600,active:true,availability:'pending',saleUnit:'unit',revision:1}]});
test('31.3 • independent snapshot validates rights and pending availability',()=>{assert.equal(validateExtrasSnapshot(extras()).rows[0].code,54);for(const change of [s=>delete s.rights.price,s=>delete s.rights.edit,s=>s.rights.read=false,s=>s.rows[0].availability='invalid',s=>s.rows.push({...s.rows[0],id:id(7)}),s=>s.rows[0].priceCents=0]){const s=extras();change(s);assert.throws(()=>validateExtrasSnapshot(s))}assert.throws(()=>validateExtrasSnapshot(snapshot()))});
test('31.3 • draft omits scope, code and existing price',()=>{const s=extras(),p=s.rows[0];assert.deepEqual(extraValue({...extraDraft(),name:'Queijo',price:'6,50',code:1},s),{name:'Queijo',description:'',priceCents:650});s.rights.price=false;assert.deepEqual(extraValue({...extraDraft(p),name:'Outro',price:'99,99'},s,p),{name:'Outro',description:''});assert.throws(()=>extraValue(extraDraft(p),s,p));s.rights.edit=false;assert.throws(()=>extraValue({...extraDraft(p),name:'Novo'},s,p))});
test('31.3 • extra API uses distinct exact paths and no retries',async()=>{const calls=[],api=createExtrasApi(async(url,opts)=>{calls.push([url,opts]);return {status:opts.method==='POST'&&url.endsWith('/extras')?201:200,json:async()=>({success:true,data:extras()})}});await api.read();await api.create(8,{name:'Novo',description:'',priceCents:600});await api.edit(id(6),9,{name:'Outro',description:''});await api.status(id(6),10,false);assert.deepEqual(calls.map(([u,o])=>[u,o.method]),[['/api/v1/products/extras','GET'],['/api/v1/products/extras','POST'],['/api/v1/products/extras/'+id(6),'PATCH'],['/api/v1/products/extras/'+id(6)+'/status','POST']]);for(const [,o] of calls)assert.equal(o.credentials,'same-origin');let n=0;await assert.rejects(createExtrasApi(async()=>{n++;return{status:409}}).create(0,{}),{status:409});assert.equal(n,1)});
test('31.3 • shared filtering and tab invalidation, no commercial simulation',()=>{const rows=extras().rows;assert.equal(listProducts(rows,{search:'queijo'}).length,1);assert.equal(listProducts(rows,{status:'inactive'}).length,0);const ui=readFileSync(new URL('../src/features/products/ProductsIntegrated.jsx',import.meta.url),'utf8');assert.match(ui,/current.current\?\.abort\(\);inFlight.current=true;setSnapshot\(null\)/);assert.match(ui,/tabs.includes\(id\)/);assert.match(ui,/menuApi/)});


test('32.1 • price-only and combined product payloads; independent rights',()=>{
  const s=snapshot(),p=s.rows[0],d=productDraft(p),priceChange={previousCents:1400,newCents:1600};
  assert.deepEqual(productValue({...d,price:'16,00'},s,p),{priceChange});
  assert.equal(productValue({...d,name:'Novo',price:'16'},s,p).priceChange.newCents,1600);
  s.rights.edit=false;s.rights.classify=false;s.categories[0].active=false;
  assert.deepEqual(productValue({...d,price:'16'},s,p),{priceChange});
  s.categories[0].active=true;assert.throws(()=>productValue({...d,name:'Novo',price:'16'},s,p));
  for(const price of ['0','-1','1,001','abc'])assert.throws(()=>productValue({...d,price},s,p));
  s.rights.price=false;assert.throws(()=>productValue({...d,price:'16'},s,p));
});
test('32.1 • extra price-only right, mixed edit and invalid amounts',()=>{
  const s=extras(),p=s.rows[0],d=extraDraft(p),priceChange={previousCents:600,newCents:750};
  assert.deepEqual(extraValue({...d,price:'7,50'},s,p),{priceChange});
  assert.deepEqual(extraValue({...d,name:'Novo',price:'7,50'},s,p),{name:'Novo',description:'',priceChange});
  s.rights.edit=false;assert.deepEqual(extraValue({...d,price:'7,50'},s,p),{priceChange});
  assert.throws(()=>extraValue({...d,name:'Novo',price:'7,50'},s,p));assert.throws(()=>extraValue({...d,price:'0'},s,p));
});
test('32.1 • confirmed payload uses existing PATCH, no retries',async()=>{
  const calls=[],s=snapshot(),api=createProductsApi(async(url,opts)=>{calls.push([url,opts]);return{status:200,json:async()=>({success:true,data:s})}});
  const v=productValue({...productDraft(s.rows[0]),price:'16'},s,s.rows[0]);await api.edit(id(5),8,v);
  assert.deepEqual(JSON.parse(calls[0][1].body),{revision:8,value:{priceChange:{previousCents:1400,newCents:1600}}});assert.equal(calls[0][1].method,'PATCH');assert.equal(calls.length,1);
});

const menuSnapshot=()=>({revision:8,rights:{read:true,disable:true,enable:true,extraDisable:false,extraEnable:false},rows:[{id:id(5),code:1,name:'Carne QA',priceCents:1400,kind:'product',productKind:'prepared',active:true,availability:'pending',category:'Salgados',subcategory:'',filling:'Carne',brand:'',flavor:'',volume:''},{id:id(6),code:2,name:'Queijo QA',priceCents:600,kind:'extra',productKind:null,active:true,availability:'available',category:'',subcategory:'',filling:'',brand:'',flavor:'',volume:''}]});
test('32.2 • menu states valid, no inactive or missing rights in operational projection',()=>{
 const s=menuSnapshot();assert.equal(validateMenuSnapshot(s).rows.length,2);
 for(const availability of ['pending','available','next','manual']){s.rows[0].availability=availability;assert.equal(validateMenuSnapshot(s).rows[0].availability,availability);const a=snapshot();a.rows[0].availability=availability;assert.equal(validateSnapshot(a).rows[0].availability,availability);}
 for(const change of [x=>delete x.rights.extraDisable,x=>x.rows[0].active=false,x=>x.rows[0].availability='unknown',x=>x.rows[0].code=2]){const x=menuSnapshot();change(x);assert.throws(()=>validateMenuSnapshot(x));}
});
test('32.2 • operational destinations and tab capabilities do not imply administration',()=>{
 const s=menuSnapshot();assert.deepEqual(menuTabs(['products','products-menu']),['menu']);assert.deepEqual(menuTabs(['products','products-admin','products-menu','products-extras']),['products','menu','extras']);assert.deepEqual(menuTabs(['products']),[]);
 assert.deepEqual(menuDestinations(s.rows[0],s.rights),['available','next','manual']);assert.deepEqual(menuDestinations(s.rows[1],s.rights),[]);
 s.rights.enable=false;assert.deepEqual(menuDestinations(s.rows[0],s.rights),['next','manual']);
});
test('32.2 • menu API exact payload and no retry',async()=>{
 const calls=[],api=createMenuApi(async(url,opts)=>{calls.push([url,opts]);return {status:200,json:async()=>({success:true,data:menuSnapshot()})}});
 await api.read();await api.availability(id(5),8,'product','next');assert.deepEqual(calls.map(([u,o])=>[u,o.method]),[['/api/v1/products/menu','GET'],['/api/v1/products/menu/'+id(5)+'/availability','POST']]);
 assert.deepEqual(JSON.parse(calls[1][1].body),{revision:8,kind:'product',availability:'next'});assert.equal(calls[1][1].credentials,'same-origin');
 assert.throws(()=>api.availability(id(5),8,'product','pending'));let n=0;await assert.rejects(createMenuApi(async()=>{n++;return {status:409}}).availability(id(5),8,'product','next'),{status:409});assert.equal(n,1);
});
 test('33.3 • cardápio describes real shift restoration and distinguishes future PDV',()=>{const ui=readFileSync(new URL('../src/features/products/ProductsIntegrated.jsx',import.meta.url),'utf8');assert.match(ui,/liberados na abertura de um novo Caixa/);assert.match(ui,/bloqueio de venda no PDV será integrado em etapa posterior/);assert.doesNotMatch(ui,/Retorno automático por expediente e bloqueio de venda dependem do Caixa/);});
