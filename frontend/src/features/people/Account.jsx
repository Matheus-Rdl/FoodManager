/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Account.jsx
 * @module People
 * @layer UI
 * @description EN: Account creation, linking and lifecycle management / PT: Criação, vinculação e gerenciamento de contas de acesso
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 1.3.1 | Matheus Rodrigues | STYLE | Independent profile cards / Cartões independentes do perfil
 * @history 2026-12-21 | 1.3.0 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 1.2.0 | ERP Company | FEAT | Access profile presentation / Apresentação da aba Acesso
 * @history 2026-12-19 | 1.1.1 | ERP Company | FIX | Technical reset guidance / Orientação de redefinição técnica
 * @history 2026-12-19 | 1.1.0 | Matheus Rodrigues | FEAT | Account lifecycle management / Gerenciamento do ciclo de vida das contas
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 */

import { useEffect, useRef, useState } from 'react'
import { FiUserPlus, FiShield, FiRefreshCw, FiEye, FiEyeOff, FiLock, FiUnlock, FiLogOut, FiUserX, FiCheckCircle } from 'react-icons/fi'
import { accountStatus, createAccount, accountMessage, normalizeUsername, validUsername,
  manageAccount, canAccountAction, accountState, accountSuccess, combinedPermissions } from './model.js'

import { catalogs } from '../settings/services/catalogs.js'

const date = value => new Date(value).toLocaleString('pt-BR')

// EN: Account actions require explicit confirmation and server authorization.
// PT: As ações da conta exigem confirmação explícita e autorização do servidor.
const actions = [
  { key: 'suspend', label: 'Suspender acesso', icon: FiLock,
    confirm: 'Suspender o acesso desta pessoa? As sessões serão encerradas, mas o vínculo profissional será preservado.' },
  { key: 'reactivate', label: 'Reativar acesso', icon: FiUnlock,
    confirm: 'Reativar o acesso desta pessoa? Será necessário realizar um novo login.' },
  { key: 'revokeSessions', label: 'Encerrar sessões', icon: FiLogOut,
    confirm: 'Encerrar todas as sessões desta conta? A pessoa precisará entrar novamente no sistema.' },
  { key: 'terminate', label: 'Encerrar vínculo da conta', icon: FiUserX,
    confirm: 'Encerrar o vínculo desta conta de acesso? O acesso será bloqueado e as sessões serão encerradas. O histórico será preservado.' },
]

// EN: The existing catalog API independently authorizes this read. Never expose
// simulated access or infer legacy denials from the configured function.
// PT: A API existente do catálogo autoriza esta leitura independentemente.
// Não exibir acesso simulado nem inferir vetos legados pelo conjunto da função.
export function JobPermissionSummary({jobs,preview=false}) {
  const [result,setResult]=useState(null)
  const [attempt,retry]=useState(0)
  const ids=jobs.map(job=>job.id)
  const selected=ids.length>0
  const items=result?.catalog?combinedPermissions(result.catalog,ids):null
  useEffect(()=>{
    if (!selected) return
    const controller=new AbortController()
    catalogs(undefined,AbortSignal.any([controller.signal,AbortSignal.timeout(12000)]))
      .then(data=>{
        if (!controller.signal.aborted) setResult({catalog:data})
      }).catch(error=>{
        if (!controller.signal.aborted) setResult({restricted:error.status===403 || error.status===401,items:null})
      })
    return ()=>controller.abort()
  },[selected,attempt])
  return <section className={preview?'p-job-summary':'p-card p-job-summary p-account-permissions'} aria-label={preview?'Prévia das permissões':'Permissões acumuladas'}>
    {preview?<h3>Prévia das permissões{items && ' · '+items.length}</h3>:<h2>Permissões acumuladas{items && ' · '+items.length}</h2>}
    {!selected?<p>Selecione as funções na aba Profissional.</p>:
      !result?<p>Consultando permissões configuradas…</p>:
      items===null?<>
        <p>{result.restricted?'Seu perfil não tem autorização para consultar este conjunto no catálogo.':'Não foi possível consultar o conjunto de permissões da função.'}</p>
        {!result.restricted && <button type="button" onClick={()=>{setResult(null);retry(n=>n+1)}}>Tentar novamente</button>}
      </>:items.length?<ul>{items.map(item=><li key={item.key}>
        <FiCheckCircle aria-hidden="true"/><span>{item.label}</span><small>{item.sources.join(' · ')}</small>
      </li>)}</ul>:<p>Nenhuma ação configurada para estas funções.</p>}
    <p className="p-job-note">Ações configuradas. Bloqueios da conta e restrições de acesso continuam valendo.</p>
  </section>
}

export default function Account({ id }) {
  return <AccountPanel key={id} id={id} />
}

