# Lista Fácil

Gerenciador de tarefas por projeto. O dashboard Nexo usa React, Tailwind e Materialize. A API REST usa NestJS, Prisma e PostgreSQL.

## Executar localmente

Com o Docker Desktop aberto, copie `.env.example` para `.env.nest` na primeira execução. Preencha `POSTGRES_PASSWORD`, `JWT_SECRET`, `CSRF_SECRET` e `DEMO_PASSWORD` com valores locais distintos. Use um segredo aleatório de pelo menos 32 bytes para cada chave e uma senha de demonstração de ao menos 12 caracteres. Se trocar a porta, mantenha `APP_PORT` e `APP_ORIGIN` consistentes e abra a URL exatamente como definida em `APP_ORIGIN`.

```powershell
Copy-Item .env.example .env.nest
```

Depois de preencher o arquivo, inicie os serviços e prepare os dados de demonstração.

```powershell
docker compose --env-file .env.nest up -d --build --wait
docker compose --env-file .env.nest exec backend npm run seed:demo
```

Abra o [dashboard local](http://127.0.0.1:5173). Use **Criar conta** para cadastrar duas pessoas. Uma delas cria o projeto e usa **Membros do projeto** para adicionar a outra pelo código disponível em **Meu código de conta**. Qualquer participante pode criar, editar, atribuir e atualizar tarefas. O dono pode excluí-las.

O seed local também oferece `membro@example.test` e `externo@example.test`, com a senha de `DEMO_PASSWORD`. A primeira conta é dona do **Portal do cliente** e pode adicionar a segunda pelo código de conta.

- [Swagger local](http://127.0.0.1:5173/api/docs/) e [OpenAPI JSON](http://127.0.0.1:5173/api/openapi.json)
- [Diagnóstico da conexão com PostgreSQL](http://127.0.0.1:5173/health)
- [Contrato da API](docs/api.md)

O Compose aplica as migrações do Prisma antes de iniciar a API. Use `docker compose --env-file .env.nest up -d --build --wait` após alterar o código. O comando `docker compose --env-file .env.nest down` encerra os serviços e preserva os dados.

## Testes

Com a stack rodando e as contas de demonstração criadas, execute da raiz do projeto. O teste usa o Node.js do contêiner e passa pelo Nginx. Ele cria uma tarefa de teste no projeto de demonstração.

```powershell
docker compose --env-file .env.nest cp backend/test/api.test.mjs backend:/tmp/lista-facil-api.test.mjs
docker compose --env-file .env.nest exec -T -e API_TEST_URL=http://frontend backend node --test /tmp/lista-facil-api.test.mjs
```

Com Node.js 24 disponível no computador, também é possível executar o mesmo teste pelo terminal local.

```powershell
node --env-file=.env.nest --test backend/test/api.test.mjs
```

Para os testes de interface, use Node.js 24 e npm no computador. Execute em `frontend/`:

```powershell
npm ci
npx cypress install
npm run security
npm run test:coverage
npm run test:integration
```

`test:coverage` inicia o Vite na porta 5174 e testa o frontend com respostas simuladas. O mínimo é 80% para linhas, instruções, funções e ramificações. `test:integration` usa a stack real e verifica se uma tarefa criada e concluída na tela continua concluída após recarregar.

O Nginx serve o dashboard e encaminha `/api` ao backend na mesma origem. O JWT de acesso fica em cookie `HttpOnly` por 15 minutos. As operações de escrita exigem CSRF. O rascunho de tarefa fica na memória da aba e pode ser retomado após entrar novamente com a mesma conta.

Para publicar React e NestJS no mesmo serviço HTTPS, consulte o [guia de deploy com Render e Supabase](docs/deploy.md).
