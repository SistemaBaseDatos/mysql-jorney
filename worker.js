const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store'}});
export default{async fetch(req,env){
const u=new URL(req.url),p=u.pathname,q=u.searchParams,db=env.DB;
if(!p.startsWith('/api/'))return env.ASSETS.fetch(req);
try{
if(p==='/api/groups'){const o={};for(const x of(await db.prepare('SELECT g,n FROM students ORDER BY g,n').all()).results)(o[x.g]=o[x.g]||[]).push(x.n);return J(o)}
if(p==='/api/progress'){const r=await db.prepare('SELECT lesson FROM results WHERE g=? AND n=?').bind(q.get('g'),q.get('n')).all();return J({done:r.results.map(x=>x.lesson)})}
if(p==='/api/result'&&req.method==='POST'){const b=await req.json();
 const ok=await db.prepare('SELECT 1 FROM students WHERE g=? AND n=?').bind(b.g,b.n).first();
 if(!ok||!Number.isInteger(b.lesson)||b.lesson<0||b.lesson>99)return J({e:1},400);
 await db.prepare('INSERT OR IGNORE INTO results VALUES(?,?,?,?,?)').bind(b.g,b.n,b.lesson,Date.now(),Math.min(+b.att||1,99)).run();return J({ok:1})}
if(p.startsWith('/api/t/')){
 if(req.headers.get('x-key')!==env.TEACHER_KEY)return J({e:'clave'},401);
 if(p==='/api/t/results'){const s=(await db.prepare('SELECT g,n FROM students ORDER BY g,n').all()).results,r=(await db.prepare('SELECT g,n,lesson,t,att FROM results').all()).results,o={};
  for(const x of s)(o[x.g]=o[x.g]||[]).push({n:x.n,r:{}});
  for(const x of r){const e=(o[x.g]||[]).find(y=>y.n===x.n);if(e)e.r[x.lesson]={t:x.t,att:x.att}}return J(o)}
 if(p==='/api/t/groups'&&req.method==='PUT'){const b=await req.json();
  await db.batch([db.prepare('DELETE FROM students WHERE g=?').bind(b.g),...b.names.map(n=>db.prepare('INSERT OR IGNORE INTO students VALUES(?,?)').bind(b.g,n))]);return J({ok:1})}
 if(p==='/api/t/reset'&&req.method==='POST'){const b=await req.json();await db.prepare('DELETE FROM results WHERE g=?').bind(b.g).run();return J({ok:1})}}
}catch(e){return J({e:'error'},500)}
return J({e:'no'},404)}}
