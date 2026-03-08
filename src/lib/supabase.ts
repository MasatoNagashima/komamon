/// <reference types="vite/client" />
import { createClient } from '@supabase/supabase-js'
import type { Room } from '../game/types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Typed helpers
export type RoomRow = Room
