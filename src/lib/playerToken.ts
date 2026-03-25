export const PLAYER_TOKEN_KEY = 'komamon_player_token'

export function getOrCreatePlayerToken(): string {
  let token = localStorage.getItem(PLAYER_TOKEN_KEY)
  if (!token) {
    token = crypto.randomUUID()
    localStorage.setItem(PLAYER_TOKEN_KEY, token)
  }
  return token
}
