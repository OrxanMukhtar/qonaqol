// Browser-local demo data. This store does not provide accounts across devices.
const empty=()=>({profiles:[],homes:[],stays:[],reviews:[],activeProfile:null});
function db(){return new Promise((resolve,reject)=>{const r=indexedDB.open('qonaqol-workspace',1);r.onupgradeneeded=()=>r.result.createObjectStore('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
export async function readState(){const d=await db();return new Promise((resolve,reject)=>{const r=d.transaction('state').objectStore('state').get('demo');r.onsuccess=()=>{d.close();resolve(r.result||empty())};r.onerror=()=>{d.close();reject(r.error)}})}
export async function writeState(value){const d=await db();return new Promise((resolve,reject)=>{const t=d.transaction('state','readwrite');t.objectStore('state').put(value,'demo');t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)}})}
export const newId=()=>globalThis.crypto?.randomUUID?.()||String(Date.now())+'-'+Math.random().toString(36).slice(2);
export const ratingFor=(reviews,id)=>{const a=reviews.filter(r=>r.homeId===id);return {count:a.length,average:a.length?Math.round(a.reduce((n,r)=>n+r.rating,0)/a.length*10)/10:0}};
