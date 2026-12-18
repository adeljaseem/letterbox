// Usage: npm run hash-password -- "your long password"
// Prints a value for ADMIN_PASSWORD_HASH. The password itself is never stored.
import { randomBytes, scryptSync } from 'node:crypto';

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Please pass a password of at least 12 characters:  npm run hash-password -- "my long secret phrase"');
  process.exit(1);
}
const salt = randomBytes(16);
const hash = scryptSync(pw, salt, 32, { N: 16384, r: 8, p: 1 });
console.log(`scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`);
