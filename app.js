"use strict";
// Clave "publishable": pensada para ir en el navegador. Las tablas están cerradas;
// solo se puede llamar a las funciones nochevieja_* (ver supabase/nochevieja.sql).
const SB_URL='https://ofnzkesbkonsqznvqzzr.supabase.co';
const SB_KEY='sb_publishable_FFZCmQO5KzenomhrUSeaWA_bqngsSzt';
const ANIO=2026;

// Mismo orden que en la base de datos.
const PREMIOS={
  houdini:['🎩','El Houdini','Desaparece sin despedirse y nadie sabe cuándo'],
  llegando:['⏰','«Estoy llegando»','Lo dijo desde la ducha'],
  excusa:['🎭','Óscar a la mejor excusa','Para no venir o para irse'],
  rata:['🐀','Rata del año','No paga nunca, o encima te pide dinero'],
  fantasma:['👻','El más fantasma','El que más películas cuenta'],
  idea:['🧠','Nobel a la peor idea','Y encima le hicimos caso'],
  bailarin:['🕺','Mejor bailarín','La pista era suya'],
  peorligue:['💔','Peor ligue','Mejor no dar nombres. O sí'],
  amador:['😎','Premio Amador Rivas','Mejores ligues y mindset'],
  equipo:['🤝','Mejor jugador de equipo','Máximo asistente del año'],
  zombie:['🧟','Premio Zombie','Las peores resacas'],
  borrachera:['🍻','Mejor borrachera','Categoría reina'],
  cagadon:['💩','Cagadón del año','Se contará en todas las bodas'],
  momento:['🎬','Momento del año','Contad cada uno el vuestro y votad a quien cuente el mejor'],
  mvp:['🏆','MVP del año',`Sin esta persona, ${ANIO} no habría sido lo mismo`],
};
const AVATARES=['🦁','🐸','🦄','🐙','🦊','🐼','🐔','🦈','🐵','🐷','🦖','🐻','👽','🤖','🤠','🥷','🧙','👑'];
const COLORES=['#FFB65C','#7BE0A8','#FF9CC2','#9DB8FF','#FFE066','#C4A1FF','#7FDDF0','#FF8F7A'];
const IDEAS=['¿Quién desapareció más rato y dónde estaba?','¿Quién acabó peor y por qué?','¿Cuál fue la frase de la noche?','¿Quién escribió a quien no debía?','¿Qué pasó entre las 3 y las 5?','¿Quién cree que ligó pero no?','¿Quién pagó menos rondas?','¿Cómo volvió cada uno a casa?','¿Quién dio el mayor espectáculo bailando?','¿Qué has hecho que pensabas que nadie vio?'];
const REACS=['😂','🔥','😱','👏','🤥'];

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mem={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const azar=a=>a[Math.floor(Math.random()*a.length)];
const avatar=j=>`<span class="avatar" style="--c:${esc(j.color)}">${esc(j.avatar)}</span>`;

let token=mem.get('uva_token'), st=null, desfase=0, firma='', editando=false, ocupado=false;
let miAvatar=azar(AVATARES), borrador='', canal=null, instalar=null;

/* ---------- Servidor ---------- */
async function rpc(fn,args={}){
  let r;
  try{r=await fetch(`${SB_URL}/rest/v1/rpc/nochevieja_${fn}`,{method:'POST',headers:{apikey:SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args)});}
  catch{throw new Error('Sin conexión. Prueba otra vez')}
  const t=await r.text(), d=t?JSON.parse(t):null;
  if(!r.ok)throw new Error(d&&d.code==='P0001'?d.message:'Algo ha fallado. Prueba otra vez');
  return d;
}
let pidiendo=false, repetir=false, fallos=0;
async function refrescar(){
  if(pidiendo){repetir=true;return}
  pidiendo=true;
  try{
    const con=token, n=await rpc('estado',{p_token:con});
    if(con===token){
      if(n.ahora)desfase=Date.parse(n.ahora)-Date.now();
      delete n.ahora;
      const f=JSON.stringify(n);
      if(f!==firma){firma=f;st=n;pintar()}
    }
    fallos=0;
  }catch(e){if(++fallos===3)avisar('Sin conexión. Reintentando…')}
  pidiendo=false;
  if(repetir){repetir=false;refrescar()}
}
async function hacer(fn,args={}){
  if(ocupado)return false;
  ocupado=true;
  try{await rpc(fn,{p_token:token,...args});emitir('cambio');return true}
  catch(e){avisar(e.message);return false}
  finally{ocupado=false;refrescar()}
}
function emitir(event,payload={}){if(canal)canal.send({type:'broadcast',event,payload}).catch(()=>{})}
function conectar(){
  if(!window.supabase)return; // sin tiempo real el juego sigue: pregunta cada 2,5 s
  canal=supabase.createClient(SB_URL,SB_KEY,{auth:{persistSession:false}}).channel('nochevieja',{config:{broadcast:{self:false}}});
  canal.on('broadcast',{event:'cambio'},()=>refrescar())
    .on('broadcast',{event:'reac'},m=>{if(REACS.includes(m.payload?.e))volar(m.payload.e)})
    .subscribe();
}

/* ---------- Efectos ---------- */
let tAviso;
function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('ve');clearTimeout(tAviso);tAviso=setTimeout(()=>a.classList.remove('ve'),3200)}
function volar(e){
  if($('#vuelo').childElementCount>120)return;
  const s=document.createElement('span');s.className='sube';s.textContent=e;
  s.style.cssText=`left:${8+Math.random()*78}%;--dx:${Math.random()*80-40}px;--r:${Math.random()*80-40}deg`;
  $('#vuelo').append(s);setTimeout(()=>s.remove(),2400);
}
function confeti(n=70){
  for(let i=0;i<n;i++){
    const s=document.createElement('span');s.className='conf';
    s.style.cssText=`left:${Math.random()*100}%;background:${azar(['#170A2B','#FF6B9E','#C8F250','#F8F2FF','#9DB8FF'])};--dx:${Math.random()*160-80}px;--r:${Math.random()*1400-700}deg;--t:${2+Math.random()*2}s;--d:${Math.random()*.7}s`;
    $('#vuelo').append(s);setTimeout(()=>s.remove(),5000);
  }
  navigator.vibrate?.([80,40,160]);
}
let candado=null;
async function despierto(){ // que la pantalla no se apague mientras jugáis
  if(document.hidden||candado||!navigator.wakeLock)return;
  try{candado=await navigator.wakeLock.request('screen');candado.addEventListener('release',()=>candado=null)}catch{}
}

