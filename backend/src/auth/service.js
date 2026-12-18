/* ERP COMPANY — FOODMANAGER
 * @file src/auth/service.js
 * @module Authentication
 * @layer Application
 * @description EN: Session lifecycle and sliding attempt window.
 *              PT: Ciclo das sessões e janela móvel de tentativas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-18
 * @modifiedBy Matheus Rodrigues
 * @version 0.18.0-rc.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | FEAT | Account creation / Criação de contas
 * @history 2026-12-18 | 0.17.0 | Matheus Rodrigues | FEAT | Job permissions / Permissões por função
 * @history 2026-12-18 | 0.16.0 | Matheus Rodrigues | FEAT | Team assignments / Vínculos e funções por unidade
 * @history 2026-12-18 | 0.15.0 | Matheus Rodrigues | FEAT | People directory / Cadastro de pessoas
 * @history 2026-12-17 | 0.12.0 | Matheus Rodrigues | FEAT | Persistent settings / Configurações persistentes e CEP
 * @history 2026-12-17 | 0.11.0 | Matheus Rodrigues | FEAT | Session and browser access / Sessão e acesso do navegador
 * @history 2026-12-17 | 0.10.0 | Matheus Rodrigues | FEAT | Scoped navigation / Rotas e menus por acesso
 * @history 2026-12-17 | 0.8.2 | Matheus Rodrigues | FEAT | Single-use grants / Autorizações de uso único
 * @history 2026-12-17 | 0.8.0 | Matheus Rodrigues | FEAT | Persistent audit / Auditoria persistente
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Session lifecycle and sliding attempt window / Ciclo das sessões e janela móvel de tentativas
 */

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { permission } from './permissions.js';
import { evaluate, allowedPages, categoriesAllowed } from './authorization.js';
import { HttpProblem } from '../core/http/problem.js';
import { matches, hashPassword, temporaryPassword, acceptable } from './password.js';

const minute = 60_000;
const windowMs = 15 * minute;
const digest = value => createHash('sha256').update(value).digest('hex');
const deadline = s => Math.min(s.started + 720 * minute, s.last + 30 * minute);

