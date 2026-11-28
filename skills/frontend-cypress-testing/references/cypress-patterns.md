# Padrões de Teste Cypress (Mobile-First, Materialize, A11y e Identidade Visual)

## 1. Setup em `cypress/support/e2e.js`

```js
import 'cypress-axe';
```

## 2. Teste E2E Completo (`cypress/e2e/home.cy.js`)

```js
describe('Página Inicial - Mobile-First, Materialize, A11y e Identidade Visual', () => {
  beforeEach(() => {
    // Mock de API sem tokens ou chaves reais
    cy.intercept('GET', '/api/health', { statusCode: 200, body: { status: 'ok' } }).as('getHealth');
  });

  it('deve renderizar em mobile (375x667) com identidade visual, sidenav e sem falhas a11y', () => {
    cy.viewport(375, 667);
    cy.visit('/');
    cy.injectAxe();

    // Identidade visual: fundo principal branco (#FFFFFF) e navbar #43054E
    cy.get('body').should('have.css', 'background-color', 'rgb(255, 255, 255)');
    cy.get('header nav').should('have.css', 'background-color', 'rgb(67, 5, 78)');

    // Sem overflow horizontal no mobile
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth).to.be.lte(win.innerWidth);
    });

    // Interação com Sidenav do Materialize no mobile
    cy.get('button.sidenav-trigger').should('be.visible').click();
    cy.get('#mobile-sidenav').should('be.visible');

    // Verificação automatizada de acessibilidade (WCAG 2.1 AA)
    cy.checkA11y(null, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa'] },
    });
  });

  it('deve operar modal do Materialize no desktop (1280x720) e fechar com Escape', () => {
    cy.viewport(1280, 720);
    cy.visit('/');
    cy.injectAxe();

    cy.get('[data-cy="open-modal-btn"]').click();
    cy.get('[role="dialog"]').should('be.visible');
    cy.checkA11y('[role="dialog"]');

    cy.get('body').type('{esc}');
    cy.get('[role="dialog"]').should('not.be.visible');
  });
});
```

## 3. Script Recomendado no `package.json` do Frontend

```json
{
  "scripts": {
    "test:e2e": "start-server-and-test dev http://localhost:5173 \"cypress run --e2e\"",
    "test:component": "cypress run --component"
  }
}
```
