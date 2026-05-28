/** API path for listing leads based on the logged-in user's role. */
export function getLeadListPath(user) {
  if (!user) return 'api/lead/';
  if (user.role === 'superAdmin') return 'api/lead/';
  if (user.role === 'agent') return `api/lead/?assignedTo=${user._id}`;
  return `api/lead/?createBy=${user._id}`;
}

/** Label for `<option>` / selects (Lead uses dynamic fields — may lack leadName). */
export function formatLeadSelectLabel(lead) {
  if (!lead) return '';
  const name = lead.leadName != null && String(lead.leadName).trim();
  if (name) return name;
  const email = lead.leadEmail != null && String(lead.leadEmail).trim();
  if (email) return email;
  if (lead._id) return `Lead (${String(lead._id).slice(-6)})`;
  return 'Lead';
}

/** Contact rows may omit firstName/lastName (custom fields only); avoid "undefined undefined". */
export function formatContactSelectLabel(contact) {
  if (!contact) return '';
  const first = contact.firstName != null && String(contact.firstName).trim();
  const last = contact.lastName != null && String(contact.lastName).trim();
  const full = [first, last].filter(Boolean).join(' ').trim();
  if (full) return full;
  const title = contact.title != null && String(contact.title).trim();
  if (title) return title;
  const email = contact.email != null && String(contact.email).trim();
  if (email) return email;
  const company = contact.companyName != null && String(contact.companyName).trim();
  if (company) return company;
  if (contact._id) return `Contact (${String(contact._id).slice(-6)})`;
  return 'Contact';
}
