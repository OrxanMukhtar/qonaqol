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
  const since=new Date(Date.now()-30*864e5).toISOString();
  const {data,error}=await supabaseServer().from('catalog_listings').select('document').eq('status','approved').gte('created_at',since).order('created_at',{ascending:false});
  if(error)throw error;
  const listings=(data||[]).map(row=>row.document).filter(Boolean);
  const {data:reviews,error:reviewsError}=await supabaseServer().from('catalog_reviews').select('listing_id,rating');
  if(reviewsError&&reviewsError.code!=='42P01')throw reviewsError;
  const totals=new Map();for(const review of reviews||[]){const value=totals.get(review.listing_id)||{sum:0,count:0};value.sum+=Number(review.rating);value.count++;totals.set(review.listing_id,value)}
  return listings.map(home=>{const value=totals.get(String(home.id));return {...home,expiresAt:new Date(new Date(home.createdAt||Date.now()).getTime()+30*864e5).toISOString(),...(value?{rating:Math.round(value.sum/value.count*10)/10,reviewCount:value.count}:{})}});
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