/* ---------- Pantallas: cada una devuelve {clave,tono,centro,bloques,pie} ---------- */
const soyAnfitrion=()=>st.yo===st.anfitrion;
const anfitrion=()=>st.jugadores.find(j=>j.id===st.anfitrion);
const mando=(txt,act='avanzar')=>soyAnfitrion()?`<button class="boton" data-act="${act}">${txt}</button>`:`<p class="espera">${esc(anfitrion()?.nombre||'El anfitrión')} lleva el mando</p>`;
const reacciones=()=>`<div class="reacs">${REACS.map(r=>`<button class="reac" data-act="reac" data-v="${r}" aria-label="Reaccionar ${r}">${r}</button>`).join('')}</div>`;
const uvas=()=>`<div class="uvas"><div class="racimo">${'<i></i>'.repeat(12)}</div><div class="segundos"></div></div>`;

function pEntrar(){
  const j=st.jugadores;
  return{clave:'entrar',tono:'noche',bloques:[
    `<div class="pila"><h1>La última uva</h1><p class="suave">Lo que pasó anoche, contado por vosotros. Y después, los premios de ${ANIO}.</p></div>`,
    j.length?`<div class="pila"><h3>¿Ya estabas dentro? Toca tu nombre</h3><div class="caras">${j.map(x=>`<button class="cara" data-act="recuperar" data-v="${x.id}">${avatar(x)}<span>${esc(x.nombre)}</span></button>`).join('')}</div></div>`:'',
    `<form class="pila" data-form="unirse"><label for="nombre">${j.length?'¿Nuevo? Dinos cómo te llaman':'¿Cómo te llaman?'}</label>
      <input id="nombre" maxlength="16" autocomplete="off" placeholder="Tu nombre o mote" required>
      <div class="elige" role="group" aria-label="Elige avatar">${AVATARES.map(a=>`<button type="button" data-act="avatar" data-v="${a}" aria-pressed="${a===miAvatar}" aria-label="Avatar ${a}">${a}</button>`).join('')}</div>
      <button class="boton">Entrar</button></form>`,
  ]};
}

