---
name: frontend-cypress-testing
description: >-
  Padrão obrigatório de testes automatizados com Cypress (E2E e componentes)
  para o frontend React + Tailwind + Materialize. Use esta skill ao criar ou
  modificar qualquer tela, fluxo ou componente em frontend/ para garantir
  cobertura mobile-first, acessibilidade, identidade visual e ausência de segredos.
---

# Testes Obrigatórios com Cypress

Nenhuma alteração no `frontend/` é considerada concluída sem cobertura de testes
em **Cypress** executada e aprovada.

## Regras Obrigatórias de Cobertura

Toda nova página, fluxo ou componente deve possuir testes Cypress cobrindo:

1. **Comportamento Mobile-First e Desktop**:
   - Execute os fluxos principais em viewport mobile (`cy.viewport(375, 667)`)
     e desktop (`cy.viewport(1280, 720)`).
   - Valide que não há overflow horizontal no mobile
     (`doc.documentElement.scrollWidth <= window.innerWidth`).
   - Teste abertura/fechamento da `Sidenav` do Materialize no mobile.
2. **Componentes do Materialize**:
   - Verifique interações reais dos widgets usados (`Modal` abre/fecha e retorna
     foco, `Sidenav` exibe links, `Dropdown`/`Collapsible`/`Select` alteram
     estado corretamente, `Toast` exibe feedback).
3. **Acessibilidade Automatizada (`cypress-axe`)**:
   - Injete `cypress-axe` (`cy.injectAxe()`) e execute `cy.checkA11y()` nas telas
     e estados interativos (incluindo modais abertos e erros de formulário).
   - Teste navegação por teclado (`Tab`, `Enter`, `Escape`) nos componentes críticos.
4. **Identidade Visual**:
   - Garanta por asserção CSS computada que a cor principal de fundo é branca
     (`rgb(255, 255, 255)`) e os elementos de destaque/cabeçalho/CTA utilizam a
     cor secundária `#43054E` (`rgb(67, 5, 78)`).
5. **Isolamento de Rede e Segurança (Sem Tokens no Código)**:
   - Use `cy.intercept()` com fixtures/respostas sintéticas para chamadas HTTP.
   - **Proibido** inserir tokens reais, senhas reais ou chaves de API em specs,
     fixtures, `cypress.config.*` ou comandos customizados.

## Estrutura Recomendada em `frontend/`

```text
frontend/
├── cypress/
│   ├── e2e/                  # Fluxos E2E (mobile + desktop + a11y)
│   ├── component/            # Testes de componentes React/Materialize
│   ├── fixtures/             # Dados fictícios sem credenciais
│   └── support/
│       ├── commands.js
│       └── e2e.js            # Importa 'cypress-axe'
└── cypress.config.js
```

Consulte os [exemplos de specs Cypress](./references/cypress-patterns.md) para
modelos prontos de E2E, viewport mobile-first, Materialize e `cypress-axe`.

## Execução Obrigatória Antes de Finalizar

Execute os testes em modo headless e confirme 100% de aprovação:

```bash
# Testes E2E (com servidor Vite ativo ou start-server-and-test)
npx cypress run --e2e

# Testes de componente (se configurados no projeto)
npx cypress run --component
```

Nunca considere uma tarefa concluída se houver specs falhando ou ignorados (`it.skip`).
