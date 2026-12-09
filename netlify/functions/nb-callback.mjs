// ONE-TIME SETUP (step 2): NationBuilder sends you back here after you click
// "allow". We trade the short-lived code for tokens and save them.

import { requestTokens, saveTokens, settings } from '../lib/nationbuilder.mjs'

const page = (message, status = 200) =>
  new Response(`<!doctype html><title>NationBuilder</title><p>${message}</p>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })

export default async (request) => {
  const url = new URL(request.url)
  const code = url.searchParams.get('code')
  if (url.searchParams.get('error')) return page('Access was not allowed.', 400)
  if (!code) return page('Missing code. Start again at /api/nb-connect.', 400)

  try {
    const { clientId, clientSecret } = settings()
    const tokens = await requestTokens({
      grant_type: 'authorization_code',
      client_id: clientId,
      client_secret: clientSecret,
      // Must match the callback URL registered in NationBuilder exactly
      redirect_uri: `${url.origin}/api/nb-callback`,
      code,
    })
    if (!tokens.refresh_token) {
      return page(
        'Connected, but no refresh token was returned. Tell Claude.',
        500,
      )
    }
    await saveTokens(tokens)
    return page('✅ Connected to NationBuilder. You can close this tab.')
  } catch (error) {
    console.error(error)
    return page('Connection failed. Check the function log in Netlify.', 500)
  }
}

export const config = { path: '/api/nb-callback' }
