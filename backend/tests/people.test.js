/* ERP COMPANY — FOODMANAGER
 * @file tests/people.test.js
 * @module People
 * @layer Tests
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.15.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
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
  assert.deepEqual(perms,{create:true,edit:false,full:false,fields:false,read:false});
  assert.equal(rights({allow:key=>key!=='staff.read'}).full,false);
});
test('30.1 • trilha não serializa nomes, telefone, notas ou CPF',()=>{
  const log=entry('alpha','unit',1,'person.created',{...base,cpf:'52998224725',notes:'Privado',actor:'a'});
  for(const key of ['name','phone','notes','cpf']) assert.ok(!Object.hasOwn(log,key));
});
