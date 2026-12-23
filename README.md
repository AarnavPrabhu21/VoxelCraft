# VoxelCraft

A 3D voxel sandbox browser game inspired by Minecraft, built with **Three.js**, **TypeScript**, and **Vite**, with real-time WebSocket multiplayer, Firebase authentication/cloud saves, and optional Android packaging via Capacitor.

## Features

- **Procedural Voxel World** — Chunk-based terrain generation using Simplex noise (`src/world/chunk.ts`, `src/world/world.ts`, `src/utils/noise.ts`).
- **Gameplay Systems** — Building & construction, farming, pets, villagers, kingship mechanics, battle arena, aquatic diving/oxygen, and space rockets.
- **Entities & Enemies** — Zombies, dragons, birds, police system, and airplanes.
- **Multiple Camera Views** — Supports first-person, third-person, selfie, and independent orbiting camera modes.
- **Multiplayer** — Room-based real-time WebSocket server (`server.js`) built with Express and `ws`.
- **Auth & Persistence** — Firebase integration (`src/auth/firebase.ts`, `src/auth/loginUI.ts`, `src/auth/saveGame.ts`).
- **Audio & UI** — Custom sound effects (`src/audio/audio.ts`) and in-game HUD/inventory (`src/ui/ui.ts`).
- **Mobile Support** — Capacitor Android configuration (`capacitor.config.ts`, `android/`).

## Tech Stack

- **Frontend:** TypeScript, Three.js, Vite
- **Backend / Multiplayer:** Node.js, Express, WebSocket (`ws`)
- **Auth & Cloud Sync:** Firebase
- **Noise Generation:** `simplex-noise`
- **Mobile:** Capacitor (`@capacitor/core`, `@capacitor/android`)

## Project Structure

```text
├── public/                 # Static assets & web manifest
├── src/
│   ├── audio/              # Sound & audio management
│   ├── auth/               # Firebase auth, login UI, and save game logic
│   ├── player/             # Player movement, physics, and camera controls
│   ├── ui/                 # HUD, inventory, and interface components
│   ├── utils/              # Noise helpers and external sync utilities
│   ├── world/              # Chunks, blocks, mobs, vehicles, multiplayer, etc.
│   ├── main.ts             # Application entry point
│   └── style.css           # Global styles
├── server.js               # Express + WebSocket multiplayer server
├── capacitor.config.ts     # Capacitor configuration for Android
├── render.yaml             # Render deployment configuration
├── index.html              # HTML entry point
├── package.json            # Dependencies and scripts
└── tsconfig.json           # TypeScript configuration
```

## Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **npm**

### Installation

```bash
npm install
```

### Environment Variables

Copy `.env.example` to `.env` and fill in your Firebase configuration values (never commit `.env`):

```bash
cp .env.example .env
```

### Running Locally

Start the Vite development server:

```bash
npm run dev
```

Open the local URL printed in the terminal (default: `http://localhost:5173`).

### Building for Production

```bash
npm run build
```

This compiles TypeScript (`tsc`) and bundles the app into `dist/`.

### Running the Multiplayer Server

After building, start the Express + WebSocket server:

```bash
npm start
```

By default, the server listens on `PORT` or `8080`, serves static files from `dist/`, and groups WebSocket clients into rooms by URL path.

## Deployment

### Render

A `render.yaml` file is included for easy deployment on Render. For manual setup as a Static Site:

- **Environment:** Static Site
- **Build Command:** `npm install && npm run build`
- **Publish Directory:** `dist`

For multiplayer support, deploy as a Node.js Web Service with `npm start`.

## Android Build (Capacitor)

```bash
npm run build
npx cap sync android
```

Then open the `android/` folder in Android Studio to build and run on a device or emulator.

## License

This project is private / unlicensed unless otherwise specified by the repository owner.
