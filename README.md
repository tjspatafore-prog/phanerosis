# PHANEROSIS (φανέρωσις)

**A Biblical Revelation Discoverer** built with Next.js, TypeScript, Tailwind CSS v4, the **Vercel AI SDK**, and **Bring-Your-Own-Key (BYOK)** + **Vercel AI Gateway** routing.

> *“It is the glory of God to conceal a thing: but the honour of kings is to search out a matter.”* — **Proverbs 25:2**

PHANEROSIS uncovers deep, overlooked spiritual truths using **Bible Scripture alone**—excavating Hebrew, Greek, and Aramaic word pictures, Septuagint (LXX) bridges, hidden narrative sequences, and cross-references woven across all 66 books of the canon.

---

## What’s Inside

### 1. The Curated Vault (9 Full-Depth Revelations)
Available immediately with zero API setup:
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

### 3. Live AI Revelation Engine — Three Frontier Models + BYOK Settings
Click **API Keys** in the header (or inside **Live Engine**) to paste keys OR upload a `.env`, `.txt`, or `.json` file (parsed **100% locally in your browser**, stored only in `localStorage`, and sent per-request over HTTPS without ever saving or logging on the server):
- **Gemini Neon High** (`Google AI`) — `gemini-4-neon` / `google/gemini-4-neon`
- **GPT Astra 6.3** (`OpenAI`) — `gpt-6.3-astra` / `openai/gpt-6.3-astra`
- **Fable 5.2** (`Anthropic`) — `claude-fable-5.2` / `anthropic/claude-fable-5.2`
- **Reasoning Effort:** `Medium`, `High` (default), or `XHigh`
- **Optional Vercel AI Gateway:** Automatically authenticates on Vercel via `VERCEL_OIDC_TOKEN` or accepts a personal `AI_GATEWAY_API_KEY`.
- Emits low-cardinality Vercel Custom Metrics (`phanerosis.discovery.requests`, `phanerosis.discovery.duration_ms`) via `@vercel/functions`.

### 4. Permanent Vault Storage & Heirloom PDF Exports
- **Permanent Site-Wide Persistence (`@vercel/blob`):** Connect a **Vercel Blob** store (`phanerosis-vault`, Public) to your Vercel project so `BLOB_READ_WRITE_TOKEN` is injected. Every newly generated revelation is saved permanently to `revelations/<id>.json` and served via `GET /api/revelations` alongside the 9 curated studies.
- **Download Revelation (PDF):** Click **Download Revelation** on any card in The Vault or inside any study view to download a formatted PDF (`phanerosis-<slug>.pdf`) with embedded Unicode fonts for English, Greek, Hebrew, and Aramaic.
- **Download ALL Revelations (Compendium PDF):** Click **Download ALL Revelations** on the main screen to compile a complete multi-page PDF compendium (`phanerosis-all-revelations.pdf`) with a cover page, table of contents, and every revelation.

### 5. Interactive Visual Tools
- **66-Book Canon Cross-Reference Arc Visualizer (SVG):** Luminous Bézier arcs mapping every scripture anchor from Genesis to Revelation.
- **Hebrew / Greek / Aramaic Word-Picture Cards** with RTL script rendering, transliteration, Strong's numbers, and cross-reference occurrences.
- **Side-by-Side Comparison & Mirror Reversal Tables**, **Sanctuary Night / Vellum Parchment** themes, **My Unveiled** local library, **Markdown Study Export**, and clean **Print** styling.

---

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), click **API Keys** to add or upload your Google, OpenAI, or Anthropic keys, and start unveiling.

---

## Vercel Deployment
Import `tjspatafore-prog/phanerosis` in Vercel and deploy—every push to `main` redeploys automatically. Users can supply their own keys in the **API Keys** modal, or you can rely on Vercel AI Gateway's automatic `VERCEL_OIDC_TOKEN`.
