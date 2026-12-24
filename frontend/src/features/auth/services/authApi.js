/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/authApi.js
 * @module Authentication
 * @layer Service
 * @description EN: Web authentication client / PT: Cliente de autenticação web
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-24
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-24 | 1.3.1 | Matheus Rodrigues | FEAT | Cancelable session read / Consulta de sessão cancelável
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 */

const unavailable = { error: 'Serviço indisponível. Verifique a conexão e tente novamente.' }
const denied = { denied: true, error: 'Acesso recusado. Verifique os dados e a autorização do navegador.' }

// EN: Never persist or forward credentials to a redirect.
// PT: Nunca persistir credenciais nem encaminhá-las em redirecionamentos.
export function createAuthApi(send = globalThis.fetch) {
  async function request(path, body, signal) {
    try {
      const started = Date.now()
      const response = await send('/api/v1/auth/' + path, {
        method: path === 'devices' || path === 'session' || path.startsWith('pages/') ? 'GET' : 'POST',
        credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
        cache: 'no-store', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
        ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      })
      if (response.status === 401) return denied
      if (response.status === 403 && path.startsWith('pages/')) return { restricted: true }
      if (response.status === 403 || response.status === 409) return { error: denied.error }
      if (response.status === 422) return { error: path === 'password/first'
        ? 'Escolha uma senha diferente da provisória, com número e símbolo, e confirme os campos.'
        : 'Confira os campos informados.' }
      if (path === 'logout') return response.status === 204 ? { ended: true } : unavailable
      if (response.status !== 200) return unavailable
      const payload = await response.json()
      if (payload?.success !== true || !payload.data) return unavailable
      const d = payload.data
      if (path === 'devices') return Array.isArray(d) ? { items: d } : unavailable
      if (path === 'devices/request') return d.state === 'pending' && typeof d.id === 'string'
        ? { pending: d.id } : unavailable
      if (path === 'devices/approve' || path === 'devices/revoke') {
        return d.id === body.id && d.state === (path.endsWith('approve') ? 'authorized' : 'revoked')
          ? { done: true } : unavailable
      }
      if (path === 'devices/activate') return d.state === 'authorized' ? { activated: true } : unavailable
      if (!Number.isSafeInteger(d.expiresAt) || !Number.isSafeInteger(d.serverTime) ||
          d.expiresAt <= d.serverTime) return unavailable
      const until = started + Math.min(d.expiresAt - d.serverTime, 43200000)
      if (d.mustChangePassword === true) return path === 'login' ? { first: true, until } : unavailable
      if (![d.username, d.company, d.unit].every(v => typeof v === 'string' && v.trim())) return unavailable
      if (!Array.isArray(d.pages) || !d.pages.includes('overview') ||
          !d.pages.every(page => typeof page === 'string' && /^[a-z-]+$/.test(page))) return unavailable
      const warning = Number.isSafeInteger(d.warnAt) && d.warnAt === d.expiresAt - 120000
        ? { warnAt: until - (d.expiresAt - d.warnAt) } : {}
      const controls = d.controls
      const management = typeof controls?.current === 'string' ? { controls: {
        current: controls.current, approve: controls.approve === true, revoke: controls.revoke === true,
      } } : {}
      return { ...management, ...warning, operator: d.username, company: d.company, unit: d.unit, until, pages: d.pages }
    } catch {
      return unavailable
    }
  }
  return {
    login: (username, password, code) => code === undefined
      ? request('login', { username, password })
      : request('devices/activate', { username, password, code }),
    change: (newPassword, confirmation) => request('password/first', { newPassword, confirmation }),
    activity: () => request('activity'),
    enroll: (username, password) => request('devices/request', { username, password }),
    devices: () => request('devices'),
    approve: (id, name, purpose) => request('devices/approve', { id, name, purpose, confirm: true, expiresAt: null }),
    revoke: (id, reason) => request('devices/revoke', { id, reason, confirm: true }),
    read: signal => request('session', undefined, signal),
    page: async page => {
      if (typeof page !== 'string' || !/^[a-z-]+$/.test(page)) return unavailable
      const data = await request('pages/' + page)
      if (!data.restricted) return data
      // EN: Refresh the menu after a refusal. PT: Atualizar o menu após uma recusa.
      const current = await request('session')
      return current.operator ? { ...current, restricted: true } : current
    },
    logout: () => request('logout'),
  }
}
