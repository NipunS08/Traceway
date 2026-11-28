/* Scope is based on document roles and file formats. Private supplier identities are learned from the files. */
(() => {
  const baseline = [
    /AMB-240.*(?:D01|BOM).*RevB.*\.pdf$/i,
    /(?:Engineering_BOMs|Series_Costing|receiving_log).*\.xlsx$/i,
    /(?:CUSMA.*request|renewal_status).*\.eml$/i,
    /(?:ISO_Status_Memo|HS_notes).*\.docx$/i,
    /(?:ISO9001_.*|.*Certification_Quote|W47-1_Company_Certificate|Lettre_renouvellement|Certificat_usine|Fiche_technique_6061|Facture_FA|^INV-\d{5}\b|^inv\d+_R\d_scan|MTR_Heat|MTR_B\d|.*Supplier_Declaration|.*Cert_of_Conformance|.*CUSMA_Certification|.*Certification_.*|.*-CI-\d+|INV-26-\d+_.*|^45000\d+|.*Statement_Oct).*\.pdf$/i,
    /EDI856.*\.edi$/i,
  ];
  function inScope(entry) {
    return (
      baseline.some((pattern) => pattern.test(entry.name)) &&
      !/prequal.*renewal|Insurance_renewal/i.test(entry.name)
    );
  }
  async function readFiles(files, progress) {
    const received = [],
      staged = [],
      rejected = [];
    let skipped = 0;
    const current = await Vault.read();
    const indexed = new Map(
      [...current.sources, ...current.staged].map((x) => [x.document.id, x]),
    );
    for (const input of files) {
      const archive = /\.zip$/i.test(input.name);
      const entries = await TraceReader.unpack(input);
      const selected = archive ? entries.filter(inScope) : entries;
      skipped += entries.length - selected.length;
      for (const [i, entry] of selected.entries()) {
        const prefix = `${i + 1} of ${selected.length} · ${entry.name}`;
        progress(prefix);
        try {
          const file = await entry.read();
          const hash = await TraceReader.hash(file);
          let item = indexed.get(hash);
          if (!item) {
            const document = await TraceReader.parse(file, entry.path, (msg) =>
              progress(
                `${prefix} · ${typeof msg === "string" ? msg : "Reading document"}`,
              ),
            );
            item = { document, blob: file };
            indexed.set(document.id, item);
          }
          // Withhold the later supplier declaration so the presenter imports it as a separate event.
          if (
            archive &&
            isOriginUpdateDocument(item.document) &&
            !current.sources.some((s) => s.document.id === item.document.id)
          )
            staged.push(item);
          else received.push(item);
        } catch (error) {
          rejected.push({
            name: entry.name,
            reason: String(error.message || error),
          });
        }
      }
    }
    return { received, staged, rejected, skipped };
  }
  globalThis.Imports = { inScope, readFiles };
})();
