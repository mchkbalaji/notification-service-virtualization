# Entrypoint alias so that both 'uvicorn main:app' and 'uvicorn app:app' work seamlessly
from app import app, TransactionRequest

__all__ = ["app", "TransactionRequest"]
