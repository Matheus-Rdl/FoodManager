/* ERP COMPANY — FOODMANAGER
 * @file src/features/pdv/attendanceFullscreen.js
 * @module PDV QA
 * @layer UI
 * @description EN: Native fullscreen lifecycle for touch attendance / PT: Ciclo de tela cheia nativa no atendimento por toque
 * @author Matheus Rodrigues
 * @created 2026-12-24
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 0.1.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-24 | 0.1.0 | Matheus Rodrigues | INIT | Native fullscreen with internal fallback / Tela cheia nativa com alternativa interna
 */

// EN: Target the document, not the PDV section: body portals and the QA banner must remain visible.
// PT: Usar o documento, não a seção PDV: portais no body e o aviso QA devem permanecer visíveis.
export function createAttendanceFullscreen(doc, publish) {
  const root = doc.documentElement
  let active = false, native = false, pending = false, disposed = false, message = ''
  const emit = () => { if (!disposed) publish({active, native, pending, message}) }
  const reset = () => { active = false; native = false; message = '' }
  const change = () => {
    if (native && doc.fullscreenElement !== root) { reset(); emit() }
  }
  doc.addEventListener('fullscreenchange', change)

  // EN: The first request must run directly in the trusted click, before any await.
  // PT: A primeira solicitação deve ocorrer diretamente no clique real, antes de qualquer await.
  async function toggle() {
    if (disposed || pending) return
    if (active) {
      if (!native || doc.fullscreenElement !== root) { reset(); emit(); return }
      pending = true; emit()
      try {
        await doc.exitFullscreen()
        if (doc.fullscreenElement !== root) reset()
        else message = 'Não foi possível sair da tela cheia nativa. Use o controle do navegador.'
      } catch {
        if (doc.fullscreenElement !== root) reset()
        else message = 'Não foi possível sair da tela cheia nativa. Use o controle do navegador.'
      } finally { pending = false; emit() }
      return
    }
    active = true; message = ''
    if (doc.fullscreenElement || doc.fullscreenEnabled === false || typeof root.requestFullscreen !== 'function') {
      message = 'Modo atendimento ativo. Tela cheia nativa indisponível nesta janela.'; emit(); return
    }
    pending = true; emit()
    try {
      await root.requestFullscreen({navigationUI: 'hide'})
      native = doc.fullscreenElement === root
      if (disposed) {
        if (native) { try { await doc.exitFullscreen() } catch { /* browser controls remain available */ } }
        return
      }
      if (!native) message = 'Modo atendimento ativo. O navegador não manteve a tela cheia nativa.'
    } catch {
      message = 'Modo atendimento ativo. O navegador não permitiu a tela cheia nativa.'
    } finally { pending = false; emit() }
  }

  // EN: Do not exit fullscreen owned by another element; ignore late results after unmount.
  // PT: Não sair de tela cheia de outro elemento; ignorar resultados tardios após desmontagem.
  function dispose() {
    disposed = true
    doc.removeEventListener('fullscreenchange', change)
    if (native && doc.fullscreenElement === root && !pending) {
      try { Promise.resolve(doc.exitFullscreen()).catch(() => {}) } catch { /* browser controls remain available */ }
    }
  }
  return {toggle, dispose}
}
