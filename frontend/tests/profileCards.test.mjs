/* ERP COMPANY — FOODMANAGER
 * @file tests/profileCards.test.mjs
 * @module People
 * @layer Test
 * @description EN: Independent profile card structure / PT: Estrutura independente dos cartões do perfil
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-21 | 1.0.0 | Matheus Rodrigues | TEST | Profile card structure / Estrutura dos cartões do perfil
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../src/features/people/'+name,import.meta.url),'utf8')
const profile=read('People.jsx'), work=read('Work.jsx'), lifecycle=read('LifecyclePanel.jsx'), account=read('Account.jsx'), css=read('people.css')
// EN: Static structure checks only; a browser is required for rendered layout.
// PT: Somente estrutura estática; o layout renderizado requer navegador.
test('profile cards • only overview uses a single-column stack, not personal data or dialogs',()=>{
  assert.match(profile,/className=\{tab==='resumo'\?'p-profile-stack':'p-grid'\}/)
  assert.match(css,/\.p-profile-stack\s*\{[^}]*grid-template-columns:minmax\(0,1fr\);[^}]*gap:16px/)
  assert.match(css,/\.p-grid\s*\{[^}]*repeat\(2,minmax\(0,1fr\)\)/)
})
test('profile cards • independent bond and status, preserving authorized dialogs',()=>{
  assert.match(work,/<div className="p-profile-stack p-work">\s*<section className="p-card p-work-bond">/)
  assert.match(work,/<\/section>\s*<LifecyclePanel view=\{view\} onAction=\{open\}\/>/)
  assert.match(lifecycle,/<section className="p-card p-work-status" aria-label="Situação profissional">/)
  assert.match(work,/action==='edit' && !locked && <EditBond/)
  assert.match(work,/view\.actions\.includes\(action\) && <LifecycleDialog/)
})
test('profile cards • three account sections, preview remains embedded',()=>{
  assert.match(account,/<div className="p-profile-stack p-account" aria-busy=\{busy\}>\s*<section className="p-card p-account-summary">/)
  assert.match(account,/<\/section>\s*\{account\?\.review\?<section className="p-card p-account-permissions">/)
  assert.match(account,/preview\?'p-job-summary':'p-card p-job-summary p-account-permissions'/)
  assert.match(account,/<section className="p-card p-account-management">\s*<h2>Gerenciar acesso<\/h2>/)
  assert.match(account,/linked && !credentials && linked\.manageable === true && <details/)
  assert.match(account,/if \(pending\.current \|\| busy \|\| credentials \|\| !canAccountAction\(account, action\.key\)\) return/)
})
test('profile cards • history remains guarded and work history does not return to UI',()=>{
  assert.match(read('model.js'),/export const canReadHistory=\(\)=>false/)
  assert.match(profile,/historyAllowed && <div/)
  assert.doesNotMatch(work,/Histórico do vínculo/)
})
