/* Shared behavior: navigation, footer, document viewer (lightbox), scroll effects. */

const PAGES = [
  { href: "index.html",           label: "Home" },
  { href: "who-was-kowerda.html", label: "Who Was Kowerda" },
  { href: "timeline.html",        label: "Timeline" },
  { href: "private-bill.html",    label: "The Private Bill" },
  { href: "why-walter.html",      label: "Why Walter" },
  { href: "what-it-reveals.html", label: "What It Reveals" },
  { href: "documents.html",       label: "The Documents" },
  { href: "sources.html",         label: "Sources" },
];

/* The landing-page clipping is not part of the two master documents. */
DOCS["clipping-1956"] = {
  doc: 2, page: 16, date: "Mar 19, 1956", type: "Clipping",
  title: "\"U.S. Entry Voted To Envoy Killer\"",
  desc: "Washington Star, March 19, 1956. The Senate passes the bill and sends it to the White House. Annotated by hand \"Wash. Star 3-19-56 HR 6617.\" Note: the article gives the date of the shooting as June 27, 1927; it was actually June 7, 1927, as the House report records.",
  img: "images/clipping-1956.jpg", thumb: "images/thumbs/clipping-1956.jpg",
};
const imgOf = (id) => DOCS[id].img || docImg(id);
const thumbOf = (id) => DOCS[id].thumb || docThumb(id);
const docLabel = (id) => `Master Doc ${DOCS[id].doc}, p. ${DOCS[id].page}`;

/* ---------- Nav + footer ---------- */
function buildChrome() {
  const here = location.pathname.split("/").pop() || "index.html";
  const nav = document.createElement("nav");
  nav.className = "nav";
  nav.innerHTML = `
    <div class="nav-inner">
      <a class="brand" href="index.html">BORIS <span>KOWERDA</span></a>
      <button class="nav-toggle" aria-expanded="false" aria-controls="nav-links">Menu</button>
      <ul class="nav-links" id="nav-links">
        ${PAGES.map(p => `<li><a href="${p.href}"${p.href === here ? ' aria-current="page"' : ""}>${p.label}</a></li>`).join("")}
      </ul>
    </div>`;
  document.body.prepend(nav);
  const toggle = nav.querySelector(".nav-toggle");
  const links = nav.querySelector(".nav-links");
  toggle.addEventListener("click", () => {
    const open = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });

  /* Next-page link at the bottom of every page except the last */
  const i = PAGES.findIndex(p => p.href === here);
  const main = document.querySelector("main");
  if (main && i >= 0) {
    const prev = PAGES[i - 1], next = PAGES[i + 1];
    const div = document.createElement("div");
    div.className = "wrap";
    div.innerHTML = `<div class="next">
      ${prev ? `<a href="${prev.href}"><span class="label">← Previous</span><span class="title">${prev.label}</span></a>` : "<span></span>"}
      ${next ? `<a href="${next.href}" style="text-align:right"><span class="label">Next →</span><span class="title">${next.label}</span></a>` : ""}
    </div>`;
    main.append(div);
  }

  const footer = document.createElement("footer");
  footer.innerHTML = `
    <div class="wrap">
      <div><b>HIST 137 Final Project</b><br>Coming to America: U.S. Immigration History</div>
      <div>Created by Andrew Clark, Cullen Kingston, and Noah Pelham</div>
      <div>Documents: Lehigh University Special Collections,<br>Papers of Congressman Francis E. Walter (SC MS 0065)</div>
    </div>`;
  document.body.append(footer);
}

/* ---------- Lightbox document viewer ---------- */
const LB = { list: [], index: 0, scale: 1, x: 0, y: 0 };

