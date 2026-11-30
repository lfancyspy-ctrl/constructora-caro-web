(function () {
  "use strict";
  const C = window.CARO_CONFIG || {};
  const CATEGORIAS = ["Casas", "Piscinas", "Quinchos", "Galpones", "Otros"];
  const COLOR = { Casas: "var(--casas)", Piscinas: "var(--piscinas)", Quinchos: "var(--quinchos)", Galpones: "var(--galpones)", Otros: "var(--otros)", Todos: "var(--marino)" };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  // ---------------- Datos de ejemplo (solo si Supabase no está configurado)
  const WP = "https://constructoracaro.cl/wps/wp-content/uploads/";
  const DEMO = [
    { id: "demo-quillay", nombre: "Casa Quillay", categoria: "Casas", ubicacion: "Olmué", descripcion: "Vivienda de un piso con terraza techada.",
      fotos: [WP + "2021/04/WhatsApp-Image-2021-04-15-at-10.49.10.jpeg", WP + "2021/04/WhatsApp-Image-2021-04-15-at-10.09.43.jpeg"] },
    { id: "demo-litre", nombre: "Casa Litre", categoria: "Casas", ubicacion: "Olmué", descripcion: "",
      fotos: [WP + "2021/04/WhatsApp-Image-2021-04-15-at-10.09.27.jpeg"] },
    { id: "demo-piscina", nombre: "Piscina familiar", categoria: "Piscinas", ubicacion: "Limache", descripcion: "",
      fotos: [WP + "2020/11/DSCF2165-300x225.jpg", WP + "2020/11/DSCF2129-300x225.jpg", WP + "2020/11/DSCF2062-300x225.jpg"] },
    { id: "demo-quincho", nombre: "Quincho La Familia", categoria: "Quinchos", ubicacion: "Olmué", descripcion: "",
      fotos: [WP + "2020/11/la-familia-061-300x225.jpg", WP + "2020/11/la-familia-099-300x200.jpg", WP + "2020/11/la-familia-101-300x200.jpg"] },
    { id: "demo-galpon", nombre: "Galpón Eurovitale", categoria: "Galpones", ubicacion: "Región de Valparaíso", descripcion: "",
      fotos: [WP + "2020/11/Eurovitale-300x225.jpg", WP + "2020/11/20161208_191528-300x300.jpg"] },
  ].map((p) => ({ ...p, portada_url: p.fotos[0], fotos: p.fotos.map((url, i) => ({ id: p.id + i, url })) }));

  const usaSupabase = Boolean(C.supabaseUrl && C.supabaseAnonKey);
  let proyectos = [];
  let filtro = "Todos";

  // ---------------- Datos de contacto en toda la página
  const waLink = (texto) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
  $$(".js-wa").forEach((a) => (a.href = waLink("Hola, quiero cotizar un proyecto con Constructora Caro.")));
  $$(".js-tel").forEach((a) => { a.href = "tel:+" + C.whatsapp; a.textContent = C.telefonoVisible; });
  $$(".js-mail").forEach((a) => { a.href = "mailto:" + C.correo; a.textContent = C.correo; });
  $$(".js-dir").forEach((a) => { a.href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(C.direccion); a.textContent = C.direccion; });
  $$(".js-ig").forEach((a) => (a.href = C.instagram));
  $$(".js-fb").forEach((a) => (a.href = C.facebook));
  $("#anio").textContent = new Date().getFullYear();

  // ---------------- Menú móvil
  const menuBtn = $("#menuBtn"), nav = $("#nav");
  menuBtn.addEventListener("click", () => {
    const abierto = nav.classList.toggle("abierto");
    menuBtn.setAttribute("aria-expanded", String(abierto));
  });
  $$("a", nav).forEach((a) => a.addEventListener("click", () => { nav.classList.remove("abierto"); menuBtn.setAttribute("aria-expanded", "false"); }));

  // ---------------- Carga de proyectos
  async function cargar() {
    pintarCargando();
    if (!usaSupabase) { proyectos = DEMO; return; }
    const url = `${C.supabaseUrl.replace(/\/$/, "")}/rest/v1/proyectos` +
      `?select=id,nombre,categoria,descripcion,ubicacion,portada_url,orden,creado_en,fotos(id,url,ancho,alto,orden)` +
      `&publicado=eq.true&order=orden.asc,creado_en.desc&fotos.order=orden.asc,creado_en.asc`;
    const r = await fetch(url, { headers: { apikey: C.supabaseAnonKey } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    proyectos = await r.json();
  }

  function portadaDe(p) { return p.portada_url || (p.fotos[0] && p.fotos[0].url) || ""; }

  function img(src, alt, cls) {
    if (!src) return `<div class="sinfoto ${cls || ""}">Sin fotos aún</div>`;
    return `<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=&quot;sinfoto&quot;>Foto no disponible</div>'" />`;
  }

  function esc(s) { return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

  // ---------------- Filtros
  function pintarFiltros() {
    if (!proyectos.length) { $("#filtros").innerHTML = ""; return; }
    const presentes = CATEGORIAS.filter((c) => proyectos.some((p) => p.categoria === c));
    const lista = ["Todos", ...presentes];
    $("#filtros").innerHTML = lista.map((c) => {
      const n = c === "Todos" ? proyectos.length : proyectos.filter((p) => p.categoria === c).length;
      return `<button class="filtro" data-cat="${c}" style="--c:${COLOR[c]}" aria-pressed="${c === filtro}">${c} (${n})</button>`;
    }).join("");
    $$(".filtro").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.cat; pintarFiltros(); pintarCarpetas(); }));
  }

  // ---------------- Carpetas
  function pintarCargando() {
    $("#carpetas").innerHTML = Array.from({ length: 3 }, () =>
      `<div class="carpeta carpeta--cargando" aria-hidden="true"><div class="carpeta__atras"><div class="carpeta__foto"></div><div class="carpeta__frente"></div></div></div>`).join("");
  }

  function pintarCarpetas() {
    const lista = filtro === "Todos" ? proyectos : proyectos.filter((p) => p.categoria === filtro);
    if (!lista.length) {
      $("#carpetas").innerHTML = `<p class="vacio">Pronto subiremos proyectos en esta categoría. Mientras, <a href="${waLink("Hola, quiero ver proyectos de " + filtro)}" target="_blank" rel="noopener">pídenos fotos por WhatsApp</a>.</p>`;
      return;
    }
    $("#carpetas").innerHTML = lista.map((p) => {
      const n = p.fotos.length;
      const meta = [p.ubicacion, n === 1 ? "1 foto" : n + " fotos"].filter(Boolean).join(", ");
      return `<a class="carpeta" data-cat="${esc(p.categoria)}" href="#proyecto/${encodeURIComponent(p.id)}" aria-label="Abrir ${esc(p.nombre)}, ${esc(p.categoria)}, ${esc(meta)}">
        <span class="carpeta__pestana" aria-hidden="true">${esc(p.categoria)}</span>
        <div class="carpeta__atras">
          <div class="carpeta__foto">${img(portadaDe(p), p.nombre)}</div>
          <div class="carpeta__frente">
            <span class="carpeta__nombre">${esc(p.nombre)}</span>
            <span class="carpeta__meta">${esc(meta)}</span>
          </div>
        </div>
      </a>`;
    }).join("");
  }

  // ---------------- Detalle
  let fotosActuales = [], fotoIdx = 0, proyectoActual = null;

  function abrirProyecto(id) {
    const p = proyectos.find((x) => String(x.id) === id);
    if (!p) { cerrarProyecto(); return; }
    proyectoActual = p;
    $("#vistaLista").hidden = true;
    $("#vistaDetalle").hidden = false;
    $("#detCat").textContent = p.categoria;
    $("#vistaDetalle").style.setProperty("--c", COLOR[p.categoria] || COLOR.Otros);
    $("#detTitulo").textContent = p.nombre;
    $("#detLugar").textContent = p.ubicacion || "";
    $("#detLugar").hidden = !p.ubicacion;
    $("#detDesc").textContent = p.descripcion || "";
    $("#detDesc").hidden = !p.descripcion;
    fotosActuales = p.fotos;
    $("#galeria").innerHTML = p.fotos.length
      ? p.fotos.map((f, i) => `<button data-i="${i}" aria-label="Ampliar foto ${i + 1} de ${p.fotos.length}">${img(f.url, p.nombre + ", foto " + (i + 1))}</button>`).join("")
      : `<p class="vacio">Este proyecto todavía no tiene fotos.</p>`;
    $$("#galeria button").forEach((b) => b.addEventListener("click", () => abrirVisor(+b.dataset.i)));
    $(".js-wa-proyecto").href = waLink(`Hola, vi el proyecto "${p.nombre}" en su página y quiero algo parecido.`);
    document.title = p.nombre + " · Farías Caro Constructora";
    $("#proyectos").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    $("#detTitulo").focus({ preventScroll: true });
  }

  function cerrarProyecto() {
    proyectoActual = null;
    $("#vistaDetalle").hidden = true;
    $("#vistaLista").hidden = false;
    document.title = "Farías Caro Constructora · Casas, piscinas, quinchos y galpones en Olmué";
  }

  $("#btnVolver").addEventListener("click", () => {
    history.pushState(null, "", "#proyectos");
    cerrarProyecto();
    $("#proyectos").scrollIntoView();
  });

  function ruta() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith("proyecto/")) abrirProyecto(h.slice(9));
    else if (proyectoActual) cerrarProyecto();
  }
  window.addEventListener("hashchange", ruta);

  // ---------------- Servicios filtran proyectos
  $$(".servicio").forEach((b) => b.addEventListener("click", () => {
    filtro = proyectos.some((p) => p.categoria === b.dataset.filtro) ? b.dataset.filtro : "Todos";
    if (proyectoActual) { history.pushState(null, "", "#proyectos"); cerrarProyecto(); }
    pintarFiltros(); pintarCarpetas();
    $("#proyectos").scrollIntoView({ behavior: "smooth" });
  }));

  // ---------------- Visor de fotos
  const visor = $("#visor");
  let foco = null;
  function abrirVisor(i) { foco = document.activeElement; visor.hidden = false; document.body.style.overflow = "hidden"; mostrar(i); $("#visorCerrar").focus(); }
  function cerrarVisor() { visor.hidden = true; document.body.style.overflow = ""; foco && foco.focus(); }
  function mostrar(i) {
    fotoIdx = (i + fotosActuales.length) % fotosActuales.length;
    $("#visorImg").src = fotosActuales[fotoIdx].url;
    $("#visorImg").alt = (proyectoActual ? proyectoActual.nombre : "") + ", foto " + (fotoIdx + 1);
    $("#visorPie").textContent = `${fotoIdx + 1} de ${fotosActuales.length}`;
    const varias = fotosActuales.length > 1;
    $("#visorAnt").hidden = !varias; $("#visorSig").hidden = !varias;
  }
  $("#visorCerrar").addEventListener("click", cerrarVisor);
  $("#visorAnt").addEventListener("click", () => mostrar(fotoIdx - 1));
  $("#visorSig").addEventListener("click", () => mostrar(fotoIdx + 1));
  visor.addEventListener("click", (e) => { if (e.target === visor) cerrarVisor(); });
  document.addEventListener("keydown", (e) => {
    if (visor.hidden) return;
    if (e.key === "Escape") cerrarVisor();
    if (e.key === "ArrowLeft") mostrar(fotoIdx - 1);
    if (e.key === "ArrowRight") mostrar(fotoIdx + 1);
  });
  let x0 = null;
  visor.addEventListener("touchstart", (e) => (x0 = e.touches[0].clientX), { passive: true });
  visor.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) mostrar(fotoIdx + (dx < 0 ? 1 : -1));
  });

  // ---------------- Formulario a WhatsApp
  $("#formulario").addEventListener("submit", (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const err = $("#formError");
    if (!d.nombre.trim()) { err.textContent = "Escribe tu nombre para que sepamos a quién responder."; err.hidden = false; e.target.nombre.focus(); return; }
    err.hidden = true;
    const texto = [
      `Hola, soy ${d.nombre.trim()}.`,
      `Quiero cotizar: ${d.tipo}${d.comuna ? " en " + d.comuna : ""}.`,
      d.mensaje && d.mensaje.trim(),
      d.telefono && `Mi teléfono: ${d.telefono}`,
    ].filter(Boolean).join("\n");
    window.open(waLink(texto), "_blank", "noopener");
  });

  // ---------------- Fotos reales en la portada y en las tarjetas de servicios
  const cssUrl = (u) => `url("${String(u).replace(/"/g, "%22")}")`;
  // Fotos de obras reales que se usan mientras no haya proyectos cargados en la app
  const RESPALDO_COLLAGE = ["img/piscina-deck.jpg", "img/galpon-verde.jpg", "img/casa-estructura.jpg"];
  const RESPALDO_SERVICIO = {
    Casas: "img/casa-estructura.jpg",
    Piscinas: "img/piscina-deck.jpg",
    Quinchos: "img/casa-terminaciones.jpg",
    Galpones: "img/galpon-verde.jpg",
  };
  function pintarFotosPortada() {
    // Collage: una portada por categoría distinta, luego las que falten, y al final las de respaldo
    const conFoto = proyectos.filter((p) => portadaDe(p));
    const elegidas = [];
    CATEGORIAS.forEach((c) => { const p = conFoto.find((x) => x.categoria === c); if (p) elegidas.push(p); });
    conFoto.forEach((p) => { if (!elegidas.includes(p)) elegidas.push(p); });
    const urls = elegidas.map(portadaDe).concat(RESPALDO_COLLAGE);
    $$(".collage__foto").forEach((el, i) => { if (urls[i]) el.style.backgroundImage = cssUrl(urls[i]); });
    $$(".servicio__foto").forEach((el) => {
      const p = conFoto.find((x) => x.categoria === el.dataset.cat);
      const u = p ? portadaDe(p) : RESPALDO_SERVICIO[el.dataset.cat];
      if (u) el.style.backgroundImage = cssUrl(u);
    });
  }

  // ---------------- Inicio
  let fallo = false;
  cargar()
    .catch((e) => { console.error("No se pudieron cargar los proyectos:", e); proyectos = []; fallo = true; })
    .finally(() => {
      pintarFotosPortada();
      pintarFiltros();
      pintarCarpetas();
      if (!proyectos.length) {
        $("#carpetas").innerHTML = fallo
          ? `<p class="vacio">No pudimos cargar los proyectos en este momento. Recarga la página o <a href="${waLink("Hola, quiero ver sus proyectos")}" target="_blank" rel="noopener">pídenos fotos por WhatsApp</a>.</p>`
          : `<p class="vacio">Estamos subiendo las fotos de nuestras obras. Mientras, <a href="${waLink("Hola, quiero ver fotos de sus proyectos")}" target="_blank" rel="noopener">pídenos fotos por WhatsApp</a> o revisa nuestro <a href="${C.instagram}" target="_blank" rel="noopener">Instagram</a>.</p>`;
      }
      ruta();
    });
})();
