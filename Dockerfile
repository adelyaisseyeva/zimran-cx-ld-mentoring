# ---------- Frontend build ----------
FROM node:20-alpine AS frontend
WORKDIR /fe
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# ---------- Backend ----------
FROM python:3.12-slim
# uv is the mandated package manager for labs apps.
COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /bin/
WORKDIR /app

# Source needed to build + install the app and to run migrations (aerich).
COPY pyproject.toml ./
COPY app ./app
COPY migrations ./migrations
COPY scripts ./scripts
RUN uv pip install --system --no-cache .

# Frontend build output, served by FastAPI StaticFiles at /
COPY --from=frontend /fe/dist ./static
ENV STATIC_DIR=/app/static

# Run as non-root (k8s PSA `restricted`; the Deployment pins runAsUser: 1000).
RUN useradd -u 1000 -m appuser
USER 1000

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
