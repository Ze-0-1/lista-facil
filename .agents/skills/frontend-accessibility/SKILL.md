---
name: frontend-accessibility
description: >-
  Padrões obrigatórios de acessibilidade (WCAG 2.1 AA) para interfaces React
  mobile-first com Tailwind CSS e componentes Materialize CSS. Use esta skill
  ao implementar formulários, navegação, modais, botões, cards ou revisar
  acessibilidade, contraste e navegação por teclado no frontend.
---

# Acessibilidade no Frontend (WCAG 2.1 AA + Mobile-First)

Toda interface React com Tailwind e Materialize deve ser acessível por teclado,
leitores de tela e toque em dispositivos móveis, mantendo contraste adequado com
a paleta `#FFFFFF` (principal) e `#43054E` (secundária).

## Requisitos Obrigatórios

1. **HTML Semântico e Landmarks**:
   - Use `<header>`, `<nav>`, `<main id="main-content">`, `<section>`, `<footer>`
     e hierarquia sequencial de cabeçalhos (`<h1>` único por página, seguido de `<h2>`, `<h3>`).
   - Inclua link "Pular para o conteúdo principal" (`Skip to content`) visível
     ao receber foco por teclado (`sr-only focus:not-sr-only`).
2. **Navegação por Teclado e Gerenciamento de Foco**:
   - Todo elemento interativo deve ser alcançável via `Tab`/`Shift+Tab` e acionável
     com `Enter` ou `Espaço`.
   - Nunca remova `outline` sem substituir por `:focus-visible` de alto contraste
     (`outline: 3px solid #43054E; outline-offset: 2px;`).
   - Em componentes Materialize (`Modal`, `Sidenav`, `Dropdown`):
     - Garanta `role="dialog"` e `aria-modal="true"` em modais.
     - Retorne o foco ao botão gatilho ao fechar o modal/sidenav.
     - Suporte fechamento com a tecla `Escape`.
3. **Formulários e Erros Acessíveis (Materialize `.input-field` + React)**:
   - Todo `<input>`, `<select>` e `<textarea>` deve ter `<label htmlFor="...">`
     associado explicitamente (nunca use apenas `placeholder`).
   - Campos obrigatórios e inválidos devem expor `aria-required="true"`,
     `aria-invalid={Boolean(error)}` e `aria-describedby` apontando para a
     mensagem de erro (`role="alert"` ou `aria-live="polite"`).
   - Para `M.FormSelect`, prefira `<select>` nativo estilizado quando leitores
     de tela móveis precisarem de melhor suporte, ou garanta `aria-label` e
     sincronização de foco no wrapper Materialize.
4. **Alvos de Toque e Mobile-First**:
   - Botões, links de menu, ícones clicáveis e checkboxes devem ter área mínima
     de `44x44px` (`min-h-[44px] min-w-[44px]`) e espaçamento mínimo de `8px`
     entre alvos adjacentes.
   - Botões apenas com ícone devem ter `aria-label` descritivo e ícone marcado
     com `aria-hidden="true"`.
5. **Contraste e Movimento Reduzido**:
   - Texto escuro `#1F1624` sobre `#FFFFFF` e texto `#FFFFFF` sobre `#43054E`
     garantem contraste superior a `14:1` (acima do mínimo `4.5:1` AA).
   - Não transmita informações apenas por cor (acompanhe erros/sucessos com texto
     ou ícone acessível).
   - Respeite `prefers-reduced-motion: reduce` desativando animações excessivas
     (`motion-reduce:transition-none`).

## Checklist de Verificação Antes de Concluir

Consulte o [checklist WCAG detalhado](./references/wcag-checklist.md) e valide:
- [ ] Navegação completa da página usando apenas `Tab`, `Shift+Tab`, `Enter`, `Space` e `Esc`.
- [ ] Nenhum `<div onClick>` ou `<span onClick>` sem semântica de `<button>`/`<a>`.
- [ ] Todos os formulários possuem `<label>` associado e mensagens de erro com `aria-describedby`.
- [ ] Imagens informativas possuem `alt` descritivo; imagens decorativas usam `alt=""`.
- [ ] Testes Cypress incluem checagem automatizada de acessibilidade (`cypress-axe` ou asserções equivalentes).
