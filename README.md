<p align="center">
  <img src="src/logo.png" width="120" alt="Kurapika logo">
</p>

<h1 align="center">Kurapika</h1>

<p align="center">
  Learn how a system works by following its connections.<br>
  Trace a Mermaid diagram or inspect a structured graph alongside the source and evidence behind each relationship.
</p>

<p align="center">
  <a href="https://github.com/0xdhanesh/Kurapika/actions/workflows/pages.yml"><img src="https://github.com/0xdhanesh/Kurapika/actions/workflows/pages.yml/badge.svg" alt="GitHub Pages deployment"></a>
  <img src="https://img.shields.io/badge/version-1.0.0-6f42c1" alt="Version 1.0.0">
  <img src="https://img.shields.io/badge/Mermaid-11.17.2-FF3670?logo=mermaid&amp;logoColor=white" alt="Mermaid 11.17.2">
  <img src="https://img.shields.io/badge/Node.js-22%2B-339933?logo=nodedotjs&amp;logoColor=white" alt="Node.js 22 or newer">
  <img src="https://img.shields.io/badge/rendering-client--side-brightgreen" alt="Client-side rendering">
</p>

<p align="center">
  <a href="https://0xdhanesh.github.io/Kurapika/">Open Kurapika</a>
  &nbsp;·&nbsp;
  <a href="#run-locally">Run locally</a>
</p>

---

Start with a question. In the service architecture example, select **Primary Database** and trace backward to find which service writes to it. Select **API Gateway** and trace forward to see where a request can go. As you read the code, use node notes to record what you verified and what you still need to check.

## Features

- Mermaid source editor with line numbers, syntax highlighting, and explicit rendering.
- Node inspection for flowcharts, including nested subgraphs. Selecting a node centers and enlarges it, highlights its immediate incoming and outgoing connections, animates connected paths, and dims unrelated nodes.
- Forward and backward tracing across multiple flowchart edges, with per-node source references and notes.
- JSON graph imports with stable IDs, source locations, typed relationships, evidence, and validation records.
- An assessment inspector with callers, callees, and reasons for unresolved relationships. Filter the graph or isolate a node's connected component or a chain.
- Coverage for functions and chains by repository and run, event-by-event replay, and comparisons with earlier runs.
- Human review decisions and notes for individual nodes or chains, with review history preserved across imports.
- Zoom controls, fit-to-view, and a full-width preview when the source editor is hidden.
- Light and dark themes. Dark mode uses terminal-green selection outlines and animated paths, with translucent gray subgraph backgrounds.
- SVG export and source copying.
- Service architecture, access decision, and sequence diagram examples.
- Responsive layouts and keyboard controls. Animation respects the browser's reduced-motion preference.

Mermaid diagram types can be rendered using the bundled library. Interactive inspection depends on the node and edge metadata exposed by each renderer. Flowcharts are the primary supported inspection format.

## Run locally

