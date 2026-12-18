/* ERP COMPANY — FOODMANAGER
 * @file tests/people.test.mjs
 * @module People
 * @layer Tests
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { pageOf, code, initials, validCpf, directory, message } from '../src/features/people/model.js'
import { resetWorkspace } from '../src/features/auth/services/pageAccess.js'

const rows=[
  {name:'Zélia Luz',code:3,active:true,phone:'(11) 98888-5555'},
  {name:'Pedro Alves',code:1,active:false,phone:'1155555555'},
  {name:'Ana Luz',preferred:'Nina',code:2,email:'a@example.invalid',active:true,phone:'11900000000'},
]
const select=state=>pageOf(rows,{...directory.state,...state})
test('30.1 • nome, iniciais, telefone, código e nome de preferência',()=>{
  assert.equal(initials('Ana da Luz'),'AL')
  assert.equal(initials('Leonor'),'L')
  assert.equal(code(5),'000005')
  for (const query of ['zelia','000003','1198888']) assert.equal(select({query}).all[0].code,3)
  assert.equal(select({query:'Nina'}).all[0].code,2)
})
test('30.1 • ordenar e paginar sem alterar a lista original',()=>{
  assert.deepEqual(select({}).all.map(r=>r.code),[2,1,3])
  assert.deepEqual(select({sort:'code'}).all.map(r=>r.code),[1,2,3])
  assert.deepEqual(select({sort:'recent',page:5,size:2}).rows.map(r=>r.code),[1])
  assert.equal(rows[0].code,3)
  assert.equal(select({query:'nenhum'}).pages,1)
})
test('30.1 • indicadores combinam com a pesquisa',()=>{
  assert.deepEqual(select({query:'Luz',filter:'email'}).rows.map(r=>r.code),[3])
  assert.equal(select({filter:'active'}).rows.length,2)
})
test('30.1 • CPF opcional, máscara e mensagens de conflito',()=>{
  assert.ok(validCpf('') && validCpf('529.982.247-25') && validCpf('52998224725'))
  assert.ok(!validCpf('00000000000') && !validCpf('52998224726') && !validCpf('abc'))
  assert.match(message({status:409}),/CPF/)
})
test('30.1 • limpar busca pessoal e paginação na troca de sessão',()=>{
  directory.state={...directory.state,cpf:'52998224725',query:'teste',page:4}
  resetWorkspace()
  assert.equal(directory.state.cpf,'')
  assert.equal(directory.state.query,'')
  assert.equal(directory.state.page,0)
})
test('30.2 • separar função principal e adicional, preservar pessoas sem vínculo',()=>{
  const team=[{...rows[0],primary:'a',extra:['b']},{...rows[1],primary:'b',extra:[]},rows[2]]
  const find=(job,assignment)=>pageOf(team,{...directory.state,job,assignment}).all.map(p=>p.code)
  assert.deepEqual(find('b','any'),[1,3])
  assert.deepEqual(find('b','primary'),[1])
  assert.deepEqual(find('b','extra'),[3])
  assert.deepEqual(find('','any'),[2,1,3])
})
