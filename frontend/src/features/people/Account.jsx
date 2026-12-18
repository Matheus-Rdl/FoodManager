/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Account.jsx
 * @module People
 * @layer UI
 * @description EN: Account creation and linking / PT: Criação e vinculação de contas de acesso
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | Account creation and linking / Criação e vinculação de contas
 */

import { useEffect, useRef, useState } from 'react'
import { FiUserPlus, FiShield, FiRefreshCw, FiEye, FiEyeOff } from 'react-icons/fi'
import { accountStatus, createAccount, accountMessage, normalizeUsername, validUsername } from './model.js'

const date = value => new Date(value).toLocaleString('pt-BR')

export default function Account({ id }) {
  const [account, set] = useState(null)
  const [username, change] = useState('')
  const [credentials, issued] = useState(null)
  const [visible, show] = useState(false)
  const [error, fail] = useState('')
  const [busy, wait] = useState(false)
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
    wait(true); fail('')
    try {
      const result = await createAccount(id, name, c.signal)
      if (c.signal.aborted) return
      issued(result)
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
      if (!c.signal.aborted) wait(false)
    }
  }

  function dismiss() {
    if (busy) return
    if (!window.confirm('A senha provisória não será exibida novamente. Confirma que já guardou as informações necessárias?')) return
    issued(null)
    show(false)
    fail('')
    set(null)
    retry(n => n + 1)
  }

  if (!account && error && !credentials) return <section className="p-card p-account">
    <h2>Conta de acesso</h2>
    <p role="alert">{error}</p>
    <button type="button" disabled={busy} onClick={refresh}><FiRefreshCw />Consultar situação da conta</button>
  </section>

  if (!account && !credentials) return <section className="p-card p-account">
    <h2>Conta de acesso</h2>
    <p role="status">Consultando conta de acesso…</p>
  </section>

  const linked = account?.account

  return <section className="p-card p-account">
    <div className="p-bar">
      <h2><FiShield /> Conta de acesso</h2>
      <span className={account?.linked ? 'p-badge' : 'p-muted'}>
        {account?.linked ? 'Conta vinculada' : 'Sem conta'}
      </span>
    </div>

    <p>As permissões iniciais são definidas pela função principal da pessoa nesta unidade.</p>

    <dl>
      <div><dt>Função principal</dt><dd>{account?.primary?.name || 'Não definida'}</dd></div>
      <div><dt>Situação da conta</dt><dd>{account?.linked ? 'Vinculada' : 'Não criada'}</dd></div>
      {linked && <>
        <div><dt>Nome de usuário</dt><dd>{linked.username}</dd></div>
        <div><dt>Acesso</dt><dd>{linked.active ? 'Ativo' : 'Inativo'}</dd></div>
        <div><dt>Vínculo</dt><dd>{linked.member ? 'Ativo' : 'Inativo'}</dd></div>
        <div><dt>Senha</dt><dd>{linked.mustChangePassword ? 'Alteração obrigatória' : 'Sem alteração obrigatória'}</dd></div>
      </>}
    </dl>

    {account?.linked && !linked && <p>Existe uma conta vinculada, mas seus dados não estão disponíveis nesta unidade.</p>}

    {!account?.linked && !account?.available && !credentials && <p>
      A criação da conta está indisponível. Confira a situação do cadastro, a função principal e suas permissões.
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
            <FiUserPlus />{busy ? 'Criando conta…' : 'Criar conta'}
          </button>
          <button type="button" disabled={busy} onClick={() => change('')}>Limpar</button>
        </div>
      </fieldset>
    </form>}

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
        <div><dt>Primeiro acesso</dt><dd>Alteração obrigatória da senha</dd></div>
      </dl>
      <p>Por segurança, a senha não será exibida novamente após fechar esta seção ou sair da página.</p>
      <button className="p-main" type="button" disabled={busy} onClick={dismiss}>Concluir</button>
    </section>}

    {error && <p role="alert">{error}</p>}

    {!credentials && <div className="p-flex">
      <button type="button" disabled={busy} onClick={refresh}><FiRefreshCw />Atualizar situação</button>
    </div>}
  </section>
}