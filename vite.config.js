import {defineConfig} from 'vite';
import catalog from './api/catalog.js';
import quote from './api/quote.js';
export default defineConfig({plugins:[{name:'local-api',configureServer(server){
  for(const [path,handler] of [['/api/catalog',catalog],['/api/quote',quote]]) server.middlewares.use(path,(req,res)=>{
    req.query=Object.fromEntries(new URL(req.url,'http://localhost').searchParams);
    res.status=code=>{res.statusCode=code;return res};
    res.json=body=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))};
    handler(req,res);
  });
}}]});
