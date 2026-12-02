// Local web server for the visual designer. Serves the designer files and
// a small JSON API. Binds to 127.0.0.1 by default.
//
//   node dist/src/server/main.js [--port 4180] [--host 127.0.0.1]

import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { intFlag, parseFlags, strFlag } from "../cliargs.js";
import { letterOpening } from "../determinism/plainset.js";
import { isNotImplemented, notImplemented } from "../notimpl.js";
import { renderPlainText } from "../render/plain.js";

const STATIC: Readonly<Record<string, string>> = {
  "/": "web/index.html",
  "/styles.css": "web/styles.css",
  "/designer.js": "web/dist/designer.js",
  "/api-client.js": "web/dist/api-client.js",
};

const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
};

const TEMPLATE_NAME = /^[a-z][a-z0-9-]{0,40}$/;

function json(res: ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

function fail(res: ServerResponse, err: unknown): void {
  if (isNotImplemented(err)) {
    json(res, 501, { error: { code: "NOT_IMPLEMENTED", task: err.task, message: err.message } });
    return;
  }
  console.error(err);
  json(res, 500, { error: { code: "INTERNAL", message: "internal error" } });
}

async function route(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const url = new URL(req.url ?? "/", "http://localhost");
  const path = url.pathname;

  if (req.method === "GET" && STATIC[path]) {
    const file = STATIC[path]!;
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
    return;
  }
  if (req.method === "GET" && path === "/api/templates") {
    const names = (await readdir("templates")).filter((f) => f.endsWith(".ptl")).map((f) => f.slice(0, -4)).sort();
    json(res, 200, { templates: names });
    return;
  }
  const tpl = /^\/api\/templates\/([^/]+)$/.exec(path);
  if (req.method === "GET" && tpl) {
    const name = tpl[1]!;
    if (!TEMPLATE_NAME.test(name)) {
      json(res, 400, { error: { code: "BAD_NAME", message: "template names are lower-case letters, digits and dashes" } });
      return;
    }
    try {
      json(res, 200, { name, source: await readFile(join("templates", `${name}.ptl`), "utf8") });
    } catch {
      json(res, 404, { error: { code: "NOT_FOUND", message: `no template ${name}` } });
    }
    return;
  }
  const sample = /^\/api\/sample\/letter\/(\d{1,6})$/.exec(path);
  if (req.method === "GET" && sample) {
    const pdf = renderPlainText(letterOpening(Number(sample[1])));
    res.writeHead(200, { "content-type": "application/pdf", "content-length": pdf.length });
    res.end(pdf);
    return;
  }
  if (req.method === "POST" && path === "/api/preview") {
    notImplemented("PL-1304", "live preview through the layout engine");
  }
  if (req.method === "POST" && path === "/api/templates/validate") {
    notImplemented("PL-1310", "validate a template before publishing");
  }
  json(res, 404, { error: { code: "NOT_FOUND", message: `${req.method} ${path}` } });
}

function main(): void {
  const flags = parseFlags(process.argv.slice(2), ["port", "host"]);
  const port = intFlag(flags, "port", 4180);
  const host = strFlag(flags, "host", "127.0.0.1");
  const server = createServer((req, res) => {
    route(req, res).catch((err: unknown) => fail(res, err));
  });
  server.listen(port, host, () => console.log(`pressline designer on http://${host}:${port}/`));
}

main();
