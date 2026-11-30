import '@cypress/code-coverage/support';

Cypress.Commands.add('checkA11y', (selector, options) => {
  cy.readFile('node_modules/axe-core/axe.min.js').then((source) => {
    cy.window().then((win) => {
      win.eval(source);
      return win.axe.run(win.document.querySelector(selector), options).then(({ violations }) => {
        const problems = violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }));
        expect(problems, JSON.stringify(problems)).to.deep.equal([]);
      });
    });
  });
});
