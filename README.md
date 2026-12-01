# AskDocs

A knowledge-workspace application that lets teams connect documents and websites as sources, then ask grounded questions whose answers always cite the source chunk they came from.

---

## Features

- **Grounded chat** — ask questions against your connected knowledge base; every answer links back to the exact source passage
- **Source library** — upload PDFs, DOCX, TXT files or crawl website URLs; sources are chunked, embedded, and indexed automatically
- **Embed widget** — one `<script>` tag drops a fully interactive assistant onto any website; customize title, greeting, and accent color
- **Overview dashboard** — snapshot of all knowledge bases, recent activity, and plan usage
- **Settings** — five tabbed sections: Workspace, Security, Domains, Integrations, and Notifications

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4 |
| Routing | Wouter |
| Data fetching | tRPC + TanStack Query |
| Backend | Node.js, Express |
| Database / ORM | MySQL, Drizzle ORM |
| Auth | JWT / OAuth (via `jose`) |
| File storage | AWS S3 |
| Package manager | pnpm |

---

## Getting started

### Prerequisites

- Node.js 18+
- pnpm 10+
- MySQL database

### Install dependencies

```bash
pnpm install
```

### Environment variables

Create a `.env` file in the project root:

```env
# Database
DATABASE_URL=mysql://user:password@localhost:3306/askdocs

# Auth
OAUTH_SERVER_URL=https://your-oauth-server.com
JWT_SECRET=your-jwt-secret

# AWS S3 (for file uploads)
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
S3_BUCKET=your-bucket-name
```

### Database setup

```bash
pnpm db:push
```

### Development

```bash
pnpm dev
```

Starts the Express server with `tsx watch` on [http://localhost:3000](http://localhost:3000).

### Production build

```bash
pnpm build
pnpm start
```

`pnpm build` compiles the React client with Vite and bundles the server with esbuild into `dist/`. `pnpm start` runs `dist/index.js` in production mode.

---

## Project structure

```
├── client/
│   └── src/
│       ├── pages/          # Route-level page components
│       ├── components/     # Shared UI components
│       ├── hooks/          # Custom React hooks
│       ├── contexts/       # React context providers
│       └── _core/          # Auth hooks, tRPC client setup
├── server/
│   ├── _core/              # Express app, tRPC adapter, auth middleware
│   ├── routers.ts          # tRPC router definitions
│   ├── db.ts               # Drizzle database client
│   └── storage.ts          # S3 file storage helpers
├── shared/                 # Types and constants shared between client and server
├── drizzle/                # Drizzle migration files
└── drizzle.config.ts       # Drizzle Kit configuration
```

---

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start development server with hot reload |
| `pnpm build` | Build client (Vite) and server (esbuild) for production |
| `pnpm start` | Run the production build |
| `pnpm check` | TypeScript type check |
| `pnpm db:push` | Generate and run database migrations |
| `pnpm test` | Run tests with Vitest |
| `pnpm format` | Format code with Prettier |

---

## License

MIT
