/** Staff / internal accounts must use the organisation domain. */
export const SANILVO_ORG_DOMAIN = '@sanilvo.lk';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}

export function isSanilvoOrgEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  return isValidEmail(value) && value.endsWith(SANILVO_ORG_DOMAIN);
}

export function sanilvoOrgEmailError(email) {
  if (!isSanilvoOrgEmail(email)) {
    return 'Use your Sanilvo organisation email (@sanilvo.lk)';
  }
  return null;
}
