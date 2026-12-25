FROM python:3.11-slim AS builder

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /build

RUN pip install --no-cache-dir uv

COPY pyproject.toml README.md ./
COPY app ./app

RUN uv venv /opt/venv \
    && uv pip install --python /opt/venv/bin/python --no-cache .
FROM python:3.11-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    BOP_ENV=production \
    BOP_HOST=0.0.0.0 \
    BOP_PORT=8000 \
    BOP_TEMP_STORAGE_DIR=/tmp/bop_ephemeral_storage
RUN groupadd --system bop && useradd --system --gid bop --create-home bop \
    && mkdir -p /tmp/bop_ephemeral_storage \
    && chown -R bop:bop /tmp/bop_ephemeral_storage

WORKDIR /app

COPY --from=builder /opt/venv /opt/venv
COPY --chown=bop:bop app ./app

USER bop

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=3)"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
