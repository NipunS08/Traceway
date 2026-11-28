/* The private graph and the public projection deliberately have different schemas. */
(() => {
  "use strict";
  const fields = {
    productName: "Product identity",
    materials: "Materials",
    assemblyCountry: "Assembly country",
    componentOrigins: "Component origin summaries",
    certifications: "Certifications",
  };
  const asOf = "2026-11-27";
  const newId = () => crypto.randomUUID();
  const empty = () => ({
    id: "local",
    sources: [],
    staged: [],
    reviews: [],
    sharing: {},
    publications: [],
    imports: [],
    changes: [],
    sequence: 0,
  });
  let opening;
  function database() {
    if (!opening)
      opening = new Promise((resolve, reject) => {
        const request = indexedDB.open("traceway-avonbrook-v1", 1);
        request.onupgradeneeded = () =>
          request.result.createObjectStore("vault", { keyPath: "id" });
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    return opening;
  }
  async function read() {
    const db = await database();
    return new Promise((resolve, reject) => {
      const q = db.transaction("vault").objectStore("vault").get("local");
      q.onsuccess = () => resolve(q.result || empty());
      q.onerror = () => reject(q.error);
    });
  }
  // Read-modify-write within one transaction so simultaneous tabs cannot discard decisions.
  async function change(fn) {
    const db = await database();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("vault", "readwrite");
      const store = tx.objectStore("vault");
      const get = store.get("local");
      let result, error;
      get.onsuccess = () => {
        try {
          result = get.result || empty();
          fn(result);
          result.sequence++;
          store.put(result);
        } catch (e) {
          error = e;
          tx.abort();
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () =>
        reject(error || tx.error || new Error("Workspace write interrupted"));
      tx.onerror = () => reject(tx.error);
    });
  }
  function graph(state) {
    const docs = state.sources.map((s) => s.document);
    const model = deriveEvidence(docs, asOf),
      context = deriveContext(docs, asOf);
    const claims = [];
    context.purchases = purchaseEvidence(docs, model.parts);
    const sourceClaim = context.facts.find((f) => f.id === "sourceMarketing");
    const offshore = model.parts.filter(
      (p) =>
        p.origin && !["United States", "Canada", "Mexico"].includes(p.origin),
    );
    if (sourceClaim && offshore.length) {
      sourceClaim.issue =
        "Matched purchase evidence identifies an offshore material origin. The company-wide sourcing assertion is disputed.";
      sourceClaim.refs.push(...offshore[0].originRefs);
    }
    for (const p of model.parts) {
      if (p.origin) {
        const receiptDate = p.scope.match(/dated (\d{4}-\d{2}-\d{2})/)?.[1];
        if (receiptDate && context.shipments.some((s) => s.date < receiptDate))
          p.issues.push(
            "This receipt postdates the documented buyer dispatch. It supports a later received input only.",
          );
      }
    }
    for (const p of model.parts) {
      claims.push({
        id: `origin/${p.id}`,
        label: `${p.name} · material origin`,
        value: p.origin || null,
        refs: p.originRefs || [],
        publicKey: "componentOrigins",
        component: p.id,
        scope: p.scope,
        issue: p.origin ? null : "Material origin unresolved",
      });
    }
    for (const c of [...model.facts, ...context.facts]) {
      if (!claims.some((x) => x.id === c.id))
        claims.push({ ...c, refs: c.refs || [] });
    }
    for (const c of claims) {
      c.signature = JSON.stringify([
        c.value,
        c.issue || "",
        c.scope || "",
        c.refs
          .map((r) => [r.sourceId, r.locator, r.excerpt])
          .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
      ]);
      c.history = state.reviews.filter((r) => r.claim === c.id);
      const last = c.history.at(-1);
      c.decision = last?.signature === c.signature ? last : null;
      c.status =
        c.decision?.status ||
        (!c.value || !c.refs.length
          ? "Unresolved"
          : last
            ? "Changed · review required"
            : c.issue
              ? "Flagged for review"
              : "Needs review");
      c.accepted = c.decision?.status === "Approved";
      c.effective = c.accepted ? c.decision.value : null;
    }
    return {
      ...model,
      context,
      claims,
      issues: [...model.issues, ...context.issues],
      byId: Object.fromEntries(claims.map((c) => [c.id, c])),
    };
  }
  function review(state, id, signature, status, value, reason) {
    const c = graph(state).byId[id];
    if (!c || c.signature !== signature)
      throw Error("Evidence changed. Reopen the claim before reviewing.");
    if (!["Approved", "Deferred"].includes(status))
      throw Error("Invalid review decision.");
    if (status === "Approved" && (!c.value || !c.refs.length))
      throw Error("Import supporting evidence first.");
    if (
      status === "Approved" &&
      c.publicKey === "componentOrigins" &&
      value !== c.value &&
      ![
        "Canada",
        "United States",
        "Mexico",
        "Taiwan",
        "United Arab Emirates",
        "China",
      ].includes(value)
    )
      throw Error("Choose a supported country for an origin correction.");
    if (JSON.stringify(value) !== JSON.stringify(c.value) && !reason?.trim())
      throw Error("Enter a reason for the correction.");
    state.reviews.push({
      id: newId(),
      claim: id,
      signature,
      status,
      value,
      reason: reason.trim(),
      at: new Date().toISOString(),
    });
  }
  function shareable(g) {
    const out = {};
    for (const key of Object.keys(fields)) {
      const candidates = g.claims.filter(
        (c) => c.publicKey === key && c.accepted && !c.issue && c.refs.length,
      );
      if (!candidates.length) continue;
      const used = key === "componentOrigins" ? candidates : [candidates[0]];
      const value =
        key === "componentOrigins"
          ? used.map((c) => ({
              component: g.parts.find((p) => p.id === c.component).name,
              country: String(c.effective),
              basis: "Received input. Finished-unit consumption unverified.",
            }))
          : used[0].effective;
      if (
        key !== "componentOrigins" &&
        typeof value !== "string" &&
        !(Array.isArray(value) && value.every((x) => typeof x === "string"))
      )
        continue;
      out[key] = {
        value,
        claims: used,
        signature: JSON.stringify(used.map((c) => [c.id, c.decision.id])),
      };
    }
    return out;
  }
  function publish(state) {
    const current = shareable(graph(state));
    const payload = {},
      evidence = {},
      citations = {};
    for (const key of Object.keys(fields)) {
      const field = current[key];
      if (!field || state.sharing[key] !== field.signature) continue;
      payload[key] = structuredClone(field.value);
      evidence[key] = field.claims.map((c) => {
        const reference = "EV-" + newId().slice(0, 13);
        citations[reference] = {
          claim: c.id,
          review: c.decision.id,
          refs: structuredClone(c.refs),
        };
        return reference;
      });
    }
    if (!Object.keys(payload).length)
      throw Error("Select at least one reviewed field for this publication.");
    payload.evidence = evidence;
    const record = {
      id: newId(),
      at: new Date().toISOString(),
      payload,
      citations,
    };
    state.publications.push(record);
    return record;
  }
  function recordImport(state, received, staged = []) {
    const before = graph(state);
    const known = new Set(state.sources.map((s) => s.document.id));
    let added = 0,
      duplicate = 0;
    for (const item of received) {
      if (known.has(item.document.id)) {
        duplicate++;
        continue;
      }
      known.add(item.document.id);
      state.sources.push(item);
      added++;
    }
    state.staged = state.staged.filter((s) => !known.has(s.document.id));
    for (const s of staged)
      if (
        !known.has(s.document.id) &&
        !state.staged.some((x) => x.document.id === s.document.id)
      )
        state.staged.push(s);
    const after = graph(state),
      changes = [];
    for (const c of after.claims) {
      const previous = before.byId[c.id];
      if (previous && previous.signature !== c.signature) {
        const field = c.publicKey || null;
        changes.push({
          id: c.id,
          label: c.label,
          before: previous.value,
          after: c.value,
          field,
          wasPublished:
            !!field &&
            Object.hasOwn(state.publications.at(-1)?.payload || {}, field),
        });
      }
    }
    const at = new Date().toISOString();
    if (changes.length) state.changes.unshift({ at, items: changes });
    state.imports.unshift({
      at,
      added,
      duplicate,
      staged: staged.length,
      changes: changes.length,
    });
  }
  globalThis.Vault = {
    read,
    change,
    empty,
    graph,
    review,
    shareable,
    publish,
    recordImport,
    fields,
    asOf,
  };
})();
