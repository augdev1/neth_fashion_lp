import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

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

function startTestServer() {
  const server = http.createServer((req, res) => {
    const cleanUrl = (req.url || "/").split("?")[0];
    let relPath = cleanUrl === "/" ? "index.html" : cleanUrl.replace(/^\/+/, "");
    let fullPath = path.join(ROOT, relPath);

    if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
      if (!relPath.endsWith(".html") && fs.existsSync(`${fullPath}.html`)) {
        fullPath = `${fullPath}.html`;
      } else {
        res.writeHead(404);
        res.end("Not Found");
        return;
      }
    }

    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    fs.createReadStream(fullPath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function run() {
  const { server, baseUrl } = await startTestServer();
  const browser = await chromium.launch({ headless: true });

  const viewports = [
    { name: "Desktop", width: 1440, height: 900 },
    { name: "Mobile", width: 390, height: 844 }
  ];

  try {
    for (const vp of viewports) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }
      });
      const page = await context.newPage();

      const errors = [];
      page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
      page.on("console", (msg) => {
        if (msg.type() === "error") {
          errors.push(`console.error: ${msg.text()}`);
        }
      });

      // --- 1. Validar index.html ---
      await page.goto(`${baseUrl}/`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#featured-looks-grid article");

      // Zero overflow horizontal
      const overflowIndex = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= window.innerWidth;
      });
      assert.ok(overflowIndex, `[${vp.name}] Overflow horizontal detectado em index.html`);

      // Logo & Favicon presentes
      const logoOk = await page.evaluate(() => {
        const img = document.querySelector('header img[src*="logo.svg"]');
        const icon = document.querySelector('link[rel="icon"]');
        return Boolean(img && img.complete && img.naturalWidth > 0 && icon);
      });
      assert.ok(logoOk, `[${vp.name}] Logo ou favicon não carregou corretamente`);

      // CTAs WhatsApp padronizados
      const waLinksValid = await page.evaluate(() => {
        const links = Array.from(document.querySelectorAll("[data-wa-link]"));
        return (
          links.length >= 3 &&
          links.every((a) => a.getAttribute("href")?.startsWith("https://wa.me/5592991296334"))
        );
      });
      assert.ok(waLinksValid, `[${vp.name}] Links WhatsApp não padronizados`);

      // Scroll para testar glasmorfismo, parallax e scroll reveal
      await page.evaluate(() => window.scrollTo(0, 600));
      await page.waitForTimeout(350);

      const scrollEffects = await page.evaluate(() => {
        const headerScrolled = document
          .getElementById("site-header")
          ?.classList.contains("header-scrolled");
        const visibleReveals = document.querySelectorAll(".reveal-on-scroll.is-visible").length;
        const parallaxEl = document.querySelector("[data-parallax]");
        const parallaxTransform = parallaxEl ? parallaxEl.style.transform : "";
        return { headerScrolled, visibleReveals, parallaxTransform };
      });

      assert.ok(scrollEffects.headerScrolled, `[${vp.name}] Glasmorfismo no header não ativou ao rolar`);
      assert.ok(scrollEffects.visibleReveals >= 1, `[${vp.name}] Scroll reveal não ativou elementos`);
      if (vp.width >= 768) {
        assert.ok(
          scrollEffects.parallaxTransform.includes("translate3d"),
          `[${vp.name}] Parallax GPU (translate3d) não atualizou no scroll`
        );
      }

      // Menu hambúrguer no Mobile
      if (vp.name === "Mobile") {
        const menuBtn = page.locator("#mobile-menu-btn");
        assert.equal(await menuBtn.getAttribute("aria-expanded"), "false");
        await menuBtn.click();
        assert.equal(await menuBtn.getAttribute("aria-expanded"), "true");
        const isMenuVisible = await page.locator("#mobile-menu").isVisible();
        assert.ok(isMenuVisible, "Menu mobile não abriu ao clicar no botão hambúrguer");
      }

      // --- 2. Validar catalogo.html (cleanUrls /catalogo) ---
      await page.goto(`${baseUrl}/catalogo`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector("#looks-grid article");

      const overflowCatalog = await page.evaluate(() => {
        return document.documentElement.scrollWidth <= window.innerWidth;
      });
      assert.ok(overflowCatalog, `[${vp.name}] Overflow horizontal detectado em catalogo.html`);

      // Testar filtro + tamanho + adicionar à sacola
      await page.locator('#occasion-filters button:has-text("Natal")').click();
      const natalCount = await page.locator("#looks-grid article").count();
      assert.ok(natalCount >= 1 && natalCount < 6, `[${vp.name}] Filtro Natal não filtrou os looks`);

      await page.locator("#looks-grid article .add-to-bag-btn").first().click();
      const bagCount = await page.locator("#header-bag-count").textContent();
      assert.equal(bagCount?.trim(), "1", `[${vp.name}] Item não foi adicionado à sacola de reserva`);

      assert.equal(errors.length, 0, `[${vp.name}] Erros no console/página: ${errors.join("; ")}`);
      await context.close();
      console.log(`✔ [${vp.name}] Todos os testes E2E passaram.`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error("✖ Falha no Test Harness:", err);
  process.exit(1);
});
