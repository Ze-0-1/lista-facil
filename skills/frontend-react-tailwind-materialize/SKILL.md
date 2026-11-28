---
name: frontend-react-tailwind-materialize
description: >-
  Guia de desenvolvimento frontend em React com Tailwind CSS e componentes do
  Materialize CSS usando abordagem mobile-first e identidade visual branco
  (#FFFFFF) como cor principal e #43054E como cor secundária. Use esta skill ao
  criar, estruturar ou estilizar páginas, layouts ou componentes em frontend/.
---

# Frontend React + Tailwind CSS + Materialize (Mobile-First)

Esta skill define os padrões obrigatórios de arquitetura, responsividade,
identidade visual e integração entre **React**, **Tailwind CSS** e **Materialize CSS**
no diretório `frontend/`.

## Regras Obrigatórias

1. **Mobile-First sempre**: escreva estilos base para telas pequenas (`320px–639px`)
   e evolua progressivamente com prefixos `sm:`, `md:`, `lg:`, `xl:`. Nunca crie
   layouts que dependam de desktop para depois "encolher".
2. **Identidade Visual Estrita**:
   - **Cor principal**: Branco (`#FFFFFF`) para fundo global, superfícies de cards,
     containers, áreas de leitura e texto sobre fundos escuros.
   - **Cor secundária**: Roxo escuro (`#43054E`) para barra de navegação/cabeçalho,
     ações principais, destaques, bordas ativas, indicadores de foco e detalhes de
     marca (com texto `#FFFFFF`, garantindo contraste WCAG AAA ~15.3:1).
   - Consulte [tokens de design](./references/design-tokens.md) para variáveis CSS,
     configuração do Tailwind e sobrescritas do Materialize.
3. **Integração Segura Tailwind + Materialize**:
   - Use **Tailwind CSS** para layout (Flex/Grid), espaçamento, tipografia,
     responsividade mobile-first e utilitários.
   - Use **componentes do Materialize** (ex.: `Navbar`/`Sidenav`, `Modal`, `Card`,
     `Collapsible`, `Dropdown`, `Tabs`, `Select`, `Toast`, botões `.btn`, campos
     `.input-field`) envolvidos em componentes React dedicados.
   - Nunca dependa apenas de `M.AutoInit()` global sem cleanup: inicialize cada
     widget via `useRef` + `useEffect` e destrua a instância no retorno do efeito.
   - Sobrescreva obrigatoriamente as cores padrão do Materialize (`#26a69a` e
     `#ee6e73`) para `#43054E` e `#FFFFFF`.
   - Consulte [padrões Materialize + React](./references/materialize-react-patterns.md).
4. **Cooperação com outras skills de frontend**:
   - Todo componente criado deve seguir também `frontend-accessibility`,
     `frontend-cypress-testing` (cobertura Cypress obrigatória) e
     `frontend-security-no-secrets` (nenhum token ou chave no código).

## Fluxo de Trabalho ao Criar/Alterar UI

1. **Setup e CSS Cascade**:
   - Importe `materialize-css/dist/css/materialize.min.css` **antes** do CSS do
     Tailwind (ou isole em `@layer`) para que utilitários Tailwind tenham
     precedência quando necessário.
   - Defina os tokens `--color-primary: #FFFFFF` e `--color-secondary: #43054E`
     no CSS raiz e no tema do Tailwind (`brand-white`, `brand-purple`).
2. **Estrutura Mobile-First**:
   - Garanta `<meta name="viewport" content="width=device-width, initial-scale=1.0" />`
     no `index.html`.
   - Use container fluido com padding lateral (`px-4 sm:px-6 lg:px-8`) e evite
     larguras fixas em pixels ou overflow horizontal em `360px`.
   - Áreas clicáveis (botões, links de menu, inputs) devem ter no mínimo `44x44px`
     (`min-h-[44px] min-w-[44px]`).
   - Navegação móvel: utilize **Sidenav** do Materialize acessível por botão
     hambúrguer em telas pequenas (`lg:hidden`), exibindo links horizontais apenas
     em `lg:flex`.
3. **Wrappers React para Materialize**:
   - Crie wrappers reutilizáveis em `frontend/src/components/materialize/`
     (ex.: `MaterializeModal.jsx`, `MaterializeSidenav.jsx`, `MaterializeSelect.jsx`).
   - Passe props tipadas/validadas e sincronize estado React sem mutar o DOM fora
     do `ref` controlado.

## Checklist de Validação

- [ ] Visual validado em `375x667` (mobile) sem scroll horizontal (`scrollWidth <= innerWidth`).
- [ ] Fundo principal `#FFFFFF` e destaques/ações `#43054E` aplicados em toda a tela.
- [ ] Nenhuma cor padrão residual do Materialize (`#26a69a` teal / `#ee6e73` coral) visível.
- [ ] Todos os widgets Materialize inicializados via `useRef`/`useEffect` com `.destroy()` no cleanup.
- [ ] Build (`npm run build`) e testes Cypress passando sem erros no console.
