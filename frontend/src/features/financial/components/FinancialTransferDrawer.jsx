/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialTransferDrawer.jsx
 * @module Financial
 * @layer UI
 * @description EN: Transfer form.
 *              PT: Formulário de transferência.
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
import { newTransferDraft } from '../data/movements.js'
import { formatIndicatorValue } from '../../../components/global/indicators/indicatorFormat.js'
import './FinancialLaunchDrawer.css'

const money = (value) => formatIndicatorValue(value / 100, 'currency')

export default function FinancialTransferDrawer({ accounts, reversal, onSave, onReverse, onClose }) {
  const dialog = useRef(null)
  const form = useRef(null)
  const submitted = useRef(false)
  const [draft, setDraft] = useState(newTransferDraft)
  const [errors, setErrors] = useState({})
  const source = accounts.find((account) => account.id === draft.sourceId)
  const reverseSource = reversal && accounts.find((account) => account.id === reversal.destinationId)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  const field = (name) => ({ id: `transfer-${name}`, name, value: draft[name],
    onChange: (event) => { const value = event.target.value; setDraft((old) => ({ ...old, [name]: value })); setErrors({}) },
    'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `transfer-${name}-error` : undefined })
  const error = (name) => errors[name] && <span className="fm-launch-error" id={`transfer-${name}-error`}>{errors[name]}</span>
  function submit(event) {
    event.preventDefault()
    if (submitted.current) return
    const result = reversal ? onReverse(reversal.reference) : onSave(draft)
    if (!result.row) {
      setErrors(result.errors)
      form.current.elements.namedItem(Object.keys(result.errors)[0])?.focus()
      return
    }
    submitted.current = true
    onClose()
  }
  function close(event) { event.preventDefault(); onClose() }
  return (
    <dialog ref={dialog} className="fm-launch-drawer" aria-labelledby="transfer-title" onCancel={close}>
      <form ref={form} className="fm-launch-form" onSubmit={submit} noValidate>
        <header className="fm-launch-header"><div><h2 id="transfer-title">{reversal ? 'Estornar transferência' : 'Nova transferência'}</h2><p>{reversal ? 'Confirme a movimentação inversa.' : 'Transfira saldo entre contas e caixas.'}</p></div><button type="button" className="fm-launch-close" aria-label="Fechar painel" onClick={close}><FiX size={22} aria-hidden="true" /></button></header>
        <div className="fm-launch-body">
          <p className="fm-launch-notice">Demonstração em memória, data fixa de 30/11/2026. Nenhum dinheiro será movimentado de verdade.</p>
          {reversal ? <>
            <p><strong>Referência:</strong> {reversal.reference}</p>
            <p><strong>De:</strong> {reversal.destinationLabel}</p><p><strong>Para:</strong> {reversal.sourceLabel}</p>
            <p><strong>Valor:</strong> {money(reversal.amount)}</p>
            <p>Saldo da origem do estorno: {money(reverseSource?.balance ?? 0)}.</p>
            <p>O registro original será preservado. O estorno criará outra operação de mesmo valor, em sentido inverso.</p>
          </> : <>
            <div className="fm-launch-field"><label htmlFor="transfer-sourceId">Conta de origem *</label><select {...field('sourceId')} required><option value="">Selecione</option>{accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}</select>{error('sourceId')}{source && <small>Saldo disponível: {money(source.balance)}</small>}</div>
            <div className="fm-launch-field"><label htmlFor="transfer-destinationId">Conta de destino *</label><select {...field('destinationId')} required><option value="">Selecione</option>{accounts.map((account) => <option key={account.id} value={account.id} disabled={account.id === draft.sourceId}>{account.label}</option>)}</select>{error('destinationId')}</div>
            <div className="fm-launch-field"><label htmlFor="transfer-amount">Valor (R$) *</label><input {...field('amount')} inputMode="decimal" placeholder="0,00" required />{error('amount')}</div>
            <div className="fm-launch-field"><label htmlFor="transfer-notes">Observações</label><textarea {...field('notes')} maxLength={500} rows={3} />{error('notes')}</div>
          </>}
          {Object.values(errors).some(Boolean) && <p role="alert" className="fm-launch-error">{Object.values(errors).filter(Boolean).join(' ')}</p>}
        </div>
        <footer className="fm-launch-footer"><button type="button" onClick={close}>Cancelar</button><button type="submit" className="fm-launch-save">{reversal ? 'Confirmar estorno' : 'Confirmar transferência'}</button></footer>
      </form>
    </dialog>
  )
}
