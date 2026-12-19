import { useEffect, useRef, useState } from 'react';
import {
  CONTACT_EMAIL,
  EMAIL_URL,
  GITHUB_URL,
  GMAIL_COMPOSE_URL,
  INSTAGRAM_URL,
  LINKEDIN_URL,
  isConfiguredExternalUrl,
  isConfiguredMailtoUrl,
} from '../../config/socialLinks';
import './SocialLinks.css';

function GitHubIcon() {
  return (
    <svg
      className="hero-socials__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
      <path d="M9 18c-4.51 2-5-2-7-2" />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg
      className="hero-socials__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg
      className="hero-socials__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function EmailIcon() {
  return (
    <svg
      className="hero-socials__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

/**
 * Reusable Phase 6 SocialLinks component.
 * Displays minimal GitHub, LinkedIn, Instagram, and Email icons beneath the
 * hero intro actions using configured URLs.
 */
export function SocialLinks({
  githubUrl = GITHUB_URL,
  linkedinUrl = LINKEDIN_URL,
  instagramUrl = INSTAGRAM_URL,
  emailUrl = EMAIL_URL,
  className = '',
}) {
  const [emailFeedback, setEmailFeedback] = useState(false);
  const hideTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const items = [
    {
      name: 'GitHub',
      href: githubUrl,
      icon: <GitHubIcon />,
      label: 'Visit GitHub profile',
      isMailto: false,
    },
    {
      name: 'LinkedIn',
      href: linkedinUrl,
      icon: <LinkedInIcon />,
      label: 'Visit LinkedIn profile',
      isMailto: false,
    },
    {
      name: 'Instagram',
      href: instagramUrl,
      icon: <InstagramIcon />,
      label: 'Visit Instagram profile',
      isMailto: false,
    },
    {
      name: 'Email',
      href: emailUrl,
      icon: <EmailIcon />,
      label: `Email ${CONTACT_EMAIL}`,
      isMailto: true,
    },
  ];

  const copyEmailFallback = async () => {
    try {
      await navigator.clipboard?.writeText(CONTACT_EMAIL);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = CONTACT_EMAIL;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
  };

  const handleLinkClick = (event, href, isMailto) => {
    const isValid = isMailto
      ? isConfiguredMailtoUrl(href)
      : isConfiguredExternalUrl(href);

    if (!isValid) {
      event.preventDefault();
      return;
    }

    if (isMailto) {
      copyEmailFallback();
      setEmailFeedback(true);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => setEmailFeedback(false), 4500);
    }
  };

  return (
    <div className={`hero-socials-wrap ${className}`.trim()}>
      <nav
        className="hero-socials"
        aria-label="Social media and contact links"
      >
        {items.map(({ name, href, icon, label, isMailto }) => (
          <a
            key={name}
            href={href}
            target={isMailto ? '_top' : '_blank'}
            rel={isMailto ? undefined : 'noopener noreferrer'}
            className="hero-socials__link"
            aria-label={label}
            title={isMailto ? `Copy or email ${CONTACT_EMAIL}` : name}
            onClick={(e) => handleLinkClick(e, href, isMailto)}
          >
            {icon}
          </a>
        ))}
      </nav>

      {emailFeedback && (
        <div className="hero-socials__toast" role="status" aria-live="polite">
          <span>Copied {CONTACT_EMAIL}</span>
          <span aria-hidden="true">·</span>
          <a
            href={GMAIL_COMPOSE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hero-socials__toast-link"
          >
            Open Gmail ↗
          </a>
        </div>
      )}
    </div>
  );
}

export default SocialLinks;
