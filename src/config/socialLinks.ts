/**
 * Social profile URL configuration placeholders.
 * Replace each placeholder string below with your actual profile URL.
 */
export const GITHUB_URL = 'https://github.com/Ankan0503';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/ankan-giri-71a34935a/';
export const INSTAGRAM_URL = 'https://www.instagram.com/_xquisite_xplorer/';

export function isConfiguredExternalUrl(url: string): boolean {
  return /^https?:\/\//i.test(url.trim());
}
