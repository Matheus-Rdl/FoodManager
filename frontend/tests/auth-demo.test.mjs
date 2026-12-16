/* ERP COMPANY — FOODMANAGER
 * @file tests/auth-demo.test.mjs
 * @module Auth
 * @layer Tests
 * @description EN: Development-only sign-in demo / PT: Demonstração de acesso em desenvolvimento
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 1.0.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-16 | 1.0.1 | Matheus Rodrigues | FIX | Login usability / Usabilidade do acesso
 * @history 2026-12-16 | 1.0.0 | Matheus Rodrigues | FEAT | Demo access / Acesso demonstrativo
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { createDemo } from '../src/features/auth/services/authDemo.js'

test('entrada fictícia não gera token ou senha', () => {
  assert.deepEqual(createDemo().login(' Ana ', 'demo'), { operator: 'Ana Lima' })
})
test('campos obrigatórios e tentativa recusada', () => {
  const demo = createDemo()
  for (const args of [[' ', 'demo'], ['ana', ''], ['ana', 'errada'], ['outro', 'demo']]) {
    assert.deepEqual(Object.keys(demo.login(...args)), ['error'])
  }
})
test('inativo permanece fora', () => {
  assert.match(createDemo().login('inativo', 'demo').error, /inativo/)
})
test('troca exige primeiro acesso e confirmação', () => {
  const demo = createDemo()
  assert.ok(demo.change('demo22', 'demo22').error)
  assert.deepEqual(demo.login('leo', 'demo'), { first: true })
  assert.ok(demo.change('demo', 'demo').error)
  assert.ok(demo.change('demo22', 'demo').error)
  assert.deepEqual(demo.change('demo22', 'demo22'), { operator: 'Leo Reis' })
  assert.ok(demo.change('demo22', 'demo22').error)
  demo.end('logout')
  assert.ok(demo.login('leo', 'demo').error)
  assert.equal(demo.login('leo', 'demo22').operator, 'Leo Reis')
  assert.ok(createDemo().login('leo', 'demo').first)
})
test('saída, cancelamento e expiração encerram a troca pendente', () => {
  const demo = createDemo()
  for (const reason of ['logout', 'expired', undefined]) {
    demo.login('leo', 'demo')
    const message = demo.end(reason)
    if (reason) assert.match(message, reason === 'expired' ? /expirada/ : /encerrada/)
    assert.ok(demo.change('demo22', 'demo22').error)
  }
})

test('campos incompletos permitem corrigir e tentar novamente', () => {
  const demo = createDemo()
  for (const pair of [['', ''], ['  ', 'demo'], ['ana', '']]) {
    assert.match(demo.login(...pair).error, /Preencha/)
  }
  assert.deepEqual(demo.login('ana', 'demo'), { operator: 'Ana Lima' })
})

test('confirmação vazia não conclui nem consome o primeiro acesso', () => {
  const demo = createDemo()
  assert.ok(demo.login('leo', 'demo').first)
  assert.ok(demo.change('demo22', '').error)
  assert.equal(demo.change('demo22', 'demo22').operator, 'Leo Reis')
})
