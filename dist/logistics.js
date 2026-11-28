/* Attach only purchasing records with an actual component or lot match. */
function purchaseEvidence(docs, parts) {
  const items = new Map();
  for (const d of docs)
    for (const page of d.pages || []) {
      const text = page.text || "",
        lines = text.split("\n");
      const linked = parts.filter(
        (p) =>
          p.refs.some((r) => r.sourceId === d.id) ||
          p.originRefs.some((r) => r.sourceId === d.id),
      );
      if (!linked.length) continue;
      const ref = (line, english) => ({
        sourceId: d.id,
        locator: page.locator,
        excerpt: line.trim(),
        ...(english ? { english } : {}),
      });
      const invoice = text.match(/Commercial Invoice\s+(\S+)/i),
        port = text.match(/Port of Loading\s+([^,\n]+),/i),
        dest = text.match(/Destination\s+([^,\n]+),/i);
      if (invoice && port && dest) {
        const date = text.match(/Invoice Date\s+(\d{4}-\d{2}-\d{2})/)?.[1];
        const mode = lines.find((l) => /Shipping Method/.test(l));
        items.set(invoice[1], {
          id: invoice[1],
          from: port[1].trim(),
          to: dest[1].trim(),
          date,
          mode: mode?.replace(/^.*Shipping Method\s*/, "") || "Unknown",
          status: "Unpriced",
          base: null,
          fees: null,
          currency: null,
          allocation:
            "Shared purchase invoice. Per-mount freight and onward transport are unknown.",
          refs: [ref(port[0]), ref(dest[0]), ...(mode ? [ref(mode)] : [])],
          inputIds: linked.map((p) => p.id),
        });
      }
      const fr = text.match(/FACTURE N[°º]\s*(\S+)/i),
        amountLine = lines.find((l) => /^TRANSPORT\s/i.test(l));
      if (fr && amountLine) {
        const amounts = [...amountLine.matchAll(/([\d ]+,\d{2})\s*\$/g)];
        const date = text.match(/Date de\s+(\d{4}-\d{2}-\d{2})/)?.[1],
          currency = text.match(/Devise\s+([A-Z]{3})/)?.[1];
        const destination = text.match(
          /Expédié à[\s\S]{1,240}?,\s*([A-Za-z-]+),\s*ON\b/,
        )?.[1];
        if (!amounts.length || !date || !currency) continue;
        items.set(fr[1], {
          id: fr[1],
          from: null,
          to: destination || null,
          date,
          currency,
          mode: "Unknown",
          status: "Invoiced",
          base: Number(amounts.at(-1)[1].replace(/ /g, "").replace(",", ".")),
          fees: null,
          allocation:
            "Historical mixed purchase. The transport line covers the entire invoice before tax. Finished-unit allocation and dispatch point are unknown.",
          refs: [
            ref(amountLine, "Fixed transport charge for the whole purchase."),
            ref(text.match(/Date de[^\n]*/)[0]),
            ...linked
              .flatMap((p) => p.refs.filter((r) => r.sourceId === d.id))
              .slice(0, 1),
          ],
          inputIds: linked.map((p) => p.id),
        });
      }
    }
  return [...items.values()];
}
