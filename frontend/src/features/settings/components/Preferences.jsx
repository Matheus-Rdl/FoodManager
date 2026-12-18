/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/components/Preferences.jsx
 * @module Settings
 * @layer UI
 * @description EN: Local settings preview / PT: Prévia local de configurações
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 1.0.0 | Matheus Rodrigues | FEAT | Settings demo / Demonstração de configurações
 */

import PostalCode from './PostalCode.jsx'
import { useState, useRef } from 'react'
import { fields, days, modes } from '../services/demo.js'
import { copyDay } from '../utils/rules.js'

function Toggle({ children, checked, change }) {
  return <label className="pref-toggle">
    {change ? <input type="checkbox" checked={checked} onChange={e => change(e.target.checked)} />
      : <span className={checked ? 'pref-on' : ''}>{checked ? 'Sim' : 'Não'}</span>}
    {children}
  </label>
}

function Logo({ value, change }) {
  const [error, setError] = useState('')
  async function select(event) {
    const input = event.currentTarget
    const file = input.files[0]
    input.value = ''
    if (!file) return
    setError('')
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 1048576) {
      setError('Selecione um PNG ou JPEG de até 1 MB.')
      return
    }
    try {
      const image = await createImageBitmap(file)
      const canvas = document.createElement('canvas')
      let scale = Math.min(1, 320 / Math.max(image.width, image.height))
      let logo
      do {
        canvas.width = Math.max(1, Math.round(image.width * scale))
        canvas.height = Math.max(1, Math.round(image.height * scale))
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
        logo = canvas.toDataURL()
        scale *= 0.75
      } while (logo.length > 57000)
      image.close()
      if (input.isConnected) change({ logo })
    } catch { setError('Não foi possível abrir esta imagem.') }
  }
  return <div>
    {value.logo && <img width="80" alt="Logotipo da unidade" src={value.logo} />}
    {change && value.logo && <button type="button" onClick={() => change({ logo: '' })}>Remover logotipo</button>}
    {change && <label>Logotipo · PNG ou JPEG até 1 MB<input type="file" accept="image/png,image/jpeg" onChange={select} /></label>}
    {error && <small role="alert">{error}</small>}
  </div>
}

function Week({ value, change, errors }) {
  const [source, setSource] = useState(1)
  const [targets, setTargets] = useState([])
  const update = (index, patch) => change({ week: value.week.map((day, i) => i === index ? { ...day, ...patch } : day) })
  return <>
    {value.week.map(({ open, from, to }, i) => <div key={days[i]} className="pref-row">
      <label>{change && <input type="checkbox" checked={open} onChange={e => update(i, { open: e.target.checked })} />} {days[i]}</label>
      {!open ? <span>Fechado</span> : <>
        {change ? <div className="pref-times">
          <input aria-label={'Abertura ' + days[i]} type="time" value={from} onChange={e => update(i, { from: e.target.value })} />
          até
          <input aria-label={'Encerramento ' + days[i]} type="time" value={to} onChange={e => update(i, { to: e.target.value })} />
        </div> : <strong>{from} – {to}</strong>}
        {from && to && from > to && <small>Termina no dia seguinte</small>}
      </>}
      {errors[i] && <small role="alert">{errors[i]}</small>}
    </div>)}
    {change && <details>
      <summary>Copiar horários</summary>
      <label>Copiar de<select value={source} onChange={e => { setSource(+e.target.value); setTargets([]) }}>
        {days.map((day, i) => <option key={day} value={i}>{day}</option>)}
      </select></label>
      <fieldset><legend>Aplicar em</legend>
        {days.map((day, i) => i !== source && <Toggle key={day} checked={targets.includes(i)}
          change={on => setTargets(on ? [...targets, i] : targets.filter(n => n !== i))}>{day}</Toggle>)}
      </fieldset>
      <button type="button" disabled={!targets.length} onClick={() => {
        change({ week: copyDay(value.week, source, targets) })
        setTargets([])
      }}>Copiar para os dias selecionados</button>
    </details>}
    <Toggle checked={value.holidays} change={change && (holidays => change({ holidays }))}>Seguir horário habitual nos feriados</Toggle>
  </>
}

