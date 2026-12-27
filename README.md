# Telegram Bots Directory

BotsArchive Explorer is a lightweight web interface for discovering Telegram bots through the public BotsArchive API. It provides weekly and all-time rankings, category browsing, search, developer profiles, and a built-in API explorer.

## Features

- Browse the highest-ranked bots for the current week or all time
- Search bots by name, username, description, tags, categories, or language
- Filter and sort loaded results
- Browse bots by category
- View bot details, ratings, categories, developer information, and Telegram links
- Explore BotsArchive API endpoints with preset requests
- Inspect HTTP status, response timing, and formatted raw JSON
- Cancel slow or in-progress requests
- Use light or dark appearance based on system preferences
- View the interface on desktop or mobile

## How It Works

The application is implemented with plain HTML, CSS, and JavaScript. It loads data directly from the BotsArchive API in the browser and renders bot records without a separate backend or build process.

The local Node.js server only serves the files in `public/`. It is not a proxy for BotsArchive API requests.

## Getting Started

### Requirements

- Node.js
- A browser
- An internet connection

### Run Locally

From the repository directory:

```bash
node server.js
```

Open `http://localhost:5173` in a browser.

The server listens on `127.0.0.1:5173` by default. Set `PORT` to use another port:

```bash
PORT=3000 node server.js
```

On Windows PowerShell:

```powershell
$env:PORT=3000
node server.js
```

## Project Structure

```text
.
├── public/
│   ├── app.js       # API requests, routing, and interface rendering
│   ├── index.html   # Application markup
│   └── styles.css   # Layout, components, and themes
├── server.js        # Minimal static file server
└── vercel.json      # Static deployment configuration
```

## API Integration

The client connects to `https://api.botsarchive.com/` by default. API endpoint presets include:

- Weekly and all-time rankings
- Search
- Category listings
- Individual bot details
- Developer records
- Bot IDs
- User votes

Custom endpoint paths and full HTTP or HTTPS URLs can be entered in the API Explorer. Browser requests are subject to the BotsArchive API's availability and CORS policy.

Requests remain in memory for five minutes after a successful response. A request times out after 120 seconds unless it is cancelled manually.

## Deployment

The repository can be deployed as a static site. The deployment configuration directs static output to the `public/` directory.

When using another static hosting provider, publish `public/` as the site root. No generated build files or framework-specific output are required.

## Development

There is no package installation or build step.

To make changes:

1. Edit the files in `public/`.
2. Run `node server.js`.
3. Refresh the browser while using the hash-based routes.

Hash routes are handled entirely in the browser. For example:

- `#/weekly`
- `#/best`
- `#/categories`
- `#/category/games`
- `#/search/music`
- `#/explorer`

## Contributing

Contributions are welcome. Before submitting a change:

- Keep the project dependency-free unless a new dependency is clearly justified
- Preserve the plain HTML, CSS, and JavaScript architecture
- Test changes at desktop and mobile widths
- Test API failures, cancellation, empty results, and slow responses
- Use text nodes or DOM methods rather than HTML injection for API data

## License

No license is currently specified. A license should be added before the project is distributed or reused outside this repository.