function buildLightbox() {
  const el = document.createElement("div");
  el.className = "lightbox";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "Document viewer");
  el.innerHTML = `
    <div class="lb-stage">
      <span class="lb-hint">Click to zoom · drag to move · ← → to browse · Esc to close</span>
      <img alt="">
      <button class="lb-btn lb-prev" aria-label="Previous document">‹</button>
      <button class="lb-btn lb-next" aria-label="Next document">›</button>
      <div class="lb-zoom">
        <button class="lb-btn" data-z="-1" aria-label="Zoom out">−</button>
        <button class="lb-btn" data-z="0" aria-label="Reset zoom">⤢</button>
        <button class="lb-btn" data-z="1" aria-label="Zoom in">+</button>
      </div>
    </div>
    <aside class="lb-side">
      <div class="lb-counter"></div>
      <div class="meta"></div>
      <h3></h3>
      <p class="desc"></p>
      <div class="src"></div>
    </aside>
    <button class="lb-btn lb-close" aria-label="Close viewer">✕</button>`;
  document.body.append(el);

  const stage = el.querySelector(".lb-stage");
  const img = stage.querySelector("img");
  const apply = () => { img.style.transform = `translate(${LB.x}px, ${LB.y}px) scale(${LB.scale})`; stage.classList.toggle("zoomed", LB.scale > 1); };
  const zoom = (s) => { LB.scale = Math.min(5, Math.max(1, s)); if (LB.scale === 1) { LB.x = 0; LB.y = 0; } apply(); };
  LB.reset = () => { LB.scale = 1; LB.x = 0; LB.y = 0; apply(); };

  el.querySelector(".lb-close").onclick = closeLightbox;
  el.querySelector(".lb-prev").onclick = (e) => { e.stopPropagation(); step(-1); };
  el.querySelector(".lb-next").onclick = (e) => { e.stopPropagation(); step(1); };
  el.querySelectorAll("[data-z]").forEach(b => b.onclick = (e) => {
    e.stopPropagation();
    const z = +b.dataset.z; z === 0 ? LB.reset() : zoom(LB.scale + z * 0.75);
  });

  let drag = null, moved = false;
  stage.addEventListener("pointerdown", (e) => {
    if (e.target !== img) return;
    drag = { sx: e.clientX, sy: e.clientY, x: LB.x, y: LB.y }; moved = false;
    img.setPointerCapture(e.pointerId);
  });
  stage.addEventListener("pointermove", (e) => {
    if (!drag || LB.scale === 1) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (Math.abs(dx) + Math.abs(dy) > 4) { moved = true; stage.classList.add("dragging"); }
    LB.x = drag.x + dx; LB.y = drag.y + dy; apply();
  });
  stage.addEventListener("pointerup", (e) => {
    stage.classList.remove("dragging");
    if (drag && !moved && e.target === img) zoom(LB.scale > 1 ? 1 : 2.4);
    drag = null;
  });
  stage.addEventListener("click", (e) => { if (e.target === stage) closeLightbox(); });
  stage.addEventListener("wheel", (e) => { e.preventDefault(); zoom(LB.scale - e.deltaY * 0.002); }, { passive: false });

  document.addEventListener("keydown", (e) => {
    if (!el.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "+" || e.key === "=") zoom(LB.scale + 0.75);
    if (e.key === "-") zoom(LB.scale - 0.75);
  });
  LB.el = el;
}

function showDoc() {
  const id = LB.list[LB.index], d = DOCS[id], el = LB.el;
  const img = el.querySelector(".lb-stage img");
  img.src = imgOf(id);
  img.alt = d.title;
  el.querySelector(".lb-counter").textContent = LB.list.length > 1 ? `${LB.index + 1} of ${LB.list.length}` : "";
  el.querySelector(".meta").textContent = `${d.date} · ${d.type}`;
  el.querySelector("h3").textContent = d.title;
  el.querySelector(".desc").textContent = d.desc;
  el.querySelector(".src").textContent = `Master Document ${d.doc}, PDF page ${d.page}. Lehigh University Special Collections, Papers of Congressman Francis E. Walter.`;
  const multi = LB.list.length > 1;
  el.querySelector(".lb-prev").style.display = multi ? "" : "none";
  el.querySelector(".lb-next").style.display = multi ? "" : "none";
  LB.reset();
}
function step(n) { LB.index = (LB.index + n + LB.list.length) % LB.list.length; showDoc(); }
function openLightbox(list, index = 0) {
  LB.list = list; LB.index = index; LB.lastFocus = document.activeElement;
  LB.el.classList.add("open"); document.body.style.overflow = "hidden";
  showDoc(); LB.el.querySelector(".lb-close").focus();
}
function closeLightbox() {
  LB.el.classList.remove("open"); document.body.style.overflow = "";
  if (LB.lastFocus) LB.lastFocus.focus();
}

/* Any element with data-doc="id" opens the viewer; data-set="id1,id2" sets the browsable group. */
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-doc]");
  if (!t) return;
  e.preventDefault(); e.stopPropagation();
  const id = t.dataset.doc;
  const list = t.dataset.set ? t.dataset.set.split(",") : [id];
  openLightbox(list, Math.max(0, list.indexOf(id)));
});
document.addEventListener("keydown", (e) => {
  const t = e.target.closest && e.target.closest("[data-doc]");
  if (t && (e.key === "Enter" || e.key === " ") && t.tagName !== "BUTTON") { e.preventDefault(); t.click(); }
});

/* Helper used by pages to render an inline document card */
function docInline(id, set) {
  const d = DOCS[id];
  return `<div class="doc-inline" tabindex="0" role="button" data-doc="${id}"${set ? ` data-set="${set}"` : ""}>
    <img src="${thumbOf(id)}" alt="${d.title.replace(/"/g, "&quot;")}" loading="lazy">
    <div><span class="meta">${d.date} · ${docLabel(id)}</span><b>${d.title}</b><span class="d">${d.desc}</span></div>
  </div>`;
}

/* ---------- Scroll reveal + table-of-contents highlight ---------- */
function setupReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(n => io.observe(n));
  window.revealObserver = io;
}
function setupToc() {
  const links = [...document.querySelectorAll(".toc a")];
  if (!links.length) return;
  const heads = links.map(a => document.querySelector(a.getAttribute("href")));
  const onScroll = () => {
    let cur = 0;
    heads.forEach((h, i) => { if (h && h.getBoundingClientRect().top < 160) cur = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === cur));
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
}

document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll("[data-inline-doc]").forEach(n => {
    n.outerHTML = docInline(n.dataset.inlineDoc, n.dataset.set);
  });
  buildChrome();
  buildLightbox();
  setupReveal();
  setupToc();
});
