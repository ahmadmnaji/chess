# Chess API — Portfolio 02

## Requirements

- [Bun](https://bun.com)
- [Caddy](https://caddyserver.com)
- [xh](https://github.com/ducaale/xh) or curl for testing

## Running

From the project directory, start the move generator in its own terminal:

```sh
cd move-generator
bun install
bun run dev
```

It listens for gRPC on `127.0.0.1:50051`.

In a second terminal, start the web application server from the project directory:

```sh
cd web-application-server
bun install
bun run dev
```

It listens on `127.0.0.1:3000` and restarts whenever a file changes.

In a third terminal, start Caddy from the project directory:

```sh
caddy run --config web-server/Caddyfile
```

Caddy serves `https://localhost:8443` with its own certificate, which your browser and your HTTP client flag as untrusted.
It forwards every request under `/api/` to the web application server.
Stop each server with `Ctrl+C`.

## Testing

Run the model and API tests from `web-application-server/`:

```sh
bun test
```

With all three services running, try the Portfolio 02 endpoints:

```sh
curl -k 'https://localhost:8443/api/moves?from=g1'
curl -k 'https://localhost:8443/api/move?from=e2&to=e4'
curl -k 'https://localhost:8443/api/engine-move?depth=2'
```
