# Flux

A responsive React interface for a download manager. Flux simulates transfers entirely in your browser. Adding links creates preview items with sample sizes and speeds. It never fetches those URLs or saves files to disk.

![Flux download dashboard](docs/dashboard.png)

## Run locally

Use Node.js 22.12 or newer and npm.

```sh
npm ci
npm run dev
```

Open the address Vite prints in your terminal. The default is http://localhost:3000.

- `npm test` checks the queue and transfer simulation.
- `npm run build` creates a static site in `dist/`.
- `npm run preview` serves the production build locally.

## Explore the interface

- Paste one or several sample links in **New download**. Start, queue, pause or schedule each batch.
- Search, filter and sort the library, switch between list and grid, and use checkboxes for bulk actions.
- Click a filename for details. Use the row menu to rename an item, change its category, copy its link or move it to Trash.
- Click the speed limit to cap the combined simulated rate. Click Storage for a sample disk breakdown.
- Open Settings to change the theme, density or number of parallel downloads. **Restore sample library** resets the demo.

Progress and schedules advance while the tab is visible with simulation enabled. The interface saves settings, links and simulated progress in local storage. Use sample URLs without passwords or private tokens.

## Shortcuts

| Key | Action |
| --- | --- |
| Ctrl or Cmd + K, or / | Focus search |
| N | New download |
| Ctrl or Cmd + A | Select all visible items |
| Delete | Move selected items to Trash |
| Escape | Dismiss the current dialog, menu, search or selection |

## Resources

Built with React, Vite, Lucide icons and Inter. The bundled sample thumbnails are from Unsplash ([alpine lake](https://images.unsplash.com/photo-1470770841072-f978cf4d019e), [sunrise](https://images.unsplash.com/photo-1470252649378-9c29740c9fa8), [night sky](https://images.unsplash.com/photo-1475274047050-1d0c0975c63e)). Product names and marks identify illustrative files only.
