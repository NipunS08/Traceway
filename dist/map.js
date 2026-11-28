/* Keep the original atlas navigation and use a world extent for country-level origins. */
const mapWidth = () => 1000;
const homeCamera = () => ({ x: 0, y: 0, z: 1 });
let camera = homeCamera();
const cameraBox = () =>
  `${camera.x} ${camera.y} ${1000 / camera.z} ${505 / camera.z}`;
const geo = {
  Canada: [-104, 58],
  "United States": [-99, 38],
  USA: [-99, 38],
  Mexico: [-102, 24],
  Taiwan: [120.97, 23.7],
  "United Arab Emirates": [54.3, 24.4],
  China: [104, 35],
  Stratford: [-80.94, 43.37],
  Toledo: [-83.54, 41.65],
  Taichung: [120.67, 24.15],
  Toronto: [-79.38, 43.65],
};
function coords(place, regional) {
  const pair = geo[place];
  if (!pair) return null;
  const [lon, lat] = pair;
  return regional
    ? [((lon + 124) * 1000) / 65, ((50.75 - lat) * 505) / 28]
    : [((lon + 180) * 1000) / 360, ((84 - lat) * 505) / 150];
}
function fitCamera() {
  camera.z = Math.max(1, Math.min(5, camera.z));
  camera.x = Math.max(0, Math.min(1000 - mapWidth() / camera.z, camera.x));
  camera.y = Math.max(0, Math.min(505 - 505 / camera.z, camera.y));
  document.querySelector("#atlas")?.setAttribute("viewBox", cameraBox());
  document.querySelectorAll("[data-zoom]").forEach((b) => {
    b.disabled =
      b.dataset.zoom === "in"
        ? camera.z >= 5
        : b.dataset.zoom === "out"
          ? camera.z <= 1
          : false;
  });
}
function zoomBy(factor, x = 0.5, y = 0.5) {
  const old = camera.z;
  camera.z = Math.max(1, Math.min(5, old * factor));
  camera.x += (mapWidth() / old - mapWidth() / camera.z) * x;
  camera.y += (505 / old - 505 / camera.z) * y;
  fitCamera();
}
function resetCamera() {
  camera = homeCamera();
  fitCamera();
}
function bindMap() {
  const svg = document.getElementById("atlas");
  if (!svg) return;
  let drag = null;
  let moved = false;
  svg.addEventListener("pointerdown", (e) => {
    if (e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, startX: camera.x, startY: camera.y };
    moved = false;
  });
  svg.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 4 && !moved) return;
    moved = true;
    svg.setPointerCapture(e.pointerId);
    const ratio = mapWidth() / (svg.getBoundingClientRect().width * camera.z);
    camera.x = drag.startX - dx * ratio;
    camera.y = drag.startY - dy * ratio;
    fitCamera();
  });
  for (const t of ["pointerup", "pointercancel", "pointerleave"])
    svg.addEventListener(t, (e) => {
      if (t === "pointerleave" && svg.hasPointerCapture(e.pointerId)) return;
      drag = null;
    });
  svg.addEventListener("click", (e) => {
    if (moved) {
      moved = false;
      return;
    }
    const g = e.target.closest("[data-map-select]");
    if (g) selectMapRecord(g.dataset.mapSelect);
  });
  svg.addEventListener(
    "wheel",
    (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = svg.getBoundingClientRect();
      zoomBy(
        e.deltaY < 0 ? 1.25 : 0.8,
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
      );
    },
    { passive: false },
  );
  svg.addEventListener("keydown", (e) => {
    if (
      (e.key === "Enter" || e.key === " ") &&
      e.target.closest("[data-map-select]")
    ) {
      e.preventDefault();
      selectMapRecord(e.target.closest("[data-map-select]").dataset.mapSelect);
      return;
    }
    const step = 45 / camera.z;
    if (e.key === "+" || e.key === "=") zoomBy(1.4);
    else if (e.key === "-") zoomBy(1 / 1.4);
    else if (e.key === "Home") resetCamera();
    else if (e.key === "ArrowRight") camera.x += step;
    else if (e.key === "ArrowLeft") camera.x -= step;
    else if (e.key === "ArrowUp") camera.y -= step;
    else if (e.key === "ArrowDown") camera.y += step;
    else return;
    e.preventDefault();
    fitCamera();
  });
}
function mapRoute(id, start, end, bend, label, tint) {
  const [a, b] = start,
    [x, y] = end;
  const d = `M${a} ${b} Q${(a + x) / 2 + (y - b) * bend} ${(b + y) / 2 - (x - a) * bend} ${x} ${y}`;
  return `<g data-map-select="${esc(id)}" class="map-route"><title>${esc(label)}</title><path d="${d}" fill="none" stroke="${tint}" stroke-width="${mapSelection === id ? 4 : 2.7}" stroke-dasharray="3 5"/><path class="route-hit" d="${d}" fill="none" stroke="transparent" stroke-width="14"/></g>`;
}
function pin(id, pos, title, type, dx, dy) {
  if (!pos) return "";
  const [x, y] = pos;
  const color = { origin: "#247463", assembly: "#203849", buyer: "#b95c31" }[
    type
  ];
  const w = Math.min(260, Math.max(80, title.length * 6.5 + 20));
  const labelX = Math.max(4, Math.min(996 - w, x + dx - (dx < 0 ? w : 0))),
    labelY = Math.max(14, Math.min(490, y + dy));
  const nearX = dx < 0 ? labelX + w : labelX;
  return `<g class="map-anchor" data-map-select="${esc(id)}"><path d="M${x} ${y}L${nearX} ${labelY}" stroke="${color}" fill="none"/>${type === "assembly" ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${color}"/>` : `<circle cx="${x}" cy="${y}" r="5" fill="${color}" stroke="white"/>`}</g><g class="map-node" role="button" tabindex="0" data-map-select="${esc(id)}" aria-label="${esc(title)}" transform="translate(${labelX} ${labelY})"><title>${esc(title)}</title><rect y="-12" width="${w}" height="24" rx="4" fill="white" stroke="${color}" stroke-width="${mapSelection === id ? 2.5 : 1.3}"/><circle cx="7" r="3" fill="${color}"/><text x="14" y="4" font-size="12" fill="#24393e">${esc(title)}</text></g>`;
}
function mapPanel() {
  const shipping = mapMode === "shipping",
    ctx = model.context,
    regional =
      shipping &&
      !ctx.purchases.some((p) => p.from && p.to && p.from === "Taichung"),
    site = coords(ctx.assembly?.city, regional),
    buyer =
      ctx.destinations.find((d) => d.id === destinationId) ||
      ctx.destinations[0],
    dest = coords(buyer?.city, regional);
  let lines = "",
    pins = "";
  const used = new Map();
  if (shipping) {
    for (const ship of [...ctx.shipments, ...ctx.purchases]) {
      const a = coords(ship.from, regional),
        b = coords(ship.to, regional);
      if (a && b && ctx.purchases.includes(ship)) {
        pins +=
          pin("shipment/" + ship.id, a, ship.from, "origin", -12, 8) +
          pin("shipment/" + ship.id, b, ship.to, "origin", 15, -48);
      }
      if (a && b)
        lines += mapRoute(
          "shipment/" + ship.id,
          a,
          b,
          0.55,
          "Evidenced physical shipment",
          "#af5d39",
        );
    }
  } else {
    for (const p of model.parts) {
      const claim = model.byId["origin/" + p.id];
      const country = claim?.effective,
        xy = coords(country, false);
      if (!xy) continue;
      const n = used.get(country) || 0;
      used.set(country, n + 1);
      const id = "origin/" + p.id;
      if (dest)
        lines += mapRoute(
          id,
          xy,
          dest,
          0.12 + n * 0.08,
          p.name + " provenance",
          "#278573",
        );
      pins += pin(
        id,
        xy,
        p.id + " · " + country,
        "origin",
        country === "Taiwan" ? -18 : -14,
        n * 27 + (country === "Canada" ? -31 : 28),
      );
    }
  }
  pins += pin(
    "assembly",
    site,
    "Assembly · " + (ctx.assembly?.city || ""),
    "assembly",
    18,
    -22,
  );
  pins += pin("buyer", dest, "Buyer · " + (buyer?.city || ""), "buyer", 22, 30);
  return `<section class="card map-card"><div class="map-card-head"><h2>Route explorer</h2><div class="segments"><button data-mode="origins" aria-pressed="${!shipping}">Component origins</button><button data-mode="shipping" aria-pressed="${shipping}">Evidenced shipments</button></div></div><div class="map-stage"><svg id="atlas" tabindex="0" role="group" aria-label="${regional ? "Shipment map" : "Reviewed origin map"}. Use plus, minus, arrows and Home. Select any route from the adjacent list." viewBox="${cameraBox()}"><image href="assets/${regional ? "atlas" : "world"}.svg" width="1000" height="505"/>${lines}${pins}</svg><div class="map-tag">${shipping ? "Documented route · illustrative geometry" : "Conceptual provenance · country-level pins"}</div><div class="map-controls"><button aria-label="Zoom in" data-zoom="in">+</button><button aria-label="Zoom out" data-zoom="out">−</button><button aria-label="Reset map" data-zoom="reset">${icon("focus", 15)}</button></div></div><div class="legend"><span><i class="key origin-key"></i>Reviewed origin</span><span><i class="key assembly-key"></i>Assembly site</span><span><i class="key consumer-key"></i>Buyer</span><span><i class="key unknown-key"></i>Unresolved inputs listed</span></div></section>`;
}
