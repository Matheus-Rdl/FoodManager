/* ERP COMPANY — FOODMANAGER
 * @file src/features/people/Editor.jsx
 * @module People
 * @layer UI
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-18 | 1.0.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { useEffect, useRef, useState } from 'react'
import { useBlocker } from 'react-router-dom'
import { FiCamera, FiX } from 'react-icons/fi'
import PostalCode from '../settings/components/PostalCode.jsx'
import { details, message, postal, request, validCpf } from './model.js'

// EN: Re-encode locally without EXIF. PT: Gerar JPEG pequeno sem enviar o arquivo original.
async function thumbnail(file) {
  if (!['image/png','image/jpeg'].includes(file.type) || file.size>5242880) throw Error()
  const image=await createImageBitmap(file)
  try {
    const canvas=document.createElement('canvas')
    let scale=Math.min(1,256/Math.max(image.width,image.height))
    for (let i=0;i<8;i++) {
      canvas.width=Math.max(1,Math.round(image.width*scale))
      canvas.height=Math.max(1,Math.round(image.height*scale))
      const ctx=canvas.getContext('2d')
      ctx.fillStyle='white'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(image,0,0,canvas.width,canvas.height)
      const url=canvas.toDataURL('image/jpeg',0.82)
      if (url.startsWith('data:image/jpeg;base64,') && url.length<=32023) return url
      scale*=0.75
    }
    throw Error()
  } finally { image.close() }
}

export default function Editor({person,access,definitions,onClose,onSave,addField}) {
  const modal=useRef(null)
  const touched=useRef(new Set())
  const [value,set]=useState(person?.value ?? {name:'',phone:''})
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [label,setLabel]=useState('')
  const [searchZip,setSearchZip]=useState(false)
  const dirty=!!label || JSON.stringify(value)!==JSON.stringify(person?.value ?? {name:'',phone:''})
  const committed=useRef(false)
  // EN: Allow the saved profile to open. PT: Bloquear saída apenas enquanto houver rascunho.
  const blocker=useBlocker(()=>!committed.current && (dirty || busy))
  useEffect(()=>{
    const dialog=modal.current
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  useEffect(()=>{
    if (!dirty && !busy) return
    const warn=e=>{e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[dirty,busy])
  useEffect(()=>{
    if (blocker.state!=='blocked') return
    if (!busy && window.confirm('Descartar alterações e sair?')) blocker.proceed()
    else blocker.reset()
  },[blocker,busy])
  const change=patch=>{set(old=>({...old,...patch}));setError('')}
  function cancel(){
    if (!busy && (!dirty || window.confirm('Descartar as alterações?'))) onClose()
  }
  async function photo(e) {
    const file=e.target.files[0]
    e.target.value=''
    if (!file) return
    setBusy(true)
    try { change({photo:await thumbnail(file)}) }
    catch { setError('Use uma imagem PNG ou JPEG de até 5 MB.') }
    finally { setBusy(false) }
  }
  async function define() {
    if (!label.trim() || busy) return
    setBusy(true)
    try {
      const field=await request('/fields',{label:label.trim()})
      addField(field);setLabel('');setError('')
    } catch(e){setError(e.status===409?'Esse campo já existe na empresa.':message(e))}
    finally {setBusy(false)}
  }
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    if (label.trim()) return setError('Adicione ou apague o nome do campo antes de salvar.')
    if (!validCpf(value.cpf?.trim())) return setError('CPF inválido. Confira os onze dígitos.')
    for(const phone of [value.phone,value.emergency].filter(Boolean)) {
      if (!/^\+?[\d ()-]+$/.test(phone.trim()) || !/^\d{8,15}$/.test(phone.replace(/\D/g,''))) {
        return setError('Confira os telefones. Use de 8 a 15 dígitos, com DDD quando aplicável.')
      }
    }
    setBusy(true)
    try {
      const result=await request('',{id:person?.id ?? null,revision:person?.revision ?? 0,value})
      committed.current=true
      onSave(result)
    } catch(failure){setError(message(failure))}
    finally {setBusy(false)}
  }
  const fileControl=(camera)=><label className="p-button"><FiCamera/>{camera?'Câmera':'Escolher foto'}
    <input className="p-file" type="file" accept="image/jpeg,image/png" capture={camera?'user':undefined} onChange={photo}/></label>
  return <dialog ref={modal} aria-labelledby="p-title" className="p-dialog" onCancel={e=>{e.preventDefault();cancel()}}>
    <form onSubmit={submit} onInvalidCapture={e=>{
      const group=e.target.closest('details')
      if (group) group.open=true
    }}>
      <header className="p-bar"><h2 id="p-title">{person?'Editar dados pessoais':'Nova pessoa'}</h2>
        <button type="button" aria-label="Fechar" onClick={cancel} disabled={busy}><FiX/></button></header>
      <fieldset disabled={busy} className="p-content">
        <p>Apenas nome completo e telefone são obrigatórios. O cadastro não cria login.</p>
        {access.full && <div className="p-flex">
          {value.photo && <img className="p-face" src={value.photo} alt="Foto selecionada"/>}
          {fileControl(false)}{fileControl(true)}
          {value.photo && <button type="button" onClick={()=>change({photo:''})}>Remover foto</button>}
        </div>}
        {details.slice(0,access.full?details.length:1).map(([title,fields],i)=><details key={title} open={i===0}>
          <summary>{title}</summary><div className="p-fields">
            {fields.map(([key,name,limit,type])=>{
              const required=['name','phone'].includes(key)
              return <label key={key}>{name}{required?' *':''}
                <input type={type || 'text'} required={required} maxLength={limit} value={value[key] ?? ''}
                  placeholder={key==='zip'?'00000-000':undefined}
                  onChange={e=>{
                    if (key==='zip') setSearchZip(true)
                    touched.current.add(key)
                    change({[key]:e.target.value})
                  }}/></label>
            })}
          </div>
          {i===2 && searchZip && <PostalCode key={value.zip} zip={value.zip} touched={touched} change={change} lookup={postal}/>}
        </details>)}
        {access.full && (definitions.length>0 || access.fields) && <details>
          <summary>Campos adicionais</summary>
          <div className="p-fields">{definitions.map(f=><label key={f.id}>{f.label}
            <input maxLength={160} value={value.custom?.[f.id] ?? ''}
              onChange={e=>change({custom:{...value.custom,[f.id]:e.target.value}})}/></label>)}</div>
          {access.fields && <>
            <p>Novos campos de texto ficam disponíveis para toda a empresa assim que forem adicionados, mesmo se você cancelar a ficha.</p>
            <div className="p-flex"><label>Nome do novo campo<input maxLength={60} value={label} onChange={e=>setLabel(e.target.value)}/></label>
              <button type="button" disabled={!label.trim()} onClick={define}>Adicionar campo</button></div>
          </>}
        </details>}
      </fieldset>
      <footer>{error && <p role="alert">{error}</p>}<div className="p-flex">
        <button type="button" disabled={busy} onClick={cancel}>Cancelar</button>
        <button className="p-main" disabled={busy || !value.name.trim() || !value.phone.trim() || !dirty}>
          {busy?'Aguarde…':person?'Salvar alterações':'Salvar pessoa'}</button>
      </div></footer>
    </form>
  </dialog>
}
