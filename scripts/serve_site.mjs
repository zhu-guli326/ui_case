import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const portFlagIndex = process.argv.indexOf("--port");
const hostFlagIndex = process.argv.indexOf("--host");
const port = Number(process.env.IMAGE2_UI_PORT || (portFlagIndex >= 0 ? process.argv[portFlagIndex + 1] : 4174));
const host = process.env.IMAGE2_UI_HOST || (hostFlagIndex >= 0 ? process.argv[hostFlagIndex + 1] : "127.0.0.1");
const types = { ".html":"text/html; charset=utf-8", ".js":"text/javascript; charset=utf-8", ".mjs":"text/javascript; charset=utf-8", ".css":"text/css; charset=utf-8", ".json":"application/json; charset=utf-8", ".png":"image/png", ".jpg":"image/jpeg", ".jpeg":"image/jpeg", ".webp":"image/webp", ".svg":"image/svg+xml", ".mp4":"video/mp4", ".webm":"video/webm" };

const server = http.createServer((request, response) => {
  // A path such as "//" parses as a host-less URL and throws; answer it instead of crashing the server.
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url || "/", `http://${request.headers.host || "127.0.0.1"}`).pathname);
  } catch {
    response.writeHead(400, { "Content-Type":"text/plain; charset=utf-8" }).end("Bad request");
    return;
  }
  if (pathname.startsWith("/api/")) {
    runApiFunction(pathname, request, response);
    return;
  }
  if (pathname.endsWith("/")) pathname += "index.html";
  const target = path.resolve(root, `.${pathname}`);
  if (target !== root && !target.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403).end("Forbidden");
    return;
  }
  fs.stat(target, (statError, stats) => {
    const file = !statError && stats.isDirectory() ? path.join(target, "index.html") : target;
    fs.readFile(file, (error, data) => {
      if (error) { response.writeHead(404, { "Content-Type":"text/plain; charset=utf-8" }).end("Not found"); return; }
      response.writeHead(200, { "Content-Type":types[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control":"no-cache" });
      response.end(data);
    });
  });
});

// Local stand-in for Vercel functions: /api/<name> runs the default export of
// api/<name>.js with a parsed JSON body and the res.status().json() helpers.
async function runApiFunction(pathname, request, response) {
  const name = pathname.slice("/api/".length);
  const file = path.join(root, "api", `${name}.js`);
  const sendJson = (status, value) => {
    if (response.headersSent) return;
    response.writeHead(status, { "Content-Type":"application/json; charset=utf-8" }).end(JSON.stringify(value));
  };
  if (!/^[a-z0-9-]+$/.test(name) || !fs.existsSync(file)) return sendJson(404, { error: "not_found" });
  let raw = "";
  for await (const chunk of request) {
    raw += chunk;
    if (raw.length > 4_500_000) return sendJson(413, { error: "too_large" });
  }
  try { request.body = raw ? JSON.parse(raw) : undefined; } catch { return sendJson(400, { error: "invalid_json" }); }
  response.status = (code) => { response.statusCode = code; return response; };
  response.json = (value) => { response.setHeader("Content-Type", "application/json; charset=utf-8"); response.end(JSON.stringify(value)); return response; };
  try {
    const module = await import(`${new URL(`file://${file}`).href}?t=${fs.statSync(file).mtimeMs}`);
    await module.default(request, response);
  } catch (error) {
    console.error(`/api/${name} failed:`, error);
    sendJson(500, { error: "function_failed" });
  }
}

server.on("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`端口 ${port} 已被占用。请关闭旧的预览窗口后重试。`);
    process.exitCode = 1;
    return;
  }
  throw error;
});

server.listen(port, host, () => {
  console.log(`Image2 UI 已启动：http://${host}:${port}/`);
  console.log("保持此窗口开启；按 Ctrl+C 停止预览。");
});
