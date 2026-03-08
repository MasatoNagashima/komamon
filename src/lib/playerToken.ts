const KEY = 'komamon_player_token'

export function getOrCreatePlayerToken(): string {
  let token = localStorage.getItem(KEY)
  if (!token) {
    token = crypto.randomUUID()
    localStorage.setItem(KEY, token)
  }
  return token
}
