# Backend do Lista Fácil

Use a [skill de backend](../.agents/skills/lista-facil-backend/SKILL.md) para implementar e revisar o backend em NestJS com Prisma, PostgreSQL, Swagger e JWT. Atualize o contrato, o Swagger e os mocks correspondentes quando alterar um fluxo.

Nas mudanças que afetam a interface, consulte o [contrato da API](../docs/api.md) e as skills compartilhadas pela dupla.

- [React, Tailwind e Materialize](../.agents/skills/frontend-react-tailwind-materialize/SKILL.md). Combine mudanças em rotas, campos e situações com o frontend. Atualize os exemplos JSON do contrato para que a interface simulada e a API real usem o mesmo formato.
- [Acessibilidade](../.agents/skills/frontend-accessibility/SKILL.md). Retorne erros de validação por campo quando aplicável, com mensagens que a interface consiga associar aos controles e anunciar. O projeto adota WCAG 2.2 AA como alvo para a interface.
- [Cypress](../.agents/skills/frontend-cypress-testing/SKILL.md). Use dados fictícios nos exemplos e testes. Valide no backend as regras de acesso, validação e persistência que sustentam os fluxos Cypress. O mínimo de 80% de cobertura se aplica ao frontend.
- [Segredos](../.agents/skills/frontend-security-no-secrets/SKILL.md). Mantenha chaves privadas de integração no servidor e fora do Git, das respostas da API, dos logs e dos testes. Para o backend-alvo, siga o fluxo JWT com proteção CSRF da skill e mantenha a API na mesma origem da interface. Preserve a CSP e o CORP da demonstração.
