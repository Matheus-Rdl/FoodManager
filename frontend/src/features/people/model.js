/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/model.js
 * @module People
 * @layer Domain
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

const defaults = { job:'',assignment:'any',query:'', filter:'all', sort:'name', size:10, page:0, scroll:0, cpf:'' }
// EN: Session memory only. PT: Limpar a busca na troca de operador. Nada de dados pessoais na URL.
export const directory = { state:{...defaults}, reset(){ this.state={...defaults} } }
export const displayPhone = value=>value.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')
export const code = n=>String(n).padStart(6,'0')
export const initials = name=>{
  const parts=name.trim().split(/\s+/)
  return (parts[0][0]+(parts.length>1?parts.at(-1)[0]:'')).toUpperCase()
}
const normalize = s=>s.trim().normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
export function pageOf(rows,{query,filter,sort,page,size,job,assignment='any'}) {
  const q=normalize(query)
  const digits=q.replace(/\D/g,'')
  const all=rows.filter(r=>{
    if (job || assignment!=='any') {
      const primary=job?r.primary===job:!!r.primary
      const extra=job?r.extra?.includes(job):!!r.extra?.length
      if (!(assignment==='primary'?primary:assignment==='extra'?extra:primary || extra)) return false
    }
    if (filter==='active' && !r.active) return false
    if (filter==='email' && r.email) return false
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
export const details=[
  ['Identificação',[['name','Nome completo',120],['preferred','Nome de preferência',80],['phone','Telefone / WhatsApp',24,'tel'],['email','E-mail',150,'email']]],
  ['Documentos e nascimento',[['cpf','CPF',14],['rg','RG',30],['birth','Data de nascimento',10,'date']]],
  ['Endereço',[['zip','CEP',9],['street','Logradouro',150],['number','Número',20],['extra','Complemento',100],['district','Bairro',150],['city','Cidade',150],['uf','UF',2]]],
  ['Contato de emergência',[['contact','Nome do contato',120],['relation','Parentesco',50],['emergency','Telefone de emergência',24,'tel']]],
  ['Observações',[['notes','Observações pessoais',500]]],
]
