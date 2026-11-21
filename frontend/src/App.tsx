import { useState } from 'react'
import { tarefasDeDemonstracao, type Tarefa } from './tarefas'

const filtros = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'pendente', rotulo: 'Pendentes' },
  { valor: 'concluida', rotulo: 'Concluídas' },
] as const

export function App() {
  const [tarefas, setTarefas] = useState(tarefasDeDemonstracao)
  const [filtro, setFiltro] = useState<(typeof filtros)[number]['valor']>('todas')
  const concluidas = tarefas.filter(({ situacao }) => situacao === 'concluida').length
  const visiveis = filtro === 'todas' ? tarefas : tarefas.filter(({ situacao }) => situacao === filtro)

  function atualizarSituacao(id: number, situacao: Tarefa['situacao']) {
    setTarefas((atuais) =>
      atuais.map((tarefa) => (tarefa.id === id ? { ...tarefa, situacao } : tarefa)),
    )
  }

  return (
    <div className="min-h-screen">
      <a className="atalho-conteudo" href="#conteudo">Ir para o conteúdo</a>
      <header className="border-b-4 border-[#c20077] bg-ceub text-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-8">
          <span className="flex size-9 items-center justify-center rounded-lg bg-white text-lg font-bold text-ceub" aria-hidden="true">✓</span>
          <span className="text-lg font-bold tracking-tight">Lista Fácil</span>
        </div>
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-5xl px-4 py-6 sm:px-8 sm:py-10">
        <div className="projeto-destaque grid gap-6 rounded-2xl border-t-4 border-[#c20077] p-5 text-white sm:p-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h1 className="m-0 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
              Trabalho da faculdade
            </h1>
            <p className="mt-2 max-w-md text-sm text-[#f4e5f7]">
              Projeto de demonstração. As alterações são reiniciadas ao recarregar a página.
            </p>
          </div>
          <dl className="grid grid-cols-3 gap-x-3 border-t border-white/25 pt-3 md:gap-x-6 md:border-t-0">
            <div>
              <dt className="text-xs text-[#f4e5f7] sm:text-sm">Total</dt>
              <dd className="m-0 text-2xl font-bold">{tarefas.length}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#f4e5f7] sm:text-sm">Pendentes</dt>
              <dd className="m-0 text-2xl font-bold">{tarefas.length - concluidas}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#f4e5f7] sm:text-sm">Concluídas</dt>
              <dd className="m-0 text-2xl font-bold">{concluidas}</dd>
            </div>
          </dl>
        </div>

        <section aria-labelledby="titulo-tarefas" className="card-panel mt-6 border border-[#e8deeb] p-4 sm:p-6">
          <h2 id="titulo-tarefas" className="m-0 text-xl font-bold text-ceub">Tarefas</h2>
          <div role="group" aria-label="Filtrar por situação" className="mt-3 flex flex-wrap gap-2">
            {filtros.map(({ valor, rotulo }) => (
              <button
                key={valor}
                type="button"
                aria-pressed={filtro === valor}
                onClick={() => setFiltro(valor)}
                className="filtro-tarefa min-h-11 rounded-lg border px-3 text-sm font-semibold"
              >
                {rotulo}
              </button>
            ))}
          </div>

          <p role="status" className="mt-4 text-sm text-[#514557]">
            {concluidas} de {tarefas.length} concluídas · {visiveis.length} no filtro atual
          </p>
          {visiveis.length === 0 ? (
            <p className="mt-3 rounded-lg bg-[#f8f1fa] p-4">Nenhuma tarefa neste filtro.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#e8deeb] border-y border-[#e8deeb]">
              {visiveis.map((tarefa) => {
                const concluida = tarefa.situacao === 'concluida'
                return (
                  <li key={tarefa.id}>
                    <label className="tarefa-linha grid min-h-16 cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 px-2 py-3 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
                      <input
                        type="checkbox"
                        checked={concluida}
                        aria-label={tarefa.titulo}
                        onChange={(event) => {
                          if (filtro !== 'todas') {
                            // A tarefa sai do filtro. Devolva o foco ao filtro ativo.
                            document.querySelector<HTMLButtonElement>('.filtro-tarefa[aria-pressed="true"]')?.focus()
                          }
                          atualizarSituacao(tarefa.id, event.currentTarget.checked ? 'concluida' : 'pendente')
                        }}
                        className="size-5 shrink-0"
                      />
                      <span className={concluida ? 'break-words text-[#514557] line-through' : 'break-words font-semibold'}>
                        {tarefa.titulo}
                      </span>
                      <span className="tarefa-situacao col-start-2 mt-1 w-fit rounded-full px-2.5 py-1 text-xs font-medium sm:col-start-3 sm:mt-0" data-situacao={tarefa.situacao}>
                        {concluida ? 'Concluída' : 'Pendente'}
                      </span>
                    </label>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
