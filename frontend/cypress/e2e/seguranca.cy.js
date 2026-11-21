describe('Cabeçalhos e CSRF', () => {
  it('entrega CSP e CORP e mantém o acesso à API na mesma origem', function () {
    if (!Cypress.expose('demoSeguranca')) this.skip()

    cy.request('/').then(({ headers }) => {
      expect(headers['cross-origin-resource-policy']).to.equal('same-origin')
      const csp = headers['content-security-policy']
      expect(csp).to.include("script-src 'self'").and.to.include("frame-ancestors 'none'")
      expect(csp).not.to.include("'unsafe-inline'").and.not.to.include("'unsafe-eval'")
    })
    cy.request({
      url: '/api/csrf',
      headers: { Origin: 'https://example.test' },
    }).then(({ headers, body }) => {
      expect(headers).not.to.have.property('access-control-allow-origin')
      expect(headers['cross-origin-resource-policy']).to.equal('same-origin')
      expect(headers['cache-control']).to.include('no-store')
      expect(headers['set-cookie'].join(';')).to.match(/csrftoken=.*HttpOnly/i)
      expect(body.csrfToken).to.be.a('string').and.to.have.length(64)
    })
  })
})
