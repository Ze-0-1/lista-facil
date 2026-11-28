# Tokens de Design e Identidade Visual

## Paleta Oficial

| Papel | Hex | Uso Recomendado | Contraste |
| :--- | :--- | :--- | :--- |
| **Cor Principal** | `#FFFFFF` | Fundo da aplicação (`body`), cards, modais, drawer, texto sobre `#43054E` | Base |
| **Cor Secundária** | `#43054E` | Navbar/Header, botões primários, badges de destaque, bordas ativas, foco, rodapé | ~15.3:1 sobre `#FFFFFF` |
| **Variação Secundária Hover** | `#5A0B68` | Estado `:hover` / `:focus` de elementos `#43054E` | ~11.8:1 sobre `#FFFFFF` |
| **Superfície Sutil** | `#F8F5F9` | Fundos alternados de tabela, hover leve em itens brancos | Mantém base clara |
| **Texto Principal (sobre branco)** | `#1F1624` | Corpo de texto, títulos em fundo `#FFFFFF` | >14:1 |
| **Borda Neutra** | `#E5DCE8` | Divisores, bordas de inputs e cards em fundo `#FFFFFF` | Sutil, acessível |

## Variáveis CSS e Sobrescrita do Materialize (`src/styles/theme.css`)

Importe o CSS do Materialize antes do Tailwind/tema customizado:

```css
/* 1. Materialize base */
@import "materialize-css/dist/css/materialize.min.css";

/* 2. Tailwind */
@import "tailwindcss";

:root {
  --brand-primary: #ffffff;
  --brand-secondary: #43054e;
  --brand-secondary-hover: #5a0b68;
  --brand-surface-subtle: #f8f5f9;
  --brand-text: #1f1624;
  --brand-border: #e5dce8;
}

body {
  background-color: var(--brand-primary);
  color: var(--brand-text);
  margin: 0;
  min-height: 100vh;
}

/* Sobrescrita obrigatória de cores padrão do Materialize */
nav,
.btn,
.btn-large,
.btn-small,
.sidenav .subheader-brand {
  background-color: var(--brand-secondary);
  color: var(--brand-primary);
}

.btn:hover,
.btn-large:hover,
.btn-small:hover,
.btn:focus,
.btn-large:focus {
  background-color: var(--brand-secondary-hover);
}

.input-field input:focus + label,
.input-field textarea:focus + label {
  color: var(--brand-secondary) !important;
}

.input-field input:focus,
.input-field textarea:focus {
  border-bottom: 1px solid var(--brand-secondary) !important;
  box-shadow: 0 1px 0 0 var(--brand-secondary) !important;
}

.tabs .indicator {
  background-color: var(--brand-secondary);
}

.tabs .tab a {
  color: var(--brand-secondary);
}

/* Foco visível acessível consistente */
:focus-visible {
  outline: 3px solid var(--brand-secondary);
  outline-offset: 2px;
}
```

## Configuração no Tailwind

Se usar Tailwind v4 (`@theme`) ou `tailwind.config.js`:

```css
/* Tailwind v4 */
@theme {
  --color-brand-white: #ffffff;
  --color-brand-purple: #43054e;
  --color-brand-purple-hover: #5a0b68;
  --color-brand-surface: #f8f5f9;
}
```

Uso recomendado em JSX:
- Superfície principal: `bg-brand-white text-[#1F1624]`
- Cabeçalho/CTA: `bg-brand-purple text-brand-white hover:bg-brand-purple-hover`
- Card Materialize + Tailwind: `card bg-white border border-[#E5DCE8] rounded-xl shadow-sm`
