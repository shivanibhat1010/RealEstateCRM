/** Normalize API / list values for phone & email recipient fields. */

function asTrimmedString(v) {
  if (v === undefined || v === null) return '';
  const s = String(v).trim();
  return s;
}

export function getContactPhoneForRecipient(contact) {
  if (!contact) return '';
  return (
    asTrimmedString(contact.phoneNumber) ||
    asTrimmedString(contact.mobileNumber)
  );
}

export function getLeadPhoneForRecipient(lead) {
  if (!lead) return '';
  return (
    asTrimmedString(lead.leadPhone) ||
    asTrimmedString(lead.leadPhoneNumber) ||
    asTrimmedString(lead.phone)
  );
}

export function getContactEmailForRecipient(contact) {
  if (!contact) return '';
  return asTrimmedString(contact.email);
}

export function getLeadEmailForRecipient(lead) {
  if (!lead) return '';
  return asTrimmedString(lead.leadEmail) || asTrimmedString(lead.email);
}
