export class ApiError extends Error {constructor(status,message){super(message);this.status=status;}}
export const fail=(status,message)=>{throw new ApiError(status,message);};
export const wrap=fn=>(req,res,next)=>Promise.resolve().then(()=>fn(req,res)).catch(next);
export function errors(err,req,res,next){
 if(res.headersSent)return next(err);
 const code=err.code||err.errorCode;
 let status=err.status||500,message=err.message,publicCode;
 if(['P2002','P2003','P2014','P2034'].includes(code)){status=409;message='Конфликт данных: запись уже существует, используется или изменяется.';}
 if(code==='P2025'){status=404;message='Запись не найдена';}
 if(err.type==='entity.parse.failed'){status=400;message='Некорректный JSON';}
 if(err.type==='entity.too.large'){status=413;message='Файл слишком большой. Выберите изображение меньшего размера.';}
 if(['P2021','P2022'].includes(code)){status=503;publicCode='DB_SCHEMA';message='База данных требует обновления. Закройте сервер и выполните npm run db:migrate.';}
 if(['P1000','P1001','P1002','P1017','P2024'].includes(code)){status=503;publicCode='DB_CONNECTION';message='PostgreSQL недоступен. Проверьте службу базы данных и настройки .env.';}
 if(status>=500){console.error('[API]',req.method,req.path,code||err.name,err);if(!publicCode){message='Внутренняя ошибка сервера. Проверьте окно запуска ParkFlow.';publicCode='SERVER_ERROR';}}
 res.status(status).json({error:{status,message,...(publicCode?{code:publicCode}:{})}});
}
