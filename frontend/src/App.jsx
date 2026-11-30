import { useCallback, useEffect, useState } from 'react';
import { request, write } from './api.js';
import Dashboard from './Dashboard.jsx';

function Login({ onLogin, expired }) {
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      onLogin(await write(registering ? '/auth/cadastro' : '/auth/login', 'POST', Object.fromEntries(data)));
    } catch (failure) {
      setError(failure);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-4 mt-0 text-3xl font-bold text-[#43054E]">{registering ? 'Criar conta no Lista Fácil' : 'Entrar no Lista Fácil'}</h1>
      {expired && <p role="status">Sua sessão expirou. Entre novamente para continuar.</p>}
      <form onSubmit={submit} className="rounded-2xl border border-[#E5DCE8] p-5">
        {registering && <>
          <label htmlFor="nome">Nome</label>
          <input id="nome" name="nome" autoComplete="name" required maxLength={100} />
        </>}
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="username" required maxLength={254} />
        <label htmlFor="senha">Senha</label>
        <input id="senha" name="senha" type="password" autoComplete={registering ? 'new-password' : 'current-password'} required minLength={registering ? 12 : 1} maxLength={128} />
        {registering && <p>Use pelo menos 12 caracteres.</p>}
        {error && <p role="alert" className="mt-2 text-[#8B2F1E]">{error.message}</p>}
        {error?.campos && Object.entries(error.campos).map(([field, messages]) => (
          <p key={field} className="text-[#8B2F1E]">{messages.join(' ')}</p>
        ))}
        <button type="submit" className="brand-purple rounded-xl px-5 font-semibold" disabled={busy}>
          {busy ? 'Aguarde…' : registering ? 'Cadastrar' : 'Entrar'}
        </button>
        <button type="button" className="ml-2 rounded-xl px-4 text-[#43054E]" disabled={busy} onClick={() => {
          setRegistering(!registering);
          setError(null);
        }}>{registering ? 'Voltar ao login' : 'Criar conta'}</button>
      </form>
    </main>
  );
}

export default function App() {
  const [user, setUser] = useState(undefined);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [expired, setExpired] = useState(false);
  const [warning, setWarning] = useState(false);
  const [draft, setDraft] = useState(null);
  const expire = useCallback(() => {
    setExpired(true);
    setUser(null);
  }, []);
  const logout = useCallback(() => {
    setDraft(null);
    setExpired(false);
    setUser(null);
  }, []);

  function login(next) {
    setDraft((current) => current?.usuarioId === next.id ? current : null);
    setExpired(false);
    setWarning(false);
    setUser(next);
  }

  useEffect(() => {
    const controller = new AbortController();
    request('/auth/me', { signal: controller.signal }).then(setUser).catch((failure) => {
      if (controller.signal.aborted) return;
      if (failure.status === 401) setUser(null);
      else setError(failure.message);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!user) return;
    const remaining = Date.parse(user.expiraEm) - Date.now();
    const notice = setTimeout(() => setWarning(true), Math.max(0, remaining - 60_000));
    const timeout = setTimeout(expire, Math.max(0, remaining));
    return () => { clearTimeout(notice); clearTimeout(timeout); };
  }, [user, expire]);

  if (error) return <main className="p-6">
    <p role="alert">{error}</p>
    <button type="button" className="brand-purple rounded-lg px-4" onClick={() => {
      setError('');
      setAttempt((current) => current + 1);
    }}>Tentar novamente</button>
  </main>;
  if (user === undefined) return <main className="p-6"><p role="status">Verificando acesso…</p></main>;
  if (!user) return <Login onLogin={login} expired={expired} />;
  return <Dashboard
    user={user} onLogout={logout} onExpired={expire} warning={warning}
    draft={draft?.usuarioId === user.id ? draft : null} onDraftChange={setDraft}
  />;
}
