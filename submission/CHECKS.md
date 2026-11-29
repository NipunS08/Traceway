# Core acceptance record

Test environment: 27 November 2026, Toronto time. A fresh, isolated Chromium profile used the supplied Avonbrook archive. The starting vault was empty and the external-provider requests were blocked. The UI/UX polish gate remains closed until all six checks, including anonymous hosted access, have passed.

| Check | Result | Reproduction and observation |
| --- | --- | --- |
| Raw data to result | Pass locally | Import the original ZIP. The application read 40 baseline sources including three cited public website captures and six scanned PDFs. The journal recorded no parsing errors. The released drawing and engineering BOM supported nine Rev B inputs. A matching supplier declaration was reserved and later imported from its bytes. |
| Traceability and bilingual evidence | Pass | Open the BOM row from a component, the French historical casting claim and a company certificate. The test retrieved the original workbook and both original PDFs, verifying the SHA-256 of each against its source reference. The French excerpt and English interpretation appeared together. |
| Messy data and review | Pass | The tracker retained an unknown component origin, flagged an expired supplier quality certificate, and surfaced opposing HS candidates and the unsupported website sourcing claim. Duplicate import added zero sources. A reasoned product-title correction and a deferred certificate decision survived reload. |
| Evidence changes and map | Pass | Approve the four baseline origin proposals, then import the reserved declaration. It created a fastener review task. Confirming it moved the count from 4/9 to 5/9. Pin, dotted route and list opened the same record. Unpriced buyer freight stayed unknown and the historical purchase transport reconciled once to its original invoice line. |
| Buyer data boundaries | Pass | Publish identity and four origin summaries, change internal evidence and re-export. Version one remained identical. Explicit reselection and republication produced version two with five origins. Downloaded JSON held the two allowed fields and opaque evidence handles. Original filenames, supplier names and private locators were absent. The buyer view opened in a separate empty profile without opening a vault. Zero document POST requests occurred. |
| Hosted judge entry point | Blocked by owner-private access | Local fresh-profile rehearsal passed with external providers blocked. The owner requested that the Site stay owner-private. Anonymous judges must use the local run instructions with their authorized event ZIP. |

## Personalized dashboard acceptance

Run `tests/onboarding.cjs` with the event ZIP and two configured local accounts. The walkthrough in the README also works on the local preview with no configured accounts.

| Check | Evidence |
| --- | --- |
| Fresh sign-in | A fresh account entered import setup, reached the layout cards, and opened My dashboard. |
| Real Avonbrook data | 37 files plus three public captures produced nine AMB-240 Rev B BOM inputs. The dashboard opened the original Brennick CUSMA email at its message body and surfaced the expired supplier certificate. |
| Genuine personalization | Trade led with CUSMA review, Map with the globe, and Passport with eligible buyer fields. The supplier update changed the HW-M10-BOLT task from unknown to a proposed United States origin. |
| Failure and duplicate | A corrupt ZIP showed an error while the good ZIP imported. Retrying after a simulated website outage added three captures. Re-importing the event ZIP added zero sources. |
| Persistence | Pending files survived refresh. Incomplete setup resumed after sign-in. A draft layout left the saved dashboard intact until Build dashboard. The completed layout and supplier record survived sign-out and refresh. |
| Account and buyer boundaries | A second account in the same browser opened an empty evidence workspace and had no snapshot. The first account retained its evidence and original publication. The export regression verified that only explicit republication changed buyer data. |
| Local judge path | A fresh 390 × 844 browser used Try Avonbrook demo on the unconfigured local preview, parsed the event ZIP, built the recommended layout, and opened the Brennick email. The layout cards stacked, the globe fit the viewport, and a second demo started empty. |
| Hosted judge path | The registered owner-private Site returned `404 project_not_found`. The local preview is the available judge route. |

## Rubric evidence

