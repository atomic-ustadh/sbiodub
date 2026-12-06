/**
 * Netlify Function: newsletter subscription via Google Forms.
 * - Primary backend: submits the email to the configured Google Form server-side,
 *   where the response can actually be inspected (the browser's no-cors request
 *   cannot tell success from failure).
 * - Returns a non-2xx result when Google rejects the submission so the client can
 *   fall back to the static Netlify Forms endpoint (`/__forms.html`).
 * - Mapped publicly via /api/subscribe (see netlify.toml).
 */
import { json } from '../lib/http'

const FORM_ID_PATTERN = /^[A-Za-z0-9_-]{20,}$/
const ENTRY_PATTERN = /^(?:entry\.)?(\d{4,})$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const CONFIRMATION_PATTERN = /response has been recorded|freebirdFormviewerViewResponseConfirmationMessage/i

interface SubscribeBody {
  email?: unknown
  formId?: unknown
  entry?: unknown
  company?: unknown
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Submits one newsletter email to Google Forms and verifies the confirmation page. */
export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405)
  }

  let body: SubscribeBody
  try {
    body = (await req.json()) as SubscribeBody
  } catch {
    return json({ error: 'Invalid JSON body' }, 400)
  }

  const email = asString(body.email)
  const formId = process.env.GOOGLE_FORM_ID?.trim() || asString(body.formId)
  const entryValue = process.env.GOOGLE_FORM_EMAIL_ENTRY?.trim() || asString(body.entry)
  const honeypot = asString(body.company)

  // Silently accept honeypot hits without forwarding them.
  if (honeypot) return json({ ok: true, skipped: true })
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    return json({ error: 'Invalid email' }, 400)
  }
  if (!FORM_ID_PATTERN.test(formId)) {
    return json({ error: 'Invalid form' }, 400)
  }

  const entryMatch = entryValue.match(ENTRY_PATTERN)
  if (!entryMatch) {
    return json({ error: 'Invalid form' }, 400)
  }

  const url = `https://docs.google.com/forms/d/e/${encodeURIComponent(formId)}/formResponse`
  const payload = new URLSearchParams({ [`entry.${entryMatch[1]}`]: email })
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (compatible; LCA-Abuja-Newsletter/1.0)',
      },
      body: payload,
      redirect: 'follow',
      signal: controller.signal,
    })
    const text = await response.text()

    if (response.ok && CONFIRMATION_PATTERN.test(text)) {
      return json({ ok: true, backend: 'google' })
    }

    console.error('Google Form submission failed', response.status)
    return json({ ok: false, error: 'Google Form submission failed' }, 502)
  } catch (error) {
    console.error('Google Form request failed', error)
    return json({ ok: false, error: 'Google Form request failed' }, 502)
  } finally {
    clearTimeout(timeout)
  }
}
