# Fjäll Investor Studio

This repository serves Fjäll's public investor briefing through GitHub Pages. The
briefing includes a guided tour, an isometric assembly, project scopes, a
modular-shell cash model, opportunity estimates and operating scenarios.

To preview locally, run `python3 -m http.server 8000` from the repository root
and open `http://localhost:8000`. There is no build step.

The timing model and operating cases are in `studio/model.js`. Market
opportunities and project scope summaries are in `studio/studio.js`. Preserve
their evidence labels and as-of date when changing figures. Asset requests open
an email to Fjäll. Store diligence documents outside this public repository.
