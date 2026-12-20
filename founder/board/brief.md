# Board brief: Buffr Sandbox

This brief stands alone. It states facts from the project's own documents and owner answers. It holds no opinion of the idea.

## The idea
Buffr Sandbox is one shared digital sandbox for Namibia's financial and communications supervisors and the firms they supervise. It provides synthetic bank and payment data, a reference open-banking stack (consent, account information, payment initiation, confirmation of funds and payee), simulated national payment rails (Namclear batch clearing, NISS settlement, IPN instant payments, SADC-RTGS), simulated digital public infrastructure (identity, proof of life, population register, geography, consent, PKI, e-signature), a company-registry simulation, governed workspaces for innovators (code, terminal, notebook modes), an Observation Deck for supervisors, a vendor marketplace, evidence packs and exit evidence, and Buffr RegLens, a policy-friction tool whose findings are never published without a named human approver.

## Who it is for
- Innovators: fintechs, third-party providers and other firms that want to test a product before holding real customer data.
- The three supervisors: the Bank of Namibia (payments, banking, a FinTech Innovation Regulatory Framework revised and signed on 3 March 2026 with Allow-and-See and Regulatory Sandbox programmes), NAMFISA (non-bank financial institutions, a seven-stage guidance-note sandbox process) and CRAN (communications; an ICT regulatory sandbox announced on 12 June 2026, framework still to be developed). NamRA advises on tax, customs and e-invoicing.
- Banks and institutions (reference banks in the synthetic data: Bank Windhoek, FNB Namibia, Standard Bank Namibia, Nedbank Namibia, NamPost), vendors (marketplace listings and scorecards) and platform operators.

## The problem as the project states it
None of the three supervisors operates digital sandbox infrastructure today; each has process only. Products cross mandates (mobile money, non-bank finance over SIM cards, postal banking), so the owner argues one platform with multi-supervisor review is better than three separate builds. The project says to build now and not wait for any supervisor's digital programme.

## What exists today (facts, each checked in the repository)
- A working platform of 62 services (`audit:architecture`), a web console (865 documented routes) and a public marketing site live at sandbox.buffr.ai.
- Tests: whole suite 738 passing tests, 0 failing (2026-11-11); 12 browser journeys and an 865-route sweep at three widths pass against real services; static gates pass; a backup and restore drill on Docker Postgres passed.
- A national sandbox framework document written by the owner for discussion with the Bank of Namibia, NAMFISA, CRAN and the Ministry of Information and Communication Technology. It is a proposal. No supervisor or ministry has adopted it or agreed to anything.
- A production target decided by the owner: Docker (single host) for a synthetic-only service.

## What does not exist (facts)
- No customer has paid and no price is set. No pilot is signed with any supervisor. No supervisor signature, adoption or letter of support is recorded.
- No real participant, supervisor or bank data is held. Connections to live banks, rails, BIPA, NamRA or ASYCUDA are not made and are refused in code until separate agreements exist.
- No external penetration test, no SOC 2, ISO 27001 or similar certification, and no accessibility certification. The platform makes no such claim.
- Production secrets, a real host and alert delivery to a named person are not set up (owner items). Real-data cut-over would need Namibian production storage, written confirmation from all three supervisors and a data-protection arrangement.
- Hard rules: exit evidence is never a licence; the platform takes no regulator decisions and never assigns a regulatory track; RegLens never publishes without a named human with fresh MFA.

## Money (owner answers, 2026-11-11)
- Revenue model chosen: supervisors use the sandbox free; vendors and banks pay. No price or fee schedule exists.
- Funding assumption: grant or donor funded (hosting and a small team). No grant has been applied for or awarded as far as the documents record.

## Comparable programmes the project cites (from the owner's research, not independently re-verified here)
UK FCA Digital Sandbox (built on NayaOne), Singapore MAS API Exchange (APIX), UAE ADGM Digital Lab, Hong Kong HKMA sandbox, DIFC/DFSA tokenisation work. The project states that no African regulator-run digital sandbox of this kind is known to it. A published SOC 2 report of NayaOne exists; foreign success rates and fees are not claimed as facts for Namibia.

## Founder
George Nekwaya (owner and builder; holds a B.Eng and an MBA in Data Analytics, Innovation and Strategy). Team size and any co-founder or funding to date are not stated in the documents.

## Progress since 2026-11-11 (2026-12-20)
Health vertical delivered (insurance, impairment, investment, group assurance, severe illness, claim fraud detection). Postal network service delivered (operators, service points, hubs). Open gaps G-113 to G-120 remain for the NamPost vertical. 865 routes documented, 0 without auth.

## Open questions nobody has answered yet
Market size, number of Namibian firms who would test, what a bank or vendor would pay, whether a supervisor will sponsor a pilot, grant availability, cost to run, and who the first paying customer is.