export default function Preferences({ group, value, change, errors, live = false }) {
  const touched = useRef(new Set())
  const [postal, setPostal] = useState(null)
  if (group === 'audio') return <Toggle checked={value.sound} change={change && (sound => change({ sound }))}>Som neste dispositivo</Toggle>
  if (group === 'hours') return <Week {...{ value, change, errors }} />
  if (group === 'service') return <>
    <fieldset><legend>Modalidades disponíveis</legend>
      {modes.map((name, i) => <Toggle key={name} checked={value.enabled[i]} change={change && (on => {
        const enabled = value.enabled.map((current, j) => i === j ? on : current)
        change({ enabled, preferred: enabled[value.preferred] ? value.preferred : enabled.indexOf(true) })
      })}>{name}</Toggle>)}
    </fieldset>
    <label>Modalidade padrão{change ? <select value={value.preferred} onChange={e => change({ preferred: +e.target.value })}>
      {modes.map((name, i) => value.enabled[i] && <option key={name} value={i}>{name}</option>)}
    </select> : <strong>{modes[value.preferred]}</strong>}</label>
    {errors.preferred && <small role="alert">{errors.preferred}</small>}
    <Toggle checked={value.requireName} change={change && (requireName => change({ requireName }))}>Exigir nome no atendimento presencial</Toggle>
    <Toggle checked={value.confirm} change={change && (confirm => change({ confirm }))}>Confirmar envio à cozinha</Toggle>
    <p>A numeração segue a data operacional, inclusive após a meia-noite.</p>
  </>
  if (group === 'limits') return <>
    {value.rows.map((row, i) => <div key={modes[i]} className="pref-row">
      <strong>{modes[i]}</strong>
      {['attention', 'critical'].map((key, j) => <label key={key} className={j ? 'pref-red' : 'pref-amber'}>
        {j ? 'Crítico' : 'Atenção'}
        {change ? <input type="number" min="1" step="1" aria-label={modes[i] + (j ? ' crítico' : ' atenção')}
          value={row[key]} onChange={e => change({ rows: value.rows.map((r, n) => n === i ? { ...r, [key]: e.target.value } : r) })} />
          : <strong>{row[key]} min</strong>}
      </label>)}
      {errors[i] && <small role="alert">{errors[i]}</small>}
    </div>)}
    {!live && <Toggle checked={value.sound} change={change && (sound => change({ sound }))}>Som neste dispositivo</Toggle>}
    <p>Os avisos visuais permanecem ativos mesmo sem som.</p>
  </>
  return <>{group === 'identity' && <Logo value={value} change={change} />}
    {live && change && group === 'address' && <PostalCode key={postal} zip={postal ?? ''} change={change} touched={touched} />}
    <div className="pref-grid">{fields[group].filter(([key]) => Object.hasOwn(value, key)).map(([key, label, kind]) => (
    <label key={key}>{label}{change && kind === 'required' && ' *'}
      {!change || kind === 'locked' ? <strong>{value[key] || 'Não informado'}</strong>
        : kind === 'zone' ? <select value={value.zone} onChange={e => change({ zone: e.target.value })}>
          {Intl.supportedValuesOf('timeZone').map(zone => <option key={zone}>{zone}</option>)}
        </select> : <input type={['email', 'tel', 'url'].includes(kind) ? kind : 'text'} maxLength={150}
          required={kind === 'required'} value={value[key]} aria-invalid={!!errors[key]}
          onChange={e => {
            if (key === 'zip') setPostal(e.target.value)
            touched.current.add(key)
            change({ [key]: key === 'uf' ? e.target.value.toUpperCase() : e.target.value })
          }} />}
      {errors[key] && <small role="alert">{errors[key]}</small>}
    </label>
  ))}</div></>
}
