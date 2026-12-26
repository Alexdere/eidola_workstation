// eidola-bridge-server_ag.mjs — zero-dependency Node 22 Thin MCP & Bridge Companion for Eidola Unified (_ag)
// Zero application logic ("if the daemon knows what a pane is, the architecture leaked"):
//   1. Serves Eidola Head on http://localhost:4100/ (same-origin zero-CORS dev experience)
//   2. External Runtime API (/eidola/units, /eidola/eval)
//   3. Durable fsync Disk Workspace Vault (/eidola/workspaces — rescued from eidola-studio-0.3)
//   4. MCP Streamable HTTP (/mcp — tools/list, tools/call, resources/list, resources/read)
// Run: node eidola-bridge-server_ag.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PORT || 4100);
const DIR = process.cwd();
const VAULT_DIR = path.join(DIR, ".eidola-workspaces");

const UNITS = {
  echo: {
    desc: "Echoes your input with a server timestamp",
    fn: (i) => ({ echo: i, at: new Date().toISOString() }),
  },
  tokens: {
    desc: "Example design-system tokens served from your repo",
    fn: () => ({ brand: "#fbbf24", surface: "#24201e", radius: 12 }),
  },
};

const cors = (req) => ({
  "access-control-allow-origin": req.headers.origin || "*",
  "access-control-allow-headers": req.headers["access-control-request-headers"] || "content-type,authorization,accept",
  "access-control-allow-methods": "GET,POST,PUT,DELETE,OPTIONS",
  "access-control-allow-private-network": "true",
});

const json = (req, res, code, body) => {
  res.writeHead(code, { "content-type": "application/json", ...cors(req) });
  res.end(JSON.stringify(body));
};

const readBody = (req) =>
  new Promise((r) => {
    let d = "";
    req.on("data", (c) => {
      if (d.length < 2_000_000) d += c;
    });
    req.on("end", () => {
      try {
        r(JSON.parse(d || "{}"));
      } catch {
        r({});
      }
    });
  });

function writeAtomicJson(filePath, data) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}`;
  const fd = fs.openSync(tmp, "w");
  try {
    fs.writeFileSync(fd, JSON.stringify(data, null, 2));
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmp, filePath);
}

http
  .createServer(async (req, res) => {
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors(req));
      return res.end();
    }
    if (req.url === "/eidola/units") {
      return json(req, res, 200, {
        units: Object.entries(UNITS).map(([name, u]) => ({ name, description: u.desc })),
      });
    }
    if (req.url === "/eidola/eval" && req.method === "POST") {
      const { unit, inputs } = await readBody(req);
      const u = UNITS[unit];
      return u ? json(req, res, 200, await u.fn(inputs || {})) : json(req, res, 404, { error: "unknown unit: " + unit });
    }
    if (req.url === "/eidola/workspaces" && req.method === "GET") {
      fs.mkdirSync(VAULT_DIR, { recursive: true });
      const items = fs.readdirSync(VAULT_DIR).filter((f) => f.endsWith(".json"));
      return json(req, res, 200, { workspaces: items.map((f) => f.replace(/\.json$/, "")) });
    }
    if (req.url === "/eidola/workspaces" && req.method === "POST") {
      const { name, workspace } = await readBody(req);
      const safe = String(name || "default").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64) || "default";
      writeAtomicJson(path.join(VAULT_DIR, `${safe}.json`), workspace ?? {});
      return json(req, res, 200, { ok: true, saved: safe });
    }
    if (req.url === "/mcp" && req.method === "POST") {
      const { id, method, params } = await readBody(req);
      if (method === "tools/list") {
        return json(req, res, 200, {
          jsonrpc: "2.0",
          id,
          result: {
            tools: Object.entries(UNITS).map(([name, u]) => ({
              name,
              description: u.desc,
              inputSchema: { type: "object" },
            })),
          },
        });
      }
      if (method === "tools/call") {
        const u = UNITS[params?.name];
        if (!u) return json(req, res, 200, { jsonrpc: "2.0", id, error: { code: -32601, message: "unknown tool" } });
        return json(req, res, 200, {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(await u.fn(params?.arguments || {})) }] },
        });
      }
      if (method === "resources/list") {
        return json(req, res, 200, {
          jsonrpc: "2.0",
          id,
          result: {
            resources: [{ uri: "eidola://tokens", name: "Design Tokens", mimeType: "application/json" }],
          },
        });
      }
      if (method === "resources/read") {
        return json(req, res, 200, {
          jsonrpc: "2.0",
          id,
          result: {
            contents: [{ uri: params?.uri || "eidola://tokens", mimeType: "application/json", text: JSON.stringify(UNITS.tokens.fn()) }],
          },
        });
      }
      return json(req, res, 200, { jsonrpc: "2.0", id, result: {} });
    }
    if (req.method === "GET") {
      const rel = (req.url || "/").split("?")[0];
      const name = rel === "/" ? "eidola-home-v4_ag.html" : path.basename(rel);
      const fp = path.join(DIR, name);
      if (/\.(html|md|json|mjs|js|css)$/.test(name) && fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        const ct = name.endsWith(".html") ? "text/html; charset=utf-8" : name.endsWith(".json") ? "application/json" : "text/plain; charset=utf-8";
        res.writeHead(200, { "content-type": ct, ...cors(req) });
        return fs.createReadStream(fp).pipe(res);
      }
    }
    json(req, res, 404, { error: "not found" });
  })
  .listen(PORT, () => console.log(`Eidola head + bridge listening on http://localhost:${PORT} (and /mcp)`));
