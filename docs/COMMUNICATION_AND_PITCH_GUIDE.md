---
status: canonical
owner: Product owner
last_reviewed: 2026-11-11
---

# Communication, storytelling and pitching (Buffr Sandbox)

Working guide for Buffr Sandbox talks: supervisors (Bank of Namibia, NAMFISA, CRAN, Ministry), innovators, partners, and investors. Built from Harvard Business School / HBR practice, consulting standards (Minto / McKinsey SCR–SCQA), classical rhetoric, Sequoia / Y Combinator / Guy Kawasaki pitch norms, and Sandbox product constraints in `docs/PRD.md`.

Prefer **one framework per artefact**. Do not stack every model into one deck. Companion: Checkpoint’s sibling guide at `buffr-ai/buffrcheckpoint/pitchx/COMMUNICATION_AND_PITCH_GUIDE.md` (same method, different product).

---

## 1. What good business communication is doing

Every serious pitch does three jobs at once:

| Job | Classical name | What the listener needs |
|---|---|---|
| Trust you | **Ethos** | Why you are the right operator for this layer |
| Feel the stakes | **Pathos** | Why fragmented sandboxes and paper process hurt now |
| Believe the plan | **Logos** | Why the architecture, controls and proof hold |

Aristotle’s triad still maps onto rooms that matter for Sandbox: supervisors and counsel often decide on ethos (honesty, jurisdiction, no overclaim), then check logos (evidence, MFA, synthetic boundary). Investors decide on ethos and pathos, then justify with logos. A talk that is only architecture feels cold; a talk that is only vision without DEC-32 honesty fails diligence.

**Audience first (Duarte).** The presenter is not the hero. The audience is. You are the mentor. Design every line around what *they* must believe, feel and do next.

---

## 2. Communication styles (pick by room)

Style is how much structure, emotion and evidence you load for *this* listener.

| Style | When to use | Risk if overused |
|---|---|---|
| **Executive / pyramid** | VCs, boards, time-poor sponsors | Sounds abrupt if you skip national stakes |
| **Story / sparkline** | Demo days, public stages, founder nights | Feels theatrical if proof is thin |
| **Consultative / SCQA–SCR** | Supervisors, procurement, partner workshops | Slow if you bury the ask or the boundary |
| **Socratic / dialogue** | Diligence calls, institution fidelity reviews | Weak if you never state a position |
| **Technical / proof** | Security review, RegLens, console journeys | Loses non-specialists |

**Rule:** open in the room’s preferred style, then switch. Supervisor packet = SCQA + pyramid honesty. Investor meeting = Sequoia open (what changed / what you do / fast facts), then dialogue.

### Quick style checklist before you speak

1. Who decides, and what do they fear (licence confusion, data residency, fake “live bank”)?
2. How much time until they tune out? (Often 60–90 seconds.)
3. What must they be able to repeat about Sandbox tomorrow?
4. What must they *not* walk away believing? (Write the banned phrases.)

### Banned beliefs for Buffr Sandbox (never imply)

Aligned with `docs/PRD.md` hard constraints and `docs/SECURITY.md` claim discipline:

- Exit from the sandbox is **not** a licence or authorisation.
- The platform does **not** make regulator decisions; humans do.
- RegLens does **not** publish without a named human approver.
- Today is **synthetic only**; partner-test and authorised live are inactive until separate approval packages (DEC-32).
- Do not say “certified”, “compliant”, “audited” or “Bank of Namibia endorsed” without a dated instrument citation.
- Do not imply CRAN hand-over, live ASPSP feeds, or Namibian production hosting until those are true and evidenced.

---

## 3. Frameworks Harvard and consultants teach

### 3.1 Minto Pyramid Principle (McKinsey; Barbara Minto)

**Answer first.** Then supporting arguments. Then evidence.

```
Governing thought (the answer)
├── Argument 1  (MECE with 2 and 3)
│   └── Data / example
├── Argument 2
│   └── Data / example
└── Argument 3
    └── Data / example
```

**MECE:** mutually exclusive, collectively exhaustive.  
**Vertical rule:** each level summarises the level below.  
**Horizontal rule:** ideas at one level are the same kind of thing, ordered by time, structure or importance.

Use for: emails to investors, one-pagers, Q&A, the first 30 seconds of a supervisor call.

**Sandbox example (pyramid):**  
*Buffr Sandbox is the shared technical layer for Namibia’s digital innovation tests: synthetic banks and rails, open-banking APIs, governed workspaces, and an Observation Deck — without pretending exit is a licence.*  
Support: (1) one shared stack instead of duplicate per-supervisor builds, (2) human decisions and MFA on supervisory actions, (3) connection modes stay simulation until approved (DEC-32).

### 3.2 SCQA (Situation – Complication – Question – Answer)

Minto’s narrative opener. BCG-style decks often compress Q+A into a “resolution”.

