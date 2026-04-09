# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### Story Seeds (`artifacts/story-seeds`)
- React + Vite frontend at `/`
- Dark night-sky theme, mobile-first (max 480px), Lora/Inter fonts
- **Screen 1** — Family Setup: voice recording with MediaRecorder API, uploads to ElevenLabs voice cloning
- **Screen 2** — Story Generator: form inputs, narrator/mood selection, calls `/api/generate-story`
- **Screen 3** — Story Display: audio player with play/pause/progress/time, karaoke paragraph highlighting (every 15s), child name highlighted in gold

### API Server (`artifacts/api-server`)
- Express 5 at `/api`
- `POST /api/generate-story` — calls Claude Sonnet (Anthropic) then ElevenLabs TTS, returns story text + base64 audio
- `POST /api/clone-voice` — receives audio FormData, uploads to ElevenLabs voice cloning API, returns voiceId
- `GET /api/healthz` — health check

## Required Secrets
- `ANTHROPIC_API_KEY` — for story generation via Claude Sonnet
- `ELEVENLABS_API_KEY` — for voice cloning and TTS synthesis

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
