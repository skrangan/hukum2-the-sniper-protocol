# HUKUM 2: The Sniper Protocol 🕶️🔥

*A 3D tactical action-puzzle & explosive set-piece comedy — 5 acts, one Tiger.*

[![Three.js](https://img.shields.io/badge/Three.js-3D_Graphics-orange.svg)](https://threejs.org)
[![Vite + React](https://img.shields.io/badge/Vite-React_18-cyan.svg)](https://vitejs.dev)
[![Play](https://img.shields.io/badge/Play-kash.sh%2Fhukum2-amber.svg)](https://kash.sh/hukum2/)

> **Fan disclaimer:** HUKUM 2 is an unofficial, non-commercial fan-made tribute built for fun. It is not affiliated with or endorsed by the *Jailer* filmmakers, cast, or rights holders. All character names belong to their respective owners.

---

## 🎬 Overview

**HUKUM 2: The Sniper Protocol** is a free, humans-only 3D stealth-action fan game inspired by the mass cinema blockbuster *Jailer*. You play **"Tiger" Muthuvel Pandian**, the retired jailer who refuses to run — he only power-walks with maximum composure. A shattered syndicate radio in a stormy beach shack names **Chakri Kalpak**; his son **Bodhi** is hunting Tiger's family and allies, and the trail runs from Mylapore to Goa to a Dabolim runway.

Dual subtitles throughout: romanized Tamil / Tanglish punchlines with a witty English line under each — switchable in-game between **Tanglish + English**, **Tanglish only**, or **English only**. Tap a dialogue banner to advance it, or open its history panel to re-read earlier lines.

---

## 🎭 The 5 Acts

1. **Act 01 — The Seaside Shack Massacre:** Captain Raju's scouts kick in the shack door at midnight. Smash their radio crate and learn whose name is on the frequency.
2. **Act 02 — Mylapore Bazaar: Family Cover:** Grocery duty with Viji, spotters on the awnings, and one Pollachi coconut between you and a fireworks-cart chain reaction. If Viji catches you fighting, the cover blows.
3. **Act 03 — Attappadi Bridge:** Undercover driver for Moorthy Sir, ambushed by Dileep's SUV convoy in the rain. His last words point to Goa.
4. **Act 04 — Goa Portuguese Villa:** Kantha Kalpak is scrubbing the idol-smuggling ledgers. Breach both vault terminals with Narasimha storming the gates.
5. **Act 05 — Dabolim Runway Climax:** Chakri waits at the jet stairs, Bodhi commands the snipers, Mathew drifts in. Ground the jet — then Kantha calls.

### The Cast

* 🕶️ **"Tiger" Muthuvel Pandian** — retired jailer patriarch, silver hair, aviator shades, aruval.
* 👩‍🍳 **Viji** — Tiger's wife; her suspicion cone is Act 2's real boss.
* 🚕 **Vimal** — panicking Premier Padmini taxi driver and unwilling getaway man.
* 🎩 **Moorthy Sir** — undercover VIP passenger whose one phone call fixes everything, except this.
* 🚬 **Mathew** — Kochi underworld ally in a vintage sedan (Act 5 cameo).
* 🐅 **Narasimha** — sworn Mysuru brotherhood ally (Act 4 cameo).
* ♟️ **Kantha, Bodhi & Chakri Kalpak** — the Goa syndicate family: strategist, unhinged heir, and patriarch.

---

## 🕹️ Controls

| Input | Action |
|---|---|
| `WASD` / Arrows / touch stick | Power-walk (never run) |
| Mouse drag / click arena | Orbit camera (`ESC` frees the cursor) |
| `Click` | Aruval strike / combo |
| `E` | Interact / sabotage (radio crate, coconut trap, fuel valve, vaults, jet clamps) |
| `Space` | **Parkour vault / jump** — climb awnings, balconies, containers |
| `R` | **HUKUM flip** — 360° specs flip into bullet-time overdrive at 100% charge |
| `Q` | Toss lit cigar (ignites fuel barrels) |
| `F` | Counter-parry when a boss flashes red |
| `C` | Crouch / hide in foliage |
| `V` | Tiger Instinct (tactical vision) |
| `3` | Summon ally cameo (Narasimha in Act 4, Mathew in Act 5) |
| Tap dialogue | Advance the line (history + language toggle on the banner) |

Mobile gets a virtual thumbstick plus Action / Vault / Parry / Crouch / Cigar buttons; pinch zoom is left to the browser.

---

## 🛠️ Tech Stack & Hosting

* **Frontend:** React 18, Vite, Tailwind CSS (glassmorphic HUD), Three.js WebGL with soft shadows, procedural Web Audio synth (bass drops, sniper cracks, explosions).
* **Backend:** Express + PostgreSQL API (auth, leaderboard progress, analytics) in `server/`.
* **Hosting:** Self-hosted on the **kash.sh VM** — the frontend builds to `dist/` (`base: '/hukum2/'`) and serves at [kash.sh/hukum2](https://kash.sh/hukum2/); the API runs as a systemd service on the same box against its local PostgreSQL. Deploys are automatic on `git push origin main` via GitHub Actions (`.github/workflows/deploy.yml`). No Render, no third-party game hosting.

---

## 🚀 Quickstart & Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/skrangan/hukum2-the-sniper-protocol.git
cd hukum2-the-sniper-protocol

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env   # point DATABASE_URL at your local PostgreSQL

# 4. Run database migrations
npm run server:migrate

# 5. Launch the full-stack dev environment
npm run dev
```

* **3D Game UI:** [http://localhost:3000](http://localhost:3000)
* **Backend API health:** [http://localhost:5001/api/health](http://localhost:5001/api/health)
* **Production build check:** `npm run build` (client + server)

---

## 📜 Specifications

For the exhaustive plot breakdown, database DDL, and asset inventory, see
[`SPECIFICATIONS_AND_INVENTORY.md`](./SPECIFICATIONS_AND_INVENTORY.md) and
[`AGENTS.md`](./AGENTS.md) for deployment notes.
