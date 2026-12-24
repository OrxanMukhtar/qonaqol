import {listHomes} from '../lib/catalog.js';
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Metod dəstəklənmir'});
  try{const items=await listHomes();res.setHeader('Cache-Control','no-store');return res.status(200).json({items,demo:!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY});}
  catch(error){console.error('Catalog API failed',error?.code||error?.name||'UnknownError',error?.message||'No details');return res.status(503).json({error:'Elanlar hazırda yüklənmir'});}
}
