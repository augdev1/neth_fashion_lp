(function () {
  const cfg = window.NETH_CONFIG;
  if (!cfg) return;

  function formatBRL(val) {
    return val.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function buildDirectWaUrl(customText) {
    const text =
      customText ||
      `Olá, *${cfg.storeName}*! Vi a coleção de Natal & Réveillon e gostaria de atendimento.`;
    return `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(text)}`;
  }

  // 1. Padronização dos links de WhatsApp & Maps
  document.querySelectorAll("[data-wa-link]").forEach((el) => {
    const customMsg = el.getAttribute("data-wa-msg");
    el.setAttribute("href", buildDirectWaUrl(customMsg || undefined));
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
  });

  document.querySelectorAll("[data-maps-link]").forEach((el) => {
    el.setAttribute("href", cfg.googleMapsUrl);
    el.setAttribute("target", "_blank");
    el.setAttribute("rel", "noopener noreferrer");
  });

  // 2. Glasmorfismo no Header + Barra de Progresso de Scroll
  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress");

  function updateScrollUI() {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (header) {
      if (scrollY > 20) {
        header.classList.add("header-scrolled");
      } else {
        header.classList.remove("header-scrolled");
      }
    }

    if (progressBar) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
  }

  window.addEventListener("scroll", updateScrollUI, { passive: true });
  updateScrollUI();

  // 3. Menu Hambúrguer Acessível (Mobile)
  const menuBtn = document.getElementById("mobile-menu-btn");
  const mobileMenu = document.getElementById("mobile-menu");

  if (menuBtn && mobileMenu) {
    menuBtn.addEventListener("click", () => {
      const isExpanded = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!isExpanded));
      mobileMenu.classList.toggle("hidden", isExpanded);
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        menuBtn.setAttribute("aria-expanded", "false");
        mobileMenu.classList.add("hidden");
      });
    });
  }

  // 4. IntersectionObserver para Staggered Scroll Reveal
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const revealEls = document.querySelectorAll(".reveal-on-scroll");

  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  // 5. Parallax GPU via requestAnimationFrame (translate3d)
  const parallaxEls = Array.from(document.querySelectorAll("[data-parallax]"));
  if (parallaxEls.length > 0 && !prefersReducedMotion) {
    let ticking = false;

    function applyParallax() {
      const vh = window.innerHeight || 900;
      parallaxEls.forEach((el) => {
        const speed = parseFloat(el.getAttribute("data-parallax")) || 0.12;
        const rect = el.getBoundingClientRect();
        const centerOffset = rect.top + rect.height / 2 - vh / 2;
        const translateY = Math.max(-45, Math.min(45, -centerOffset * speed));
        el.style.transform = `translate3d(0, ${translateY.toFixed(2)}px, 0)`;
      });
      ticking = false;
    }

    window.addEventListener(
      "scroll",
      () => {
        if (!ticking) {
          window.requestAnimationFrame(applyParallax);
          ticking = true;
        }
      },
      { passive: true }
    );
    applyParallax();
  }

  // 6. Destaques na Landing Page (index.html)
  const featuredGrid = document.getElementById("featured-looks-grid");
  if (featuredGrid) {
    const featuredProducts = cfg.products.filter((p) => p.featured).slice(0, 3);
    featuredGrid.innerHTML = featuredProducts
      .map(
        (prod, idx) => `
      <article class="animated-border-card reveal-on-scroll" style="--reveal-delay: ${idx * 110}ms;">
        <div class="animated-border-inner flex flex-col justify-between">
          <div>
            <div class="relative aspect-[4/4.2] bg-[#F2EDE4] overflow-hidden">
              <img
                src="${prod.image}"
                alt="${prod.name} — ${prod.occasion} Neth Fashion Manaus"
                loading="lazy"
                class="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
              />
              <span class="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#171513] font-mono text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                ${prod.badge}
              </span>
            </div>
            <div class="p-6">
              <h3 class="font-display font-bold text-2xl text-[#171513] leading-snug">${prod.name}</h3>
              <p class="font-mono font-bold text-lg text-[#B84A39] mt-1">${formatBRL(prod.price)}</p>
              <p class="text-sm text-gray-600 mt-2 leading-relaxed">${prod.desc}</p>
            </div>
          </div>
          <div class="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
            <span class="font-mono text-xs font-semibold text-gray-500 uppercase">Tam: ${prod.sizes.join(" • ")}</span>
            <a
              href="catalogo.html?look=${prod.id}"
              class="touch-target inline-flex items-center justify-center rounded-xl bg-[#171513] hover:bg-[#856133] text-white font-bold text-xs uppercase tracking-wider px-4 py-2.5 transition"
            >
              Reservar →
            </a>
          </div>
        </div>
      </article>
    `
      )
      .join("");

    // Re-observar cards dinâmicos
    if (!prefersReducedMotion && "IntersectionObserver" in window) {
      const cardObserver = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.1 }
      );
      featuredGrid.querySelectorAll(".reveal-on-scroll").forEach((el) => cardObserver.observe(el));
    } else {
      featuredGrid.querySelectorAll(".reveal-on-scroll").forEach((el) => el.classList.add("is-visible"));
    }
  }

  // 7. Catálogo Completo & Sacola de Reserva (catalogo.html)
  const looksGrid = document.getElementById("looks-grid");
  const filtersContainer = document.getElementById("occasion-filters");

  if (looksGrid && filtersContainer) {
    let activeOccasion = "Todos";
    const selectedSizes = {};
    let reservationBag = [];
    let deliveryMode = "Entrega Delivery (Manaus)";

    const occasions = ["Todos", ...new Set(cfg.products.map((p) => p.occasion))];

    function renderFilters() {
      filtersContainer.innerHTML = "";
      occasions.forEach((occ) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `touch-target shrink-0 whitespace-nowrap rounded-full border border-[#E5E7EB] px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
          activeOccasion === occ
            ? "filter-tab-active"
            : "bg-white text-[#171513] hover:border-[#171513]"
        }`;
        btn.textContent = occ === "Todos" ? "Todos os Looks" : occ;
        btn.addEventListener("click", () => {
          activeOccasion = occ;
          renderFilters();
          renderLooks();
        });
        filtersContainer.appendChild(btn);
      });
    }

    function renderLooks() {
      const filtered =
        activeOccasion === "Todos"
          ? cfg.products
          : cfg.products.filter((p) => p.occasion === activeOccasion);

      looksGrid.innerHTML = "";

      filtered.forEach((prod, idx) => {
        if (!selectedSizes[prod.id]) {
          selectedSizes[prod.id] = prod.sizes[0];
        }

        const card = document.createElement("article");
        card.className = "animated-border-card";
        card.style.setProperty("--reveal-delay", `${idx * 60}ms`);

        const sizesHTML = prod.sizes
          .map((sz) => {
            const isSelected = selectedSizes[prod.id] === sz;
            return `
              <button
                type="button"
                data-prod-id="${prod.id}"
                data-size="${sz}"
                aria-label="Selecionar tamanho ${sz} para ${prod.name}"
                class="size-selector touch-target w-11 h-11 rounded-xl border border-[#E5E7EB] font-mono text-xs font-bold transition cursor-pointer ${
                  isSelected
                    ? "size-btn-active"
                    : "bg-[#F8FAFC] text-[#171513] hover:border-[#171513]"
                }"
              >
                ${sz}
              </button>
            `;
          })
          .join("");

        card.innerHTML = `
          <div class="animated-border-inner flex flex-col justify-between">
            <div>
              <div class="relative aspect-[4/4.2] bg-[#F2EDE4] overflow-hidden">
                <img
                  src="${prod.image}"
                  alt="${prod.name} — ${prod.occasion} Neth Fashion"
                  loading="lazy"
                  class="w-full h-full object-cover"
                />
                <span class="absolute top-3 left-3 bg-white/95 backdrop-blur-sm text-[#171513] font-mono text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full shadow-sm">
                  ${prod.badge}
                </span>
              </div>

              <div class="p-5 pb-3">
                <h3 class="font-display font-bold text-2xl text-[#171513] leading-snug">
                  ${prod.name}
                </h3>
                <p class="font-mono font-bold text-lg text-[#B84A39] mt-1">
                  ${formatBRL(prod.price)}
                </p>
                <p class="text-sm text-gray-600 mt-2 leading-relaxed">
                  ${prod.desc}
                </p>
              </div>
            </div>

            <div class="p-5 pt-3 border-t border-gray-100 space-y-3.5">
              <div>
                <span class="font-mono text-[11px] font-bold uppercase text-gray-500 block mb-2">
                  ESCOLHA O TAMANHO:
                </span>
                <div class="flex flex-wrap gap-2">
                  ${sizesHTML}
                </div>
              </div>

              <button
                type="button"
                data-add-id="${prod.id}"
                class="add-to-bag-btn touch-target w-full rounded-xl bg-[#171513] hover:bg-[#856133] text-white font-bold text-xs uppercase tracking-wider py-3.5 px-4 flex items-center justify-center gap-2 transition cursor-pointer"
              >
                <span>+ Reservar Tamanho ${selectedSizes[prod.id]}</span>
              </button>
            </div>
          </div>
        `;

        looksGrid.appendChild(card);
      });

      looksGrid.querySelectorAll(".size-selector").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pId = Number(btn.getAttribute("data-prod-id"));
          const sz = btn.getAttribute("data-size");
          selectedSizes[pId] = sz;
          renderLooks();
        });
      });

      looksGrid.querySelectorAll(".add-to-bag-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pId = Number(btn.getAttribute("data-add-id"));
          const product = cfg.products.find((p) => p.id === pId);
          const chosenSize = selectedSizes[pId];

          const existing = reservationBag.find(
            (item) => item.id === pId && item.size === chosenSize
          );
          if (existing) {
            existing.qty += 1;
          } else {
            reservationBag.push({
              id: product.id,
              name: product.name,
              size: chosenSize,
              price: product.price,
              qty: 1
            });
          }

          renderBag();
          const bagSection = document.getElementById("sacola-reserva");
          if (bagSection) {
            bagSection.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth" });
          }
        });
      });
    }

    function renderBag() {
      const listEl = document.getElementById("bag-items-list");
      const totalEl = document.getElementById("bag-total");
      const headerCountEl = document.getElementById("header-bag-count");
      const mobileCountEl = document.getElementById("mobile-bar-count");
      const mobileTotalEl = document.getElementById("mobile-bar-total");
      const clearBtn = document.getElementById("btn-clear-bag");

      const totalQty = reservationBag.reduce((acc, item) => acc + item.qty, 0);
      const totalValue = reservationBag.reduce((acc, item) => acc + item.price * item.qty, 0);

      if (headerCountEl) headerCountEl.textContent = totalQty;
      if (mobileCountEl) {
        mobileCountEl.textContent = `${totalQty} ${totalQty === 1 ? "PEÇA" : "PEÇAS"} NA RESERVA`;
      }
      if (totalEl) totalEl.textContent = formatBRL(totalValue);
      if (mobileTotalEl) mobileTotalEl.textContent = formatBRL(totalValue);

      if (!listEl) return;

      if (reservationBag.length === 0) {
        if (clearBtn) clearBtn.classList.add("hidden");
        listEl.innerHTML =
          '<p class="text-gray-600 text-sm sm:text-base">Nenhuma peça adicionada ainda. Escolha um tamanho nos looks acima para reservar.</p>';
        return;
      }

      if (clearBtn) clearBtn.classList.remove("hidden");
      listEl.innerHTML = "";

      reservationBag.forEach((item, idx) => {
        const row = document.createElement("div");
        row.className =
          "flex items-center justify-between gap-3 bg-white border border-[#E5E7EB] rounded-xl p-3.5";
        row.innerHTML = `
          <div>
            <span class="font-bold text-sm sm:text-base text-[#171513] block">${item.qty}x ${item.name}</span>
            <span class="font-mono text-xs font-bold text-[#856133] uppercase">
              Tamanho: ${item.size} • ${formatBRL(item.price * item.qty)}
            </span>
          </div>
          <button
            type="button"
            aria-label="Remover ${item.name} da reserva"
            class="touch-target text-xs font-mono font-bold text-[#B84A39] hover:underline px-3 py-2 cursor-pointer"
          >
            Remover
          </button>
        `;
        row.querySelector("button").addEventListener("click", () => {
          reservationBag.splice(idx, 1);
          renderBag();
        });
        listEl.appendChild(row);
      });
    }

    const clearBagBtn = document.getElementById("btn-clear-bag");
    if (clearBagBtn) {
      clearBagBtn.addEventListener("click", () => {
        reservationBag = [];
        renderBag();
      });
    }

    const deliveryBtns = document.querySelectorAll(".delivery-pill");
    const bairroWrapper = document.getElementById("bairro-wrapper");

    deliveryBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        deliveryBtns.forEach((b) => b.classList.remove("delivery-pill-active"));
        btn.classList.add("delivery-pill-active");
        deliveryMode = btn.getAttribute("data-delivery");
        if (bairroWrapper) {
          bairroWrapper.style.display = deliveryMode.startsWith("Retirar") ? "none" : "block";
        }
      });
    });

    const sendBtn = document.getElementById("btn-send-reservation");
    if (sendBtn) {
      sendBtn.addEventListener("click", () => {
        const alertBox = document.getElementById("bag-alert");
        const clientName = (document.getElementById("client-name")?.value || "").trim();
        const clientBairro = (document.getElementById("client-bairro")?.value || "").trim();

        if (reservationBag.length === 0) {
          if (alertBox) {
            alertBox.textContent =
              "Escolha pelo menos 1 look e tamanho na vitrine acima antes de enviar.";
            alertBox.classList.remove("hidden");
          }
          return;
        }
        if (alertBox) alertBox.classList.add("hidden");

        const totalValue = reservationBag.reduce((acc, item) => acc + item.price * item.qty, 0);
        const itemsFormatted = reservationBag.map(
          (item) =>
            `• ${item.qty}x *${item.name}* (Tam: *${item.size}*) — ${formatBRL(
              item.price * item.qty
            )}`
        );

        const lines = [
          `Olá, *${cfg.storeName}*! Quero reservar estas peças da coleção de fim de ano:`,
          "--------------------------------",
          ...itemsFormatted,
          "--------------------------------",
          `*Total estimado:* ${formatBRL(totalValue)}`,
          `*Recebimento:* ${deliveryMode}`,
          clientName ? `*Cliente:* ${clientName}` : null,
          deliveryMode.startsWith("Entrega") && clientBairro ? `*Bairro:* ${clientBairro}` : null,
          "--------------------------------",
          "Consegue confirmar a disponibilidade pra mim?"
        ].filter(Boolean);

        const url = `https://wa.me/${cfg.whatsappNumber}?text=${encodeURIComponent(
          lines.join("\n")
        )}`;
        window.open(url, "_blank", "noopener,noreferrer");
      });
    }

    renderFilters();
    renderLooks();
    renderBag();
  }
})();
