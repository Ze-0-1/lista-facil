export type Tarefa = {
  id: number
  titulo: string
  situacao: 'pendente' | 'concluida'
}

export const tarefasDeDemonstracao: Tarefa[] = [
  { id: 42, titulo: 'Preparar os slides', situacao: 'pendente' },
  { id: 41, titulo: 'Definir o tema da apresentação', situacao: 'concluida' },
]
