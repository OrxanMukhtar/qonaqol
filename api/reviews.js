import {createHash,randomBytes} from 'node:crypto';
import {supabaseServer} from '../lib/catalog.js';

const json=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body)};
const hash=value=>createHash('sha256').update(value).digest('hex');
async function identity(req){const token=(req.headers?.authorization||'').replace(/^Bearer\s+/,'');if(!token)return null;const db=supabaseServer(token);const {data,error}=await db.auth.getUser(token);return error||!data.user||!data.user.email_confirmed_at?null:{user:data.user,db}}

export default async function handler(req,res){
  if(!['GET','POST'].includes(req.method))return json(res,405,{error:'Metod dəstəklənmir'});
  try{
    if(req.method==='GET'){
      const listingId=String(req.query.listingId||'');if(!listingId)return json(res,400,{error:'Elan seçilməyib'});
      const {data,error}=await supabaseServer().from('catalog_reviews').select('id,rating,body,created_at').eq('listing_id',listingId).order('created_at',{ascending:false});
      if(error)throw error;return json(res,200,{items:data||[]});
    }
    const auth=await identity(req);if(!auth)return json(res,401,{error:'Təsdiqlənmiş hesaba daxil olun'});
    const {user,db}=auth,body=req.body||{};
    if(body.action==='invite'){
      if(user.user_metadata?.role!=='host')return json(res,403,{error:'Rəy kodunu yalnız ev sahibi yarada bilər'});
      const listingId=String(body.listingId||'');const {data:listing,error}=await db.from('catalog_listings').select('id').eq('id',listingId).eq('owner_id',user.id).eq('status','approved').maybeSingle();
      if(error)throw error;if(!listing)return json(res,404,{error:'Təsdiqlənmiş elanınız tapılmadı'});
      const token=randomBytes(24).toString('base64url');const {error:insertError}=await db.from('catalog_review_invites').insert({listing_id:listingId,owner_id:user.id,token_hash:hash(token),expires_at:new Date(Date.now()+30*864e5).toISOString()});
      if(insertError)throw insertError;return json(res,201,{token});
    }
    if(body.action==='submit'){
      if(user.user_metadata?.role==='host')return json(res,403,{error:'Ev sahibi hesabı ilə rəy göndərmək olmaz'});
      const token=String(body.token||'').trim(),rating=Number(body.rating),text=String(body.text||'').trim();
      if(token.length<20||token.length>100||!Number.isInteger(rating)||rating<1||rating>5||text.length<10||text.length>1000)return json(res,400,{error:'Birdəfəlik kodu, 1–5 ulduzu və 10–1000 simvolluq rəyi daxil edin'});
      const {data,error}=await db.rpc('submit_catalog_review',{p_token_hash:hash(token),p_rating:rating,p_body:text});
      if(error){if(error.code==='P0001')return json(res,409,{error:error.message});throw error}
      return json(res,201,{item:{id:data,rating,body:text,created_at:new Date().toISOString()}});
    }
    return json(res,400,{error:'Əməliyyat tanınmadı'});
  }catch(error){console.error('Reviews API failed',error?.code||error?.name||'UnknownError',error?.message||'No details');return json(res,503,{error:'Rəy əməliyyatı hazırda alınmadı. Bir az sonra yenidən yoxlayın.'})}
}