function pSala(){
  const faltan=st.jugadores.filter(j=>!j.listo), listos=st.jugadores.length-faltan.length;
  const escribir=!st.mi_pregunta||editando;
  return{clave:'sala'+escribir,tono:'noche',paso:'Antes de empezar',bloques:[
    escribir?`<form class="pila" data-form="escribir"><h2>Tu pregunta sobre anoche</h2>
      <p class="suave">Solo una, así que apunta bien. Nadie sabrá que es tuya hasta que la contéis.</p>
      <textarea id="texto" rows="3" maxlength="200" aria-label="Tu pregunta" placeholder="¿Quién…?" required>${esc(borrador||st.mi_pregunta||'')}</textarea>
      <button type="button" class="boton flojo" data-act="idea">💡 Dame una idea</button>
      <button class="boton">Guardar mi pregunta</button></form>`
    :`<div class="ficha pila"><h3>Tu pregunta está guardada</h3><p class="grande" style="font-size:27px">${esc(st.mi_pregunta)}</p><button class="enlace" style="align-self:flex-start;padding-left:0" data-act="editar">Cambiarla</button></div>`,
    `<div class="pila"><h3>${faltan.length?`${listos} de ${st.jugadores.length} con pregunta`:'¡Estáis todos!'}</h3>
      <ul class="gente">${st.jugadores.map(j=>`<li class="${j.listo?'':'falta'}">${avatar(j)}${esc(j.nombre)} ${j.listo?'✅':'✍️'}</li>`).join('')}</ul></div>`,
    `<div class="pila"><button class="boton flojo" data-act="compartir">Invitar al resto</button>${instalada()?'':'<button class="boton flojo" data-act="instalar">Añadir a la pantalla de inicio</button>'}</div>`,
  ],pie:soyAnfitrion()?`<button class="boton" data-act="empezar" ${listos&&st.jugadores.length>1?'':'disabled'}>${faltan.length?`Empezar (faltan ${faltan.length})`:'Empezar'}</button>`:`<p class="espera">${esc(anfitrion()?.nombre)} empezará cuando estéis todos</p>`};
}

function pPregunta(){
  const q=st.pregunta||{texto:''}, ultima=st.indice+1>=st.total;
  return{clave:'preg'+st.indice,tono:'chicle',centro:true,paso:`Anoche · pregunta ${st.indice+1} de ${st.total}`,bloques:[
    `<h2 class="pregunta ${q.texto.length>75?'larga':''}">${esc(q.texto)}</h2>`,
    q.empieza?`<p class="empieza">🎤 Empieza contando ${esc(q.empieza)}</p>`:'',
    q.autor?`<div class="autor">${avatar(q.autor)}<div>La pregunta era de <b>${esc(q.autor.nombre)}</b></div></div>`:'<p class="suave">¿De quién será la pregunta? Apostad en voz alta.</p>',
  ],pie:reacciones()+mando(q.autor?(ultima?'Ir a los premios':'Siguiente pregunta'):'Descubrir de quién es')};
}

