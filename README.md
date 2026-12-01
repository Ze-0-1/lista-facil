# Lista Fácil

O Lista Fácil é uma aplicação web para organizar tarefas em projetos de equipe. Cada pessoa cria uma conta, cria seus próprios projetos e participa dos projetos aos quais foi adicionada. A equipe acompanha as tarefas em lista ou Kanban, com responsáveis, prioridades e prazos.

**Versão publicada** · [Abrir o Lista Fácil](https://lista-facil.onrender.com/) · [Verificar a conexão com o banco](https://lista-facil.onrender.com/health)

O aplicativo está hospedado no Render e usa PostgreSQL no Supabase. No plano gratuito, o Render encerra a instância após 15 minutos sem acesso. A primeira visita depois disso pode levar cerca de um minuto. [Limites do Render Free](https://render.com/docs/free)

[Uso em equipe](#usar-a-versão-publicada) · [Arquitetura](#arquitetura) · [Ambiente local](#executar-no-computador) · [Testes](#testes-automatizados) · [API](#api-rest) · [Publicação](#publicação-com-render-e-supabase) · [Solução de problemas](#solução-de-problemas)

## Usar a versão publicada

1. Abra o site, clique em **Criar conta** e preencha nome, e-mail e uma senha de 12 a 128 caracteres. O cadastro já inicia a sessão.
2. No painel, abra **Novo projeto**, informe um nome e clique em **Criar projeto**. Sua conta passa a ser a dona dele.
3. Peça ao colega para criar a própria conta e copiar o valor em **Meu código de conta**. Com o projeto selecionado, abra **Membros do projeto**, cole o código e clique em **Adicionar membro**.
4. Clique em **Nova tarefa**. Dê um título e, se quiser, inclua descrição, prioridade, prazo e um responsável que participe do projeto.
5. Use **Lista** ou **Kanban** para acompanhar o trabalho. A busca filtra pelo título e os botões de situação filtram as tarefas exibidas.
6. Use **Editar** para alterar os dados da tarefa. Para mudar a situação, selecione **A fazer**, **Em andamento** ou **Concluída**. O dono encontra a opção **Excluir** e precisa confirmar a exclusão.

O código de conta identifica a pessoa que será adicionada ao projeto. A senha é usada para entrar na própria conta. A sessão dura 15 minutos e a interface avisa um minuto antes de expirar. Após entrar novamente com a mesma conta, **Retomar rascunho** recupera a edição em andamento na mesma aba. O rascunho fica na memória da página e se perde ao fechar, recarregar ou sair explicitamente. Se houver falha no carregamento, use **Tentar novamente**.

### Permissões por projeto

| Ação no projeto | Dono | Membro |
| --- | --- | --- |
| Ver tarefas e participantes | Sim | Sim |
| Criar tarefas | Sim | Sim |
| Editar título, descrição, prioridade e prazo | Sim | Sim |
| Atribuir tarefas a participantes e alterar a situação | Sim | Sim |
| Adicionar membros pelo código de conta | Sim | — |
| Excluir tarefas com confirmação | Sim | — |

O papel vale para cada projeto. A mesma conta pode ser dona de um projeto e membro de outro. A API verifica a participação a cada operação, inclusive ao acessar uma tarefa pelo ID.

### Roteiro de demonstração em dupla

1. Criem duas contas e usem navegadores separados ou uma janela anônima para manter as sessões independentes.
2. A primeira pessoa cria um projeto. Na segunda conta, confiram que ele ainda está fora da lista de projetos.
3. A primeira pessoa adiciona a segunda pelo código, cria uma tarefa e atribui a ela. Na segunda conta, selecionem o projeto e mudem a situação para **Concluída**.
4. Recarreguem a página e confiram a tarefa concluída nas duas contas. Testem também a busca por título, o filtro de situação e as visões **Lista** e **Kanban**.
5. Repitam os passos principais no celular. No computador, usem **Tab**, **Shift+Tab** e **Enter** para percorrer os controles e **Esc** para fechar um diálogo aberto.

## Arquitetura

| Camada | Implementação |
| --- | --- |
| Interface web | React e Vite, com Tailwind CSS e componentes do Materialize CSS |
| API | NestJS com TypeScript, endpoints REST e documentação Swagger em ambiente local |
| Acesso a dados | Prisma com driver PostgreSQL e migrações versionadas |
| Ambiente local | Docker Compose com Nginx, NestJS e PostgreSQL 17 |
| Ambiente publicado | Um serviço Docker no Render serve o React e a API. O PostgreSQL fica no Supabase |
| Testes | Cypress, axe-core, cobertura com NYC e testes de integração da API com o Node.js |
| Integração contínua | GitHub Actions executa build, verificação de segredos e testes do frontend e do backend |

```mermaid
flowchart LR
    subgraph Local ["Ambiente local"]
        LocalBrowser["Navegador"] -->|"HTTP em loopback"| Nginx["Nginx e arquivos do React"]
        Nginx -->|"/api e /health"| LocalApi["NestJS e Prisma"]
        LocalApi --> LocalDb["PostgreSQL no Docker"]
    end

    subgraph Hosted ["Ambiente publicado"]
        PublicBrowser["Navegador"] -->|"HTTPS"| Render["Render com React, NestJS e Prisma"]
        Render -->|"PostgreSQL com TLS"| Supabase["PostgreSQL no Supabase"]
    end
```

A interface chama a API pela mesma origem em ambos os ambientes. Localmente, o Nginx entrega os arquivos da interface e encaminha as requisições da API ao contêiner do NestJS. No Render, o NestJS também entrega os arquivos estáticos do React. Os dados ficam no PostgreSQL em cada ambiente. [Configuração local](compose.yaml) · [Imagem de publicação](Dockerfile.deploy)

### Modelo de dados

| Tabela | Conteúdo |
| --- | --- |
| `tbl_001_usuários` | Nome, e-mail único e hash da senha |
| `tbl_002_projetos` | Identificação e nome do projeto |
| `tbl_003_participacoes` | Vínculo entre pessoa e projeto, com papel de dono ou membro |
| `tbl_004_tarefas` | Título, descrição, situação, prioridade, prazo, projeto e responsável opcional |

Projetos, tarefas e usuários usam UUIDs. A participação tem uma chave composta pelo usuário e pelo projeto. A API confere se o responsável indicado já participa do projeto. [Schema do Prisma](backend/prisma/schema.prisma) · [Histórico de migrações](backend/prisma/migrations)

### Segurança e acessibilidade

- O cadastro guarda um hash Argon2id da senha. O login usa JWT de 15 minutos em cookie `HttpOnly` com `SameSite=Lax`. Em HTTPS, o cookie também usa `Secure` e o prefixo `__Host-`.
- As escritas exigem a origem esperada e o cabeçalho `X-CSRFToken`. A API confere o papel da pessoa em cada rota protegida. Login e cadastro têm limite de tentativas.
- Frontend e API trabalham na mesma origem, com CSP restritiva e `Cross-Origin-Resource-Policy: same-origin`. Senhas do banco e segredos de sessão ficam no ambiente do servidor. As consultas passam pelo Prisma e a API valida os dados recebidos. [Contrato e respostas da API](docs/api.md)
- A interface é mobile-first e adota WCAG 2.2 AA como alvo. Usa rótulos associados aos campos, foco visível, navegação por teclado e mensagens de erro ligadas aos campos. O Cypress cobre navegação por teclado, viewport de celular e verificações automatizadas com axe-core. [Alvo adotado no projeto](backend/AGENTS.md) · [Testes do dashboard](frontend/cypress/e2e/dashboard.cy.js)

## Executar no computador

### Pré-requisitos

- Git com acesso ao repositório.
- Docker Desktop iniciado, com Docker Compose e contêineres Linux.
- Node.js `>=24.15.0 <25` e npm para rodar o Vite ou o Cypress fora dos contêineres. A aplicação e os testes da API pelo Docker usam o Node.js incluso na imagem.

Os comandos desta seção usam PowerShell. Se ainda precisar da cópia do projeto, clone o repositório e entre na pasta.

```powershell
git clone https://github.com/Ze-0-1/lista-facil.git
Set-Location lista-facil
```

### 1. Configurar o ambiente

Da raiz do repositório, copie o modelo uma vez e abra o arquivo local.

```powershell
if (-not (Test-Path -LiteralPath .env.nest)) {
    Copy-Item -LiteralPath .env.example -Destination .env.nest
}
notepad .env.nest
```

| Variável | O que preencher |
| --- | --- |
| `APP_ORIGIN` | Endereço exato usado pelo navegador. O padrão é `http://127.0.0.1:5173` |
| `APP_PORT` | Porta do site no computador. O padrão é `5173` |
| `POSTGRES_DB`, `POSTGRES_USER` | Nome do banco e usuário locais. O modelo usa `lista_facil` para ambos |
| `POSTGRES_PASSWORD` | Senha do PostgreSQL local |
| `JWT_SECRET`, `CSRF_SECRET` | Dois segredos aleatórios e distintos de pelo menos 32 bytes cada |
| `DEMO_PASSWORD` | Senha de 12 a 128 caracteres usada pelo seed e pelos testes integrados com conta demo |

Use credenciais próprias no `.env.nest`, que é ignorado pelo Git. Se usar outra porta, altere `APP_PORT` e `APP_ORIGIN` juntos. Por exemplo, para a porta `5175`, a origem é `http://127.0.0.1:5175`. [Modelo de configuração](.env.example)

### 2. Subir a aplicação

```powershell
docker compose --env-file .env.nest up -d --build --wait
docker compose --env-file .env.nest ps
```

O Compose sobe primeiro o PostgreSQL, aplica as migrações do Prisma e inicia o NestJS. Por fim, inicia o frontend e verifica a saúde dos serviços. Abra o endereço de `APP_ORIGIN`.

Com a porta padrão, os atalhos são [painel local](http://127.0.0.1:5173/), [Swagger](http://127.0.0.1:5173/api/docs/), [OpenAPI JSON](http://127.0.0.1:5173/api/openapi.json) e [saúde da API e do banco](http://127.0.0.1:5173/health).

### 3. Carregar a demonstração local

O seed prepara o projeto **Portal do cliente** com uma tarefa e duas contas. Rode-o para usar essas contas ou executar os testes de integração.

```powershell
docker compose --env-file .env.nest exec -T backend npm run seed:demo
```

| E-mail | Uso |
| --- | --- |
| `membro@example.test` | Conta dona do **Portal do cliente** |
| `externo@example.test` | Conta inicialmente fora do **Portal do cliente**, que pode ser adicionada pelo dono |

As duas contas usam a senha de `DEMO_PASSWORD`. Rodar o seed novamente atualiza a senha dessas contas e garante o papel do dono no projeto demo. Para testar a versão online, use **Criar conta** no site.

### Rotina do Docker

| Objetivo | Comando na raiz do projeto |
| --- | --- |
| Reconstruir após alterar o código | `docker compose --env-file .env.nest up -d --build --wait` |
| Ver o estado dos serviços | `docker compose --env-file .env.nest ps` |
| Acompanhar os logs do backend | `docker compose --env-file .env.nest logs --tail=100 -f backend` |
| Encerrar os serviços e preservar os dados | `docker compose --env-file .env.nest down` |

O banco local fica no volume `postgres_data`. O comando de encerramento acima mantém esse volume para a próxima execução.

## Testes automatizados

### API com PostgreSQL

Inicie o Docker Compose e rode o seed antes. Da raiz do projeto, copie e execute o teste dentro do contêiner do backend. As requisições passam pelo Nginx, como no acesso local pelo navegador.

```powershell
docker compose --env-file .env.nest cp backend/test/api.test.mjs backend:/tmp/lista-facil-api.test.mjs
docker compose --env-file .env.nest exec -T -e API_TEST_URL=http://frontend backend node --test /tmp/lista-facil-api.test.mjs
```

Com o Node.js 24 instalado no computador, também é possível rodar o teste diretamente da raiz do projeto.

```powershell
node --env-file=.env.nest --test backend/test/api.test.mjs
```

Os testes cobrem autenticação, CSRF, validação de entrada, persistência no PostgreSQL e permissão por projeto. A verificação de isolamento usa um projeto criado pelo teste, então o resultado independe de você já ter adicionado a conta externa ao projeto demo. Execute a suíte em ambiente de desenvolvimento, onde ela cria tarefas, projetos e contas de teste. [Teste de integração da API](backend/test/api.test.mjs)

### Frontend com Cypress

Da raiz do repositório, entre na pasta `frontend` e instale as dependências.

```powershell
Set-Location frontend
npm ci
npx cypress install
npm run security
npm run test:coverage
npm run test:integration
```

| Comando | O que verifica |
| --- | --- |
| `npm run security` | Procura tokens e chaves no código e nos testes do frontend |
| `npm run test:coverage` | Inicia o Vite na porta `5174` e mede a cobertura dos fluxos da interface com respostas simuladas |
| `npm run test:integration` | Usa o app do Docker em `APP_ORIGIN` e testa login, colaboração e persistência no navegador com a API e o banco reais |

A cobertura mínima é **80%** em linhas, instruções, funções e ramificações. O relatório HTML é gerado em `frontend/coverage/lcov-report/index.html`. O teste com a API real requer `.env.nest`, os serviços rodando e a conta demo preparada. [Configuração da cobertura](frontend/.nycrc.json) · [Testes da API real no navegador](frontend/cypress/integration/persistencia.cy.js)

### GitHub Actions

O CI roda em pull requests e em envios para `main` e `master`. O job de frontend compila o app, verifica segredos e roda Cypress com cobertura. O job de backend sobe o ambiente Docker, aplica migrações, roda a suíte da API e testa a colaboração no navegador. [Workflow do CI](.github/workflows/ci.yml) · [Execução da versão publicada na `main`](https://github.com/Ze-0-1/lista-facil/actions/runs/46478178764)

| Métrica do frontend | Resultado nessa execução |
| --- | ---: |
| Linhas | 94,69% |
| Instruções | 91,82% |
| Funções | 94,04% |
| Ramificações | 89,03% |

Nessa execução, os 12 testes Cypress com API simulada, os dois com a API real e os dois testes da API passaram. Após a publicação, o endereço HTTPS também foi validado com duas contas temporárias, desde o cadastro até a confirmação de uma tarefa concluída em uma nova sessão.

## API REST

Para explorar as rotas, abra o Swagger no ambiente local. Os corpos são JSON e os IDs são UUIDs. As rotas privadas exigem a sessão, e as escritas também exigem CSRF. [Swagger local](http://127.0.0.1:5173/api/docs/) · [Contrato completo, campos e códigos de erro](docs/api.md)

| Área | Rotas principais |
| --- | --- |
| Sessão | `GET /api/csrf`, `POST /api/auth/cadastro`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` |
| Projetos | `GET /api/projetos`, `POST /api/projetos` |
| Membros | `GET /api/projetos/:projetoId/membros`, `POST /api/projetos/:projetoId/membros` |
| Tarefas | `GET /api/projetos/:projetoId/tarefas`, `POST /api/projetos/:projetoId/tarefas`, `PATCH /api/tarefas/:id`, `DELETE /api/tarefas/:id` |
| Diagnóstico | `GET /health` retorna `200` quando a API consegue consultar o banco ou `503` se a consulta falhar |

A situação é `pendente`, `em_andamento` ou `concluida`. A prioridade é `baixa`, `media` ou `alta`. Envie prazos no formato `AAAA-MM-DD`. No `PATCH`, enviar `null` para `prazo` ou `responsavelId` limpa o valor.

## Publicação com Render e Supabase

A instância atual publica a branch `main`. O Blueprint define um Web Service Docker no plano **Free** e usa `/health` para liberar o tráfego quando a API consegue consultar o banco. O endereço HTTPS `onrender.com` é fornecido pelo Render. [Configuração do Blueprint](render.yaml) · [Guia de publicação do projeto](docs/deploy.md)

### 1. Preparar o Supabase

- Crie um projeto PostgreSQL. No painel, desative **Data API**, pois a aplicação usa a API do NestJS. Em **Connect**, selecione **Session pooler**, porta `5432`, para a conexão IPv4 usada nesta implantação. Use o host mostrado no painel do projeto. [Prisma no Supabase](https://supabase.com/docs/guides/database/prisma) · [Conexões PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres)
- Baixe o certificado da autoridade do Supabase em **Database Settings → SSL Configuration**. Guarde-o localmente, por exemplo como `.env.supabase-ca.crt`, na raiz do repositório. [TLS no Supabase](https://supabase.com/docs/guides/platform/ssl-enforcement)
- Use uma credencial de migração para criar ou alterar tabelas pelo Prisma. Prepare uma credencial separada para execução no Render, com acesso ao schema `public` e às operações que o app usa em suas tabelas. Na versão atual, o app usa leitura e inserção em usuários, projetos e participações e operações de leitura, inserção, alteração e exclusão em tarefas.

### 2. Aplicar as migrações

Na raiz do repositório, configure `MIGRATION_DATABASE_URL` em um arquivo local `.env.deploy`. O modelo abaixo usa o caminho do certificado dentro do contêiner. Substitua os campos entre `< >` pelos valores do seu projeto e retire os delimitadores. Se a senha contiver caracteres reservados de URL, use a codificação percentual.

```dotenv
MIGRATION_DATABASE_URL=postgresql://<USUARIO_MIGRACAO>.<PROJECT_REF>:<SENHA>@<HOST_POOLER>:5432/postgres?sslmode=require&sslaccept=strict&sslcert=/tmp/supabase-ca.crt
```

```powershell
$certPath = (Resolve-Path -LiteralPath '.env.supabase-ca.crt').Path
docker build -f Dockerfile.deploy -t lista-facil:deploy .
docker run --rm --env-file .env.deploy --mount "type=bind,source=$certPath,target=/tmp/supabase-ca.crt,readonly" lista-facil:deploy npm run db:migrate
```

Aplique as migrações versionadas antes de publicar uma versão que dependa delas. O arquivo `.env.deploy` fica fora do Git.

### 3. Configurar o Render

1. No Render, abra **New → Blueprint**, conecte o repositório e selecione a branch `main`. O arquivo `render.yaml` configura a imagem, o plano e a rota de saúde. [Deploy por Blueprint](https://render.com/docs/infrastructure-as-code)
2. Preencha o campo **DATABASE_URL** com a URL da conta de execução, usando `sslmode=verify-full` e `sslrootcert=/etc/secrets/supabase-ca.crt`. Use o mesmo host e a mesma porta do **Session pooler**. O Blueprint gera `JWT_SECRET` e `CSRF_SECRET` e configura `TRUST_PROXY=1`. O NestJS lê `PORT` e `RENDER_EXTERNAL_URL` automaticamente.
3. Depois de criar o serviço, abra **Environment → Secret Files**. Adicione o arquivo com o nome exato `supabase-ca.crt`, cole o conteúdo completo do certificado e use **Save and deploy**. O arquivo ficará disponível em `/etc/secrets/supabase-ca.crt` no contêiner. [Arquivos do serviço no Render](https://render.com/docs/configure-environment-variables#secret-files)
4. Em **Events**, acompanhe a tentativa que usa a configuração atualizada até **Live**. Abra o site em HTTPS e verifique se `/health` retorna `{"status":"ok"}`. Repita o roteiro de demonstração pela interface publicada.

## Solução de problemas

| Sintoma | O que conferir |
| --- | --- |
| Docker não consegue se conectar ao servidor | Abra o Docker Desktop e espere o mecanismo Linux iniciar. Depois repita o `docker compose up` |
| PowerShell informa que `node` não foi reconhecido | Rode os testes da API pelo contêiner com os dois comandos Docker acima. Para Cypress local, instale a versão de Node.js indicada nos pré-requisitos |
| Porta local em uso ou erro de verificação de segurança | Mantenha `APP_PORT`, `APP_ORIGIN` e o endereço digitado no navegador consistentes. `localhost` e `127.0.0.1` são origens diferentes |
| E-mail ou senha demo inválidos | Confira `DEMO_PASSWORD` no arquivo local e rode o seed novamente. Para o site publicado, use uma conta cadastrada nele |
| O botão de adicionar membro fica indisponível | Confira se a conta selecionada é dona do projeto e se a lista de membros e tarefas terminou de carregar |
| A primeira abertura pública mostra **Service waking up** | Aguarde a instância gratuita iniciar e confira os eventos do serviço se a tela persistir |
| O Render aguarda `/health` | Confira se a migração foi aplicada, se `DATABASE_URL` usa a conta de execução e se o deploy em andamento recebeu o arquivo `supabase-ca.crt` |
| O banco publicado está pausado | Abra o projeto no Supabase e reative-o pelo painel antes de tentar de novo |

[Diagnóstico de deploys no Render](https://render.com/docs/troubleshooting-deploys) · [Pausa de projetos gratuitos no Supabase](https://supabase.com/docs/guides/platform/free-project-pausing)

## Estrutura do repositório

| Caminho | Responsabilidade |
| --- | --- |
| [`frontend/src/`](frontend/src/) | Autenticação, dashboard, tarefas, integração HTTP e estilos |
| [`frontend/cypress/`](frontend/cypress/) | Testes Cypress com API simulada e com API real |
| [`backend/src/`](backend/src/) | Inicialização da API, autenticação, projetos, tarefas e acesso ao banco |
| [`backend/prisma/`](backend/prisma/) | Schema e migrações do Prisma |
| [`backend/test/`](backend/test/) | Testes de integração HTTP do backend |
| [`docs/`](docs/) | Contrato da API e guia de publicação |
| [`compose.yaml`](compose.yaml) | Serviços e volume do ambiente local |
| [`Dockerfile.deploy`](Dockerfile.deploy) e [`render.yaml`](render.yaml) | Build da imagem publicada e configuração do Render |

## Colaborar no código

Atualize sua `main` local e crie uma branch para a alteração.

```powershell
git switch main
git pull --ff-only origin main
git switch -c feat/minha-alteracao
```

Faça a mudança, rode os testes relacionados e crie um commit com os arquivos alterados. No primeiro envio dessa branch ao GitHub, use `git push -u origin feat/minha-alteracao` e abra um pull request para `main`. Se alterar endpoints, alinhe os DTOs, o Swagger, o contrato da API e os testes da interface. Antes do merge, confira o CI e revise a mudança com a dupla. [Orientações do backend](backend/AGENTS.md) · [Contrato da API](docs/api.md)

## Escopo da versão atual

A versão publicada cobre cadastro, sessão e gestão de tarefas em equipe. O título da aba ainda exibe **Nexo**, o nome do dashboard original. O cadastro com e-mail inicia a sessão imediatamente. Confirmação por e-mail e recuperação de senha ficam para uma evolução futura.
