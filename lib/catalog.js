import {readFile} from 'node:fs/promises';
import {Pool} from 'pg';
let pool;
export async function listHomes(){
  if(process.env.DATABASE_URL){
    pool ||= new Pool({connectionString:process.env.DATABASE_URL});
    const result=await pool.query('SELECT document FROM catalog_listings ORDER BY created_at DESC');
    return result.rows.map(row=>row.document);
  }
  return JSON.parse(await readFile(new URL('../data/listings.json',import.meta.url),'utf8'));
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
