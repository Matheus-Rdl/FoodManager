/* ERP COMPANY — FOODMANAGER
 * @file src/features/auth/services/authDemo.js
 * @module Auth
 * @layer Service
 * @description EN: Development-only sign-in demo / PT: Demonstração de acesso em desenvolvimento
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

const accounts = [
  { id: 'ana', name: 'Ana Lima' },
  { id: 'leo', name: 'Leo Reis', first: true },
  { id: 'inativo', inactive: true },
]

// Only a scenario flag survives logout. / Apenas o estado do cenário sobrevive à saída.
export function createDemo() {
  let changed = false
  let pending = false
  return {
    login(user, password) {
      pending = false
      const account = accounts.find(item => item.id === user.trim().toLowerCase())
      if (!user.trim() || !password) return { error: 'Preencha o usuário e a senha.' }
      if (!account || password !== (account.first && changed ? 'demo22' : 'demo')) {
        return { error: 'Usuário ou senha incorretos. Tente novamente.' }
      }
      if (account.inactive) return { error: 'Usuário inativo. Procure o administrador.' }
      pending = Boolean(account.first && !changed)
      return pending ? { first: true } : { operator: account.name }
    },
    change(password, confirmation) {
      if (!pending) return { error: 'Entre novamente.' }
      if (password !== 'demo22') return { error: 'Use somente a nova senha fictícia indicada.' }
      if (confirmation !== password) return { error: 'As senhas não coincidem.' }
      pending = false
      changed = true
      return { operator: accounts.find(item => item.first).name }
    },
    end(reason) {
      pending = false
      return reason === 'expired' ? 'Sessão expirada. Entre novamente.'
        : reason === 'logout' ? 'Sessão encerrada.' : ''
    },
  }
}
