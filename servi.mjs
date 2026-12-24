import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const radice = path.dirname(fileURLToPath(import.meta.url));
const porta = Number(process.argv[2] || 8000);
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8"
};

http
  .createServer((req, res) => {
    let percorso;
    try {
      percorso = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (percorso.endsWith("/")) percorso += "index.html";
    const file = path.join(radice, percorso);
    if (!file.startsWith(radice)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(file, (errore, dati) => {
      if (errore) {
        res.writeHead(404, { "Content-Type": "text/plain" }).end("404 - non trovato");
        return;
      }
      res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" });
      res.end(dati);
    });
  })
  .listen(porta, "127.0.0.1", () => {
    console.log(`Anteprima su http://localhost:${porta}`);
  });
