// Called by the newsletter form after the signup has already been saved in
// Netlify Forms (that copy is the safety net). Adds the email to Dana's
// NationBuilder list with email opt-in turned on.

import { NATION_URL, getAccessToken } from '../lib/nationbuilder.mjs'

const json = (body, status) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

export default async (request) => {
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405)

  const form = new URLSearchParams(await request.text())

  // Honeypot: real people never fill this hidden field
  if (form.get('bot-field')) return json({ ok: true }, 200)

  const email = (form.get('email') ?? '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return json({ error: 'Invalid email' }, 400)
  }

  try {
    const token = await getAccessToken()
    const response = await fetch(`${NATION_URL}/api/v2/signups`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        data: { type: 'signups', attributes: { email, email_opt_in: true } },
      }),
    })
    if (!response.ok) {
      // Log status only — never log the email or the token
      console.error(`NationBuilder signup failed: HTTP ${response.status}`)
      return json({ error: 'Signup not forwarded' }, 502)
    }
    return json({ ok: true }, 200)
  } catch (error) {
    console.error(error.message)
    return json({ error: 'Signup not forwarded' }, 502)
  }
}

export const config = { path: '/api/subscribe' }
