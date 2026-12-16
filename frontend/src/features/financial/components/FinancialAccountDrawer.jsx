/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialAccountDrawer.jsx
 * @module Financial
 * @layer UI
 * @description EN: Account form.
 *              PT: Formulário de conta.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version unknown / desconhecida
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { useEffect, useRef, useState } from 'react'
import { FiX } from 'react-icons/fi'
import { accountTypes, newAccountDraft } from '../data/accountSession.js'
import './FinancialLaunchDrawer.css'

export default function FinancialAccountDrawer({ onClose, onSave }) {
  const dialog = useRef(null)
  const form = useRef(null)
  const submitted = useRef(false)
  const [draft, setDraft] = useState(newAccountDraft)
  const [errors, setErrors] = useState({})
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  const field = (name) => ({ id: `account-${name}`, name, value: draft[name],
    onChange: (event) => { const value = event.target.value; setDraft((old) => ({ ...old, [name]: value })); setErrors((old) => ({ ...old, [name]: undefined })) },
    'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `account-${name}-error` : undefined })
  const error = (name) => errors[name] && <span className="fm-launch-error" id={`account-${name}-error`}>{errors[name]}</span>
  function submit(event) {
    event.preventDefault()
    if (submitted.current) return
    const result = onSave(draft)
    if (!result.account) { setErrors(result.errors); form.current.elements.namedItem(Object.keys(result.errors)[0])?.focus(); return }
    submitted.current = true
    onClose()
  }
  function close(event) { event.preventDefault(); onClose() }
  return (
    <dialog ref={dialog} className="fm-launch-drawer" aria-labelledby="new-account-title" onCancel={close}>
      <form ref={form} className="fm-launch-form" onSubmit={submit} noValidate>
        <header className="fm-launch-header"><div><h2 id="new-account-title">Nova conta financeira</h2><p>Cadastre uma conta bancária, de pagamentos ou caixa.</p></div><button type="button" className="fm-launch-close" aria-label="Fechar painel" onClick={close}><FiX size={22} aria-hidden="true" /></button></header>
        <div className="fm-launch-body">
          <p className="fm-launch-notice">Somente demonstração. Não informe dados bancários reais. O cadastro é apagado ao recarregar a página.</p>
          <div className="fm-launch-field"><label htmlFor="account-label">Nome da conta *</label><input {...field('label')} maxLength={80} placeholder="Ex.: Caixa do balcão" required />{error('label')}</div>
          <div className="fm-launch-field"><label htmlFor="account-type">Tipo *</label><select {...field('type')} required>{Object.entries(accountTypes).map(([id,label]) => <option key={id} value={id}>{label}</option>)}</select>{error('type')}</div>
          <div className="fm-launch-field"><label htmlFor="account-opening">Saldo inicial (R$) *</label><input {...field('opening')} inputMode="decimal" placeholder="0,00" required />{error('opening')}<small>Posição na abertura de 01/11/2026, antes dos lançamentos. Não será contabilizada como receita.</small></div>
          {Object.values(errors).some(Boolean) && <p role="alert" className="fm-launch-error">Revise os campos indicados.</p>}
        </div>
        <footer className="fm-launch-footer"><button type="button" onClick={close}>Cancelar</button><button type="submit" className="fm-launch-save">Salvar conta</button></footer>
      </form>
    </dialog>
  )
}
