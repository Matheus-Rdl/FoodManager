/* ERP COMPANY — FOODMANAGER
 * @file tests/productsPreview.test.mjs
 * @module Products
 * @layer Test
 * @description EN: Visual QA domain contracts / PT: Contratos de domínio do QA visual
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.1
 * @status Experimental
 * @scope QA only
 * @erpCore Specific
 * @history 2026-12-21 | 0.1.1 | Matheus Rodrigues | TEST | Shared preview and isolation regression / Regressão da prévia compartilhada e isolamento
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initialPreview, applyPreview, filteredRows, parsePrice, codeLabel, validateDraft } from '../src/features/products/previewModel.js'
const draft={name:'Carne com Bacon QA',category:'Salgados',filling:'Carne',price:'17,50',description:'Exemplo'}
const fresh=()=>initialPreview()
const edit=(p,patch={})=>({ ...p,price:String(p.priceCents/100),...patch })
test('cardápio exemplo: 42 salgados, 7 doces, 4 bebidas, 4 acréscimos e códigos únicos',()=>{
  const s=fresh();assert.equal(s.products.length,53);assert.equal(s.extras.length,4)
  assert.deepEqual(['Salgados','Doces','Bebidas'].map(c=>s.products.filter(p=>p.category===c).length),[42,7,4]);assert.equal(new Set([...s.products,...s.extras].map(p=>p.code)).size,57);assert.equal(s.nextCode,58);assert.equal(s.products[0].priceCents,1400);assert.equal(s.extras[0].priceCents,600)
})
test('nova sessão não reutiliza mutações da anterior',()=>{const s=fresh();s.products[0].name='alterado';assert.equal(fresh().products[0].name,'Carne')})
test('preços exatos em centavos, sem arredondamento silencioso',()=>{for(const [v,n] of [['14',1400],['17,50',1750],['7.1',710],['0,01',1]])assert.equal(parsePrice(v),n);for(const v of ['0','-2','1,999','1e2','1.000,00','','NaN','Infinity'])assert.equal(parsePrice(v),null)})
test('bebida exige marca, sabor, tamanho e remove recheio',()=>{assert.throws(()=>validateDraft({...draft,category:'Bebidas'},'products'));const p=validateDraft({...draft,category:'Bebidas',brand:'Marca QA',flavor:'Uva',volume:'350 ml'},'products');assert.equal(p.filling,'');assert.equal(p.volume,'350 ml')})
test('produto salgado não herda dados de bebida e categoria desconhecida é negada',()=>{assert.equal(validateDraft({...draft,brand:'Marca'},'products').brand,'');assert.throws(()=>validateDraft({...draft,category:'x'},'products'))})
test('criação sequencial depois dos exemplos, código não vem do formulário',()=>{const s=applyPreview(fresh(),{type:'create',kind:'products',draft:{...draft,code:1,id:'x'}});assert.equal(s.products.at(-1).code,58);assert.equal(s.products.at(-1).id,'qa-product-58');assert.equal(s.nextCode,59);assert.equal(codeLabel(9),'09');assert.equal(codeLabel(100),'100')})
test('edição de nome preserva identidade e código',()=>{const s=fresh(),p=s.products[0];const changed=applyPreview(s,{type:'edit',id:p.id,draft:edit(p,{name:'Carne QA',code:999,id:'x'})});assert.equal(changed.products[0].code,p.code);assert.equal(changed.products[0].id,p.id);assert.equal(changed.products[0].name,'Carne QA');assert.equal(changed.products[0].history.length,0)})
test('alteração de preço exige confirmação e gera trilha simulada',()=>{const s=fresh(),p=s.products[0],a={type:'edit',id:p.id,draft:edit(p,{price:'16,00'}),at:'2026-12-21T21:00:00Z'};assert.throws(()=>applyPreview(s,a),/Confirme/);const changed=applyPreview(s,{...a,confirmPrice:true});assert.equal(changed.products[0].priceCents,1600);assert.deepEqual(changed.products[0].history,[{from:1400,to:1600,at:a.at,operator:'Proprietário'}]);assert.equal(s.products[0].priceCents,1400)})
test('inativar mantém código e histórico; reativar exige disponibilidade manual',()=>{const s=fresh(),p=s.products[0];let v=applyPreview(s,{type:'status',id:p.id});assert.equal(v.products[0].active,false);assert.throws(()=>applyPreview(v,{type:'availability',id:p.id,value:'available'}));v=applyPreview(v,{type:'status',id:p.id});assert.equal(v.products[0].active,true);assert.equal(v.products[0].availability,'manual');assert.equal(v.products[0].code,1);assert.equal(v.nextCode,58)})
test('próximo expediente restaura temporários, nunca inativos ou manual',()=>{const s=fresh();s.products[45].availability='next';const v=applyPreview(s,{type:'shift'});assert.equal(v.shift,2);assert.equal(v.products[3].availability,'available');assert.equal(v.products[14].availability,'manual');assert.equal(v.products[45].availability,'next');assert.equal(v.products[45].active,false)})
test('perfil recepção só muda disponibilidade de produto ativo; não cria, edita nem simula turno',()=>{const s=fresh(),p=s.products[0];for(const a of [{type:'create',draft},{type:'edit',id:p.id,draft:edit(p)},{type:'status',id:p.id},{type:'shift'},{type:'availability',kind:'extras',id:s.extras[0].id,value:'manual'}])assert.throws(()=>applyPreview(s,a,'reception'),/não autorizada/);assert.equal(applyPreview(s,{type:'availability',id:p.id,value:'manual'},'reception').products[0].availability,'manual')})
test('acréscimo usa catálogo separado e sequência única de exemplo',()=>{const s=applyPreview(fresh(),{type:'create',kind:'extras',draft:{name:'Extra QA',price:'2,00'}});assert.equal(s.extras.at(-1).code,58);assert.equal(s.extras.at(-1).category,'Acréscimos');assert.equal(s.products.length,53)})
test('pesquisa, código, categoria, recheio, situação e ordenação combinam',()=>{const s=fresh();assert.equal(filteredRows(s.products,{search:'01'})[0].name,'Carne');assert.ok(filteredRows(s.products,{search:'brocolis',category:'Salgados'}).length);assert.equal(filteredRows(s.products,{status:'inactive'}).length,1);const f=filteredRows(s.products,{filling:'Carne',sort:'price',ascending:false});assert.equal(f[0].priceCents,2500);assert.ok(f.every(p=>p.filling==='Carne'))})
test('prévia não tem API, armazenamento persistente ou autorização alternativa',()=>{const router=readFileSync(new URL('../src/routes/router.jsx',import.meta.url),'utf8');assert.match(router,/import\.meta\.env\.MODE === 'qa-products' && window\.location\.hostname === '127\.0\.0\.1'/);assert.match(router,/Component: productPreview/);assert.match(router,/<PendingModulePage title=\{label\}/);for(const name of ['previewModel.js','ProductsPreview.jsx']){const s=readFileSync(new URL('../src/features/products/'+name,import.meta.url),'utf8');assert.doesNotMatch(s,/\b(fetch|localStorage|sessionStorage|XMLHttpRequest)\b/)} })
