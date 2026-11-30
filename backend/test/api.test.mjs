import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';

const origin = process.env.APP_ORIGIN ?? 'http://127.0.0.1:5173';
const apiUrl = process.env.API_TEST_URL ?? origin;
const senha = process.env.DEMO_PASSWORD;

function client() {
  const jar = new Map();
  return async (path, { method = 'GET', body, csrf, requestOrigin = origin } = {}) => {
    const headers = { Origin: requestOrigin, Cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; ') };
    if (body) headers['Content-Type'] = 'application/json';
    if (csrf) headers['X-CSRFToken'] = csrf;
    const response = await fetch(new URL(path, apiUrl), {
      method, headers, body: body ? JSON.stringify(body) : undefined,
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';', 1)[0].split('=');
      const content = value.join('=');
      if (content) jar.set(name, content);
      else jar.delete(name);
    }
    return response;
  };
}

async function csrfFor(call) {
  const response = await call('/api/csrf');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('cache-control'), /no-store/);
  return (await response.json()).csrfToken;
}

async function login(call, email) {
  assert.ok(senha, 'Configure DEMO_PASSWORD para rodar o teste em ambiente local.');
  const csrf = await csrfFor(call);
  const response = await call('/api/auth/login', { method: 'POST', body: { email, senha }, csrf });
  assert.equal(response.status, 200);
  assert.ok(response.headers.getSetCookie().some((cookie) => /lista_facil_auth=.*HttpOnly.*SameSite=Lax/i.test(cookie)));
  const profile = await response.json();
  assert.deepEqual(Object.keys(profile).sort(), ['expiraEm', 'id', 'nome']);
  assert.ok(Date.parse(profile.expiraEm) > Date.now());
  return csrf;
}

