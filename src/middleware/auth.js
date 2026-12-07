import jwt from 'jsonwebtoken';
import {db} from '../config/db.js';
import {secret} from '../config/env.js';
import {fail,wrap} from './errors.js';
export const publicUser={id:true,email:true,name:true,role:true,createdAt:true,avatar:true};
export function token(user){return jwt.sign({},secret(),{algorithm:'HS256',subject:String(user.id),expiresIn:'2h',issuer:'parkflow',audience:'parkflow-web'});}
export async function authenticate(req,res,next){try{const header=req.get('authorization')||'';if(!header.startsWith('Bearer '))fail(401,'Требуется JWT');let p;try{p=jwt.verify(header.slice(7),secret(),{algorithms:['HS256'],issuer:'parkflow',audience:'parkflow-web'});}catch{fail(401,'Недействительный или истёкший JWT');}const uid=Number(p.sub);if(!Number.isSafeInteger(uid)||uid<1)fail(401,'Недействительный JWT');req.user=await db.user.findUnique({where:{id:uid},select:publicUser});if(!req.user)fail(401,'Пользователь не найден');next();}catch(e){next(e);}}
export const requireRole=role=>(req,res,next)=>req.user?.role===role?next():next(Object.assign(new Error('Недостаточно прав'),{status:403}));
export const requireAuth=authenticate;
