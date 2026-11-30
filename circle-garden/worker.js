import { DurableObject } from 'cloudflare:workers';
const json = (data, status = 200) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' } });
const digest = async value => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)))].map(x => x.toString(16).padStart(2, '0')).join('');
export class Garden extends DurableObject {
 constructor(ctx, env) {
  super(ctx, env); this.sql = ctx.storage.sql;
  this.sql.exec('CREATE TABLE IF NOT EXISTS flowers(id TEXT PRIMARY KEY, token TEXT NOT NULL, name TEXT NOT NULL, gift TEXT NOT NULL, seed TEXT NOT NULL, growth INTEGER NOT NULL, created INTEGER NOT NULL)');
 }
 async fetch(request) {
  try {
   if (request.method === 'GET') return json(this.sql.exec('SELECT id,name,gift,seed,growth FROM flowers ORDER BY created DESC LIMIT 500').toArray());
   const raw = await request.text(); if (raw.length > 12000) return json({error:'too large'}, 413);
   const data = JSON.parse(raw);
   if (request.method === 'DELETE') {
    if (typeof data.id !== 'string' || typeof data.token !== 'string') return json({error:'invalid'},400);
    this.sql.exec('DELETE FROM flowers WHERE id=? AND token=?', data.id, await digest(data.token));
    return json({ok:true});
   }
   if (request.method !== 'POST') return json({error:'method'},405);
   const clean = (value, limit) => typeof value === 'string' ? value.trim().slice(0,limit) : '';
   const name = clean(data.name,40), gift=clean(data.gift,500), seed=clean(data.seed,180);
   if (!name || !gift) return json({error:'missing'},400);
   const growth = Math.max(1,Math.min(10,Math.round(Number(data.growth)||1)));
   let id, token, hashed;
   if (data.previous) {
    id=clean(data.previous.id,60);token=clean(data.previous.token,100);hashed=await digest(token);
    const row=this.sql.exec('SELECT token FROM flowers WHERE id=?',id).toArray()[0];
    if (!row || row.token!==hashed) return json({error:'not authorized'},403);
    this.sql.exec('UPDATE flowers SET name=?,gift=?,seed=?,growth=? WHERE id=?',name,gift,seed,growth,id);
   } else {
    const count=this.sql.exec('SELECT COUNT(*) AS count FROM flowers').toArray()[0].count;
    if (count>=500) return json({error:'garden full'},429);
    id=crypto.randomUUID();token=crypto.randomUUID();hashed=await digest(token);
    this.sql.exec('INSERT INTO flowers VALUES(?,?,?,?,?,?,?)',id,hashed,name,gift,seed,growth,Date.now());
   }
   return json({id,token});
  } catch { return json({error:'invalid request'},400); }
 }
}
export default {
 async fetch(request, env) {
  const url=new URL(request.url);
  if (url.pathname==='/api/flowers') {
   if (!['GET','POST','DELETE'].includes(request.method)) return json({error:'method'},405);
   const origin=request.headers.get('Origin');
   if (origin && origin!==url.origin) return json({error:'origin'},403);
   const room=url.searchParams.get('room');
   const key=room && /^qa-[a-zA-Z0-9-]{1,60}$/.test(room) ? room : 'community';
   return env.GARDEN.get(env.GARDEN.idFromName(key)).fetch(request);
  }
  if (url.pathname.startsWith('/api/')) return json({error:'not found'},404);
  return env.ASSETS.fetch(request);
 }
};
