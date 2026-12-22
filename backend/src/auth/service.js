/* ERP COMPANY — FOODMANAGER
 * @file src/auth/service.js
 * @module Authentication
 * @layer Application
 * @description EN: Session lifecycle and sliding attempt window.
 *              PT: Ciclo das sessões e janela móvel de tentativas.
 * @author Matheus Rodrigues
 * @created 2026-12-16
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.1
 * @status Development
 * @scope MVP
 * @erpCore Adaptable
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FEAT | Product foundation / Fundação de produtos
 * @history 2026-12-21 | 0.19.0 | Matheus Rodrigues | FEAT | Controlled lifecycle access / Acesso controlado no ciclo profissional
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Current rights and technical reset / Direitos atuais e redefinição técnica
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Session revalidation / Revalidação das sessões
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Effective job permissions / Permissões efetivas da função
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | FIX | Managed account lifecycle and target validation / Ciclo de vida das contas gerenciadas e validação do vínculo
 * @history 2026-12-18 | 0.18.0-rc.2 | Matheus Rodrigues | FEAT | Managed account suspension and reactivation / Suspensão e reativação de contas gerenciadas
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
import { managedBinding, validJobGrants, canManageProfessionalAccount, withPersonAccess } from './managedAccount.js';
import { evaluate, allowedPages, categoriesAllowed } from './authorization.js';
import { HttpProblem } from '../core/http/problem.js';
import { matches, hashPassword, temporaryPassword, acceptable } from './password.js';

const minute = 60_000;
const windowMs = 15 * minute;
const digest = value => createHash('sha256').update(value).digest('hex');
const deadline = s => Math.min(s.started + 720 * minute, s.last + 30 * minute);

export function createAuth({ labUnit, trail, devices, accounts, company, unit, now = Date.now, write = console.log, authorizeReset = () => false, resolveJobRights }) {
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

  // EN: Resolve current professional rights without modifying stored credentials.
  // PT: Resolver direitos profissionais atuais sem modificar credenciais armazenadas.
  async function effectiveAccount(a, enforceLifecycle = true) {
    if (a?.managedAccount !== true) return a;
    const binding = managedBinding(a, { company, unit });
    if (!binding) throw new HttpProblem(403);
    if (typeof resolveJobRights !== 'function') throw new HttpProblem(503);
    const actions = await resolveJobRights({ company, unit, actor: a.actor, labUnit, ...(enforceLifecycle ? {enforceLifecycle:true} : {}) });
    if (!validJobGrants(actions)) throw new HttpProblem(503);
    return { ...a, access: [{ ...binding, grants: actions }] };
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

  async function view(a, s, account) {
    account ??= await effectiveAccount(a);
    const expiresAt = deadline(s);
    const allowed = action => evaluate(account, company, unit, 'device.' + action, { company, unit }) === 'allow';
    const controls = allowed('list') ? {
      current: s.deviceId,
      approve: ['approve', 'name', 'bind', 'purpose'].every(allowed),
      revoke: allowed('revoke'),
    } : undefined;
    return { username: a._id, company, unit, controls, pages: allowedPages(account, company, unit), expiresAt, warnAt: expiresAt - 2 * minute, serverTime: now() };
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

  async function issueSession(a, time, event, device, generation, deviceId) {
    // EN: Validate professional rights before persisting a new session.
    // PT: Validar direitos profissionais antes de persistir uma nova sessão.
    await effectiveAccount(a);
    const token = randomBytes(32).toString('base64url');
    const session = { hash: digest(token), unit, generation, deviceId, started: time, last: time };
    a.sessions = a.sessions.filter(s => deadline(s) > time);
    a.sessions.push(session);
    a.failures = [];
    a.lockedUntil = 0;
    return outcome(async () => {
      const current = await currentSession(session.hash, device);
      audit(event, a);
      return { token, data: await view(current.stored, current.session, current.account) };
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
      // EN: The lifecycle gate also covers provisional credentials and enrollment.
      // PT: A proteção profissional também cobre credenciais provisórias e cadastro do dispositivo.
      await effectiveAccount(a);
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
    const s = a?.sessions?.find(item => item.hash === hash && item.unit === unit);
    if (!s || !eligible(a) || a.firstGrant || a.temporary) deny('session.refused', a);
    if (deadline(s) <= now()) deny('session.expired', a);
    return s;
  }

  // EN: Re-read the stored account after resolving asynchronous permissions.
  // PT: Reler a conta armazenada após resolver permissões assíncronas.
  async function currentSession(hash, device) {
    for (let i = 0; i < 32; i++) {
      const stored = await accounts.byToken(hash);
      const session = inspect(stored, hash);
      const revision = stored.revision;
      await devices.check(device, session);
      const account = await effectiveAccount(stored);
      const latest = await accounts.byToken(hash);
      const current = inspect(latest, hash);
      if (latest._id !== stored._id || latest.actor !== stored.actor ||
          latest.revision !== revision) continue;
      return { stored: latest, session: current, account };
    }
    throw new HttpProblem(503);
  }

  async function session(token, action = 'read', device, page) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    // EN: Polling never renews inactivity. PT: Consultas automáticas não renovam a sessão.
    if (action === 'read') {
      const current = await currentSession(hash, device);
      const a = current.stored;
      const s = current.session;
      const data = await view(a, s, current.account);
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
      return async () => {
        const current = await currentSession(hash, device);
        return view(current.stored, current.session, current.account);
      };
    });
  }

  // EN: Resolve the resource by scope, then re-read rights after asynchronous work.
  // PT: Consultar pelo escopo e reler direitos após o trabalho assíncrono.
  async function authorize(token, action, resource, device) {
    if (typeof token !== 'string' || !token) deny('session.refused');
    const hash = digest(token);
    const current = await currentSession(hash, device);
    const account = current.account;
    const decision = evaluate(account, company, unit, action, resource);
    if (decision === 'deny') await trail.record('access.denied', {
      actor: account.actor, deviceId: current.session.deviceId,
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
    const current = await currentSession(hash, device);
    return devices.manage(current.account, action, input);
  }
  async function auditPage(token, device, input) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    async function verify() {
      const current = await currentSession(hash, device);
      const a = current.account;
      const s = current.session;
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
  async function scopedContext(token, device, required, people, products = false) {
    if (!token) deny('session.refused');
    const hash = digest(token);
    const current = await currentSession(hash, device);
    const account = current.account;
    const session = current.session;
    const allow = action => evaluate(account, company, unit, action, { company, unit }) === 'allow';
    const categories = categoriesAllowed(allow);
    const accessible = products ? allow('product.read') : people ? allow('staff.read') || allow('staff.create') : allow('settings.read') || categories;
    if (!accessible || !required.every(allow)) {
      if (products) await trail.record('access.denied',{actor:account.actor,deviceId:session.deviceId});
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
  const productsContext = (token, device, required) => scopedContext(token, device, required, false, true);

  // EN: Resolve the combined job binding exclusively through a trusted server adapter.
  // PT: Resolver o conjunto de funções exclusivamente por adaptador confiável do servidor.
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
    // EN: Initial rights must come exclusively from the assigned jobs.
    // PT: Os direitos iniciais devem vir exclusivamente das funções atribuídas.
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
    // EN: Identify accounts created through the managed people workflow.
    // PT: Identificar contas criadas pelo fluxo gerenciado de pessoas.
    const record = { _id: name, actor: id, company, active: true, member: true, managedAccount: true,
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

  // EN: Manage only ordinary accounts exclusively assigned to the current unit.
  // PT: Gerenciar apenas contas comuns vinculadas exclusivamente à unidade atual.
  async function manageAccount(token, device, input, resolveTarget) {
    const { id, action } = input ?? {};
    const events = {
      suspend: 'account.suspended',
      reactivate: 'account.reactivated',
      resetPassword: 'account.passwordReset',
      revokeSessions: 'account.sessionsRevoked',
      terminate: 'account.terminated',
    };
    if (typeof id !== 'string' || !id.trim() || typeof action !== 'string' ||
        !Object.hasOwn(events, action)) throw new HttpProblem(422);
    if (typeof resolveTarget !== 'function') throw new HttpProblem(503);

    function refused(ctx) {
      const error = new HttpProblem(403);
      error.event = 'account.manageDenied';
      error.actor = ctx?.actor;
      throw error;
    }
    async function verify() {
      const ctx = await peopleContext(token, device, ['staff.read', 'staff.private', 'staff.link']);
      if (ctx.manageJobs !== true || ctx.actor === id || action === 'resetPassword') refused(ctx);
      return ctx;
    }
    async function checkTarget(a, ctx) {
      if (!managedBinding(a, ctx) || a.actor !== id) refused(ctx);
      const effective = await effectiveAccount(a, false);
      if (!canManageProfessionalAccount(a, ctx, id, effective.access[0].grants)) refused(ctx);
    }
    // EN: Revalidate the person and account using the trusted server adapter.
    // PT: Revalidar a pessoa e a conta utilizando o adaptador confiável do servidor.
    async function verifyTarget(ctx, name) {
      const target = await resolveTarget(ctx, id, action);
      if (!target || target.id !== id || target.company !== company ||
          target.unit !== unit || target.username !== name ||
          target.action !== action) refused(ctx);
      return target;
    }
    const ctx = await verify();
    const linked = await accounts.byActor(id);
    if (linked.length !== 1) throw new HttpProblem(linked.length ? 409 : 404);
    const name = linked[0]._id;
    await checkTarget(linked[0], ctx);
    await verifyTarget(ctx, name);

    return change(() => accounts.byName(name), async a => {
      const current = await verify();
      await checkTarget(a, current);
      if (a._id !== name) refused(current);
      await verifyTarget(current, name);

      const confirmed = await verify();
      if (confirmed.actor !== current.actor || confirmed.rights !== current.rights) {
        throw new HttpProblem(409);
      }
      await checkTarget(a, confirmed);

      const before = a.active ? 'active' : 'suspended';
      if (action === 'suspend') {
        if (a.active !== true) throw new HttpProblem(409);
        a.active = false;
      }
      if (action === 'reactivate') {
        if (a.active !== false) throw new HttpProblem(409);
        a.active = true;
      }
      if (action === 'revokeSessions') {
        if (a.active !== true) throw new HttpProblem(409);
      }
      if (action === 'terminate') {
        // EN: Preserve identity and history while permanently removing account eligibility.
        // PT: Preservar identidade e histórico, removendo a elegibilidade da conta.
        a.active = false;
        a.member = false;
        delete a.passwordHash;
        delete a.temporary;
      }

      // EN: Invalidate previous sessions and never restore a consumed first-access credential.
      // PT: Invalidar sessões anteriores e nunca restaurar credencial de primeiro acesso consumida.
      a.sessions = [];
      delete a.firstGrant;

      const after = !a.member ? 'terminated' : a.active ? 'active' : 'suspended';
      const event = events[action];
      const finish = outcome(() => {
        audit(event, a, confirmed.actor);
        return { active: a.active, member: a.member,
          requiresReset: a.member && !a.passwordHash && !(a.temporary?.expiresAt > now()) };
      }, event, confirmed.actor, a.actor, true, confirmed.deviceId);
      Object.assign(finish.facts, { action, before, after });
      return finish;
    });
  }

  // EN: Use the same per-person queue as professional assignment writes.
  // PT: Usar a mesma fila por pessoa das gravações de vínculos profissionais.
  const serialized = operation => (token, device, input, resolve) =>
    typeof input?.id === 'string' && input.id.trim() ?
      withPersonAccess(company, input.id, () => operation(token, device, input, resolve)) :
      operation(token, device, input, resolve);
  const api = { manageAccount: serialized(manageAccount), createAccount: serialized(createAccount), peopleContext, settingsContext, productsContext, auditPage, manageDevice, login, session, authorize, authorizeById, revoke, issueTemporary, changePassword };
  return Object.fromEntries(Object.entries(api).map(([name, operation]) => [name, guarded(operation)]));
}