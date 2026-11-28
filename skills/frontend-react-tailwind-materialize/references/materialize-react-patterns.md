# Padrões Materialize CSS + React (Com Cleanup Seguro)

## Regra Geral

Componentes JavaScript do Materialize (`M.Modal`, `M.Sidenav`, `M.Dropdown`,
`M.FormSelect`, `M.Tabs`, `M.Collapsible`, `M.Tooltip`) manipulam o DOM
diretamente. Para evitar vazamento de memória e duplicação de listeners (especialmente
em `React.StrictMode`), **sempre**:

1. Guarde o elemento DOM em `useRef`.
2. Inicialize a instância dentro de `useEffect`.
3. Chame `instance.destroy()` na função de limpeza do `useEffect`.

## Exemplo: `MaterializeModal.jsx`

```jsx
import { useEffect, useRef } from 'react';
import M from 'materialize-css';

export function MaterializeModal({
  id,
  title,
  isOpen,
  onClose,
  children,
  footer,
}) {
  const modalRef = useRef(null);
  const instanceRef = useRef(null);

  useEffect(() => {
    const el = modalRef.current;
    if (!el) return undefined;

    instanceRef.current = M.Modal.init(el, {
      dismissible: true,
      onCloseEnd: () => {
        if (onClose) onClose();
      },
    });

    return () => {
      instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [onClose]);

  useEffect(() => {
    const instance = instanceRef.current;
    if (!instance) return;
    if (isOpen) {
      instance.open();
    } else {
      instance.close();
    }
  }, [isOpen]);

  return (
    <div
      id={id}
      ref={modalRef}
      className="modal bg-white text-[#1F1624] rounded-xl max-w-lg w-[92%] sm:w-full"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
    >
      <div className="modal-content p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 border-b border-[#E5DCE8] pb-3 mb-4">
          <h2 id={`${id}-title`} className="text-lg sm:text-xl font-semibold text-[#43054E] m-0">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg text-[#43054E] hover:bg-[#F8F5F9]"
          >
            ✕
          </button>
        </div>
        <div>{children}</div>
      </div>
      {footer ? (
        <div className="modal-footer bg-white border-t border-[#E5DCE8] px-5 py-3 flex justify-end gap-2">
          {footer}
        </div>
      ) : null}
    </div>
  );
}
```

## Exemplo: `MaterializeSidenav.jsx` (Mobile-First Navigation)

```jsx
import { useEffect, useRef } from 'react';
import M from 'materialize-css';

export function MaterializeNavbar({ brand, links }) {
  const sidenavRef = useRef(null);

  useEffect(() => {
    const el = sidenavRef.current;
    if (!el) return undefined;
    const instance = M.Sidenav.init(el, { edge: 'left' });
    return () => instance.destroy();
  }, []);

  return (
    <header>
      <nav className="bg-[#43054E] text-white shadow-sm" aria-label="Navegação principal">
        <div className="nav-wrapper max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <button
            type="button"
            data-target="mobile-sidenav"
            className="sidenav-trigger lg:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center text-white"
            aria-label="Abrir menu"
            aria-controls="mobile-sidenav"
          >
            <span aria-hidden="true">☰</span>
          </button>

          <a href="/" className="text-lg sm:text-xl font-bold text-white tracking-tight">
            {brand}
          </a>

          <ul className="hidden lg:flex items-center gap-4">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="px-3 py-2 rounded-md text-white hover:bg-[#5A0B68] transition-colors"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <ul
        id="mobile-sidenav"
        ref={sidenavRef}
        className="sidenav bg-white text-[#1F1624]"
        aria-label="Menu móvel"
      >
        <li className="bg-[#43054E] text-white px-4 py-4 font-bold">{brand}</li>
        {links.map((link) => (
          <li key={link.href}>
            <a
              href={link.href}
              className="sidenav-close text-[#43054E] font-medium min-h-[44px] flex items-center"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </header>
  );
}
```

## Conflitos Comuns Tailwind vs. Materialize

1. **`.container`**: tanto Materialize quanto Tailwind definem `.container`. Prefira usar classes explícitas de largura do Tailwind (`max-w-7xl mx-auto px-4`) ou evite `.container` do Materialize.
2. **`.hidden`**: no Materialize antigo ou utilitários legados, `.hide` pode conflitar; use `hidden` do Tailwind para visibilidade responsiva (`hidden lg:flex`).
3. **Reset de `button` e `input`**: estilize botões Materialize com `.btn` + classes Tailwind apenas para espaçamento/tamanho (`min-h-[44px] px-5`), mantendo o fundo `#43054E` e texto `#FFFFFF`.
