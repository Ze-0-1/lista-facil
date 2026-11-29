# Lista Fácil

Frontend do sistema colaborativo de gestão de equipes, projetos e tarefas.

## Frontend

O dashboard em `frontend/` usa React, Vite, Tailwind CSS e Materialize CSS com layout mobile-first. Ele já cobre:

- dashboard com indicadores, projetos e atividade recente;
- navegação responsiva com Sidenav;
- filtros e busca de tarefas;
- visualização em lista e Kanban com mudança de status;
- modal acessível para criação de tarefas;
- identidade visual branca e roxo `#43054E`;
- base de testes Cypress com checagem de acessibilidade.

Para executar localmente, instale Node.js 20+ e rode:

```bash
cd frontend
npm install
npm run dev
```

Validações disponíveis:

```bash
npm run build
npm run security
npm run test:e2e
```

## Pipeline

O workflow `.github/workflows/ci.yml` instala as dependências, gera o build, executa a auditoria de segredos e roda o Cypress em todo push para `main`/`master` e em pull requests.
