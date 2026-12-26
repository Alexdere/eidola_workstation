# Eidola Unified: Deep-Dive Genealogy & Architectural Collapse (`_ag`)

> [!IMPORTANT]
> **The Steve Jobs / Eidola Litmus Test**
> 1. **Is it invariant enough?** Dragging, zooming, folding, renaming, or restyling must *never* move the content hash — and you should *feel* that invariance immediately on screen. Every value leaving the store must be history-independent; every declared pure tool must evaluate deterministically across engines.
> 2. **Is it emergent enough?** *"The core is a grammar, not a dictionary."* Complex suites (Home, VibeMath, Council, Studio, Bridge) must not be separate siloed apps — they must emerge as views over ordinary content-addressed units and containers in one shared room.
> 3. **Is immediate use dialed up to 10?** A newcomer opens an empty room, draws or double-clicks a box, types anything (informal words, `a + x times y`, a scratch note, or a sentence), sees live ports and values immediately, and only encounters formal verification when sealing (`declare`) a reusable chip.

---

## 1. Untangling the Archives: Exact Genealogy & Fork Map

Byte-level comparison of every module, hash vector, and provenance record across your five sets of files reveals **one unbroken trunk** that split on **2026-11-12 (`alpha-0.1`)** into **three parallel branches** — none of which previously held the others' best breakthroughs:

```mermaid
flowchart TD
  E0["Pre-Aug 2026 Precursors<br/>Earlier Eidola · Hermione/Vault · NTDB · graphmap · Closure"] --> E1["2026-08-21 to 08-25 (in eidola-master.zip)<br/>Eight Laws · 5-Pass Tick · Liminal · AI Node<br/>'Core is a grammar, not a dictionary'"]
  E1 --> E6["2026-10-14 Restored Tree (in eidola-master.zip)<br/>Vocabulary-free kernel · core / base / home naming<br/>Occurrence-scoped memory · 24 authored library leaves"]
  E6 --> A01["2026-11-12 alpha-0.1 Common Ancestor<br/>ADR-0001..0009 · Canonical pass order · checkLoops()<br/>Chip Calculus · Frozen Vectors · Python Oracle · CLI · Export"]

  A01 --> B1["Branch A · Nov 13 'Downward Truth Line'<br/>(Documented in eidola-master.zip; code missing)<br/>0.1a/b/c: GuardedJsHost · AffineAtlas · Proposal Gate · Chipsets"]
  A01 --> B2["Branch B · eidola-studio-0.3.zip<br/>'Python Daemon + Self-Authoring Studio Line'<br/>council-expr/1 pure AST · Example-gated promotion<br/>Versioned UI/Gauge Studio + inspect($0) + /recovery"]
  A01 --> B3["Branch C · Grok v0.2 -> eidola_4.zip (v0.5 / home-v1)<br/>'Single-Room Head + Suites + Polyglot Workers'<br/>74 library units · Field Kit · Graph-native Council<br/>Workbench · Pyodide/Ruby Workers · Chrome Builder"]

  B3 --> H4["upload/eidola-home-v4.html + eidola-ai-guide.md<br/>(3 head-only iterations v2 -> v3 -> v4 over eidola_4)<br/>Scored intent · Named place-safe undo · Keys/Macros · AI Guide"]
  H4 --> AG["v0.5.0-ag (Earlier in this session)<br/>Quick Box · Writable Drafts + Force Declare · VibeMath<br/>Core Explorer · scene/1 Non-Gauge SVG · Node MCP Bridge"]

  B1 --> U["EIDOLA UNIFIED (_ag)<br/>Collapsed Monorepo + Single-File Head + Thin MCP Daemon"]
  B2 --> U
  AG --> U
```

### What Each Archive Actually Is (Mystery Solved)

