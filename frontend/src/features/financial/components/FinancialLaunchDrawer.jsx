/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialLaunchDrawer.jsx
 * @module Financial
 * @layer UI
 * @description EN: Financial entry form.
 *              PT: Formulário de lançamento.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */

import { getRootCategories, getSubcategories } from '../data/categoryCatalog.js'
import { useEffect, useRef, useState } from 'react'
import { FiX } from 'react-icons/fi'
import { demoAccounts, snapshotDate } from '../data/financialLaunchesDemo.js'
import { demoStartDate, newLaunchDraft, paymentMethods } from '../data/launchValidation.js'
import './FinancialLaunchDrawer.css'

function Field({ name, label, error, children }) {
  return (
    <div className="fm-launch-field">
      <label htmlFor={`manual-${name}`}>{label}</label>
      {children}
      {error && <span className="fm-launch-error" id={`manual-${name}-error`}>{error}</span>}
    </div>
  )
}

export default function FinancialLaunchDrawer({ onClose, onSave, accounts = demoAccounts, extraCategories = [] }) {
  const dialog = useRef(null)
  const form = useRef(null)
  const submitted = useRef(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState(newLaunchDraft)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])

  function change(name, value) {
    setDraft((previous) => ({ ...previous, [name]: value,
      ...(name === 'type' ? { category: '', subcategoryId: '' } : {}),
      ...(name === 'category' ? { subcategoryId: '' } : {}),
      ...(name === 'date' && previous.dueDate < value ? { dueDate: value } : {}),
    }))
    setErrors((previous) => ({ ...previous, [name]: undefined, ...(name === 'type' ? { category: undefined } : {}), ...(['type', 'category'].includes(name) ? { subcategoryId: undefined } : {}) }))
  }

  function props(name) {
    return { id: `manual-${name}`, name, value: draft[name], onChange: (event) => change(name, event.target.value),
      'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `manual-${name}-error` : undefined }
  }

  async function submit(event) {
    event.preventDefault()
    if (submitted.current) return
    submitted.current = true
    setSaving(true)
    let result
    try { result = await onSave(draft) }
    catch { result = {errors:{category:'Falha ao conferir categorias. Tente novamente.'}} }
    if (!result.row) {
      setSaving(false)
      submitted.current = false
      setErrors(result.errors)
      const first = Object.keys(result.errors)[0]
      form.current?.elements.namedItem(first)?.focus()
      return
    }
    submitted.current = true
    onClose()
  }

  function requestClose(event) {
    event?.preventDefault()
    if (!submitted.current) onClose()
  }

  const rootCategories = getRootCategories(draft.type, extraCategories)
  const selectedCategory = rootCategories.find(({ label }) => label === draft.category)
  const subcategories = selectedCategory ? getSubcategories(selectedCategory.id, extraCategories) : []

  return (
    <dialog ref={dialog} className="fm-launch-drawer" aria-labelledby="manual-launch-title" onCancel={requestClose}>
      <form ref={form} className="fm-launch-form" onSubmit={submit} inert={saving ? true : undefined} noValidate>
        <header className="fm-launch-header">
          <div><h2 id="manual-launch-title">Novo lançamento</h2><p>Registre uma receita ou despesa de demonstração.</p></div>
          <button type="button" className="fm-launch-close" aria-label="Fechar painel" onClick={requestClose}><FiX size={22} aria-hidden="true" /></button>
        </header>
        <div className="fm-launch-body">
          <p className="fm-launch-notice">Somente demonstração · novembro de 2026. Os lançamentos são apagados ao recarregar a página. Não insira informações reais.</p>
          <fieldset className="fm-launch-types">
            <legend>Tipo de lançamento *</legend>
            {[["income", "Receita"], ["expense", "Despesa"]].map(([value, label]) => (
              <label key={value} className={draft.type === value ? 'is-selected' : ''}>
                <input type="radio" name="type" value={value} checked={draft.type === value} onChange={() => change('type', value)} />{label}
              </label>
            ))}
          </fieldset>
          <Field name="description" label="Descrição *" error={errors.description}>
            <input {...props('description')} maxLength={120} placeholder={draft.type === 'income' ? 'Ex.: Venda no balcão' : 'Ex.: Compra de farinha'} required />
          </Field>
          <div className="fm-launch-grid">
            <Field name="amount" label="Valor (R$) *" error={errors.amount}>
              <input {...props('amount')} inputMode="decimal" placeholder="0,00" required />
            </Field>
            <Field name="date" label="Data do lançamento *" error={errors.date}>
              <input {...props('date')} type="date" min={demoStartDate} max={snapshotDate} required />
            </Field>
          </div>
          <Field name="category" label="Categoria *" error={errors.category}>
            <select {...props('category')} required><option value="">{rootCategories.length ? 'Selecione uma categoria' : 'Sem categorias ativas neste grupo'}</option>{rootCategories.map(({ id, label }) => <option key={id} value={label}>{label}</option>)}</select>
          </Field>
          <Field name="subcategoryId" label="Subcategoria (opcional)" error={errors.subcategoryId}>
            <select {...props('subcategoryId')} disabled={!subcategories.length}><option value="">{subcategories.length ? 'Sem subcategoria' : 'Nenhuma subcategoria cadastrada'}</option>{subcategories.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
          </Field>
          <Field name="accountId" label="Conta / caixa *" error={errors.accountId}>
            <select {...props('accountId')} required><option value="">Selecione uma conta</option>{accounts.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
          </Field>
          <div className="fm-launch-grid">
            <Field name="status" label="Situação *" error={errors.status}>
              <select {...props('status')}><option value="settled">{draft.type === 'income' ? 'Recebido' : 'Pago'}</option><option value="pending">Em aberto</option></select>
            </Field>
            <Field name="dueDate" label="Vencimento *" error={errors.dueDate}>
              <input {...props('dueDate')} type="date" min={draft.date} required />
            </Field>
          </div>
          <Field name="paymentMethod" label={`Forma de pagamento${draft.status === 'settled' ? ' *' : ' (opcional)'}`} error={errors.paymentMethod}>
            <select {...props('paymentMethod')} required={draft.status === 'settled'}><option value="">Selecione a forma de pagamento</option>{paymentMethods.map((label) => <option key={label}>{label}</option>)}</select>
          </Field>
          <Field name="notes" label="Observações (opcional)" error={errors.notes}>
            <textarea {...props('notes')} maxLength={500} rows={3} placeholder="Informações complementares" />
          </Field>
          {Object.values(errors).some(Boolean) && <p className="fm-launch-error" role="alert">Revise os campos indicados antes de salvar.</p>}
        </div>
        <footer className="fm-launch-footer"><button type="button" onClick={requestClose}>Cancelar</button><button type="submit" className="fm-launch-save">{saving ? 'Conferindo…' : 'Salvar lançamento'}</button></footer>
      </form>
    </dialog>
  )
}
