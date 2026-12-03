import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const PORT = Number(process.env.PORT || 8080);
const ROOT = process.cwd();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8"
};

function getLocalWifiIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name] || []) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "127.0.0.1";
}

function resolveFilePath(reqUrl) {
  const cleanUrl = (reqUrl || "/").split("?")[0];
  let relPath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
  let fullPath = path.join(ROOT, relPath);

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    if (!relPath.endsWith(".html") && fs.existsSync(`${fullPath}.html`)) {
      fullPath = `${fullPath}.html`;
    } else if (fs.existsSync(path.join(fullPath, "index.html"))) {
      fullPath = path.join(fullPath, "index.html");
    }
  }
  return fullPath;
}

const server = http.createServer((req, res) => {
  const filePath = resolveFilePath(req.url);
  if (!filePath.startsWith(ROOT) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, "0.0.0.0", () => {
  const ip = getLocalWifiIp();
  console.log(`\nPreview Neth Fashion ativo em:`);
  console.log(`  Local:   http://localhost:${PORT}`);
  console.log(`  Celular: http://${ip}:${PORT}\n`);
});
