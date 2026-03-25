// Setup for integration tests that require browser APIs like localStorage

import { PLAYER_TOKEN_KEY } from '../lib/playerToken'

// Provide dummy Supabase credentials if not set (for CI environments)
// This prevents import errors, tests will be skipped if credentials are missing
if (!process.env.VITE_SUPABASE_URL) {
  process.env.VITE_SUPABASE_URL = 'https://dummy.supabase.co'
}
if (!process.env.VITE_SUPABASE_ANON_KEY) {
  process.env.VITE_SUPABASE_ANON_KEY = 'dummy-anon-key'
}

// Use a consistent test token for integration tests
const TEST_PLAYER_TOKEN = 'test-integration-player-' + Math.random().toString(36).substring(7)

// Mock localStorage for test environment
global.localStorage = {
  getItem: (key: string) => {
    if (key === PLAYER_TOKEN_KEY) {
      return TEST_PLAYER_TOKEN
    }
    return null
  },
  setItem: () => {},
  removeItem: () => {},
  clear: () => {},
  length: 0,
  key: () => null,
}

// Export the test token so tests can use it
export { TEST_PLAYER_TOKEN }

// Check if real Supabase credentials are available
export const hasRealSupabaseCredentials = Boolean(
  process.env.VITE_SUPABASE_URL &&
  process.env.VITE_SUPABASE_URL !== 'https://dummy.supabase.co' &&
  process.env.VITE_SUPABASE_ANON_KEY &&
  process.env.VITE_SUPABASE_ANON_KEY !== 'dummy-anon-key'
)
