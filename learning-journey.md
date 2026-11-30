# Project setup form skelton

we have two basic dir web-server is for Caddy https server the server we are using to serv our static files and at the same time a reverse proxy that forward api request to application-server the bun runtime and http server listining on port 3000
its also the client facing server that handle tls and its termination
it answer client request by returning backend repsponse to client(i.e browser)

we can think of Caddy as a gateway to our application and Bun as envrionemnt that makes our applicaiton accessible through HTTP.

## Caddy (web-server/)

- Handling HTTPS and TLS certificates.
- Serving static files directly from disk.
- Forwarding API requests to the backend.
- Returning backend responses to the browser.


## Bun server and runtime (web-application-server/)
Bun has two responsibilities
1. runtime for js
2. Http server: through Bun.serve() it listen on port 3000 receives HTTP request from Caddy and send HTTP response back.


In this project, Bun receives HTTP requests, Hono routes them, and our chess code implements the rules.

## HONO
is a framework run by Bun it makes handling HTTP easier
for example 
```js
app.post('/api/move', moveController);
```
Hono knows that when a POST /api/move request arrives it should execute moveController.

without Hono we can still use Bun but we will have to write HTTP handling logic ourselves

It provides routing, request parsing, middleware and tools for constructing HTTP responses.

```js
app.post('/api/move', moveController);

Bun.serve({
    port: 3000,
    fetch: app.fetch
});
```

`fetch: app.fetch` tells Bun to pass incoming HTTP requests to Hono.

## How the app starts

So far, `web-application-server/package.json` defines a shortcut: `"start": "bun src/server.js"`.
`src` is a folder, and `server.js` is the JavaScript file we still need to create inside it.
Writing its name in `package.json` does not create the file or start a server.

Once the app files and dependencies are in place, we can type `bun run start` from `web-application-server/`.
Bun reads the `start` command from `package.json` and runs `src/server.js`.
That file calls `Bun.serve()` to start listening on port 3000 by default. We start the server once; it stays running to handle many requests.

## What happens for each API request

```text
Browser
   | HTTPS
 Caddy
   | HTTP
  Bun
   | app.fetch(request)
 Hono
   | selects the controller
 Controller
   | calls a function
 Business logic
```

Caddy and Bun communicate through HTTP.
Bun, Hono, controllers and business logic communicate
through function calls within the same process.

Hono checks both the HTTP method and the path: in the example above, `POST /api/move` selects `moveController`, but `GET /api/move` does not select that handler.
The controller calls the chess logic for a result and uses Hono to build a response.
Bun sends that response to Caddy, and Caddy sends it back to the browser.
