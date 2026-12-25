import {supabaseServer} from '../lib/catalog.js';

const reply=(res,status,body)=>{res.setHeader('Cache-Control','no-store');return res.status(status).json(body)};
function tokenFrom(req){const value=req.headers?.authorization||'';return value.startsWith('Bearer ')?value.slice(7):''}
async function moderator(req){
  const token=tokenFrom(req);
  if(!token||!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return null;
  const db=supabaseServer(token),{data,error}=await db.auth.getUser(token);
  const user=data?.user;
  if(error||!user?.email_confirmed_at)return null;
  const {data:member,error:membershipError}=await db.from('catalog_moderators').select('user_id').eq('user_id',user.id).maybeSingle();
  if(membershipError||!member)return null;
  return {db,user};
}
export default async function handler(req,res){
  if(!['GET','POST','DELETE'].includes(req.method))return reply(res,405,{error:'Metod dəstəklənmir'});
  try{
    const auth=await moderator(req);
    if(!auth)return reply(res,403,{error:'Bu bölmə yalnız səlahiyyətli moderator üçündür.'});
    if(req.method==='GET'){
      let query=auth.db.from('catalog_listings').select('id,owner_id,status,created_at,document').order('created_at',{ascending:true});
      if(req.query?.all!=='1')query=query.eq('status','pending');
      const {data,error}=await query;
      if(error)throw error;
      return reply(res,200,{items:(data||[]).map(row=>({...row.document,id:row.id,owner_id:row.owner_id,status:row.status,created_at:row.created_at}))});
    }
    if(req.method==='DELETE'){
      const id=String(req.body?.id||'');if(!id)return reply(res,400,{error:'Elan seçilməyib'});
      const {data,error}=await auth.db.from('catalog_listings').delete().eq('id',id).select('id').maybeSingle();
      if(error)throw error;if(!data)return reply(res,404,{error:'Elan tapılmadı'});return reply(res,200,{ok:true});
    }
    const {id,status,note=''}=req.body||{};
    if(typeof id!=='string'||!['approved','rejected'].includes(status)||typeof note!=='string'||note.length>1000)return reply(res,400,{error:'Qərar məlumatları düzgün deyil.'});
    const {data,error}=await auth.db.from('catalog_listings').update({status,review_note:status==='rejected'?note.trim():null}).eq('id',id).eq('status','pending').select('id').maybeSingle();
    if(error)throw error;
    if(!data)return reply(res,404,{error:'Gözləmədə olan elan tapılmadı.'});
    return reply(res,200,{id,status,message:status==='approved'?'Elan təsdiqləndi.':'Elan düzəliş üçün geri qaytarıldı.'});
  }catch(error){
    console.error('Moderation API failed',error?.code||error?.name||'UnknownError',error?.message||'No details');
    return reply(res,503,{error:'Moderasiya sorğusu hazırda yerinə yetirilmir.'});
  }
}
