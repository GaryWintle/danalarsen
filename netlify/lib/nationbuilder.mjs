// Shared helpers for talking to Dana's NationBuilder nation ("sensiblebc").
//
// NationBuilder access tokens expire after 24 hours. To get a new one we
// trade in a "refresh token" — and NationBuilder cancels that refresh token
// the moment it's used, handing back a new one. So the latest tokens must be
// saved somewhere that survives between function runs: Netlify Blobs.

import { getStore } from '@netlify/blobs'

export const NATION_URL = 'https://sensiblebc.nationbuilder.com'
const STORE_NAME = 'nationbuilder'
const TOKENS_KEY = 'tokens'

export function settings() {
  const clientId = process.env.NB_CLIENT_ID
  const clientSecret = process.env.NB_CLIENT_SECRET
  if (!clientId || !clientSecret) {
    throw new Error('NB_CLIENT_ID / NB_CLIENT_SECRET are not set in Netlify')
  }
  return { clientId, clientSecret }
}

async function readTokens() {
  const raw = await getStore(STORE_NAME).get(TOKENS_KEY)
  return raw ? JSON.parse(raw) : null
}

export async function saveTokens(tokenResponse) {
  const tokens = {
    access_token: tokenResponse.access_token,
    refresh_token: tokenResponse.refresh_token,
    // expires_in is in seconds (86400 = 24 hours)
    expires_at: Date.now() + (tokenResponse.expires_in ?? 86400) * 1000,
  }
  await getStore(STORE_NAME).set(TOKENS_KEY, JSON.stringify(tokens))
  return tokens
}

export async function requestTokens(body) {
  const response = await fetch(`${NATION_URL}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`Token request failed: HTTP ${response.status}`)
  }
  return response.json()
}

// Returns a working access token, renewing it first if it's (nearly) expired.
export async function getAccessToken() {
  const saved = await readTokens()
  if (!saved?.refresh_token) {
    throw new Error(
      'Not connected to NationBuilder yet — visit /api/nb-connect',
    )
  }

  // Still good for at least another minute? Use it as-is.
  if (saved.access_token && saved.expires_at > Date.now() + 60_000) {
    return saved.access_token
  }

  const { clientId, clientSecret } = settings()
  try {
    const fresh = await requestTokens({
      grant_type: 'refresh_token',
      refresh_token: saved.refresh_token,
      client_id: clientId,
      client_secret: clientSecret,
    })
    return (await saveTokens(fresh)).access_token
  } catch (error) {
    // Two signups at the same moment can both try to renew. The second one
    // fails because the first already used (and cancelled) the refresh token.
    // If someone else just renewed, use their fresh token instead.
    const latest = await readTokens()
    if (latest && latest.refresh_token !== saved.refresh_token) {
      return latest.access_token
    }
    throw error
  }
}
