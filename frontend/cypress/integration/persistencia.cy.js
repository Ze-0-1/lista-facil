describe('Tarefas persistidas no PostgreSQL', () => {
  it('entra, conclui uma tarefa e mantém a mudança após recarregar', () => {
    cy.visit('/');
    cy.get('#email').type('membro@example.test');
    cy.task('demoPassword', null, { log: false }).then((password) => {
      cy.get('#senha').type(password, { log: false });
    });
    cy.contains('button', 'Entrar').click();
    const titulo = `Preparar retrospectiva ${Date.now()}`;
    cy.contains('button', 'Nova tarefa').click();
    cy.get('#task-title').type(titulo);
    cy.contains('button', 'Criar tarefa').click();
    cy.contains('article', titulo).find('select').select('concluida');
    cy.contains('article', titulo).find('select').should('have.value', 'concluida').and('not.be.disabled');
    cy.reload();
    cy.contains('article', titulo).find('select').should('have.value', 'concluida');
    cy.contains('button', 'Sair').click();
    cy.contains('h1', 'Entrar no Lista Fácil').should('be.visible');
  });

  it('cadastra uma dupla, atribui uma tarefa e confirma a conclusão na outra conta', () => {
    const run = Date.now();
    const password = `senha-de-teste-${run}`;
    const teammateEmail = `dupla-${run}@example.test`;
    const title = `Revisar apresentação ${run}`;

    function register(nome, email) {
      cy.contains('button', 'Criar conta').click();
      cy.get('#nome').type(nome);
      cy.get('#email').type(email);
      cy.get('#senha').type(password, { log: false });
      cy.contains('button', 'Cadastrar').click();
      cy.get('h1').should('contain.text', nome);
    }

    cy.visit('/');
    register('Colega de integração', teammateEmail);
    cy.contains('summary', 'Meu código de conta').click();
    cy.get('#meu-codigo').invoke('val').as('codigo', { type: 'static' });
    cy.contains('button', 'Sair').click();
    register('Dona de integração', `dono-${run}@example.test`);
    cy.contains('summary', 'Novo projeto').click();
    cy.get('#nome-projeto').type(`Projeto da dupla ${run}`);
    cy.contains('button', 'Criar projeto').click();
    cy.contains('summary', 'Membros do projeto').click();
    cy.get('@codigo').then((id) => cy.get('#codigo-membro').type(id));
    cy.contains('button', 'Adicionar membro').click();
    cy.contains('li', 'Colega de integração').should('be.visible');
    cy.contains('button', 'Nova tarefa').click();
    cy.get('#task-title').type(title);
    cy.get('#task-assignee').select('Colega de integração');
    cy.contains('button', 'Criar tarefa').click();
    cy.contains('article', title).should('contain.text', 'Colega de integração');

    cy.contains('button', 'Sair').click();
    cy.get('#email').type(teammateEmail);
    cy.get('#senha').type(password, { log: false });
    cy.contains('button', 'Entrar').click();
    cy.contains('article', title).find('select').select('concluida');
    cy.contains('article', title).find('select').should('have.value', 'concluida').and('not.be.disabled');
    cy.reload();
    cy.contains('article', title).find('select').should('have.value', 'concluida');
    cy.contains('button', 'Sair').click();
  });
});
