# CDS + AFCAT Passbook

Installable offline-capable PWA to track CDS, AFCAT and SSB syllabus progress.
Progress is stored in the browser (localStorage); use Backup to export or restore it.

## Features
Checklist with CDS / AFCAT / both filter, weightage and sequence views, search; separate AFCAT and CDS exam dates;
per-topic confidence (red/amber/green), 3-7-21 day revision cycle and notes; Revise view; mock test log with trend chart;
study timer, day streak, SSB practice counters, running log; analytics; JSON backup and restore; offline PWA.

## Tests & CBT (integrated)
Inside **Tests**, you can either run a timed CBT mock from a question-paper PDF or log offline/OMR tests using the negative-marking calculator or manual score entry. The PDF is read on-device (`pdf.js` is bundled, nothing is uploaded).
- Detects numbered questions, options (A-D, a-d or 1-4), sections and an answer key. Numerical-answer questions are supported.
- Review screen: edit questions or answers, paste a key (`1-A 2-C`), add a key PDF, choose AFCAT or CDS marking, set minutes.
- PDF pages + answer sheet mode for scanned PDFs or questions with diagrams.
- Exam screen: countdown timer with auto-submit, section tabs, question palette, mark for review, A-E and arrow keys.
- Result: score, accuracy, section-wise table, answer review. Scores log directly into **Tests** history and performance trends, with one-click **Retake** and **Review** links.
- My saved papers (retake without re-uploading) and Save and exit / Resume live right inside **Tests** (stored in this browser only, not in the JSON backup).
- Code: `src/cbt.js`, `src/cbt.css`, `src/extras.js`. Bumped the service worker cache to `passbook-v6`.

## Weightage (v7)
<<<<<<< HEAD
- Stars are per exam and follow the CDS / AFCAT / both filter.
- An **HY** badge marks high-yield topics.
- Service worker cache is `passbook-v7`.
=======
- Stars are now per exam. The CDS / AFCAT / both filter switches the stars; the combined view shows the blended value, and Deadline-first uses AFCAT stars in Phase 1 and CDS stars in Phase 2.
- An **HY** badge marks high-yield topics inside a section, taken from the weightage PDFs (Polity, History, Geography, science and reasoning).
- Added the topics the PDFs rank High that were missing, plus a CDS-only Computer science section. Bumped the service worker cache to `passbook-v7`.
- Saved progress is keyed by item position, so new sections and items are only ever appended. The method and star scale are documented at the top of `META` in `src/data.js`.
>>>>>>> 6b9e14fbee88972b991d244bc145bcb93527b3c3

## Run
    npm install
    npm run dev        # local dev server
    npm run build      # production build into dist/
    npm run preview    # serve the build locally

## Deploy (pick one)
- **Netlify Drop:** drag the prebuilt `dist/` folder onto app.netlify.com/drop.
- **Netlify / Vercel (Git):** import the repo. Build `npm run build`, output `dist` (configs included).
- **GitHub Pages:** push to `main`, then Settings > Pages > Source: GitHub Actions.
  The build uses relative paths, so it also works from a sub-path.

## Edit
- `src/data.js`: syllabus, weightage (stars) and learning stages
- `src/main.js`: app logic
- `src/styles.css`: theme
- `public/sw.js`: offline cache; bump `CACHE` when you want every user to refresh it