| Step | Job | Sandbox example |
|---|---|---|
| **Situation** | Shared, agreed context | Namibia has sandbox *processes* (BoN framework, NAMFISA cohorts, CRAN intent) |
| **Complication** | What broke or changed | There is no shared national *technical* layer; each programme rebuilds mocks, data and evidence |
| **Question** | The decision question | How do innovators and supervisors test safely on one stack without implying live banks or auto-licensing? |
| **Answer** | Your recommendation | Buffr Sandbox: synthetic data, simulated rails and DPI, Observation Deck, RegLens with human review, exit as evidence only |

### 3.3 SCR (Situation – Complication – Resolution)

Same lineage as SCQA; the question stays unspoken. Best for slides and short spoken recommendations. Write the Resolution first, then work backward (McKinsey practice).

### 3.4 Duarte Presentation Sparkline (HBR)

Great talks oscillate between **what is** and **what could be**:

```
What is  →  What could be  →  What is  →  What could be  →  …  →  New bliss + call to action
```

Use for: stage talks and vision closes. Every “could be” needs a proof beat nearby (journey, console, register).

### 3.5 Three-act / Freytag under the business talk

1. **Act 1:** world as it is (process without shared tech).  
2. **Act 2:** stakes rise (fragmentation, evidence gaps, false “live” risk). Product and proof.  
3. **Act 3:** ask and future (reference implementation; partner/live only with packages).

### 3.6 Robert McKee via HBR (*Storytelling That Moves People*)

Persuasion deepens when the story shows **expectation vs uncooperative reality**, not a rosy slide of results. For Sandbox: the conflict is “we need credible tests” vs “we must not fake live banks or licences.” Antagonists: fragmentation, overclaim, missing evidence.

---

## 4. Storytelling that works for Sandbox

### Principles

1. **Specific over generic.** “A supervisor opens Observation Deck and exports the case queue” beats “better RegTech.”
2. **One protagonist.** Usually the innovator compliance lead or the supervisor officer — not the platform.
3. **One conflict.** Shared synthetic layer vs duplicated mocks and licence confusion. Do not fight five dragons.
4. **Proof inside the story.** Console journeys 12/12; width sweep 43/43; MFA per decision; DEC-32 inactive modes.
5. **End on action.** Packet authorisation, fidelity reviewers, capital for hosting, partner intros — not “thank you” alone.

### Story shapes

| Shape | Beat pattern | Best for |
|---|---|---|
| **Origin** | I saw X → it kept happening → we built Y | Founder credibility |
| **Customer journey** | They tried A → it failed → they use Y | Innovator clarity |
| **Before / after** | Status quo → intervention → new state | Demo days |
| **Why now** | Law + cohort pressure + vacuum | Sequoia “Why now” |

### What not to do

- Do not invent supervisors, pilots or live bank partnerships.
- Do not use jargon the room cannot repeat (“hybrid vector-KG RegLens” without a plain line first).
- Do not put the ask after the energy dies.
- Do not let the deck narrate the same words you speak.

---

## 5. Pitching investors and VCs

### 5.1 Sequoia meeting open (first five minutes)

1. **What changed?** Discontinuous shift (national sandbox processes without shared tech; open banking and DPI expectations).  
2. **What you do:** One sentence — shared national digital sandbox for Namibia (synthetic rails, open banking, Observation Deck).  
3. **Fast facts:** Stage, traction evidence (what is built), raise size, use of funds. Then pause for their concerns.

### 5.2 Sequoia thinking order (deck)

Purpose → Problem → Solution → Why now → Market → Competition / alternatives → Product → Business model → Team → Financials → Vision.

### 5.3 Y Combinator bar (Seibel / demo day)

- **30-second pitch:** what you do → market size → traction (or speed of build if pre-revenue).  
- **Two-minute pitch:** add insight, model, team proof, specific ask.  
- Quality bar: clear, exciting, informative, memorable. Prefer simple language (“mom test”).

### 5.4 Guy Kawasaki 10 / 20 / 30

- **10** slides (or fewer)  
- **20** minutes (leave dialogue)  
- **30**-point font minimum  

Purpose of a pitch is not closure; it is to reach the next diligence stage.

### 5.5 Implicit VC scorecard (Sandbox-flavoured)

| Question | Weak answer | Strong answer |
|---|---|---|
| What do you do? | Feature laundry list | One sentence + who the buyers/sponsors are |
| Why you? | Generic hustle | Namibia domain, regulatory literacy, built stack |
| Why now? | “Digital transformation” | Named frameworks/cohorts + shared-layer vacuum |
| Market? | Huge African TAM slide | Bottom-up: supervisors + innovator cohorts × fees/value |
| Risk? | “No competition” | NAMFISA/BoN process sandboxes as complements; honest synthetic boundary |
| Capital buys? | “Runway” | Hosting, isolation (G-059), corpus, go-to-market milestones |

