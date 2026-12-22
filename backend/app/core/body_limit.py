"""Refuses a request body over the limit, before a parser holds all of it."""
from fastapi import HTTPException
from fastapi.responses import JSONResponse
from starlette.datastructures import Headers
from starlette.types import ASGIApp, Receive, Scope, Send

from app.core.settings import settings

TOO_LARGE = "Request body exceeds the maximum allowed size."


class MaxBodySizeMiddleware:
    """A declared Content-Length over the limit is refused at once. The bytes are
    counted too, as a chunked request declares nothing and a header can lie.
    """

    def __init__(self, app: ASGIApp):
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        limit = settings.max_request_body_bytes
        declared = Headers(scope=scope).get("content-length", "")
        if declared.isdigit() and int(declared) > limit:
            await JSONResponse(status_code=413, content={"detail": TOO_LARGE})(scope, receive, send)
            return

        received = 0

        async def counted():
            nonlocal received
            message = await receive()
            received += len(message.get("body", b""))
            if received > limit:
                raise HTTPException(status_code=413, detail=TOO_LARGE)
            return message

        await self.app(scope, counted, send)
