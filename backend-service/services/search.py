def search(query: str, telegram_id: int | None = None) -> str:
    user_part = f" for Telegram user {telegram_id}" if telegram_id else ""
    return f"FastAPI mock result{user_part}: {query}"
