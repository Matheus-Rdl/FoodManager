/* ERP COMPANY — FOODMANAGER
 * @file integration/qaLabFixtures.js
 * @module QA
 * @layer Tests
 * @description EN: Interactive lab fixtures via real authorized APIs / PT: Dados do laboratório interativo pelas APIs autorizadas
 * @author Matheus Rodrigues
 * @created 2026-12-21
 * @lastModified 2026-12-21
 * @modifiedBy Matheus Rodrigues
 * @version 0.19.2
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.2 | Matheus Rodrigues | TEST | Authenticated lab API for product seeding / API autenticada para dados de exemplo de produtos
 * @history 2026-12-21 | 0.19.1 | Matheus Rodrigues | FIX | Restrict commercial history / Restringir histórico comercial
 */
import { randomUUID } from 'node:crypto';

// EN: Never forward credentials outside the ephemeral loopback lab.
// PT: Nunca encaminhar credenciais fora do laboratório local efêmero.
export function labOrigin(origin) {
  const url = new URL(origin);
  if (url.protocol !== 'http:' || url.hostname !== '127.0.0.1' || !url.port || url.origin !== origin) {
    throw new Error('Origem do laboratório inválida.');
  }
  return origin;
}
export function createLabApi(request, origin) {
  labOrigin(origin);
  async function send(path, method, body, expected = 200) {
    if (!/^\/api\/v1\/[a-zA-Z0-9/_-]+$/.test(path)) throw new Error('Rota de laboratório inválida.');
    const response = await request.fetch(origin + path, {
      method, headers: { Origin: origin }, maxRedirects: 0, timeout: 15000,
      ...(body === undefined ? {} : { data: body }),
    });
    try {
      if (response.status() !== expected) throw new Error(`${method} ${path}: HTTP ${response.status()}.`);
      if (expected === 204 || expected === 401) return;
      const payload = await response.json();
      if (payload?.success !== true || !payload.data) throw new Error('Contrato de resposta inválido.');
      return payload.data;
    } finally { await response.dispose(); }
  }
  return {
    get: path => send(path, 'GET'), post: (path, body) => send(path, 'POST', body),
    create: (path, body) => send(path, 'POST', body, 201),
    logout: () => send('/api/v1/auth/logout', 'POST', undefined, 204),
    assertAnonymous: () => send('/api/v1/auth/session', 'GET', undefined, 401),
  };
}
const auth = '/api/v1/auth', people = '/api/v1/people', catalogs = '/api/v1/catalogs';
const ensure = (condition, message) => { if (!condition) throw new Error(message); };

// EN: Activate and log in using the same browser-context cookie jar as the UI.
// PT: Ativar e autenticar com os mesmos cookies do contexto que abrirá a interface.
export async function loginLabOwner(api, owner, code) {
  await api.assertAnonymous();
  const activation = await api.post(auth + '/devices/activate', { username: owner.username, password: owner.password, code });
  ensure(activation.state === 'authorized', 'Ativação do dispositivo não confirmada.');
  const login = await api.post(auth + '/login', { username: owner.username, password: owner.password });
  ensure(login.username === owner.username && login.company === 'alpha' && /^lab_[a-f0-9]{24}$/.test(login.unit), 'Sessão do proprietário inválida.');
  const session = await api.get(auth + '/session');
  ensure(session.username === login.username && session.unit === login.unit && session.company === login.company, 'Sessão do navegador não confirmada.');
  return session;
}

export async function seedQaTeam(api, owner, scope) {
  const catalog = () => api.get(catalogs);
  const directory = await api.get(people);
  ensure(directory.access?.read === true && directory.access?.link === true && directory.access?.manageAccount === true && directory.access?.history === false, 'Proprietário sem acesso à equipe ou histórico comercial não bloqueado.');
  async function job(name, actions, position) {
    await api.post(catalogs, { id: null, type: 'job_function', revision: (await catalog()).revision,
      value: { name, active: true, description: '', color: '#013E34', position, sector: 'QA', actions } });
    const found = (await catalog()).entries.find(entry => entry.name === name);
    ensure(found?.id, 'Função de teste não cadastrada.');
    return found.id;
  }
  const one = await job('Atendimento QA', ['order.dineIn'], 1);
  const two = await job('Entrega QA', ['order.delivery'], 2);
  const start = new Date(Date.now() - 7 * 86400000).toISOString().slice(0,10);
  const work = id => api.post(people + '/work', { id });
  async function assign(id, jobIds) {
    await api.post(people + '/assign', { id, revision: (await catalog()).revision, value: { kind: 'CLT', start, jobIds } });
  }
  async function person(name, jobIds) {
    const row = await api.post(people, { id: null, revision: 0, value: { name, phone: '11900000000' } });
    ensure(row.id, 'Pessoa de teste não cadastrada.');
    await assign(row.id, jobIds);
    return row.id;
  }
  async function change(id, command) {
    const current = await work(id);
    await api.post(people + '/lifecycle', { id, revision: current.revision, command: command(current.lifecycle.today) });
  }
  const active = await person('QA 01 - Ativo com conta', [one]);
  await assign(active, [one, two]);
  const vacation = await person('QA 02 - Ferias', [one]);
  await change(vacation, day => ({ type: 'startAbsence', status: 'vacation', start: day, expectedReturn: day, suspendAccess: false }));
  const leave = await person('QA 03 - Afastamento', [two]);
  await change(leave, day => ({ type: 'startAbsence', status: 'leave', start: day, expectedReturn: day, suspendAccess: false }));
  const ended = await person('QA 04 - Vinculo encerrado', [two]);
  await change(ended, day => ({ type: 'terminate', date: day, reason: 'Cenario ficticio QA', notes: '' }));
  const rehired = await person('QA 05 - Recontratado', [one]);
  await change(rehired, day => ({ type: 'terminate', date: day, reason: 'Cenario ficticio QA', notes: '' }));
  await change(rehired, day => ({ type: 'rehire', kind: 'CLT', start: day, jobIds: [one, two] }));
  const account = await api.post(people + '/account/create', { id: active, username: 'qa_lab_' + randomUUID().replaceAll('-', '') });
  ensure(account.username && account.password, 'Conta fictícia não preparada.');
  // EN: Complete the real first-access flow, then restore the owner in the same authorized device.
  // PT: Concluir o primeiro acesso real e restaurar o proprietário no mesmo dispositivo autorizado.
  await api.logout();
  const first = await api.post(auth + '/login', { username: account.username, password: account.password });
  ensure(first.mustChangePassword === true, 'Primeiro acesso fictício não confirmado.');
  const password = randomUUID() + '!7';
  const changed = await api.post(auth + '/password/first', { newPassword: password, confirmation: password });
  ensure(changed.username === account.username && changed.unit === scope.unit, 'Conta fictícia não autenticada.');
  await api.logout();
  const restored = await api.post(auth + '/login', { username: owner.username, password: owner.password });
  ensure(restored.username === owner.username && restored.unit === scope.unit && restored.company === 'alpha', 'Não foi possível restaurar o proprietário.');
  const current = await api.get(auth + '/session');
  ensure(current.username === owner.username && current.unit === scope.unit, 'Sessão final inválida.');
  const currentWork = await work(active);
  ensure(currentWork.value?.jobIds?.length === 2 && currentWork.history?.length === 0, 'Vínculo fictício ou proteção do histórico não confirmados.');
  return { count: 5, active };
}
