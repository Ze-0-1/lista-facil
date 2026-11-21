import logging

from django.db import DatabaseError, connection
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_safe

logger = logging.getLogger(__name__)


@require_safe
@never_cache
def csrf_token(request):
    return JsonResponse({"csrfToken": get_token(request)})


@require_safe
def health(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except DatabaseError:
        logger.warning("Banco indisponível durante a verificação de saúde.")
        return JsonResponse({"status": "indisponivel"}, status=503)

    return JsonResponse({"status": "ok"})
