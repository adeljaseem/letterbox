// Prints fresh values for SESSION_SECRET and EMAIL_ENCRYPTION_KEY.
import { randomBytes } from 'node:crypto';
console.log(`SESSION_SECRET=${randomBytes(48).toString('base64url')}`);
console.log(`EMAIL_ENCRYPTION_KEY=${randomBytes(32).toString('base64')}`);