function pIntro(){
  const yo=soyAnfitrion();
  return{clave:'intro',tono:'noche',paso:'La gala',bloques:[
    `<div class="pila"><h1>Premios ${ANIO}</h1><p class="suave">En cada premio tenéis un minuto para defender en voz alta a vuestro candidato. Después se vota en secreto. A ti no te puedes votar.</p></div>`,
    `<ul class="premios">${Object.entries(PREMIOS).filter(([k])=>yo||st.premios.includes(k)).map(([k,[e,t,d]])=>{const si=st.premios.includes(k);return`<li class="${si?'':'fuera'}"><span class="e">${e}</span><span class="t"><b>${t}</b><small>${d}</small></span>${yo?`<button class="mini" data-act="premio" data-v="${k}" aria-label="${si?'Quitar':'Poner'} ${esc(t)}">${si?'Quitar':'Poner'}</button>`:''}</li>`}).join('')}</ul>`,
  ],pie:mando(`Empezar la gala (${st.premios.length} ${st.premios.length===1?'premio':'premios'})`)};
}

function pGala(){
  const k=st.premios[st.indice],[e,t,d]=PREMIOS[k]||['🏆',k,''], paso=`Premio ${st.indice+1} de ${st.premios.length}`;
  const clave=`gala${st.indice}${st.subfase}${st.ronda}`, ultimo=st.indice+1>=st.premios.length;
  if(st.subfase==='contar')return{clave,tono:'oro',centro:true,paso,bloques:[
    `<div class="pila centrado"><span class="emoji">${e}</span><h2>${t}</h2><p class="suave">${d}</p></div>`,
    uvas(),
  ],pie:reacciones()+(soyAnfitrion()?`<div class="fila" style="flex-wrap:nowrap"><button class="boton flojo" data-act="masTiempo">+30 s</button><button class="boton flojo" data-act="saltar">Saltar</button></div>`:'')+mando('Votar ya')};
  if(st.subfase==='votar'){
    const c=st.jugadores.filter(j=>j.id!==st.yo&&(!st.candidatos||st.candidatos.includes(j.id))), v=st.jugadores.filter(j=>j.listo).length;
    return{clave,tono:'noche',paso,bloques:[
      `<div class="pila"><h2>${e} ${t}</h2><p class="suave">${st.ronda===2?'¡Empate! Se vota otra vez, solo entre los empatados.':k==='momento'?'Vota a quien contó el mejor momento.':'Vota en secreto. Puedes cambiar hasta que voten todos.'}</p></div>`,
      uvas(),
      `<div class="caras">${c.map(j=>`<button class="cara" data-act="votar" data-v="${j.id}" aria-pressed="${st.mi_voto===j.id}">${avatar(j)}<span>${esc(j.nombre)}</span></button>`).join('')}</div>`,
    ],pie:`<p class="espera">${v} de ${st.jugadores.length} han votado</p>`+(soyAnfitrion()?'<button class="boton flojo" data-act="avanzar">Cerrar votación</button>':'')};
  }
  if(st.subfase==='sobre')return{clave,tono:'noche',centro:true,paso,bloques:[
    `<div class="pila centrado"><p class="suave">${e} ${t}</p><h2>Y el premio es para…</h2></div>`,`<div class="sobre" aria-hidden="true"></div>`,
  ],pie:mando('Abrir el sobre')};
  const g=st.ganadores||[];
  return{clave,tono:'uva',centro:true,paso,fiesta:g.length,bloques:[
    `<div class="pila centrado"><h3>${e} ${t}</h3></div>`,
    g.length?`<div class="${g.length>1?'varios':''}">${g.map(w=>`<div class="ganador">${avatar(w)}<div class="grande">${esc(w.nombre)}</div></div>`).join('')}</div>`:`<div class="pila centrado"><span class="emoji">🦗</span><h2>Premio desierto</h2></div>`,
    `<p class="centrado">${g.length?`${g.length>1?'Premio compartido, con ':''}${g[0].votos} ${g[0].votos===1?'voto':'votos'}${g.length>1?' cada uno':''}. ¡Discurso!`:'Nadie ha votado. Cobardes.'}</p>`,
  ],pie:reacciones()+mando(ultimo?'Ver el palmarés':'Siguiente premio')};
}

