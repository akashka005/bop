import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { Readable } from "stream";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const API_BASE = (process.env.BOP_API_URL || "http://127.0.0.1:8000").replace(/\/$/, "");
const isProd = process.env.NODE_ENV === "production";

app.use("/api/v1", async (req, res) => {
  const targetUrl = `${API_BASE}${req.originalUrl}`;
  try {
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.headers)) {
      if (!v) continue;
      const lower = k.toLowerCase();
      if (lower === "host" || lower === "connection" || lower === "content-length") {
        continue;
      }
      headers[k] = Array.isArray(v) ? v.join(", ") : v;
    }

    const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
    let bodyBuffer: Buffer | undefined;
    if (hasBody) {
      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      bodyBuffer = Buffer.concat(chunks);
    }

    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body: hasBody && bodyBuffer ? new Uint8Array(bodyBuffer) : undefined,
    });

    res.status(upstream.status);
    upstream.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === "transfer-encoding" || lower === "connection") return;
      res.setHeader(key, value);
    });

    if (upstream.body) {
      const nodeStream = Readable.fromWeb(upstream.body as never);
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch (err) {
    res.status(502).json({
      error: {
        code: "BACKEND_UNREACHABLE",
        message: `Could not reach BOP FastAPI backend at ${API_BASE}. Make sure the backend server is running.`,
        request_id: "proxy_err",
        details: { cause: err instanceof Error ? err.message : "unknown" },
      },
    });
  }
});

app.get("/robots.txt", (_req, res) => {
  const origin = process.env.APP_URL || `http://localhost:${PORT}`;
  res.type("text/plain").send(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
});

app.get("/sitemap.xml", async (_req, res) => {
  const origin = (process.env.APP_URL || `http://localhost:${PORT}`).replace(/\/$/, "");
  let slugs: string[] = [];
  try {
    const resp = await fetch(`${API_BASE}/api/v1/tools`);
    if (resp.ok) {
      const data = (await resp.json()) as { items?: Array<{ id: string }> };
      slugs = (data.items || []).map((t) => t.id);
    }
  } catch {
    slugs = [];
  }

  const urls = [
    "/",
    "/explore",
    "/categories",
    "/ai-studio",
    "/about",
    ...slugs.map((slug) => `/tools/${slug}`),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${origin}${u}</loc></url>`).join("\n")}
</urlset>`;
  res.type("application/xml").send(xml);
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`bop. frontend listening on http://localhost:${PORT} (API proxy -> ${API_BASE})`);
  });
}

startServer();