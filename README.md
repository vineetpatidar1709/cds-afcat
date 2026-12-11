# CDS + AFCAT Passbook

Installable offline-capable PWA to track CDS, AFCAT and SSB syllabus progress.
Progress is stored in the browser (localStorage); use Backup to export or restore it.

## Features
Checklist with CDS / AFCAT / both filter, weightage and sequence views, search; separate AFCAT and CDS exam dates;
per-topic confidence (red/amber/green), 3-7-21 day revision cycle and notes; Revise view; mock test log with trend chart;
study timer, day streak, SSB practice counters, running log; analytics; JSON backup and restore; offline PWA.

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