function vitrina(){
  const m=new Map();
  for(const g of st.palmares){if(!m.has(g.id))m.set(g.id,{...g,copas:[]});m.get(g.id).copas.push(PREMIOS[g.premio]?.[0]||'🏆')}
  return[...m.values()].sort((a,b)=>b.copas.length-a.copas.length);
}
function pFinal(){
  const v=vitrina(), max=v[0]?.copas.length||0, reyes=v.filter(x=>x.copas.length===max);
  const porPremio=st.premios.map(k=>[k,st.palmares.filter(g=>g.premio===k).map(g=>g.nombre)]);
  return{clave:'final',tono:'noche',paso:'Palmarés',fiesta:true,bloques:[
    `<h1>Así fue ${ANIO}</h1>`,
    reyes.length===1?`<div class="rey">${avatar(reyes[0])}<div>Arrasa con ${max} ${max===1?'premio':'premios'}<div class="grande">${esc(reyes[0].nombre)}</div></div></div>`:'',
    `<ul class="premios">${porPremio.map(([k,n])=>`<li><span class="e">${PREMIOS[k]?.[0]}</span><span class="t"><small>${PREMIOS[k]?.[1]}</small><b>${n.length?esc(n.join(' y ')):'Desierto'}</b></span></li>`).join('')}</ul>`,
    v.length?`<div class="ficha"><h3>Vitrinas</h3>${v.map(x=>`<div class="vitrina">${avatar(x)}${esc(x.nombre)}<span class="copas">${x.copas.join('')}</span></div>`).join('')}</div>`:'',
    `<details><summary>Las preguntas de anoche</summary>${st.preguntas.map(q=>`<p>${esc(q.texto)} <span class="suave">${esc(q.autor)}</span></p>`).join('')}</details>`
    +st.anteriores.map(a=>`<details><summary>Gala del ${new Date(a.fecha).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}</summary>${a.ganadores.map(g=>`<p>${PREMIOS[g.premio]?.[0]||''} ${esc(PREMIOS[g.premio]?.[1]||g.premio)}: <b>${esc(g.nombre)}</b></p>`).join('')}</details>`).join(''),
  ],pie:'<button class="boton" data-act="compartirPalmares">Mandar al grupo</button>'};
}

/* ---------- Pintar: solo se toca el bloque que cambia, y nunca un formulario a medio escribir ---------- */
let clave='', ultimos=[];
function pintar(){
  if(!st)return;
  if(token&&!st.yo&&st.fase){ // me han echado o hay otra partida
    token=null;mem.set('uva_token',null);
  }
  const p=!st.yo?pEntrar():{sala:pSala,preguntas:pPregunta,intro:pIntro,gala:pGala,final:pFinal}[st.fase]();
  const m=$('#pantalla');
  document.body.dataset.tono=p.tono;
  $('meta[name=theme-color]').content={noche:'#170A2B',chicle:'#FF6B9E',oro:'#FFC94A',uva:'#C8F250'}[p.tono];
  const yo=st.yo&&st.jugadores.find(j=>j.id===st.yo);
  poner($('#cabecera'),yo?`<span class="paso">${p.paso||''}</span><button class="yo" data-act="menu" aria-label="Menú">${esc(yo.nombre)} ${avatar(yo)}</button>`:'');
  poner($('#pie'),p.pie||'');
  if(p.clave!==clave){
    clave=p.clave;ultimos=p.bloques.slice();
    m.className=p.centro?'centro':'';
    m.innerHTML=p.bloques.map(b=>`<div>${b}</div>`).join('');
    void m.offsetWidth;m.classList.add('entra');
    scrollTo(0,0);
    if(p.fiesta)confeti();
  }else p.bloques.forEach((b,i)=>{if(b!==ultimos[i]&&!m.children[i].querySelector('form')){ultimos[i]=b;m.children[i].innerHTML=b}});
  reloj();
}
function poner(el,html){if(el._h!==html){el._h=html;el.innerHTML=html}}

