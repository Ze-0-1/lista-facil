# Checklist WCAG 2.1 AA para React + Materialize + Tailwind

## 1. Skip Link Padrão

```jsx
<a
  href="#main-content"
  className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-3 focus:rounded-lg focus:bg-[#43054E] focus:text-white focus:font-semibold"
>
  Pular para o conteúdo principal
</a>
```

## 2. Campo de Formulário Materialize Acessível

```jsx
export function AccessibleInput({ id, label, error, required = false, ...props }) {
  const errorId = `${id}-error`;

  return (
    <div className="input-field mb-4">
      <input
        id={id}
        aria-required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="min-h-[44px] text-[#1F1624]"
        {...props}
      />
      <label htmlFor={id} className="text-[#43054E]">
        {label}
        {required ? <span aria-hidden="true"> *</span> : null}
      </label>
      {error ? (
        <span id={errorId} role="alert" className="block mt-1 text-sm font-medium text-[#8B0000]">
          {error}
        </span>
      ) : null}
    </div>
  );
}
```

## 3. Regiões Vivas (Toasts e Feedback Dinâmico)

Ao usar `M.toast(...)` do Materialize ou notificações React:
- Garanta um container `<div aria-live="polite" className="sr-only">` sincronizado
  para leitores de tela, pois toasts efêmeros podem desaparecer antes da leitura.

## 4. Redução de Movimento (`theme.css`)

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```
