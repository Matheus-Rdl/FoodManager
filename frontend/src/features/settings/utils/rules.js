/* ERP COMPANY — FOODMANAGER
 * @file src/features/settings/utils/rules.js
 * @module Settings
 * @layer Domain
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

export function copyDay(week, source, targets) {
  return week.map((day, index) => targets.includes(index) ? { ...week[source] } : day)
}

export function validate(group, data) {
  const errors = {}
  if (group === 'business' && data.legal.trim().length < 2) errors.legal = 'Informe a razão social.'
  if (group === 'identity') {
    for (const key of ['name', 'unit']) if (!data[key]?.trim()) errors[key] = 'Preencha este campo.'
  }
  if (group === 'address') {
    if (data.zip && !/^\d{5}-?\d{3}$/.test(data.zip)) errors.zip = 'Use 00000-000.'
    if (data.uf && !'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(data.uf)) errors.uf = 'Informe uma UF válida.'
  }
  if (group === 'contact') {
    for (const key of ['phone', 'whats']) {
      if (data[key] && (!/^[+()\d .-]+$/.test(data[key]) || !/^\d{10,13}$/.test(data[key].replace(/\D/g, '')))) errors[key] = 'Inclua o DDD e o número.'
    }
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Confira o endereço de e-mail.'
    if (data.site && (!/^https?:\/\//i.test(data.site) || !URL.canParse(data.site))) errors.site = 'Use um endereço completo com https:// ou http://.'
  }
  if (group === 'hours') data.week.forEach(({ open, from, to }, i) => {
    const time = /^([01]\d|2[0-3]):[0-5]\d$/
    if (!time.test(from) || !time.test(to) || (open && from === to)) errors[i] = 'Informe horários válidos e diferentes.'
  })
  if (group === 'service' && !data.enabled[data.preferred]) errors.preferred = 'Ative ao menos uma modalidade e escolha uma opção ativa.'
  if (group === 'limits') data.rows.forEach(({ attention, critical }, i) => {
    if (![attention, critical].every(n => /^[1-9]\d{0,7}$/.test(n) && Number.isSafeInteger(+n) && +n > 0) ||
        +attention >= +critical) errors[i] = 'Use minutos inteiros positivos. O limite crítico deve ser maior.'
  })
  return errors
}
