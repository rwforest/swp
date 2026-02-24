# SWP — Business Accounting & Billing

A production-grade, offline-first desktop accounting application built with **Electron + React + TypeScript**.
Inspired by [Vyapar](https://vyaparapp.in/) — designed for Indian small businesses with GST compliance.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron + Vite |
| Frontend | React 18 + TypeScript (strict) |
| Styling | Tailwind CSS + shadcn/ui |
| State | Zustand |
| Charts | Recharts |
| Database | SQLite (better-sqlite3) |
| Security | Context Isolation, no nodeIntegration |

## Project Structure

```
swp/
├── apps/
│   └── desktop/           # Electron + Vite + React app
│       ├── electron/      # Main process & preload
│       └── src/           # React renderer
│           ├── components/  # Shared UI components
│           ├── modules/     # Feature modules
│           └── store/       # Zustand stores
├── packages/
│   ├── types/             # Shared TypeScript interfaces
│   └── database/          # SQLite repositories & migrations
└── pnpm-workspace.yaml
```

## Getting Started

### Prerequisites

- Node.js ≥ 18
- pnpm ≥ 8

### Install & Run

```bash
# Install dependencies
pnpm install

# Start the dev server (opens Electron window)
pnpm dev
```

### Build

```bash
# Build all packages
pnpm build
```

## Features

- ✅ Authentication (local, role-based)
- ✅ Dashboard with charts
- ✅ Dark/Light mode
- ✅ Collapsible sidebar
- 🔜 Invoicing & Billing (GST)
- 🔜 Inventory Management
- 🔜 Purchase Management
- 🔜 Accounting & Reports
- 🔜 Customer/Supplier Management
- 🔜 Backup & Restore

## Security

- Context isolation enabled
- No nodeIntegration
- IPC channel whitelisting
- bcrypt password hashing
- CSP headers

## License

Private — All rights reserved.