test('contrato, JWT, CSRF e persistência no projeto de demonstração', async () => {
  const membro = client();
  const health = await membro('/health');
  assert.equal(health.status, 200);
  assert.equal(health.headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.equal((await membro('/api/projetos')).status, 401);
  const swagger = await membro('/api/openapi.json');
  assert.equal(swagger.status, 200);
  assert.ok((await swagger.json()).paths['/api/tarefas/{id}'].patch.security);

  const csrfAntesDoLogin = await login(membro, 'membro@example.test');
  assert.equal((await membro('/api/auth/me')).status, 200);
  const projectsResponse = await membro('/api/projetos');
  assert.equal(projectsResponse.status, 200);
  const demoId = '11111111-1111-4111-8111-111111111111';
  const project = (await projectsResponse.json()).find(({ id }) => id === demoId);
  assert.equal(project?.papel, 'dono');
  const taskList = `/api/projetos/${project.id}/tarefas`;
  assert.equal((await membro(taskList)).status, 200);

  const body = { titulo: `Teste de integração ${randomUUID()}`, prioridade: 'alta', prazo: '2028-02-29' };
  const create = { method: 'POST', body };
  assert.equal((await membro(taskList, { ...create, csrf: csrfAntesDoLogin })).status, 403);
  const csrf = await csrfFor(membro);
  const foreign = await membro(taskList, { ...create, csrf, requestOrigin: 'https://example.test' });
  assert.equal(foreign.status, 403);
  assert.equal(foreign.headers.get('access-control-allow-origin'), null);
  const invalid = await membro(taskList, { ...create, csrf, body: { ...body, prazo: '2027-02-29' } });
  assert.equal(invalid.status, 400);
  assert.ok((await invalid.json()).campos.prazo);
  const created = await membro(taskList, { ...create, csrf });
  assert.equal(created.status, 201);
  const tarefa = await created.json();
  assert.equal(tarefa.situacao, 'pendente');
  assert.equal(tarefa.prazo, body.prazo);
  const taskPath = `/api/tarefas/${tarefa.id}`;
  const patch = { method: 'PATCH', body: { situacao: 'concluida' } };
  assert.equal((await membro(taskPath, patch)).status, 403);
  assert.equal((await membro(taskPath, { ...patch, csrf, body: { situacao: 'invalida' } })).status, 400);
  const updated = await membro(taskPath, { ...patch, csrf });
  assert.equal(updated.status, 200);
  assert.equal((await updated.json()).situacao, 'concluida');
  const tarefas = await (await membro(taskList)).json();
  assert.equal(tarefas.find(({ id }) => id === tarefa.id).situacao, 'concluida');

  assert.equal((await membro('/api/auth/logout', { method: 'POST', csrf })).status, 204);
  assert.equal((await membro('/api/projetos')).status, 401);
});

test('cria duas contas, colabora em uma tarefa e protege o projeto de pessoas de fora', async () => {
  const dono = client();
  const membro = client();
  const externo = client();
  const outsiderId = randomUUID();

  async function register(call, nome) {
    const body = { nome, email: `${randomUUID()}@example.test`, senha: randomUUID() };
    const response = await call('/api/auth/cadastro', { method: 'POST', body, csrf: await csrfFor(call) });
    assert.equal(response.status, 201);
    const profile = await response.json();
    assert.equal(profile.nome, nome);
    assert.ok(Date.parse(profile.expiraEm) > Date.now());
    assert.equal((await call('/api/auth/me')).status, 200);
    return profile;
  }

  const owner = await register(dono, 'Dona de teste');
  const colleague = await register(membro, 'Membro de teste');
  const csrfDono = await csrfFor(dono);
  const csrfMembro = await csrfFor(membro);
  const createdProject = await dono('/api/projetos', {
    method: 'POST', csrf: csrfDono, body: { nome: '  Projeto colaborativo  ' },
  });
  assert.equal(createdProject.status, 201);
  const project = await createdProject.json();
  assert.equal(project.nome, 'Projeto colaborativo');
  assert.equal(project.papel, 'dono');
  const members = `/api/projetos/${project.id}/membros`;
  const tasks = `/api/projetos/${project.id}/tarefas`;
  assert.equal((await membro(members)).status, 404);
  assert.equal((await membro(tasks)).status, 404);

  const invitation = { method: 'POST', csrf: csrfDono, body: { usuarioId: colleague.id } };
  const added = await dono(members, invitation);
  assert.equal(added.status, 201);
  assert.deepEqual(await added.json(), { id: colleague.id, nome: colleague.nome, papel: 'membro' });
  assert.equal((await dono(members, invitation)).status, 409);
  assert.equal((await membro(members, { ...invitation, csrf: csrfMembro, body: { usuarioId: owner.id } })).status, 403);
  assert.equal((await (await membro(members)).json()).length, 2);
  assert.equal((await (await membro('/api/projetos')).json())[0].papel, 'membro');

  const newTask = { titulo: 'Apresentação', descricao: 'Resumo inicial', prioridade: 'media', prazo: '2028-02-29' };
  const addTask = { method: 'POST', csrf: csrfDono };
  assert.equal((await dono(tasks, { ...addTask, body: { ...newTask, responsavelId: outsiderId } })).status, 400);
  const created = await dono(tasks, { ...addTask, body: { ...newTask, responsavelId: colleague.id } });
  assert.equal(created.status, 201);
  const task = await created.json();
  assert.equal(task.responsavel, colleague.nome);
  const path = `/api/tarefas/${task.id}`;

  await login(externo, 'externo@example.test');
  const csrfExterno = await csrfFor(externo);
  const externalProjects = await (await externo('/api/projetos')).json();
  assert.equal(externalProjects.some(({ id }) => id === project.id), false);
  assert.equal((await externo(tasks)).status, 404);
  assert.equal((await externo(path, { method: 'PATCH', csrf: csrfExterno, body: { situacao: 'concluida' } })).status, 404);
  assert.equal((await externo(tasks, { method: 'POST', csrf: csrfExterno, body: newTask })).status, 404);

  assert.equal((await membro(path, { method: 'DELETE', csrf: csrfMembro })).status, 403);
  const edit = { method: 'PATCH', csrf: csrfMembro };
  assert.equal((await membro(path, { ...edit, body: { titulo: null } })).status, 400);
  assert.equal((await membro(path, { ...edit, body: {} })).status, 400);
  const patch = { titulo: 'Apresentação revisada', descricao: 'Texto pronto', prioridade: 'alta', prazo: null, situacao: 'concluida' };
  const updated = await membro(path, { ...edit, body: patch });
  assert.equal(updated.status, 200);
  assert.deepEqual(await updated.json(), { ...task, ...patch });
  assert.deepEqual(await (await dono(tasks)).json(), [{ ...task, ...patch }]);
  assert.equal((await dono(path, { method: 'DELETE', csrf: csrfDono })).status, 204);
  assert.deepEqual(await (await membro(tasks)).json(), []);
});
