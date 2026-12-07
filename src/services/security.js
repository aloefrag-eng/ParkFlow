import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
const derive=promisify(scrypt); const opts={N:32768,r:8,p:1,maxmem:64*1024*1024};
export async function hashPassword(password){const salt=randomBytes(16).toString('hex');return `${salt}:${(await derive(password,salt,64,opts)).toString('hex')}`;}
export async function verifyPassword(password,stored){const [salt,hash]=stored.split(':');if(!salt||!hash||hash.length!==128)return false;return timingSafeEqual(Buffer.from(hash,'hex'),await derive(password,salt,64,opts));}
