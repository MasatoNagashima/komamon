# Testing Guide

This project uses [Vitest](https://vitest.dev/) for testing.

## Running Tests

### Local Development

```bash
# Run tests in watch mode (re-runs on file changes)
bun run test

# Run tests once
bun run test:run

# Run tests with UI (opens browser interface)
bun run test:ui

# Run tests with coverage report
bun run test:coverage
```

### CI/CD on GitHub

Tests run automatically on:
- Every push to `main` or `develop` branches
- Every pull request to `main` or `develop` branches

The GitHub Actions workflow (`.github/workflows/test.yml`) will:
1. Run type checking with TypeScript
2. Run all tests
3. Generate coverage reports
4. Build the project
5. Upload build artifacts

## Writing Tests

### Test File Location

- Place test files next to the code they test
- Use the naming pattern: `*.test.ts` or `*.test.tsx`
- Example: `src/game/moves.ts` → `src/game/moves.test.ts`

### Example Test

```typescript
import { describe, it, expect } from 'vitest'
import { inBounds } from './moves'

describe('moves utility functions', () => {
  describe('inBounds', () => {
    it('returns true for valid positions', () => {
      expect(inBounds(0, 0)).toBe(true)
      expect(inBounds(5, 4)).toBe(true)
    })

    it('returns false for out of bounds positions', () => {
      expect(inBounds(-1, 0)).toBe(false)
      expect(inBounds(6, 0)).toBe(false)
    })
  })
})
```

### Testing React Components

```typescript
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MyComponent } from './MyComponent'

describe('MyComponent', () => {
  it('renders correctly', () => {
    render(<MyComponent />)
    expect(screen.getByText('Hello')).toBeInTheDocument()
  })
})
```

## Current Test Coverage

### ✅ Implemented Tests

1. **`src/game/moves.test.ts`** (15 tests)
   - Board boundary checking (`inBounds`)
   - Friend/enemy piece detection
   - Protection checking
   - King movement validation
   - Capture logic

2. **`src/game/reducer.test.ts`** (22 tests)
   - Initial board creation (6x5 board, piece placement)
   - Turn switching mechanics
   - Piece selection and deselection
   - Capturing pieces and hand management
   - Koiking evolution (→ Gyarados)
   - Gyarados capture reversion (→ Koiking)
   - Special mode toggling and usage
   - Game over state
   - Cancel actions

3. **`src/game/constants.test.ts`** (10 tests)
   - Board dimensions validation
   - Movement pattern definitions
   - Piece information completeness
   - Direction arrays for different piece types

**Total: 47 passing tests**

## What to Test Next

### Priority 1: Game Logic (Pure Functions)
- ✅ `src/game/moves.ts` - Movement calculations
- ✅ `src/game/reducer.ts` - State management
- ✅ `src/game/constants.ts` - Constants validation
- ⏳ `src/game/cpu.ts` - AI logic (TODO)

These are pure functions and easiest to test.

### Priority 2: Hooks
- `src/hooks/useGameSync.ts`
- `src/hooks/useRoom.ts`
- `src/hooks/useMatchmaking.ts`

### Priority 3: Components
- Test user interactions
- Test rendering based on props
- Test error states

## CI/CD Integration with Cloudflare Pages

### GitHub Actions
The workflow automatically runs tests before deployment. If tests fail, the build will not proceed.

### Cloudflare Pages Integration
1. Tests run first in GitHub Actions
2. If tests pass, the build artifacts are created
3. Cloudflare Pages can be configured to deploy from GitHub

### Setting up Secrets
Add these to your GitHub repository secrets:
- `VITE_SUPABASE_URL` - Your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key

## Coverage Reports

Coverage reports are generated in the `coverage/` directory:
- `coverage/index.html` - Visual HTML report
- `coverage/coverage-final.json` - JSON report for CI tools

Coverage thresholds can be configured in `vite.config.ts`.

## Best Practices

1. **Test behavior, not implementation** - Focus on what the code does, not how it does it
2. **One assertion per test** - Makes failures easier to debug
3. **Descriptive test names** - Should describe what is being tested
4. **Arrange-Act-Assert** - Structure tests clearly
5. **Mock external dependencies** - Supabase, localStorage, etc.
6. **Test edge cases** - Null values, empty arrays, boundary conditions

## Troubleshooting

### Tests timeout
Increase timeout in `vite.config.ts`:
```typescript
test: {
  testTimeout: 10000, // 10 seconds
}
```

### Module import errors
Make sure all imports use `.js` extensions for ESM compatibility.

### Supabase mocking
Use `vi.mock()` to mock Supabase client in tests that need it.
