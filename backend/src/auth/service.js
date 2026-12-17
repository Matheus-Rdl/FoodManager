/* ERP COMPANY — FOODMANAGER
 * @file src/auth/service.js
 * @module Authentication
 * @layer Application
 * @description EN: Session lifecycle and sliding attempt window.
 *              PT: Ciclo das sessões e janela móvel de tentativas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-16
 * @modifiedBy Matheus Rodrigues
 * @version 0.4.0
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-16 | 0.4.0 | Matheus Rodrigues | FEAT | Session lifecycle and sliding attempt window / Ciclo das sessões e janela móvel de tentativas
 */

import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { HttpProblem } from '../core/http/problem.js';
import { matches } from './password.js';

const minute = 60_000;
const windowMs = 15 * minute;
const digest = value => createHash('sha256').update(value).digest('hex');
const deadline = s => Math.min(s.started + 720 * minute, s.last + 30 * minute);

export function createAuth({ accounts, company, unit, now = Date.now, write = console.log }) {
  function audit(event, account) {
    const line = JSON.stringify({ event, company, unit, actor: account?.actor, at: now() });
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

  async function login({ username, password }) {
    const name = username.trim().toLowerCase();
    let checked, valid;
    return change(() => accounts.byName(name), async a => {
      if (valid === undefined || checked !== a?.passwordHash) {
        checked = a?.passwordHash;
        valid = await matches(password, checked);
      }
      const time = now();
      if (!a) deny('login.refused');
      if (a.lockedUntil > time) deny('login.blocked', a);
      if (!eligible(a)) deny('login.refused', a);
      a.failures = a.failures.filter(t => t > time - windowMs);
      if (!valid) {
        a.failures.push(time);
        const locked = a.failures.length >= 6;
        if (locked) {
          a.lockedUntil = time + windowMs;
          a.failures = [];
        }
        return () => deny(locked ? 'login.locked' : 'login.refused', a);
      }
      const token = randomBytes(32).toString('base64url');
      const session = { hash: digest(token), unit, started: time, last: time };
      a.sessions = a.sessions.filter(s => deadline(s) > time);
      a.sessions.push(session);
      a.failures = [];
      a.lockedUntil = 0;
      return () => {
        audit('login.accepted', a);
        return { token, data: view(a, session) };
      };
    });
  }

  async function session(token, action = 'read') {
    if (!token) deny('session.refused');
    const hash = digest(token);
    function inspect(a) {
      const s = a?.sessions.find(item => item.hash === hash && item.unit === unit);
      if (!s || !eligible(a)) deny('session.refused', a);
      if (deadline(s) <= now()) deny('session.expired', a);
      return s;
    }
    // EN: Polling never renews inactivity. PT: Consultas automáticas não renovam a sessão.
    if (action === 'read') {
      const a = await accounts.byToken(hash);
      return view(a, inspect(a));
    }
    return change(() => accounts.byToken(hash), a => {
      const s = inspect(a);
      if (action === 'logout') {
        a.sessions = a.sessions.filter(item => item.hash !== hash);
        return () => { audit('logout', a); };
      }
      s.last = now();
      return () => view(a, s);
    });
  }

  // EN: Internal hooks only. PT: Integração interna, sem rotas administrativas.
  async function revoke(name, reason, newHash) {
    if (!['inactive', 'membership', 'reset', 'all'].includes(reason)) throw new TypeError();
    return change(() => accounts.byName(name), a => {
      if (!a || a.company !== company) deny('revoke.refused');
      if (reason === 'inactive') a.active = false;
      if (reason === 'membership') a.member = false;
      if (reason === 'reset') {
        if (typeof newHash !== 'string' || !/^[a-f0-9]{32}:[a-f0-9]{64}$/.test(newHash)) throw new TypeError();
        a.passwordHash = newHash;
      }
      a.sessions = [];
      return () => { audit('revoke.' + reason, a); };
    });
  }
  return { login, session, revoke };
}
