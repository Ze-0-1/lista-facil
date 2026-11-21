from django.urls import path

from .views import csrf_token, health

urlpatterns = [
    path("api/csrf", csrf_token, name="csrf-token"),
    path("health", health, name="health"),
]
