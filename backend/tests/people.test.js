/* ERP COMPANY — FOODMANAGER
 * @file tests/people.test.js
 * @module People
 * @layer Tests
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | TEST | History permission / Permissão de histórico
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | TEST | Account management authorization / Autorização para gerenciamento de contas
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { validate, rights, cpfNumber } from '../src/people/model.js';
import { entry } from '../src/core/audit/sanitizer.js';

const base={name:'  Ana   Luz ',phone:'(11) 90000-0000'};
const invalid=value=>assert.throws(()=>validate({...base,...value},true,[]),{status:422});
test('30.1 • mínimo, telefone, e-mail e datas reais',()=>{
  assert.deepEqual(validate(base,false,[]),{...base,name:'Ana Luz'});
  for (const value of [{name:' '},{phone:'123'},{birth:'2025-02-29'},{birth:'3000-01-01'},
    {email:'abc'},{uf:'XY'},{zip:'000'},{rg:77},{emergency:'1'}]) invalid(value);
});
test('30.1 • CPF normalizado, opcional e com dois dígitos verificadores',()=>{
  assert.equal(cpfNumber('529.982.247-25'),'52998224725');
  for(const cpf of ['52998224726','52998224715','11111111111','abc','529982247250']) invalid({cpf});
  assert.equal(validate({...base,cpf:''},true,[]).cpf,'');
});
test('30.1 • rejeita campos de acesso, escopo, imagem inválida e campos não cadastrados',()=>{
  for(const value of [{roles:['owner']},{active:false},{company:'a'},{unit:'b'},{code:7},
    {photo:'data:image/jpeg;base64,AAAA'},{photo:'https://example.invalid/'},{custom:{unknown:'x'}}]) invalid(value);
});
test('30.1 • campos privados e vetos',()=>{
  assert.throws(()=>validate({...base,cpf:''},false,[]),{status:422});
  const perms=rights({allow:key=>key==='staff.create'});
  assert.deepEqual(perms,{link:false,multiple:false,create:true,edit:false,full:false,fields:false,
    read:false,manageAccount:false,history:false});
  assert.equal(rights({allow:key=>key!=='staff.read'}).full,false);
});
test('30.1 • trilha não serializa nomes, telefone, notas ou CPF',()=>{
  const log=entry('alpha','unit',1,'person.created',{...base,cpf:'52998224725',notes:'Privado',actor:'a'});
  for(const key of ['name','phone','notes','cpf']) assert.ok(!Object.hasOwn(log,key));
});

import { validateWork } from '../src/people/work.js';
import { randomUUID as uuid } from 'node:crypto';
test('30.2 • datas, função principal, adicionais, perfis e escopo',()=>{
  const primary=uuid(), second=uuid(), off=uuid();
  const jobs=[primary,second,off].map(id=>({id,active:id!==off}));
  const value={kind:'CLT',start:'2024-02-29',primary,extra:[second],manager:null};
  assert.deepEqual(validateWork(value,jobs),value);
  for(const patch of [{start:'2026-02-29'},{kind:' '},{extra:[second,second]},{primary:null},{extra:[primary]},
    {primary:off},{extra:[off]},{extra:[uuid()]},{roles:['owner']},{unit:'beta'},{manager:'bad'}])
    assert.throws(()=>validateWork({...value,...patch},jobs),{status:422});
});

// EN: Account management requires explicit authorization.
// PT: O gerenciamento de contas exige autorização explícita.
test('30.4.2 • gestão de contas exige leitura, acesso privado, vínculo e gestão de funções',()=>{
  const allowed=new Set(['staff.read','staff.private','staff.link']);
  const perms=rights({allow:key=>allowed.has(key),manageJobs:true});
  assert.equal(perms.read,true);
  assert.equal(perms.full,true);
  assert.equal(perms.link,true);
  assert.equal(perms.manageAccount,true);
});
test('30.4.2 • ausência de qualquer permissão obrigatória bloqueia gestão de contas',()=>{
  const required=['staff.read','staff.private','staff.link'];
  for(const denied of required) {
    const perms=rights({allow:key=>required.includes(key) && key!==denied,manageJobs:true});
    assert.equal(perms.manageAccount,false);
  }
});
test('30.4.2 • leitura e vínculo não concedem gestão de contas automaticamente',()=>{
  const required=['staff.read','staff.private','staff.link'];
  const perms=rights({allow:key=>required.includes(key),manageJobs:false});
  assert.equal(perms.read,true);
  assert.equal(perms.full,true);
  assert.equal(perms.link,true);
  assert.equal(perms.manageAccount,false);
});
test('30.4.2 • gestão de funções exige autorização booleana explícita',()=>{
  for(const manageJobs of [undefined,null,false,0,1,'true',{}]) {
    const perms=rights({allow:()=>true,manageJobs});
    assert.equal(perms.manageAccount,false);
  }
});
test('30.4.2 • cadastrar pessoa não concede autorização para criar ou gerenciar conta',()=>{
  const perms=rights({allow:key=>key==='staff.create',manageJobs:true});
  assert.equal(perms.create,true);
  assert.equal(perms.manageAccount,false);
});
test('30.4.2 • gestão de contas não concede outras permissões implicitamente',()=>{
  const allowed=new Set(['staff.read','staff.private','staff.link']);
  const perms=rights({allow:key=>allowed.has(key),manageJobs:true});
  assert.equal(perms.manageAccount,true);
  assert.equal(perms.create,false);
  assert.equal(perms.edit,false);
  assert.equal(perms.fields,false);
  assert.equal(perms.multiple,false);
});

// EN: Personal records must never accept authentication data.
// PT: Cadastros pessoais nunca devem aceitar dados de autenticação.
test('30.4.2 • rejeita credenciais e informações de autenticação no cadastro pessoal',()=>{
  for(const value of [{username:'ana'},{password:'example-password'},{passwordHash:'example-hash'},
    {temporary:{hash:'example-hash'}},{sessions:[]},{firstGrant:'example-grant'},
    {access:[]},{grants:['staff.create']},{denials:[]},{member:true},{managedAccount:true},
    {actor:uuid()},{revision:1}]) invalid(value);
});
test('30.4.2 • rejeita informações de autenticação no vínculo profissional',()=>{
  const primary=uuid();
  const jobs=[{id:primary,active:true}];
  const value={kind:'CLT',start:'2024-02-29',primary,extra:[],manager:null};
  for(const patch of [{username:'ana'},{password:'example-password'},{active:false},
    {member:false},{access:[]},{grants:['staff.create']},{denials:[]},{managedAccount:true},
    {sessions:[]},{company:'beta'},{actor:uuid()}])
    assert.throws(()=>validateWork({...value,...patch},jobs),{status:422});
});
test('30.4.2 • alteração profissional não modifica a entrada nem o catálogo de funções',()=>{
  const primary=uuid(), second=uuid();
  const jobs=[{id:primary,active:true},{id:second,active:true}];
  const value={kind:'CLT',start:'2024-02-29',primary,extra:[second],manager:null};
  const before=structuredClone({value,jobs});
  validateWork(value,jobs);
  assert.deepEqual({value,jobs},before);
});
test('30.4.2 • auditoria de contas não expõe dados pessoais ou credenciais',()=>{
  const log=entry('alpha','unit',1,'account.suspended',{actor:'manager',target:uuid(),
    action:'suspend',before:'active',after:'suspended',name:'Ana Luz',phone:base.phone,
    cpf:'52998224725',password:'example-password',passwordHash:'example-hash',
    sessions:['example-session'],token:'example-token'});
  assert.equal(log.event,'account.suspended');
  assert.equal(log.action,'suspend');
  assert.equal(log.before,'active');
  assert.equal(log.after,'suspended');
  for(const key of ['name','phone','cpf','password','passwordHash','sessions','token'])
    assert.ok(!Object.hasOwn(log,key));
});