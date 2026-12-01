from drf_spectacular.utils import OpenApiResponse, extend_schema
from rest_framework import serializers, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import SAFE_METHODS, IsAuthenticated
from rest_framework.response import Response

from app.api.sessoes import SessaoRespostaSerializer, _responder, _sessao_json
from app.application.aceleracao import acelerar_sessao
from app.infra.repositorios import RepositorioSessaoDjango


class PodeAcelerar(IsAuthenticated):
    """Qualquer estudante pode consultar; só o admin (`is_staff`) pode acelerar."""

    def has_permission(self, request, view) -> bool:
        if not super().has_permission(request, view):
            return False
        return request.method in SAFE_METHODS or request.user.is_staff


class AceleracaoDisponivelSerializer(serializers.Serializer):
    disponivel = serializers.BooleanField(help_text="O usuário é admin.")


@extend_schema(
    methods=["GET"],
    summary="Aceleração disponível",
    description="Diz se o usuário pode acelerar a sessão de foco.",
    responses={200: AceleracaoDisponivelSerializer},
    tags=["Administração"],
)
@extend_schema(
    methods=["POST"],
    summary="Acelerar a sessão em andamento",
    description="A sessão passa a terminar em 10 segundos. Só para admins.",
    request=None,
    responses={
        200: SessaoRespostaSerializer,
        403: OpenApiResponse(description="O usuário não é admin."),
        404: OpenApiResponse(description="Não há sessão em andamento."),
    },
    tags=["Administração"],
)
@api_view(["GET", "POST"])
@permission_classes([PodeAcelerar])
def aceleracao(request):
    if request.method == "GET":
        return Response({"disponivel": request.user.is_staff})
    return _responder(
        lambda: _sessao_json(
            acelerar_sessao(request.user.id, RepositorioSessaoDjango())
        ),
        status.HTTP_200_OK,
    )
