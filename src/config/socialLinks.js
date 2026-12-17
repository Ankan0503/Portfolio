/**
 * Social profile URL configuration.
 */
export const GITHUB_URL = 'https://github.com/Ankan0503';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ankan-giri-71a34935a/';
export const INSTAGRAM_URL = 'https://www.instagram.com/_xquisite_xplorer/';

export function isConfiguredExternalUrl(url) {
  return /^https?:\/\//i.test(url.trim());
}
