# Deploy do Lista Fácil com Render e Supabase

A imagem em `Dockerfile.deploy` serve o build do React e a API NestJS no mesmo domínio. O backend lê a porta fornecida pelo Render e usa `RENDER_EXTERNAL_URL` como origem. Para um domínio personalizado, configure `APP_ORIGIN` com a URL HTTPS exata. O navegador usa o cookie seguro `HttpOnly` e a API valida a origem e o token CSRF nas operações de escrita.

## Preparar o banco

1. Crie um projeto PostgreSQL no Supabase e desative a Data API. O NestJS acessa o banco pelo Prisma. Habilite TLS e use a conexão direta, ou o pooler em modo **Session** quando o ambiente exigir IPv4. [Prisma no Supabase](https://supabase.com/docs/guides/database/prisma) · [TLS no Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)
2. Configure `DATABASE_URL` para o usuário de execução com as permissões de leitura e escrita necessárias nas tabelas. Mantenha credenciais de migração e de execução separadas. Use a configuração de TLS com verificação de certificado indicada para cada cliente. [Conexões PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)
3. Guarde a URL de migração em um arquivo local ignorado pelo Git, como `.env.deploy`, usando `MIGRATION_DATABASE_URL`. Aplique as migrações antes de ativar o serviço. Se o cliente de migração exigir um certificado adicional, monte o arquivo de CA no contêiner e ajuste o caminho na URL.

```powershell
docker build -f Dockerfile.deploy -t lista-facil:deploy .
docker run --rm --env-file .env.deploy lista-facil:deploy npm run db:migrate
```

## Criar o serviço HTTPS

1. Conecte o repositório privado ao Render e crie um serviço web Docker. Escolha a branch que contém `Dockerfile.deploy`, use a raiz como contexto e `/health` para a verificação de saúde. O arquivo `render.yaml` permite criar o serviço como Blueprint. [Serviços web](https://render.com/docs/web-services) · [Blueprint](https://render.com/docs/blueprint-spec)
2. Forneça `DATABASE_URL` somente no ambiente do servidor. Use valores aleatórios distintos para `JWT_SECRET` e `CSRF_SECRET`. O Blueprint gera os dois segredos. Configure `TRUST_PROXY=1` para o proxy do Render. Faça cada nova migração antes de publicar a versão que depende dela.
3. Abra o domínio público em HTTPS. Cadastre duas contas, crie um projeto, adicione o colega e atribua uma tarefa. Entre como colega, conclua a tarefa e recarregue. Verifique também que uma conta externa recebe `404` ao tentar acessar o projeto. O Swagger fica disponível apenas em ambiente local.
