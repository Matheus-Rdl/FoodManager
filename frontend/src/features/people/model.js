/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/model.js
 * @module People
 * @layer Domain
 * @description EN: People directory, personal records and account linking / PT: Cadastro, consulta de pessoas e vinculação de contas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.6.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.6.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 1.6.0 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 * @history 2026-12-21 | 1.5.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 1.4.0 | ERP Company | FEAT | Profile tabs and configured job permissions / Abas e permissões configuradas da função
 * @history 2026-12-19 | 1.3.1 | ERP Company | FIX | Restrict business account actions / Restringir operações comerciais de contas
 * @history 2026-12-19 | 1.3.0 | Matheus Rodrigues | FEAT | Account lifecycle management / Gerenciamento do ciclo de vida das contas
 * @history 2026-12-18 | 1.2.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 * @history 2026-12-18 | 1.1.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

const defaults = { job:'',accessFilter:'',query:'', filter:'all', sort:'name', size:10, page:0, scroll:0, cpf:'' }
// EN: Profile labels are independent from their established route identifiers.
// PT: Rótulos do perfil independem dos identificadores de rota existentes.
export const profileTabs=Object.freeze({resumo:'Visão geral',dados:'Dados pessoais',profissional:'Profissional',conta:'Acesso'})
export const canReadHistory=()=>false
export const validProfileTab=tab=>Object.hasOwn(profileTabs,tab) || tab==='historico'
export const visibleProfileTabs=(data,person)=>Object.entries(profileTabs)
  .filter(([key])=>key!=='conta' || canManageAccount(data,person))

// EN: Session memory only. PT: Limpar a busca na troca de operador. Nada de dados pessoais na URL.
export const directory = { state:{...defaults}, reset(){ this.state={...defaults} } }
export const displayPhone = value=>value.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')
export const code = n=>String(n).padStart(6,'0')
export const initials = name=>{
  const parts=name.trim().split(/\s+/)
  return (parts[0][0]+(parts.length>1?parts.at(-1)[0]:'')).toUpperCase()
}
const normalize = s=>s.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function pageOf(rows,{query,filter,sort,page,size,job,accessFilter=''}) {
  const q=normalize(query)
  const digits=q.replace(/\D/g,'')
  const all=rows.filter(r=>{
    const ids=r.jobIds ?? []
    if (job==='none' ? ids.length>0 : job && !ids.includes(job)) return false
    if (accessFilter && r.accountState!==accessFilter) return false
    if (filter==='active' && !r.active) return false
    if (filter==='inactive' && r.active) return false
    return normalize([r.name,r.preferred,code(r.code)].join(' ')).includes(q) ||
      (!!digits && /^[\d +()-]+$/.test(q) && r.phone.replace(/\D/g,'').includes(digits))
  }).sort((a,b)=>sort==='code'?a.code-b.code:sort==='recent'?b.code-a.code:
    (sort==='desc'?-1:1)*a.name.localeCompare(b.name,'pt-BR') || a.code-b.code)
  const pages=Math.max(1,Math.ceil(all.length/size))
  const current=Math.min(page,pages-1)
  return {all,pages,current,rows:all.slice(current*size,(current+1)*size)}
}
export function validCpf(value) {
  if (!value) return true
  if (!/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(value)) return false
  const d=value.replace(/\D/g,'')
  return !/^(\d)\1+$/.test(d) && [9,10].every(n=>
    (d.slice(0,n).split('').reduce((sum,k,i)=>sum+Number(k)*(n+1-i),0)*10%11)%10===Number(d[n]))
}
export const message = e=>({
  401:'Sessão encerrada. Entre novamente.',
  403:'Acesso indisponível para este perfil.',
  404:'Pessoa não encontrada nesta unidade.',
  409:'CPF já cadastrado ou versão alterada por outro operador. Confira os dados e atualize antes de tentar novamente.',
  413:'Cadastro muito grande. Reduza a foto ou os campos adicionais.',
  422:'Confira os dados pessoais, as datas, os telefones e o endereço.',
}[e.status] || 'Falha de comunicação. Confira a lista antes de repetir a operação.')
export async function request(path='',payload,signal) {
  const timeout=AbortSignal.timeout(15000)
  const response=await fetch('/api/v1/people'+path,{
    credentials:'same-origin',cache:'no-store',redirect:'error',
    signal:signal?AbortSignal.any([signal,timeout]):timeout,
    ...(payload?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}:{})
  })
  if (!response.ok) throw Object.assign(new Error('people'),{status:response.status})
  return (await response.json()).data
}
export const postal=(zip,signal)=>request('/cep',{zip},signal)

// EN: Normalize usernames according to the server contract.
// PT: Normalizar nomes de usuário conforme o contrato do servidor.
export const normalizeUsername=value=>typeof value==='string'?value.trim().toLowerCase():''
export const validUsername=value=>/^[a-z0-9][a-z0-9._-]{2,127}$/.test(normalizeUsername(value))

// EN: Account requests contain only the person identifier and username.
// PT: Solicitações de conta contêm somente o identificador da pessoa e o nome de usuário.
export const accountStatus=(id,signal)=>request('/account',{id},signal)
export async function createAccount(id,username,signal) {
  if (typeof id!=='string' || !id.trim() || !validUsername(username)) {
    throw Object.assign(new Error('account'),{status:422})
  }
  return request('/account/create',{id,username:normalizeUsername(username)},signal)
}

// EN: Account management requires explicit authority from the server.
// PT: O gerenciamento de contas exige autorização explícita do servidor.
export const canManageAccount=(data,person)=>!!(person && !person.shared &&
  data?.access?.read===true && data.access.full===true &&
  data.access.link===true && data.access.manageAccount===true)