**Sandbox investor honesty:** you are selling **infrastructure for regulated innovation tests**, not a consumer app with hockey-stick downloads. Lead with wedge (Namibia reference implementation) and expand carefully.

---

## 6. Mapping frameworks to Sandbox rooms

| Room | Open with | Body | Close |
|---|---|---|---|
| **Supervisor / Ministry** | SCQA; answer = shared technical layer + human decisions | Pyramid: evidence, MFA, synthetic-only, Observation Deck | Ask: signatures, fidelity reviewers, packet authorisation |
| **Innovator** | Customer journey / before–after | Demo + constraints (caps, exit ≠ licence) | Ask: apply, workspace, evidence pack |
| **Partner / institution** | SCR; fidelity and DEC-32 modes | What stays simulation vs what needs a package | Ask: named reviewer, test credentials later |
| **Investor / VC** | Sequoia 3-beat open | Problem → product → traction → model → team → ask | Milestone-based use of funds; banned claims |

### Talk discipline for 5 minutes

1. First 20 seconds: purpose line only.  
2. Next 60 seconds: SCQA into the product.  
3. Middle: one proof story (journey or Observation Deck), not five.  
4. Last 60 seconds: ask + why now + what is *not* claimed.  
5. If long, cut market and architecture detail first; keep boundary honesty.

### Q&A as pyramid answers

Lead with the conclusion, then one reason, then one proof.  
Example: *“Partner and live bank modes are off by design. Simulation is the default; activating another mode needs its own approval package and never happens silently. That is DEC-32, enforced in code and in the readiness register.”*

---

## 7. Delivery habits that hold under pressure

1. **One idea per slide.**  
2. **Speak the headline; do not read the body.**  
3. **Numbers need units and comparison.**  
4. **Name the alternative honestly.** Per-supervisor process sandboxes, foreign mock stacks, “just use a bank UAT.”  
5. **State what is built vs designed.** Builds trust faster than polish (migrations applied, journeys green, gaps still open — say which).  
6. **Pause after the ask.**  
7. **Pre-write the three hardest questions.** Licence confusion; synthetic = “not real enough”; when do live connections happen.

---

## 8. One-page worksheets

### A. SCQA card

- Situation:  
- Complication:  
- Question:  
- Answer:  

### B. Pyramid card

- Governing thought:  
- Support 1 / 2 / 3 (MECE):  
- Proof under each:  

### C. Sparkline card

- What is:  
- What could be:  
- Middle obstacles + breakthroughs (max three pairs):  
- New bliss:  
- Ask:  

### D. Ethos / Pathos / Logos audit

- Ethos lines:  
- Pathos lines:  
- Logos lines:  
- Missing pillar:  

### E. Banned-belief check

- Could a listener think exit = licence?  
- Could they think banks are live?  
- Could they think a supervisor endorsed us?  
- If yes to any: rewrite before the room.

---

## 9. Sources (start here)

**Structure and consulting**

- Barbara Minto, *The Minto Pyramid Principle* — answer-first structure, MECE, SCQA.  
- McKinsey SCR practice (Situation–Complication–Resolution) for decks and short recommendations.  
- Management Consulted / case-interview treatments of SCQA and pyramid (practical templates).

**Storytelling and presentation shape**

- Nancy Duarte, “Structure Your Presentation Like a Story” (HBR) and Presentation Sparkline.  
- HBR / Harvard Business Impact — storytelling that moves people (McKee interview); speeches, stories and ceremonies.  
- HBS Working Knowledge — project / elevator pitch discipline (attention in ~30 seconds, enthusiasm, no do-overs).

**Investor pitching**

- Sequoia Capital, “How to Present to Investors” and business-plan / pitch storyline materials.  
- Y Combinator — how to pitch; Michael Seibel 30-second / 2-minute structure; demo-day clarity bar.  
- Guy Kawasaki — 10/20/30 rule; one-line company definition; pitch as process to diligence, not instant close.

**Rhetoric**

- Aristotle — ethos, pathos, logos.

**Product canon (Sandbox)**

- `docs/PRD.md` — what it is, hard constraints, DEC-32.  
- `docs/SECURITY.md` — claim and control language.  
- `docs/GAPS.md` / `docs/IMPLEMENTATION_PLAN.md` — what is open vs evidenced.

---

## 10. How to use this with Buffr Sandbox this week

1. Write one purpose sentence a stranger can repeat.  
2. Run your next supervisor or investor email through SCQA on paper.  
3. Build a three-bullet pyramid under that answer (MECE).  
4. Put one vivid innovator or supervisor moment (pathos) next to one hard proof (logos).  
5. End with one clear ask; pause.  
6. Run the banned-belief check before you send or speak.

Rehearse once with a timer. Cut architecture depth before you cut honesty about synthetic-only and exit ≠ licence.
