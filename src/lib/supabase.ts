/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'
import type { Room } from '../game/types'
import { getOrCreatePlayerToken } from './playerToken'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Create Supabase client with player token in headers for RLS
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  global: {
    headers: {
      'x-player-token': getOrCreatePlayerToken()
    }
  }
})

// Typed helpers
export type RoomRow = Room
