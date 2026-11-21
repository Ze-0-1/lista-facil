describe('Lista de demonstração', () => {
  it('conclui e reabre uma tarefa simulada', () => {
    cy.visit('/')
    cy.get('input[aria-label="Preparar os slides"]').as('tarefa')
    cy.get('@tarefa').should('not.be.checked').check()
    cy.get('[role="status"]').should('contain.text', '2 de 2 concluídas')
    cy.get('@tarefa').uncheck()
    cy.get('[role="status"]').should('contain.text', '1 de 2 concluídas')
  })

  it('filtra tarefas e devolve o foco quando a tarefa sai da lista', () => {
    cy.visit('/')
    cy.contains('button', 'Pendentes').click().should('have.attr', 'aria-pressed', 'true')
    cy.get('li').should('have.length', 1)
    cy.get('input[aria-label="Preparar os slides"]').check()
    cy.contains('Nenhuma tarefa neste filtro.').should('be.visible')
    cy.focused().should('have.text', 'Pendentes')
    cy.contains('button', 'Concluídas').click()
    cy.get('li').should('have.length', 2)
    cy.contains('button', 'Todas').click().should('have.attr', 'aria-pressed', 'true')
  })

  it('permite chegar às tarefas pelo teclado', () => {
    cy.visit('/')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.focused().should('have.text', 'Ir para o conteúdo').and('be.visible')
    cy.press(Cypress.Keyboard.Keys.ENTER)
    cy.focused().should('have.id', 'conteudo')
    cy.press(Cypress.Keyboard.Keys.TAB)
    cy.focused().should('have.text', 'Todas')
  })

  for (const width of [320, 1280]) {
    it(`passa nas verificações automáticas de acessibilidade em ${width}px`, () => {
      cy.viewport(width, 900)
      cy.visit('/')
      cy.readFile('node_modules/axe-core/axe.min.js').then((source) => {
        cy.window().then((win) => {
          expect(win.document.documentElement.scrollWidth).to.be.at.most(width)
          win.eval(source)
          return win.axe.run(win.document, {
            runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
          }).then(({ violations }) => {
            const problemas = violations.map(({ id, nodes }) => ({
              id,
              targets: nodes.map(({ target }) => target),
            }))
            expect(problemas).to.deep.equal([])
          })
        })
      })
    })
  }

  it('coleta contadores do código quando executado em modo de cobertura', function () {
    if (!Cypress.expose('coverage')) this.skip()
    cy.visit('/')
    cy.window().its('__coverage__').should('be.an', 'object').and('not.be.empty')
  })
})
