# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Build**: esbuild (CJS bundle)

## Artifacts

### Story Seeds (`artifacts/story-seeds`)
- React + Vite frontend at `/`
- **Theme**: Magical deep purple — `radial-gradient(ellipse at top, #1a0533, #0a0118)`, glowing orbs
- **Fonts**: Fredoka One (headings), Nunito (body), Lora (teleprompter script)
- **Mobile-first** (max 480px content width)
- **Screen 1** — Family Setup: voice recording with MediaRecorder API + Web Audio API waveform visualizer, uploads to ElevenLabs voice cloning. Recording modal uses `createPortal` to `document.body` (fixes opacity stacking context bug). Tips modal, teleprompter with word highlighting, review flow (play/use/re-record), 30s auto-stop.
- **Screen 2** — Story Generator: form inputs, narrator/mood selection, story direction, calls `/api/generate-story`. Purple gradient generate button (Fredoka One).
- **Screen 3** — Story Display: audio player with play/pause/progress/time, karaoke paragraph highlighting, child name highlighted.
- **Past Stories** — localStorage library (max 10), Library screen with play buttons
- **Shareable links** — `/story/:id` shared via `POST /api/save-story`, fetched via `GET /api/story/:id`
- **Progress Stepper** — 3-step indicator rendered via `stepperNode` prop into each screen

### API Server (`artifacts/api-server`)
- Express 5 at `/api`
- `POST /api/generate-story` — calls Claude Sonnet (Anthropic) then ElevenLabs TTS, returns story text + base64 audio
- `POST /api/clone-voice` — receives audio FormData, uploads to ElevenLabs voice cloning API, returns voiceId
- `POST /api/preview-voice` — calls ElevenLabs TTS with cloned voiceId on a sample phrase, returns base64 audio
- `POST /api/save-story` — saves story to `stories.json`, returns share URL
- `GET /api/story/:id` — fetches story by ID for shared page
- `GET /api/healthz` — health check

## Key State / localStorage

- `storySeeds_voiceLabels` — array of 3 label strings
- `storySeeds_voiceIds` — array of 3 ElevenLabs voiceId strings
- `storySeeds_familySetup` — "complete" when setup done
- `storyLibrary` — array of last 10 saved stories (LibraryStory type)
- `recordingTipsShown` — "true" after first tips modal dismissed

## Required Secrets
- `ANTHROPIC_API_KEY` — for story generation via Claude Sonnet
- `ELEVENLABS_API_KEY` — for voice cloning and TTS synthesis
- `SESSION_SECRET` — for Express session

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
