const user = { id: 'membro-teste', nome: 'Natalia Vieira', expiraEm: new Date(Date.now() + 900_000).toISOString() };
const projects = [
  { id: 'projeto-teste', nome: 'Portal do cliente', papel: 'membro' },
  { id: 'projeto-vazio', nome: 'Projeto vazio', papel: 'dono' },
];
const task = {
  id: 'tarefa-teste', titulo: 'Preparar os slides', descricao: '', situacao: 'pendente',
  prioridade: 'media', prazo: '2026-12-01', responsavel: 'Natalia Vieira', responsavelId: user.id,
};
const list = '/api/projetos/projeto-teste/tarefas';
const statusField = '#status-tarefa-teste';

function signedIn() {
  cy.intercept('GET', '/api/auth/me', { body: user });
  cy.intercept('GET', '/api/projetos', { body: projects });
  cy.intercept('GET', list, { body: [task] }).as('tarefas');
  cy.intercept('GET', '/api/projetos/*/membros', { body: [{ id: user.id, nome: user.nome, papel: 'membro' }] });
  cy.intercept('GET', '/api/csrf', { body: { csrfToken: 'simulado' } });
}

describe('Dashboard Nexo conectado ao contrato da API', () => {
  it('valida o login e permite sair', () => {
    signedIn();
    cy.intercept('GET', '/api/auth/me', { statusCode: 401 });
    cy.intercept('POST', '/api/auth/login', { statusCode: 401, body: { message: 'E-mail ou senha inválidos.' } });
    cy.visit('/');
    cy.get('#email').type('membro@example.test');
    cy.get('#senha').type('senha-de-teste');
    cy.contains('button', 'Entrar').click();
    cy.get('[role=alert]').should('have.text', 'E-mail ou senha inválidos.');
    cy.intercept('POST', '/api/auth/login', (req) => {
      expect(req.headers['x-csrftoken']).to.equal('simulado');
      req.reply(user);
    });
    cy.contains('button', 'Entrar').click();
    cy.get('h1').should('contain.text', user.nome);
    cy.intercept('POST', '/api/auth/logout', { statusCode: 204 });
    cy.contains('button', 'Sair').click();
    cy.get('h1').should('have.text', 'Entrar no Lista Fácil');
  });

  it('oferece menu mobile, foco por teclado e tela acessível', () => {
    signedIn();
    cy.viewport(375, 667);
    cy.visit('/');
    cy.wait('@tarefas');
    cy.get('body').should('have.css', 'background-color', 'rgb(255, 255, 255)');
    cy.get('header nav').should('have.css', 'background-color', 'rgb(67, 5, 78)');
    cy.window().then((win) => expect(win.document.documentElement.scrollWidth).to.be.lte(win.innerWidth));
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.focused().should('contain.text', 'Pular para o conteúdo');
    cy.press(Cypress.Keyboard.Keys.ENTER);
    cy.focused().should('have.id', 'main-content');
    cy.get('button.sidenav-trigger').click();
    cy.get('#mobile-sidenav').should('be.visible');
    cy.contains('#mobile-sidenav a', 'Tarefas').click();
    cy.checkA11y('#main-content', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] } });
  });

  it('atualiza a situação, mostra falha de gravação e preserva o estado anterior', () => {
    signedIn();
    cy.viewport(1280, 720);
    cy.intercept('PATCH', '/api/tarefas/tarefa-teste', (req) => {
      expect(req.body).to.deep.equal({ situacao: 'concluida' });
      req.reply({ ...task, situacao: 'concluida' });
    }).as('atualizar');
    cy.visit('/');
    cy.wait('@tarefas');
    cy.get(statusField).select('concluida');
    cy.wait('@atualizar');
    cy.get(statusField).should('have.value', 'concluida');
    cy.contains('button', 'Kanban').click();
    cy.get('section[aria-label="Concluída"]').should('contain.text', task.titulo);
    cy.contains('button', 'Lista').click();
    cy.intercept('PATCH', '/api/tarefas/tarefa-teste', { statusCode: 403, body: { message: 'Não foi possível salvar.' } });
    cy.get(statusField).select('pendente');
    cy.get('[role=alert]').should('have.text', 'Não foi possível salvar.');
    cy.get(statusField).should('have.value', 'concluida');
    cy.get('#buscar-tarefa').type('inexistente');
    cy.contains('Nenhuma tarefa encontrada.').should('be.visible');
    cy.get('#buscar-tarefa').clear();
    cy.contains('button', /^A fazer$/).click().should('have.attr', 'aria-pressed', 'true');
    cy.contains('Nenhuma tarefa encontrada.').should('be.visible');
    let release;
    const responseReady = new Promise((resolve) => { release = resolve; });
    cy.intercept('GET', '/api/projetos/projeto-vazio/tarefas', (req) => responseReady.then(() => req.reply([])));
    cy.get('#projeto').select('projeto-vazio');
    cy.contains('Carregando tarefas…').should('be.visible');
    cy.then(() => release());
    cy.contains('Nenhuma tarefa encontrada.').should('be.visible');
  });

  it('mostra erros associados aos campos e cria tarefa com o formulário acessível', () => {
    signedIn();
    cy.visit('/');
    cy.wait('@tarefas');
    cy.contains('button', 'Nova tarefa').click();
    cy.get('#task-title').should('be.focused').type('Revisar a apresentação');
    cy.intercept('POST', list, {
      statusCode: 400,
      body: { message: 'Confira os campos.', campos: { titulo: ['Confira o título.'], prazo: ['Confira o prazo.'] } },
    });
    cy.contains('button', 'Criar tarefa').click();
    cy.get('#task-title').should('have.attr', 'aria-describedby', 'task-title-error');
    cy.get('#task-due').should('have.attr', 'aria-describedby', 'task-due-error');
    cy.checkA11y('#new-task-modal', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } });
    cy.intercept('POST', list, (req) => {
      expect(req.body).to.deep.equal({
        titulo: 'Revisar a apresentação', descricao: '', prioridade: 'media', prazo: null, responsavelId: null,
      });
      req.reply({ statusCode: 201, body: { ...task, ...req.body, id: 'criada', responsavel: null } });
    });
    cy.contains('button', 'Criar tarefa').click();
    cy.contains('Revisar a apresentação').should('be.visible');
    cy.contains('button', 'Nova tarefa').should('be.focused');
    cy.contains('button', 'Nova tarefa').click();
    cy.contains('button', 'Cancelar').click();
    cy.get('#new-task-modal').should('not.be.visible');
  });

  it('mostra a mensagem quando o usuário ainda não participa de projetos', () => {
    signedIn();
    cy.intercept('GET', '/api/projetos', { body: [] });
    cy.visit('/');
    cy.contains('Você ainda não participa de nenhum projeto.').should('be.visible');
  });

  it('avisa quando a API de autenticação está indisponível', () => {
    cy.intercept('GET', '/api/auth/me', { statusCode: 502, body: 'Indisponível' });
    cy.visit('/');
    cy.get('[role=alert]').should('have.text', 'A solicitação não pôde ser concluída.');
  });

  it('volta ao login se o acesso expirar durante a alteração', () => {
    signedIn();
    cy.intercept('PATCH', '/api/tarefas/tarefa-teste', { statusCode: 401 });
    cy.visit('/');
    cy.wait('@tarefas');
    cy.get(statusField).select('concluida');
    cy.get('h1').should('have.text', 'Entrar no Lista Fácil');
  });

  it('permite criar uma conta e consultar o código para compartilhar', () => {
    signedIn();
    cy.intercept('GET', '/api/auth/me', { statusCode: 401 });
    cy.intercept('POST', '/api/auth/cadastro', (req) => {
      expect(req.body.nome).to.equal('Natalia Vieira');
      req.reply({ statusCode: 201, body: user });
    });
    cy.visit('/');
    cy.contains('button', 'Criar conta').click();
    cy.contains('button', 'Voltar ao login').click();
    cy.contains('button', 'Criar conta').click();
    cy.get('#nome').type(user.nome);
    cy.get('#email').type('nova@example.test');
    cy.get('#senha').type('senha-ficticia-teste');
    cy.contains('button', 'Cadastrar').click();
    cy.get('h1').should('contain.text', user.nome);
    cy.contains('summary', 'Meu código de conta').click();
    cy.get('#meu-codigo').click().should('have.value', user.id);
  });

  it('cria um projeto, adiciona um membro e edita e exclui uma tarefa', () => {
    signedIn();
    const project = { id: 'novo', nome: 'Projeto da dupla', papel: 'dono' };
    const teammate = { id: 'conta-da-dupla', nome: 'Colega de teste', papel: 'membro' };
    const owner = { id: user.id, nome: user.nome, papel: 'dono' };
    const projetoTarefas = '/api/projetos/novo/tarefas';
    const projetoMembros = '/api/projetos/novo/membros';
    let releaseMembers;
    const membersReady = new Promise((resolve) => { releaseMembers = resolve; });
    cy.intercept('POST', '/api/projetos', { statusCode: 201, body: project });
    cy.intercept('GET', projetoTarefas, { body: [task] });
    cy.intercept('GET', projetoMembros, (req) => membersReady.then(() => req.reply([owner])));
    cy.intercept('POST', projetoMembros, { statusCode: 409, body: { message: 'Essa pessoa já participa do projeto.' } });
    cy.visit('/');
    cy.contains('summary', 'Novo projeto').click();
    cy.get('#nome-projeto').type(project.nome);
    cy.contains('button', 'Criar projeto').click();
    cy.get('#projeto').should('have.value', project.id);
    cy.contains('summary', 'Membros do projeto').click();
    cy.contains('button', 'Adicionar membro').should('be.disabled');
    cy.then(() => releaseMembers());
    cy.contains('li', owner.nome).should('contain.text', 'Dono');
    cy.get('#codigo-membro').type(teammate.id);
    cy.contains('button', 'Adicionar membro').click();
    cy.get('#erro-membro').should('contain.text', 'já participa');
    cy.intercept('POST', projetoMembros, (req) => {
      expect(req.body.usuarioId).to.equal(teammate.id);
      req.reply({ statusCode: 201, body: teammate });
    });
    cy.contains('button', 'Adicionar membro').click();
    cy.contains('li', teammate.nome).should('be.visible');

    cy.intercept('PATCH', '/api/tarefas/tarefa-teste', (req) => {
      expect(req.body.responsavelId).to.equal(teammate.id);
      req.reply({ ...task, ...req.body, responsavel: teammate.nome });
    });
    cy.get('button[aria-label="Editar Preparar os slides"]').click();
    cy.get('#task-title').should('have.value', task.titulo).clear().type('Revisar os slides');
    cy.get('#task-description').type('Juntar os exemplos');
    cy.get('#task-priority').select('alta');
    cy.get('#task-assignee').select(teammate.id);
    cy.contains('button', 'Salvar tarefa').click();
    cy.contains('article', 'Revisar os slides').should('contain.text', teammate.nome);
    cy.contains('article', 'Revisar os slides').should('contain.text', 'Juntar os exemplos');
    cy.get('button[aria-label="Excluir Revisar os slides"]').click();
    cy.get('dialog[open]').contains('button', 'Cancelar').click();
    cy.contains('article', 'Revisar os slides').should('be.visible');
    cy.get('button[aria-label="Excluir Revisar os slides"]').click();
    cy.intercept('DELETE', '/api/tarefas/tarefa-teste', { statusCode: 204 });
    cy.contains('button', 'Confirmar exclusão').click();
    cy.contains('Tarefa excluída.').should('be.visible');
    cy.contains('article', 'Revisar os slides').should('not.exist');
  });

  it('avisa antes de expirar e permite retomar um rascunho depois de entrar', () => {
    signedIn();
    const now = Date.now();
    cy.intercept('GET', '/api/auth/me', { body: { ...user, expiraEm: new Date(now + 120_000).toISOString() } });
    cy.intercept('POST', '/api/auth/login', { body: { ...user, expiraEm: new Date(now + 900_000).toISOString() } });
    cy.clock(now, ['Date', 'setTimeout', 'clearTimeout']);
    cy.visit('/');
    cy.wait('@tarefas');
    cy.tick(60_001);
    cy.contains('Sua sessão expira em breve.').should('be.visible');
    cy.contains('button', 'Nova tarefa').click();
    cy.get('#task-title').type('Rascunho da retrospectiva', { delay: 0 });
    cy.tick(60_000);
    cy.contains('Sua sessão expirou.').should('be.visible');
    cy.get('#email').type('membro@example.test', { delay: 0 });
    cy.get('#senha').type('senha-ficticia-teste', { delay: 0 });
    cy.contains('button', 'Entrar').click();
    cy.contains('button', 'Retomar rascunho').click();
    cy.get('#task-title').should('have.value', 'Rascunho da retrospectiva');
  });

  it('tenta carregar a lista novamente depois de uma falha', () => {
    signedIn();
    let failed = true;
    cy.intercept('GET', list, (req) => {
      req.reply(failed ? { statusCode: 503, body: { message: 'Tarefas indisponíveis.' } } : { body: [task] });
    });
    cy.visit('/');
    cy.get('[role=alert]').should('have.text', 'Tarefas indisponíveis.');
    cy.then(() => { failed = false; });
    cy.contains('button', 'Tentar novamente').click();
    cy.contains('article', task.titulo).should('be.visible');
  });

  it('exige código instrumentado durante a medição', function () {
    if (!Cypress.expose('coverage')) this.skip();
    signedIn();
    cy.visit('/');
    cy.window().its('__coverage__').should('be.an', 'object').and('not.be.empty');
  });
});
