import {randomUUID} from 'node:crypto';
import {supabaseServer} from '../lib/catalog.js';
import {districts,bakuDistricts,cities} from '../src/options.js';

const json=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body)};
function bearer(req){const value=req.headers?.authorization||'';return value.startsWith('Bearer ')?value.slice(7):''}
async function identity(req){
  const token=bearer(req);if(!token||!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return null;
  const db=supabaseServer(token);
  const {data,error}=await db.auth.getUser(token);
  if(error||!data.user||!data.user.email_confirmed_at)return null;
  return {user:data.user,db};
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
  if(!['GET','POST','PATCH','DELETE'].includes(req.method))return json(res,405,{error:'Metod dəstəklənmir'});
  if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return json(res,503,{error:'Elan qəbulu üçün Supabase hələ qoşulmayıb.'});
  try{
    const auth=await identity(req);if(!auth)return json(res,401,{error:'Davam etmək üçün təsdiqlənmiş hesaba daxil olun.'});
    const {user,db}=auth;
    if(user.user_metadata?.role!=='host')return json(res,403,{error:'Elan göndərmək üçün ev sahibi hesabı tələb olunur.'});
    if(req.method==='GET'){
      const {data,error}=await db.from('catalog_listings').select('id,status,created_at,review_note,document').eq('owner_id',user.id).order('created_at',{ascending:false});
      if(error)throw error;
      return json(res,200,{items:(data||[]).map(row=>({...row.document,id:row.id,status:row.status,created_at:row.created_at,review_note:row.review_note,expires_at:new Date(new Date(row.created_at).getTime()+30*864e5).toISOString()}))});
    }
    const listingId=String(req.body?.id||'');
    if(req.method==='DELETE'){
      if(!listingId)return json(res,400,{error:'Elan seçilməyib'});
      const {data,error}=await db.from('catalog_listings').delete().eq('id',listingId).eq('owner_id',user.id).select('id').maybeSingle();
      if(error)throw error;if(!data)return json(res,404,{error:'Elan tapılmadı'});return json(res,200,{ok:true});
    }
    if(req.method==='PATCH'){
      const {data:existing,error:readError}=await db.from('catalog_listings').select('document,status,created_at').eq('id',listingId).eq('owner_id',user.id).maybeSingle();
      if(readError)throw readError;if(!existing)return json(res,404,{error:'Elan tapılmadı'});
      const issue=validListing(req.body,user);if(issue)return json(res,400,{error:issue});
      const value=req.body, document={...existing.document,title:value.title.trim(),region:value.region,type:value.type,description:value.description.trim(),basePrice:Number(value.basePrice),weekendPrice:Number(value.weekendPrice)||Math.round(Number(value.basePrice)*1.2),guests:Number(value.guests),driveHours:Number(value.driveHours)||0,tags:value.tags,images:value.images,customPrices:value.customPrices||{},bookedDates:Array.isArray(value.bookedDates)?value.bookedDates:[],lat:Number(value.lat),lng:Number(value.lng),updatedAt:new Date().toISOString()};
      const status=existing.status==='rejected'?'pending':existing.status;
      const {error}=await db.from('catalog_listings').update({document,status,review_note:status==='pending'?null:undefined}).eq('id',listingId).eq('owner_id',user.id);if(error)throw error;return json(res,200,{id:listingId,status,message:existing.status==='rejected'?'Düzəliş moderatora yenidən göndərildi.':'Elan məlumatları yeniləndi.'});
    }
    const value=req.body;
    const issue=validListing(value,user);if(issue)return json(res,400,{error:issue});
    const {count,error:countError}=await db.from('catalog_listings').select('id',{count:'exact',head:true}).eq('owner_id',user.id).eq('status','pending');
    if(countError)throw countError;
    if(count>=10)return json(res,429,{error:'Eyni anda ən çox 10 elan yoxlama gözləyə bilər.'});
    const id=randomUUID(),createdAt=new Date().toISOString();
    const document={id,title:value.title.trim(),region:value.region,type:value.type,description:value.description.trim(),basePrice:Number(value.basePrice),weekendPrice:Number(value.weekendPrice)||Math.round(Number(value.basePrice)*1.2),guests:Number(value.guests),driveHours:Number(value.driveHours)||0,tags:value.tags,images:value.images,customPrices:value.customPrices||{},bookedDates:[],lat:Number(value.lat),lng:Number(value.lng),phone:user.user_metadata?.phone||'',ownerId:user.id,createdAt,updatedAt:createdAt};
    const {error}=await db.from('catalog_listings').insert({id,owner_id:user.id,status:'pending',document});
    if(error)throw error;
    return json(res,201,{id,status:'pending',message:'Elan moderator yoxlamasına göndərildi.'});
  }catch(error){console.error('Listing API failed',error?.code||error?.name||'UnknownError',error?.message||'No details');return json(res,503,{error:'Elan hazırda göndərilmədi. Bir az sonra yenidən cəhd edin.'})}
}
