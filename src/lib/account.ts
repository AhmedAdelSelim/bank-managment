export function generateAccountNumber() {
  const ts = Date.now().toString().slice(-8);
  const rand = Math.floor(100000 + Math.random() * 900000).toString();
  return `BA-${ts}-${rand}`;
}