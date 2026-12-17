/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/pages/Devices.jsx
 * @module Authentication
 * @layer UI
 * @description EN: Session and device controls / PT: Controle de sessão e dispositivos
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 */

import { useContext, useEffect, useEffectEvent, useRef, useState } from 'react'
import { DeviceAccess } from '../services/session.js'

const labels = { pending: 'Pendente', authorized: 'Autorizado', suspended: 'Suspenso' }

export default function Devices({ close }) {
  const { api, controls, lock, warning } = useContext(DeviceAccess)
  const dialog = useRef(null)
  const [items, setItems] = useState([])
  const [selection, select] = useState(null)
  const [message, inform] = useState('')
  const [busy, setBusy] = useState(true)
  const request = useRef(0)

  async function refresh(notice = '') {
    const id = ++request.current
    setBusy(true)
    select(null)
    const result = await api.devices()
    if (request.current !== id) return
    if (result.denied) return lock(true)
    setItems(result.items?.filter(item => Object.hasOwn(labels, item.state)) ?? [])
    inform(result.items ? notice : 'Não foi possível consultar os navegadores. Confira o acesso e atualize a lista.')
    setBusy(false)
  }

  const load = useEffectEvent(() => { void refresh() })
  useEffect(() => {
    const sequence = request
    const node = dialog.current
    node.showModal()
    const timer = setTimeout(() => load(), 0)
    return () => {
      sequence.current++
      clearTimeout(timer)
      node.close()
    }
  }, [])

  async function confirm(event) {
    event.preventDefault()
    if (busy) return
    const form = new FormData(event.currentTarget)
    const value = field => String(form.get(field) ?? '').trim()
    const { item, approve } = selection
    if (!value('detail') || (approve && !value('name'))) {
      inform('Preencha os campos sem usar apenas espaços.')
      return
    }
    const id = ++request.current
    setBusy(true)
    const result = approve ? await api.approve(item.id, value('name'), value('detail'))
      : await api.revoke(item.id, value('detail'))
    if (id !== request.current) return
    if (result.denied) return lock(true)
    await refresh(result.done ? (approve ? 'Navegador autorizado.' : 'Acesso revogado.')
      : 'Alteração não confirmada. Confira a lista antes de tentar novamente.')
  }

  return (
    <dialog ref={dialog} className="fm-devices" aria-labelledby="devices-title"
      onCancel={event => { event.preventDefault(); close() }}>
      <div className="fm-device-row">
        <h2 id="devices-title">Navegadores</h2>
        <button onClick={close}>Fechar</button>
      </div>
      {warning && <p role="alert">Sessão próxima do vencimento. Após 12 horas é preciso entrar novamente.</p>}
      <p role="status">{busy ? 'Aguarde…' : message}</p>
      {selection ? <form onSubmit={confirm}>
        <strong>{selection.approve ? 'Autorizar sem data de expiração' : 'Revogar acesso'} · {selection.item.name}</strong>
        <code>{selection.item.id}</code>
        {selection.approve && <label>Nome do dispositivo<input name="name" maxLength={64} required placeholder="Tablet do balcão" /></label>}
        <label>{selection.approve ? 'Finalidade' : 'Motivo da revogação'}<input name="detail" maxLength={128} required /></label>
        <label><input type="checkbox" required /> {selection.approve
          ? 'Conferi o identificador no navegador solicitante e autorizo o acesso.'
          : 'Confirmo a revogação. Para voltar, será necessária nova autorização.'}</label>
        <div className="fm-device-row">
          <button type="button" disabled={busy} onClick={() => select(null)}>Cancelar</button>
          <button disabled={busy} type="submit">Confirmar {selection.approve ? 'autorização' : 'revogação'}</button>
        </div>
      </form> : <>
        <div className="fm-device-row"><span>Unidade atual</span>
          <button disabled={busy} onClick={() => refresh()}>Atualizar lista</button></div>
        {items.map(item => <section key={item.id}>
          <strong>{item.name || 'Nova solicitação'} · {labels[item.state]}</strong>
          <p>{item.purpose}</p><code>{item.id}</code>
          {item.id === controls.current ? <small>Este navegador</small> : <div className="fm-device-row">
            {item.state === 'pending' && controls.approve &&
              <button disabled={busy} onClick={() => select({ item, approve: true })}>Autorizar</button>}
            {controls.revoke && <button disabled={busy} onClick={() => select({ item, approve: false })}>Revogar</button>}
          </div>}
        </section>)}
      </>}
    </dialog>
  )
}
