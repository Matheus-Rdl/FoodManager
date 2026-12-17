/* ERP COMPANY — FOODMANAGER
 * @file tests/access-rules.test.mjs
 * @module Authentication
 * @layer Tests
 * @description EN: Access validation / PT: Validação de acesso
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.1.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 1.1.1 | Matheus Rodrigues | FIX | Login QA / Ajustes de acesso após QA
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { passwordChecks, reconnectAction, restored } from '../src/features/auth/services/accessRules.js'

test('estrutura da senha • limites Unicode e igualdade', () => {
  for (const length of [7, 8, 128, 129]) {
    const value = 'a'.repeat(length - 2) + '1🌱'
    assert.equal(passwordChecks(value, value).every(Boolean), length >= 8 && length <= 128)
  }
  assert.deepEqual(passwordChecks('', ''), [false, false, false, false])
})
test('indicadores independentes de número, símbolo e confirmação', () => {
  assert.deepEqual(passwordChecks('abcdefgh', 'abcdefgh'), [true, false, false, true])
  assert.deepEqual(passwordChecks('abcdefg8', ''), [true, true, false, false])
  assert.deepEqual(passwordChecks('abcdef8!', 'a'), [true, true, true, false])
})
test('reconectar não restaura painel com saída pendente', () => {
  assert.equal(reconnectAction({ unavailable: true }, true), 'logout')
  assert.equal(reconnectAction({ retryExit: true }, false), 'logout')
  assert.equal(reconnectAction({ loading: true }, true), 'wait')
})
test('a volta da rede exige leitura da sessão, sem conceder acesso local', () => {
  assert.equal(reconnectAction({ unavailable: true }, false), 'read')
  assert.equal(reconnectAction({}, false), 'wait')
  assert.deepEqual(restored({ error: 'offline' }, 0, 2), { unavailable: true })
  assert.deepEqual(restored({ denied: true }, 0, 2), {})
})
test('somente sessão validada restaura o usuário, prazo da troca é restrito', () => {
  assert.deepEqual(restored({ denied: true }, 10, 9), { first: true, until: 10 })
  assert.deepEqual(restored({ denied: true }, 10, 10), {})
  assert.deepEqual(restored({ operator: 'a' }, 10, 9), { operator: 'a' })
})
