"""Failures no route handles itself.

Every request gets an id, sent back as X-Request-ID and written beside the error
in the log, so that a user's report can be matched to it.
"""
import logging
import uuid

from fastapi import Request
from fastapi.responses import JSONResponse
from sqlalchemy.exc import DBAPIError
from starlette.middleware.base import BaseHTTPMiddleware

logger = logging.getLogger(__name__)

REQUEST_ID_HEADER = "X-Request-ID"
UNEXPECTED = "Something went wrong on our side. Try again."
BAD_VALUE = "Part of what was sent can't be saved: it is too long or has characters that aren't allowed."


async def database_error_handler(request: Request, error: DBAPIError) -> JSONResponse:
    """A value the database refuses (SQLSTATE class 22) is the sender's mistake.
    Anything else is ours, and is left to the middleware.
    """
    if str(getattr(error.orig, "sqlstate", "") or "").startswith("22"):
        return JSONResponse(status_code=400, content={"detail": BAD_VALUE})
    raise error


class RequestErrorMiddleware(BaseHTTPMiddleware):
    """Answers an unhandled error from inside the CORS middleware, so that the
    page can read the reply instead of seeing what looks like a lost connection.
    """

    async def dispatch(self, request: Request, call_next):
        request_id = uuid.uuid4().hex
        try:
            response = await call_next(request)
        except Exception:
            logger.exception("request %s: %s %s failed", request_id, request.method, request.url.path)
            response = JSONResponse(status_code=500, content={"detail": UNEXPECTED, "request_id": request_id})
        response.headers[REQUEST_ID_HEADER] = request_id
        return response
