import { useEffect, useRef, useState } from 'react';
import * as M from '@materializecss/materialize';
import { request, write } from './api.js';

const status = { pendente: 'A fazer', em_andamento: 'Em andamento', concluida: 'Concluída' };
const priorities = { baixa: 'Baixa', media: 'Média', alta: 'Alta' };
const emptyTask = { id: null, titulo: '', descricao: '', prioridade: 'media', prazo: '', responsavelId: '' };

function TaskList({ tasks, busy, onChange, onEdit, onDelete, canDelete, stacked = false }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#E5DCE8]">
      {tasks.map((task) => (
        <article key={task.id} className={`grid gap-3 border-b border-[#E5DCE8] p-4 last:border-0 ${stacked ? '' : 'md:grid-cols-[minmax(0,1fr)_10rem_9rem] md:items-center'}`}>
          <div>
            <h3 className="m-0 break-words text-base font-bold">{task.titulo}</h3>
            <p className="m-0 text-sm text-[#6D6171]">{priorities[task.prioridade]} · {task.responsavel ?? 'Sem responsável'}</p>
            {task.descricao && <p className="mb-0 mt-1 break-words text-sm">{task.descricao}</p>}
          </div>
          {task.prazo ? <time dateTime={task.prazo}>Prazo {task.prazo.split('-').reverse().join('/')}</time> : <span>Sem prazo</span>}
          <div>
            <label className="sr-only" htmlFor={`status-${task.id}`}>Status de {task.titulo}</label>
            <select id={`status-${task.id}`} value={task.situacao} disabled={busy} onChange={(event) => onChange(task.id, event.target.value)} className="browser-default rounded-lg border border-[#A592A9] text-sm text-[#43054E]">
              {Object.entries(status).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} aria-label={`Editar ${task.titulo}`} className="px-2 text-[#43054E]" onClick={(event) => onEdit(task, event.currentTarget)}>Editar</button>
              {canDelete && <button type="button" disabled={busy} aria-label={`Excluir ${task.titulo}`} className="px-2 text-[#8B2F1E]" onClick={(event) => onDelete(task, event.currentTarget)}>Excluir</button>}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function ProjectTasks({ project, userId, onExpired, draft, onDraftChange }) {
  const modalRef = useRef(null);
  const deleteRef = useRef(null);
  const openButton = useRef(null);
  const opener = useRef(null);
  const [tasks, setTasks] = useState(null);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState(null);
  const [memberError, setMemberError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [filter, setFilter] = useState('todas');
  const [view, setView] = useState('lista');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [restoreFocus, setRestoreFocus] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const route = `/projetos/${project.id}/tarefas`;
  const memberRoute = `/projetos/${project.id}/membros`;
  const canManage = project.papel === 'dono';
  const fields = draft?.projetoId === project.id ? draft : emptyTask;
  const hasDraft = fields !== emptyTask;

  useEffect(() => {
    if (restoreFocus && !busy) {
      const target = opener.current?.isConnected ? opener.current : openButton.current;
      target?.focus();
      setRestoreFocus(false);
    }
  }, [busy, restoreFocus]);

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([request(route, options), request(memberRoute, options)]).then(([items, team]) => {
      if (controller.signal.aborted) return;
      setTasks(items);
      setMembers(team);
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    });
    return () => controller.abort();
  }, [route, memberRoute, onExpired, attempt]);

  function retry() {
    setError('');
    setTasks(null);
    setAttempt((current) => current + 1);
  }

  function openTask(task, button) {
    opener.current = button;
    setFormError(null);
    onDraftChange({
      ...emptyTask, ...task, usuarioId: userId, projetoId: project.id,
      prazo: task.prazo ?? '', responsavelId: task.responsavelId ?? '',
    });
    modalRef.current.showModal();
    modalRef.current.querySelector('input').focus();
  }

  function changeField(event) {
    const { name, value } = event.target;
    onDraftChange((current) => ({ ...current, [name]: value }));
  }

  async function moveTask(id, situacao) {
    setBusy(true);
    setError('');
    try {
      const updated = await write(`/tarefas/${id}`, 'PATCH', { situacao });
      setTasks((current) => current.map((task) => task.id === id ? updated : task));
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveTask(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      const saved = await write(fields.id ? `/tarefas/${fields.id}` : route, fields.id ? 'PATCH' : 'POST', {
        titulo: fields.titulo, descricao: fields.descricao, prioridade: fields.prioridade,
        prazo: fields.prazo || null, responsavelId: fields.responsavelId || null,
      });
      setTasks((current) => fields.id ? current.map((task) => task.id === saved.id ? saved : task) : [saved, ...current]);
      onDraftChange(null);
      modalRef.current.close();
      setFeedback(fields.id ? 'Tarefa atualizada.' : 'Tarefa criada.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setFormError(failure);
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(task, button) {
    opener.current = button;
    setPendingDelete(task);
    setFormError(null);
    deleteRef.current.showModal();
  }

  async function deleteTask(event) {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    try {
      await write(`/tarefas/${pendingDelete.id}`, 'DELETE');
      setTasks((current) => current.filter(({ id }) => id !== pendingDelete.id));
      deleteRef.current.close();
      setFeedback('Tarefa excluída.');
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setFormError(failure);
    } finally {
      setBusy(false);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMemberError('');
    try {
      const member = await write(memberRoute, 'POST', { usuarioId: new FormData(form).get('usuarioId') });
      setMembers((current) => [...current, member]);
      form.reset();
      setFeedback(`${member.nome} agora participa do projeto.`);
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setMemberError(failure.campos?.usuarioId?.[0] ?? failure.message);
    } finally {
      setBusy(false);
    }
  }

  const visible = tasks?.filter((task) =>
    (filter === 'todas' || task.situacao === filter)
    && task.titulo.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const titleError = formError?.campos?.titulo?.[0];
  const dateError = formError?.campos?.prazo?.[0];
  const assigneeError = formError?.campos?.responsavelId?.[0];
  const taskActions = { busy, onChange: moveTask, onEdit: openTask, onDelete: confirmDelete, canDelete: canManage };

  return (
    <section id="tarefas" aria-labelledby="tarefas-titulo">
      <details className="mb-5 rounded-xl border border-[#E5DCE8] p-4">
        <summary className="cursor-pointer font-semibold text-[#43054E]">Membros do projeto</summary>
        <ul>{members.map(({ id, nome, papel }) => <li key={id}>{nome} · {papel === 'dono' ? 'Dono' : 'Membro'}</li>)}</ul>
        {canManage && <form onSubmit={addMember}>
          <label htmlFor="codigo-membro">Código da conta do membro</label>
          <input id="codigo-membro" name="usuarioId" required maxLength={36} aria-invalid={!!memberError} aria-describedby={memberError ? 'erro-membro' : undefined} />
          {memberError && <p id="erro-membro" role="alert" className="text-[#8B2F1E]">{memberError}</p>}
          <button type="submit" disabled={busy || tasks === null} className="brand-purple rounded-lg px-4">Adicionar membro</button>
        </form>}
      </details>
      {feedback && <p role="status">{feedback}</p>}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id="tarefas-titulo" className="m-0 text-xl font-bold">Tarefas da equipe</h2>
        <button
          ref={openButton} type="button" className="brand-purple rounded-xl px-5 font-semibold"
          disabled={!tasks || busy} onClick={(event) => openTask(emptyTask, event.currentTarget)}
        >Nova tarefa</button>
      </div>
      {hasDraft && <button type="button" disabled={!tasks || busy} className="mb-2 px-2 text-[#43054E]" onClick={(event) => openTask(fields, event.currentTarget)}>Retomar rascunho</button>}
      <div className="mb-4 flex gap-2" role="group" aria-label="Escolher visualização">
        <button type="button" aria-pressed={view === 'lista'} onClick={() => setView('lista')} className="task-filter rounded-lg border border-[#A592A9] px-4">Lista</button>
        <button type="button" aria-pressed={view === 'kanban'} onClick={() => setView('kanban')} className="task-filter rounded-lg border border-[#A592A9] px-4">Kanban</button>
      </div>
      <label htmlFor="buscar-tarefa" className="sr-only">Pesquisar tarefas</label>
      <input id="buscar-tarefa" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar tarefas" />
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrar tarefas por status">
        {[['todas', 'Todas'], ...Object.entries(status)].map(([value, label]) => (
          <button key={value} type="button" onClick={() => setFilter(value)} aria-pressed={filter === value} className="task-filter rounded-full border border-[#A592A9] px-4 text-sm font-semibold">{label}</button>
        ))}
      </div>
      {error && <div className="my-3">
        <p role="alert" className="text-[#8B2F1E]">{error}</p>
        <button type="button" disabled={busy} className="rounded-lg border border-[#A592A9] px-4" onClick={retry}>Tentar novamente</button>
      </div>}
      {tasks === null && !error && <p role="status">Carregando tarefas…</p>}
      {visible?.length === 0 && <p role="status">Nenhuma tarefa encontrada.</p>}
      {visible?.length > 0 && (view === 'lista' ? (
        <TaskList tasks={visible} {...taskActions} />
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {Object.entries(status).map(([value, label]) => {
            const column = visible.filter((task) => task.situacao === value);
            return (
              <section key={value} aria-label={label} className="rounded-2xl bg-[#F8F5F9] p-3">
                <h3 className="mb-3 mt-0 text-base font-bold text-[#43054E]">{label} ({column.length})</h3>
                {column.length > 0 && <TaskList tasks={column} {...taskActions} stacked />}
              </section>
            );
          })}
        </div>
      ))}

      <dialog ref={modalRef} id="new-task-modal" className="modal max-w-lg" aria-labelledby="new-task-title" onClose={() => setRestoreFocus(true)}>
        <form onSubmit={saveTask}>
          <div className="modal-content">
            <h2 id="new-task-title" className="mb-4 mt-0 text-xl font-bold text-[#43054E]">{fields.id ? 'Editar tarefa' : 'Criar nova tarefa'}</h2>
            <label htmlFor="task-title">Nome da tarefa</label>
            <input id="task-title" name="titulo" value={fields.titulo} onChange={changeField} required maxLength={100} aria-invalid={!!titleError} aria-describedby={titleError ? 'task-title-error' : undefined} />
            {titleError && <p id="task-title-error" role="alert">{titleError}</p>}
            <label htmlFor="task-description">Descrição</label>
            <textarea id="task-description" name="descricao" value={fields.descricao} onChange={changeField} maxLength={500} rows={3} className="w-full rounded-lg border border-[#A592A9] p-2" />
            <label htmlFor="task-priority">Prioridade</label>
            <select id="task-priority" name="prioridade" value={fields.prioridade} onChange={changeField} className="browser-default">
              {Object.entries(priorities).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
            <label htmlFor="task-due">Prazo</label>
            <input id="task-due" name="prazo" type="date" value={fields.prazo} onChange={changeField} aria-invalid={!!dateError} aria-describedby={dateError ? 'task-due-error' : undefined} />
            {dateError && <p id="task-due-error" role="alert">{dateError}</p>}
            <label htmlFor="task-assignee">Responsável</label>
            <select id="task-assignee" name="responsavelId" value={fields.responsavelId} onChange={changeField} className="browser-default" aria-invalid={!!assigneeError} aria-describedby={assigneeError ? 'task-assignee-error' : undefined}>
              <option value="">Sem responsável</option>
              {members.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
            </select>
            {assigneeError && <p id="task-assignee-error" role="alert">{assigneeError}</p>}
            {formError && <p role="alert" className="text-[#8B2F1E]">{formError.message}</p>}
          </div>
          <div className="modal-footer flex justify-end gap-2">
            <button type="button" className="rounded-xl px-4" disabled={busy} onClick={() => {
              onDraftChange(null);
              modalRef.current.close();
            }}>Cancelar</button>
            <button type="submit" className="brand-purple rounded-xl px-4 font-semibold" disabled={busy}>{busy ? 'Salvando…' : fields.id ? 'Salvar tarefa' : 'Criar tarefa'}</button>
          </div>
        </form>
      </dialog>
      <dialog ref={deleteRef} className="modal max-w-lg" aria-labelledby="delete-task-title" onClose={() => setRestoreFocus(true)}>
        <form onSubmit={deleteTask}>
          <div className="modal-content">
            <h2 id="delete-task-title" className="m-0 text-xl font-bold">Excluir tarefa?</h2>
            {pendingDelete && <p>Você vai excluir “{pendingDelete.titulo}”.</p>}
            {formError && <p role="alert" className="text-[#8B2F1E]">{formError.message}</p>}
          </div>
          <div className="modal-footer flex justify-end gap-2">
            <button type="button" className="rounded-xl px-4" disabled={busy} onClick={() => deleteRef.current.close()}>Cancelar</button>
            <button type="submit" className="brand-purple rounded-xl px-4" disabled={busy}>Confirmar exclusão</button>
          </div>
        </form>
      </dialog>
    </section>
  );
}

export default function Dashboard({ user, onLogout, onExpired, warning, draft, onDraftChange }) {
  const sidenavRef = useRef(null);
  const preferredProject = useRef(draft?.projetoId);
  const [projects, setProjects] = useState(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [creatingProject, setCreatingProject] = useState(false);

  useEffect(() => {
    const sidenav = M.Sidenav.init(sidenavRef.current);
    return () => sidenav.destroy();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    request('/projetos', { signal: controller.signal }).then((items) => {
      if (controller.signal.aborted) return;
      setProjects(items);
      setSelected(items.find(({ id }) => id === preferredProject.current)?.id ?? items[0]?.id ?? '');
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    });
    return () => controller.abort();
  }, [onExpired, attempt]);

  async function submitProject(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setCreatingProject(true);
    setError('');
    try {
      const created = await write('/projetos', 'POST', { nome: new FormData(form).get('nome') });
      setProjects((current) => [...current, created]);
      setSelected(created.id);
      form.reset();
    } catch (failure) {
      if (failure.status === 401) onExpired();
      else setError(failure.message);
    } finally {
      setCreatingProject(false);
    }
  }

  async function logout() {
    try {
      await write('/auth/logout', 'POST');
      onLogout();
    } catch (failure) {
      setError(failure.message);
    }
  }

  const project = projects?.find(({ id }) => id === selected);
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[1100] focus:rounded-lg focus:bg-white focus:px-4 focus:text-[#43054E]">Pular para o conteúdo principal</a>
      <header>
        <nav className="brand-purple h-auto shadow-none" aria-label="Navegação principal">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4">
            <div className="flex items-center gap-3">
              <button type="button" className="sidenav-trigger m-0 min-w-[44px] bg-transparent text-white lg:hidden" data-target="mobile-sidenav" aria-label="Abrir menu de navegação" aria-controls="mobile-sidenav">☰</button>
              <a href="#main-content" className="text-xl font-bold text-white">nexo</a>
            </div>
            <button type="button" className="min-w-[44px] bg-transparent px-3 text-white" onClick={logout}>Sair</button>
          </div>
        </nav>
        <ul id="mobile-sidenav" ref={sidenavRef} className="sidenav bg-white" aria-label="Menu móvel">
          <li><a href="#main-content" className="sidenav-close">Visão geral</a></li>
          {project && <li><a href="#tarefas" className="sidenav-close">Tarefas</a></li>}
        </ul>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-7 sm:px-6 lg:py-10">
        <h1 className="mb-5 mt-0 text-3xl font-bold text-[#43054E]">Olá, {user.nome}</h1>
        {warning && <p role="status" className="mb-4 rounded-lg bg-[#F8F5F9] p-3">Sua sessão expira em breve. O rascunho pode ser retomado após entrar novamente.</p>}
        <details className="mb-4 rounded-xl border border-[#E5DCE8] p-4">
          <summary className="cursor-pointer font-semibold text-[#43054E]">Meu código de conta</summary>
          <label htmlFor="meu-codigo">Envie este código ao dono do projeto para ele adicionar você.</label>
          <input id="meu-codigo" value={user.id} readOnly onFocus={(event) => event.currentTarget.select()} />
        </details>
        {error && <p role="alert" className="text-[#8B2F1E]">{error}</p>}
        {projects === null && error && <button type="button" className="brand-purple rounded-lg px-4" onClick={() => {
          setError('');
          setAttempt((current) => current + 1);
        }}>Tentar novamente</button>}
        {projects === null && !error && <p role="status">Carregando projetos…</p>}
        {projects?.length === 0 && <p role="status">Você ainda não participa de nenhum projeto.</p>}
        {projects && <details className="mb-4 rounded-xl border border-[#E5DCE8] p-4">
          <summary className="cursor-pointer font-semibold text-[#43054E]">Novo projeto</summary>
          <form onSubmit={submitProject}>
            <label htmlFor="nome-projeto">Nome do projeto</label>
            <input id="nome-projeto" name="nome" required maxLength={100} />
            <button type="submit" className="brand-purple rounded-lg px-4" disabled={creatingProject}>Criar projeto</button>
          </form>
        </details>}
        {project && <>
          <div className="card-panel mb-7 rounded-2xl border border-[#E5DCE8] bg-[#F8F5F9]">
            <label htmlFor="projeto" className="text-sm font-bold text-[#43054E]">Projeto</label>
            <select id="projeto" value={selected} onChange={(event) => setSelected(event.target.value)} className="browser-default mt-2 max-w-md rounded-lg border border-[#A592A9]">
              {projects.map(({ id, nome }) => <option key={id} value={id}>{nome}</option>)}
            </select>
          </div>
          <ProjectTasks key={project.id} project={project} userId={user.id} onExpired={onExpired} draft={draft} onDraftChange={onDraftChange} />
        </>}
      </main>
    </>
  );
}
