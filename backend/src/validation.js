export function text(value, maxLength) {
  const clean = typeof value === 'string' ? value.trim() : '';
  return clean && clean.length <= maxLength ? clean : null;
}

export function positiveId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function campusEmail(value) {
  const email = text(value, 255)?.toLowerCase();
  return email && /^[^\s@]+@(?:student\.)?uisi\.ac\.id$/.test(email) ? email : null;
}

export function studentEmail(value) {
  const email = text(value, 255)?.toLowerCase();
  return email && /^[^\s@]+@student\.uisi\.ac\.id$/.test(email) ? email : null;
}
