# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

駒モン (komamon) is a Pokemon-themed Shogi-like board game. Built with React + TypeScript + Vite, using Supabase for realtime multiplayer and Cloudflare Pages for hosting with Basic Auth.

## Development Commands

```bash
# Development
bun run dev              # Start dev server
bun run build            # Production build (TypeScript check + Vite build)
bun run preview          # Preview production build

# Testing
bun test                 # Run tests in watch mode
bun test:run             # Run tests once
bun test:ui              # Run tests with Vitest UI
bun test:coverage        # Run tests with coverage report
```

## Architecture

### Core Layers

The codebase follows a layered architecture with strict separation of concerns:

**1. Game Logic (`src/game/`)**
- `types.ts` - All TypeScript types for game state, pieces, actions
- `constants.ts` - Board dimensions, piece movement patterns, piece metadata
- `moves.ts` - **Pure functions** for move calculation (no side effects)
- `reducer.ts` - Game state reducer handling all actions
- `cpu.ts` - CPU player AI logic

**2. Infrastructure (`src/lib/`)**
- `supabase.ts` - Supabase client initialization
- `playerToken.ts` - Player UUID management via localStorage

**3. React Hooks (`src/hooks/`)**
- `useRoom.ts` - Room creation, joining, and game state persistence
- `useGameSync.ts` - Realtime subscription to room updates
- `useMatchmaking.ts` - Online matchmaking queue logic
- `useCpuPlayer.ts` - CPU player turn automation

**4. Components (`src/components/`)**
- `App.tsx` - Main app orchestrator with view routing
- `LobbyPage.tsx` - Entry point for game mode selection
- `GamePage.tsx` - Online multiplayer game controller
- `CpuGamePage.tsx` - CPU battle game controller
- `MatchmakingPage.tsx` - Matchmaking UI
- `WaitingRoom.tsx` - Waiting for opponent to join
- Board rendering components: `Board.tsx`, `Cell.tsx`, `Piece.tsx`, `CapturedArea.tsx`, etc.

### Key Design Patterns

**State Management**
- Game logic uses reducer pattern with `GameAction` union type
- Local UI state (`UIState`) is separate from persisted game state (`GameState`)
- Supabase sync happens **only at turn boundaries** - intermediate states remain local
- Realtime self-echo prevention: track `updated_at` timestamp and ignore own updates

**Game Flow**
1. Player creates/joins room → stored in Supabase `rooms` table
2. Game state is initialized with `createInitialGameState()` (random piece placement)
3. Players take turns by dispatching actions through the reducer
4. After each turn completes, state is persisted via `persistGameState()`
5. Opponent receives update via Supabase Realtime subscription

**Matchmaking System**
- Players enter `matchmaking_queue` table with status='searching'
- Backend matches two waiting players and creates a room
- 10-second timeout → falls back to CPU game if no match found

**Random Board Initialization**
- Back rows use shuffled legendary pieces (dialga, hooh, lugia, etc.)
- King always at center position (index 2)
- Koiking (Magikarp) pieces at fixed front positions
- Each player gets a different random layout each game

### Database Schema

**`rooms` table** (`supabase/schema.sql`)
- Stores game state as JSONB
- Realtime enabled for live updates
- Statuses: 'waiting' | 'playing' | 'finished'

**`matchmaking_queue` table** (`supabase/matchmaking.sql`)
- Temporary queue for finding opponents
- Automatically cleaned up after matches/timeouts

### Cloudflare Pages Deployment

**Middleware** (`functions/_middleware.ts`)
- Basic Auth protection for entire site
- Credentials from environment variable `BASIC_AUTH_CREDENTIALS`

**Build Configuration**
- Build command: `bun run build`
- Output directory: `dist/`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `BASIC_AUTH_CREDENTIALS`

## Environment Setup

1. Copy `.env.example` to `.env` and fill in:
   - `VITE_SUPABASE_URL` - Supabase project URL
   - `VITE_SUPABASE_ANON_KEY` - Supabase anon/public key
   - `BASIC_AUTH_CREDENTIALS` - Format: `user:password`

2. Supabase setup:
   - Run `supabase/schema.sql` to create rooms table
   - Run `supabase/matchmaking.sql` to create matchmaking_queue table
   - Enable Realtime replication for both tables in Dashboard → Database → Replication

## Testing Strategy

- Tests use Vitest with jsdom environment
- Test files are co-located: `*.test.ts` alongside source files
- Key test files:
  - `src/game/constants.test.ts` - Piece definitions validation
  - `src/game/moves.test.ts` - Move calculation logic
  - `src/game/reducer.test.ts` - Game state transitions
- Setup file: `src/test/setup.ts` (loads @testing-library/jest-dom)

## Game Mechanics Implementation

**Special Abilities**
- Ho-Oh/Lugia: Toggle between knight/king moves (one-time use via `specialMode` flag)
- Dialga: Two consecutive moves (handled via `phase: 'dialga2'`)
- Palkia: Position swap with friendly piece (handled via `phase: 'palkia-swap'`)
- Giratina: Temporary protection shield (3 turns, tracked via `protection` counter)
- Latias/Latios: Revival ability (captured pieces go to `revivals` array, handled via `phase: 'latias-revive'`)
- Rayquaza: Can mega-evolve to gain queen-like movement
- Koiking → Gyarados: Evolution on reaching enemy front row

**Phase System**
Game uses `GamePhase` type to manage complex turn flows:
- `'select'` - Normal piece selection
- `'dialga2'` - Awaiting Dialga's second move
- `'palkia-swap'` - Selecting swap target
- `'drop'` - Placing captured piece from hand
- `'latias-revive'` - Placing revived piece

## Working with Game Logic

When modifying game mechanics:

1. **Pure Functions First**: All move calculations in `moves.ts` must be pure (no side effects)
2. **Type-Safe Actions**: Add new actions to `GameAction` union type in `types.ts`
3. **Reducer Handles State**: All state transitions go through `reducer.ts`
4. **Protection Checks**: Always check `isProtected()` before allowing captures
5. **Turn Boundaries**: Call `endTurn()` to switch players and update protection counters
6. **Test Coverage**: Add tests for new move patterns or special abilities

## Common Patterns

**Adding a New Piece Type**
1. Add type to `PieceType` union in `types.ts`
2. Add movement pattern to `moves.ts` (e.g., new function or reuse existing)
3. Add to `PIECE_INFO` in `constants.ts` with icon and name
4. Handle in `getValidMoves()` switch statement
5. Update initial board setup in `reducer.ts` if needed
6. Add tests in `moves.test.ts`

**Adding a New Action**
1. Add to `GameAction` union in `types.ts`
2. Handle in reducer switch statement in `reducer.ts`
3. Dispatch from component (e.g., button click in `ActionPanel.tsx`)
4. Add tests in `reducer.test.ts`

**Debugging Realtime Issues**
- Check `updated_at` timestamp filtering in `useGameSync.ts`
- Verify Realtime is enabled for the table in Supabase Dashboard
- Check browser console for Realtime connection status
- Use `localStorage.getItem('komamon_player_token')` to verify player identity
