# MCU Spoiler-Safe Interactive Viewing Companion

A fast, dark-mode-first static web app built with **React + TypeScript + Vite + Tailwind CSS** covering all **39 MCU theatrical films** (*Iron Man* [2008] through *Avengers: Doomsday* [December 18, 2026]) and the **7 essential Disney+ seasons** (**46 entries total**). Every debrief, callback, dossier, and chronological view is gated behind your active **Spoiler Horizon**.

---

## Features
- **Spoiler-Horizon Firewall:** Mark entries watched (or set a manual **Spoiler Lock** in the header) to lock every future debrief behind an explicit *Mark Watched & Unlock* or *Reveal Anyway* prompt.
- **Multi-User Family Profiles:** Switch between separate profiles on a shared device. Create, rename, and delete profiles inside **Settings**, and export/import either a single profile or all profiles as JSON.
- **Group Movie Night Mode:** Toggle **Group Mode** in the header to temporarily lock spoilers at the lowest-watched person's entry without changing anyone's saved progress. Hides peek buttons and blocks checking off future entries while active.
- **Watch Mode Filters:** Switch between **Complete (46)**, **Core + Bridge (35)**, and **Essential Spine (28)**.
- **Before You Watch & Credits Alert:** Always-safe pre-watch refreshers and spoiler-free credits scene counts/timing—plus optional collapsible season recaps for Disney+ series.
- **After-Watch Debrief:** Headline takeaways, clickable backward-only callbacks, new concepts introduced, numbered credits breakdowns, and open questions phrased as experienced at release time.
- **Progressive Lore Dossiers:** 36 searchable dossiers across Characters, Artifacts, Organizations, and Concepts (171 milestones) that hide unintroduced entities and lock future updates.
- **Release Order & Chronological Timeline:** Chronological view strictly hides entries beyond your Spoiler Horizon.
- **Installable Offline PWA:** Add to your phone or tablet home screen and browse the entire companion offline after first load.

---

## Local Development

```bash
npm install
npm run dev
```

## Verification & Automated Audits

```bash
# 1. Run the Python spoiler-leakage & schema audit (outputs docs/SPOILER_AUDIT.md)
npm run audit

# 2. Verify Watch Mode counts, profile isolation, Group Mode, and Spoiler Horizon gating
npm run verify

# 3. Type-check and build the production bundle (also generates dist/sw.js)
npm run build
```

---

## Deploy to GitHub Pages (Beginner Step-by-Step Guide)

This project is already configured with `.gitignore`, `public/.nojekyll`, `base: './'`, and the `gh-pages` package.

### 1. Create a Free GitHub Repository
1. Sign in (or create a free account) at https://github.com.
2. Click the **`+`** button (top right) → **New repository**.
3. Give it a name (for example, `mcu-viewing-companion`).
4. Leave it set to **Public** (free GitHub Pages works on public repositories).
5. Leave **all checkboxes unchecked** (do NOT add a README, `.gitignore`, or license).
6. Click **Create repository**. Copy the repository URL shown (looks like `https://github.com/YOUR-USERNAME/mcu-viewing-companion.git`).

### 2. One-Time Git Setup (in PowerShell inside this folder)
Replace the name and email with your own (the email should match your GitHub account):

```powershell
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
git commit -m "Initial commit: MCU Spoiler-Safe Viewing Companion"
```

### 3. Connect This Folder to GitHub & Upload Your Code
Replace the URL with the one you copied in Step 1:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/mcu-viewing-companion.git
git push -u origin main
```

*(The first time you push, Windows will open a GitHub sign-in window—just sign in and approve.)*

### 4. Publish the Live Website
```powershell
npm run deploy
```

This automatically builds the production app (`predeploy`) and uploads the `dist/` folder to a `gh-pages` branch on GitHub.

### 5. Turn On GitHub Pages (One-Time Setting)
1. Open your repository on GitHub.com.
2. Click **Settings** → **Pages** (in the left sidebar).
3. Under **Build and deployment** → **Branch**, choose **`gh-pages`** and **`/(root)`**, then click **Save**.
4. Wait 1–2 minutes and refresh. Your live site will appear at:
   `https://YOUR-USERNAME.github.io/mcu-viewing-companion/`

### 6. Add to Your Phone or Tablet Home Screen
- **iPhone / iPad (Safari):** Open your live URL → tap **Share** → **Add to Home Screen**.
- **Android (Chrome):** Open your live URL → tap the **⋮ menu** → **Install app** (or **Add to Home screen**).

### Publishing Future Updates
Whenever you make changes later, simply run:

```powershell
git add .
git commit -m "Describe your update"
git push
npm run deploy
```
