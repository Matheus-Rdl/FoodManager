/* ERP COMPANY — FOODMANAGER
 * @file tests/auth-api.test.mjs
 * @module Authentication
 * @layer Tests
 * @description EN: Web client tests / PT: Testes do cliente web
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 1.3.0
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-17 | 1.3.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 1.2.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 1.1.0 | Matheus Rodrigues | FEAT | Web login / Login web integrado
 */

import { isActivity, warningDelay } from '../src/features/auth/services/session.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createAuthApi } from '../src/features/auth/services/authApi.js'

const session = { username: 'teste', pages: ['overview'], company: 'alpha', unit: 'balcao', serverTime: 100, expiresAt: 5100 }
const ok = data => Response.json({ success: true, data })
const fail = status => new Response(null, { status })

test('login mantém a senha apenas no corpo da requisição e não repassa dados extras', async () => {
  const api = createAuthApi((url, init) => {
    assert.equal(url, '/api/v1/auth/login')
    assert.equal(init.method, 'POST')
    assert.equal(init.mode, 'same-origin')
    assert.equal(init.credentials, 'same-origin')
    assert.equal(init.redirect, 'error')
    assert.deepEqual(JSON.parse(init.body), { username: 'teste', password: ' x ' })
    return ok({ ...session, unexpected: true })
  })
  const result = await api.login('teste', ' x ')
  assert.deepEqual(Object.keys(result).sort(), ['company', 'operator', 'pages', 'unit', 'until'])
})
test('consulta não envia atividade nem dados', async () => {
  const api = createAuthApi((url, init) => {
    assert.equal(url, '/api/v1/auth/session')
    assert.equal(init.method, 'GET')
    assert.equal(init.body, undefined)
    assert.equal(init.cache, 'no-store')
    return ok(session)
  })
  assert.equal((await api.read()).operator, 'teste')
})
test('somente o login pode iniciar troca obrigatória', async () => {
  const api = createAuthApi(() => ok({ ...session, mustChangePassword: true }))
  const result = await api.login('teste', 'x')
  assert.equal(result.first, true)
  assert.equal(result.operator, undefined)
  assert.ok((await api.read()).error)
  assert.ok((await api.change('x', 'x')).error)
})
test('troca usa os dois campos sem credenciais na URL', async () => {
  const api = createAuthApi((url, init) => {
    assert.equal(url, '/api/v1/auth/password/first')
    assert.deepEqual(JSON.parse(init.body), { newPassword: 'a', confirmation: 'b' })
    return fail(422)
  })
  assert.match((await api.change('a', 'b')).error, /símbolo/)
})
test('ativação não concede sessão', async () => {
  const api = createAuthApi((url, init) => {
    assert.equal(url, '/api/v1/auth/devices/activate')
    assert.equal(JSON.parse(init.body).code, 'abc')
    return ok({ state: 'authorized', ...session })
  })
  assert.deepEqual(await api.login('teste', 'x', 'abc'), { activated: true })
})
test('resposta inválida ou vencida nunca libera o painel', async () => {
  for (const data of [null, {}, { ...session, expiresAt: 100 }, { ...session, unit: '' }]) {
    assert.ok((await createAuthApi(() => ok(data)).read()).error)
  }
})
test('indisponibilidade não aciona o login demonstrativo', async () => {
  for (const send of [() => fail(503), () => new Response('<html>'), () => { throw Error() }]) {
    assert.match((await createAuthApi(send).login('ana', 'demo')).error, /indisponível/)
  }
})
test('credenciais recusadas não distinguem motivo', async () => {
  const api = createAuthApi(() => fail(401))
  assert.deepEqual(await api.login('a', 'x'), await api.login('b', 'y'))
  assert.ok((await api.read()).denied)
})
test('saída exige resposta 204 e não envia corpo', async () => {
  const api = createAuthApi((url, init) => {
    assert.equal(url, '/api/v1/auth/logout')
    assert.equal(init.method, 'POST')
    assert.equal(init.body, undefined)
    return fail(204)
  })
  assert.ok((await api.logout()).ended)
  for (const status of [200, 403, 503]) assert.ok((await createAuthApi(() => fail(status)).logout()).error)
})

test('27.1 • 403 mantém sessão e atualiza acessos sem confundir com 401', async () => {
  const paths = []
  const api = createAuthApi((url, init) => {
    paths.push(url)
    assert.equal(init.method, 'GET')
    return url.endsWith('/session') ? ok(session) : fail(403)
  })
  assert.ok((await api.page('settings')).restricted)
  assert.deepEqual(paths, ['/api/v1/auth/pages/settings', '/api/v1/auth/session'])
  assert.ok((await createAuthApi(() => fail(401)).page('orders')).denied)
})
test('27.1 • recusa contrato incompleto ou tipo de página inválido', async () => {
  for (const pages of [null, [], ['overview', {}], ['other']]) {
    assert.ok((await createAuthApi(() => ok({ ...session, pages })).read()).error)
  }
  assert.ok((await createAuthApi(() => ok(session)).page('../invalid')).error)
})


test('27.2 • apenas interação humana em aba visível', () => {
  for (const type of ['pointerdown', 'input', 'keydown', 'wheel']) {
    const event = { type, isTrusted: true }
    assert.ok(isActivity(event, 'visible'))
    assert.ok(!isActivity(event, 'hidden'))
    assert.ok(!isActivity({ ...event, repeat: true }, 'visible'))
    assert.ok(!isActivity({ ...event, isTrusted: false }, 'visible'))
  }
  for (const type of ['focus', 'mousemove', 'visibilitychange', 'scroll', 'load']) {
    assert.ok(!isActivity({ type, isTrusted: true }, 'visible'))
  }
})
test('27.2 • aviso no primeiro vencimento, inclusive após retomada', () => {
  assert.equal(warningDelay(1800000, 0), 1680000)
  assert.equal(warningDelay(1800000, 1680001), 0)
})
test('27.2 • atividade não carrega prazo nem credenciais no corpo', async () => {
  const api = createAuthApi((path, init) => {
    assert.equal(path, '/api/v1/auth/activity')
    assert.equal(init.method, 'POST')
    assert.equal(init.body, undefined)
    return ok(session)
  })
  assert.equal((await api.activity()).operator, 'teste')
  assert.ok((await createAuthApi(() => fail(401)).activity()).denied)
})
