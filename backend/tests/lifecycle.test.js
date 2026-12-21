/* ERP COMPANY — FOODMANAGER
 * @file tests/lifecycle.test.js
 * @module People
 * @layer Tests
 * @description EN: Professional lifecycle domain tests / PT: Testes do domínio do ciclo profissional
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.19.0
 * @status Development — isolated draft
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0 | ERP Company | TEST | Lifecycle transitions / Transições do ciclo profissional
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { newLifecycle,transitionLifecycle,returnDue } from '../src/people/lifecycle.js';

const id='00000000-0000-4000-8000-000000000001';
const nextId='00000000-0000-4000-8000-000000000002';
const today='2026-12-21';
const initial=()=>newLifecycle(id,'2025-01-01');
const absence=(patch={})=>({type:'startAbsence',status:'vacation',start:'2026-12-20',expectedReturn:'2027-01-05',suspendAccess:false,...patch});
const termination=(patch={})=>({type:'terminate',date:today,reason:'Fim de contrato',notes:'Observação restrita fictícia',...patch});
const apply=(s,c)=>transitionLifecycle(s,c,today);
const fails=(s,c,status)=>assert.throws(()=>apply(s,c),{status});

test('30.5.2 • cria estado ativo sem conta ou alteração de acesso',()=>{
  assert.deepEqual(initial(),{linkId:id,start:'2025-01-01',status:'active',absence:null,termination:null});
  assert.throws(()=>newLifecycle('invalid','2025-01-01'),{status:422});
  assert.throws(()=>newLifecycle(id,'2025-02-29'),{status:422});
});
test('30.5.2 • férias sem suspensão preservam estado anterior e não pedem efeito de acesso',()=>{
  const s=initial(); const r=apply(s,absence());
  assert.equal(s.status,'active'); assert.equal(r.before.status,'active');
  assert.equal(r.after.status,'vacation'); assert.equal(r.accessIntent,'none');
  assert.equal(r.after.linkId,id); assert.equal(r.after.absence.expectedReturn,'2027-01-05');
});
test('30.5.2 • afastamento com suspensão pede efeito exclusivamente na unidade',()=>{
  const r=apply(initial(),absence({status:'leave',suspendAccess:true}));
  assert.equal(r.after.status,'leave'); assert.equal(r.accessIntent,'suspendUnit');
});
test('30.5.2 • rejeita datas inexistentes, futuras e invertidas e entradas extras',()=>{
  for(const patch of [{start:'2026-02-29'},{start:'2026-12-22'},{start:'2024-12-31'},
    {expectedReturn:'2026-12-19'},{status:'active'},{suspendAccess:'true'},{unit:'other'}]) fails(initial(),absence(patch),422);
});
test('30.5.2 • não abre nova ausência sobre período em andamento',()=>{
  fails(apply(initial(),absence()).after,absence(),409);
});
test('30.5.2 • prorroga ou antecipa previsão sem alterar vínculo e início',()=>{
  const s=apply(initial(),absence()).after;
  for(const expectedReturn of ['2027-01-10','2026-12-22']) {
    const r=apply(s,{type:'changeExpectedReturn',expectedReturn});
    assert.equal(r.after.absence.expectedReturn,expectedReturn);
    assert.equal(r.after.absence.start,s.absence.start); assert.equal(r.after.linkId,id);
  }
  fails(s,{type:'changeExpectedReturn',expectedReturn:'2026-12-19'},422);
  fails(s,{type:'changeExpectedReturn',expectedReturn:s.absence.expectedReturn},409);
});
test('30.5.2 • retorno não restabelece acesso automaticamente',()=>{
  const s=apply(initial(),absence({suspendAccess:true})).after;
  const r=apply(s,{type:'returnFromAbsence',date:today});
  assert.equal(r.after.status,'active'); assert.equal(r.after.absence,null);
  assert.equal(r.accessIntent,'requireAuthorization'); assert.equal(r.before.absence.suspendAccess,true);
  fails(s,{type:'returnFromAbsence',date:'2026-12-19'},422);
  fails(s,{type:'returnFromAbsence',date:'2026-12-22'},422);
  fails(initial(),{type:'returnFromAbsence',date:today},409);
});
test('30.5.2 • retorno sem suspensão não altera acesso',()=>{
  const s=apply(initial(),absence()).after;
  assert.equal(apply(s,{type:'returnFromAbsence',date:today}).accessIntent,'none');
});
test('30.5.2 • previsão vencida é alerta, sem retorno automático',()=>{
  const s=apply(initial(),absence({expectedReturn:today})).after;
  assert.equal(returnDue(s,'2026-12-20'),false); assert.equal(returnDue(s,today),true);
  assert.equal(returnDue(s,'2026-12-22'),true); assert.equal(s.status,'vacation');
  assert.equal(returnDue(initial(),today),false);
});
test('30.5.3 • encerramento mantém identificador e pede revogação por unidade',()=>{
  const s=initial(); const r=apply(s,termination());
  assert.equal(r.after.status,'terminated'); assert.equal(r.after.linkId,id);
  assert.equal(r.after.termination.reason,'Fim de contrato'); assert.equal(r.accessIntent,'revokeUnit');
  assert.equal(r.before.status,'active'); assert.equal(s.termination,null);
});
test('30.5.3 • motivo e data obrigatórios e observação restrita no registro interno',()=>{
  for(const patch of [{reason:''},{reason:'  '},{date:'2026-12-22'},{date:'2024-12-31'},{notes:77},{reason:'a'.repeat(121)},{notes:'a'.repeat(501)}]) fails(initial(),termination(patch),422);
  const {reason,...missing}=termination(); fails(initial(),missing,422);
});
test('30.5.3 • encerramento preserva ausência anterior no evento',()=>{
  const s=apply(initial(),absence()).after; const r=apply(s,termination());
  assert.equal(r.before.absence.start,'2026-12-20'); assert.equal(r.after.absence,null);
  fails(s,termination({date:'2026-12-19'}),422);
  fails(r.after,termination(),409);
});
test('30.5.4 • recontratação exige vínculo novo e autorização nova',()=>{
  const s=apply(initial(),termination()).after;
  const r=apply(s,{type:'rehire',linkId:nextId,start:today});
  assert.equal(r.before.linkId,id); assert.equal(r.before.status,'terminated');
  assert.equal(r.after.linkId,nextId); assert.equal(r.after.status,'active');
  assert.equal(r.after.termination,null); assert.equal(r.accessIntent,'requireAuthorization');
  fails(s,{type:'rehire',linkId:id,start:today},422);
  fails(s,{type:'rehire',linkId:nextId,start:'2026-12-20'},422);
  fails(initial(),{type:'rehire',linkId:nextId,start:today},409);
});
test('30.5.4 • estado encerrado impede ausências e retornos',()=>{
  const s=apply(initial(),termination()).after;
  fails(s,absence(),409); fails(s,{type:'returnFromAbsence',date:today},409);
});
test('30.5 • falha fechada para estado interno inválido, relógio inválido e comandos desconhecidos',()=>{
  for(const s of [null,{...initial(),status:'unknown'},{...initial(),status:'vacation'},
    {...initial(),absence:{}},{...initial(),linkId:'wrong'}]) fails(s,absence(),503);
  assert.throws(()=>transitionLifecycle(initial(),absence(),'2026-02-29'),{status:503});
  fails(initial(),{type:'reactivateAccount'},422);
});
