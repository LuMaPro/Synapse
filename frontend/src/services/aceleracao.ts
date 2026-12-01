import { api } from './api'
import { enviarAvisosPendentes, type SessaoApi } from './sessoes'

const CAMINHO = '/sessoes/ativa/aceleracao'

/** Aceleração da sessão de foco: ferramenta de admin (o servidor confere a permissão). */
export const aceleracaoApi = {
  disponivel: () => api.get<{ disponivel: boolean }>(CAMINHO),
  acelerar: async () => {
    // As saídas pendentes vão antes, para o saldo do tolerante voltar certo na resposta.
    if (!(await enviarAvisosPendentes())) throw new Error('Sem conexão')
    return api.post<SessaoApi>(CAMINHO)
  },
}
