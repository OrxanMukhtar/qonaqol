import {createClient} from '@supabase/supabase-js';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const backendEnabled=Boolean(url&&key);
export const supabase=backendEnabled?createClient(url,key):null;
export const supabasePublicUrl=url||'';

export function profileFromUser(user){
  if(!user)return null;
  const metadata=user.user_metadata||{};
  return {id:user.id,name:metadata.full_name||user.email||'QonaqOl istifadəçisi',phone:metadata.phone||'',role:metadata.role==='host'?'host':'guest',email:user.email,backend:true};
}

export async function submitListing(home){
  const {data:{session}}=await supabase.auth.getSession();
  if(!session)throw new Error('Elan göndərmək üçün hesabınıza daxil olun.');
  const uploaded=[];
  try{
    const images=[];
    for(const [index,dataUrl] of (home.images||[]).entries()){
      if(typeof dataUrl==='string'&&dataUrl.startsWith(`${url}/storage/v1/object/public/listing-photos/`)){images.push(dataUrl);continue}
      const response=await fetch(dataUrl);const blob=await response.blob();
      const path=`${session.user.id}/${crypto.randomUUID()}.jpg`;
      const {error}=await supabase.storage.from('listing-photos').upload(path,blob,{contentType:'image/jpeg',upsert:false});
      if(error)throw new Error(`Şəkil ${index+1} yüklənmədi: ${error.message}`);
      uploaded.push(path);
      images.push(supabase.storage.from('listing-photos').getPublicUrl(path).data.publicUrl);
    }
    const response=await fetch('/api/listings',{method:home.editing?'PATCH':'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`},body:JSON.stringify({...home,images})});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.error||'Elan göndərilmədi.');
    return result;
  }catch(error){
    if(uploaded.length)await supabase.storage.from('listing-photos').remove(uploaded).catch(()=>{});
    throw error;
  }
}
