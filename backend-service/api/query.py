from pydantic import BaseModel, Field
from fastapi import APIRouter

from services.search import search

router = APIRouter()


class QueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    telegram_id: int | None = None


@router.post("/query")
def query(request: QueryRequest) -> dict[str, str]:
    return {
        "result": search(request.query, request.telegram_id),
        "source": "fastapi-mock",
    }
