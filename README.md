# Traceway — Track A

Traceway helps Avonbrook answer a buyer’s CUSMA evidence request for the AMB-240 Rev B hybrid steel/aluminium isolated equipment mount. A reviewer can go from a raw document to a proposed claim, inspect its evidence, and see which map entries and published buyer fields a change affects.

## Run locally

Use a recent desktop Chrome or Edge with IndexedDB, Web Crypto, WebAssembly and `DecompressionStream('deflate-raw')`. From the project directory run the following command. Python 3 and `curl` are the only server dependencies.

```sh
python3 serve.py --port 4174
```

Open **http://127.0.0.1:4174/**. Choose **Choose ZIP or source files** and select your organizer-provided `Avonbrook.zip`. No login or provider key is required. Registered judges use their own authorized event archive. A new browser profile starts with an empty vault.

The server exposes the static application and a fixed public-website capture route. A plain static host also works. `python3 -m http.server 4173 --bind 127.0.0.1 --directory dist` serves the dated public capture. A localhost or HTTPS origin is required for the browser readers.

The Site was registered as owner-private. Deployment is unverified because the current Sites connection cannot resolve the registered project. For judging on another device, run the local project with an authorized event archive.

## Judge walkthrough

1. Import the ZIP. The scope selector reads the Rev B drawing and scan, engineering/costing workbooks, receipts, relevant purchasing evidence, the buyer request and trade records. It reserves the matching supplier blanket for a later import. Individual source files can also be added. The results show duplicates, excluded entries, OCR confidence and unsupported input errors.
2. Open **Buyer request**. Inspect the tariff discrepancy, the incomplete signed blanket row and the supplier ISO renewal notice. In the historical casting claim, compare the original French excerpt to its English interpretation and the lot on the receipt. Open the original PDF or spreadsheet row.
3. In **CUSMA tracker**, review the candidate origins for the plate, tube, clevis kit and isolator pad. The nine-line denominator includes consumables. The initial raw import leaves every claim awaiting a human decision. The four supported approvals give coverage of **4/9**. The tracker shows standard extended input values, their currency and an unresolved balance.
4. Approve product identity in **Evidence workspace**. In **Buyer passport**, select identity and the origin summaries and publish version one. Open the standalone buyer link or export the approved JSON.
5. In **Evidence workspace**, choose **Import supplier declaration**. The impact panel identifies the previously unresolved fastener origin and the affected buyer field. Review the declaration, specification, validity dates and receipt. The identified receipt postdates the recorded buyer dispatch. Approval increases received-input coverage to **5/9**. Finished-unit consumption remains unverified.
6. In **Product map**, select the new pin, dotted route or manifest entry. Each opens the same evidence. The gusset and other unresolved origins stay listed. The shipment view distinguishes the actual buyer dispatch from historical purchase records, port of loading, receiving location and supplier address. Freight remains unknown where unsupported. A single invoiced purchase charge is counted once, separately from the buyer shipment and material costs.
7. Return to **Buyer passport**. Version one still contains four origin summaries. Re-select the changed field and publish version two. The new export includes five. Every published field links to an opaque reference in the internal evidence index.

The narrated recording is delivered locally as `submission/Traceway-demo.mp4` (2:26). The [script](submission/DEMO.md) accompanies it.

## Architecture and data control

| Stage | Implementation |
| --- | --- |
| Read authorized sources | The browser reads the ZIP directory and decompresses selected entries only. It also accepts individual PDFs, spreadsheets, email, Word, text, images and EDI. Import filters constrain the default scope and leave unrelated files alone. |
| Extract | PDF.js reads text and page coordinates. English/French Tesseract OCR runs locally when a page has insufficient text. XLSX/Word use local ZIP/XML readers. The EML reader decodes MIME text. The website capture script reads three public pages and preserves selected sections, URLs and capture times. |
| Link | Deterministic extractors join the released BOM, standard costs and receipts to part, supplier, date, heat/lot, invoice or blanket scope. Statements from the website remain claims. The reader keeps original bytes, the extracted passage and location together. Scope and human verification matter especially on noisy scans. |
| Review | IndexedDB stores source blobs, SHA-256 document IDs, proposals, reviewer decisions, reasons, share selections and publications. Transactional writes preserve review history. A signature of the value and cited evidence invalidates an earlier approval when the claim changes. Duplicate file bytes retain their original source identity. |
| Publish | The allowlist contains product identity, materials, assembly country, reviewed input-origin summaries and an applicable, scoped certification. The exporter requires both a reviewed claim and a current sharing selection. Each publication freezes the approved values and creates an internal citation index. The standalone buyer page uses only the public payload in a URL fragment and never opens the private database. |

The data flow is `original file → cited proposal → review decision → tracker / map → field approval → immutable snapshot`. The private graph could move to a company-controlled CMS by implementing collections for those objects behind authenticated storage. The public projection could continue serving the same schema.

There is no external LLM or WebRouter dependency. The bounded rules make every join inspectable, including matched and rejected evidence. OCR confidence describes recognition quality. It does not establish the legal truth of the text. The live local server fetches only organizer public pages. If the website is unavailable, the app uses the dated public capture. Refresh the bundled capture with `python3 tools/capture_website.py`.

## Verification

The isolated browser acceptance suite drives UI controls, checks original source bytes, switches between map and register, inspects actual downloaded JSON, and opens a buyer link in a new profile. It blocks requests to external providers. Supply the authorized ZIP from outside the repository.

```sh
node tests/acceptance.cjs /path/to/Avonbrook.zip http://127.0.0.1:4174/
```

Install `playwright` and its Chromium browser for test development, or set `PLAYWRIGHT_MODULE` to an existing Playwright installation and `CHROME_PATH` to a Chrome executable. Run the same command with the deployed HTTPS URL to test anonymous judge access. No private sources or extracted case data are checked into the project. See [acceptance results](submission/CHECKS.md).

## Scope and next steps

- Evidence matching covers one product and the supplied document layouts. Additional suppliers and revised layouts need extractor tests. Matching evidence for a purchased or received input does not prove which finished unit consumed it.
- No supported unit-level RVC or Canadian-content calculation follows from standard BOM cost alone. The tracker exposes known reviewed material costs, missing evidence and the disputed classification for human follow-up. It issues no certification.
- Buyer links are self-contained copies. They can be forwarded and cannot be revoked. Opaque evidence handles resolve in the publisher’s private vault. The demo has no identity verification, digital signature, multi-user authorization, backend backup or public certificate registry.
- Next, join material issues to job travellers and dispatches, add authenticated versioned company storage, add certificate expiry reminders, and publish signed or revocable buyer references. Extend regression coverage with manufacturer-reviewed document variants.

## Third-party components

See [reader notices](dist/vendor/NOTICE.txt) and bundled licenses. The existing Traceway design and North American map are reused. Natural Earth provides world boundaries. The regional relief asset includes terrain credits. DM Sans is included with its SIL Open Font License. The event archive is supplied by the organizers for local use and is excluded from the repository and hosting package.
