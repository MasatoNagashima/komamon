// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const onRequest = async (context: any): Promise<Response> => {
  const credentials: string = context.env.BASIC_AUTH_CREDENTIALS
  const auth = context.request.headers.get('Authorization') ?? ''
  const [scheme, encoded] = auth.split(' ')

  if (scheme === 'Basic' && encoded) {
    try {
      const decoded = atob(encoded)
      if (decoded === credentials) {
        return context.next()
      }
    } catch {
      // invalid base64 — fall through to 401
    }
  }

  return new Response('Unauthorized', {
    status: 401,
    headers: { 'WWW-Authenticate': 'Basic realm="KomaMon"' },
  })
}
