const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'content-type':'application/json','cache-control':'no-store',...h}});

/* La Carpeta de recursos (u otra página) pide las notas desde otro sitio: hace falta CORS.
   Solo para /api/carpeta/..., y siempre con la clave docente en el encabezado x-key. */
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'x-key','access-control-allow-methods':'GET, OPTIONS','access-control-max-age':'86400'};

/* Los grupos de lecciones salen de public/index.html (la lista L, en orden: {g:'Grupo',t:'Título',...}),
   así no hay que mantener otra lista acá. Se leen una vez por instancia del Worker. */
let LEC=null;
async function lecciones(env,req){
  if(LEC)return LEC;
  // la página puede servirse como «/» (Cloudflare redirige /index.html → /)
  let html='';for(const ruta of['/','/index.html']){const r=await env.ASSETS.fetch(new Request(new URL(ruta,req.url)));if(r.ok){html=await r.text();if(html.includes("{g:'"))break}}
  const L=[...html.matchAll(/\{g:'([^']+)',t:'([^']+)'/g)].map(m=>({g:m[1],t:m[2]}));
  if(L.length)LEC=L;   // si no se pudo leer, se vuelve a intentar en el próximo pedido
  return L;
}

export default{async fetch(req,env){
const u=new URL(req.url),p=u.pathname,q=u.searchParams,db=env.DB;
if(!p.startsWith('/api/'))return env.ASSETS.fetch(req);
try{
if(p==='/api/groups'){const o={};for(const x of(await db.prepare('SELECT g,n FROM students ORDER BY g,n').all()).results)(o[x.g]=o[x.g]||[]).push(x.n);return J(o)}
if(p==='/api/progress'){const r=await db.prepare('SELECT lesson FROM results WHERE g=? AND n=?').bind(q.get('g'),q.get('n')).all();return J({done:r.results.map(x=>x.lesson)})}
if(p==='/api/result'&&req.method==='POST'){const b=await req.json();
 const n=String(b.n||'').replace(/\s+/g,' ').trim().slice(0,80),g=String(b.g||'').replace(/\s+/g,' ').trim().slice(0,60);
 if(!n||!g||!Number.isInteger(b.lesson)||b.lesson<0||b.lesson>99)return J({e:1},400);
 let ok=await db.prepare('SELECT 1 FROM students WHERE g=? AND n=?').bind(g,n).first();
 // quien llega desde la Carpeta de recursos (con su grupo y nombre en el link) se anota solo
 if(!ok&&b.ext){await db.prepare('INSERT OR IGNORE INTO students VALUES(?,?)').bind(g,n).run();ok=1}
 if(!ok)return J({e:1},400);
 await db.prepare('INSERT OR IGNORE INTO results VALUES(?,?,?,?,?)').bind(g,n,b.lesson,Date.now(),Math.min(+b.att||1,99)).run();return J({ok:1})}

/* Calificaciones para la Carpeta de recursos: una nota sobre 10 por grupo de lecciones.
   Nota = lecciones aprobadas del grupo / lecciones del grupo, llevada a 10 (mínimo 1).
   Quien no aprobó ninguna del grupo no tiene nota (en el informe figura «no entregó»). */
if(p==='/api/carpeta/resultados'){
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
 if(!env.TEACHER_KEY||req.headers.get('x-key')!==env.TEACHER_KEY)return J({e:'clave'},401,CORS);
 const L=await lecciones(env,req),grupos=[];
 L.forEach((l,i)=>{let x=grupos.find(y=>y.titulo===l.g);if(!x){x={id:'u'+(grupos.length+1),titulo:l.g,lec:[]};grupos.push(x)}x.lec.push(i)});
 const r=(await db.prepare('SELECT g,n,lesson,t FROM results').all()).results,por={};
 for(const x of r){const k=x.g+'\u0001'+x.n;(por[k]=por[k]||{grupo:x.g,nombre:x.n,res:{}}).res[x.lesson]=x.t}
 const estudiantes=Object.values(por).map(e=>{const notas={},fechas={};
  grupos.forEach(gr=>{const hechas=gr.lec.filter(i=>e.res[i]!=null);if(!hechas.length)return;
   notas[gr.id]=Math.max(1,Math.min(10,Math.round(10*hechas.length/gr.lec.length)));fechas[gr.id]=Math.max(...hechas.map(i=>e.res[i]))});
  return{grupo:e.grupo,nombre:e.nombre,notas,fechas}});
 return J({herramienta:'MySQL Journey',columnas:grupos.map(x=>({id:x.id,titulo:x.titulo,lecciones:x.lec.length})),estudiantes},200,CORS)}

if(p.startsWith('/api/t/')){
 if(!env.TEACHER_KEY||req.headers.get('x-key')!==env.TEACHER_KEY)return J({e:'clave'},401);
 if(p==='/api/t/results'){const s=(await db.prepare('SELECT g,n FROM students ORDER BY g,n').all()).results,r=(await db.prepare('SELECT g,n,lesson,t,att FROM results').all()).results,o={};
  for(const x of s)(o[x.g]=o[x.g]||[]).push({n:x.n,r:{}});
  for(const x of r){const e=(o[x.g]||[]).find(y=>y.n===x.n);if(e)e.r[x.lesson]={t:x.t,att:x.att}}return J(o)}
 if(p==='/api/t/groups'&&req.method==='PUT'){const b=await req.json();
  await db.batch([db.prepare('DELETE FROM students WHERE g=?').bind(b.g),...b.names.map(n=>db.prepare('INSERT OR IGNORE INTO students VALUES(?,?)').bind(b.g,n))]);return J({ok:1})}
 if(p==='/api/t/reset'&&req.method==='POST'){const b=await req.json();await db.prepare('DELETE FROM results WHERE g=?').bind(b.g).run();return J({ok:1})}}
}catch(e){return J({e:'error',detalle:String(e&&e.message||e).slice(0,200)},500,p.startsWith('/api/carpeta/')?CORS:{})}
return J({e:'no'},404)}}
