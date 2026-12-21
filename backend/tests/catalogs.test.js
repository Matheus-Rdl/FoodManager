/* ERP COMPANY — FOODMANAGER
 * @file tests/catalogs.test.js
 * @module Catalogs
 * @layer Tests
 * @description EN: Unit categories and job functions / PT: Categorias e funções por unidade
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.19.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.17.0-rc.3 | Matheus Rodrigues | REFACTOR | Retire parameter center / Retirar central e sugestão de perfil
 * @history 2026-12-18 | 0.14.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 0.13.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { prepare,catalogRights } from '../src/catalogs/model.js';
import { catalogStore } from '../src/catalogs/repository.js';

const type='expense_category';
const value={name:'Café da manhã',description:'',active:true,color:'#123abc',position:1,parentId:'',expenseId:''};
const draft={id:null,type,value};
const root=prepare([],draft).record;
const child=prepare([root],{...draft,value:{...value,name:'Frutas',parentId:root.id}}).record;
test('29.1 • normalização por tipo e nível',()=>{
  assert.throws(()=>prepare([root],{...draft,value:{...value,name:'  CAFE  DA MANHA '}}),{status:409});
  assert.ok(prepare([root],{...draft,type:'income_category'}).record.id);
  assert.ok(prepare([root,child],{...draft,value:{...value,name:'Frutas'}}).record.id);
});
test('29.1 • sem terceiro nível, pai inativo ou troca de grupo',()=>{
  for(const parent of [child,{...root,active:false},{...root,type:'income_category'}]){
    assert.throws(()=>prepare([parent],{...draft,value:{...value,parentId:parent.id}}),{status:422});
  }
  assert.throws(()=>prepare([root],{...draft,id:root.id,type:'income_category'}),{status:422});
});
test('29.1 • bloquear pendências e preservar ID durante o ciclo',()=>{
  const off={...draft,id:root.id,value:{...value,active:false}};
  assert.throws(()=>prepare([root,child],off),{status:409});
  const disabled=prepare([root],off);
  assert.equal(disabled.action,'disabled');
  const enabled=prepare([disabled.record],{...draft,id:root.id});
  assert.equal(enabled.action,'enabled');
  assert.equal(enabled.record.id,root.id);
});
test('29.1 • compra se vincula somente a despesa ativa e protege sua referência',()=>{
  const buy={...draft,type:'purchase_category',value:{...value,expenseId:root.id}};
  const link=prepare([root],buy).record;
  assert.throws(()=>prepare([root,link],{...draft,id:root.id,value:{...value,active:false}}),{status:409});
  assert.throws(()=>prepare([{...root,active:false}],buy),{status:422});
  assert.throws(()=>prepare([],buy),{status:422});
});
test('29.1 • nome da função não delega autoridade e campos adicionais são recusados',()=>{
  const job={id:null,type:'job_function',value:{name:'Administrador',sector:'Loja',description:'',position:1,color:'#a83f28',active:true}};
  const record=prepare([],job).record;
  assert.equal(record.profile,'');
  for(const patch of [{profile:'attendant'},{profile:'owner'},{profile:'technicalAdmin'},{roles:[]},{name:'   '},{color:'red'},{position:0}]){
    assert.throws(()=>prepare([],{...job,value:{...job.value,...patch}}),{status:422});
  }
  assert.throws(()=>prepare([record],{...job,value:{...job.value,name:'administrador'}}),{status:409});
});
test('29.1 • vetos de funções e de produtos',()=>{
  const rights=catalogRights({categories:true,allow:key=>!['catalog.functions','catalog.product.edit'].includes(key)});
  assert.deepEqual(rights,['income_category','expense_category','purchase_category']);
});
test('29.1 • interromper gravação se falhar auditoria ou revalidação',async()=>{
  let writes=0;
  const connections={getDatabase:async()=>({collection:()=>({insertOne:async()=>writes++})})};
  const trail={stage:async()=>{throw Error('audit')}};
  const store=catalogStore(connections,{company:'alpha',unit:'m',trail});
  await assert.rejects(store.append(1,prepare([],draft),async()=>{}),/audit/);
  trail.stage=async()=>({});
  await assert.rejects(store.append(1,prepare([],draft),async()=>{throw Error('denied')}),/denied/);
  assert.equal(writes,0);
});

import { paymentChange } from '../src/catalogs/payments.js';
import { evaluate } from '../src/auth/authorization.js';

const pix = { name:'Pix', active:true, position:2, method:'pix', channels:['delivery'] };
const machine = { code:'mq-01', operator:'Exemplo', name:'Caixa 1', active:true, accepted:['credit','debit'],
  uses:['counter'], notes:'', serial:'', model:'' };
const change = (value,entries=[],id=null,deny='') =>
  paymentChange(value.method ? 'payments' : 'terminals', entries, {id,value}, action=>action!==deny);

test('29.2 • meios, canais e tipo permanente',()=>{
  const {record}=change(pix);
  for(const patch of [{method:'cash'},{position:1.5},{position:0},{channels:[]},{channels:['web']},
    {channels:['delivery','delivery']},{company:'alpha'},{name:' '}]) {
    assert.throws(()=>change({...pix,...patch},[record],record.id),{status:422});
  }
  assert.throws(()=>change({...pix,name:'Outro'},[record]),{status:409});
  assert.throws(()=>change({...pix,method:'cash',name:'Píx'},[record]),{status:409});
  const next=change({...pix,name:'Pix QR'},[record],record.id);
  assert.equal(next.record.id,record.id);
  assert.equal(next.action,'edited');
});
test('29.2 • desativar e reativar preserva código e identidade',()=>{
  const {record}=change(machine);
  assert.equal(record.code,'MQ-01');
  const off=change({...machine,active:false},[record],record.id);
  assert.equal(off.action,'disabled');
  assert.throws(()=>change(machine,[off.record]),{status:409});
  const on=change({...machine,code:'MQ-02'},[off.record],record.id);
  assert.equal(on.record.id,record.id);
  assert.equal(on.action,'enabled');
  assert.throws(()=>change(machine,[on.record]),{status:409});
});
test('29.2 • ficha, escopo e conjuntos de opções válidos',()=>{
  for(const patch of [{operator:' '},{code:'?'},{name:''},{accepted:[]},{accepted:['cash']},{uses:['other']},
    {active:false},{unit:'x'},{serial:123},{notes:'a'.repeat(301)}]) {
    assert.throws(()=>change({...machine,...patch}),{status:422});
  }
});
test('29.2 • vetos por operação prevalecem',()=>{
  for(const [value,create,edit,disable] of [[pix,'payment.configure','payment.configure','payment.disable'],
    [machine,'terminal.create','terminal.edit','terminal.disable']]) {
    assert.throws(()=>change(value,[],null,create),{status:403});
    const {record}=change(value);
    assert.throws(()=>change(value,[record],record.id,edit),{status:403});
    assert.throws(()=>change({...value,active:false},[record],record.id,disable),{status:403});
  }
});
test('29.2 • perfis de administração e isolamento de unidade',()=>{
  for(const action of ['payment.configure','payment.disable','terminal.create','terminal.edit','terminal.disable']) {
    for(const role of ['manager','owner','supervisor','attendant','courier','production','reception']) {
      const binding={unit:'A',roles:[role],custom:[],grants:[],denials:[]};
      const account={actor:'a',company:'alpha',units:['A'],access:[binding],active:true,member:true};
      const check=unit=>evaluate(account,'alpha',unit,action,{unit,company:'alpha'});
      assert.equal(check('A'),['manager','owner'].includes(role)?'allow':'deny');
      assert.equal(check('B'),'deny');
      binding.denials.push(action);
      assert.equal(check('A'),'deny');
    }
  }
});

test('30.3.3 • edição preserva sugestão antiga sem permitir alteração pelo cliente',()=>{
  const value={name:'Equipe',sector:'Loja',description:'',active:true,color:'#987654',position:1};
  const old={...value,type:'job_function',name:'Balcão',id:'job',profile:'reception'};
  const input={type:old.type,id:old.id,value};
  const {record}=prepare([old],input);
  assert.equal(record.profile,'reception');
  assert.equal(record.name,'Equipe');
  assert.equal(old.name,'Balcão');
  assert.throws(()=>prepare([old],{...input,value:{...value,profile:''}}),{status:422});
});

import { jobChange,preview,historyPage,jobOptions } from '../src/catalogs/jobRights.js';
const jobA={name:'A',type:'job_function',id:'a',active:true,actions:['staff.create','order.dineIn']};
const jobB={...jobA,name:'B',id:'b',actions:['staff.create','sales.total']};
const team=[jobA,jobB];
const manager={allow:()=>true,manageJobs:true};
const jobInput={id:'a',type:'job_function',value:{name:'Equipe',sector:'Loja',description:'',color:'#111111',position:1,active:true}};
test('30.3.4 • união sem duplicação e remoção somente de direitos exclusivos',()=>{
  assert.deepEqual(preview(team,['a','b']),{menus:['Equipe','Vendas / PDV'],actions:['staff.create','order.dineIn','sales.total']});
  assert.deepEqual(preview(team,['b']),{menus:['Equipe'],actions:['staff.create','sales.total']});
  assert.deepEqual(preview([{...jobB,actions:['sales.total']}],['b']).menus,[]);
});
test('30.3.4 • recusar função ausente, inativa ou de outro tipo',()=>{
  for(const entry of [{...jobA,active:false},{...jobA,type:'expense_category'},jobB]){
    assert.throws(()=>preview([entry],['a']),{status:422});
  }
});
test('30.3.4 • ações vedadas ou inválidas e duplicatas',()=>{
  const update=(actions,ctx=manager)=>jobChange(team,{...jobInput,value:{...jobInput.value,actions}},ctx);
  for(const list of [['access.edit'],['staff.create','staff.create'],['manager.disable'],null,'']) {
    assert.throws(()=>update(list),{status:422});
  }
  assert.throws(()=>update([],{...manager,manageJobs:false}),{status:403});
  assert.throws(()=>update([],{...manager,allow:k=>k!=='staff.create'}),{status:403});
  assert.throws(()=>update(['sales.total'],{...manager,allow:k=>k!=='sales.total'}),{status:403});
  assert.deepEqual(update([]).record.actions,[]);
  assert.deepEqual(jobChange(team,jobInput,manager).record.actions,jobA.actions);
  assert.equal(jobOptions({manageJobs:false}),null);
});
test('30.3.4 • fronteira do histórico e privacidade de campos antigos',()=>{
  const rows=Array.from({length:21},(_,i)=>({revision:25-i,record:{...(i===20?jobB:jobA),profile:'legacy'}}));
  const page=historyPage(rows);
  assert.equal(page.next,6);
  assert.deepEqual(page.versions.at(-1).removed,['sales.total']);
  assert.deepEqual(page.versions.at(-1).added,['order.dineIn']);
  assert.equal(JSON.stringify(page).includes('legacy'),false);
});
