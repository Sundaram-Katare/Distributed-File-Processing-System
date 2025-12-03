import http from "http";
import { argv } from "process";
import { info, warn, error } from "./utils/logger.js";
import url from "url";

function parseArgs() {
  const args = {};
  for (let i = 2; i < argv.length; i++) {
    const [key, val] = argv[i].split("=");
    if (key.startsWith("--")) args[key.slice(2)] = val ?? true;
  }
  return args;
}

function countWordsFromString(text) {
  const cleaned = text.toLowerCase().replace(/[^a-z0-9\'\s]+/g, " ");
  const words = cleaned.split(/\s+/).filter(Boolean);
  const map = {};
  for (const w of words) map[w] = (map[w] || 0) + 1;
  return map;
}

async function handleRequest(req, res) {
  const parsed = url.parse(req.url, true);
  if (req.method === "POST" && parsed.pathname === "/process") {
    let body = [];
    req.on("data", chunk => body.push(chunk));
    req.on("end", () => {
      try {
        const buff = Buffer.concat(body);
        const text = buff.toString("utf8");

        let payload = null;
        try { payload = JSON.parse(text); } catch (e) { /* not JSON */ }

        let chunkId;
        let chunkText;
        if (payload && payload.data) {
          chunkId = payload.chunkId;
          chunkText = Buffer.from(payload.data, "base64").toString("utf8");
        } else {
          chunkText = text;
        }

        const result = countWordsFromString(chunkText);
        const response = { chunkId: chunkId ?? null, result };
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify(response));
        info(`Processed chunk ${chunkId ?? "unknown"} — words=${Object.keys(result).length}`);
      } catch (err) {
        error("Processing error:", err);
        res.writeHead(500);
        res.end(String(err));
      }
    });
  } else if (req.method === "GET" && parsed.pathname === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok" }));
  } else {
    res.writeHead(404);
    res.end("Not found");
  }
}

const args = parseArgs();
const port = Number(args.port) || 5001;

const server = http.createServer(handleRequest);

server.listen(port, () => {
  info(`Worker listening on port ${port}`);
});
