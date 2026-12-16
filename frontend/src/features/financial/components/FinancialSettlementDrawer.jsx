/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialSettlementDrawer.jsx
 * @module Financial
 * @layer UI
 * @description EN: Settlement form.
 *              PT: Formulário de baixa.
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
import { newSettlementDraft } from '../data/obligations.js'
import { snapshotDate } from '../data/financialLaunchesDemo.js'
import { paymentMethods } from '../data/launchValidation.js'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import './FinancialLaunchDrawer.css'

const money = (cents) => formatIndicatorValue(cents / 100, 'currency')

export default function FinancialSettlementDrawer({ obligation, onClose, onSave }) {
  const dialog = useRef(null)
  const form = useRef(null)
  const submitted = useRef(false)
  const [draft, setDraft] = useState(() => newSettlementDraft(obligation))
  const [errors, setErrors] = useState({})
  const title = obligation.type === 'income' ? 'Registrar recebimento' : 'Registrar pagamento'
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  const field = (name) => ({ id: `settlement-${name}`, name, value: draft[name],
    onChange: (event) => { const value = event.target.value; setDraft((old) => ({ ...old, [name]: value })); setErrors((old) => ({ ...old, [name]: undefined })) },
    'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `settlement-${name}-error` : undefined })
  const error = (name) => errors[name] && <span className="fm-launch-error" id={`settlement-${name}-error`}>{errors[name]}</span>
  function submit(event) {
    event.preventDefault()
    if (submitted.current) return
    const result = onSave(obligation.id, draft)
    if (!result.row) { setErrors(result.errors); form.current.elements.namedItem(Object.keys(result.errors)[0])?.focus(); return }
    submitted.current = true
    onClose()
  }
  function close(event) { event.preventDefault(); onClose() }
  return (
    <dialog ref={dialog} className="fm-launch-drawer" aria-labelledby="settlement-title" onCancel={close}>
      <form ref={form} className="fm-launch-form" onSubmit={submit} noValidate>
        <header className="fm-launch-header"><div><h2 id="settlement-title">{title}</h2><p>{obligation.description}</p></div><button type="button" className="fm-launch-close" aria-label="Fechar painel" onClick={close}><FiX size={22} aria-hidden="true" /></button></header>
        <div className="fm-launch-body">
          <p className="fm-launch-notice">Demonstração, sem persistência. Conta: {obligation.accountLabel}. Saldo em aberto: {money(obligation.remaining)}. A baixa será registrada nesta mesma conta.</p>
          <div className="fm-launch-field"><label htmlFor="settlement-amount">Valor da baixa *</label><input {...field('amount')} inputMode="decimal" required />{error('amount')}<small>Informe o saldo integral ou um valor menor para baixa parcial.</small></div>
          <div className="fm-launch-field"><label htmlFor="settlement-date">Data da baixa *</label><input {...field('date')} type="date" min={obligation.date} max={snapshotDate} required />{error('date')}</div>
          <div className="fm-launch-field"><label htmlFor="settlement-paymentMethod">Forma de pagamento *</label><select {...field('paymentMethod')} required><option value="">Selecione</option>{paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}</select>{error('paymentMethod')}</div>
          <div className="fm-launch-field"><label htmlFor="settlement-notes">Observações</label><textarea {...field('notes')} maxLength={500} rows={3} />{error('notes')}</div>
          {errors.obligation && <p role="alert" className="fm-launch-error">{errors.obligation}</p>}
          {Object.values(errors).some(Boolean) && <p role="alert" className="fm-launch-error">Revise os campos indicados.</p>}
        </div>
        <footer className="fm-launch-footer"><button type="button" onClick={close}>Cancelar</button><button type="submit" className="fm-launch-save">Confirmar baixa</button></footer>
      </form>
    </dialog>
  )
}