let pedidoCierre=0;
function reloj(){
  const r=$('.racimo');
  if(!r||!st?.fin_at)return;
  const total=st.subfase==='votar'?24:60, quedan=Math.max(0,(Date.parse(st.fin_at)-Date.now()-desfase)/1000);
  const n=Math.min(12,Math.ceil(quedan/(total/12)));
  [...r.children].forEach((u,i)=>{u.className=i>=n?'comida':i===n-1?'toca':''});
  const t=quedan>0?`${Math.ceil(quedan)} s`:st.subfase==='votar'?'Contando votos…':'¡Se acabaron las uvas!';
  if($('.segundos').textContent!==t)$('.segundos').textContent=t;
  if(st.subfase==='votar'&&quedan<=0&&Date.now()-pedidoCierre>3000){
    pedidoCierre=Date.now();
    rpc('tiempo',{p_token:token,p_version:st.version}).then(()=>{emitir('cambio');refrescar()}).catch(()=>{});
  }
}

/* ---------- Instalar y compartir ---------- */
const instalada=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();instalar=e});
const esIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function compartir(text,url){
  const d=url?{title:'La última uva',text,url}:{text};
  if(navigator.share){try{await navigator.share(d)}catch{}return}
  try{await navigator.clipboard.writeText(url?`${text} ${url}`:text);avisar('Copiado. Pégalo en el grupo')}catch{avisar('No se ha podido copiar')}
}
const enlace=()=>location.origin+location.pathname;
function abrir(html){const d=$('#menu');d.innerHTML=`<div class="pila">${html}<button class="boton flojo" data-act="cerrar">Cerrar</button></div>`;if(!d.open)d.showModal()}

