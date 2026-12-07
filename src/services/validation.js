import {fail} from '../middleware/errors.js';
export const id=v=>{if(!/^[1-9]\d*$/.test(String(v))||!Number.isSafeInteger(Number(v))||Number(v)>2147483647)fail(400,'Некорректный ID');return Number(v);};
export function text(v,name,min=1,max=100){if(typeof v!=='string'||v.trim().length<min||v.trim().length>max)fail(400,`Некорректное поле ${name}`);return v.trim();}
export function email(v){v=text(v,'email',3,254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))fail(400,'Некорректный email');return v;}
export function password(v){if(typeof v!=='string'||v.length<8||v.length>128)fail(400,'Пароль: от 8 до 128 символов');return v;}
export function fields(body,allowed){if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(k=>!allowed.includes(k)))fail(400,'Недопустимые поля запроса');return body;}
export function period(a,b){if(typeof a!=='string'||typeof b!=='string'||![a,b].every(x=>/^\d{4}-\d\d-\d\dT.*(?:Z|[+-]\d\d:\d\d)$/.test(x)))fail(400,'Укажите дату ISO 8601 с часовым поясом');const startTime=new Date(a),endTime=new Date(b);if(!Number.isFinite(+startTime)||!Number.isFinite(+endTime)||endTime<=startTime)fail(400,'Некорректный период');return {startTime,endTime};}
export function spaceData(b,patch=false){fields(b,['number','zone','type','enabled']);const d={};for(const k of ['number','zone'])if(!patch||k in b)d[k]=text(b[k],k,1,24).toUpperCase();if('type'in b){if(!['STANDARD','EV','ACCESSIBLE'].includes(b.type))fail(400,'Неизвестный тип места');d.type=b.type;}if('enabled'in b){if(typeof b.enabled!=='boolean')fail(400,'enabled должен быть boolean');d.enabled=b.enabled;}if(patch&&!Object.keys(d).length)fail(400,'Нет изменений');return d;}
export function vehicleData(b,patch=false){fields(b,['plateNumber','brand','model','photo']);const d={};for(const k of ['plateNumber','brand','model'])if(!patch||k in b)d[k]=text(b[k],k,1,50);if('photo'in b)d.photo=vehiclePhotoData(b.photo);if(d.plateNumber)d.plateNumber=d.plateNumber.toUpperCase().replace(/\s+/g,'');if(patch&&!Object.keys(d).length)fail(400,'Нет изменений');return d;}
export function avatarData(v){
 if(v===null)return null;
 if(typeof v!=='string'||v.length>280000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))fail(400,'Аватар должен быть JPEG до 200 КБ');
 const bytes=Buffer.from(v.split(',')[1],'base64');
 if(bytes.length<4||bytes.length>204800||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)fail(400,'Некорректное изображение');
 return v;
}
export function reviewData(b){fields(b,['rating','comment']);if(!Number.isInteger(b.rating)||b.rating<1||b.rating>5)fail(400,'Оценка от 1 до 5');return {rating:b.rating,comment:text(b.comment,'отзыв',3,1000)};}

export function vehiclePhotoData(v){
 if(v===null)return null;
 if(typeof v!=='string'||v.length>410000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(v))fail(400,'Фото автомобиля должно быть JPEG до 300 КБ после сжатия');
 const bytes=Buffer.from(v.split(',')[1],'base64');
 if(bytes.length<4||bytes.length>307200||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes.at(-2)!==255||bytes.at(-1)!==217)fail(400,'Некорректное фото автомобиля');
 return v;
}
