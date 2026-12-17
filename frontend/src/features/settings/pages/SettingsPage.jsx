/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/pages/SettingsPage.jsx
 * @module Settings
 * @layer UI
 * @description EN: Application settings.
 *              PT: Configurações da aplicação.
 * @author Matheus Rodrigues
 * @created unknown / desconhecida
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 * @history 2026-12-16 | unknown | Matheus Rodrigues | CHORE |
 *          Identify code owner / Identificar responsável pelo código
 */
import { useEffect, useState } from 'react'
import { Link, useBlocker } from 'react-router-dom'
import { FiHome, FiSliders, FiLayers, FiEdit2, FiChevronDown } from 'react-icons/fi'
import { Stack, Text } from '@chakra-ui/react'
import PageHeader from '../../../components/global/layout/PageHeader.jsx'
import FinancialCategorySettings from '../../financial/components/FinancialCategorySettings.jsx'
import Preferences from '../components/Preferences.jsx'
import { groups, initialSettings, settingsSession } from '../services/demo.js'
import { validate } from '../utils/rules.js'
import './settings.css'

const sections = {
  estabelecimento: ['Estabelecimento', FiHome, ['identity', 'contact', 'address', 'hours']],
  operacao: ['Operação', FiSliders, ['service', 'limits', 'regional']],
  categorias: ['Categorias', FiLayers, []],
}

function Demo({ section }) {
  const [settings, setSettings] = useState(() => settingsSession.saved ?? initialSettings())
  const [resume] = useState(() => settingsSession.pending?.section === section ? settingsSession.pending : null)
  const [expanded, setExpanded] = useState(false)
  const [editing, setEditing] = useState(resume?.editing ?? '')
  const [draft, setDraft] = useState(resume?.draft ?? null)
  const [notice, setNotice] = useState('')
  const dirty = !!editing && JSON.stringify(draft) !== JSON.stringify(settings[editing])
  const errors = editing ? validate(editing, draft) : {}
  const discard = () => !dirty || window.confirm('Descartar as alterações não salvas?')
  // EN: Never block an authentication reset. PT: Nunca impedir o encerramento da sessão.
  useBlocker(() => !discard())
  useEffect(() => {
    settingsSession.pending = null
    if (!dirty) return
    function suspend() { settingsSession.pending = { section, editing, draft } }
    window.addEventListener('offline', suspend, true)
    function warn(event) { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('offline', suspend, true)
      window.removeEventListener('beforeunload', warn)
    }
  }, [dirty, section, editing, draft])

  function save(event) {
    event.preventDefault()
    if (!dirty || Object.keys(errors).length) return
    if (!navigator.onLine) { setNotice('Sem conexão. Seu rascunho foi mantido. Tente novamente.'); return }
    if (['regional', 'service', 'hours'].includes(editing) && !window.confirm('Aplicar esta alteração apenas à simulação?')) return
    const updated = { ...settings, [editing]: draft, changed: {
      ...settings.changed, [editing]: new Date().toLocaleString('pt-BR'),
    } }
    settingsSession.saved = updated
    setSettings(updated)
    setNotice(groups[editing][0] + ' · Alterações salvas na simulação.')
    setEditing('')
    setDraft(null)
  }

  return <>
    <p className="pref-note">Demonstração · Use somente dados fictícios. As alterações são descartadas ao sair da sessão ou recarregar a página.</p>
    <div className="prefs">
      <nav aria-label="Seções de configurações">
        <button type="button" className="pref-menu" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          {sections[section][0]} <FiChevronDown />
        </button>
        <div className={expanded ? 'expanded' : ''}>
          {Object.entries(sections).map(([key, [title, Icon]]) => <Link key={key}
            aria-current={section === key ? 'page' : undefined} to={'/configuracoes/' + key}><Icon />{title}</Link>)}
        </div>
      </nav>
      <div className="pref-body">
        {section === 'categorias' && <FinancialCategorySettings />}
        {sections[section][2].map(key => {
          const active = editing === key
          const value = active ? draft : settings[key]
          const [title, hint] = groups[key]
          return <form noValidate key={key} className="pref-card" aria-label={title} onSubmit={save}>
            <div className="pref-header"><div><h2>{title}</h2><p>{hint}</p></div>
              {!active && <button type="button" aria-label={'Editar ' + title} onClick={() => {
                if (discard()) { setEditing(key); setDraft(value); setNotice('') }
              }}><FiEdit2 /> Editar</button>}
            </div>
            <Preferences group={key} value={value} errors={active ? errors : {}}
              change={active ? patch => setDraft(current => ({ ...current, ...patch })) : null} />
            {settings.changed?.[key] && <small>Última edição simulada · Operador de demonstração · {settings.changed[key]}</small>}
            {notice.startsWith(title + ' ·') && <p role="status">{notice}</p>}
            {active && <div className="pref-actions">
              {notice && <small role="alert">{notice}</small>}
              <button type="button" onClick={() => { if (discard()) { setEditing(''); setDraft(null); setNotice('') } }}>Cancelar</button>
              <button type="submit" disabled={!dirty || !!Object.keys(errors).length}>Salvar</button>
            </div>}
          </form>
        })}
      </div>
    </div>
  </>
}

export default function SettingsPage({ section = 'estabelecimento' }) {
  return (
    <Stack gap="5" maxW="1200px" mx="auto" w="full">
      <PageHeader breadcrumb="FoodManager / Configurações" title="Configurações" description="Organização e controle do seu negócio." />
      {import.meta.env.MODE === 'demonstracao' ? <Demo section={section} /> : <FinancialCategorySettings />}
      <Text color="ink.secondary" fontSize="xs">ERP Company · Sem dados financeiros reais</Text>
    </Stack>
  )
}
