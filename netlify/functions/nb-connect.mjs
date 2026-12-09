// ONE-TIME SETUP: visit /api/nb-connect while logged in to NationBuilder as an
// admin. It sends you to NationBuilder's "allow this app?" screen.

import { NATION_URL, settings } from '../lib/nationbuilder.mjs'

export default async (request) => {
  const { clientId } = settings()
  const callback = new URL('/api/nb-callback', request.url).toString()
  const authorize = new URL('/oauth/authorize', NATION_URL)
  authorize.searchParams.set('response_type', 'code')
  authorize.searchParams.set('client_id', clientId)
  authorize.searchParams.set('redirect_uri', callback)
  return Response.redirect(authorize.toString(), 302)
}

export const config = { path: '/api/nb-connect' }
