from collections.abc import Callable
from datetime import datetime, timedelta
from uuid import UUID

from app.domain.entidades.sessao_foco import SessaoFoco
from app.domain.excecoes import SessaoNaoEncontrada
from app.domain.repositorios import RepositorioSessao
from app.domain.tempo import agora

# Quanto falta para a sessão terminar depois de acelerada, qualquer que seja a duração.
TEMPO_ACELERADO = timedelta(seconds=10)


def acelerar_sessao(
    usuario_id: UUID,
    sessoes: RepositorioSessao,
    relogio: Callable[[], datetime] = agora,
) -> SessaoFoco:
    """Faz a sessão em andamento terminar em poucos segundos (ferramenta de admin).

    Em vez de abrir uma exceção na regra de conclusão, adianta o tempo já decorrido:
    o início da sessão recua até o fim previsto cair daqui a `TEMPO_ACELERADO`. Para o
    resto do sistema é uma sessão comum chegando ao fim, então a conclusão, a poda e os
    observadores (rede, conquistas e ATP) seguem as regras de sempre.
    """
    sessao = sessoes.buscar_ativa_por_usuario(usuario_id)
    if sessao is None:
        raise SessaoNaoEncontrada("Não há sessão de foco em andamento.")

    restante = sessao.restante_em(relogio())
    if restante <= TEMPO_ACELERADO:
        # Já termina antes disso: acelerar só a atrasaria.
        return sessao

    acelerada = SessaoFoco(
        sessao.usuario_id,
        sessao.duracao.minutos,
        inicio=sessao.inicio - (restante - TEMPO_ACELERADO),
        id=sessao.id,
        politica=sessao.politica,
        interrupcoes=sessao.historico_interrupcoes,
        materia_id=sessao.materia_id,
    )
    sessoes.salvar(acelerada)
    return acelerada