/* ---------- Acciones ---------- */
const acciones={
  avatar(v){miAvatar=v;document.querySelectorAll('.elige button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v))},
  async recuperar(v){
    const j=st.jugadores.find(x=>x.id===v);
    if(!confirm(`¿Eres ${j.nombre}?`))return;
    try{const t=await rpc('recuperar',{p_jugador:v});if(!t)throw new Error('Ese jugador ya no está');guardarToken(t)}catch(e){avisar(e.message)}
  },
  idea(){const t=$('#texto');let i;do i=azar(IDEAS);while(i===t.value);t.value=borrador=i},
  editar(){editando=true;borrador='';pintar()},
  empezar(){
    const f=st.jugadores.filter(j=>!j.listo).map(j=>j.nombre);
    if(f.length&&!confirm(`Faltan por escribir: ${f.join(', ')}. ¿Empezar sin su pregunta?`))return;
    hacer('avanzar',{p_version:st.version});
  },
  avanzar(){hacer('avanzar',{p_version:st.version})},
  saltar(){hacer('saltar',{p_version:st.version})},
  masTiempo(){hacer('mas_tiempo')},
  reac(v){volar(v);emitir('reac',{e:v})},
  premio(v){hacer('premios',{p_premios:st.premios.includes(v)?st.premios.filter(x=>x!==v):[...st.premios,v]})},
  votar(v){st.mi_voto=v;firma='';pintar();navigator.vibrate?.(20);hacer('votar',{p_votado:v})},
  compartir(){compartir('Entra, suelta tu pregunta de anoche y prepárate para los premios del año 🍇',enlace())},
  compartirPalmares(){
    const l=st.premios.map(k=>{const n=st.palmares.filter(g=>g.premio===k).map(g=>g.nombre);return n.length?`${PREMIOS[k][0]} ${PREMIOS[k][1]}: ${n.join(' y ')}`:''}).filter(Boolean);
    compartir(`PREMIOS ${ANIO} 🍇\n\n${l.join('\n')}`);
  },
  async instalar(){
    if(instalar){instalar.prompt();await instalar.userChoice;instalar=null;return}
    abrir(esIOS?'<h2>Añadir en iPhone</h2><p>1. Abre este enlace en Safari.</p><p>2. Toca el botón Compartir (el cuadrado con la flecha).</p><p>3. Elige «Añadir a pantalla de inicio».</p><p class="suave">Al abrir la app, toca tu nombre para seguir donde estabas.</p>'
      :'<h2>Añadir a inicio</h2><p>Abre el menú ⋮ del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p><p class="suave">Si has abierto el enlace dentro de otra app, ábrelo antes en Chrome.</p>');
  },
  menu(){
    const yo=soyAnfitrion(), otros=st.jugadores.filter(j=>j.id!==st.yo);
    abrir(`<h2>Menú</h2>
      <button class="boton flojo" data-act="compartir">Invitar con el enlace</button>
      ${instalada()?'':'<button class="boton flojo" data-act="instalar">Añadir a la pantalla de inicio</button>'}
      ${yo?'':'<button class="boton flojo" data-act="mando">Coger el mando</button>'}
      <button class="boton flojo" data-act="salir">No soy yo, cambiar de jugador</button>
      ${yo?`<button class="boton flojo" data-act="nueva">${st.fase==='final'?'Nueva partida':'Empezar de cero'}</button>
      ${otros.length?`<h3>Echar a alguien</h3><ul class="gente">${otros.map(j=>`<li>${avatar(j)}${esc(j.nombre)}<button class="mini" data-act="expulsar" data-v="${j.id}" aria-label="Echar a ${esc(j.nombre)}">✕</button></li>`).join('')}</ul>`:''}`:''}`);
  },
  cerrar(){$('#menu').close()},
  mando(){if(confirm('¿Quieres llevar tú el mando? Lo perderá quien lo tenga ahora.')){hacer('mando');$('#menu').close()}},
  salir(){$('#menu').close();guardarToken(null)},
  nueva(){if(confirm(st.fase==='final'?'¿Abrir una partida nueva con la misma gente? Este palmarés queda guardado.':'¿Empezar de cero? Se pierde lo que lleváis de esta partida.')){editando=false;borrador='';hacer('nueva');$('#menu').close()}},
  expulsar(v){const j=st.jugadores.find(x=>x.id===v);if(j&&confirm(`¿Echar a ${j.nombre}?`)){hacer('expulsar',{p_jugador:v});$('#menu').close()}},
};
function guardarToken(t){token=t;mem.set('uva_token',t);firma='';refrescar()}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(b)acciones[b.dataset.act](b.dataset.v);
  else if(e.target===$('#menu'))$('#menu').close();
});
document.addEventListener('input',e=>{if(e.target.id==='texto')borrador=e.target.value});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target.dataset.form, b=e.target.querySelector('.boton:not(.flojo)');
  b.disabled=true;
  if(f==='unirse'){
    try{
      const t=await rpc('unirse',{p_nombre:$('#nombre').value,p_avatar:miAvatar,p_color:COLORES[AVATARES.indexOf(miAvatar)%COLORES.length]});
      guardarToken(t);emitir('cambio');
    }catch(x){avisar(x.message)}
  }else if(await hacer('escribir',{p_texto:$('#texto').value})){editando=false;borrador='';document.activeElement?.blur()}
  b.disabled=false;
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refrescar();despierto()}});
document.addEventListener('click',despierto);

conectar();refrescar();
setInterval(()=>{if(!document.hidden)refrescar()},2500);
setInterval(reloj,250);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
