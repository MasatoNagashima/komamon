export type PieceType =
  | 'king'
  | 'devil'
  | 'angel'
  | 'tengu'
  | 'witch'
  | 'vampire'
  | 'ghost'
  | 'skeleton'
  | 'elf'
  | 'high-elf'
  | 'koiking'
  | 'gyarados'

export type PlayerNum = 1 | 2

export interface Piece {
  type: PieceType
  player: PlayerNum
  specialUsed: boolean // devil/angel one-time special consumed
  protection?: number // vampire protection turns remaining (0-2)
  revivalUsed?: boolean // ghost/skeleton revival consumed
}

export type BoardCell = Piece | null
export type Board = BoardCell[][] // [row 0..5][col 0..4]

export interface Position {
  row: number
  col: number
}

export interface MoveOption extends Position {
  capture: boolean
  swap?: boolean
}

// 'select'       : normal piece-selection phase
// 'tengu2'       : tengu has moved once, awaiting 2nd move
// 'witch-swap'  : witch swap target selection
// 'drop'         : player selected a piece from hand, choosing where to drop it
// 'ghost-revive': ghost/skeleton revival placement phase
export type GamePhase = 'select' | 'tengu2' | 'witch-swap' | 'drop' | 'ghost-revive'

// Full game state — persisted to Supabase on every turn boundary
export interface GameState {
  board: Board
  turn: PlayerNum
  phase: GamePhase
  specialMode: boolean // devil/angel toggle
  selectedPos: Position | null // selected or active piece position (select / tengu2 / witch-swap)
  captured: { 1: Piece[]; 2: Piece[] }
  dropPiece: Piece | null // piece selected from hand to drop onto the board
  revivals: { 1: Piece[]; 2: Piece[] } // ghost/skeleton pieces available for revival by original owner
  revivePiece: Piece | null // ghost/skeleton piece selected for revival placement
  over: boolean
  winner: PlayerNum | null
}

// Local-only UI state (not persisted)
export interface UIState {
  selected: Position | null
  moves: MoveOption[]
}

export type GameAction =
  | { type: 'SYNC_STATE'; payload: GameState }
  | { type: 'CELL_CLICK'; row: number; col: number }
  | { type: 'TOGGLE_SPECIAL' }
  | { type: 'ENTER_WITCH_SWAP' }
  | { type: 'GYARADOS_FRONT_ROW' }
  | { type: 'SKIP_TENGU2' }
  | { type: 'SELECT_DROP'; piece: Piece }
  | { type: 'VAMPIRE_PROTECT' }
  | { type: 'SELECT_REVIVE'; piece: Piece }
  | { type: 'ELF_AWAKEN' }
  | { type: 'RESIGN' }
  | { type: 'CANCEL' }

// Supabase rooms table row
export interface Room {
  id: string
  code: string
  player1_token: string
  player2_token: string | null
  game_state: GameState
  status: 'waiting' | 'playing' | 'finished'
  created_at: string
  updated_at: string
}
