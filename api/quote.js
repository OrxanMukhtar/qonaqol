import {listHomes,quoteStay} from '../lib/catalog.js';
export default async function handler(req,res){
  if(req.method!=='GET') return res.status(405).json({error:'Metod dəstəklənmir'});
  try{
    const home=(await listHomes()).find(x=>String(x.id)===String(req.query.id));
    if(!home) return res.status(404).json({error:'Elan tapılmadı'});
    const quote=quoteStay(home,req.query.from,req.query.to);
    res.setHeader('Cache-Control','no-store');return res.status(200).json(quote);
  }catch(e){return res.status(e instanceof RangeError?400:503).json({error:e instanceof RangeError?e.message:'Qiymət hesablanmadı'});}
}