// EN: Read configured rights, not effective account authorization or simulated grants.
// PT: Ler direitos configurados, não a autorização efetiva da conta ou concessões simuladas.
export function jobPermissions(catalog,jobId) {
  if (typeof jobId!=='string' || !jobId || !Array.isArray(catalog?.entries) ||
      !Array.isArray(catalog?.jobOptions?.choices)) return null
  const job=catalog.entries.find(entry=>entry.id===jobId && entry.type==='job_function' && entry.active===true)
  if (!Array.isArray(job?.actions) || new Set(job.actions).size!==job.actions.length) return null
  const choices=catalog.jobOptions.choices
  const selected=job.actions.map(key=>choices.find(choice=>choice.key===key))
  if (selected.some(choice=>typeof choice?.label!=='string' || typeof choice?.key!=='string')) return null
  return selected.map(({key,label})=>({key,label}))
}

// EN: Group shared actions without treating the preview as an authorization.
// PT: Agrupar ações comuns sem tratar a prévia como autorização.
export function combinedPermissions(catalog,ids) {
  const items=new Map()
  for (const id of new Set(ids)) {
    const permissions=jobPermissions(catalog,id)
    if (!permissions) return null
    const name=catalog.entries.find(job=>job.id===id).name
    for (const action of permissions) {
      if (!items.has(action.key)) items.set(action.key,{...action,sources:[]})
      items.get(action.key).sources.push(name)
    }
  }
  return [...items.values()]
}

// EN: Known lifecycle actions. The server remains responsible for authorization.
// PT: Ações conhecidas do ciclo de vida. O servidor permanece responsável pela autorização.
const accountActions=new Set(['suspend','reactivate','revokeSessions','terminate'])
export const validAccountAction=action=>accountActions.has(action)

export const canAccountAction=(status,action)=>validAccountAction(action) &&
  status?.linked===true && status.account?.manageable===true &&
  status.account.actions?.[action]===true

// EN: Never send credentials, permissions or scope in account management requests.
// PT: Nunca enviar credenciais, permissões ou escopo nas solicitações de gerenciamento.
export async function manageAccount(id,action,signal) {
  if (typeof id!=='string' || !id.trim() || !validAccountAction(action)) {
    throw Object.assign(new Error('account'),{status:422})
  }
  return request('/account/manage',{id,action},signal)
}

// EN: Display account state without inferring access permissions.
// PT: Exibir a situação da conta sem presumir permissões de acesso.
export function accountState(status) {
  if (!status) return {key:'unknown',label:'Situação indisponível'}
  if (status.linked===false) return {key:'unlinked',label:'Sem conta de acesso'}
  if (status.linked!==true || !status.account) return {key:'restricted',label:'Conta vinculada — acesso restrito'}
  const account=status.account
  if (account.member===false) return {key:'terminated',label:'Vínculo encerrado'}
  if (account.active===false) return {key:'suspended',label:'Conta suspensa'}
  if (account.active!==true || account.member!==true) return {key:'unknown',label:'Situação indisponível'}
  if (account.requiresReset===true) return {key:'reset',label:'Redefinição de senha necessária'}
  if (account.mustChangePassword===true) return {key:'temporary',label:'Primeiro acesso pendente'}
  return {key:'active',label:'Conta ativa'}
}

// EN: Account-specific messages must not expose authentication secrets.
// PT: Mensagens específicas da conta não devem expor segredos de autenticação.
export const accountMessage=e=>({
  401:'Sessão encerrada. Entre novamente.',
  403:'Você não possui autorização para gerenciar esta conta.',
  404:'Pessoa não encontrada nesta unidade.',
  409:'Nome de usuário indisponível, pessoa já vinculada ou situação da conta alterada. Atualize os dados antes de continuar.',
  422:'Confira o nome de usuário, a operação solicitada, a situação da pessoa e as funções.',
  429:'Muitas solicitações. Aguarde antes de tentar novamente.',
  503:'Serviço temporariamente indisponível. Consulte a situação da conta antes de repetir a operação.',
}[e.status] || 'Não foi possível confirmar a operação. Consulte a situação da conta antes de tentar novamente.')

// EN: Lifecycle messages describe confirmed operations only.
// PT: Mensagens do ciclo de vida descrevem somente operações confirmadas.
export const accountSuccess=action=>({
  suspend:'Conta suspensa com sucesso. As sessões anteriores foram encerradas.',
  reactivate:'Conta reativada com sucesso. Um novo login será necessário.',
  revokeSessions:'Sessões encerradas com sucesso. Um novo login será necessário.',
  terminate:'Vínculo da conta encerrado com sucesso.',
}[action] || 'Operação concluída com sucesso.')

export const details=[
  ['Identificação',[['name','Nome completo',120],['preferred','Nome de preferência',80],['phone','Telefone / WhatsApp',24,'tel'],['email','E-mail',150,'email']]],
  ['Documentos e nascimento',[['cpf','CPF',14],['rg','RG',30],['birth','Data de nascimento',10,'date']]],
  ['Endereço',[['zip','CEP',9],['street','Logradouro',150],['number','Número',20],['extra','Complemento',100],['district','Bairro',150],['city','Cidade',150],['uf','UF',2]]],
  ['Contato de emergência',[['contact','Nome do contato',120],['relation','Parentesco',50],['emergency','Telefone de emergência',24,'tel']]],
  ['Observações',[['notes','Observações pessoais',500]]],
]