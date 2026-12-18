/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/pages/SettingsPage.jsx
 * @module Settings
 * @layer UI
 * @description EN: Application settings.
 *              PT: Configurações da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.4.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.4.0 | Matheus Rodrigues | FEAT | Parameter center / Central de parâmetros
 * @history 2026-12-18 | 1.3.0 | Matheus Rodrigues | FEAT | Payment settings / Meios de pagamento e maquininhas
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Unit catalogs / Categorias e funções por unidade
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */
import { useEffect, useRef, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import ParameterPanel from '../components/ParameterPanel.jsx'
import PaymentPanel from '../components/PaymentPanel.jsx'
import CatalogPanel from '../components/CatalogPanel.jsx'
import { FiSettings, FiCreditCard, FiSmartphone, FiUsers, FiHome, FiSliders, FiLayers, FiEdit2, FiChevronDown } from 'react-icons/fi'
import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import FinancialCategorySettings from '../../financial/components/FinancialCategorySettings.jsx'
import Preferences from '../components/Preferences.jsx'
import { groups, initialSettings, settingsSession } from '../services/demo.js'
import { validate } from '../utils/rules.js'
import './settings.css'

import { readSettings, saveGroup } from '../services/api.js'

const live = import.meta.env.MODE !== 'demonstracao'
const sections = {
  estabelecimento: ['Estabelecimento', FiHome, ['identity', 'business', 'contact', 'address', 'hours']],
  operacao: ['Operação', FiSliders, ['service', 'limits', 'audio', 'regional']],
  categorias: ['Categorias', FiLayers, []],
  pagamentos: ['Meios de pagamento', FiCreditCard, []],
  maquininhas: ['Maquininhas', FiSmartphone, []],
  parametros: ['Parâmetros', FiSettings, []],
  funcoes: ['Funções e cargos', FiUsers, []],
}

function Editor({ section, access }) {
  const [records, setRecords] = useState(() => live ? access.groups :
    Object.fromEntries(Object.entries(settingsSession.saved ?? initialSettings())
      .filter(([key]) => access.groups[key]).map(([key, value]) => [key, { value, edit: access.groups[key].edit }])))
  const [resume] = useState(() => {
    const pending = settingsSession.pending
    return pending && pending.section === section && records[pending.editing]?.edit ? pending : null
  })
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(resume?.editing ?? '')
  const [draft, setDraft] = useState(resume?.draft ?? null)
  const [revision, setRevision] = useState(resume?.revision)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [conflict, setConflict] = useState(!!resume && resume.revision !== records[resume.editing].revision)
  const dirty = !!editing && JSON.stringify(draft) !== JSON.stringify(records[editing].value)
  const errors = editing ? validate(editing, draft) : {}
  const discard = () => !busy && (!dirty || window.confirm('Descartar as alterações não salvas?'))
  const parameterGuard = useRef(null)
  useBlocker(() => !discard() || parameterGuard.current?.() === false)
  useEffect(() => {
    settingsSession.pending = null
    if (!dirty) return
    function suspend() { settingsSession.pending = { section, editing, draft, revision } }
    function warn(event) { event.preventDefault(); event.returnValue = true }
    window.addEventListener('offline', suspend, true)
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('offline', suspend, true)
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, section, editing, draft, revision])

  async function save(event) {
    event.preventDefault()
    if (!navigator.onLine) { setNotice('Sem conexão. Tente novamente após reconectar.'); return }
    if (!dirty || busy || conflict || Object.keys(errors).length) return
    if (['business', 'regional', 'service', 'hours'].includes(editing) &&
      !window.confirm(live ? 'Confirmar alteração de ' + groups[editing][0] + '?' : 'Aplicar esta alteração apenas à simulação?')) return
    setBusy(true)
    try {
      const saved = live ? await saveGroup(editing, revision, draft) : { value: draft }
      if (!live) settingsSession.saved = { ...(settingsSession.saved ?? initialSettings()), [editing]: draft }
      setRecords({ ...records, [editing]: { ...saved, edit: true } })
      setNotice(groups[editing][0] + (live ? ' · Alterações salvas.' : ' · Alterações salvas na simulação.'))
      setEditing('')
      setDraft(null)
    } catch (error) {
      if (error.status === 409) setConflict(true)
      else setNotice(({
        401: 'Sessão encerrada. Entre novamente.',
        403: 'Sem autorização para esta alteração.',
        413: 'Imagem muito grande. Escolha uma menor.',
        422: 'Revise os campos. O servidor recusou os dados.',
      })[error.status] ?? 'Não foi possível confirmar a gravação. Seu rascunho foi mantido. Confira a conexão e tente novamente.')
    } finally { setBusy(false) }
  }

  const visible = Object.entries(sections).filter(([key, [, , keys]]) =>
    key === 'pagamentos' ? live && access.payments : key === 'maquininhas' ? live && access.terminals :
    ['funcoes', 'parametros'].includes(key) ? live && access.functions : key === 'categorias' ? access.categories : keys.some(k => records[k]))
  const current = section ?? visible[0]?.[0]
  if (!visible.some(([key]) => key === current)) return <p role="alert">Acesso restrito a esta seção.</p>
  return <>
    {!live && <p className="pref-note">Demonstração · Use somente dados fictícios. As alterações são descartadas ao sair da sessão ou recarregar a página.</p>}
    <div className="prefs">
      <nav aria-label="Seções de configurações">
        <button type="button" className="pref-menu" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {sections[current][0]} <FiChevronDown />
        </button>
        <div className={expanded ? 'expanded' : ''}>
          {visible.map(([key, [title, Icon]]) => <Link key={key}
            aria-current={current === key ? 'page' : undefined} to={'/configuracoes/' + key}><Icon />{title}</Link>)}
        </div>
      </nav>
      <div className="pref-body">
        {current === 'categorias' && (live ? <CatalogPanel key="categories" jobs={false} /> : <FinancialCategorySettings />)}
        {current === 'pagamentos' && <PaymentPanel key="payments" kind="payments" />}
        {current === 'maquininhas' && <PaymentPanel key="terminals" kind="terminals" />}
        {current === 'parametros' && <ParameterPanel guardRef={parameterGuard} />}
        {current === 'funcoes' && <CatalogPanel key="jobs" jobs />}
        {sections[current][2].filter(key => records[key]).map(key => {
          const active = editing === key
          const { edit, value, changed } = records[key]
          const [title, hint] = groups[key]
          return <form noValidate key={key} className="pref-card" aria-label={title} onSubmit={save}>
            <div className="pref-header"><div><h2>{title}</h2><p>{hint}</p></div>
              {!active && edit && <button type="button" disabled={busy} aria-label={'Editar ' + title} onClick={() => {
                if (discard()) {
                  setEditing(key); setDraft(value); setNotice(''); setConflict(false); setRevision(records[key].revision)
                }
              }}><FiEdit2 /> Editar</button>}
            </div>
            <div inert={active && busy}>
              <Preferences key={String(active)} group={key} value={active ? draft : value} errors={active ? errors : {}} live={live}
                change={active ? patch => setDraft(current => ({ ...current, ...patch })) : null} />
            </div>
            {live && !records[key].revision && <small>Sem cadastro salvo · Revise os valores iniciais antes de usar.</small>}
            {changed && <small>Última edição · {new Date(changed.at).toLocaleString('pt-BR')} · Operador {changed.actor}</small>}
            {!active && notice.startsWith(title + ' ·') && <p role="status">{notice}</p>}
            {active && conflict && <div role="alert">Outra versão foi salva. Copie seu rascunho antes de carregar os dados atuais.
              <button type="button" onClick={async () => {
                if (!discard()) return
                setBusy(true)
                try {
                  const fresh = await readSettings()
                  setRecords(fresh.groups); setEditing(''); setDraft(null); setConflict(false); setNotice('')
                } catch { setNotice('Não foi possível atualizar os dados.') }
                finally { setBusy(false) }
              }}>Descartar e atualizar</button></div>}
            {active && <div className="pref-actions">
              {notice && <small role="alert">{notice}</small>}
              <button type="button" disabled={busy} onClick={() => {
                if (discard()) { setEditing(''); setDraft(null); setNotice(''); setConflict(false) }
              }}>Cancelar</button>
              <button type="submit" disabled={busy || conflict || !dirty || !!Object.keys(errors).length}>{busy ? 'Salvando…' : 'Salvar'}</button>
            </div>}
          </form>
        })}
      </div>
    </div>
  </>
}

export default function SettingsPage({ section }) {
  const [access, setAccess] = useState(null)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    readSettings(controller.signal).then(data => {
      if (!controller.signal.aborted) setAccess(data)
    }).catch(() => { if (!controller.signal.aborted) setAccess(false) })
    return () => controller.abort()
  }, [attempt])
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Configurações" title="Configurações" description="Organização e controle do seu negócio." />
      {access === null ? <p role="status">Carregando configurações…</p> : access === false ?
        <div role="alert">Não foi possível carregar as configurações. <button onClick={() => {
          setAccess(null); retry(n => n + 1)
        }}>Tentar novamente</button></div> : <Editor section={section} access={access} />}
      <Text color="ink.secondary" fontSize="xs">ERP Company · FoodManager</Text>
    </Stack>
  )
}