export function createAuth({ labUnit, trail, devices, accounts, company, unit, now = Date.now, write = console.log, authorizeReset = () => false }) {
  if (!trail) throw new TypeError('Audit required');
  if (!devices) throw new TypeError('Device policy required');
  function audit(event, account, operator) {
    const line = JSON.stringify({ event, company, unit, operator, actor: account?.actor, at: now() });
    try { write(line); } catch { /* EN: No sensitive fallback. PT: Sem expor dados na falha. */ }
  }
  function deny(event, account) {
    audit(event, account);
    const error = new HttpProblem(401);
    error.event = event;
    if (account?.company === company && account.units?.includes(unit)) error.actor = account.actor;
    throw error;
  }
  // EN: Collect denials at the public service boundary, never retain request data.
  // PT: Registrar recusas na fronteira do serviço, sem guardar o conteúdo da requisição.
  const guarded = operation => async (...args) => {
    try { return await operation(...args); }
    catch (error) {
      if (error instanceof HttpProblem && [401, 403, 404].includes(error.status) && !error.recorded) {
        await trail.record(error.event ?? 'access.denied', { actor: error.actor });
      }
      throw error;
    }
  };
  function outcome(finish, event, actor, target, critical = false, deviceId, validUntil = Infinity) {
    return Object.assign(finish, { event, facts: { actor, target, deviceId }, critical, validUntil });
  }
  function eligible(a) {
    return a?.active === true && a.company === company && a.member === true &&
      Array.isArray(a.units) && a.units.includes(unit);
  }
  // EN: Retry from the latest state after concurrent writes, including revocation.
  // PT: Reavaliar o estado atual após escritas concorrentes, inclusive revogação.
  async function change(read, decide) {
    for (let i = 0; i < 32; i++) {
      const a = await read();
      const revision = a?.revision;
      const finish = await decide(a);
      if (!a || typeof revision !== 'string') throw new HttpProblem(503);
      a.revision = randomUUID();
      if (finish.facts) {
        finish.facts.roles = finish.event === 'password.issued' ? ['technicalAdmin'] :
          a.access?.find?.(binding => binding?.unit === unit)?.roles;
      }
      const row = finish.event && await trail.stage(a, finish.event, finish.facts, finish.critical);
      if (now() >= finish.validUntil) throw new HttpProblem(403);
      if (await accounts.save(a, revision)) {
        await trail.publish('auth_accounts_v1', a, row);
        return finish();
      }
    }
    throw new HttpProblem(503);
  }
  function view(a, s) {
    const expiresAt = deadline(s);
    const allowed = action => evaluate(a, company, unit, 'device.' + action, { company, unit }) === 'allow';
    const controls = allowed('list') ? {
      current: s.deviceId,
      approve: ['approve', 'name', 'bind', 'purpose'].every(allowed),
      revoke: allowed('revoke'),
    } : undefined;
    return { username: a._id, company, unit, controls, pages: allowedPages(a, company, unit), expiresAt, warnAt: expiresAt - 2 * minute, serverTime: now() };
  }

  function failure(a, time) {
    a.failures = a.failures.filter(t => t > time - windowMs);
    a.failures.push(time);
    const locked = a.failures.length >= 6;
    if (locked) {
      a.lockedUntil = time + windowMs;
      a.failures = [];
    }
    const event = locked ? 'login.locked' : 'login.refused';
    return outcome(() => {
      audit(event, a);
      const error = new HttpProblem(401);
      error.recorded = true;
      throw error;
    }, event, a.actor);
  }

  function issueSession(a, time, event, device, generation, deviceId) {
    const token = randomBytes(32).toString('base64url');
    const session = { hash: digest(token), unit, generation, deviceId, started: time, last: time };
    a.sessions = a.sessions.filter(s => deadline(s) > time);
    a.sessions.push(session);
    a.failures = [];
    a.lockedUntil = 0;
    return outcome(async () => {
      await devices.check(device, session);
      audit(event, a);
      return { token, data: view(a, session) };
    }, event, a.actor, undefined, event !== 'login.accepted', deviceId);
  }

  async function login({ username, password }, device, enrollment) {
    const name = username.trim().toLowerCase();
    let checked, valid;
    return change(() => accounts.byName(name), async a => {
      const temporary = a?.temporary;
      const encoded = temporary ? temporary.hash : a?.passwordHash;
      if (valid === undefined || checked !== encoded) {
        checked = encoded;
        valid = await matches(password, checked);
      }
      const time = now();
      if (!a) deny('login.refused');
      if (a.lockedUntil > time) deny('login.blocked', a);
      if (!eligible(a) || a.firstGrant) deny('login.refused', a);
      if (!valid) return failure(a, time);
      if (temporary && !(temporary.expiresAt > time)) deny('login.expired', a);
      // EN: Enrollment never issues a session or consumes the temporary password.
      // PT: Solicitar acesso não abre sessão nem consome a senha provisória.
      if (enrollment) return () => devices.enroll(a, enrollment.code, device);
      const browser = {};
      const generation = await devices.check(device, null, true, browser);
      if (!temporary) return issueSession(a, time, 'login.accepted', device, generation, browser.id);

      // EN: Consume once without creating a session. PT: Consumir uma vez sem abrir sessão.
      const token = randomBytes(32).toString('base64url');
      const expiresAt = Math.min(temporary.expiresAt, time + 30 * minute);
      a.firstGrant = { hash: digest(token), unit, generation, deviceId: browser.id, expiresAt, previous: temporary.hash };
      delete a.temporary;
      a.failures = [];
      a.lockedUntil = 0;
      return outcome(async () => {
        await devices.check(device, a.firstGrant);
        audit('password.firstRequired', a);
        return { token, data: { mustChangePassword: true, expiresAt, serverTime: now() } };
      }, 'password.firstRequired', a.actor, undefined, true, browser.id, expiresAt);
    });
  }

  function inspect(a, hash) {
    const s = a?.sessions.find(item => item.hash === hash && item.unit === unit);
    if (!s || !eligible(a) || a.firstGrant || a.temporary) deny('session.refused', a);
    if (deadline(s) <= now()) deny('session.expired', a);
    return s;
  }

  async function session(token, action = 'read', device, page) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    // EN: Polling never renews inactivity. PT: Consultas automáticas não renovam a sessão.
    if (action === 'read') {
      const a = await accounts.byToken(hash);
      const s = inspect(a, hash);
      await devices.check(device, s);
      const data = view(a, s);
      if (page !== undefined && !data.pages.includes(page)) {
        await trail.record('access.denied', { actor: a.actor, deviceId: s.deviceId });
        throw new HttpProblem(403);
      }
      return data;
    }
    if (action === 'logout' && await accounts.byGrant(hash)) {
      return change(() => accounts.byGrant(hash), async a => {
        if (!eligible(a) || a.firstGrant?.unit !== unit) deny('session.refused', a);
        await devices.check(device, a.firstGrant);
        const deviceId = a.firstGrant.deviceId;
        delete a.firstGrant;
        return outcome(() => audit('password.cancelled', a), 'password.cancelled', a.actor, undefined, false, deviceId);
      });
    }
    return change(() => accounts.byToken(hash), async a => {
      const s = inspect(a, hash);
      await devices.check(device, s, action === 'activity');
      if (action === 'logout') {
        a.sessions = a.sessions.filter(item => item.hash !== hash);
        return outcome(() => audit('logout', a), 'logout', a.actor, undefined, false, s.deviceId);
      }
      // EN: Device I/O may cross the deadline. PT: A consulta ao dispositivo pode ultrapassar o prazo.
      const time = now();
      if (deadline(s) <= time) deny('session.expired', a);
      s.last = time;
      return () => view(a, s);
    });
  }

  // EN: Resolve the resource by scope, then re-read rights after asynchronous work.
  // PT: Consultar pelo escopo e reler direitos após o trabalho assíncrono.
  async function authorize(token, action, resource, device) {
    if (typeof token !== 'string' || !token) deny('session.refused');
    const hash = digest(token);
    const account = await accounts.byToken(hash);
    await devices.check(device, inspect(account, hash));
    const decision = evaluate(account, company, unit, action, resource);
    if (decision === 'deny') await trail.record('access.denied', {
      actor: account.actor, deviceId: account.sessions.find(s => s.hash === hash)?.deviceId,
    });
    return decision;
  }

  async function authorizeById(token, action, id, lookup, device) {
    await session(token, 'read', device);
    if (typeof id !== 'string' || !id.trim()) {
      await trail.record('access.denied');
      return 'deny';
    }
    const resource = await lookup({ company, unit, id });
    if (resource?.id !== id) {
      await trail.record('access.denied');
      return 'deny';
    }
    return authorize(token, action, resource, device);
  }

  // EN: Only a trusted server adapter may identify the operator.
  // PT: Apenas um adaptador confiável do servidor identifica o operador.
  async function issueTemporary(name, principal) {
    if (typeof name !== 'string' || !name.trim() || name.length > 128) throw new HttpProblem(422);
    const password = temporaryPassword();
    const hash = await hashPassword(password);
    return change(() => accounts.byName(name), async a => {
      const approval = await authorizeReset(principal, { company, unit, name, target: a?.actor });
      const operator = approval?.actor;
      if (approval?.role !== 'technicalAdmin' || approval.mfa !== true ||
          approval.company !== company || approval.unit !== unit || approval.name !== name ||
          !Number.isFinite(approval.expiresAt) || approval.expiresAt <= now() ||
          typeof operator !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(operator)) {
        audit('password.issueDenied');
        const error = new HttpProblem(403);
        error.event = 'password.issueDenied';
        throw error;
      }
      if (!eligible(a)) deny('password.issueRefused', a);
      const expiresAt = now() + 24 * 60 * minute;
      delete a.passwordHash;
      delete a.firstGrant;
      a.temporary = { hash, expiresAt };
      a.sessions = [];
      return outcome(() => {
        audit('password.issued', a, operator);
        return { password, expiresAt };
      }, 'password.issued', operator, a.actor, true, undefined, approval.expiresAt);
    });
  }

  async function changePassword(token, { currentPassword, newPassword, confirmation }, first = false, device) {
    if (!token) deny('password.refused');
    if (!acceptable(newPassword) || newPassword !== confirmation) throw new HttpProblem(422);
    const hash = digest(token);
    const read = () => first ? accounts.byGrant(hash) : accounts.byToken(hash);
    return change(read, async a => {
      async function verify() {
        if (!eligible(a) || a.lockedUntil > now()) deny('password.refused', a);
        if (!first) return devices.check(device, inspect(a, hash));
        const grant = a.firstGrant;
        if (!grant || grant.hash !== hash || grant.unit !== unit || !(grant.expiresAt > now())) {
          deny('password.refused', a);
        }
        return devices.check(device, grant);
      }
      await verify();
      if (first) {
        if (await matches(newPassword, a.firstGrant.previous)) throw new HttpProblem(422);
      } else {
        if (typeof currentPassword !== 'string' || !currentPassword.isWellFormed()) throw new HttpProblem(422);
        if (!await matches(currentPassword, a.passwordHash)) return failure(a, now());
        if (currentPassword === newPassword) throw new HttpProblem(422);
      }
      const encoded = await hashPassword(newPassword);
      const generation = await verify();
      const deviceId = first ? a.firstGrant.deviceId : inspect(a, hash).deviceId;
      delete a.firstGrant;
      a.passwordHash = encoded;
      a.sessions = [];
      return issueSession(a, now(), first ? 'password.firstCompleted' : 'password.changed', device, generation, deviceId);
    });
  }

  async function revoke(name, reason) {
    if (!['inactive', 'membership', 'all'].includes(reason)) throw new TypeError();
    return change(() => accounts.byName(name), a => {
      if (!a || a.company !== company) deny('revoke.refused');
      if (reason === 'inactive') a.active = false;
      if (reason === 'membership') a.member = false;
      delete a.firstGrant;
      delete a.temporary;
      a.sessions = [];
      return outcome(() => audit('revoke.' + reason, a), 'revoke.' + reason, 'system', a.actor);
    });
  }
  async function manageDevice(token, device, action, input) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    const account = await accounts.byToken(hash);
    await devices.check(device, inspect(account, hash));
    inspect(account, hash);
    return devices.manage(account, action, input);
  }
  async function auditPage(token, device, input) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    async function verify() {
      const a = await accounts.byToken(hash);
      const s = inspect(a, hash);
      await devices.check(device, s);
      for (const action of ['audit.business', 'audit.attempts']) {
        if (evaluate(a, company, unit, action, { company, unit }) !== 'allow') throw new HttpProblem(403);
      }
      return { actor: a.actor, deviceId: s.deviceId };
    }
    const actor = await verify();
    const page = await trail.page(input);
    await trail.record('audit.read', actor, true);
    await verify();
    return page;
  }
  // EN: Internal scope only. PT: O contexto interno nunca é enviado ao navegador.
  async function scopedContext(token, device, required, people) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    const account = await accounts.byToken(hash);
    const session = inspect(account, hash);
    await devices.check(device, session);
    inspect(account, hash);
    const allow = action => evaluate(account, company, unit, action, { company, unit }) === 'allow';
    const categories = categoriesAllowed(allow);
    const accessible = people ? allow('staff.read') || allow('staff.create') : allow('settings.read') || categories;
    if (!accessible || !required.every(allow)) {
      const error = new HttpProblem(403);
      error.actor = account.actor;
      throw error;
    }
    const binding = account.access.find(entry=>entry.unit===unit);
    return { company, unit, labUnit, trail, actor: account.actor, deviceId: session.deviceId,
      // EN: Source and destination require authority. PT: Nunca aceitar unidades enviadas pelo cliente.
      sources: people && allow('staff.private') && allow('staff.link') ?
        account.units.filter(other => other !== unit && ['staff.read','staff.private','staff.link'].every(action =>
          evaluate(account,company,other,action,{company,unit:other}) === 'allow')) : [],
      // EN: Template authority only. PT: Nenhuma concessão individual ou alteração de sessão.
      manageJobs:allow('catalog.functions') && allow('settings.read') &&
        binding.roles.some(role=>permission('access.edit').roles.includes(role)) && !binding.denials.includes('access.edit'),
      allow, categories, rights: JSON.stringify([account.actor, account.access, account.units]) };
  }
  // EN: Separate purposes. PT: Cadastrar pessoas não concede acesso às configurações.
  const settingsContext = (token, device, required) => scopedContext(token, device, required, false);
  const peopleContext = (token, device, required) => scopedContext(token, device, required, true);

  // EN: Resolve the primary job binding exclusively through a trusted server adapter.
  // PT: Resolver o vínculo da função principal exclusivamente por adaptador confiável do servidor.
  async function createAccount(token, device, input, resolveBinding) {
    const { id, username } = input ?? {};
    if (typeof id !== 'string' || !id.trim() || typeof username !== 'string') throw new HttpProblem(422);
    const name = username.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9._-]{2,127}$/.test(name)) throw new HttpProblem(422);
    if (typeof resolveBinding !== 'function') throw new HttpProblem(503);
    async function verify() {
      const ctx = await peopleContext(token, device, ['staff.read', 'staff.private', 'staff.link']);
      if (!ctx.manageJobs || ctx.actor === id) throw new HttpProblem(403);
      return ctx;
    }
    const ctx = await verify();
    const binding = await resolveBinding(ctx, id);
    // EN: Initial rights must come exclusively from the primary job.
    // PT: Os direitos iniciais devem vir exclusivamente da função principal.
    if (!binding || binding.unit !== unit ||
        !Array.isArray(binding.roles) || binding.roles.length !== 0 ||
        !Array.isArray(binding.grants) ||
        new Set(binding.grants).size !== binding.grants.length ||
        !binding.grants.every(action => permission(action)?.delegate && ctx.allow(action)) ||
        !Array.isArray(binding.denials) || binding.denials.length !== 0 ||
        !Array.isArray(binding.custom) || binding.custom.length !== 0) throw new HttpProblem(422);
    if (await accounts.byName(name) || (await accounts.byActor(id)).length) throw new HttpProblem(409);
    const password = temporaryPassword();
    const hash = await hashPassword(password);
    const expiresAt = now() + 24 * 60 * minute;
    const record = { _id: name, actor: id, company, active: true, member: true,
      units: [unit], access: [structuredClone(binding)], revision: randomUUID(),
      temporary: { hash, expiresAt }, sessions: [], failures: [], lockedUntil: 0 };
    const row = await trail.stage(record, 'account.created', {
      actor: ctx.actor, target: id, deviceId: ctx.deviceId,
    }, true);
    const current = await verify();
    if (current.rights !== ctx.rights ||
        JSON.stringify(await resolveBinding(current, id)) !== JSON.stringify(binding)) throw new HttpProblem(409);
    if (!await accounts.create(record)) throw new HttpProblem(409);
    await trail.publish('auth_accounts_v1', record, row);
    return { username: name, password, expiresAt };
  }
  const api = { createAccount, peopleContext, settingsContext, auditPage, manageDevice, login, session, authorize, authorizeById, revoke, issueTemporary, changePassword };
  return Object.fromEntries(Object.entries(api).map(([name, operation]) => [name, guarded(operation)]));
}