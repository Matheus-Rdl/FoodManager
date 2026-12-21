/* ERP COMPANY — FOODMANAGER
 * @file tests/people.test.mjs
 * @module People
 * @layer Tests
 * @description EN: People directory, professional assignments and account lifecycle / PT: Cadastro de pessoas, vínculos profissionais e ciclo de vida das contas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 1.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.4.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 1.3.1 | ERP Company | FIX | Technical reset regression / Regressão de redefinição técnica
 * @history 2026-12-19 | 1.3.0 | Matheus Rodrigues | TEST | Account authorization and lifecycle management / Autorização e gerenciamento do ciclo de vida das contas
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | TEST | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  pageOf, code, initials, validCpf, directory, message,
  normalizeUsername, validUsername, accountStatus, createAccount, accountMessage,
  canManageAccount, validAccountAction, canAccountAction, manageAccount,
  accountState, accountSuccess,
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
  assert.deepEqual(select({query:'Luz',filter:'active'}).rows.map(r=>r.code),[2,3])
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
test('30.5 • funções sem hierarquia, sem função, situação e acesso',()=>{
  const team=[{...rows[0],jobIds:['a','b'],accountState:'suspended'},
    {...rows[1],jobIds:['b'],accountState:'none'},{...rows[2],accountState:'active'}]
  const find=filters=>pageOf(team,{...directory.state,...filters}).all.map(p=>p.code)
  assert.deepEqual(find({job:'b'}),[1,3])
  assert.deepEqual(find({job:'none'}),[2])
  assert.deepEqual(find({filter:'inactive'}),[1])
  assert.deepEqual(find({accessFilter:'active'}),[2])
  assert.deepEqual(find({job:'b',accessFilter:'suspended'}),[3])
  assert.deepEqual(find({accessFilter:'none'}),[1])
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

// EN: Account authorization and lifecycle management.
// PT: Autorização e gerenciamento do ciclo de vida das contas.

const accountPermissions={
  read:true,
  full:true,
  link:true,
  manageAccount:true,
}
const localPerson={id:'person-01',shared:false}
const lifecycleActions=['suspend','reactivate','revokeSessions','terminate']

const linkedAccount={
  id:'person-01',
  linked:true,
  available:false,
  primary:{id:'job-01',name:'Atendente'},
  account:{
    username:'ana.silva',
    active:true,
    member:true,
    manageable:true,
    mustChangePassword:false,
    requiresReset:false,
    actions:{
      suspend:true,
      reactivate:false,
      resetPassword:true,
      revokeSessions:true,
      terminate:true,
    },
  },
}

test('30.4.2 • permitir aba de conta somente com autorização explícita',()=>{
  assert.equal(canManageAccount({access:accountPermissions},localPerson),true)
  for (const key of Object.keys(accountPermissions)) {
    assert.equal(canManageAccount({
      access:{...accountPermissions,[key]:false},
    },localPerson),false)
  }
})
test('30.4.2 • não presumir autorização de gerenciamento ausente',()=>{
  assert.equal(canManageAccount({
    access:{read:true,full:true,link:true},
  },localPerson),false)
  assert.equal(canManageAccount({
    access:{...accountPermissions,manageAccount:1},
  },localPerson),false)
  assert.equal(canManageAccount({
    access:{...accountPermissions,manageAccount:'true'},
  },localPerson),false)
})
test('30.4.2 • impedir gerenciamento de pessoas compartilhadas',()=>{
  assert.equal(canManageAccount({
    access:accountPermissions,
  },{...localPerson,shared:true}),false)
})
test('30.4.2 • impedir abertura da aba sem pessoa ou permissões',()=>{
  assert.equal(canManageAccount(null,localPerson),false)
  assert.equal(canManageAccount({},localPerson),false)
  assert.equal(canManageAccount({access:accountPermissions},null),false)
  assert.equal(canManageAccount({access:accountPermissions},undefined),false)
})
test('30.4.2 • reconhecer somente operações previstas de gerenciamento',()=>{
  for (const action of lifecycleActions) {
    assert.equal(validAccountAction(action),true)
  }
  for (const action of [
    '',null,undefined,123,'delete','grant','owner',
    'syncPermissions','Suspend',' suspend ',
    '__proto__','constructor',{},
  ]) {
    assert.equal(validAccountAction(action),false)
  }
})
test('30.4.2 • exibir somente ações autorizadas pelo servidor',()=>{
  assert.equal(canAccountAction(linkedAccount,'suspend'),true)
  assert.equal(canAccountAction(linkedAccount,'reactivate'),false)
  assert.equal(canAccountAction(linkedAccount,'resetPassword'),false)
  assert.equal(canAccountAction(linkedAccount,'revokeSessions'),true)
  assert.equal(canAccountAction(linkedAccount,'terminate'),true)
  assert.equal(canAccountAction(linkedAccount,'delete'),false)
})
test('30.4.2 • impedir operações em contas não gerenciáveis',()=>{
  const status={
    ...linkedAccount,
    account:{...linkedAccount.account,manageable:false},
  }
  for (const action of lifecycleActions) {
    assert.equal(canAccountAction(status,action),false)
  }
})
test('30.4.2 • não presumir ações quando a autorização estiver ausente',()=>{
  for (const status of [
    null,
    undefined,
    {},
    {linked:false,account:null},
    {linked:true,account:null},
    {...linkedAccount,linked:false},
    {...linkedAccount,account:{...linkedAccount.account,manageable:undefined}},
    {...linkedAccount,account:{...linkedAccount.account,actions:undefined}},
    {...linkedAccount,account:{...linkedAccount.account,actions:{suspend:1}}},
    {...linkedAccount,account:{...linkedAccount.account,actions:{suspend:'true'}}},
  ]) {
    assert.equal(canAccountAction(status,'suspend'),false)
  }
})
test('30.4.2 • distinguir conta inexistente, restrita e desconhecida',()=>{
  assert.equal(accountState(null).key,'unknown')
  assert.equal(accountState({linked:false,account:null}).key,'unlinked')
  assert.equal(accountState({linked:true,account:null}).key,'restricted')
  assert.equal(accountState({linked:true,account:{}}).key,'unknown')
})
test('30.4.2 • identificar conta ativa e primeiro acesso pendente',()=>{
  assert.deepEqual(accountState(linkedAccount),{
    key:'active',
    label:'Conta ativa',
  })
  const status={
    ...linkedAccount,
    account:{...linkedAccount.account,mustChangePassword:true},
  }
  assert.deepEqual(accountState(status),{
    key:'temporary',
    label:'Primeiro acesso pendente',
  })
})
test('30.4.2 • identificar necessidade de redefinição da senha',()=>{
  const status={
    ...linkedAccount,
    account:{
      ...linkedAccount.account,
      mustChangePassword:true,
      requiresReset:true,
    },
  }
  assert.deepEqual(accountState(status),{
    key:'reset',
    label:'Redefinição de senha necessária',
  })
})
test('30.4.2 • distinguir suspensão de encerramento do vínculo',()=>{
  const suspended={
    ...linkedAccount,
    account:{...linkedAccount.account,active:false,member:true},
  }
  const terminated={
    ...linkedAccount,
    account:{...linkedAccount.account,active:false,member:false},
  }
  assert.deepEqual(accountState(suspended),{
    key:'suspended',
    label:'Conta suspensa',
  })
  assert.deepEqual(accountState(terminated),{
    key:'terminated',
    label:'Vínculo encerrado',
  })
})
test('30.4.2 • priorizar vínculo encerrado sobre outros estados',()=>{
  const status={
    ...linkedAccount,
    account:{
      ...linkedAccount.account,
      active:true,
      member:false,
      requiresReset:true,
      mustChangePassword:true,
    },
  }
  assert.equal(accountState(status).key,'terminated')
})
test('30.4.2 • consultar estado e permissões sem alterar os dados originais',()=>{
  const original=structuredClone(linkedAccount)
  accountState(linkedAccount)
  for (const action of lifecycleActions) {
    canAccountAction(linkedAccount,action)
  }
  assert.deepEqual(linkedAccount,original)
})
test('30.4.2 • enviar somente identificador e operação ao gerenciar conta',async t=>{
  const calls=[]
  const data={active:false,requiresReset:false}
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options})
    return new Response(JSON.stringify({data}),{status:200})
  })
  const result=await manageAccount('person-01','suspend')
  assert.deepEqual(result,data)
  assert.equal(calls.length,1)
  assert.equal(calls[0].url,'/api/v1/people/account/manage')
  assert.equal(calls[0].options.method,'POST')
  assert.equal(calls[0].options.cache,'no-store')
  assert.equal(calls[0].options.credentials,'same-origin')
  assert.equal(calls[0].options.redirect,'error')
  assert.deepEqual(JSON.parse(calls[0].options.body),{
    id:'person-01',
    action:'suspend',
  })
})
test('30.4.2 • manter o mesmo contrato de requisição para todas as operações',async t=>{
  const calls=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,body:JSON.parse(options.body)})
    return new Response(JSON.stringify({data:{}}),{status:200})
  })
  for (const action of lifecycleActions) {
    await manageAccount('person-01',action)
  }
  assert.deepEqual(calls,lifecycleActions.map(action=>({
    url:'/api/v1/people/account/manage',
    body:{id:'person-01',action},
  })))
})
test('30.4.2 • rejeitar operações inválidas antes da comunicação',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    assert.fail('A requisição não deveria ser executada')
  })
  for (const [id,action] of [
    ['','suspend'],
    [' ','suspend'],
    [null,'suspend'],
    [undefined,'suspend'],
    [123,'suspend'],
    ['person-01',''],
    ['person-01',null],
    ['person-01',undefined],
    ['person-01','delete'],
    ['person-01','grant'],
    ['person-01','syncPermissions'],
    ['person-01',{action:'suspend'}],
  ]) {
    await assert.rejects(
      ()=>manageAccount(id,action),
      error=>error.status===422,
    )
  }
  assert.equal(fetchMock.mock.callCount(),0)
})
test('30.4.2 • preservar erros de gerenciamento retornados pelo servidor',async t=>{
  for (const status of [401,403,404,409,422,429,503]) {
    const mock=t.mock.method(globalThis,'fetch',async()=>{
      return new Response(JSON.stringify({error:{status}}),{status})
    })
    try {
      await assert.rejects(
        ()=>manageAccount('person-01','suspend'),
        error=>error.status===status,
      )
      assert.equal(mock.mock.callCount(),1)
    } finally {
      mock.mock.restore()
    }
  }
})
test('30.4.2 • não repetir operações em caso de falha de comunicação',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    throw new TypeError('Network error')
  })
  for (const action of lifecycleActions) {
    await assert.rejects(()=>manageAccount('person-01',action))
  }
  assert.equal(fetchMock.mock.callCount(),lifecycleActions.length)
})
test('30.4.2 • respeitar cancelamento da solicitação de gerenciamento',async t=>{
  const controller=new AbortController()
  const fetchMock=t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(options.signal.aborted,true)
    throw options.signal.reason
  })
  controller.abort()
  await assert.rejects(
    ()=>manageAccount('person-01','suspend',controller.signal),
    error=>error.name==='AbortError',
  )
  assert.equal(fetchMock.mock.callCount(),1)
})
test('30.4.2 • redefinição técnica não pode ser solicitada pela gestão de pessoas',async t=>{
  const fetchMock=t.mock.method(globalThis,'fetch',async()=>{
    assert.fail('A redefinição técnica não deve utilizar esta rota')
  })
  const original=structuredClone(directory.state)
  await assert.rejects(()=>manageAccount('person-01','resetPassword'),{status:422})
  assert.equal(fetchMock.mock.callCount(),0)
  assert.deepEqual(directory.state,original)
})
test('30.4.2 • apresentar mensagens específicas das operações concluídas',()=>{
  assert.match(accountSuccess('suspend'),/suspensa/)
  assert.match(accountSuccess('reactivate'),/reativada/)
  assert.match(accountSuccess('revokeSessions'),/Sessões encerradas/)
  assert.match(accountSuccess('terminate'),/Vínculo/)
})
test('30.4.2 • não expor informações sensíveis nas mensagens de erro',()=>{
  const error={
    status:403,
    message:'Senha-Ficticia-123!',
    password:'Senha-Ficticia-123!',
    passwordHash:'hash-ficticio',
    token:'token-ficticio',
  }
  const result=accountMessage(error)
  assert.match(result,/autorização/)
  assert.equal(result.includes(error.password),false)
  assert.equal(result.includes(error.passwordHash),false)
  assert.equal(result.includes(error.token),false)
})