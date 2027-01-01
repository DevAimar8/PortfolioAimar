"use strict";
// Clave "publishable": pensada para ir en el navegador. Las tablas están cerradas;
// solo se puede llamar a las funciones nochevieja_* (ver supabase/).
const SB_URL='https://ofnzkesbkonsqznvqzzr.supabase.co';
const SB_KEY='sb_publishable_FFZCmQO5KzenomhrUSeaWA_bqngsSzt';
const ANIO=2026;

// Mismo orden que en la base de datos.
const PREMIOS={
  houdini:['El Houdini','Desaparece sin despedirse y nadie sabe cuándo'],
  llegando:['«Estoy llegando»','Lo dijo desde la ducha'],
  excusa:['Óscar a la mejor excusa','Para no venir o para irse'],
  rata:['Rata del año','No paga nunca, o encima te pide dinero'],
  fantasma:['El más fantasma','El que más películas cuenta'],
  idea:['Nobel a la peor idea','Y encima le hicimos caso'],
  bailarin:['Mejor bailarín','La pista era suya'],
  peorligue:['Peor ligue','Mejor no dar nombres. O sí'],
  amador:['Premio Amador Rivas','Mejores ligues y mindset'],
  equipo:['Mejor jugador de equipo','Máximo asistente del año'],
  zombie:['Premio Zombie','Las peores resacas'],
  borrachera:['Mejor borrachera','Categoría reina'],
  cagadon:['Cagadón del año','Se contará en todas las bodas'],
  momento:['Momento del año','Contad cada uno el vuestro y votad a quien cuente el mejor'],
  mvp:['MVP del año',`Sin esta persona, ${ANIO} no habría sido lo mismo`],
};
const IDEAS=['¿Quién desapareció más rato y dónde estaba?','¿Quién acabó peor y por qué?','¿Cuál fue la frase de la noche?','¿Quién escribió a quien no debía?','¿Qué pasó entre las 3 y las 5?','¿Quién cree que ligó pero no?','¿Quién pagó menos rondas?','¿Cómo volvió cada uno a casa?','¿Quién dio el mayor espectáculo bailando?','¿Qué has hecho que pensabas que nadie vio?'];
const REACS={jaja:'Jajaja',trola:'Mentira',no:'Nooo',buah:'Buaaah',mas:'Cuenta más'};
const TONOS=['#FF9DB0','#8DB6FF','#C5DC6A','#FFC53D','#C9A8FF','#7ED8C3','#F3F0E9','#FF8A4C'];
const ICO={
  listo:'<path d="M5 13l5 5L20 7"/>',atras:'<path d="M15 5l-7 7 7 7"/>',bajar:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',ir:'<path d="M5 12h14M13 6l6 6-6 6"/>',
};
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>`;

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mem={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}}};
const azar=a=>a[Math.floor(Math.random()*a.length)];
// Cara de cada jugador: su foto si la tiene; si no, su inicial
const fotos=new Map(); let hayFotos=false;
function cara(j){
  const f=fotos.get(j.avatar), t=TONOS[[...j.nombre].reduce((n,c)=>n+c.codePointAt(0),0)%TONOS.length];
  if(hayFotos&&/^[0-9a-f]{8}$/.test(j.avatar)&&f===undefined)traerFoto(j.avatar);
  return`<span class="cara" style="--c:${t}">${f?`<img src="${esc(f)}" alt="">`:`<b aria-hidden="true">${esc([...j.nombre][0])}</b>`}</span>`;
}
async function traerFoto(id){
  fotos.set(id,null);
  try{const d=await rpc('foto',{p_id:id});if(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(d||'')){fotos.set(id,d);pintar()}}
  catch{fotos.delete(id)}
}
// Recorta a 3:4 y la deja en unos 40 KB
async function encoger(file){
  const u=URL.createObjectURL(file), i=new Image();
  try{
    i.src=u;await i.decode();
    const W=450,H=600,c=document.createElement('canvas'),e=Math.max(W/i.naturalWidth,H/i.naturalHeight);
    c.width=W;c.height=H;
    const w=i.naturalWidth*e,h=i.naturalHeight*e;
    c.getContext('2d').drawImage(i,(W-w)/2,(H-h)/2,w,h);
    return c.toDataURL('image/jpeg',.72);
  }catch{throw new Error('No se ha podido abrir esa foto')}
  finally{URL.revokeObjectURL(u)}
}

let token=mem.get('uva_token'), st=null, desfase=0, firma='', editando=false, ocupado=false;
let miFoto=null, vista=null, borrador='', canal=null, instalar=null;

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
    .on('broadcast',{event:'reac'},m=>{if(Object.hasOwn(REACS,m.payload?.e))volar(m.payload.e)})
    .subscribe();
}

/* ---------- Efectos ---------- */
let tAviso;
function avisar(t){const a=$('#aviso');a.textContent=t;a.classList.add('ve');clearTimeout(tAviso);tAviso=setTimeout(()=>a.classList.remove('ve'),3200)}
function volar(k){
  if($('#vuelo').childElementCount>40)return;
  const s=document.createElement('span');s.textContent=REACS[k];
  s.style.cssText=`left:${4+Math.random()*46}%;--r:${Math.random()*18-9}deg`;
  $('#vuelo').append(s);setTimeout(()=>s.remove(),2200);
}
function flash(){const f=$('#flash');f.classList.remove('ya');void f.offsetWidth;f.classList.add('ya');navigator.vibrate?.([60,50,180])}
let candado=null;
async function despierto(){ // que la pantalla no se apague mientras jugáis
  if(document.hidden||candado||!navigator.wakeLock)return;
  try{candado=await navigator.wakeLock.request('screen');candado.addEventListener('release',()=>candado=null)}catch{}
}

/* ---------- Pantallas: cada una devuelve {clave,tono,centro,bloques,pie} ---------- */
const mandoYo=()=>st.yo===st.anfitrion;
const director=()=>st.jugadores.find(j=>j.id===st.anfitrion);
const nombreDirector=()=>esc(director()?.nombre||'Nadie');
const mando=(txt,act='avanzar')=>mandoYo()?`<button class="boton" data-act="${act}">${txt}</button>`:`<p class="espera">${nombreDirector()} lleva la batuta</p>`;
const extras=(...b)=>mandoYo()?`<div class="extras">${b.map(([a,t])=>`<button class="boton flojo" data-act="${a}">${t}</button>`).join('')}</div>`:'';
const reacciones=()=>`<div class="reacs">${Object.entries(REACS).map(([k,t])=>`<button class="reac" data-act="reac" data-v="${k}">${t}</button>`).join('')}</div>`;
const crono=(c='')=>`<div class="crono ${c}"><div class="segundos fecha"></div><div class="barra"><i></i></div></div>`;
const dos=n=>String(n).padStart(2,'0');
const hoy=()=>{const d=new Date();return`${dos(d.getDate())} ${dos(d.getMonth()+1)} ${dos(d.getFullYear()%100)}`};
const tira=f=>`<ul class="tira">${st.jugadores.map(j=>`<li class="${f&&!j.listo?'falta':''}">${cara(j)}<span>${esc(j.nombre)}</span><small>${f?(j.listo?'Escrita':'Pensando'):j.id===st.anfitrion?'Batuta':''}</small></li>`).join('')}</ul>`;
const subirFoto=(j,txt)=>`<label class="subefoto"><input type="file" accept="image/*" data-foto>${miFoto&&!st.yo?`<span class="cara"><img src="${miFoto}" alt=""></span>`:cara(j)}<span>${txt}</span></label>`;

function pEntrar(){
  const j=st.jugadores;
  return{clave:'entrar',tono:'noche',bloques:[
    `<div class="pila"><p class="fecha" style="font-size:20px">31 12 26</p><h1>La última uva</h1><p class="suave">Lo que pasó anoche, contado por vosotros. Y después, los premios de ${ANIO}.</p></div>`,
    j.length?`<div class="pila"><h3>¿Ya estabas dentro? Toca tu nombre</h3><div class="votos">${j.map(x=>`<button class="elige" data-act="recuperar" data-v="${x.id}">${cara(x)}<span>${esc(x.nombre)}</span></button>`).join('')}</div></div>`:'',
    `<form class="pila" data-form="unirse"><label for="nombre">${j.length?'¿Nuevo? Dinos cómo te llaman':'¿Cómo te llaman?'}</label>
      <input id="nombre" maxlength="16" autocomplete="off" placeholder="Tu nombre o mote" required>
      <div id="mifoto">${hayFotos?subirFoto({nombre:'?',avatar:'-'},'Ponte cara (opcional)'):''}</div>
      <button class="boton">Entrar</button></form>`,
  ]};
}

function pSala(){return vista==='preguntas'?pSecPreguntas():vista==='premios'?pSecPremios():pInicio()}

function pInicio(){
  const listos=st.jugadores.filter(j=>j.listo).length, n=st.jugadores.length, dados=st.gala_indice, total=st.premios.length, yo=st.jugadores.find(j=>j.id===st.yo);
  const tp=listos?`${listos} de ${n} ${listos===1?'ha':'han'} escrito la suya`:st.preg_indice?`${st.preg_indice} contadas. ¿Otra ronda?`:'Escribe la tuya sobre anoche';
  const tg=dados>=total?'Ya hay palmarés':dados?`${dados} de ${total} entregados`:`${total} ${total===1?'premio':'premios'} de ${ANIO}`;
  return{clave:'inicio',tono:'noche',bloques:[
    `<div class="carteles">
      <button class="panel blanco" data-act="ir" data-v="preguntas"><span class="grande">Preguntas</span><small>${tp}${ico('ir')}</small></button>
      <button class="panel naranja" data-act="ir" data-v="premios"><span class="grande">Premios</span><small>${tg}${ico('ir')}</small></button></div>`,
    `<div class="linea"><div><b>${mandoYo()?'Llevas la batuta':`${nombreDirector()} lleva la batuta`}</b><small>${mandoYo()?'Entra en una sección y empiézala cuando quieras.':'Decide qué se hace y cuándo.'}</small></div>${mandoYo()?(n>1?'<button class="mini" data-act="pasarMenu">Pasar</button>':''):'<button class="mini" data-act="mando">Coger</button>'}</div>`,
    `<div class="pila">${tira()}${hayFotos&&!/^[0-9a-f]{8}$/.test(yo.avatar)?subirFoto(yo,'Cambia tu inicial por una foto'):''}<button class="boton flojo" data-act="compartir">Invitar al resto</button></div>`,
  ]};
}

function pSecPreguntas(){
  const listos=st.jugadores.filter(j=>j.listo).length, n=st.jugadores.length, escribir=!st.mi_pregunta||editando;
  return{clave:'secpreg'+escribir,tono:'papel',volver:true,bloques:[
    escribir?`<form class="pila" data-form="escribir"><h2>${st.preg_indice?'Otra pregunta sobre anoche':'Tu pregunta sobre anoche'}</h2>
      <p class="suave">Nadie sabrá que es tuya hasta que la contéis.</p>
      <textarea id="texto" rows="3" maxlength="200" aria-label="Tu pregunta" placeholder="¿Quién…?" required>${esc(st.mi_pregunta||'')}</textarea>
      <button type="button" class="boton flojo" data-act="idea">Dame una idea</button>
      <button class="boton">Guardar mi pregunta</button></form>`
    :`<div class="pila"><p class="suave">Tu pregunta está guardada</p><h2>${esc(st.mi_pregunta)}</h2><button class="enlace" data-act="editar">Cambiarla</button></div>`,
    `<div class="pila"><h3>${listos===n?'Están todas':`${listos} de ${n} escritas`}</h3>${tira(true)}</div>`,
    st.preguntas.length?contadas():'',
  ],pie:mandoYo()?`<button class="boton" data-act="empezarPreguntas" ${listos&&n>1?'':'disabled'}>${listos<n&&listos?`Empezar (faltan ${n-listos})`:'Empezar las preguntas'}</button>`:`<p class="espera">${nombreDirector()} empezará cuando quiera</p>`};
}
const contadas=()=>`<details><summary>Ya contadas (${st.preguntas.length})</summary>${st.preguntas.map(q=>`<p>${esc(q.texto)} <span class="suave">${esc(q.autor)}</span></p>`).join('')}</details>`;

function pPregunta(){
  const q=st.pregunta||{texto:''}, ultima=st.indice+1>=st.total;
  return{clave:'preg'+st.indice,tono:'papel',centro:true,paso:`Pregunta ${st.indice+1} de ${st.total}`,bloques:[
    `<h2 class="pregunta ${q.texto.length>60?'larga':''}">${esc(q.texto)}</h2>`,
    q.empieza?`<p class="empieza">Empieza contando <b>${esc(q.empieza)}</b></p>`:'',
    q.autor?`<div class="autor">${cara(q.autor)}<div>La pregunta era de<b class="grande">${esc(q.autor.nombre)}</b></div></div>`:'<p class="suave">¿De quién será la pregunta? Apostad en voz alta.</p>',
  ],pie:reacciones()+extras(['pausa','Volver al inicio'],['saltar','Saltar'])+mando(q.autor?(ultima?'Terminar las preguntas':'Siguiente pregunta'):'Descubrir de quién es')};
}

function pSecPremios(){
  const yo=mandoYo(), dados=st.gala_indice, total=st.premios.length;
  if(dados>=total)return{...palmares(),clave:'secpalmares',volver:true};
  const quitar=yo&&!dados;
  return{clave:'secpremios',tono:'naranja',volver:true,bloques:[
    `<div class="pila"><h2>Premios ${ANIO}</h2><p class="suave">Un minuto para defender en voz alta a vuestro candidato y después voto secreto. A ti no te puedes votar.</p></div>`,
    `<ul class="lista">${Object.entries(PREMIOS).filter(([k])=>quitar||st.premios.includes(k)).map(([k,[t,d]])=>{
      const i=st.premios.indexOf(k), si=i>=0, dado=si&&i<dados, g=st.palmares.filter(x=>x.premio===k).map(x=>x.nombre);
      return`<li class="${si?'':'fuera'}"><span class="fecha">${si?dos(i+1):''}</span><span class="t"><b>${t}</b><small>${dado?(g.length?`Ganó ${esc(g.join(' y '))}`:'Desierto'):d}</small></span>${quitar?`<button class="mini" data-act="premio" data-v="${k}" aria-label="${si?'Quitar':'Poner'} ${esc(t)}">${si?'Quitar':'Poner'}</button>`:''}</li>`}).join('')}</ul>`,
  ],pie:mandoYo()?`<button class="boton" data-act="empezarPremios" ${st.jugadores.length>1?'':'disabled'}>${dados?`Seguir la gala (quedan ${total-dados})`:`Empezar la gala (${total})`}</button>`:`<p class="espera">${nombreDirector()} empezará cuando quiera</p>`};
}

function pGala(){
  const k=st.premios[st.indice],[t,d]=PREMIOS[k]||[k,''], paso=`Premio ${st.indice+1} de ${st.premios.length}`;
  const clave=`gala${st.indice}${st.subfase}${st.ronda}`, ultimo=st.indice+1>=st.premios.length, largo=t.length>16?'largo':'';
  if(st.subfase==='contar')return{clave,tono:'naranja',centro:true,paso,bloques:[
    `<div class="pila"><h2 class="titulo ${largo}">${t}</h2><p style="font-size:20px;font-weight:600">${d}</p></div>`,
    crono(),
  ],pie:reacciones()+extras(['pausa','Inicio'],['saltar','Saltar'],['masTiempo','+30 s'])+mando('Votar ya')};
  if(st.subfase==='votar'){
    const c=st.jugadores.filter(j=>j.id!==st.yo&&(!st.candidatos||st.candidatos.includes(j.id))), v=st.jugadores.filter(j=>j.listo).length;
    return{clave,tono:'noche',paso,bloques:[
      `<div class="pila" style="gap:6px"><h2>${t}</h2><p class="suave">${st.ronda===2?'¡Empate! Se vota otra vez, solo entre los empatados.':k==='momento'?'Vota a quien contó el mejor momento.':'Vota en secreto. Puedes cambiar hasta que voten todos.'}</p></div>`,
      crono('chico'),
      `<div class="votos ${st.mi_voto?'hay':''}">${c.map(j=>`<button class="elige" data-act="votar" data-v="${j.id}" aria-pressed="${st.mi_voto===j.id}">${cara(j)}<span>${esc(j.nombre)}</span></button>`).join('')}</div>`,
    ],pie:`<p class="espera">${v} de ${st.jugadores.length} han votado</p>`+(mandoYo()?'<button class="boton flojo" data-act="avanzar">Cerrar votación</button>':'')};
  }
  if(st.subfase==='sobre')return{clave,tono:'noche',centro:true,paso,bloques:[
    `<div class="medio"><p class="suave">${t}</p><h2>Y el premio es para…</h2></div>`,`<div class="velada"><span class="fecha">${hoy()}</span></div>`,
  ],pie:mando('Revelar la foto')};
  const g=st.ganadores||[];
  return{clave,tono:'noche',centro:true,paso,fiesta:g.length,bloques:[
    `<p class="medio" style="font-weight:700">${t}</p>`,
    g.length?`<div class="copias ${g.length>1?'varias':''}">${g.map(w=>`<div class="copia">${cara(w)}<span class="fecha">${hoy()}</span><span class="grande">${esc(w.nombre)}</span></div>`).join('')}</div>`:`<h2 class="titulo medio">Premio desierto</h2>`,
    `<p class="medio suave">${g.length?`${g.length>1?'Premio compartido, con ':''}${g[0].votos} ${g[0].votos===1?'voto':'votos'}${g.length>1?' cada uno':''}. ¡Discurso!`:'Nadie ha votado. Cobardes.'}</p>`,
  ],pie:reacciones()+mando(ultimo?'Ver el palmarés':'Siguiente premio')};
}

function palmares(){
  const m=new Map();
  for(const g of st.palmares){if(!m.has(g.id))m.set(g.id,{...g,n:0});m.get(g.id).n++}
  const v=[...m.values()].sort((a,b)=>b.n-a.n), max=v[0]?.n||0, reyes=v.filter(x=>x.n===max);
  return{tono:'noche',bloques:[
    `<h1>Así fue ${ANIO}</h1>`,
    reyes.length===1?`<div class="rey">${cara(reyes[0])}<div>Arrasa con ${max} ${max===1?'premio':'premios'}<div class="grande">${esc(reyes[0].nombre)}</div></div></div>`:'',
    `<ul class="lista">${st.premios.map((k,i)=>{const n=st.palmares.filter(g=>g.premio===k).map(g=>g.nombre);return`<li><span class="fecha">${dos(i+1)}</span><span class="t"><small>${PREMIOS[k]?.[0]}</small><b>${n.length?esc(n.join(' y ')):'Desierto'}</b></span></li>`}).join('')}</ul>`,
    v.length?`<div><h3>Premios de cada uno</h3>${v.map(x=>`<div class="vitrina">${cara(x)}${esc(x.nombre)}<span class="fecha">${x.n}</span></div>`).join('')}</div>`:'',
    (st.preguntas.length?contadas():'')+st.anteriores.map(a=>`<details><summary>Gala del ${new Date(a.fecha).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}</summary>${a.ganadores.map(g=>`<p>${esc(PREMIOS[g.premio]?.[0]||g.premio)}: <b>${esc(g.nombre)}</b></p>`).join('')}</details>`).join(''),
  ],pie:'<button class="boton" data-act="compartirPalmares">Mandar al grupo</button>'};
}
function pFinal(){const p=palmares();return{...p,clave:'final',paso:'Palmarés',fiesta:true,pie:p.pie+(mandoYo()?'<button class="boton flojo" data-act="pausa">Volver al inicio</button>':'')}}

/* ---------- Pintar: solo se toca el bloque que cambia, y nunca un formulario a medio escribir ---------- */
let clave='', ultimos=[];
function pintar(){
  if(!st)return;
  if(token&&!st.yo&&st.fase){ // me han echado o hay otra partida
    token=null;mem.set('uva_token',null);
  }
  if(st.fase!=='sala'){vista=null;editando=false}
  const p=!st.yo?pEntrar():{sala:pSala,preguntas:pPregunta,gala:pGala,final:pFinal}[st.fase]();
  const m=$('#pantalla');
  document.body.dataset.tono=p.tono;
  $('meta[name=theme-color]').content={noche:'#0C0C0E',papel:'#F3F0E9',naranja:'#FF6A13'}[p.tono];
  const yo=st.yo&&st.jugadores.find(j=>j.id===st.yo);
const ficha=yo?`<button class="yo" data-act="menu" aria-label="Menú">${cara(yo)} ${esc(yo.nombre)}</button>`:'';
  const esquina=!instalada()&&(!yo||st.fase==='sala'&&!vista)?`<button class="instalar" data-act="instalar">${ico('bajar')} Instalar</button>`:'';
  poner($('#cabecera'),p.volver?`<button class="yo" data-act="ir" data-v="">${ico('atras')} Inicio</button><span class="paso"></span>${ficha}`:esquina?`${ficha}<span class="paso"></span>${esquina}`:`<span class="paso">${p.paso||''}</span>${ficha}`);
  poner($('#pie'),p.pie||'');
  if(p.clave!==clave){
    clave=p.clave;ultimos=p.bloques.slice();
    m.className=p.centro?'centro':'';
    m.innerHTML=p.bloques.map(b=>`<div>${b}</div>`).join('');
    if(borrador&&$('#texto'))$('#texto').value=borrador;
    void m.offsetWidth;m.classList.add('entra');
    scrollTo(0,0);
    if(p.fiesta)flash();
  }else p.bloques.forEach((b,i)=>{if(b!==ultimos[i]&&!m.children[i].querySelector('form')){ultimos[i]=b;m.children[i].innerHTML=b}});
  reloj();
}
function poner(el,html){if(el._h!==html){el._h=html;el.innerHTML=html}}

let pedidoCierre=0;
function reloj(){
  const r=$('.crono');
  if(!r||!st?.fin_at)return;
  const votar=st.subfase==='votar', quedan=Math.max(0,(Date.parse(st.fin_at)-Date.now()-desfase)/1000), t=dos(Math.ceil(quedan));
  if($('.segundos').textContent!==t)$('.segundos').textContent=t;
  $('.barra i').style.transform=`scaleX(${Math.min(1,quedan/(votar?24:60))})`;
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
  async recuperar(v){
    const j=st.jugadores.find(x=>x.id===v);
    if(!confirm(`¿Eres ${j.nombre}?`))return;
    try{const t=await rpc('recuperar',{p_jugador:v});if(!t)throw new Error('Ese jugador ya no está');guardarToken(t)}catch(e){avisar(e.message)}
  },
  idea(){const t=$('#texto');let i;do i=azar(IDEAS);while(i===t.value);t.value=borrador=i},
  editar(){editando=true;borrador='';pintar()},
  ir(v){vista=v||null;editando=false;pintar()},
  empezarPreguntas(){
    const f=st.jugadores.filter(j=>!j.listo).map(j=>j.nombre);
    if(f.length&&!confirm(`Faltan por escribir: ${f.join(', ')}. ¿Empezar sin su pregunta?`))return;
    hacer('empezar',{p_version:st.version,p_seccion:'preguntas'});
  },
  empezarPremios(){hacer('empezar',{p_version:st.version,p_seccion:'premios'})},
  pausa(){hacer('inicio',{p_version:st.version});$('#menu').close()},
  pasarMenu(){abrir(`<h2>Pasar la batuta</h2><div class="votos">${st.jugadores.filter(j=>j.id!==st.yo).map(j=>`<button class="elige" data-act="pasar" data-v="${j.id}">${cara(j)}<span>${esc(j.nombre)}</span></button>`).join('')}</div>`)},
  pasar(v){hacer('pasar',{p_jugador:v});$('#menu').close()},
  avanzar(){hacer('avanzar',{p_version:st.version})},
  saltar(){hacer('saltar',{p_version:st.version})},
  masTiempo(){hacer('mas_tiempo')},
  reac(v){volar(v);emitir('reac',{e:v})},
  premio(v){hacer('premios',{p_premios:st.premios.includes(v)?st.premios.filter(x=>x!==v):[...st.premios,v]})},
  votar(v){st.mi_voto=v;firma='';pintar();navigator.vibrate?.(20);hacer('votar',{p_votado:v})},
  compartir(){compartir('Entra, suelta tu pregunta de anoche y prepárate para los premios del año',enlace())},
  compartirPalmares(){
    const l=st.premios.map(k=>{const n=st.palmares.filter(g=>g.premio===k).map(g=>g.nombre);return n.length?`${PREMIOS[k][0]}: ${n.join(' y ')}`:''}).filter(Boolean);
    compartir(`PREMIOS ${ANIO}\n\n${l.join('\n')}`);
  },
  async instalar(){
    if(instalar){instalar.prompt();await instalar.userChoice;instalar=null;return}
    abrir(esIOS?'<h2>Añadir en iPhone</h2><p>1. Abre este enlace en Safari.</p><p>2. Toca el botón Compartir, el cuadrado con la flecha.</p><p>3. Elige «Añadir a pantalla de inicio».</p><p class="suave">Al abrir la app, toca tu nombre para seguir donde estabas.</p>'
      :'<h2>Añadir a inicio</h2><p>Abre el menú ⋮ del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».</p><p class="suave">Si has abierto el enlace dentro de otra app, ábrelo antes en Chrome.</p>');
  },
  menu(){
    const yo=mandoYo(), otros=st.jugadores.filter(j=>j.id!==st.yo);
    abrir(`<h2>Menú</h2>
      ${yo&&st.fase!=='sala'?'<button class="boton flojo" data-act="pausa">Parar y volver al inicio</button>':''}
      <button class="boton flojo" data-act="compartir">Invitar con el enlace</button>
      ${yo?(otros.length?'<button class="boton flojo" data-act="pasarMenu">Pasar la batuta</button>':''):'<button class="boton flojo" data-act="mando">Coger la batuta</button>'}
      ${hayFotos?subirFoto(st.jugadores.find(j=>j.id===st.yo),'Cambiar mi foto'):''}
      <button class="boton flojo" data-act="salir">No soy yo, cambiar de jugador</button>
      ${yo?`<button class="boton flojo" data-act="nueva">Empezar una partida nueva</button>
      ${otros.length?`<h3>Echar a alguien</h3><ul class="lista">${otros.map(j=>`<li>${cara(j)}<span>${esc(j.nombre)}</span><button class="mini" data-act="expulsar" data-v="${j.id}">Echar</button></li>`).join('')}</ul>`:''}`:''}`);
  },
  cerrar(){$('#menu').close()},
  mando(){if(confirm(`¿Coger la batuta? La tiene ahora ${director()?.nombre||'nadie'}.`)){hacer('mando');$('#menu').close()}},
  salir(){$('#menu').close();guardarToken(null)},
  nueva(){if(confirm('¿Empezar una partida nueva con la misma gente? Las preguntas y los premios vuelven a cero. Los premios ya entregados quedan guardados.')){editando=false;borrador='';vista=null;hacer('nueva');$('#menu').close()}},
  expulsar(v){const j=st.jugadores.find(x=>x.id===v);if(j&&confirm(`¿Echar a ${j.nombre}?`)){hacer('expulsar',{p_jugador:v});$('#menu').close()}},
};
function guardarToken(t){token=t;mem.set('uva_token',t);firma='';refrescar()}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(b)acciones[b.dataset.act](b.dataset.v);
  else if(e.target===$('#menu'))$('#menu').close();
});
document.addEventListener('input',e=>{if(e.target.id==='texto')borrador=e.target.value});
document.addEventListener('change',async e=>{
  if(!('foto' in e.target.dataset)||!e.target.files[0])return;
  try{
    const d=await encoger(e.target.files[0]);
    if(st.yo){if(await hacer('poner_foto',{p_foto:d})){avisar('Foto cambiada');$('#menu').close()}}
    else{miFoto=d;$('#mifoto').innerHTML=subirFoto({nombre:'?',avatar:'-'},'Cambiar la foto')}
  }catch(x){avisar(x.message)}
});
document.addEventListener('submit',async e=>{
  e.preventDefault();
  const f=e.target.dataset.form, b=e.target.querySelector('.boton:not(.flojo)');
  b.disabled=true;
  if(f==='unirse'){
    try{
      const t=await rpc('unirse',{p_nombre:$('#nombre').value,p_avatar:'-',p_color:'#FF6A13'});
      if(miFoto)await rpc('poner_foto',{p_token:t,p_foto:miFoto}).catch(e=>avisar(e.message));
      miFoto=null;
      guardarToken(t);emitir('cambio');
    }catch(x){avisar(x.message)}
  }else if(await hacer('escribir',{p_texto:$('#texto').value})){editando=false;borrador='';document.activeElement?.blur()}
  b.disabled=false;
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){refrescar();despierto();nuevaVersion()}});
document.addEventListener('click',despierto);

// Si se ha publicado una versión nueva, recarga al volver a la app (nunca a mitad de escribir)
let version=null;
async function nuevaVersion(){
  try{
    const t=(await fetch('app.js',{method:'HEAD',cache:'no-store'})).headers.get('etag');
    if(version&&t&&t!==version&&!borrador&&!$('#nombre')?.value)location.reload();
    version=version||t;
  }catch{}
}
conectar();refrescar();nuevaVersion();
// Las fotos solo se ofrecen si la base de datos las admite
rpc('foto',{p_id:'-'}).then(()=>{hayFotos=true;clave='';pintar()}).catch(()=>{});
setInterval(()=>{if(!document.hidden)refrescar()},2500);
setInterval(reloj,250);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
