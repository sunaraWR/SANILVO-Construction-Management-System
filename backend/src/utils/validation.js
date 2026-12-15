const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function trimMax(value, max) {
  if (value == null) return '';
  return String(value).trim().slice(0, max);
}

function isValidEmail(email) {
  return EMAIL_RE.test(String(email || '').trim());
}

/** Staff / internal accounts must use the organisation domain. */
const SANILVO_ORG_DOMAIN = '@sanilvo.lk';

function isSanilvoOrgEmail(email) {
  const value = String(email || '').trim().toLowerCase();
  return isValidEmail(value) && value.endsWith(SANILVO_ORG_DOMAIN);
}

function requireSanilvoOrgEmail(email) {
  if (!isSanilvoOrgEmail(email)) {
    return { error: 'Use your Sanilvo organisation email (@sanilvo.lk)' };
  }
  return { email: String(email).trim().toLowerCase() };
}

function validateInquiryPayload(body) {
  const client_name = trimMax(body.client_name, 255);
  const email = trimMax(body.email, 255);
  const phone = trimMax(body.phone, 50);
  const location = trimMax(body.location, 255);
  const discipline = trimMax(body.discipline, 100);
  const discipline_custom = trimMax(body.discipline_custom, 255);
  const scope = trimMax(body.scope, 5000);
  const budget_bracket = body.budget_bracket;

  if (!client_name || !email || !phone || !location || !discipline || !scope || !budget_bracket) {
    return { error: 'All fields are required' };
  }
  if (!isValidEmail(email)) {
    return { error: 'Enter a valid email address' };
  }
  const allowedDisciplines = ['custom_build', 'renovation', 'landscaping', 'luxury_pool', 'other'];
  if (!allowedDisciplines.includes(discipline)) {
    return { error: 'Invalid discipline' };
  }
  if (discipline === 'other' && !discipline_custom) {
    return { error: 'Please specify your building discipline' };
  }
  const allowedBudgets = ['under_5m', '5m_15m', '15m_30m', 'over_30m'];
  if (!allowedBudgets.includes(budget_bracket)) {
    return { error: 'Invalid budget bracket' };
  }

  const storedDiscipline = discipline === 'other' ? 'custom_build' : discipline;

  return {
    data: {
      client_name,
      email,
      phone,
      location,
      discipline: storedDiscipline,
      discipline_custom: discipline === 'other' ? discipline_custom : null,
      scope,
      budget_bracket,
    },
  };
}

function validateContactPayload(body) {
  const name = trimMax(body.name, 255);
  const email = trimMax(body.email, 255);
  const message = trimMax(body.message, 5000);

  if (!name || !email || !message) {
    return { error: 'Name, email, and message are required' };
  }
  if (!isValidEmail(email)) {
    return { error: 'Enter a valid email address' };
  }

  return { data: { name, email, message } };
}

module.exports = {
  isValidEmail,
  isSanilvoOrgEmail,
  requireSanilvoOrgEmail,
  SANILVO_ORG_DOMAIN,
  trimMax,
  validateInquiryPayload,
  validateContactPayload,
};