- **Innovation and creativity, 30%.** A document change produces a specific review task, map effect and buyer-field impact. Old publications retain their reviewed values and references.
- **End-to-end working demo, 20%.** A fresh local browser ingested the organizer archive and reached a verified buyer export. Anonymous hosted entry remains blocked by the requested owner-only audience.
- **Usefulness to a real manufacturer, 20%.** The workflow answers the buyer’s evidence request, exposes the classification discrepancy, and identifies missing lot evidence and expired certification. Finishing a shipment-level determination would require material consumption records and a confirmed product-specific rule.
- **Trust and data control, 15%.** Original bytes, bilingual excerpts, internal locators and approval history remain in the manufacturer’s browser. Public links contain a frozen field allowlist. Account controls, signed attestations, backups and revocation remain production work.
- **Demo and explanation, 15%.** The README, walkthrough and recording script cover the architecture and trade-offs. YouTube publication requires a selected channel and visibility.


## Delivery verification

The registered hosting project was owner-only with one owner, zero external viewers and zero groups. The hosting provider returned `404 project_not_found` during the release check, leaving deployment unverified. The project ID is in the local hosting configuration for owner access.

The local narrated MP4 runs **2 minutes 26 seconds**. Its nine chapters were recorded from the application, then encoded as H.264 with AAC audio. A frame contact sheet was inspected. The video is delivered separately from the repository and deployment assets. YouTube publication remains open pending channel and visibility selection.

## Live CUSMA Updates verification

The local browser run finished the source refresh at **2026-11-28 18:38:46 UTC**. The feed contained **21 deduplicated public records** and zero test fixtures.

| Source and tested path | Response | Records received or scanned | Retained |
| --- | --- | ---: | ---: |
| GDELT `/api/v2/doc/doc` with the encoded seven-day ArtList query | 429 · provider rate limit | 0 | 0 |
| Canada Gazette `/rss/p1-eng.xml` | 200 · recent issue contents checked | 447 RSS issue entries | 0 relevant |
| Canada Gazette `/rss/p2-eng.xml` | 200 · recent issue contents checked | 237 RSS issue entries | 1 |
| Global Affairs Canada `/trade-commerce/trade-agreements-accords-commerciaux/agr-acc/cusma-aceum/news-nouvelles.aspx` | 200 · some underlying documents unconfirmed | 38 candidate links | 5 |
| CBSA `/services/cusma-aceum/rr-eng.html` | 200 · some underlying documents unconfirmed | 4 candidate links | 4 |
| Federal Register `/api/v1/documents.json` plus underlying document APIs | 200 | 20 summaries | 9 |
| CBP `/trade/priority-issues/trade-agreements/free-trade-agreements/USMCA` | 200 | 2 candidate links | 1 |
| Secretaría de Economía `/se/prensa/consultas-publicas-para-la-revision-del-tratado-entre-mexico-estados-unidos-y-canada-t-mec` | 200 | 1 consultation publication | 1 |

- The browser opened the underlying Gazette order SOR/2026-227. The notice’s registration and commencement clause supported the October 23, 2026 effective date. The real CBP guidance opened from **Matched to company** and linked AMB-240 Rev B, the Brennick request, and the Toledo dispatch. Live publisher navigation was blocked because GDELT returned no articles. The browser verified the News empty state, and an isolated response verified discovery and publication dates as distinct fields.
- Labeled test fixtures exercised Review now, Watch, Needs more data, and No match. The official-origin fixture went from four to five company links after importing the original Kestwood declaration through **Import more files**. The fastener and supporting source opened from a saved review after reload. A separate demo started with an empty review list, and the browser sent no private data through the trade-source endpoints.
- Isolated backend tests verified duplicates, official revisions, cooldown, overlapping requests, stale data, and provider recovery. Browser tests verified the manual refresh cooldown, mobile layout, and detail focus. The original sign-in, tracker, map, and buyer publication regressions passed.
- The local server ran the startup fetch and schedules healthy checks every 30 minutes. The hosting provider returned `404 project_not_found` for the registered owner-only project, which blocked hosted scheduling and verification.
