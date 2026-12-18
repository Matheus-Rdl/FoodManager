/* ERP COMPANY — FOODMANAGER
 * @file src/settings/model.js
 * @module Settings
 * @layer Domain
 * @description EN: Establishment preferences and postal lookup / PT: Preferências do estabelecimento e consulta de CEP
 * @author Matheus Rodrigues
 * @created 2026-12-17
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.12.0
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 */

import { HttpProblem } from '../core/http/problem.js';

export const actions = {
  business: ['settings.legal'], identity: ['settings.name', 'settings.logo'],
  contact: ['settings.contact'], address: ['settings.address'],
  hours: ['settings.hours', 'settings.days'], service: ['settings.service'],
  limits: ['settings.limits'], audio: ['settings.alerts'], regional: ['settings.region'],
};
export function defaults(company) {
  return {
    business: { legal: '', tax: '', id: company },
    identity: { name: '', unit: '', logo: '' },
    contact: { phone: '', whats: '', email: '', social: '', site: '' },
    address: { zip: '', street: '', number: '', extra: '', district: '', city: '', uf: '' },
    hours: { week: Array.from({ length: 7 }, () => ({ open: false, from: '14:00', to: '23:00' })), holidays: true },
    service: { enabled: [true, true, true], preferred: 0, requireName: false, confirm: true },
    limits: { rows: Array.from({ length: 3 }, () => ({ attention: '20', critical: '40' })) },
    audio: { sound: true },
    regional: { zone: 'America/Sao_Paulo', language: 'Português (Brasil)', currency: 'Real (R$)', format: 'DD/MM/AAAA · 24 horas' },
  };
}

const valid = condition => { if (!condition) throw new HttpProblem(422); };
const zones = new Set([...Intl.supportedValuesOf('timeZone'), 'UTC']);
const time = /^([01]\d|2[0-3]):[0-5]\d$/;
const minutes = /^[1-9]\d{0,7}$/;
function shape(input, template, field) {
  if (Array.isArray(template)) {
    valid(Array.isArray(input) && input.length === template.length);
    template.forEach((item, i) => shape(input[i], item));
  } else if (typeof template === 'object') {
    valid(input && typeof input === 'object' && !Array.isArray(input) && Object.keys(input).length === Object.keys(template).length);
    for (const [key, value] of Object.entries(template)) {
      valid(Object.hasOwn(input, key));
      shape(input[key], value, key);
    }
  } else {
    valid(typeof input === typeof template);
    if (typeof input === 'string') valid(input.length <= (field === 'logo' ? 57000 : 150) && !/\p{Cc}/u.test(input));
  }
}

// EN: Validate the full group against trusted state. PT: Validar o grupo inteiro contra o estado confiável.
export function checkValue(group, v, previous) {
  valid(Object.hasOwn(actions, group));
  shape(v, previous);
  switch (group) {
    case 'business':
      valid(v.id === previous.id && v.tax === previous.tax && v.legal.trim().length >= 2);
      break;
    case 'identity': {
      valid(v.name.trim() && v.unit.trim());
      if (v.logo) {
        valid(/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(v.logo));
        const png = Buffer.from(v.logo.slice(22), 'base64');
        valid(png.length >= 45 && png.subarray(0,16).toString('hex') === '89504e470d0a1a0a0000000d49484452' &&
          [16,20].every(i => png.readUInt32BE(i) > 0 && png.readUInt32BE(i) <= 320) &&
          png.subarray(-8).toString('hex') === '49454e44ae426082');
      }
      break;
    }
    case 'contact':
      for (const phone of [v.phone,v.whats]) valid(!phone || (/^[+()\d .-]+$/.test(phone) && /^\d{10,13}$/.test(phone.replace(/\D/g,''))));
      valid(!v.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email));
      valid(!v.site || (/^https?:\/\//i.test(v.site) && URL.canParse(v.site)));
      break;
    case 'address':
      valid(!v.zip || /^\d{5}-?\d{3}$/.test(v.zip));
      valid(!v.uf || 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(v.uf));
      break;
    case 'hours':
      valid(v.week.every(d => time.test(d.from) && time.test(d.to) && (!d.open || d.from !== d.to)));
      break;
    case 'service':
      valid(Number.isInteger(v.preferred) && v.enabled[v.preferred] === true);
      break;
    case 'limits':
      valid(v.rows.every(r => minutes.test(r.attention) && minutes.test(r.critical) && +r.attention < +r.critical));
      break;
    case 'regional':
      valid(zones.has(v.zone) && ['language','currency','format'].every(k => v[k] === previous[k]));
  }
}
