FROM gcc:14-bookworm AS build
WORKDIR /src
COPY Makefile ./
COPY backend/ backend/
RUN make

FROM debian:bookworm-slim
RUN mkdir /app && chown nobody:nogroup /app
WORKDIR /app
COPY --from=build /src/dsa-os ./
COPY frontend/ frontend/
USER nobody
CMD ["sh", "-c", "exec ./dsa-os \"${PORT:-8080}\""]
