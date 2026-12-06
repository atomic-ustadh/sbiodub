/**
 * Newsletter subscription form with two submission backends.
 * - Primary: POST `/api/subscribe`, which submits to the configured Google Form
 *   server-side so the confirmation/rejection can be verified.
 * - Fallback: POST the hidden form to `/__forms.html` (Netlify Forms) when Google
 *   is not configured, times out, or rejects the submission.
 * - Includes a honeypot field (`company`) to deter bots; `variant` adjusts styling
 *   for default and footer contexts.
 */
import { useState, type SubmitEvent } from 'react'

interface SubscribeFormProps {
  /** Visual/context variant (default inline or footer). */
  variant?: 'default' | 'footer'
}

type Status = 'idle' | 'sending' | 'success' | 'error'

const FORM_ID = import.meta.env.VITE_GOOGLE_FORM_ID?.trim()
const EMAIL_ENTRY = import.meta.env.VITE_GOOGLE_FORM_EMAIL_ENTRY?.trim()
const GOOGLE_CONFIGURED = Boolean(FORM_ID && EMAIL_ENTRY)
const NETLIFY_FORMS_URL = '/__forms.html'
const GOOGLE_TIMEOUT_MS = 12000

/** Submits through the Google Forms proxy; throws if Google rejects it. */
async function postToGoogle(email: string, honeypot: string): Promise<void> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), GOOGLE_TIMEOUT_MS)
  try {
    const response = await fetch('/api/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        formId: FORM_ID,
        entry: EMAIL_ENTRY,
        company: honeypot,
      }),
      signal: controller.signal,
    })
    if (!response.ok) throw new Error('Google Form submission failed')
    const payload = (await response.json().catch(() => null)) as { ok?: boolean } | null
    if (payload?.ok !== true) throw new Error('Google Form submission failed')
  } finally {
    clearTimeout(timeout)
  }
}

/** Submits to the static Netlify Forms skeleton; throws if it is not accepted. */
async function postToNetlify(email: string, honeypot: string): Promise<void> {
  const body = new URLSearchParams({
    'form-name': 'newsletter',
    email,
    'bot-field': honeypot,
  })
  const response = await fetch(NETLIFY_FORMS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  })
  if (!response.ok) throw new Error('Netlify Forms submission failed')
}

export default function SubscribeForm({ variant = 'default' }: SubscribeFormProps) {
  const [email, setEmail] = useState('')
  const [trap, setTrap] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!email || trap) return
    setStatus('sending')
    try {
      if (GOOGLE_CONFIGURED) {
        try {
          await postToGoogle(email, trap)
          console.info('Newsletter submitted via Google Forms.')
        } catch (error) {
          // Google is the primary backend; use Netlify Forms if it fails.
          console.warn('Google newsletter submission failed; falling back to Netlify Forms.', error)
          await postToNetlify(email, trap)
          console.info('Newsletter submitted via Netlify Forms fallback.')
        }
      } else {
        await postToNetlify(email, trap)
        console.info('Newsletter submitted via Netlify Forms (Google Forms not configured).')
      }
      setStatus('success')
      setEmail('')
    } catch {
      setStatus('error')
    }
  }

  const message =
    status === 'success'
      ? 'Thanks for subscribing.'
      : status === 'error'
        ? 'Something went wrong. Please try again.'
        : ''

  return (
    <div className={variant === 'footer' ? '' : 'w-full'}>
      <form
        className={variant === 'footer' ? 'flex items-stretch' : 'flex flex-col sm:flex-row gap-sm justify-center'}
        onSubmit={handleSubmit}
      >
        <input
          className="absolute -left-2499.75 h-0 w-0 opacity-0"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={trap}
          onChange={(e) => setTrap(e.target.value)}
        />
        <input
          className={
            variant === 'footer'
              ? 'w-full rounded-l-full border border-white/15 bg-white/10 px-md py-3 font-body-sm text-white outline-none transition-colors placeholder:text-white/40 focus:border-secondary-fixed/60 focus:bg-white/15'
              : 'field flex-1 rounded-full px-md py-3.5'
          }
          name="email"
          placeholder={variant === 'footer' ? 'Email address' : 'Enter your email'}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (status !== 'idle') setStatus('idle')
          }}
          required
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className={
            variant === 'footer'
              ? 'flex items-center justify-center rounded-r-full bg-secondary-fixed px-md py-3 text-primary transition-colors hover:bg-secondary-fixed-dim disabled:opacity-60'
              : 'btn btn-primary shrink-0 px-lg py-3.5'
          }
        >
          {status === 'sending' ? (
            'Sending...'
          ) : variant === 'footer' ? (
            <span className="material-symbols-outlined">send</span>
          ) : (
            'Subscribe'
          )}
        </button>
      </form>
      {message && (
        <p
          aria-live="polite"
          className={
            variant === 'footer'
              ? 'mt-xs font-body-sm text-body-sm text-on-primary/70'
              : 'mt-sm text-center font-body-sm text-body-sm text-on-surface-variant'
          }
        >
          {message}
        </p>
      )}
    </div>
  )
}