**On the constrained host**, place `kurapika.mjs` in any directory and start it with Node.js 22 or newer. The standalone file is available under **Assets** in each Node release. [Download the latest launcher](https://github.com/0xdhanesh/Kurapika/releases/latest/download/kurapika.mjs) · [Browse releases](https://github.com/0xdhanesh/Kurapika/releases)

```sh
node kurapika.mjs
```

Open http://127.0.0.1:4173/ in your browser. For a remote host, forward its loopback port to your machine (for example, run `ssh -L 4173:127.0.0.1:4173 user@host` on your machine), then open the same URL. The browser runs the workspace. The single file includes the application, Mermaid, its diagram modules, and license notices. The host can run offline with Node as its only installed runtime.

The server binds to `127.0.0.1` on port `4173` by default. Set `HOST` and `PORT` to change the listener. For browser draft continuity, reopen the same address and port in the same browser profile.

**To prepare the file from source**, use a build machine with Node.js 22 or newer and npm:

```sh
git clone https://github.com/0xdhanesh/Kurapika.git
cd Kurapika
git switch node_version
npm ci --ignore-scripts
npm test
npm run build
npm run test:portable
npm start
```

Open http://127.0.0.1:4173/. Stop the server with Ctrl+C.

The build creates the portable `build/kurapika.mjs` launcher and copies the same application and Mermaid modules into `dist/` for static hosting. Run `npm run build` after editing source files, then refresh the browser. Any static HTTP server can serve `dist/`.

To publish a Node release, push a stable version tag such as `v1.0.0` on a commit containing the **Package Node workspace** workflow. The workflow runs both test suites and publishes the tested `kurapika.mjs` as a release asset.

## Use the workspace

1. Paste Mermaid code into the source editor or select an example.
2. Click **Render**, or press **Cmd+Enter** on macOS or **Ctrl+Enter** on other platforms.
3. Click a flowchart node to focus on it and its immediate connections. Keyboard users can focus a node and press **Enter** or **Space**.
4. Use **Hide source** to expand the preview. Use the zoom controls to adjust the view.
5. Click the selected node again, click empty canvas space, press **Escape**, or choose **Back to overview** to clear selection. **Fit diagram** also returns to the overview.
6. Use the theme button beside **Syntax guide** to switch palettes. **Export SVG** downloads the last successfully rendered diagram.

For example, paste the following into the editor.

```mermaid
flowchart TD
    client([Web Client]) --> gateway[API Gateway]
    subgraph Services
        gateway --> auth[Auth Service]
        gateway --> api[Application API]
    end
    auth --> cache[(Session Cache)]
    api --> db[(Primary Database)]
```

Selecting **API Gateway** highlights Web Client, Auth Service, and Application API. Choose **Forward · downstream** to also follow both service branches to Session Cache and Primary Database. Choose **Backward · upstream** to see the path from Web Client.

With a node selected, open **Node references and notes**. Enter one file reference per line (for example, `src/router.js:42`) and add freeform notes. Edits update the Mermaid source as you type. **Copy source** carries these comments with the diagram. They are associated with the Mermaid node ID, so changing a display label preserves its notes. Clear both fields to remove the annotation.

## Inspect an assessment

Open **Assessments → Explore example** to load two runs of a catalog service. Select `readIndex` to find its caller, then follow `lookupBook` to inspect the call site's evidence and validation. Move the timeline back one step to see what was known before the independent check. Choose **Only unresolved relationships** under **Graph filters** to find the relationship whose target is still unknown.

Use **Import JSON** to open your own graphs or run bundles. Select a repository and run to see coverage, switch **Count** between functions and chains, and choose an earlier run under **Compare with** to inspect changes. To record a decision, select a node or chain, open **Human review**, choose a status, and click **Save review**. [Assessment JSON format and review guide](docs/assessments.md) · [Example with two runs](src/assessment-example.json)

### Using Kurapika with Igris

```text
                         SOURCE REPOSITORY
                                |
                                v
                        IGRIS indexes source
                                |
               +----------------+----------------+
               |                                 |
               v                                 v
       What exists in scope?            What did Igris analyze?
       Files, functions, line ranges    Per-function timeline events
       and any indexing gaps                     |
               |                       +---------+----------+
               |                       |                    |
               |                       v                    v
               |                 Read or started     Analysis completed
               |                 -> In progress      -> Result, agent,
               |                                        receipt, evidence
               |                                 |
               +----------------+----------------+
                                |
                                v
                 state/kurapika-assessment.json
                                |
                                |  Import into Kurapika > Assessments
                                v
                  STEP 0: View source inventory
                  Pick a file and see its functions.
                                |
                                v
                  REPLAY: Follow analysis progress
                  A read leaves the completed count unchanged.
                  A completion updates the count and shows evidence.
                                |
                                v
                  FINAL STEP: Review coverage and gaps
                                |
             +------------------+------------------+
             |                  |                  |
             v                  v                  v
         Completed          Incomplete         Indexing gaps
         Inspect result     Show untouched,    See which files
         and evidence.      in-progress, or    have unknown or
                            blocked functions. partial coverage.
```

For example, if Igris indexes **10 functions**, completes analysis on **4**, reads **2** more, and leaves **4** untouched, Kurapika shows **4 of 10 completed · 6 remaining**. If another file failed to index, Kurapika lists the file and the reason separately. Its function count is unknown.

## Local processing and storage

Diagram parsing and rendering happen in the browser. The application serves its Mermaid dependency from its own static assets. It has no application backend, analytics integration, or diagram upload endpoint.

The theme initially follows the system preference. A manually selected theme is saved in browser local storage. Kurapika also saves the current filename and editor contents in local storage as you edit, including unfinished Mermaid, source references, and notes. Reopening the site in the same browser profile restores that draft. Choosing an example replaces the current draft. Use **Copy source** to keep a separate copy or move it to another browser. Clearing site data removes the saved draft. If browser storage is full or blocked, the editor shows a warning.

The assessment library and human review history use IndexedDB in that browser profile. Reopen the same site, including its port, to access them. Imports can append observations to a run. Only **Save review** can add a human decision. Clearing site data removes the library and reviews.

Mermaid is initialized with strict security settings and HTML labels disabled. The page includes a Content Security Policy. Rendering untrusted input still depends on Mermaid and the browser's behavior.

## Large diagrams and current limits

The Mermaid renderer sets a diagram source limit of 2,000,000 JavaScript string code units and a Mermaid edge limit of 10,000. Large assessment JSON files are indexed by a local worker. The assessment view pages through connected graph areas, timeline events, and long evidence text. [Large assessment navigation](docs/assessments.md#navigating-a-large-assessment)

Actual rendering capacity depends on graph complexity, browser memory, and device performance. Rendering runs on the main browser thread, so complex diagrams can temporarily make the interface unresponsive.

Immediate inspection shows one hop in both directions. Directional traces follow marked endpoints across all reachable nodes, including cycles. Double-ended connections work in either direction. Unmarked links and invisible layout edges are excluded from directional traces. Focus prioritizes the selected node's readability, so distant neighbors may require scrolling.

SVG exports contain the rendered diagram and Mermaid's theme styles. Interactive focus, dimming, and animated selection styles belong to the workspace UI.

## GitHub Pages deployment

The repository includes `.github/workflows/pages.yml`. In repository **Settings → Pages**, select **GitHub Actions** as the build and deployment source.

A push to `main` or a manual **Deploy GitHub Pages** workflow dispatch starts deployment.

1. The build job installs locked dependencies, builds `dist/`, checks for `index.html`, and uploads the `github-pages` artifact.
2. The deployment job waits for the build to finish and checks that the uploaded artifact ID is visible in the current run.
3. The deploy action publishes the artifact to the `github-pages` environment.

The deployment job has `actions: read`, `pages: write`, and `id-token: write` permissions. Environment protection rules may require approval before it starts. The published URL appears in the workflow's deployment environment.

### Troubleshooting artifact discovery

If deployment reports that no `github-pages` artifact was found, inspect the **Upload Pages artifact** step and the artifact visibility check. The upload must succeed in the same workflow run, and its artifact must still be available.

The workflow waits up to 60 seconds for the expected artifact ID to appear. If discovery continues to fail, check GitHub's service status and rerun all jobs to produce a fresh artifact. A rerun of an older workflow uses that run's workflow revision.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/index.html` | Workspace markup and Content Security Policy |
| `src/app.js` | Mermaid editor, file import, draft, and node annotations |
| `src/diagram.js`, `src/viewport.js` | Shared Mermaid rendering, theme, export, zoom, and focus |
| `src/assessments.html`, `src/assessments.js` | Assessment workspace, inspector, filters, and timeline |
| `src/assessment-format.js`, `src/assessment-graph.js` | JSON validation, replay, graph projection, coverage, and comparison |
| `src/assessment-store.js` | Local assessment library and human review history |
| `src/inspect.js` | Node adjacency, selection, and edge animation |
| `src/annotations.js` | Node annotation comments in Mermaid source |
| `src/theme.js` | Theme initialization before stylesheet rendering |
| `src/style.css` | Responsive layouts and theme styles |
| `src/examples.js` | Bundled Mermaid examples |
| `src/icons.js`, `src/logo.png` | Interface icons and project mark |
| `build.mjs` | Static site and standalone Node launcher packaging |
| `.github/workflows/pages.yml` | Build, artifact verification, and Pages deployment |

## Dependencies

Mermaid is pinned in `package.json` and `package-lock.json`. Its license is copied to `dist/vendor/LICENSE` during the build. Mermaid syntax is documented in the official reference. [Mermaid documentation](https://mermaid.js.org/intro/syntax-reference.html)

## License

Kurapika is available under the [MIT License](LICENSE).
