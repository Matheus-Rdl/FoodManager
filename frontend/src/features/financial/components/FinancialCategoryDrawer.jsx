/* ERP COMPANY — FOODMANAGER
 * @file src/features/financial/components/FinancialCategoryDrawer.jsx
 * @module Financial
 * @layer UI
 * @description EN: Category form.
 *              PT: Formulário de categoria.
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
import { categoryTypes, getRootCategories } from '../data/categoryCatalog.js'
import { newCategoryDraft } from '../data/categorySession.js'
import './FinancialLaunchDrawer.css'

export default function FinancialCategoryDrawer({ initialType, initialParentId, extraCategories, onClose, onSave }) {
  const dialog = useRef(null)
  const form = useRef(null)
  const submitted = useRef(false)
  const [draft, setDraft] = useState(() => newCategoryDraft(initialType, initialParentId))
  const [errors, setErrors] = useState({})
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => { if (element.open) element.close() }
  }, [])
  const field = (name) => ({ id: `category-${name}`, name, value: draft[name],
    onChange: (event) => {
      const value = event.target.value
      setDraft((old) => ({ ...old, [name]: value, ...(name === 'type' ? { parentId: '' } : {}) }))
      setErrors({})
    }, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': errors[name] ? `category-${name}-error` : undefined })
  const error = (name) => errors[name] && <span className="fm-launch-error" id={`category-${name}-error`}>{errors[name]}</span>
  function submit(event) {
    event.preventDefault()
    if (submitted.current) return
    const result = onSave(draft)
    if (!result.category) {
      setErrors(result.errors)
      form.current.elements.namedItem(Object.keys(result.errors)[0])?.focus()
      return
    }
    submitted.current = true
    onClose()
  }
  function close(event) { event.preventDefault(); onClose() }
  return (
    <dialog ref={dialog} className="fm-launch-drawer" aria-labelledby="new-category-title" onCancel={close}>
      <form ref={form} className="fm-launch-form" onSubmit={submit} noValidate>
        <header className="fm-launch-header"><div><h2 id="new-category-title">{draft.parentId ? 'Nova subcategoria' : 'Nova categoria'}</h2><p>Personalize a classificação financeira.</p></div><button type="button" className="fm-launch-close" aria-label="Fechar painel" onClick={close}><FiX size={22} aria-hidden="true" /></button></header>
        <div className="fm-launch-body">
          <p className="fm-launch-notice">Somente demonstração. As classificações serão apagadas ao recarregar a página.</p>
          <div className="fm-launch-field"><label htmlFor="category-type">Tipo *</label><select {...field('type')}>{Object.entries(categoryTypes).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>{error('type')}</div>
          <div className="fm-launch-field"><label htmlFor="category-parentId">Categoria principal</label><select {...field('parentId')}><option value="">Nenhuma — criar categoria principal</option>{getRootCategories(draft.type, extraCategories).map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>{error('parentId')}<small>Selecione uma categoria principal para criar uma subcategoria.</small></div>
          <div className="fm-launch-field"><label htmlFor="category-label">Nome *</label><input {...field('label')} maxLength={80} placeholder="Ex.: Embalagens" required />{error('label')}</div>
          {Object.values(errors).some(Boolean) && <p role="alert" className="fm-launch-error">Revise os campos indicados.</p>}
        </div>
        <footer className="fm-launch-footer"><button type="button" onClick={close}>Cancelar</button><button type="submit" className="fm-launch-save">Salvar</button></footer>
      </form>
    </dialog>
  )
}
