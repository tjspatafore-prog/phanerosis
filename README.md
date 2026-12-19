# PHANEROSIS (φανέρωσις)

**A Biblical Revelation Discoverer** built with Next.js, TypeScript, Tailwind CSS v4, the **Vercel AI SDK**, and **Vercel AI Gateway**.

> *“It is the glory of God to conceal a thing: but the honour of kings is to search out a matter.”* — **Proverbs 25:2**

PHANEROSIS uncovers deep, overlooked spiritual truths using **Bible Scripture alone**—excavating Hebrew, Greek, and Aramaic word pictures, Septuagint (LXX) bridges, hidden narrative sequences, and cross-references woven across all 66 books of the canon.

---

## What’s Inside

### 1. The Curated Vault (9 Deeply Woven Revelations)
Ready immediately with zero API setup required:
- **The Likeness Without the Venom** — The Bronze Serpent, Rejected Bread, Lifted Banner & Restored Face
- **The Untranslated Signature** — *Bereshit*, the Silent Aleph-Tav (`אֵת`) & the Pierced Firstborn
- **Covered Inside and Out** — *Kaphar* (Pitch & Atonement) and the Only Two Arks (`tebah`) in Scripture
- **Ten Names Before the Flood** — The Hidden Gospel Embedded in Genesis 5
- **The Living Mercy Seat** — Two Angels, Left-Behind Linen & the Folded Cloth of John 20
- **From the Opening Note to the Final Chord** — The Aramaic Cry, Psalm 22:31 & the Torn Cherubim Veil
- **One Mountain Across Two Millennia** — Melchizedek, Moriah, the Threshing Floor & Bread and Wine
- **The Single Exhale That Rebuilt Humanity** — *Ruach*, Dust & the Once-Used Greek Verb (`ἐμφυσάω`) of John 20:22
- **The Olive Press & the Tree of Life** — *Gat Shemanim* and Why the Cross & Tree of Life Share the Greek Word *Xylon*

### 2. Three Discovery Lenses
- **Topical Themes:** Righteousness, Prophecy, Blood, Christ, Names, Covenant & Faith, Face & Image, Breath & Spirit, Kingdom Paradox, The Tree & The Cross
- **Categorical Themes:** People, Places, Old Testament, The Law, The Prophets, The Writings, New Testament, Gospels & Epistles
- **Multi-Connection Weaves:** Full-canon tapestries linking 5–11 passages across millennia

### 3. Interactive Visual Tools
- **66-Book Canon Cross-Reference Arc Visualizer (SVG):** Luminous Bézier arcs mapping every scripture anchor from Genesis to Revelation with Testament & division color-coding.
- **Original-Language Word-Picture Cards:** Right-to-left Hebrew & Aramaic rendering, Greek typography, transliterations, Strong's references, and occurrence pills.
- **Side-by-Side Comparison & Reversal Tables** (Shadow vs. Substance, Eden vs. Calvary, First Adam vs. Last Adam).
- **Sanctuary Night & Vellum Parchment Themes**, **My Unveiled** local vault (`localStorage`), **Markdown Study Export**, and clean **Print** styling.

### 4. Live AI Revelation Engine (`POST /api/discover`)
Generates fresh, structured revelations on demand in **Phanerosis’ voice** using `generateText` + `Output.object()` from the Vercel AI SDK routed through **Vercel AI Gateway**:
- **Standard mode:** `google/gemini-3.8-flash` (fallback: `google/gemini-2.5-pro`)
- **Deepest mode:** `google/gemini-4-neon` (fallback: `google/gemini-3.8-flash`, `google/gemini-2.5-pro`)
- Emits low-cardinality Vercel Custom Metrics (`phanerosis.discovery.requests`, `phanerosis.discovery.duration_ms`) via `@vercel/functions`.

---

## Local Development

```bash
npm install
cp .env.example .env.local
# Add AI_GATEWAY_API_KEY in .env.local for the Live AI Engine
# (The Curated Vault works fully even without an API key!)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Push to GitHub & Deploy to Vercel

1. Create a new empty repository on GitHub (e.g., `phanerosis`).
2. Push this project:
   ```bash
   git remote add origin https://github.com/tjspatafore-prog/phanerosis.git
   git push -u origin main
   ```
3. Import `tjspatafore-prog/phanerosis` in Vercel and click **Deploy**.
   - **Zero extra provider keys needed on Vercel!** Vercel AI Gateway authenticates automatically via `VERCEL_OIDC_TOKEN`.
   - Optionally set `AI_GATEWAY_MODEL` in Vercel Environment Variables to override the default model.
