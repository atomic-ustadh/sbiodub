/**
 * Site-wide footer rendered by `SiteLayout`.
 * - Shows contact/address/phone, social + mail links, quick/legal navigation,
 *   and the newsletter `SubscribeForm` (footer variant). Hidden in print.
 * - Content comes from `src/content/footer.json` (Pages CMS); social icons are
 *   code-owned and selected by each link's `platform` value.
 */
import { Link } from 'react-router-dom'
import SubscribeForm from './SubscribeForm'
import { facebook, instagram, twitter, whatsapp } from '../assets'
import { footerPage, type SocialPlatform } from '../lib/content'

const SOCIAL_ICONS: Record<SocialPlatform, string> = {
  facebook,
  instagram,
  twitter,
  whatsapp,
}

function FooterLink({ to, label }: { to: string; label: string }) {
  const className = 'transition-colors hover:text-secondary-fixed'
  if (/^https?:\/\//i.test(to)) {
    return (
      <a
        href={to}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
      >
        {label}
      </a>
    )
  }
  if (to.startsWith('mailto:')) {
    return (
      <a href={to} className={className}>
        {label}
      </a>
    )
  }
  return (
    <Link to={to} className={className}>
      {label}
    </Link>
  )
}

export default function Footer() {
  const { contact, socials, linkGroups, newsletter, copyright } = footerPage

  return (
    <footer className="relative mt-auto overflow-hidden bg-primary text-on-primary print:hidden">
      <div className="absolute inset-0 geometric-pattern opacity-[0.08]" />
      <div className="absolute inset-x-0 top-0 h-px bg-linear-to-r from-transparent via-secondary-fixed/70 to-transparent" />
      <div className="relative z-10 mx-auto grid max-w-container-max grid-cols-1 gap-xl px-gutter py-xl md:grid-cols-2 lg:grid-cols-[1.35fr_0.8fr_0.8fr_1.35fr]">
        <div className="space-y-md">
          <div className="flex items-center gap-sm">
            <span className="h-6 w-1 rounded-full bg-secondary-fixed" />
            <h2 className="font-headline-sm text-headline-sm text-secondary-fixed">{contact.heading}</h2>
          </div>
          <p className="max-w-80 font-body-sm text-body-sm leading-relaxed text-on-primary/75">
            {contact.address}
          </p>
          <div className="flex gap-sm">
            {socials.map(({ platform, href, label }) => (
              <a
                key={platform}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-all duration-300 hover:-translate-y-0.5 hover:border-secondary-fixed/50 hover:bg-white/10"
              >
                <img src={SOCIAL_ICONS[platform]} alt="" className="h-4 w-4 opacity-80" />
              </a>
            ))}
            <a
              href={`mailto:${contact.email}`}
              aria-label="Email"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-all duration-300 hover:-translate-y-0.5 hover:border-secondary-fixed/50 hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-[18px] text-on-primary/80">
                mail
              </span>
            </a>
          </div>
          <p className="font-body-sm text-body-sm text-on-primary/75">
            {contact.phoneNumbers}
          </p>
        </div>

        {linkGroups.map((group) => (
          <div key={group.heading}>
            <h3 className="mb-md font-label-md text-label-md uppercase text-secondary-fixed/90">{group.heading}</h3>
            <ul className="space-y-sm font-body-sm text-body-sm text-on-primary/75">
              {group.links.map((link) => (
                <li key={`${link.to}-${link.label}`}>
                  <FooterLink to={link.to} label={link.label} />
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h3 className="mb-md font-label-md text-label-md uppercase text-secondary-fixed/90">{newsletter.heading}</h3>
          <p className="mb-md font-body-sm text-body-sm text-on-primary/75">
            {newsletter.description}
          </p>
          <SubscribeForm variant="footer" />
        </div>
      </div>
      <div className="relative z-10 border-t border-white/10 px-gutter py-md text-center font-body-sm text-body-sm text-on-primary/55">
        {copyright} &copy; {new Date().getFullYear()}. All rights reserved.
      </div>
    </footer>
  )
}
