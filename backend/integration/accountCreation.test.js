/* ERP COMPANY — FOODMANAGER
 * @file integration/accountCreation.test.js
 * @module Authentication
 * @layer Tests
 * @description EN: Account creation, first access and isolated cleanup.
 *              PT: Criação de contas, primeiro acesso e limpeza isolada.
 * @author Matheus Rodrigues
 * @created 2026-12-18
 * @lastModified 2026-12-21
 * @modifiedBy ERP Company (elaboração assistida)
 * @version 0.19.0-rc.1
 * @status Development
 * @scope Test
 * @erpCore Specific
 * @history 2026-12-21 | 0.19.0-rc.1 | ERP Company | FEAT | Team and combined permissions / Equipe e permissões acumuladas
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Preserve authorized browser in integration test / Preservar navegador autorizado no teste de integração
 * @history 2026-12-19 | 0.18.0-rc.2 | ERP Company | FIX | Promotion and session regression / Regressão de promoção e sessões
 * @history 2026-12-19 | 0.18.0-rc.2 | Matheus Rodrigues | TEST | Account suspension and reactivation / Suspensão e reativação de contas
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | TEST | First access and isolated cleanup / Primeiro acesso e limpeza isolada
 * @history 2026-12-18 | 0.18.0-rc.1 | Matheus Rodrigues | TEST | Account creation and linking / Criação e vinculação de contas
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { startLab } from './lab27.js';
import { createAuthApi } from '../../frontend/src/features/auth/services/authApi.js';
import { loadEnvironment } from '../src/config/environment.js';
import { readCompanyRegistry } from '../src/core/tenancy/registry.js';
import { createConnectionManager } from '../src/core/database/connections.js';
import { mongoAccounts } from '../src/auth/repository.js';
import { hashPassword } from '../src/auth/password.js';

// EN: Restrict persistence checks to the isolated test database.
// PT: Restringir verificações de persistência ao banco de testes isolado.
async function openTestDatabase() {
	loadEnvironment();

	const registry = readCompanyRegistry(process.env.FOODMANAGER_DB_REGISTRY);

	assert.deepEqual([...registry.ids].sort(), ['alpha', 'beta']);

	const connections = createConnectionManager(registry);

	try {
		const db = await connections.getDatabase('alpha');

		assert.equal(db.databaseName, 'foodmanager_test_alpha');

		return {
			connections,
			db,
			repository: mongoAccounts(connections, 'alpha'),
		};
	} catch (error) {
		await connections.close();
		throw error;
	}
}

test('30.4.1 • criação de conta, autorização, duplicidade e primeiro acesso', async t => {
	const { origin, accounts, code, close } = await startLab();
	t.after(close);

	const cookies = new Map();

	async function request(path, options = {}) {
		const cookie = [...cookies].map(([k, v]) => k + '=' + v).join('; ');

		const response = await fetch(origin + path, {
			...options,
			headers: { ...options.headers, origin, cookie },
		});

		for (const raw of response.headers.getSetCookie()) {
			const [k, v] = raw.split(';')[0].split('=');

			if (v) cookies.set(k, v);
			else cookies.delete(k);
		}

		return response;
	}

	const auth = createAuthApi(request);
	const enter = ({ username, password }, pin) => auth.login(username, password, pin);

	// EN: Switch operators without revoking the browser or the saved session.
	// PT: Alternar operadores sem revogar o navegador ou a sessão preservada.
	function forgetSessionCookie() {
		assert.ok([...cookies.keys()].some(key => key.startsWith('fm_device_')));
		for (const key of cookies.keys()) {
			if (key.startsWith('fm_session_')) cookies.delete(key);
		}
	}

	const post = (path, data) => request(path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(data),
	});

	const people = (path, data) => post('/api/v1/people' + path, data);
	const status = id => people('/account', { id });
	const create = (id, username) => people('/account/create', { id, username });
	const manage = (id, action) => people('/account/manage', { id, action });

	const catalog = async () => {
		const response = await request('/api/v1/catalogs');

		assert.equal(response.status, 200);

		return (await response.json()).data;
	};

	async function newPerson(name) {
		const response = await people('', {
			id: null,
			revision: 0,
			value: { name, phone: '11900000000' },
		});

		assert.equal(response.status, 200);

		return (await response.json()).data;
	}

	async function newJob(name, actions) {
		const state = await catalog();

		const response = await post('/api/v1/catalogs', {
			id: null,
			type: 'job_function',
			revision: state.revision,
			value: {
				name,
				active: true,
				description: '',
				color: '#123456',
				position: 1,
				sector: 'Teste',
				actions,
			},
		});

		assert.equal(response.status, 200);

		const updated = await catalog();
		const job = updated.entries.find(row => row.name === name);

		assert.ok(job);

		return job;
	}

	async function assign(id, primary, extra = []) {
		const state = await catalog();

		const response = await people('/assign', {
			id,
			revision: state.revision,
			value: {
				kind: 'CLT',
				start: '2026-12-18',
				jobIds: [primary,...extra],
			},
		});

		assert.equal(response.status, 200);
	}

	const username = 'qa_' + randomUUID().replaceAll('-', '');

	// EN: Anonymous requests must fail closed.
	// PT: Solicitações anônimas devem ser recusadas.
	assert.equal((await create(randomUUID(), username)).status, 401);
	assert.equal((await manage(randomUUID(), 'suspend')).status, 401);

	assert.ok((await enter(accounts[0], code)).activated);

	const owner = await enter(accounts[0]);

	assert.equal(owner.operator, accounts[0].username);

	const person = await newPerson('Pessoa fictícia');
	const second = await newPerson('Segunda pessoa fictícia');

	const initial = await status(person.id);

	assert.equal(initial.status, 200);

	const initialData = (await initial.json()).data;

	assert.equal(initialData.linked, false);
	assert.equal(initialData.available, false);
	assert.equal(initialData.account, null);

	// EN: A person without a job cannot receive an account.
	// PT: Pessoa sem função não pode receber conta.
	assert.equal((await create(person.id, username)).status, 422);

	const primary = await newJob('Atendimento teste', [
		'staff.create',
		'order.dineIn',
	]);

	const extra = await newJob('Entrega teste', [
		'order.delivery',
	]);

	await assign(person.id, primary.id, [extra.id]);
	await assign(second.id, primary.id);

	const ready = await status(person.id);

	assert.equal(ready.status, 200);

	const readyData = (await ready.json()).data;

	assert.equal(readyData.linked, false);
	assert.equal(readyData.available, true);
	assert.equal(readyData.jobs.length, 2);

	// EN: The client cannot supply permissions or passwords.
	// PT: O cliente não pode fornecer permissões ou senhas.
	for (const fields of [
		{ roles: ['owner'] },
		{ grants: ['access.edit'] },
		{ password: 'InvalidPassword!123' },
		{ company: 'beta' },
		{ unit: 'other' },
	]) {
		const response = await people('/account/create', {
			id: person.id,
			username,
			...fields,
		});

		assert.equal(response.status, 422);
	}

	assert.equal((await create(person.id, 'ab')).status, 422);

	// EN: Ordinary users cannot provision accounts.
	// PT: Usuários comuns não podem provisionar contas.
	assert.ok((await auth.logout()).ended);

	assert.equal((await enter(accounts[5])).operator, accounts[5].username);

	assert.equal((await status(person.id)).status, 403);
	assert.equal((await create(person.id, username)).status, 403);
	assert.equal((await manage(person.id, 'suspend')).status, 403);
	assert.equal((await manage(person.id, 'reactivate')).status, 403);

	assert.ok((await auth.logout()).ended);
	assert.equal((await enter(accounts[0])).operator, accounts[0].username);

	// EN: Register possible test accounts for isolated cleanup.
	// PT: Registrar possíveis contas de teste para limpeza isolada.
	const alternative = username + '_b';

	accounts.push(
		{ username, actor: person.id },
		{ username: alternative, actor: person.id },
	);

	const before = Date.now();

	// EN: Concurrent requests cannot create two accounts for one person.
	// PT: Solicitações simultâneas não podem criar duas contas para uma pessoa.
	const results = await Promise.all([
		create(person.id, username),
		create(person.id, alternative),
	]);

	assert.deepEqual(
		results.map(response => response.status).sort(),
		[200, 409],
	);

	const success = results.find(response => response.ok);

	assert.equal(success.headers.get('cache-control'), 'no-store');

	const created = (await success.json()).data;

	assert.ok([username, alternative].includes(created.username));
	assert.equal(typeof created.password, 'string');
	assert.ok(created.password.length >= 8);
	assert.ok(created.expiresAt >= before + 24 * 60 * 60 * 1000);
	assert.ok(created.expiresAt <= Date.now() + 24 * 60 * 60 * 1000);

	const linked = await status(person.id);

	assert.equal(linked.status, 200);

	const linkedData = (await linked.json()).data;

	assert.equal(linkedData.linked, true);
	assert.equal(linkedData.available, false);
	assert.equal(linkedData.account.username, created.username);
	assert.equal(linkedData.account.active, true);
	assert.equal(linkedData.account.member, true);
	assert.equal(linkedData.account.mustChangePassword, true);
	assert.equal(linkedData.account.manageable, true);
	assert.equal(linkedData.account.actions.suspend, true);
	assert.equal(linkedData.account.actions.reactivate, false);
	assert.equal(linkedData.account.actions.resetPassword, false);
	assert.equal((await manage(person.id, 'resetPassword')).status, 403);

	// EN: Account status must not expose authentication secrets.
	// PT: A situação da conta não deve expor segredos de autenticação.
	const serialized = JSON.stringify(linkedData);

	assert.ok(!serialized.includes(created.password));
	assert.ok(!serialized.includes('passwordHash'));
	assert.ok(!serialized.includes('firstGrant'));
	assert.ok(!serialized.includes('sessions'));

	// EN: Duplicate actor and duplicate username must be rejected.
	// PT: Pessoa e nome de usuário duplicados devem ser recusados.
	const duplicate = username + '_c';

	accounts.push(
		{ username: duplicate, actor: person.id },
		{ username: created.username, actor: second.id },
	);

	assert.equal((await create(person.id, duplicate)).status, 409);
	assert.equal((await create(second.id, created.username)).status, 409);

	const secondStatus = await status(second.id);

	assert.equal(secondStatus.status, 200);
	assert.equal((await secondStatus.json()).data.linked, false);

	// EN: Verify persisted initial permissions and account isolation.
	// PT: Verificar permissões iniciais persistidas e isolamento da conta.
	const { connections, repository } = await openTestDatabase();

	t.after(() => connections.close());

	const persisted = await repository.byName(created.username);

	assert.ok(persisted);
	assert.equal(persisted.actor, person.id);
	assert.equal(persisted.company, owner.company);
	assert.equal(persisted.managedAccount, true);
	assert.equal(persisted.active, true);
	assert.equal(persisted.member, true);

	assert.deepEqual(persisted.units, [owner.unit]);
	assert.equal(persisted.access.length, 1);

	const binding = persisted.access[0];

	assert.equal(binding.unit, owner.unit);
	assert.deepEqual(binding.roles, []);
	assert.deepEqual(binding.denials, []);
	assert.deepEqual(binding.custom, []);

	assert.deepEqual(
		[...binding.grants].sort(),
		['staff.create', 'order.dineIn', 'order.delivery'].sort(),
	);

	assert.ok(binding.grants.includes('order.delivery'));
	assert.ok(!binding.grants.includes('access.edit'));

	assert.ok(persisted.temporary);
	assert.ok(persisted.temporary.hash);
	assert.equal(persisted.temporary.expiresAt, created.expiresAt);
	assert.ok(!persisted.passwordHash);
	assert.ok(!JSON.stringify(persisted).includes(created.password));

	// EN: A temporary password grants only the first-access flow.
	// PT: A senha provisória permite somente o fluxo de primeiro acesso.
	assert.ok((await auth.logout()).ended);

	const first = await auth.login(created.username, created.password);

	assert.equal(first.first, true);
	assert.equal(first.operator, undefined);

	assert.ok((await auth.read()).denied);
	assert.ok((await auth.page('overview')).denied);
	assert.equal((await status(person.id)).status, 401);

	// EN: Reject invalid, repeated or mismatched passwords.
	// PT: Recusar senhas inválidas, repetidas ou divergentes.
	assert.ok((await auth.change('x', 'x')).error);

	assert.ok((await auth.change(
		created.password,
		created.password,
	)).error);

	const permanent = randomUUID() + '!7';

	assert.ok((await auth.change(
		permanent,
		permanent + 'x',
	)).error);

	// EN: Complete first access with a permanent password.
	// PT: Concluir primeiro acesso com uma senha definitiva.
	const changed = await auth.change(permanent, permanent);

	assert.equal(changed.operator, created.username);
	assert.equal(changed.company, owner.company);
	assert.equal(changed.unit, owner.unit);
	assert.ok(changed.pages.includes('overview'));

	const session = await auth.read();

	assert.equal(session.operator, created.username);

	// EN: A newly created account cannot manage other accounts.
	// PT: Uma conta recém-criada não pode gerenciar outras contas.
	assert.equal((await status(person.id)).status, 403);
	assert.equal((await create(second.id, duplicate)).status, 403);
	assert.equal((await manage(person.id, 'suspend')).status, 403);
	assert.equal((await manage(second.id, 'suspend')).status, 403);

	assert.ok((await auth.page('settings')).restricted);
	assert.ok((await auth.page('financial-overview')).restricted);

	// EN: Temporary credentials must not be reusable.
	// PT: Credenciais provisórias não podem ser reutilizadas.
	assert.ok((await auth.logout()).ended);

	assert.ok((await auth.login(
		created.username,
		created.password,
	)).denied);

	const authenticated = await auth.login(
		created.username,
		permanent,
	);

	assert.equal(authenticated.operator, created.username);
	assert.equal(authenticated.first, undefined);

	const updated = await repository.byName(created.username);

	assert.ok(updated.passwordHash);
	assert.ok(!updated.temporary);
	assert.ok(!updated.firstGrant);
	assert.equal(updated.managedAccount, true);

	assert.deepEqual(
		[...updated.access[0].grants].sort(),
		['staff.create', 'order.dineIn', 'order.delivery'].sort(),
	);

	const stored = JSON.stringify(updated);

	assert.ok(!stored.includes(created.password));
	assert.ok(!stored.includes(permanent));

	// EN: Preserve an authenticated session for remote revocation checks.
	// PT: Preservar uma sessão autenticada para verificar a revogação remota.
	const employeeCookies = new Map(cookies);

	forgetSessionCookie();

	// EN: Administrative status reflects the completed first access.
	// PT: A situação administrativa reflete o primeiro acesso concluído.
	assert.equal((await enter(accounts[0])).operator, accounts[0].username);

	const completed = await status(person.id);

	assert.equal(completed.status, 200);

	const completedData = (await completed.json()).data;

	assert.equal(completedData.linked, true);
	assert.equal(completedData.account.username, created.username);
	assert.equal(completedData.account.mustChangePassword, false);
	assert.equal(completedData.account.manageable, true);
	assert.equal(completedData.account.requiresReset, false);

	// EN: Reject invalid operations and client-supplied authentication fields.
	// PT: Recusar operações inválidas e campos de autenticação enviados pelo cliente.
	assert.equal((await manage(person.id, 'invalid')).status, 422);
	assert.equal((await manage(person.id, 'reactivate')).status, 409);

	for (const fields of [
		{ active: false },
		{ member: false },
		{ password: 'InvalidPassword!123' },
		{ roles: ['owner'] },
		{ grants: ['access.edit'] },
		{ company: 'beta' },
		{ unit: 'other' },
	]) {
		const response = await people('/account/manage', {
			id: person.id,
			action: 'suspend',
			...fields,
		});

		assert.equal(response.status, 422);
	}

	// EN: Suspend access without removing the professional relationship.
	// PT: Suspender o acesso sem remover o vínculo profissional.
	const suspended = await manage(person.id, 'suspend');

	assert.equal(suspended.status, 200);
	assert.equal(suspended.headers.get('cache-control'), 'no-store');

	const suspendedData = (await suspended.json()).data;

	assert.equal(suspendedData.active, false);

	const suspendedRecord = await repository.byName(created.username);

	assert.equal(suspendedRecord.active, false);
	assert.equal(suspendedRecord.member, true);
	assert.equal(suspendedRecord.managedAccount, true);
	assert.equal(suspendedRecord.actor, person.id);
	assert.equal(suspendedRecord.company, owner.company);
	assert.equal(suspendedRecord.passwordHash, updated.passwordHash);

	assert.deepEqual(suspendedRecord.units, updated.units);
	assert.deepEqual(suspendedRecord.access, updated.access);
	assert.deepEqual(suspendedRecord.sessions, []);
	assert.ok(!suspendedRecord.firstGrant);

	const suspendedStatus = await status(person.id);

	assert.equal(suspendedStatus.status, 200);

	const suspendedAccount = (await suspendedStatus.json()).data;

	assert.equal(suspendedAccount.linked, true);
	assert.equal(suspendedAccount.available, false);
	assert.equal(suspendedAccount.jobs.length, 2);
	assert.equal(suspendedAccount.account.active, false);
	assert.equal(suspendedAccount.account.member, true);
	assert.equal(suspendedAccount.account.manageable, true);
	assert.equal(suspendedAccount.account.actions.suspend, false);
	assert.equal(suspendedAccount.account.actions.reactivate, true);

	assert.equal((await manage(person.id, 'suspend')).status, 409);

	// EN: A previously authenticated session must no longer grant access.
	// PT: Uma sessão autenticada anteriormente não deve mais conceder acesso.
	const ownerCookies = new Map(cookies);

	cookies.clear();

	for (const [key, value] of employeeCookies) {
		cookies.set(key, value);
	}

	assert.ok((await auth.read()).denied);
	assert.ok((await auth.page('overview')).denied);

	assert.ok((await auth.login(
		created.username,
		permanent,
	)).denied);

	cookies.clear();

	for (const [key, value] of ownerCookies) {
		cookies.set(key, value);
	}

	assert.equal((await auth.read()).operator, accounts[0].username);

	// EN: Reactivation must preserve identity, credentials and permissions.
	// PT: A reativação deve preservar identidade, credenciais e permissões.
	const reactivated = await manage(person.id, 'reactivate');

	assert.equal(reactivated.status, 200);
	assert.equal(reactivated.headers.get('cache-control'), 'no-store');

	const reactivatedData = (await reactivated.json()).data;

	assert.equal(reactivatedData.active, true);
	assert.equal(reactivatedData.requiresReset, false);

	const reactivatedRecord = await repository.byName(created.username);

	assert.equal(reactivatedRecord.active, true);
	assert.equal(reactivatedRecord.member, true);
	assert.equal(reactivatedRecord.managedAccount, true);
	assert.equal(reactivatedRecord.actor, person.id);
	assert.equal(reactivatedRecord.passwordHash, updated.passwordHash);

	assert.deepEqual(reactivatedRecord.units, updated.units);
	assert.deepEqual(reactivatedRecord.access, updated.access);
	assert.deepEqual(reactivatedRecord.sessions, []);
	assert.ok(!reactivatedRecord.firstGrant);
	assert.ok(!reactivatedRecord.temporary);

	const reactivatedStatus = await status(person.id);

	assert.equal(reactivatedStatus.status, 200);

	const reactivatedAccount = (await reactivatedStatus.json()).data;

	assert.equal(reactivatedAccount.linked, true);
	assert.equal(reactivatedAccount.account.active, true);
	assert.equal(reactivatedAccount.account.actions.suspend, true);
	assert.equal(reactivatedAccount.account.actions.reactivate, false);
	assert.equal(reactivatedAccount.account.mustChangePassword, false);

	assert.equal((await manage(person.id, 'reactivate')).status, 409);

	assert.ok((await auth.logout()).ended);

	// EN: Reactivation must never restore a revoked session.
	// PT: A reativação nunca deve restaurar uma sessão revogada.
	cookies.clear();

	for (const [key, value] of employeeCookies) {
		cookies.set(key, value);
	}

	assert.ok((await auth.read()).denied);

	// EN: A new login is required after reactivation.
	// PT: Um novo login é obrigatório após a reativação.
	const restored = await auth.login(created.username, permanent);

	assert.equal(restored.operator, created.username);
	assert.equal(restored.company, owner.company);
	assert.equal(restored.unit, owner.unit);
	assert.equal(restored.first, undefined);

	assert.ok((await auth.page('settings')).restricted);
	assert.ok((await auth.page('financial-overview')).restricted);

	// EN: Remove one job while a session is open; stored credentials stay unchanged.
	// PT: Retirar uma função durante sessão aberta; credenciais armazenadas permanecem.
	const restoredCookies = new Map(cookies);
	forgetSessionCookie();
	assert.equal((await enter(accounts[0])).operator, accounts[0].username);
	await assign(person.id, extra.id);
	const promotedStatus = await status(person.id);
	assert.equal((await promotedStatus.json()).data.jobs[0].id, extra.id);
	const managerCookies = new Map(cookies);
	cookies.clear();
	for (const [key,value] of restoredCookies) cookies.set(key,value);
	assert.ok((await auth.page('people')).restricted);
	assert.ok((await auth.page('sales')).pages.includes('sales'));
	cookies.clear();
	for (const [key,value] of managerCookies) cookies.set(key,value);
	assert.equal((await manage(person.id,'revokeSessions')).status,200);
	assert.equal((await manage(person.id,'terminate')).status,200);
	const ended = await repository.byName(created.username);
	assert.equal(ended.member,false);
	assert.equal(ended.passwordHash,undefined);
	assert.deepEqual(ended.sessions,[]);
	assert.ok((await auth.logout()).ended);
});

test('30.4.1 • limpeza de contas gerenciadas e preservação de outra unidade', async () => {
	const { connections, db, repository } = await openTestDatabase();

	let firstLab;
	let secondLab;

	const fixtures = [];

	try {
		firstLab = await startLab();
		secondLab = await startLab();

		const collection = db.collection('auth_accounts_v1');

		const firstOwner = await repository.byName(
			firstLab.accounts[0].username,
		);

		const secondOwner = await repository.byName(
			secondLab.accounts[0].username,
		);

		assert.ok(firstOwner);
		assert.ok(secondOwner);

		const firstUnit = firstOwner.units[0];
		const secondUnit = secondOwner.units[0];

		assert.match(firstUnit, /^lab_[a-f0-9]{24}$/);
		assert.match(secondUnit, /^lab_[a-f0-9]{24}$/);
		assert.notEqual(firstUnit, secondUnit);

		// EN: Create synthetic managed accounts without registering them
		// in the laboratory's initial account list.
		// PT: Criar contas gerenciadas fictícias sem registrá-las
		// na lista inicial de contas do laboratório.
		async function managed(unit) {
			const username = 'cleanup_' + randomUUID().replaceAll('-', '');
			const actor = randomUUID();
			const password = randomUUID() + '!7';

			const record = {
				_id: username,
				actor,
				company: 'alpha',
				revision: randomUUID(),
				units: [unit],
				access: [{
					unit,
					roles: [],
					grants: [],
					denials: [],
					custom: [],
				}],
				active: true,
				member: true,
				managedAccount: true,
				passwordHash: await hashPassword(password),
				sessions: [],
				failures: [],
				lockedUntil: 0,
			};

			fixtures.push({ username, actor, unit });

			assert.equal(await repository.create(record), true);

			return username;
		}

		const firstAccount = await managed(firstUnit);
		const secondAccount = await managed(secondUnit);

		assert.ok(await repository.byName(firstAccount));
		assert.ok(await repository.byName(secondAccount));

		assert.ok(!firstLab.accounts.some(
			row => row.username === firstAccount,
		));

		assert.ok(!secondLab.accounts.some(
			row => row.username === secondAccount,
		));

		// EN: Closing one lab must not affect another lab.
		// PT: Encerrar um laboratório não pode afetar outro.
		await firstLab.close();

		assert.equal(await repository.byName(firstAccount), null);
		assert.equal(await repository.byName(firstOwner._id), null);

		assert.ok(await repository.byName(secondAccount));
		assert.ok(await repository.byName(secondOwner._id));

		assert.equal(await collection.countDocuments({
			company: 'alpha',
			units: [firstUnit],
			managedAccount: true,
		}), 0);

		firstLab = null;

		// EN: Closing the second lab must remove its own accounts.
		// PT: Encerrar o segundo laboratório deve remover suas próprias contas.
		await secondLab.close();

		assert.equal(await repository.byName(secondAccount), null);
		assert.equal(await repository.byName(secondOwner._id), null);

		assert.equal(await collection.countDocuments({
			company: 'alpha',
			units: [secondUnit],
			managedAccount: true,
		}), 0);

		secondLab = null;
	} finally {
		// EN: Exact fallback cleanup for this test's synthetic records.
		// PT: Limpeza de contingência exata dos registros fictícios deste teste.
		try {
			try {
				if (firstLab) await firstLab.close();
			} finally {
				if (secondLab) await secondLab.close();
			}
		} finally {
			try {
				for (const { username, actor, unit } of fixtures) {
					await db.collection('auth_accounts_v1').deleteOne({
						_id: username,
						actor,
						company: 'alpha',
						units: [unit],
						managedAccount: true,
					});
				}
			} finally {
				await connections.close();
			}
		}
	}
});