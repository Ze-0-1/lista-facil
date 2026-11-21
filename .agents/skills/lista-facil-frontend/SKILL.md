---
name: lista-facil-frontend
description: Implementa e revisa telas, componentes e testes do frontend do Lista Fácil conforme os requisitos acadêmicos de identidade visual inspirada no CEUB, acessibilidade, cobertura Cypress e segurança de navegador. Use para alterações de interface e integração React com a API do Lista Fácil.
---

# Frontend do Lista Fácil

- Comece por telas de 320 px e amplie o layout nos breakpoints do Tailwind. Use React, TypeScript e Vite. Aproveite os componentes Materialize já presentes e mantenha o CSS da biblioteca em sua camada. Use os tokens do projeto em vez de repetir estilos de marca.
- Use roxo `#43054e`, acentos magenta e superfícies claras como referências do CEUB. Mantenha o projeto visualmente identificável como Lista Fácil. Trate capturas do portal como referências visuais e mantenha dados pessoais e imagens do portal fora do código.
- Adote WCAG 2.2 AA como alvo. Priorize elementos nativos, rótulos visíveis, foco perceptível, link de salto, estados legíveis sem depender da cor e navegação por teclado. Preserve o foco quando um filtro remover a tarefa ativa. Verifique contraste, reflow a 320 px, axe e uso por teclado. Complemente com leitor de tela quando disponível.
- Trabalhe mock-first usando `docs/api.md`. Exercite interações e estados reais com Cypress. No diretório `frontend`, inicie `npm run dev:coverage` em um terminal e execute `npm run test:coverage` em outro. Preserve o mínimo de 80% global em linhas, instruções, funções e ramificações de `src/`, incluindo arquivos sem execução.
- Use URLs relativas para a API na mesma origem. Mantenha CORS fechado por padrão, CORP em `same-origin` e os cabeçalhos CSP da demonstração sem `unsafe-inline` ou `unsafe-eval`. Para escritas autenticadas, obtenha o token CSRF de `GET /api/csrf` e envie `X-CSRFToken` com a sessão do Django. Obtenha um novo token após o login.
- Guarde chaves de integrações apenas na configuração do servidor. Variáveis `VITE_*`, bundles e armazenamento do navegador são acessíveis ao cliente. Separe a validação de segurança, a cobertura e a revisão manual ao relatar os resultados.
