# Contrato inicial da API

Este contrato proposto cobre a listagem e a conclusão de tarefas. Usem os mesmos exemplos na interface simulada e nos testes do backend.

## Listar tarefas do projeto

`GET /api/projetos/1/tarefas`

Retorna `200 OK` com um array ordenado da tarefa mais recente para a mais antiga. Um projeto sem tarefas retorna `[]`.

```json
[
  {
    "id": 42,
    "titulo": "Preparar os slides",
    "situacao": "pendente"
  }
]
```

## Atualizar a situação de uma tarefa

`PATCH /api/tarefas/42`

Envie o corpo em JSON com `Content-Type: application/json`.

```json
{
  "situacao": "concluida"
}
```

As situações aceitas são `pendente` e `concluida`. Enviar `pendente` para uma tarefa concluída a reabre. A API salva a alteração e retorna `200 OK` com a tarefa atualizada.

```json
{
  "id": 42,
  "titulo": "Preparar os slides",
  "situacao": "concluida"
}
```

## Acesso e erros

As duas rotas propostas exigem uma sessão do Django e a participação no projeto. O endpoint já disponível `GET /api/csrf` retorna `{"csrfToken":"..."}` com o token mascarado e configura o cookie CSRF com `HttpOnly`. Use URLs relativas. Para o `PATCH`, envie o token no cabeçalho `X-CSRFToken` e mantenha o cookie de sessão. Após login, obtenha um novo token.

| Status | Quando usar |
| --- | --- |
| `400` | Corpo inválido ou situação fora dos valores permitidos. |
| `403` | Usuário sem sessão válida ou falha de proteção CSRF. |
| `404` | Projeto ou tarefa inexistente ou fora dos projetos acessíveis ao usuário. |

Exemplo de resposta para situação inválida.

```json
{
  "situacao": ["Use pendente ou concluida."]
}
```