| Archive / File | Exact Identity | Relationship to Everything Else |
|---|---|---|
| [eidola-master.zip](file:///home/antigravity/upload/484d7f00-5984-4db7-b1f2-6abf0db50644/eidola-master.zip) | **Self-Verifying Provenance & Theory Canon** (Aug 21 – Nov 15, 2026) | Holds 26 foundational design docs, `PROVENANCE.md`, interactive `provenance/map.html`, the Aug 25 `eidola.html` AI-node page, Grok's `eidola-base-v0.2-dev.html`, and the specs for the missing Nov 13 `0.1a/b/c` hardening pass. **Note:** `MISSING.md` in `eidola-master` lamented losing `alpha-0.1`, `spec/vectors/`, `ADR-0001..0009`, `formal-foundations.md`, and asked *"Does a Home prototype exist?"* — **`eidola_4.zip` recovers almost all of them!** |
| [eidola-studio-0.3.zip](file:///home/antigravity/upload/484d7f00-5984-4db7-b1f2-6abf0db50644/eidola-studio-0.3.zip) | **Python Daemon + Council-Expr + Self-Authoring UI Studio** | Forked cleanly off **`alpha-0.1` (`2026-11-12`)**: 16/17 `base-source/core/src/*.ts` files and 100% of `vendor/graphmap_oracle/*.py` match `eidola_4` byte-for-byte (lacking only `Store.forwarded`). Built a stdlib Python server (`server.py`), `council-expr/1` (`workshop.py`), example-gated unit promotion (`council.py`), and unbrickable UI revisioning (`studio.py` + `inspect-client.js`). |
| [eidola_4.zip](file:///home/antigravity/upload/484d7f00-5984-4db7-b1f2-6abf0db50644/eidola_4.zip) | **The Full Modular TS + Python Monorepo at `v0.5.0-dev` / `home-mvp` (v1)** | Contains the entire unbundled TypeScript `@eidola/core` (75 Vitest claims), Python `oracle/`, frozen `spec/vectors/`, `grade/metamorphic.py`, `research/chip-calculus/`, First-Futamura `export/py/` (89×–554× speedup), `cli/eidola.py`, 12 ADRs, `docs/inside-eidola-base.html`, and the 31 modular `head/src/*.ts` files! |
| [eidola-home-v4.html](file:///home/antigravity/upload/eidola-home-v4.html) | **Compiled Bundle of `eidola_4` + 3 Head Iterations (`home v2 → v3 → v4`)** | All **16/16 Core files** and **27/31 Head files** are **100% byte-identical** to `eidola_4`! Only 4 TS files (`home-templates.ts`, `home.ts`, `kit-lib.ts`, `eidola.ts`) + `index-eidola.html` advanced (+1,151 compiled lines) to add scored intent matching, named place-preserving undo, `Ctrl+/` Keys & Macros, and `eidola-ai-guide/1`. |
| [eidola-home-v4_ag.html](file:///home/antigravity/eidola-home-v4_ag.html) | **Our `_ag` Expansion** (now promoted into full modular source in `eidola-unified_ag`) | Added Quick Box informal formulas (`a + x times y`), writable undeclared scratch panes with Core disagree & Force Declare, `Store.copyInto` draft fix, `js/sandbox-1` zero-CDN pure JS worker, `VibeMath`, `Core & Harness Explorer`, non-gauge `scene/1` SVG content lens, `Bridge` suite + Node 22 MCP server, auto-folding dock, movable welcome card, and 6-tab Settings. |

---

## 2. Common Invariants vs. Disparate Directions: What to Keep, Fix, and Retire

### A. The Bedrock That Never Changed (Keep 100% Sacred)
Across all five eras and every experiment, **the Eight Laws (`the-generator.md`)** held without a single revision:
- **A Unit Is a Seam**: Boundary facing up (`ports + powers`), interior facing down (`leaf` or `graph`).
- **Five-Pass Synchronous Tick in Canonical Path Order (`ADR-0003`)**: `0: source` → `A: delay read (0 inputs)` → `B: topological pure/effect (memoized)` → `C: delay write` → `D: commit`. Cycles are legal iff mediated by a `delay` (`ADR-0004`).
- **Liminal vs. Declared (`the-head.md`)**: Sketch freely in unhashed provisional `draft:N` space; identity (`unit:...` Merkle SHA-256) and `parent_hash` lineage arrive only at `declare`.
- **Law 7 Spanning-Tree Holonomy (`ADR-0005`, Chip Calculus)** & **Law 8 Gauge Separation**: Presentation never moves content hashes.

### B. Where the Branches Diverged — Honest Diagnosis

| Subsystem | `eidola-studio-0.3` (Python Studio) | `eidola_4` + `home-v4` (TS Monorepo) | `eidola-master` (`0.1a–c` Notes) | **Unified Collapse Decision (`eidola-unified_ag`)** |
|---|---|---|---|---|
| **Council Execution** | **Triple split-brain**: imperative `council.py` on disk + post-hoc `eidola_bridge.py` + inert browser `base-bridge.js` container. | **Graph-native (`ADR-0010`)**: Council *is* a real `unit/1` container of authored leaves (`LEDGER`, `CONDUCTOR`, `GATE`, `SPEAK`) ticking inside Core! | Proposed Ask/Reply chipsets (`G1`). | **Keep `eidola_4`'s graph-native Council** inside the unified Head; retire `council.py`'s duplicate state machine. |
| **Pure Authored Language & Two-Core Gap** | **`council-expr/1` (`workshop.py`)**: 156-line capability-free JSON AST with `map`, `filter`, `call` to declared `unit:...` IDs, 2,048-step budget — *but dead in browser TS!* | **`host/1` JS + Pyodide/Ruby Workers**: expressive multi-port code, *but refused by Python Oracle & `cli/eidola.py`*! | Identified the two-core gap (`generated-from-core.md`, `hard-look` §50). | **Unify BOTH**: implement native **`ExprHost` (`council-expr/1`) in BOTH TS `@eidola/core` AND Python `oracle/`** (giving Eidola its first cross-language bit-identical authored `host/1` language with `map`/`filter`/`call`!) alongside `js/sandbox-1` + Pyodide/Ruby workers! |
| **AI Unit Verification Gate** | **Mandatory 1–4 `{input, expected}` examples** checked by canonical `same_value` before declaration. | Static `BANNED` word vet + single sample run (`kit-make.ts`); no multi-case canonical gate. | **`proposal/1` Gate (`handoff` A3)**: *"Review the seam, not the code."* | **Rescue example-gated promotion** into the new in-room **Studio (`✦ studio`)** & `ExprHost` verification pipeline! |
| **Self-Authoring UI & Gauge Studio** | **Brilliant revision DAG (`studio.py`)** + `EidolaWorkshop.inspect($0)` + secret-free CSSOM patches + `/recovery` — *but across 4 brittle iframes*. | Single-page Shadow-DOM suites (`SuiteHost`), *but no in-app Gauge/Theme Studio or `$0` inspector bridge*. | Planned Bedrock / Home furniture split (`inside-eidola-base` §05). | **Embed `Studio` (`studio-suite.ts`) natively as a Suite** in the single-room Head with parent-linked Gauge/Theme revisions, CSSOM token overrides, `window.EidolaWorkshop.inspect($0)`, and 1-click `Revert to Shipped`! |
| **Core Store Invariance Leaks** | Missing `Store.forwarded`; has `P2` map key-order leak. | Has `Store.forwarded`, **missed `drafts` in `Store.copyInto`** (breaking worker preflight on drafts) and **had `P2` map key-order leak** + `roomFrames` vocabulary risk. | Diagnosed **`P2` (`{b:2,a:1}` vs `{a:1,b:2}` history leak)** and **`E5` (`migrate` self-store guard)**. | **Fix all 3 in `@eidola/core` & `oracle/`**: canonicalize map key order on `putBlob`/`put_blob` (`P2`), copy `drafts`/`draftN` in `Store.copyInto`, refuse `migrate(this.store)` (`E5`), and keep `roomFrames()` in `head/src/room-frames.ts` (zero vocabulary in Core!). |
| **Local Backend / Daemon & Headless CLI** | `server.py` mixed app logic with good RAM-only keys, CORS-free LLM proxy, & `fsync` disk saves. | Zero-install browser T0 + `cli/eidola.py` (`prim/1` only; `cli/ts/` left unbuilt). | **"One protocol: MCP. If the daemon knows what a pane is, the architecture leaked."** | **Thin Zero-App-Logic Companion (`hosts/bridge/eidola-bridge-server_ag.mjs`)** providing MCP (`/mcp`), durable `fsync` disk workspaces (`/eidola/workspaces`), CORS-free LLM proxy, & Oracle check — PLUS **`cli/ts/eidola-ts.mjs`** to run real `host/1` browser workspaces headlessly! |

---

## 3. The Collapsed Unified Architecture (`eidola-unified_ag`)

Everything collapses cleanly into **four strict, one-way layers** where nothing leaks upward or downward:

```mermaid
flowchart TB
  subgraph L4["4 · SUITES & IMMEDIATE SURFACES (Above the Seam — Zero Private Truth)"]
    S1["Home v4<br/>Sentence -> Chip · Named Undo"]
    S2["Free Field + Quick Box<br/>Writable Drafts · Informal Formulas · scene/1"]
    S3["VibeMath<br/>Informal Math · Custom Defs · Pipe to Field"]
    S4["Studio (Rescued 0.3)<br/>council-expr/1 + Example Gate · Gauge Revisions · inspect($0)"]
    S5["Council · Make · Feed · Board · Bridge · Core Explorer · Chrome CX"]
  end

  subgraph L3["3 · THE HEAD & HARNESS (head/src — Gauge Separation + Invariance HUD)"]
    H1["Invariance Pill ('Look what stays still') + Calm Focus Wires"]
    H2["Presentation Store (localStorage['eidola/ui']) — Positions, Labels, Themes, Lenses"]
    H3["Doors & Effects Pump — Clock, Net, IndexedDB, AI Ask/Reply, Bridge"]
  end

  subgraph L2["2 · EXECUTION & CAPABILITY HOSTS (hosts/ — Vocabulary Lives Here)"]
    X1["ExprHost (council-expr/1)<br/>Pure JSON AST · map/filter/call · 2048-step total · TS + Python bit-identical"]
    X2["Polyglot Worker Floor<br/>js/sandbox-1 (zero-CDN) · Pyodide Python · Ruby WASM"]
    X3["JsHost + Precompiled Library (75+ units) + RoomFrames"]
    X4["Optional Thin MCP & Bridge Daemon (eidola-bridge-server_ag.mjs) + cli/ts + cli/eidola.py"]
  end

  subgraph L1["1 · THE INVARIANT KERNEL (@eidola/core + Python oracle/ — Zero Vocabulary)"]
    K1["CVE/1 Canonical Hashing & Canonical Blob Store (P2 closed)"]
    K2["5-Pass Synchronous Engine + Spanning-Tree Frame Holonomy (checkLoops)"]
    K3["Store (G, B, M) + Liminal Drafts/Forwarding (copyInto fixed) + Lineage Side-Ledger"]
    K4["Frozen Golden Vectors (spec/vectors) + Differential & Metamorphic Graders"]
  end

  L4 --> L3
  L3 -->|"7 Seam Arrows Only: edit, liminal, journal, observed, sigma, effects, putUnit"| L1
  L1 --> L2
  L3 <-->|"HTTP / MCP (Zero App Logic in Daemon)"| X4
```

### Why This Passes the Steve Jobs Test

1. **"Look What Stays Still" — Tangible Invariance on Every Gesture**:
   - The top bar now features a live **Invariance Pill**: drag a box, fold it, switch its lens, or restyle the room in Studio, and the pill glows emerald (`◇ invariant · N gauge moves · hash still`). Wire two ports or declare a scratch box, and it pulses amber (`◆ content moved`). Law 8 stops being an academic footnote and becomes tactile physics.
   - Turning on **Calm Focus Wires (`wires: focus`)** lets a 40-pane workspace breathe like `eidola-001` envisioned: background wires quiet down to a whisper until you touch or hover a pane, illuminating its live upstream/downstream causal chain.
2. **Zero-Friction Ramp from Messy Thought → Pure Chip → Cross-Core Truth**:
   - **0 seconds**: Double-click or drag-draw a box on the Free Field → type rough notes or broken math (`a + * ?`) in an **undeclared writable draft**. Core never scolds you while thinking.
   - **5 seconds**: Type `a + x times y` → click variable chips → 3 live input ports appear; or open **∑ VibeMath**, define `ke(m, v) = 0.5 m v²`, scrub sliders, and pipe the whole sheet out as wired panes.
   - **30 seconds**: Open **✦ Studio**, build or test a **`council-expr/1`** pure unit (`map` / `filter` / `call`) with mandatory `{input, expected}` examples. Declare it once — and that exact `unit:...` hash runs identically in the Browser Head, in `node cli/ts/eidola-ts.mjs`, and in `python3 cli/eidola.py` / `oracle/`!

---

## 4. Unified Repository & Google Drive Structure

### Local Unified Monorepo (`/home/antigravity/eidola-unified_ag/`)
- [`core/`](file:///home/antigravity/eidola-unified_ag/core/) — Vocabulary-free TypeScript kernel (`canon.ts` with canonical map ordering, `store.ts` with draft-preserving `copyInto`, `engine.ts` with self-migrate guard, `exprhost.ts` for `council-expr/1`, 80+ Vitest claims).
- [`oracle/`](file:///home/antigravity/eidola-unified_ag/oracle/) & [`grade/`](file:///home/antigravity/eidola-unified_ag/grade/) — Zero-dependency Python reference core (matching `canonical_value` + `council-expr/1`), frozen vector conformance, differential fuzz grader, and metamorphic invariance grader.
- [`head/`](file:///home/antigravity/eidola-unified_ag/head/) — Full modular TypeScript source reconstructing `home-v4` + all `_ag` suites (`vibemath-suite.ts`, `coremap-suite.ts`, `studio-suite.ts`, `bridge-suite.ts`, `formula.ts`, `room-frames.ts`), compiling cleanly via `node build-eidola-base.mjs` into single-file HTML artifacts.
- [`hosts/bridge/eidola-bridge-server_ag.mjs`](file:///home/antigravity/eidola-unified_ag/hosts/bridge/eidola-bridge-server_ag.mjs) — Zero-dependency Node 22 MCP + durable workspace + LLM proxy + Python Oracle check server.
- [`cli/`](file:///home/antigravity/eidola-unified_ag/cli/) & [`export/`](file:///home/antigravity/eidola-unified_ag/export/) — Both Python (`cli/eidola.py`) and TypeScript/Node (`cli/ts/eidola-ts.mjs`) headless CLIs + standalone Python code exporter.
- [`docs/`](file:///home/antigravity/eidola-unified_ag/docs/) — All 5 books of laws/architecture/foundations, ADRs `0001..0012`, `inside-eidola-base.html`, `provenance-map.html` (from `eidola-master`), `EXPRESSION-LANGUAGE.md` (from `eidola-studio-0.3`), and this unified architecture guide.
