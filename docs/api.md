# Contrato da API do Lista Fácil

A interface e a API usam a mesma origem. Os exemplos e o Swagger local podem ser usados nos mocks do frontend. IDs de projetos e tarefas são UUIDs e os corpos usam `application/json`.

## Autenticação

| Método e rota | Resposta |
| --- | --- |
| `GET /api/csrf` | `200` com `{"csrfToken":"..."}` e cookie CSRF. Pode ser chamado antes e depois do login. |
| `POST /api/auth/cadastro` | Recebe `nome`, `email` e `senha` de 12 a 128 caracteres. Cria a conta e já inicia a sessão com `201`. E-mail indisponível retorna `409`. |
| `POST /api/auth/login` | Recebe `email` e `senha`. Retorna `200` com `id`, `nome` e `expiraEm` em ISO 8601. Envia o JWT por cookie `HttpOnly`. |
| `GET /api/auth/me` | `200` com o mesmo perfil e o horário de expiração ou `401`. |
| `POST /api/auth/logout` | `204`. Remove os cookies de autenticação e CSRF. |

Cadastro e login devolvem o mesmo formato de perfil. Envie o token de `GET /api/csrf` em `X-CSRFToken` nas operações de escrita. Consulte o endpoint novamente depois de entrar. O navegador envia o JWT pelo cookie. O acesso vence em 15 minutos. A interface avisa um minuto antes e permite retomar um rascunho de tarefa ao entrar novamente com a mesma conta na mesma aba. O logout limpa o cookie no navegador.

## Projetos e tarefas

| Método e rota | Resposta |
| --- | --- |
| `GET /api/projetos` | `200` com lista dos projetos da pessoa, cada um com `id`, `nome` e `papel` (`dono` ou `membro`). |
| `POST /api/projetos` | Recebe `nome` e retorna `201` com o projeto. A pessoa criadora recebe o papel `dono`. |
| `GET /api/projetos/:projetoId/membros` | `200` com `id`, `nome` e `papel` de cada participante. |
| `POST /api/projetos/:projetoId/membros` | Recebe `usuarioId` a partir do código que o colega compartilhou. Retorna `201` com o novo membro. Só o dono pode adicionar. |
| `GET /api/projetos/:projetoId/tarefas` | `200` com as tarefas mais recentes primeiro. Um projeto vazio retorna `[]`. |
| `POST /api/projetos/:projetoId/tarefas` | Recebe `titulo` e `prioridade`. `descricao`, `prazo` e `responsavelId` são opcionais. Retorna `201` com a tarefa criada como `pendente`. |
| `PATCH /api/tarefas/:id` | Altera os campos enviados entre `titulo`, `descricao`, `prioridade`, `prazo`, `responsavelId` e `situacao`. Retorna `200` com a tarefa atualizada. |
| `DELETE /api/tarefas/:id` | `204` após excluir a tarefa. Só o dono pode excluir. |

```json
{
  "id": "22222222-2222-4222-8222-222222222222",
  "titulo": "Preparar os slides",
  "descricao": "",
  "situacao": "pendente",
  "prioridade": "media",
  "prazo": null,
  "responsavel": "Natalia Vieira",
  "responsavelId": "33333333-3333-4333-8333-333333333333"
}
```

As situações são `pendente` (A fazer), `em_andamento` (Em andamento) e `concluida` (Concluída). As prioridades são `baixa`, `media` e `alta`. O título deve ter de 1 a 100 caracteres após remover espaços nas pontas. A descrição aceita até 500 caracteres. O prazo é uma data `AAAA-MM-DD` ou `null`. A pessoa responsável precisa participar do projeto. Enviar `null` em `responsavelId` ou `prazo` remove o valor correspondente.

| Status | Significado |
| --- | --- |
| `400` | Entrada inválida. Erros de DTO incluem `campos` com mensagens por campo. |
| `401` | Autenticação ausente, inválida ou expirada. No login, credenciais inválidas. |
| `403` | Falha na validação de CSRF ou origem, ou operação reservada ao dono. |
| `404` | Projeto ou tarefa inexistente ou inacessível para a pessoa autenticada. |
| `409` | E-mail indisponível ou conta já adicionada ao projeto. |
| `429` | Limite de tentativas de login atingido. |

```json
{
  "statusCode": 400,
  "message": "Confira os campos informados.",
  "campos": {
    "situacao": ["Use pendente, em_andamento ou concluida."]
  }
}
```
