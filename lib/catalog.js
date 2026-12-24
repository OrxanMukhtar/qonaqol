import {readFile} from 'node:fs/promises';
import {createClient} from '@supabase/supabase-js';

export function supabaseServer(token){
  const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_ANON_KEY;
  if(!url||!key)throw new Error('Supabase is not configured');
  return createClient(url,key,{global:token?{headers:{Authorization:`Bearer ${token}`}}:{},auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});
}
export async function listHomes(){
  const examples=JSON.parse(await readFile(new URL('../data/listings.json',import.meta.url),'utf8'));
  if(!process.env.SUPABASE_URL||!process.env.SUPABASE_ANON_KEY)return examples;
  const {data,error}=await supabaseServer().from('catalog_listings').select('document').eq('status','approved').order('created_at',{ascending:false});
  if(error)throw error;
  const byId=new Map(examples.map(item=>[String(item.id),item]));
  for(const row of data||[])byId.set(String(row.document.id),row.document);
  return [...byId.values()];
}
export function nightlyPrice(home,date){
  const day=new Date(date+'T12:00:00Z').getUTCDay();
  return Number(home.customPrices?.[date] ?? ([0,5,6].includes(day)?home.weekendPrice:home.basePrice) ?? home.price ?? 0);
}
export function quoteStay(home,from,to){
  const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
  if(!valid(from)||!valid(to)) throw new RangeError('Tarixlər düzgün deyil');
  const start=Date.parse(from),end=Date.parse(to),count=(end-start)/86400000;
  if(count<1||count>90) throw new RangeError('Müddət 1–90 gecə olmalıdır');
  const days=Array.from({length:count},(_,i)=>{const date=new Date(start+i*86400000).toISOString().slice(0,10);return {date,price:nightlyPrice(home,date),booked:(home.bookedDates||[]).includes(date)}});
  return {days,total:days.reduce((a,d)=>a+d.price,0),available:!days.some(d=>d.booked)};
}
