/**
 * Social profile URL configuration.
 */
export const GITHUB_URL = 'https://github.com/Ankan0503';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ankan-giri-71a34935a/';
export const INSTAGRAM_URL = 'https://www.instagram.com/_xquisite_xplorer/';
export const CONTACT_EMAIL = 'ankangiri05@gmail.com';
export const EMAIL_URL = `mailto:${CONTACT_EMAIL}`;
export const GMAIL_COMPOSE_URL = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}`;

export function isConfiguredExternalUrl(url) {
  return /^https?:\/\//i.test(url.trim());
}

export function isConfiguredMailtoUrl(url) {
  return /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+/i.test(url.trim());
}
