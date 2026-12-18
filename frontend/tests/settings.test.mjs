/* ERP COMPANY — FOODMANAGER
 * @file tests/settings.test.mjs
 * @module Settings
 * @layer Tests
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

import test from 'node:test'
import assert from 'node:assert/strict'
import { initialSettings } from '../src/features/settings/services/demo.js'
import { copyDay, validate } from '../src/features/settings/utils/rules.js'

test('os dados iniciais são válidos e independentes por sessão', () => {
  const first = initialSettings()
  for (const [key, group] of Object.entries(first)) assert.deepEqual(validate(key, group), {})
  first.hours.week[0].open = true
  assert.equal(initialSettings().hours.week[0].open, false)
})
test('valida identidade e contatos sem obrigar campos opcionais', () => {
  assert.ok(validate('identity', { name: ' ', unit: 'Matriz' }).name)
  assert.deepEqual(Object.keys(validate('contact', { phone: 'abc', email: 'a@', site: 'abc' })), ['phone','email','site'])
  assert.deepEqual(validate('address', { zip: '00000-000', uf: 'SP' }), {})
  assert.ok(validate('address', { uf: 'ZZ' }).uf)
})
test('passagem da meia-noite é válida, intervalos vazios não são', () => {
  const { hours } = initialSettings()
  for (const [to, valid] of [['01:00',true],['14:00',false],['',false],['25:00',false]]) {
    hours.week[1].to = to
    assert.equal(!validate('hours', hours)[1], valid)
  }
})
test('copiar não altera a origem nem os dias não selecionados', () => {
  const { week } = initialSettings().hours
  const next = copyDay(week, 0, [1, 2])
  assert.deepEqual(next.map(day => day.open), [false,false,false,true,true,true,true])
  assert.notEqual(next[0], next[1])
  assert.ok(week[1].open)
})
test('a modalidade padrão precisa estar disponível', () => {
  const { service } = initialSettings()
  service.enabled[0] = false
  assert.ok(validate('service', service).preferred)
  service.preferred = 1
  assert.deepEqual(validate('service', service), {})
})
test('valida limites por modalidade e exige ordem crescente', () => {
  const { limits } = initialSettings()
  for (const critical of ['0','19','20','20.5','','-1']) {
    limits.rows[2].critical = critical
    assert.deepEqual(Object.keys(validate('limits', limits)), ['2'])
  }
})

test('28.2 • CEP preserva campos manuais, número e complemento', async () => {
  const { mergeAddress } = await import('../src/features/settings/services/api.js')
  const source = { street: 'Praça da Sé', district: 'Sé', city: 'São Paulo', uf: 'SP', number: '1', extra: 'sala' }
  assert.deepEqual(mergeAddress(source, new Set(['district'])), { street: 'Praça da Sé', city: 'São Paulo', uf: 'SP' })
})
test('28.2 • empresa exige razão social e limites numéricos compatíveis com a API', () => {
  assert.ok(validate('business', { legal:' ' }).legal)
  assert.deepEqual(validate('business', { legal:'Empresa Modelo' }), {})
  assert.ok(validate('limits', { rows:[{attention:'01', critical:'40'}] })[0])
})
