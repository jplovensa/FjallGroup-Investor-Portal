# Fjäll Investor Studio

Fjäll’s interactive investor memo on GitHub Pages. It includes a chapter index,
project evidence, a Babylon.js design studio and a cash and growth model.

Run `python3 -m http.server 8000` from the repository root to preview. No
build step is required. The 3D viewer loads Babylon.js on request and uses the
original Forest Sanctuary, Solara Tide, Shelter of Sky and Veil of Light GLB
models from Fjäll’s design repositories. The viewer renders them on the page
alongside a modular-shell assembly generated at runtime. Inter is self-hosted
under the included Open Font License.

Operating model data lives in `studio/model.js`. The public interface labels
design studies, project evidence and scenarios. The diligence form prepares an editable request and shows the Fjäll contact
address in the portal.
