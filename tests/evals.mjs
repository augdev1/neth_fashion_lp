import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  assert.ok(fs.existsSync(full), `Arquivo obrigatório ausente: ${relPath}`);
  return fs.readFileSync(full, "utf-8");
}

console.log("Executando Evals — Neth Fashion LP...");

// 1. Arquivos obrigatórios
const requiredFiles = [
  "index.html",
  "catalogo.html",
  "css/styles.css",
  "js/data.js",
  "js/app.js",
  "js/cache.js",
  "assets/logo.svg",
  "vercel.json",
  ".github/workflows/ci.yml"
];
for (const file of requiredFiles) {
  assert.ok(fs.existsSync(path.join(ROOT, file)), `Falta arquivo obrigatório: ${file}`);
}

const indexHtml = readText("index.html");
const catalogoHtml = readText("catalogo.html");
const stylesCss = readText("css/styles.css");
const dataJs = readText("js/data.js");
const cacheJs = readText("js/cache.js");
const vercelRaw = readText("vercel.json");

// 2. Integridade do vercel.json
const vercel = JSON.parse(vercelRaw);
assert.equal(vercel.cleanUrls, true, "vercel.json deve ter cleanUrls: true");
const allHeaders = (vercel.headers || []).flatMap((rule) => rule.headers || []);
const headerKeys = new Set(allHeaders.map((h) => h.key));
assert.ok(headerKeys.has("X-Content-Type-Options"), "Header X-Content-Type-Options ausente");
assert.ok(headerKeys.has("X-Frame-Options"), "Header X-Frame-Options ausente");
assert.ok(headerKeys.has("Referrer-Policy"), "Header Referrer-Policy ausente");
assert.ok(
  allHeaders.some((h) => h.key === "Cache-Control" && h.value.includes("immutable")),
  "Cache-Control immutable ausente para assets/imagens"
);
assert.ok(
  allHeaders.some((h) => h.key === "Cache-Control" && h.value.includes("must-revalidate")),
  "Cache-Control must-revalidate ausente para HTML"
);

// 3. Dados reais do negócio
assert.ok(indexHtml.includes("Neth Fashion"), "Nome do negócio ausente em index.html");
assert.ok(indexHtml.includes("99129-6334"), "Telefone real ausente em index.html");
assert.ok(indexHtml.includes("Parque das Laranjeiras"), "Bairro real ausente em index.html");
assert.ok(dataJs.includes("5592991296334"), "Número WhatsApp real ausente em js/data.js");
assert.ok(dataJs.includes("Rua Barão de Cocais, 290"), "Endereço real ausente em js/data.js");

// 4. Tokens 60-30-10, @property --border-angle, Ken Burns e prefers-reduced-motion
assert.ok(stylesCss.includes(":root"), ":root ausente em css/styles.css");
assert.ok(stylesCss.includes("--bg-base-60"), "Token 60% ausente");
assert.ok(stylesCss.includes("--secondary-ink-30"), "Token 30% ausente");
assert.ok(stylesCss.includes("--accent-cta-10"), "Token 10% ausente");
assert.ok(stylesCss.includes("@property --border-angle"), "@property --border-angle ausente");
assert.ok(stylesCss.includes("conic-gradient"), "conic-gradient ausente");
assert.ok(stylesCss.includes("kenBurnsCycle"), "Animação Ken Burns ausente");
assert.ok(
  stylesCss.includes("@media (prefers-reduced-motion: reduce)"),
  "Regra prefers-reduced-motion ausente"
);

// 5. Acessibilidade e Marca
for (const [name, html] of [
  ["index.html", indexHtml],
  ["catalogo.html", catalogoHtml]
]) {
  assert.ok(html.includes('lang="pt-BR"'), `${name}: lang="pt-BR" ausente`);
  assert.ok(html.includes('name="viewport"'), `${name}: meta viewport ausente`);
  assert.ok(html.includes('rel="icon"'), `${name}: favicon rel="icon" ausente`);
  assert.ok(html.includes("assets/logo.svg"), `${name}: logo oficial ausente`);
}
assert.ok(indexHtml.includes('aria-expanded="false"'), "Menu hambúrguer sem aria-expanded");

// 6. Arquitetura limpa na LP principal (sem formulários de login/cadastro ou busca)
assert.ok(!/<form\b/i.test(indexHtml), "index.html não deve conter formulários de login/cadastro");
assert.ok(
  !/type=["']search["']/i.test(indexHtml) && !/type=["']password["']/i.test(indexHtml),
  "index.html não deve conter barra de pesquisa ou campo de senha"
);

// 7. Cache silencioso sem texto técnico no rodapé
assert.ok(cacheJs.includes("localStorage"), "localStorage ausente em js/cache.js");
assert.ok(cacheJs.includes("caches.open"), "CacheStorage API ausente em js/cache.js");
assert.ok(cacheJs.includes("no-cors"), "mode: 'no-cors' ausente em js/cache.js");
const footerMatch = indexHtml.match(/<footer[\s\S]*?<\/footer>/i);
assert.ok(footerMatch, "Footer ausente em index.html");
assert.ok(
  !/CacheStorage|localStorage|Service Worker/i.test(footerMatch[0]),
  "Rodapé não deve exibir textos técnicos de cache"
);

console.log("✔ Todos os evals passaram com sucesso.");
