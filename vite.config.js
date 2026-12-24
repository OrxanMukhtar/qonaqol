import {defineConfig,loadEnv} from 'vite';
import catalog from './api/catalog.js';
import quote from './api/quote.js';
import listings from './api/listings.js';
export default defineConfig(({mode})=>{Object.assign(process.env,loadEnv(mode,process.cwd(),''));return {build:{rollupOptions:{output:{manualChunks:{leaflet:['leaflet','react-leaflet'],supabase:['@supabase/supabase-js']}}}},plugins:[{name:'local-api',configureServer(server){
  for(const [path,handler] of [['/api/catalog',catalog],['/api/quote',quote],['/api/listings',listings]]) server.middlewares.use(path,(req,res,next)=>{
    if(req.method==='POST'&&!req.body){let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{try{req.body=JSON.parse(body||'{}')}catch{req.body={}};run()});return}
    run();
    function run(){
    req.query=Object.fromEntries(new URL(req.url,'http://localhost').searchParams);
    res.status=code=>{res.statusCode=code;return res};
    res.json=body=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
    handler(req,res,next);
    }
  });
}}]}});
