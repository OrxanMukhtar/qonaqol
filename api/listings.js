import {createClient} from '@supabase/supabase-js';
import {randomUUID} from 'node:crypto';
import {getPool} from '../lib/catalog.js';
import {districts,bakuDistricts,cities} from '../src/options.js';

const json=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body)};
function bearer(req){const value=req.headers?.authorization||'';return value.startsWith('Bearer ')?value.slice(7):''}
async function identity(req){
  const token=bearer(req),url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
  if(!token||!url||!key)return null;
  const auth=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user||!data.user.email_confirmed_at)return null;
  return data.user;
}
function validListing(value,user){
  if(!value||typeof value!=='object')return 'Elan məlumatları düzgün deyil.';
  const textFields=['title','region','type','description'];
  if(textFields.some(key=>typeof value[key]!=='string')||value.title.trim().length<5||value.title.length>120||!value.region.trim()||!value.type.trim()||value.description.length>4000)return 'Elanın adı, bölgəsi, tipi və təsviri düzgün daxil edilməlidir.';
  if(!Number.isFinite(+value.basePrice)||+value.basePrice<1||+value.basePrice>100000||!Number.isInteger(+value.guests)||+value.guests<1||+value.guests>50)return 'Qiymət və qonaq sayı düzgün deyil.';
  if(!Number.isFinite(+value.lat)||!Number.isFinite(+value.lng)||Math.abs(+value.lat)>90||Math.abs(+value.lng)>180)return 'Xəritədə evin yerini seçin.';
  if(!Array.isArray(value.images)||value.images.length<1||value.images.length>12)return '1–12 arası ev şəkli əlavə edin.';
  const prefix=`${process.env.SUPABASE_URL}/storage/v1/object/public/listing-photos/${user.id}/`;
  if(value.images.some(image=>typeof image!=='string'||!image.startsWith(prefix)))return 'Şəkillər hesabınıza aid saxlama qovluğundan yüklənməlidir.';
  if(!Array.isArray(value.tags)||value.tags.length>40)return 'Ev xüsusiyyətlərinin siyahısı düzgün deyil.';
  if(!new Set([...districts,...bakuDistricts,...cities]).has(value.region))return 'Rayon və ya şəhər siyahıdan seçilməlidir.';
  return '';
}
export default async function handler(req,res){
  if(!['GET','POST'].includes(req.method))return json(res,405,{error:'Metod dəstəklənmir'});
  if(!process.env.DATABASE_URL||!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return json(res,503,{error:'Elan qəbulu üçün Supabase və verilənlər bazası hələ qoşulmayıb.'});
  try{
    const user=await identity(req);if(!user)return json(res,401,{error:'Davam etmək üçün təsdiqlənmiş hesaba daxil olun.'});
    if(user.user_metadata?.role!=='host')return json(res,403,{error:'Elan göndərmək üçün ev sahibi hesabı tələb olunur.'});
    const db=getPool();
    if(req.method==='GET'){
      const {rows}=await db.query("SELECT id,status,created_at,review_note,document->>'title' AS title FROM catalog_listings WHERE owner_id=$1 ORDER BY created_at DESC",[user.id]);
      return json(res,200,{items:rows});
    }
    const value=req.body;
    const issue=validListing(value,user);if(issue)return json(res,400,{error:issue});
    const {rows:pending}=await db.query("SELECT count(*)::int AS total FROM catalog_listings WHERE owner_id=$1 AND status='pending'",[user.id]);
    if(pending[0].total>=10)return json(res,429,{error:'Eyni anda ən çox 10 elan yoxlama gözləyə bilər.'});
    const id=randomUUID(),createdAt=new Date().toISOString();
    const document={id,title:value.title.trim(),region:value.region,type:value.type,description:value.description.trim(),basePrice:Number(value.basePrice),weekendPrice:Number(value.weekendPrice)||Math.round(Number(value.basePrice)*1.2),guests:Number(value.guests),driveHours:Number(value.driveHours)||0,tags:value.tags,images:value.images,customPrices:value.customPrices||{},bookedDates:[],lat:Number(value.lat),lng:Number(value.lng),phone:user.user_metadata?.phone||'',ownerId:user.id,createdAt,updatedAt:createdAt};
    await db.query('INSERT INTO catalog_listings(id,owner_id,status,document) VALUES($1,$2,\'pending\',$3::jsonb)',[id,user.id,JSON.stringify(document)]);
    return json(res,201,{id,status:'pending',message:'Elan moderator yoxlamasına göndərildi.'});
  }catch{console.error('Listing API failed');return json(res,503,{error:'Elan hazırda göndərilmədi. Bir az sonra yenidən cəhd edin.'})}
}
