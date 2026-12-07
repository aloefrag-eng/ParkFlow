import {secret} from './config/env.js';
import {db} from './config/db.js';
import {app} from './app.js';
try{secret();await db.$connect();await Promise.all([db.user.findFirst({select:{avatar:true}}),db.vehicle.findFirst({select:{photo:true}}),db.review.count(),db.supportTicket.count(),db.supportMessage.count(),db.parkingSpace.count()]);const server=app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log(`ParkFlow: http://localhost:${process.env.PORT||3000}`));for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>server.close(async()=>{await db.$disconnect();process.exit(0);}));}catch(e){console.error('ParkFlow не запущен. Проверьте PostgreSQL; для обновления схемы выполните npm run db:migrate.',e);await db.$disconnect();process.exit(1);}
