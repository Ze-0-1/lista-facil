# Arquitetura do Lista Fácil

Proposta colaborativa baseada no Documento de Arquitetura do Sistema Web Lista Fácil, versão 1.0 de 28/10/2026, e na discussão posterior da dupla. O documento original previa uso individual em loopback, páginas Flask/Jinja2 e SQLite. A proposta atual usa React para a interface, concentra regras e autenticação em uma aplicação Django com API JSON e persiste os dados em PostgreSQL.

## Escopo da primeira versão

O Lista Fácil evolui de uma lista pessoal para um gerenciador de tarefas por projeto. Cada pessoa usa sua própria conta. O dono do projeto gerencia os participantes, e os membros acessam as tarefas do projeto. A primeira versão prevê responsável, prazo, prioridade e filtros por situação, responsável e atraso.

| Entidade | Relação |
| --- | --- |
| Usuário | Conta usada para acessar os projetos. |
| Projeto | Reúne participantes e tarefas. |
| Participação | Vincula usuário e projeto com o papel de dono ou membro. Um usuário tem uma única participação por projeto. |
| Tarefa | Pertence a um projeto. Quando há responsável, ele deve participar desse projeto. |

O backend verifica a participação a cada leitura ou alteração de tarefas, mesmo quando a rota recebe apenas o ID da tarefa. A gestão de participantes cabe ao dono.

## Regras de tarefas herdadas da versão original

- Cadastrar, listar, editar, excluir com confirmação, concluir e reabrir tarefas. Filtrar por todas, pendentes ou concluídas.
- Remover espaços nas extremidades do título e validar de 1 a 100 caracteres. Títulos podem se repetir. A descrição é opcional e aceita até 500 caracteres.
- O prazo é opcional e, quando informado, deve ser uma data válida. Prazo vencido não altera automaticamente a situação da tarefa.
- Toda tarefa nasce pendente e recebe data de criação no servidor. A lista começa pelas tarefas mais recentes.

## Tecnologias

| Camada | Proposta |
| --- | --- |
| Frontend | React, TypeScript e Vite, com Tailwind CSS para layout mobile-first e Materialize para o painel de tarefas e os controles de seleção. |
| Backend | Django para autenticação, modelos e migrações. Django REST Framework para a API JSON, com sessões, proteção CSRF e verificações de acesso por projeto. |
| Banco | PostgreSQL em desenvolvimento e demonstração, com driver Psycopg e armazenamento persistente. |
| Testes | Cypress com cobertura mínima de 80% de linhas, instruções, funções e ramificações em `frontend/src/`. Axe e testes de teclado e reflow a 320 px. Testes no backend para persistência e autorização quando as rotas de tarefas estiverem prontas. |
| Infraestrutura | Docker Compose, com Vite em desenvolvimento e Nginx no perfil `demo`. Ambos encaminham `/api` e `/health` ao Django na mesma origem. O ambiente de avaliação do WAF ainda precisa ser confirmado. |

## Identidade visual e acessibilidade

A interface do Lista Fácil usa o roxo `#43054e`, magenta e superfícies claras a partir das referências do [CEUB](https://www.uniceub.br/). O alvo de acessibilidade é WCAG 2.2 AA. A tela usa marcação semântica, link para saltar ao conteúdo, foco visível, rótulos e texto para indicar a situação das tarefas. Os testes automáticos cobrem parte dos critérios. A revisão manual com tecnologias assistivas complementa essa verificação.

## Segurança e operação

- Validar os dados no backend e usar o ORM e as migrações do Django. Proteger o login e as requisições de escrita contra CSRF. Manter `DJANGO_SECRET_KEY`, arquivos `.env` e backups fora do Git. Desativar a depuração na demonstração e evitar dados de tarefas, segredos e rastros de erro em respostas públicas e logs.
- Manter a API na mesma origem da interface. O Nginx aplica `Cross-Origin-Resource-Policy: same-origin` e CSP com recursos locais. CORS permanece fechado. Se houver HTTPS na demonstração remota, habilitar cookies seguros e ajustar as origens confiáveis no Django com base no endereço de implantação.
- Chaves de API para futuras integrações serão guardadas no backend e injetadas por configuração do servidor. O navegador usa sessão e CSRF. A integração que consumirá a chave ainda precisa ser definida.
- Usar bancos separados no desenvolvimento, nos testes e na demonstração. Usar dados fictícios na demonstração. Se houver acesso pela rede, configurar HTTPS e revisar as origens permitidas e as regras de acesso antes de disponibilizar.
- `GET /health` executa uma consulta simples. Retorna `200` se o banco estiver acessível e `503` se estiver indisponível, sem expor detalhes internos.
- Na demonstração, fazer backup lógico do PostgreSQL com `pg_dump` ao fim de cada dia de uso e antes de migrações. Guardar as sete cópias diárias mais recentes, com pelo menos uma em outra unidade. Testar a restauração em ambiente separado antes da entrega. As metas originais de até um dia de perda de dados e duas horas de recuperação dependem desse teste e da rotina de cópias.

A meta original de até dois segundos para operações básicas com até mil tarefas era para uso individual local. O desempenho e a concorrência entre usuários precisam ser medidos no cenário colaborativo antes de fixar metas para ele.

## Primeiro marco da dupla

1. Criar dados de demonstração com um usuário membro, um projeto e uma tarefa pendente.
2. No frontend, montar a lista mobile-first usando respostas simuladas do [contrato da API](api.md). Cobrir carregamento, lista vazia e erro ao atualizar a tarefa.
3. No backend, implementar a listagem e a conclusão da tarefa, com autenticação, validação de situação e controle de acesso ao projeto.
4. Substituir as respostas simuladas pela API real e verificar no Cypress que a tarefa continua concluída após recarregar a página. No backend, verificar também que um usuário externo ao projeto não consegue listar ou modificar as tarefas.

Henr-chavl lidera a interface, as respostas simuladas e o Cypress. Ze-0-1 lidera os modelos, as migrações, a API e os testes do backend. A dupla revisa alterações no contrato e integra o fluxo na `main` por pull request.
