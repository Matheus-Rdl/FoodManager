/* ERP COMPANY — FOODMANAGER
 * @file tests/deliveryRegions.test.mjs
 * @module Delivery
 * @layer Tests
 * @description EN: Region UI domain and isolation regression / PT: Regressão do domínio visual e isolamento
 * @author Matheus Rodrigues
 * @created 2026-12-29
 * @lastModified 2026-12-29
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.2
 * @status Development
 * @scope 43.2 — QA only
 * @erpCore Specific
 * @history 2026-12-29 | 0.1.2 | Matheus Rodrigues | FIX | Separate QA components for Fast Refresh / Separação dos componentes QA para Fast Refresh
 * @history 2026-12-29 | 0.1.1 | Matheus Rodrigues | FEAT | Persistent delivery administration / Administração persistente do Delivery
 * @history 2026-12-29 | 0.1.0 | Matheus Rodrigues | INIT | Region unit tests / Testes unitários de regiões
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {initialRegions,parseCents,decimal,draftOf,duplicates,filteredRegions,saveRegion,saveMinimum,validateRegion,qaAllowed} from '../src/features/delivery/regionsModel.js'
import {navigation,routePaths,pendingModules} from '../src/layouts/components/navigation.js'
const draft={name:'Bairro QA',sub:'Rua QA',fee:'7,25',active:true},at='2026-12-29T20:00:00Z'
const load=p=>readFileSync(new URL(p,import.meta.url),'utf8')
test('taxas são centavos exatos, incluindo zero',()=>{for(const [v,n] of [['0',0],['0,01',1],['7.2',720],['13,99',1399],['9999999,99',999999999]])assert.equal(parseCents(v),n);assert.equal(decimal(725),'7,25')})
test('recusa notação científica, sinal, fração excedente e textos',()=>{for(const v of ['','-1','1e2','1.234,00','1,999','NaN','Infinity','10000000','1,','1.2.3'])assert.equal(parseCents(v),null)})
test('nome, taxa e situação obrigatórios',()=>{assert.deepEqual(Object.keys(validateRegion({name:' ',fee:'x',active:null}).errors),['name','fee','active']);assert.equal(validateRegion({...draft,sub:'x'.repeat(121)}).errors.sub!==undefined,true)})
test('normaliza espaços sem perder grafia',()=>{assert.deepEqual(validateRegion({...draft,name:'  Região   Sul '}).value,{name:'Região Sul',sub:'Rua QA',feeCents:725,active:true})})
test('cria registro único sem mutar exemplos',()=>{const s=initialRegions(),v=saveRegion(s,draft,null,{at});assert.equal(v.regions.length,6);assert.equal(v.regions.at(-1).id,6);assert.equal(v.nextId,7);assert.equal(s.regions.length,5);assert.deepEqual(v.history[0].to,v.regions.at(-1));assert.equal(v.history[0].at,at)})
test('cada sessão começa com exemplos novos',()=>{const s=initialRegions();s.regions[0].name='alterado';assert.equal(initialRegions().regions[0].name,'Bairro Exemplo Norte')})
test('busca por bairro, região, rua e acento',()=>{const s=initialRegions();assert.equal(filteredRegions(s.regions,'regiao').length,2);assert.equal(filteredRegions(s.regions,'rua exemplo b')[0].id,3);assert.equal(filteredRegions(s.regions,'BAIRRO  EXEMPLO SUL').length,2)})
test('filtro situação e pesquisa combinados',()=>{const r=initialRegions().regions;assert.equal(filteredRegions(r,'','inactive').length,1);assert.equal(filteredRegions(r,'sul','active').length,2);assert.equal(filteredRegions(r,'sul','inactive').length,0)})
test('duplicidades normalizadas e exclusão somente do próprio registro na busca',()=>{const r=initialRegions().regions;assert.equal(duplicates(r,'  bairro EXEMPLO sul ').length,2);assert.equal(duplicates(r,'Bairro Exemplo Sul',2).length,1);assert.equal(duplicates(r,'').length,0)})
test('duplicidade exige confirmação e preserva registros',()=>{const s=initialRegions(),d={...draft,name:s.regions[0].name};assert.throws(()=>saveRegion(s,d,null,{at}),/duplicidade/);const v=saveRegion(s,d,null,{at,confirmDuplicate:true});assert.equal(v.regions.length,6);assert.equal(v.regions[0].name,v.regions[5].name);assert.notEqual(v.regions[0].id,v.regions[5].id)})
test('alteração de taxa exige confirmação e preserva histórico',()=>{const s=initialRegions(),d={...draftOf(s.regions[0]),fee:'9,50'};assert.throws(()=>saveRegion(s,d,1,{at}),/alteração da taxa/);const v=saveRegion(s,d,1,{at,confirmFee:true});assert.equal(v.regions[0].feeCents,950);assert.equal(v.history[0].from.feeCents,700);assert.equal(s.regions[0].feeCents,700);assert.equal(v.nextId,s.nextId)})
test('inativar e reativar não exclui nem muda identidade',()=>{const s=initialRegions();const v=saveRegion(s,{...draftOf(s.regions[0]),active:false},1,{at});const w=saveRegion(v,{...draftOf(v.regions[0]),active:true},1,{at});assert.equal(w.regions.length,5);assert.equal(w.regions[0].id,1);assert.equal(w.history.length,2);assert.equal(w.history[1].to.active,false)})
test('edição inexistente recusada, no-op não cria histórico',()=>{const s=initialRegions();assert.throws(()=>saveRegion(s,draft,999,{at}),/não encontrada/);assert.equal(saveRegion(s,draftOf(s.regions[0]),1,{at}),s)})
test('mínimo opcional exige valor positivo quando ativo',()=>{const s=initialRegions();assert.throws(()=>saveMinimum(s,true,'0',at),/maior que zero/);assert.throws(()=>saveMinimum(s,true,'3,999',at));const v=saveMinimum(s,true,'35,20',at);assert.deepEqual(v.minimum,{enabled:true,cents:3520});const w=saveMinimum(v,false,'',at);assert.deepEqual(w.minimum,{enabled:false,cents:3520});assert.equal(w.history.length,2);assert.equal(s.minimum.enabled,false)})
test('rota administrativa independente de entregas próprias e integrada',()=>{assert.equal(routePaths['delivery-admin'],'/delivery');assert.equal(routePaths.deliveries,'/minhas-entregas');assert.ok(!pendingModules.some(r=>r.id==='delivery-admin'));assert.equal(navigation.find(r=>r.id==='delivery-admin').label,'Delivery')})
test('QA exige modo, DEV e hostname estritos',()=>{assert.equal(qaAllowed('qa-delivery',true,'127.0.0.1'),true);for(const args of [['production',true,'127.0.0.1'],['qa-delivery',false,'127.0.0.1'],['qa-delivery',true,'localhost'],['qa-delivery',true,'192.168.1.5']])assert.equal(qaAllowed(...args),false)})
test('entrada normal não importa simulador nem altera PDV; modelo sem rede ou armazenamento',()=>{assert.doesNotMatch(load('../src/routes/router.jsx'),/DeliveryRegions|deliveryQa|DeliveryQaComponents/);assert.doesNotMatch(load('../src/main.jsx'),/deliveryQa|DeliveryRegions|DeliveryQaComponents/);assert.doesNotMatch(load('../index.html'),/delivery-qa/);for(const p of ['regionsModel.js','DeliveryRegions.jsx','deliveryQa.jsx','DeliveryQaComponents.jsx'])assert.doesNotMatch(load('../src/features/delivery/'+p),/\b(fetch|localStorage|sessionStorage|XMLHttpRequest)\b/);assert.match(load('../src/features/delivery/deliveryQa.jsx'),/qaAllowed\(import\.meta\.env\.MODE,import\.meta\.env\.DEV,window\.location\.hostname\)/);assert.match(load('../vite.delivery.config.mjs'),/url\.pathname\.startsWith\('\/api\/'\)/)})

test('43.3 • inicialização QA separada dos componentes exportados, sem relaxar lint',()=>{const entry=load('../src/features/delivery/deliveryQa.jsx'),components=load('../src/features/delivery/DeliveryQaComponents.jsx');assert.doesNotMatch(entry,/function Qa(?:Placeholder|Regions|Shell)\b/);assert.match(entry,/import \{QaPlaceholder,QaRegions,QaShell\} from '\.\/DeliveryQaComponents\.jsx'/);for(const name of ['QaPlaceholder','QaRegions','QaShell'])assert.match(components,new RegExp('export function '+name+'\\b'));assert.match(entry,/<QaShell pages=\{pages\}\/>/);assert.match(components,/<PageAccess.Provider value=\{pages\}>/);assert.doesNotMatch(components,/createRoot|createMemoryRouter|import\.meta\.env/);assert.doesNotMatch(entry+components,/eslint-disable/);assert.match(entry,/qaAllowed\(import\.meta\.env\.MODE,import\.meta\.env\.DEV,window\.location\.hostname\)/)})
