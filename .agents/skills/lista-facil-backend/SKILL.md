---
name: lista-facil-backend
description: Implementa e revisa o backend do Lista Fácil com NestJS, REST, Swagger, Prisma, PostgreSQL, tabelas numeradas e JWT para o frontend. Use para mudanças em rotas, autenticação, autorização, validação, dados e integração entre frontend e backend.
---

# Backend do Lista Fácil

Use NestJS com TypeScript no backend e Prisma com PostgreSQL para persistência. Ao evoluir uma funcionalidade, confira o comportamento existente e alinhe as mudanças com os mocks e testes da dupla.

## Contrato HTTP e Swagger

- Organize o NestJS por domínio. Controllers traduzem HTTP, serviços aplicam regras e o Prisma acessa os dados. Valide corpo, parâmetros e query com DTOs e `ValidationPipe`. Restrinja campos extras e converta tipos de forma explícita. Use DTOs de saída para expor somente campos previstos.
- Use `GET` para leitura, `POST` para criação ou ações de autenticação, `PATCH` para alteração parcial e `DELETE` para exclusão. Use `200` para resposta com dados, `201` ao criar um recurso e `204` somente sem corpo. Use `400` para entrada inválida, `401` para autenticação ausente ou inválida, `403` para ação proibida ou falha de CSRF, `404` para recurso inexistente ou oculto a pessoas de fora do projeto e `409` para conflito de estado. Padronize erros JSON por campo e preserve mensagens que a interface consiga anunciar.
- Gere OpenAPI com `@nestjs/swagger`. Documente métodos, parâmetros, DTOs, exemplos fictícios, códigos de sucesso e erro, cookies e cabeçalhos exigidos. Descreva o transporte JWT realmente implementado. Restrinja a interface Swagger em ambientes publicados e preserve a CSP da aplicação.
- Antes de mudar uma rota, campo, código de erro ou fluxo de login em uso, confira `docs/api.md`. Na integração NestJS, atualize o contrato, o Swagger, os mocks e os testes afetados juntos. Preserve as regras de tarefas e os papéis de dono e membro definidos para o projeto.

## PostgreSQL e Prisma

- Nomeie as tabelas físicas no formato `tbl_NNN_nome`, com três dígitos, número único e nome em minúsculas. Use nomes de modelos legíveis e mapeie-os explicitamente com `@@map`. Para usuários, use `model Usuario` com `@@map("tbl_001_usuários")`, incluindo o acento no nome físico. Preserve os números existentes ao evoluir o schema.
- Versione as migrações Prisma. Revise o SQL gerado e teste a aplicação em PostgreSQL vazio e, quando houver dados existentes, a atualização a partir do schema anterior. Use os comandos de desenvolvimento e de aplicação de migrações compatíveis com a versão do Prisma adotada. Em homologação e produção, aplique somente migrações versionadas, como com `prisma migrate deploy` nas versões que oferecem esse comando.
- Modele chaves estrangeiras e unicidade no banco, incluindo uma participação por usuário e projeto. Use transações nas alterações que precisam ser atômicas. Prefira consultas do Prisma Client. Quando SQL bruto for necessário, use parâmetros e mantenha nomes de tabelas e colunas sob controle do código.

## JWT e segurança

- Adote JWT de acesso de curta duração. Para o frontend na mesma origem, entregue-o em cookie `HttpOnly`, `Secure` em HTTPS e `SameSite=Lax` ou `Strict` conforme o fluxo. Mantenha o JWT fora do armazenamento acessível a JavaScript. Se houver renovação, rotacione o refresh token, registre a revogação no servidor e invalide-o no logout. Use claims mínimas, sem dados sensíveis.
- Verifique assinatura, algoritmo permitido, validade, emissor e audiência conforme o contrato e obtenha a identidade de `sub`. Negue acesso por padrão em rotas privadas e confira participação e papel no projeto a cada operação. Aplique essa verificação também nas listagens e nas rotas que recebem apenas o ID da tarefa.
- Com autenticação em cookie, proteja login, logout e demais operações de escrita contra CSRF. Use token de CSRF vinculado à sessão ou cookie de autenticação, enviado em `X-CSRFToken`, e valide a origem das requisições de escrita. Renove a proteção ao autenticar. Mantenha CORS fechado na mesma origem. Se uma origem separada for necessária, permita apenas origens, métodos e cabeçalhos definidos, com credenciais somente quando necessárias.
- Aplique o OWASP Top 10 à mudança. Previna injeções com validação e consultas parametrizadas. Para XSS, mantenha as respostas estruturadas em JSON, trate campos de usuário como dados e preserve a CSP e o CORP do gateway. Limite tentativas de login, use erros genéricos nessa rota e mantenha dependências sob atualização e revisão.
- Armazene senhas com Argon2id e salt aleatório gerenciado pela biblioteca. Use HTTPS em ambientes publicados e criptografia em repouso para dados sensíveis e backups. Quando for necessária criptografia em nível de campo, use criptografia autenticada com chaves separadas dos dados. Mantenha chaves e segredos no servidor, valide a configuração na inicialização e retire credenciais, tokens, hashes e dados sensíveis das respostas e logs.

## Verificação antes da entrega

Para os fluxos alterados, confira Swagger e contrato contra a resposta real. Teste caminhos válidos e os casos aplicáveis de entrada inválida, token ausente ou expirado, CSRF inválido e usuário fora do projeto. Quando houver mudança de schema, execute a migração e verifique a persistência em PostgreSQL. Se a integração mudar o frontend, rode os fluxos Cypress afetados.

- [Validação no NestJS](https://docs.nestjs.com/techniques/validation) e [autenticação no OpenAPI](https://docs.nestjs.com/openapi/security)
- [Mapeamento de tabelas no Prisma](https://www.prisma.io/docs/orm/prisma-schema/data-model/database-mapping) e [migrações em implantação](https://docs.prisma.io/docs/orm/prisma-client/deployment/deploy-database-changes-with-prisma-migrate)
- [OWASP Top 10](https://owasp.org/Top10/), [hash de senhas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) e [proteção CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)
