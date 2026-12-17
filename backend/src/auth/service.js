/* ERP COMPANY — FOODMANAGER
 * @file src/auth/service.js
 * @module Authentication
 * @layer Application
 * @description EN: Session lifecycle and sliding attempt window.
 *              PT: Ciclo das sessões e janela móvel de tentativas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-17
 * @modifiedBy Matheus Rodrigues
 * @version 0.7.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-17 | 0.7.0 | Matheus Rodrigues | FEAT | Device authorization / Autorização de dispositivos
 * @history 2026-12-17 | 0.6.0 | Matheus Rodrigues | FEAT | Scoped authorization / Autorização por escopo
 * @history 2026-12-16 | 0.5.0 | Matheus Rodrigues | FEAT | Password lifecycle / Ciclo de senhas
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Session lifecycle and sliding attempt window / Ciclo das sessões e janela móvel de tentativas
 */

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { evaluate } from './authorization.js';
import { HttpProblem } from '../core/http/problem.js';
import { matches, hashPassword, temporaryPassword, acceptable } from './password.js';

const minute = 60_000;
const windowMs = 15 * minute;
const digest = value => createHash('sha256').update(value).digest('hex');
const deadline = s => Math.min(s.started + 720 * minute, s.last + 30 * minute);

export function createAuth({ devices, accounts, company, unit, now = Date.now, write = console.log, authorizeReset = () => false }) {
  if (!devices) throw new TypeError('Device policy required');
  function audit(event, account, operator) {
    const line = JSON.stringify({ event, company, unit, operator, actor: account?.actor, at: now() });
    try { write(line); } catch { /* EN: No sensitive fallback. PT: Sem expor dados na falha. */ }
  }
  function deny(event, account) {
    audit(event, account);
    throw new HttpProblem(401);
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
      if (await accounts.save(a, revision)) return finish();
    }
    throw new HttpProblem(503);
  }
  function view(a, s) {
    const expiresAt = deadline(s);
    return { username: a._id, company, unit, expiresAt, warnAt: expiresAt - 2 * minute, serverTime: now() };
  }

  function failure(a, time) {
    a.failures = a.failures.filter(t => t > time - windowMs);
    a.failures.push(time);
    const locked = a.failures.length >= 6;
    if (locked) {
      a.lockedUntil = time + windowMs;
      a.failures = [];
    }
    return () => deny(locked ? 'login.locked' : 'login.refused', a);
  }

  function issueSession(a, time, event, device, generation) {
    const token = randomBytes(32).toString('base64url');
    const session = { hash: digest(token), unit, generation, started: time, last: time };
    a.sessions = a.sessions.filter(s => deadline(s) > time);
    a.sessions.push(session);
    a.failures = [];
    a.lockedUntil = 0;
    return async () => {
      await devices.check(device, session);
      audit(event, a);
      return { token, data: view(a, session) };
    };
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
      const generation = await devices.check(device, null, true);
      if (!temporary) return issueSession(a, time, 'login.accepted', device, generation);

      // EN: Consume once without creating a session. PT: Consumir uma vez sem abrir sessão.
      const token = randomBytes(32).toString('base64url');
      const expiresAt = Math.min(temporary.expiresAt, time + 30 * minute);
      a.firstGrant = { hash: digest(token), unit, generation, expiresAt, previous: temporary.hash };
      delete a.temporary;
      a.failures = [];
      a.lockedUntil = 0;
      return async () => {
        await devices.check(device, a.firstGrant);
        audit('password.firstRequired', a);
        return { token, data: { mustChangePassword: true, expiresAt, serverTime: time } };
      };
    });
  }

  function inspect(a, hash) {
    const s = a?.sessions.find(item => item.hash === hash && item.unit === unit);
    if (!s || !eligible(a) || a.firstGrant || a.temporary) deny('session.refused', a);
    if (deadline(s) <= now()) deny('session.expired', a);
    return s;
  }

  async function session(token, action = 'read', device) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    // EN: Polling never renews inactivity. PT: Consultas automáticas não renovam a sessão.
    if (action === 'read') {
      const a = await accounts.byToken(hash);
      const s = inspect(a, hash);
      await devices.check(device, s);
      return view(a, s);
    }
    if (action === 'logout' && await accounts.byGrant(hash)) {
      return change(() => accounts.byGrant(hash), async a => {
        if (!eligible(a) || a.firstGrant?.unit !== unit) deny('session.refused', a);
        await devices.check(device, a.firstGrant);
        delete a.firstGrant;
        return () => { audit('password.cancelled', a); };
      });
    }
    return change(() => accounts.byToken(hash), async a => {
      const s = inspect(a, hash);
      await devices.check(device, s, action === 'activity');
      if (action === 'logout') {
        a.sessions = a.sessions.filter(item => item.hash !== hash);
        return () => { audit('logout', a); };
      }
      s.last = now();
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
    return evaluate(account, company, unit, action, resource);
  }

  async function authorizeById(token, action, id, lookup, device) {
    await session(token, 'read', device);
    if (typeof id !== 'string' || !id.trim()) return 'deny';
    const resource = await lookup({ company, unit, id });
    if (resource?.id !== id) return 'deny';
    return authorize(token, action, resource, device);
  }

  // EN: Only a trusted server adapter may identify the operator.
  // PT: Apenas um adaptador confiável do servidor identifica o operador.
  async function issueTemporary(name, principal) {
    if (typeof name !== 'string' || !name.trim() || name.length > 128) throw new HttpProblem(422);
    const password = temporaryPassword();
    const hash = await hashPassword(password);
    return change(() => accounts.byName(name), async a => {
      const approval = await authorizeReset(principal, { company, unit, name });
      const operator = approval?.actor;
      if (approval?.role !== 'technicalAdmin' || approval.mfa !== true ||
          approval.company !== company || approval.unit !== unit || approval.name !== name ||
          !Number.isFinite(approval.expiresAt) || approval.expiresAt <= now() ||
          typeof operator !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(operator)) {
        audit('password.issueDenied');
        throw new HttpProblem(403);
      }
      if (!eligible(a)) deny('password.issueRefused', a);
      const expiresAt = now() + 24 * 60 * minute;
      delete a.passwordHash;
      delete a.firstGrant;
      a.temporary = { hash, expiresAt };
      a.sessions = [];
      return () => {
        audit('password.issued', a, operator);
        return { password, expiresAt };
      };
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
      delete a.firstGrant;
      a.passwordHash = encoded;
      a.sessions = [];
      return issueSession(a, now(), first ? 'password.firstCompleted' : 'password.changed', device, generation);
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
      return () => { audit('revoke.' + reason, a); };
    });
  }
  async function manageDevice(token, device, action, input) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    const account = await accounts.byToken(hash);
    await devices.check(device, inspect(account, hash));
    return devices.manage(account, action, input);
  }
  return { manageDevice, login, session, authorize, authorizeById, revoke, issueTemporary, changePassword };
}
