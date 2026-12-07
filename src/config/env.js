import 'dotenv/config';
export function secret(){ const s=process.env.JWT_SECRET; if(!s || s.length<32 || s.startsWith('replace-')) throw new Error('Укажите случайный JWT_SECRET (32+ символов) в .env'); return s; }
