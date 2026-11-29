describe('Dashboard Nexo', () => {
  beforeEach(() => cy.visit('/'));

  it('funciona em mobile, abre o menu e mantém identidade visual acessível', () => {
    cy.viewport(375, 667);
    cy.injectAxe();
    cy.get('body').should('have.css', 'background-color', 'rgb(255, 255, 255)');
    cy.get('header nav').should('have.css', 'background-color', 'rgb(67, 5, 78)');
    cy.window().then((win) => expect(win.document.documentElement.scrollWidth).to.be.lte(win.innerWidth));
    cy.get('button.sidenav-trigger').click();
    cy.get('#mobile-sidenav').should('be.visible');
    cy.checkA11y(null, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] } });
  });

  it('filtra tarefas e cria uma tarefa pelo modal no desktop', () => {
    cy.viewport(1280, 720);
    cy.injectAxe();
    cy.get('[data-cy="open-modal-btn"]').click();
    cy.get('[role="dialog"]').should('be.visible');
    cy.get('#new-task-modal').should('have.css', 'opacity', '1');
    cy.checkA11y('[role="dialog"]', {
      runOnly: {
        type: 'rule',
        values: ['aria-dialog-name', 'aria-allowed-attr', 'button-name', 'color-contrast', 'label', 'select-name'],
      },
    });
    cy.get('#task-title').type('Preparar retrospectiva');
    cy.get('[role="dialog"] form').submit();
    cy.contains('Preparar retrospectiva').should('be.visible');
    cy.get('button').contains('Em andamento').click();
    cy.get('select[id^="status-"]').first().select('Concluída');
    cy.get('#new-task-modal').should('not.be.visible');
    cy.get('body').then(($body) => {
      if ($body.find('.modal-overlay').length) cy.get('.modal-overlay').should('not.be.visible');
    });
    cy.checkA11y('#main-content');
  });
});
