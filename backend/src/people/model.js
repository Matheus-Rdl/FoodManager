
/* ERP COMPANY — FOODMANAGER
 * @file src/people/model.js
 * @module People
 * @layer Domain
 * @description EN: People directory and personal records / PT: Cadastro e consulta de pessoas
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Individual history / Histórico individual
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective account management permission / Permissão efetiva de gerenciamento de contas
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 */

import { HttpProblem } from '../core/http/problem.js';

export const basic = { name:120, preferred:80, phone:24, email:150 };
export const personal = { cpf:14, rg:30, birth:10, zip:9, street:150, number:20, extra:100, district:150,
  city:150, uf:2, contact:120, relation:50, emergency:24, notes:500, photo:33000 };
const check = valid => { if (!valid) throw new HttpProblem(422); };
export const object = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const validId = v => typeof v === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(v);
export function text(v,limit) {
  check(typeof v === 'string' && v.length <= limit && v.isWellFormed() && !/\p{Cc}/u.test(v));
  return v.trim().replace(/\s+/gu,' ');
}
export function cpfNumber(input) {
  check(/^(?:\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/.test(input));
  const digits = input.replace(/\D/g,'');
  check(!/^(\d)\1+$/.test(digits));
  for (const n of [9,10]) {
    let total = 0;
    for (let i=0;i<n;i++) total += Number(digits[i])*(n+1-i);
    check((total*10%11)%10 === Number(digits[n]));
  }
  return digits;
}
function phone(input) {
  check(/^\+?[\d ()-]+$/.test(input));
  const digits = input.replace(/\D/g,'');
  check(digits.length>=8 && digits.length<=15);
  return input;
}
// EN: Bounded canvas JPEG only. PT: Verificar formato e dimensões antes de persistir a miniatura.
function checkPhoto(url) {
  const prefix='data:image/jpeg;base64,';
  check(url.startsWith(prefix));
  const data=Buffer.from(url.slice(prefix.length),'base64');
  check(data.length<=24000 && data.length>=64 && data.toString('base64')===url.slice(prefix.length));
  check(data.readUInt16BE(0)===0xffd8 && data.readUInt16BE(data.length-2)===0xffd9);
  let offset=2;
  while (offset+10<data.length && data[offset]===255) {
    const marker=data[offset+1], size=data.readUInt16BE(offset+2);
    check(size>=2 && offset+size+2<=data.length);
    if (marker===192 || marker===194) {
      const h=data.readUInt16BE(offset+5),w=data.readUInt16BE(offset+7);
      check(size>=8 && h>0 && w>0 && h<=256 && w<=256);
      return;
    }
    offset+=2+size;
  }
  check(false);
}
export function rights({allow,manageJobs}) {
  const read=allow('staff.read'), edit=read && allow('staff.edit'), full=read && allow('staff.private');
  const link=read && allow('staff.link');
  // EN: Account management requires the effective authorization used by the backend.
  // PT: O gerenciamento de contas exige a autorização efetiva utilizada pelo backend.
  return {read, edit, full, link, multiple:read && allow('staff.multiple'), create:allow('staff.create'),
    fields:edit && full && allow('staff.fields'), history:false, manageAccount:read && full && link && manageJobs===true};
}
export function validate(value, full, fields) {
  const keys=full ? {...basic,...personal} : basic;
  check(object(value) && Object.hasOwn(value,'name') && Object.hasOwn(value,'phone'));
  const data={};
  for (const [key,v] of Object.entries(value)) {
    if (key==='custom' && full) {
      check(object(v));
      data.custom={};
      for (const [id,val] of Object.entries(v)) {
        check(validId(id) && fields.some(f=>f.id===id));
        data.custom[id]=text(val,160);
      }
      continue;
    }
    check(Object.hasOwn(keys,key));
    data[key]=text(v,keys[key]);
  }
  check(data.name && /\p{L}/u.test(data.name));
  phone(data.phone);
  if (data.email) check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email));
  if (data.emergency) phone(data.emergency);
  if (data.cpf) data.cpf=cpfNumber(data.cpf);
  if (data.birth) {
    const t=Date.parse(data.birth);
    check(/^\d{4}-\d{2}-\d{2}$/.test(data.birth) && t<=Date.now() &&
      new Date(t).toISOString().slice(0,10)===data.birth);
  }
  if (data.zip) check(/^\d{5}-?\d{3}$/.test(data.zip));
  if (data.uf) {
    data.uf=data.uf.toUpperCase();
    check('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ').includes(data.uf));
  }
  if (data.photo) checkPhoto(data.photo);
  return data;
}