function AccountPanel({ id }) {
  const [account, set] = useState(null)
  const [username, change] = useState('')
  const [credentials, issued] = useState(null)
  const [visible, show] = useState(false)
  const [error, fail] = useState('')
  const [success, notify] = useState('')
  const [busy, wait] = useState(false)
  const [operation, performing] = useState('')
  const [attempt, retry] = useState(0)
  const pending = useRef(null)

  // EN: Keep credentials in component memory only.
  // PT: Manter as credenciais somente na memória do componente.
  useEffect(() => {
    return () => {
      pending.current?.abort()
      pending.current = null
    }
  }, [])

  useEffect(() => {
    const c = new AbortController()
    accountStatus(id, c.signal).then(result => {
      if (!c.signal.aborted) set(result)
    }).catch(e => {
      if (!c.signal.aborted) fail(accountMessage(e))
    })
    return () => c.abort()
  }, [id, attempt])

  function refresh() {
    if (pending.current || credentials) return
    fail('')
    notify('')
    set(null)
    retry(n => n + 1)
  }

  async function submit(e) {
    e.preventDefault()
    if (pending.current || busy || credentials || !account?.available || !validUsername(username)) return
    const name = normalizeUsername(username)
    if (!window.confirm('Criar a conta de acesso para esta pessoa com o usuário ' + name + '?')) return
    const c = new AbortController()
    pending.current = c
    performing('create')
    wait(true); fail(''); notify('')
    try {
      const result = await createAccount(id, name, c.signal)
      if (c.signal.aborted) return
      issued({ ...result, action: 'create' })
      show(false)
      change('')
      set(current => ({
        ...current, linked: true, available: false, account: {
          username: result.username, active: true, member: true, mustChangePassword: true
        }
      }))
      // EN: Confirm the persisted account without discarding the issued password.
      // PT: Confirmar a conta persistida sem descartar a senha emitida.
      try {
        const current = await accountStatus(id, c.signal)
        if (!c.signal.aborted) set(current)
      } catch (e) {
        if (!c.signal.aborted) fail(accountMessage(e))
      }
    } catch (e) {
      if (!c.signal.aborted) {
        fail(accountMessage(e))
        set(null)
      }
    } finally {
      if (pending.current === c) pending.current = null
      if (!c.signal.aborted) {
        wait(false)
        performing('')
      }
    }
  }

  // EN: Execute only actions explicitly authorized by the current account status.
  // PT: Executar somente ações autorizadas explicitamente pela situação atual da conta.
  async function execute(action) {
    if (pending.current || busy || credentials || !canAccountAction(account, action.key)) return
    if (!window.confirm(action.confirm)) return
    const c = new AbortController()
    pending.current = c
    performing(action.key)
    wait(true); fail(''); notify('')
    try {
      await manageAccount(id, action.key, c.signal)
      if (c.signal.aborted) return

      notify(accountSuccess(action.key))
      set(null)

      // EN: Refresh authoritative state without repeating the operation.
      // PT: Atualizar a situação oficial sem repetir a operação.
      try {
        const current = await accountStatus(id, c.signal)
        if (!c.signal.aborted) set(current)
      } catch (e) {
        if (!c.signal.aborted) fail(accountMessage(e))
      }
    } catch (e) {
      if (!c.signal.aborted) {
        fail(accountMessage(e))
        set(null)
      }
    } finally {
      if (pending.current === c) pending.current = null
      if (!c.signal.aborted) {
        wait(false)
        performing('')
      }
    }
  }

  function dismiss() {
    if (busy) return
    if (!window.confirm('A senha provisória não será exibida novamente. Confirma que já guardou as informações necessárias?')) return
    issued(null)
    show(false)
    fail('')
    notify('')
    set(null)
    retry(n => n + 1)
  }

  if (!account && error && !credentials) return <section className="p-card p-account">
    <h2>Acesso ao sistema</h2>
    {success && <p role="status">{success}</p>}
    <p role="alert">{error}</p>
    <button type="button" disabled={busy} onClick={refresh}><FiRefreshCw />Consultar situação da conta</button>
  </section>

  if (!account && !credentials) return <section className="p-card p-account">
    <h2>Acesso ao sistema</h2>
    {success && <p role="status">{success}</p>}
    <p role="status">Consultando conta de acesso…</p>
  </section>

  const linked = account?.account
  const state = accountState(account)
  const availableActions = actions.filter(action => canAccountAction(account, action.key))

  return <div className="p-profile-stack p-account" aria-busy={busy}>
    <section className="p-card p-account-summary">
    <div className="p-bar">
      <h2><FiShield /> Acesso ao sistema</h2>
      {!linked && <span className="p-muted" data-state={state.key}>{state.label}</span>}
    </div>

    <p>O login é opcional. As funções definem as permissões das contas gerenciadas.</p>

    {linked && <div className="p-account-identity"><span><strong>{linked.username}</strong><small>Conta de acesso</small></span>
      <span className={account?.linked ? 'p-badge' : 'p-muted'} data-state={state.key}>{state.label}</span></div>}

    <dl>
      <div><dt>Funções</dt><dd>{account?.jobs?.map(j=>j.name).join(', ') || 'Sem função'}</dd></div>
      <div><dt>Situação da conta</dt><dd>{state.label}</dd></div>
      {linked && <>
        <div><dt>Acesso</dt><dd>{linked.active ? 'Ativo' : 'Inativo'}</dd></div>
        <div><dt>Vínculo</dt><dd>{linked.member ? 'Ativo' : 'Inativo'}</dd></div>
        <div><dt>Senha</dt><dd>{linked.requiresReset ? 'Redefinição necessária' :
          linked.mustChangePassword ? 'Alteração obrigatória' : 'Sem alteração obrigatória'}</dd></div>
      </>}
    </dl>

    {account?.linked && !linked && <p>Existe uma conta vinculada, mas seus dados não estão disponíveis nesta unidade.</p>}
    </section>

    {account?.review?<section className="p-card p-account-permissions"><h2>Permissões acumuladas</h2><p>Revise e confirme as funções em Profissional para combinar as permissões. O acesso anterior foi preservado.</p></section>:
      account?.jobs?<JobPermissionSummary key={account.jobs.map(j=>j.id).join()} jobs={account.jobs}/>:
      <section className="p-card p-account-permissions"><h2>Permissões acumuladas</h2><p>Conjunto de permissões indisponível.</p></section>}

    <section className="p-card p-account-management">
    <h2>Gerenciar acesso</h2>

    {!account?.linked && !account?.available && !credentials && <p>
      A criação da conta está indisponível. Confira a situação do cadastro, as funções e suas permissões.
    </p>}

    {account?.available && !account.linked && !credentials && <form onSubmit={submit}>
      <fieldset disabled={busy}>
        <h3>Criar conta de acesso</h3>
        <label>Nome de usuário
          <input required type="text" minLength={3} maxLength={128}
            autoComplete="off" autoCapitalize="none" spellCheck={false}
            placeholder="Ex.: maria.silva"
            value={username} onChange={e => change(e.target.value)} />
        </label>
        <small>Utilize letras sem acentos, números, pontos, hífens ou sublinhados. Mínimo de 3 caracteres.</small>
        <p>A senha provisória será gerada automaticamente e terá validade de 24 horas.</p>
        <div className="p-flex">
          <button className="p-main" disabled={busy || !validUsername(username)}>
            <FiUserPlus />{operation === 'create' ? 'Criando conta…' : 'Criar conta'}
          </button>
          <button type="button" disabled={busy} onClick={() => change('')}>Limpar</button>
        </div>
      </fieldset>
    </form>}

    {linked && !credentials && linked.manageable !== true && <p className="p-muted">
      Esta conta não pode ser gerenciada por seu perfil nesta unidade.
    </p>}

    {linked && !credentials && linked.manageable === true && <details className="p-account-actions" open>
      <summary>Operações disponíveis</summary>
      <p>As operações disponíveis dependem da situação da conta e das suas permissões.</p>

      {linked.active === false && linked.member === true && <p>
        O acesso está suspenso. O cadastro e o vínculo profissional permanecem preservados.
      </p>}

      {linked.requiresReset === true && <p>
        A conta necessita de uma nova senha provisória. Solicite a redefinição ao administrador técnico.
      </p>}

      {availableActions.length > 0 ? <div className="p-flex">
        {availableActions.map(action => {
          const Icon = action.icon
          return <button key={action.key} type="button"
            className={action.key === 'terminate' ? 'p-account-danger' :
              action.key === 'reactivate' ? 'p-main' : undefined}
            disabled={busy}
            onClick={() => execute(action)}>
            <Icon />{operation === action.key ? 'Processando…' : action.label}
          </button>
        })}
      </div> : <p className="p-muted">Nenhuma operação disponível para a situação atual da conta.</p>}
    </details>}

    {credentials && <section className="p-credentials" aria-label="Credenciais provisórias">
      <h3>Conta criada com sucesso</h3>
      <p role="status">Entregue as credenciais diretamente à pessoa autorizada.</p>
      <label>Nome de usuário
        <input readOnly value={credentials.username} autoComplete="off" />
      </label>
      <label>Senha provisória
        <div className="p-flex">
          <input readOnly type={visible ? 'text' : 'password'}
            value={credentials.password} autoComplete="off" spellCheck={false} />
          <button type="button" aria-label={visible ? 'Ocultar senha' : 'Exibir senha'}
            onClick={() => show(v => !v)}>
            {visible ? <FiEyeOff /> : <FiEye />}{visible ? 'Ocultar' : 'Exibir'}
          </button>
        </div>
      </label>
      <dl>
        <div><dt>Válida até</dt><dd>{date(credentials.expiresAt)}</dd></div>
        <div><dt>Próximo acesso</dt><dd>Alteração obrigatória da senha</dd></div>
      </dl>
      <p>Por segurança, a senha não será exibida novamente após fechar esta seção ou sair da página.</p>
      <button className="p-main" type="button" disabled={busy} onClick={dismiss}>Concluir</button>
    </section>}

    {success && !credentials && <p className="p-account-success" role="status">{success}</p>}

    {error && <p role="alert">{error}</p>}

    {!credentials && <div className="p-flex">
      <button type="button" disabled={busy} onClick={refresh}><FiRefreshCw />Atualizar situação</button>
    </div>}
    </section>
  </div>
}