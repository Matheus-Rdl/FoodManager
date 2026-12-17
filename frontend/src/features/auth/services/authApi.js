/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/authApi.js
 * @module Authentication
 * @layer Service
 * @description EN: Web authentication client / PT: Cliente de autenticação web
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.2.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 */

const unavailable = { error: 'Serviço indisponível. Verifique a conexão e tente novamente.' }
const denied = { denied: true, error: 'Acesso recusado. Verifique os dados e a autorização do navegador.' }

// EN: Never persist or forward credentials to a redirect.
// PT: Nunca persistir credenciais nem encaminhá-las em redirecionamentos.
export function createAuthApi(send = globalThis.fetch) {
  async function request(path, body) {
    try {
      const response = await send('/api/v1/auth/' + path, {
        method: path === 'session' || path.startsWith('pages/') ? 'GET' : 'POST',
        credentials: 'same-origin', mode: 'same-origin', redirect: 'error',
        cache: 'no-store', signal: AbortSignal.timeout(15000),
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
      if (path === 'devices/activate') return d.state === 'authorized' ? { activated: true } : unavailable
      if (!Number.isSafeInteger(d.expiresAt) || !Number.isSafeInteger(d.serverTime) ||
          d.expiresAt <= d.serverTime) return unavailable
      const until = Date.now() + Math.min(d.expiresAt - d.serverTime, 43200000)
      if (d.mustChangePassword === true) return path === 'login' ? { first: true, until } : unavailable
      if (![d.username, d.company, d.unit].every(v => typeof v === 'string' && v.trim())) return unavailable
      if (!Array.isArray(d.pages) || !d.pages.includes('overview') ||
          !d.pages.every(page => typeof page === 'string' && /^[a-z-]+$/.test(page))) return unavailable
      return { operator: d.username, company: d.company, unit: d.unit, until, pages: d.pages }
    } catch {
      return unavailable
    }
  }
  return {
    login: (username, password, code) => code === undefined
      ? request('login', { username, password })
      : request('devices/activate', { username, password, code }),
    change: (newPassword, confirmation) => request('password/first', { newPassword, confirmation }),
    read: () => request('session'),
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
