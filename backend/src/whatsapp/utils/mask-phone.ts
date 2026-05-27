export function maskPhone(phone: string): string {
  const visibleDigits = phone.slice(-4);
  const maskedLength = Math.max(phone.length - visibleDigits.length, 0);
  return `${'*'.repeat(maskedLength)}${visibleDigits}`;
}
