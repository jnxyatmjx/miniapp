from fastapi import FastAPI

from api.query import router as query_router

app = FastAPI(title="Telegram Mini App Internal Service Mock")
app.include_router(query_router)


@app.get("/health")
def health() -> dict[str, bool]:
    return {"ok": True}
