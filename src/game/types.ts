export type PieceType =
  | 'king'
  | 'hooh'
  | 'lugia'
  | 'dialga'
  | 'palkia'
  | 'giratina'
  | 'latias'
  | 'latios'
  | 'rayquaza'
  | 'mega-rayquaza'
  | 'koiking'
  | 'gyarados'

export type PlayerNum = 1 | 2

export interface Piece {
  type: PieceType
  player: PlayerNum
  specialUsed: boolean // hooh/lugia one-time special consumed
  protection?: number // giratina protection turns remaining (0-2)
  revivalUsed?: boolean // latias/latios revival consumed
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
// 'dialga2'      : dialga has moved once, awaiting 2nd move
// 'palkia-swap'  : palkia swap target selection
// 'drop'         : player selected a piece from hand, choosing where to drop it
// 'latias-revive': latias/latios revival placement phase
export type GamePhase = 'select' | 'dialga2' | 'palkia-swap' | 'drop' | 'latias-revive'

// Full game state — persisted to Supabase on every turn boundary
export interface GameState {
  board: Board
  turn: PlayerNum
  phase: GamePhase
  specialMode: boolean // hooh/lugia toggle
  selectedPos: Position | null // selected or active piece position (select / dialga2 / palkia-swap)
  captured: { 1: Piece[]; 2: Piece[] }
  dropPiece: Piece | null // piece selected from hand to drop onto the board
  revivals: { 1: Piece[]; 2: Piece[] } // latias/latios pieces available for revival by original owner
  revivePiece: Piece | null // latias/latios piece selected for revival placement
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
  | { type: 'ENTER_PALKIA_SWAP' }
  | { type: 'GYARADOS_FRONT_ROW' }
  | { type: 'SKIP_DIALGA2' }
  | { type: 'SELECT_DROP'; piece: Piece }
  | { type: 'GIRATINA_PROTECT' }
  | { type: 'SELECT_REVIVE'; piece: Piece }
  | { type: 'RAYQUAZA_MEGA_EVOLVE' }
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
