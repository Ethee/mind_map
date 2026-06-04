# 3D Mind Map

A 3D filesystem visualizer. Point it at any folder and explore the directory tree as a
navigable radial-sphere graph: the root sits at the center, subfolders branch outward
(depth = distance from center), and files are clickable leaves. Click a file to pop a
marker in 3D space and view its contents in a docked side panel.

- **Backend**: Go (`net/http`) walks the directory tree and serves file contents.
- **Frontend**: TypeScript + Three.js renders the scene (orbit to rotate, scroll to zoom).

## Develop

```sh
make install     # one-time: install frontend deps
make dev         # Go API on :8080 + Vite dev server on :5173 (open the Vite URL)
```

The Vite dev server proxies `/api/*` to the Go backend, so open <http://localhost:5173>.

## Build a single binary

```sh
make build                       # builds the frontend and embeds it into the binary
./bin/mindmap -root /some/folder # serves API + UI on http://127.0.0.1:8080
```

## Flags

- `-addr` — listen address (default `127.0.0.1:8080`)
- `-root` — default folder to visualize (default `.`); changeable at runtime in the toolbar

## Controls

- **Drag** to rotate, **scroll** to zoom toward the cursor (point at a node and zoom right up to it), **right-drag** to pan, **Reset view** to recenter.
- Click a **file** node to open its contents. Toggle **hidden** / **ignored** files in the toolbar.
- **Hover** any node to see its name in a tooltip.
- The **Layout** panel (top-left of the scene) controls the layout live:
  - **Cluster as moons** — toggle between *radial* (children spread on concentric shells around the origin, "planet layers") and *moons* (each child orbits its own parent as a local cluster).
  - **Show origin axes** — toggle the colored X/Y/Z reference lines through the center on or off.
  - **Color by depth** — color nodes by their depth on a shallow→deep gradient (blue → red) instead of by file type; the legend updates to match.
  - **Show legend** — toggle the floating legend panel (bottom-left). It can also be dismissed with its own × button.
  - *Folder → folder* / *Folder → file* sliders set the distance between directory shells and how far file leaves sit from their folder, making it clearer which nodes connect where.
- The **origin** (root) is the large central node; colored X/Y/Z axis lines through it give a fixed frame of reference while you orbit.
- In file-type coloring mode, nodes are colored by extension using GitHub Linguist language colors plus conventional asset/document colors; the floating **legend** panel (bottom-left) groups a representative sample by category.

## Test

```sh
make test        # go test ./... + frontend (vitest) layout tests
```
