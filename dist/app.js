"use strict";
const el = (id) => document.getElementById(id);
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const display = (v) =>
  Array.isArray(v) ? v.join(", ") : String(v ?? "Unknown");
const titles = {
  evidence: "Evidence workspace",
  tracker: "CUSMA tracker",
  map: "Product map",
  passport: "Buyer passport",
};
let state = Vault.empty(),
  model = Vault.graph(state),
  view = Object.hasOwn(titles, location.hash.slice(1))
    ? location.hash.slice(1)
    : "evidence";
let busy = false,
  progress = "",
  mapMode = "origins",
  mapSelection = null,
  destinationId = "",
  active = null,
  modalUrl = null,
  navOpen = false,
  sourceIndex = new Map(),
  lastTrigger = null,
  timer = null;
const reviewedParts = () =>
  model.parts.filter((p) => model.byId["origin/" + p.id]?.accepted);
const latest = () => state.publications.at(-1);
const readableDate = (date) =>
  new Date(date).toLocaleString("en-CA", { timeZone: "America/Toronto" });
function notify(message) {
  el("toast").textContent = message;
  el("toast").classList.add("show");
  clearTimeout(timer);
  timer = setTimeout(() => el("toast").classList.remove("show"), 4200);
}
function adopt(s) {
  state = s;
  model = Vault.graph(s);
  sourceIndex = new Map(s.sources.map((item) => [item.document.id, item]));
  if (!model.context.destinations.some((d) => d.id === destinationId))
    destinationId = model.context.destinations[0]?.id || "";
}
async function mutate(fn) {
  adopt(await Vault.change(fn));
  render();
}
function button(label, attr, kind = "white") {
  return `<button class="button ${kind}" ${attr}>${esc(label)}</button>`;
}
function badge(label) {
  return `<span class="badge ${["Approved", "Reviewed"].includes(label) ? "good" : ["Deferred", "Unresolved", "Flagged for review"].includes(label) ? "warn" : "neutral"}">${esc(label)}</span>`;
}
function refsMarkup(refs) {
  return (refs || [])
    .map((r) => {
      const item = sourceIndex.get(r.sourceId);
      if (!item) return "";
      return `<article class="ref"><button class="text-button" data-source="${esc(r.sourceId)}" data-locator="${esc(r.locator)}">${icon("file", 15)}${esc(item.document.name)} · ${esc(r.locator)}</button><blockquote>${esc(r.excerpt)}</blockquote>${r.english ? `<p lang="en"><b>English interpretation</b> ${esc(r.english)}</p>` : ""}</article>`;
    })
    .join("");
}
function sidebar() {
  return `<aside class="sidebar ${navOpen ? "expanded" : ""}"><div class="brand"><img src="assets/brand.svg" alt=""><strong>Traceway</strong></div><nav aria-label="Workspace"><span class="nav-label">Manufacturer workspace</span>${Object.entries(
    titles,
  )
    .map(
      ([id, t]) =>
        `<a href="#${id}" ${view === id ? 'aria-current="page"' : ""}>${icon({ evidence: "evidence", tracker: "list", map: "map", passport: "passport" }[id])}${t}</a>`,
    )
    .join(
      "",
    )}</nav><div class="side-bottom"><button class="guide-button" data-action="guide">${icon("book")}Judge demo guide</button><div class="org"><span class="monogram">AP</span><div><b>Avonbrook</b><small>Private browser vault</small></div></div></div></aside>`;
}
function summary() {
  return `<section class="card metrics"><div><span class="field-label">Product line</span><b>AMB-240 · Rev B</b></div><div><span class="field-label">Reviewed input origins</span><b data-testid="coverage">${reviewedParts().length} of ${model.parts.length}</b></div><div><span class="field-label">Private sources</span><b>${state.sources.length}</b></div><div><span class="field-label">Assessment date</span><b>27 Nov 2026</b></div></section>`;
}
function emptyPrompt() {
  return `<section class="card pad"><h2>Import the product records</h2><p>Choose the organizer’s event ZIP in the evidence workspace to populate this view.</p><a class="button white" href="#evidence">Open evidence workspace</a></section>`;
}
function impact() {
  const change = state.changes[0];
  if (!change) return "";
  return `<section class="card pad" data-testid="impact"><h2>Evidence change impact</h2><p>${esc(readableDate(change.at))} · The previous decisions remain in the review history.</p>${change.items.map((i) => `<div class="impact"><b>${esc(i.label)}</b><p>${esc(display(i.before))} → ${esc(display(i.after))}</p>${i.id.startsWith("origin/") ? "<p>Review this input to update its map entry and the reviewed-origin count.</p>" : ""}${i.field ? `<p>Buyer field: ${esc(Vault.fields[i.field])}. ${i.wasPublished ? "The published version is frozen until you approve and republish." : "Select and publish the field to share the change."}</p>` : ""}${button("Review change", `data-claim="${esc(i.id)}"`)}</div>`).join("")}</section>`;
}
function importPanel() {
  return `<section class="card pad"><div class="section-title">${icon("inbox")}<h2>Import source records</h2></div><p>Choose the organizer’s Avonbrook ZIP or individual records. The ZIP import reads the scoped product, purchasing and buyer documents on this device. It reserves the applicable fastener declaration for a second import.</p><div class="import-actions">${button("Choose ZIP or source files", 'data-action="choose" ' + (busy ? "disabled" : ""), "primary")}${button("Import public website", 'data-action="web" ' + (busy ? "disabled" : ""))}<input id="raw-files" type="file" multiple hidden accept=".zip,.pdf,.xlsx,.csv,.docx,.eml,.edi,.jpg,.png,.html,.txt"></div><small>Archive imports include the cited Avonbrook website capture. No account or model provider is required.</small><div id="import-progress" role="status">${esc(progress)}</div></section>`;
}
function stagePanel() {
  return state.staged.length
    ? `<section class="notice"><div>${icon("file", 18)}<span><b>Additional supplier evidence ready.</b> Inspect the effect of importing the reserved document.</span></div>${state.staged.map((s) => button("Import supplier declaration", `data-stage="${s.document.id}" ${busy ? "disabled" : ""}`)).join("")}</section>`
    : "";
}
function sourceLibrary() {
  return `<details class="card pad"><summary>Source library · ${state.sources.length} private records</summary><ul class="source-list">${state.sources.map(({ document: d }) => `<li><button class="text-button" data-source="${d.id}">${esc(d.name)}</button><span>${d.ocr ? "OCR · " : ""}${esc(d.kind)}</span>${d.warnings?.length ? `<small>${esc(d.warnings.join(" "))}</small>` : ""}</li>`).join("")}</ul></details>`;
}
function factsTable() {
  return `<section class="card"><div class="table-head"><div><h2>Source-linked findings</h2><p>Compare the proposed value with its original record before deciding.</p></div></div><div class="table-scroll"><table><thead><tr><th>Claim</th><th>Proposed value</th><th>Review</th></tr></thead><tbody>${model.claims
    .filter((c) => !c.component)
    .map(
      (c) =>
        `<tr><td><button class="table-link" data-claim="${esc(c.id)}">${esc(c.label)}</button></td><td>${esc(display(c.value))}${c.issue ? `<small class="cell-note">${esc(c.issue)}</small>` : ""}</td><td>${badge(c.status)}</td></tr>`,
    )
    .join("")}</tbody></table></div></section>`;
}
function evidencePage() {
  const history = state.imports[0];
  return `<div class="flow">${importPanel()}${stagePanel()}${history ? `<div class="small-note" data-testid="result">Last import · ${history.added} source(s) added, ${history.duplicate} duplicate(s), ${history.staged} reserved, ${history.changes} changed claim(s). ${history.skipped || 0} archive entries outside this import scope.</div>` : ""}${history?.rejected?.length ? `<section class="card pad"><h2>Unreadable or unsupported files</h2><ul>${history.rejected.map((r) => `<li>${esc(r.name)} · ${esc(r.reason)}</li>`).join("")}</ul></section>` : ""}${impact()}${state.sources.length ? factsTable() : ""}${sourceLibrary()}</div>`;
}
function trackPage() {
  if (!model.parts.length) return emptyPrompt();
  const total = model.parts.reduce((s, p) => s + (p.amount ?? 0), 0);
  const hasMissing = model.parts.some((p) => p.amount == null);
  const sums = new Map();
  for (const p of reviewedParts())
    if (p.amount != null) {
      const c = model.byId["origin/" + p.id].effective;
      sums.set(c, (sums.get(c) || 0) + p.amount);
    }
  return `<div class="flow">${impact()}<section class="card"><div class="table-head"><div><h2>Released bill of materials</h2><p>Reviewed coverage applies to evidence for received inputs. A finished unit still needs a job-to-lot link.</p></div></div><div class="table-scroll"><table><thead><tr><th>Input / identifier</th><th>Qty</th><th>Supplier</th><th>Material origin</th><th>Standard input value</th><th>Certificate / review</th></tr></thead><tbody>${model.parts
    .map((p) => {
      const c = model.byId["origin/" + p.id];
      return `<tr><td><button class="table-link" data-claim="${esc(c.id)}">${esc(p.name)}</button><small class="cell-note">${esc(p.id)}</small></td><td>${esc(p.quantity ?? "Unknown")} ${esc(p.unit)}</td><td>${esc(p.supplier || "Unknown")}</td><td>${esc(c.effective || p.origin || "Unknown")}${p.origin && !c.accepted ? '<small class="cell-note">Proposed</small>' : ""}</td><td>${p.amount == null ? "Unknown" : esc(p.currency) + " " + p.amount.toFixed(2)}</td><td>${badge(c.status)}<small class="cell-note">${esc(p.certificateStatus)}</small></td></tr>`;
    })
    .join(
      "",
    )}</tbody></table></div></section><section class="card pad"><h2>Standard material value by reviewed origin</h2><p>Extended BOM values per finished mount total <b>CAD ${total.toFixed(2)}</b>${hasMissing ? " (partial)" : ""}. ${reviewedParts().length} of ${model.parts.length} inputs have a reviewed material origin.</p>${[...sums].map(([c, n]) => `<p>${esc(c)} · CAD ${n.toFixed(2)}</p>`).join("")}<p>Unassigned or unreviewed value · CAD ${(total - [...sums.values()].reduce((a, b) => a + b, 0)).toFixed(2)}. The drawing, standard costs and receipt evidence do not establish shipment-specific RVC, Canadian content or eligibility. Confirm the HS classification, applicable rule, valuation basis and consumed lots.</p></section></div>`;
}
function mapPage() {
  if (!model.parts.length) return emptyPrompt();
  const ctx = model.context;
  return `<div class="map-layout">${mapPanel()}<section class="card pad"><h2>${mapMode === "origins" ? "Input origins" : "Physical shipments"}</h2><p>Destination <select id="destination" aria-label="Buyer destination">${ctx.destinations.map((d) => `<option value="${esc(d.id)}" ${destinationId === d.id ? "selected" : ""}>${esc(d.city)}, ${esc(d.country)}</option>`).join("") || "<option>Unknown</option>"}</select></p>${
    mapMode === "origins"
      ? model.parts
          .map((p) => {
            const c = model.byId["origin/" + p.id];
            return `<button class="map-item ${mapSelection === c.id ? "selected" : ""}" data-record="${esc(c.id)}">${esc(p.name)}<small>${esc(c.effective || (p.origin ? "Pending review" : "Unknown origin"))}</small></button>`;
          })
          .join("")
      : ctx.shipments
          .filter((s) => !destinationId || s.destinationId === destinationId)
          .map(
            (s) =>
              `<button class="map-item" data-record="shipment/${esc(s.id)}">${esc(s.from || "Dispatch point unknown")} → ${esc(s.to || "Destination unknown")}<small>${esc(s.date)} · Freight unknown</small></button>`,
          )
          .join("") || "<p>No evidenced dispatch.</p>"
  }<p>${button("Assembly evidence", 'data-record="assembly"')} ${button("Buyer location", 'data-record="buyer"')}</p></section></div>${freightPanel(ctx)}`;
}
function passportPage() {
  const available = Vault.shareable(model),
    pub = latest();
  return `<div class="passport-grid"><section class="card pad"><h2>Approve fields for publication</h2><p>A field becomes available after a reviewer approves its source claim. Select each field for this version.</p>${Object.entries(
    Vault.fields,
  )
    .map(([key, label]) => {
      const f = available[key];
      return `<label class="permission-row"><span><b>${esc(label)}</b><small>${f ? esc(key === "componentOrigins" ? `${f.value.length} reviewed input(s) · received material evidence only` : display(f.value)) : "Awaiting an approved source claim"}</small></span><input type="checkbox" data-share="${key}" ${f && state.sharing[key] === f.signature ? "checked" : ""} ${f ? "" : "disabled"}></label>`;
    })
    .join(
      "",
    )}<div class="import-actions">${button("Publish selected fields", 'data-action="publish" ' + (!Object.keys(available).some((k) => state.sharing[k] === available[k].signature) ? "disabled" : ""), "primary")}</div></section><section class="card pad"><h2>Published buyer view</h2>${
    pub
      ? `<p>Version ${state.publications.length} · ${esc(readableDate(pub.at))}</p><div class="published" data-testid="snapshot">${Object.entries(
          pub.payload,
        )
          .filter(([k]) => k !== "evidence")
          .map(
            ([k, v]) =>
              `<div><b>${esc(Vault.fields[k])}</b><p>${k === "componentOrigins" ? v.map((x) => esc(x.component) + " · " + esc(x.country)).join("<br>") : esc(display(v))}</p></div>`,
          )
          .join(
            "",
          )}</div><div class="import-actions">${button("Open buyer view", 'data-action="buyer"')}${button("Export approved JSON", 'data-action="export"')}</div><details><summary>Internal evidence index</summary>${Object.entries(
          pub.citations,
        )
          .map(
            ([id, c]) =>
              `<div class="ref"><b>${esc(id)}</b>${refsMarkup(c.refs)}</div>`,
          )
          .join("")}</details>`
      : "<p>No public version exists. Imported claims and raw files are private.</p>"
  }</section></div>`;
}
function render() {
  const descriptions = {
    evidence:
      "Import raw records and review the evidence behind the buyer request.",
    tracker:
      "Trace each released input to a supplier, standard value and origin record.",
    map: "Follow reviewed material origins and documented shipments to the buyer.",
    passport: "Publish a dated snapshot of explicitly approved product fields.",
  };
  document.title = `${titles[view]} · Traceway`;
  el("shell").innerHTML =
    `${sidebar()}<div class="app-body"><header class="topbar"><button class="mobile-menu square" aria-label="Toggle navigation" data-action="menu">${icon("menu")}</button><div class="crumbs">Workspace ${icon("chev", 12)} ${titles[view]}</div><span class="private-status">${icon("lock", 14)}Private on this device</span></header><main id="main" tabindex="-1"><div class="page-heading"><div><h1>${titles[view]}</h1><p>${descriptions[view]}</p></div></div>${summary()}${{ evidence: evidencePage, tracker: trackPage, map: mapPage, passport: passportPage }[view]()}</main></div>`;
  if (view === "map") bindMap();
}
function dialog(title, content) {
  const d = el("modal");
  if (!d.open) lastTrigger = document.activeElement;
  d.innerHTML = `<div class="modal-cap"><b>${esc(title)}</b>${button("Close", 'data-action="close"')}</div><div class="modal-body">${content}</div>`;
  d.setAttribute("aria-label", title);
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function releaseUrl() {
  if (modalUrl) {
    URL.revokeObjectURL(modalUrl);
    modalUrl = null;
  }
}
el("modal").addEventListener("close", () => {
  active = null;
  releaseUrl();
  if (lastTrigger?.isConnected) lastTrigger.focus();
});
function showClaim(id) {
  const c = model.byId[id];
  if (!c) return;
  active = { id, signature: c.signature };
  const part = model.parts.find((p) => p.id === c.component);
  const refs = part ? part.refs : c.refs;
  const missing = c.value == null || !c.refs.length;
  const history = c.history.length
    ? `<details><summary>Review history · ${c.history.length}</summary>${c.history.map((d) => `<p>${esc(readableDate(d.at))} · ${esc(d.status)} · ${esc(display(d.value))}${d.reason ? " · " + esc(d.reason) : ""}</p>`).join("")}</details>`
    : "";
  dialog(
    c.label,
    `<div class="dialog-title">${badge(c.status)}<span>Private claim review</span></div><h2>${esc(c.label)}</h2><p><b>Proposed value</b> ${esc(display(c.value))}</p>${part ? `<p>${esc(part.id)} · ${esc(part.quantity)} ${esc(part.unit)} per mount · ${esc(part.supplier || "Supplier unresolved")}</p><p>${esc(part.certificateStatus)}. ${esc(part.scope)}</p>${part.issues.map((x) => `<p class="issue">${esc(x)}</p>`).join("")}` : ""}${c.issue ? `<p class="issue">${esc(c.issue)}</p>` : ""}<h3>Supporting evidence</h3>${refsMarkup(refs)}${history}<form id="decision"><label>Reviewed value<input id="review-value" value="${esc(display(c.effective ?? c.value))}" ${missing ? "disabled" : ""}></label><label>Reviewer note<input id="reason" placeholder="Required when correcting a value"></label><div class="import-actions">${button("Leave unresolved", 'type="button" data-action="defer"')}${button("Approve claim", 'type="submit" ' + (missing ? "disabled" : ""), "primary")}</div><p role="alert" id="review-error"></p></form>`,
  );
}
function sourceView(id, locator) {
  const s = sourceIndex.get(id);
  if (!s) return;
  releaseUrl();
  const d = s.document;
  const page = d.pages.find((p) => p.locator === locator) || d.pages[0];
  let sheetRows = "";
  if (d.sheets?.length) {
    const rowNum = Number((locator || "").match(/row (\d+)/i)?.[1]);
    const sheet =
      d.sheets.find((sh) => locator?.startsWith(sh.name + " ·")) || d.sheets[0];
    const selected = rowNum
      ? sheet.rows.filter((r) => r.row === rowNum)
      : sheet.rows.slice(0, 15);
    sheetRows = `<h3>${esc(sheet.name)}</h3><div class="table-scroll"><table>${selected.map((r) => `<tr><th>Row ${r.row}</th>${r.cells.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</table></div>`;
  }
  if (s.blob)
    modalUrl = URL.createObjectURL(
      new Blob([s.blob], {
        type: d.kind === "pdf" ? "application/pdf" : "application/octet-stream",
      }),
    );
  const fileLink = s.blob
    ? d.kind === "pdf"
      ? `<a class="button white" href="${modalUrl}#page=${Number((locator || "").match(/\d+/)?.[0] || 1)}" target="_blank" rel="noopener">Open original PDF</a>`
      : `<a class="button white" href="${modalUrl}" download="${esc(d.name)}">Download original</a>`
    : "";
  const web =
    d.kind === "website" &&
    /^https:\/\/avonbrook\.fabieworks\.com\//.test(d.url);
  dialog(
    "Source record",
    `<h2>${esc(d.name)}</h2><p>${esc(locator || page?.locator || "Workbook")} · private source</p><div class="import-actions">${fileLink}${web ? `<a class="button white" href="${esc(d.url)}" rel="noopener" target="_blank">Open source website</a>` : ""}${active ? button("Back to claim", `data-claim="${esc(active.id)}"`) : ""}</div>${web ? `<p>${esc(d.captureMode)} · ${esc(readableDate(d.capturedAt))}</p>` : ""}${(d.warnings || []).map((w) => `<p class="issue">${esc(w)}</p>`).join("")}${sheetRows}${page ? `<h3>${esc(page.locator)}</h3><pre class="raw">${esc(page.text)}</pre>` : ""}`,
  );
}
function selectMapRecord(id) {
  mapSelection = id;
  render();
  if (model.byId[id]) {
    showClaim(id);
    return;
  }
  const ctx = model.context;
  if (id === "assembly" || id === "buyer") {
    const point =
      id === "assembly"
        ? ctx.assembly
        : ctx.destinations.find((d) => d.id === destinationId);
    dialog(
      id === "assembly" ? "Assembly evidence" : "Buyer destination",
      `<h2>${esc(point?.city || "Unknown")}, ${esc(point?.country || "Unknown")}</h2>${refsMarkup(point?.refs)}`,
    );
    return;
  }
  const s = [...ctx.shipments, ...ctx.purchases].find(
    (x) => "shipment/" + x.id === id,
  );
  if (s)
    dialog(
      "Documented shipment",
      `<h2>${esc(s.from || "Dispatch point unknown")} → ${esc(s.to || "Destination unknown")}</h2><p>${esc(s.date)} · ${esc(s.carrier || "Carrier unknown")} · ${esc(s.mode)}</p><p>${esc(s.allocation)}</p><p>${s.base == null ? "Shipment freight, fees and currency are unknown." : esc(s.currency) + " " + s.base.toFixed(2) + " invoiced transport charge. Additional fees unknown."} Transit and quote date are unknown.</p>${refsMarkup(s.refs)}`,
    );
}
async function saveReview(status) {
  if (!active) return;
  const c = model.byId[active.id];
  const value =
    status === "Approved" ? el("review-value").value.trim() : c.value;
  try {
    if (status === "Approved" && !value) throw Error("Enter a reviewed value.");
    await mutate((s) =>
      Vault.review(
        s,
        c.id,
        active.signature,
        status,
        value,
        el("reason").value,
      ),
    );
    el("modal").close();
    notify(
      status === "Approved"
        ? "Claim approved. Tracker and map updated."
        : "Claim left unresolved.",
    );
  } catch (e) {
    el("review-error").textContent = e.message;
  }
}
function progressText(s) {
  progress = s;
  if (el("import-progress")) el("import-progress").textContent = s;
}
async function importWorkflow(files, websiteOnly = false) {
  if (busy) return;
  busy = true;
  progress = "Opening private sources…";
  render();
  try {
    const result = websiteOnly
      ? { received: [], staged: [], rejected: [], skipped: 0 }
      : await Imports.readFiles(files, progressText);
    if (websiteOnly || files.some((f) => /\.zip$/i.test(f.name))) {
      try {
        const docs = await loadAvonbrookWebsite();
        result.received.push(
          ...docs.map((document) => ({ document, blob: null })),
        );
      } catch (e) {
        result.rejected.push({
          name: "Public Avonbrook website",
          reason: e.message,
        });
      }
    }
    await mutate((s) => {
      Vault.recordImport(s, result.received, result.staged);
      Object.assign(s.imports[0], {
        rejected: result.rejected,
        skipped: result.skipped,
      });
    });
    progress =
      "Import complete. Inspect the source-linked findings and CUSMA tracker.";
    notify("Private import complete.");
  } catch (e) {
    progress = "Import interrupted · " + e.message;
  } finally {
    busy = false;
    render();
  }
}
function buyerUrl(payload) {
  const u = new URL("buyer.html", location.href);
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  u.hash = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
  return u.href;
}
function exportFile(payload) {
  const blob = new Blob([JSON.stringify(payload, null, 2) + "\n"], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = "avonbrook-approved-passport.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function guide() {
  dialog(
    "Judge demo guide",
    `<h2>From buyer request to reviewed origin</h2><ol class="guide-steps"><li><b>Import the event ZIP</b><span>Choose your authorized copy in the evidence workspace. A local reader extracts the BOM, buyer request, shipment and supporting records. Check the cited website capture.</span></li><li><b>Review the evidence</b><span>Open the buyer request and the French renewal notice. Inspect a source page and its English interpretation. In the tracker, approve one supported input origin and review the product identity.</span></li><li><b>Publish a baseline</b><span>In Buyer passport, select the approved identity and origin summary. Publish and open the buyer view.</span></li><li><b>Import the supplier declaration</b><span>Return to the evidence workspace. Import the reserved declaration and review its date, scope and matching receipt. Approve the claim and inspect its dotted path on the map.</span></li><li><b>Verify the boundary</b><span>The existing buyer version retains its original fields. Select the updated origin summary, publish a new version and export the approved JSON.</span></li></ol><p>Use a fresh browser profile for a clean judging run. Private documents persist in the profile that imports them.</p>`,
  );
}
async function action(b) {
  const d = b.dataset;
  if (d.claim) return showClaim(d.claim);
  if (d.source) return sourceView(d.source, d.locator);
  if (d.record) return selectMapRecord(d.record);
  if (d.stage) {
    await mutate((s) => {
      const item = s.staged.find((x) => x.document.id === d.stage);
      if (item) Vault.recordImport(s, [item]);
    });
    notify("Supplier evidence imported. Review the affected origin.");
    return;
  }
  if (d.mode) {
    mapMode = d.mode;
    mapSelection = null;
    resetCamera();
    render();
    return;
  }
  if (d.zoom) {
    if (d.zoom === "reset") resetCamera();
    else zoomBy(d.zoom === "in" ? 1.5 : 1 / 1.5);
    return;
  }
  switch (d.action) {
    case "web":
      return importWorkflow([], true);
    case "choose":
      el("raw-files").click();
      break;
    case "close":
      el("modal").close();
      break;
    case "menu":
      navOpen = !navOpen;
      render();
      break;
    case "guide":
      guide();
      break;
    case "defer":
      return saveReview("Deferred");
    case "publish":
      await mutate(Vault.publish);
      notify("New buyer snapshot published.");
      break;
    case "buyer": {
      const link = buyerUrl(latest().payload);
      dialog(
        "Buyer link",
        `<h2>Version ${state.publications.length}</h2><p>Anyone with this link can read this approved snapshot. The private vault stays on this device.</p><a href="${esc(link)}" target="_blank" rel="noopener noreferrer" class="button primary">Open standalone buyer view</a>`,
      );
      break;
    }
    case "export":
      exportFile(latest().payload);
      notify("Approved snapshot exported.");
      break;
  }
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b && !b.disabled) action(b).catch((err) => notify(err.message));
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "decision") {
    e.preventDefault();
    saveReview("Approved");
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "raw-files") importWorkflow([...t.files]);
  if (t.id === "destination") {
    destinationId = t.value;
    render();
  }
  if (t.dataset.share) {
    const key = t.dataset.share,
      checked = t.checked;
    mutate((s) => {
      const cur = Vault.shareable(Vault.graph(s));
      if (checked && cur[key]) s.sharing[key] = cur[key].signature;
      else delete s.sharing[key];
    }).catch((err) => notify(err.message));
  }
});
window.addEventListener("hashchange", () => {
  view = Object.hasOwn(titles, location.hash.slice(1))
    ? location.hash.slice(1)
    : "evidence";
  navOpen = false;
  if (el("modal").open) el("modal").close();
  render();
  window.scrollTo(0, 0);
});
document.querySelector(".skip").addEventListener("click", (e) => {
  e.preventDefault();
  el("main").focus();
});
window.addEventListener("focus", async () => {
  if (!busy && !el("modal").open) {
    const fresh = await Vault.read();
    if (fresh.sequence !== state.sequence) {
      adopt(fresh);
      render();
    }
  }
});
Vault.read()
  .then((s) => {
    adopt(s);
    render();
  })
  .catch(() => {
    el("shell").textContent =
      "Private browser storage is unavailable. Use a browser profile with IndexedDB enabled.";
  });
function freightPanel(ctx) {
  const ls = [...ctx.shipments, ...ctx.purchases];
  const totals = {};
  for (const s of ls)
    if (s.base != null) totals[s.currency] = (totals[s.currency] || 0) + s.base;
  return `<section class="card pad"><h2>Shipping costs</h2><p>Buyer dispatch · freight unknown. Prior purchase charges are shown separately, before tax. No per-mount freight allocation is evidenced.</p>${ls.map((s) => `<button class="map-item" data-record="shipment/${esc(s.id)}">${esc(s.from || "Shipping point unknown")} → ${esc(s.to || "Destination unknown")}<small>${esc(s.date)} · ${s.base == null ? "Freight unknown" : esc(s.currency) + " " + s.base.toFixed(2) + " · invoiced purchase transport"}</small></button>`).join("")}<p data-testid="freight">Partial priced purchase transport · ${
    Object.entries(totals)
      .map(([cc, n]) => esc(cc) + " " + n.toFixed(2))
      .join(", ") || "Unknown"
  }. Each source transaction is counted once. Supplier invoice amounts and BOM input values are excluded from freight.</p></section>`;
}
