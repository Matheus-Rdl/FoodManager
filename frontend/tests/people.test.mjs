/* ERP COMPANY — FOODMANAGER
 * @file tests/people.test.mjs
 * @module People
 * @layer Tests
 * @description EN: People directory, professional assignments and account creation / PT: Cadastro de pessoas, vínculos profissionais e criação de contas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | TEST | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pageOf, code, initials, validCpf, directory, message,
  normalizeUsername, validUsername, accountStatus, createAccount, accountMessage,
} from '../src/features/people/model.js'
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

// EN: Account creation and linking.
// PT: Criação e vinculação de contas.

test('30.4.1 • normalizar o nome de usuário',()=>{
  assert.equal(normalizeUsername('  ANA.SILVA  '),'ana.silva')
  assert.equal(normalizeUsername('OPERADOR_01'),'operador_01')
  assert.equal(normalizeUsername('Entrega-02'),'entrega-02')
  assert.equal(normalizeUsername(null),'')
  assert.equal(normalizeUsername(undefined),'')
  assert.equal(normalizeUsername(123),'')
})
test('30.4.1 • aceitar nomes de usuário válidos',()=>{
  for (const username of [
    'ana',
    'ana.silva',
    'operador_01',
    'entrega-02',
    '123',
    '  ANA.SILVA  ',
    'a'.repeat(128),
  ]) assert.equal(validUsername(username),true)
})
test('30.4.1 • rejeitar nomes de usuário inválidos',()=>{
  for (const username of [
    '',
    ' ',
    'ab',
    '.ana',
    '_ana',
    '-ana',
    'ana silva',
    'joão',
    'ana@example.invalid',
    'ana/silva',
    'a'.repeat(129),
    null,
    undefined,
    123,
  ]) assert.equal(validUsername(username),false)
})
test('30.4.1 • consultar a situação da conta sem criar acesso',async t=>{
  const calls=[]
  const data={
    id:'person-01',
    linked:false,
    available:true,
    primary:{id:'job-01',name:'Atendente'},
    account:null,
  }
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options})
    return new Response(JSON.stringify({data}),{status:200})
  })
  const result=await accountStatus('person-01')
  assert.deepEqual(result,data)
  assert.equal(calls.length,1)
  assert.equal(calls[0].url,'/api/v1/people/account')
  assert.equal(calls[0].options.method,'POST')
  assert.equal(calls[0].options.cache,'no-store')
  assert.deepEqual(JSON.parse(calls[0].options.body),{id:'person-01'})
})
test('30.4.1 • criar conta somente com pessoa e nome de usuário',async t=>{
  const calls=[]
  const data={
    username:'ana.silva',
    password:'Senha-Ficticia-123!',
    expiresAt:Date.now()+86400000,
  }
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options})
    return new Response(JSON.stringify({data}),{status:200})
  })
  const result=await createAccount('person-01','  ANA.SILVA  ')
  assert.deepEqual(result,data)
  assert.equal(calls.length,1)
  assert.equal(calls[0].url,'/api/v1/people/account/create')
  assert.equal(calls[0].options.method,'POST')
  assert.equal(calls[0].options.cache,'no-store')
  assert.equal(calls[0].options.credentials,'same-origin')
  assert.deepEqual(JSON.parse(calls[0].options.body),{
    id:'person-01',
    username:'ana.silva',
  })
})
test('30.4.1 • impedir criação com dados inválidos antes da requisição',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    assert.fail('A requisição não deveria ser executada')
  })
  for (const [id,username] of [
    ['', 'ana'],
    [' ', 'ana'],
    [null, 'ana'],
    [123, 'ana'],
    ['person-01', 'ab'],
    ['person-01', 'ana silva'],
    ['person-01', null],
  ]) {
    await assert.rejects(
      ()=>createAccount(id,username),
      error=>error.status===422,
    )
  }
  assert.equal(fetchMock.mock.callCount(),0)
})
test('30.4.1 • consultar conta existente sem receber senha provisória',async t=>{
  const data={
    id:'person-01',
    linked:true,
    available:false,
    primary:{id:'job-01',name:'Atendente'},
    account:{
      username:'ana.silva',
      active:true,
      member:true,
      mustChangePassword:true,
    },
  }
  t.mock.method(globalThis,'fetch',async()=>{
    return new Response(JSON.stringify({data}),{status:200})
  })
  const result=await accountStatus('person-01')
  assert.equal(result.linked,true)
  assert.equal(result.available,false)
  assert.equal(result.account.mustChangePassword,true)
  assert.equal(Object.hasOwn(result.account,'password'),false)
  assert.equal(Object.hasOwn(result.account,'hash'),false)
  assert.equal(Object.hasOwn(result.account,'temporary'),false)
})
test('30.4.1 • preservar os códigos de erro retornados pelo servidor',async t=>{
  for (const status of [401,403,404,409,422,429,503]) {
    const mock=t.mock.method(globalThis,'fetch',async()=>{
      return new Response(JSON.stringify({error:{status}}),{status})
    })
    try {
      await assert.rejects(
        ()=>accountStatus('person-01'),
        error=>error.status===status,
      )
    } finally {
      mock.mock.restore()
    }
  }
})
test('30.4.1 • não repetir automaticamente uma criação em conflito',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    return new Response(JSON.stringify({error:{status:409}}),{status:409})
  })
  await assert.rejects(
    ()=>createAccount('person-01','ana.silva'),
    error=>error.status===409,
  )
  assert.equal(fetchMock.mock.callCount(),1)
})
test('30.4.1 • não repetir automaticamente uma criação com falha de comunicação',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    throw new TypeError('Network error')
  })
  await assert.rejects(()=>createAccount('person-01','ana.silva'))
  assert.equal(fetchMock.mock.callCount(),1)
})
test('30.4.1 • apresentar mensagens específicas para erros de acesso',()=>{
  assert.match(accountMessage({status:401}),/Sessão/)
  assert.match(accountMessage({status:403}),/autorização/)
  assert.match(accountMessage({status:404}),/Pessoa não encontrada/)
  assert.match(accountMessage({status:409}),/indisponível/)
  assert.match(accountMessage({status:422}),/nome de usuário/)
  assert.match(accountMessage({status:429}),/solicitações/)
  assert.match(accountMessage({status:503}),/temporariamente/)
})
test('30.4.1 • orientar consulta da situação após falha desconhecida',()=>{
  assert.match(accountMessage({}),/situação da conta/)
  assert.match(accountMessage({status:500}),/situação da conta/)
  assert.match(accountMessage({status:503}),/situação da conta/)
})