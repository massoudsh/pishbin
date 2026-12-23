# The base image is overridable so a blocked Docker Hub, a restrictive proxy or
# a specific CPU architecture can point at a trusted mirror without editing
# this file:  docker compose build --build-arg PYTHON_IMAGE=...
ARG PYTHON_IMAGE=python:3.11-slim
FROM ${PYTHON_IMAGE}

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /app

# Create non-root user for security
RUN addgroup --system appgroup && adduser --system --ingroup appgroup appuser

# Install Python dependencies first so code changes reuse this layer
COPY requirements.txt .
# pip needs a reachable package index. The default order is PyPI first, then a
# public mirror that stays reachable from networks where pypi.org is blocked.
# Set PIP_INDEX_URL to try your own index first. Set PIP_FALLBACK_INDEX_URLS
# (comma-separated) to replace the built-in fallback with your own mirrors.
ARG PIP_INDEX_URL
ARG PIP_TRUSTED_HOST
ARG PIP_FALLBACK_INDEX_URLS
RUN set -eu; \
    primary="${PIP_INDEX_URL:-https://pypi.org/simple}"; \
    fallbacks="${PIP_FALLBACK_INDEX_URLS:-https://mirror-pypi.runflare.com/simple}"; \
    indexes="$primary $(printf '%s' "$fallbacks" | tr ',' ' ')"; \
    seen=""; installed=0; \
    for index in $indexes; do \
        case " $seen " in *" $index "*) continue ;; esac; \
        seen="$seen $index"; \
        extra=""; \
        if [ -n "${PIP_TRUSTED_HOST:-}" ]; then extra="--trusted-host=${PIP_TRUSTED_HOST}"; fi; \
        echo ">> Installing Python dependencies from $index"; \
        if pip install --no-cache-dir --retries 1 --timeout 15 $extra --index-url "$index" -r requirements.txt; then \
            installed=1; \
            break; \
        fi; \
        echo ">> WARNING: pip install from $index failed; trying next index" >&2; \
    done; \
    if [ "$installed" -ne 1 ]; then \
        echo ">> ERROR: could not install requirements from any index:$seen" >&2; \
        exit 1; \
    fi

# Copy only what the API needs at runtime (tests and local env files are excluded)
COPY --chown=appuser:appgroup alembic.ini ./
COPY --chown=appuser:appgroup alembic ./alembic
COPY --chown=appuser:appgroup app ./app
COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh

USER appuser

EXPOSE 8000

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
