import 'dotenv/config';
import {db} from '../src/config/db.js';
import {hashPassword} from '../src/services/security.js';
try{const email=process.env.ADMIN_EMAIL||'admin@parkflow.local',pw=process.env.ADMIN_PASSWORD;if(!pw||pw.length<8)throw new Error('ADMIN_PASSWORD required');await db.user.upsert({where:{email},update:{},create:{email,name:'Администратор',role:'admin',passwordHash:await hashPassword(pw)}});for(const zone of ['A','B','C'])for(let i=1;i<=8;i++){const number=`${zone}-${String(i).padStart(2,'0')}`;await db.parkingSpace.upsert({where:{number},update:{},create:{number,zone,type:i===8?'ACCESSIBLE':i===7?'EV':'STANDARD'}});}console.log('Созданы администратор и 24 места');}finally{await db.$disconnect();}
