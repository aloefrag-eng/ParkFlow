import express from 'express';
import helmet from 'helmet';
import {fileURLToPath} from 'node:url';
import routes from './routes/index.js';
import {errors} from './middleware/errors.js';
export const app=express();app.disable('x-powered-by');if(process.env.RENDER==='true')app.set('trust proxy',1);app.use(helmet({contentSecurityPolicy:{directives:{upgradeInsecureRequests:null,styleSrcAttr:["'unsafe-inline'"]}}}));app.use(express.json({limit:'512kb'}));app.use('/api',routes);app.use('/api',(req,res)=>res.status(404).json({error:{status:404,message:'Маршрут не найден'}}));app.use(express.static(fileURLToPath(new URL('../public',import.meta.url))));app.use(errors);
