# Lista Fácil

Gerenciador de tarefas para equipes. Os membros de um projeto acompanham tarefas compartilhadas, responsáveis, prazos e prioridades.

## Rodar no Windows

Com o Docker Desktop aberto, execute na raiz do repositório:

```powershell
Copy-Item .env.example .env # Apenas na primeira execução
docker compose up -d --build --wait
```

Abra [Lista Fácil](http://127.0.0.1:5173). A tela inicial permite concluir e reabrir tarefas simuladas. O estado da demonstração volta ao inicial ao recarregar a página. O endpoint [`/health`](http://127.0.0.1:5173/health) verifica a conexão real entre Django e PostgreSQL.

O Compose aplica as migrações do Django ao iniciar o backend. Use `docker compose watch` para sincronizar alterações no código ou repita o comando de inicialização para reconstruir as imagens. `docker compose down` encerra os serviços e preserva o volume do banco.

## Desenvolver e testar o frontend

Com Node.js 24 e npm instalados, execute em `frontend/`:

```powershell
npm ci
npm run build
```

Para trabalhar só com a interface simulada, use `npm run dev -- --host 127.0.0.1 --strictPort` sem a stack do Compose em execução. Com a interface rodando na porta 5173, execute `npx cypress install` na primeira vez e `npm run test:e2e` para testar a conclusão e a reabertura de uma tarefa simulada.

Para medir a cobertura, execute `npm run dev:coverage` em um terminal e `npm run test:coverage` em outro, dentro de `frontend/`. O Cypress coleta a cobertura de todo `src/`, com mínimo de 80% em linhas, instruções, funções e ramificações. O relatório HTML fica em `frontend/coverage/lcov-report/`.

## Demonstração com CSP restritiva

```powershell
docker compose --profile demo up -d --build --wait
```

Abra a [demonstração em Nginx](http://127.0.0.1:8080). O Nginx serve o build do frontend e encaminha a API ao Django na mesma origem. A demonstração usa CSP sem permissões para scripts ou estilos inline. O Vite em desenvolvimento permite inline para o recarregamento durante a edição.

Com a demonstração rodando, execute dentro de `frontend/`:

```powershell
npm run test:e2e -- --config baseUrl=http://127.0.0.1:8080 --expose demoSeguranca=true --spec cypress/e2e/seguranca.cy.js
```

## Estrutura e primeiro marco

- `frontend/` contém React, TypeScript, Vite, Tailwind, Materialize e Cypress.
- `backend/` contém a configuração Django, a base do Django REST Framework e o endpoint de diagnóstico.
- `compose.yaml` define frontend, backend e PostgreSQL para desenvolvimento local.

O primeiro fluxo integrado será listar as tarefas de um projeto, concluir uma delas e confirmar que a alteração continua salva após recarregar a página. A tela simulada já permite desenvolver a interface em paralelo com os modelos, o login e as rotas de tarefas.

- [Arquitetura e escopo inicial](docs/arquitetura.md)
- [Contrato inicial da API](docs/api.md)

Cada pessoa trabalha em uma branch por tarefa e abre um pull request para revisão da dupla antes de integrar à `main`.
