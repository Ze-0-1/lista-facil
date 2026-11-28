---
name: frontend-security-no-secrets
description: >-
  Regras estritas de segurança para impedir armazenamento de tokens, chaves de
  API, senhas ou segredos no código frontend, testes Cypress ou repositório Git.
  Use esta skill ao configurar variáveis de ambiente, autenticação, chamadas HTTP,
  mocks de teste ou revisar arquivos em frontend/.
---

# Segurança Frontend: Zero Tokens e Chaves de API no Código

Código frontend é entregue integralmente ao navegador do usuário. **Qualquer valor
embutido no bundle JavaScript é público.** É terminantemente proibido guardar
tokens, chaves de API, segredos ou credenciais no código-fonte ou no Git.

## Proibições Absolutas

1. **Nunca armazene no código-fonte** (`src/`, `public/`, `cypress/`, `vite.config.*`, `index.html`):
   - Chaves de API privadas (ex.: `sk-...`, `AIza...`, `ghp_...`, `xoxb-...`, chaves AWS, Firebase admin, Stripe secret).
   - Tokens JWT estáticos, `Bearer` tokens hardcoded, senhas ou segredos de cliente (`CLIENT_SECRET`).
   - Strings de autorização fixas em headers `fetch`/`axios` ou em `cy.intercept()`.
2. **Nunca exponha segredos via `VITE_*` (ou `REACT_APP_*`)**:
   - Variáveis prefixadas com `VITE_` são injetadas no bundle cliente em tempo de build.
   - Use `VITE_*` **apenas** para URLs ou configurações públicas não sensíveis (ex.: `VITE_API_BASE_URL`).
   - Integrações que exijam API Keys privadas devem passar obrigatoriamente pelo `backend/` (proxy autenticado).
3. **Nunca commite arquivos de segredos**:
   - `.env`, `.env.local`, `.env.*.local` e `cypress.env.json` devem estar no `.gitignore`.
   - Mantenha apenas `.env.example` versionado com placeholders vazios ou fictícios (ex.: `VITE_API_BASE_URL=http://localhost:3000`).

## Padrão Seguro de Autenticação e Testes

- **Sessão/Autenticação**: prefira cookies `HttpOnly`, `Secure` e `SameSite` gerenciados pelo backend (`credentials: 'include'`), ou fluxo OAuth2/PKCE sem `client_secret` no cliente. Nunca grave tokens de acesso fixos no código.
- **Testes Cypress**: utilize `cy.intercept()` com respostas simuladas e tokens sintéticos de teste claramente fictícios apenas quando o protocolo exigir formato JWT em runtime — nunca credenciais reais ou chaves de serviços externos. Se precisar de variáveis locais no Cypress, use `cypress.env.json` (gitignored).

## Verificação Obrigatória Antes de Finalizar

Execute o script de auditoria antes de concluir qualquer entrega no `frontend/`:

```bash
# Node.js (multiplataforma)
node .agents/skills/frontend-security-no-secrets/scripts/check-no-secrets.mjs frontend

# Ou PowerShell (Windows)
powershell -ExecutionPolicy Bypass -File .agents/skills/frontend-security-no-secrets/scripts/check-no-secrets.ps1 -TargetDir frontend
```

Confirme também:
- [ ] `.gitignore` bloqueia `.env`, `.env.*` (exceto `.env.example`) e `cypress.env.json`.
- [ ] Nenhuma chave, senha ou token real aparece em `git diff` ou `git status`.
