"use strict";
// Dibujos propios del juego: las uvas (jugadores y reacciones) y los iconos de premios. Nada de emoticonos.
const DIBUJOS=(()=>{
  const T='#170A2B', B='#F8F2FF', L=`fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"`, R=`stroke="${T}" stroke-width="3.5" stroke-linejoin="round"`;
  const ojo=(x,y=54)=>`<circle cx="${x}" cy="${y}" r="4.6" fill="${T}"/>`;
  const OJOS={
    normal:ojo(38)+ojo(62),
    felices:`<path d="M31 56q7-10 14 0M55 56q7-10 14 0" ${L}/>`,
    dormidos:`<path d="M31 53q7 7 14 0M55 53q7 7 14 0" ${L}/>`,
    mareo:`<path d="M33 49l10 10m0-10l-10 10M57 49l10 10m0-10l-10 10" ${L}/>`,
    guino:ojo(38)+`<path d="M55 55h14" ${L}/>`,
    susto:`<circle cx="37" cy="52" r="10" fill="${B}" ${R}/><circle cx="63" cy="52" r="10" fill="${B}" ${R}/>${ojo(37,53)}${ojo(63,53)}`,
    listo:`<path d="M30 50h15M55 50h15" ${L}/>`+ojo(39,55)+ojo(63,55),
    amor:[37,63].map(x=>`<path d="M${x} 62c-15-9-10-19-4-17q3 1 4 4q1-3 4-4c6-2 11 8-4 17z" fill="#FF4D8D" ${R}/>`).join(''),
    enfado:`<path d="M30 45l13 5M70 45l-13 5" ${L}/>`+ojo(39,57)+ojo(61,57),
  };
  const BOCAS={
    sonrisa:`<path d="M39 67q11 10 22 0" ${L}/>`,
    risa:`<path d="M36 65h28q-2 17-14 17T36 65z" fill="${T}"/><path d="M43 77q7-6 14 0q-7 7-14 0z" fill="#FF6B9E"/>`,
    recta:`<path d="M41 70h18" ${L}/>`,
    ola:`<path d="M37 71q4-6 9 0t9 0t8 0" ${L}/>`,
    lengua:`<path d="M39 67q11 8 22 0" ${L}/><path d="M50 71v7a5 5 0 0 0 10 0v-9z" fill="#FF6B9E" ${R}/>`,
    o:`<ellipse cx="50" cy="73" rx="6" ry="8" fill="${T}"/>`,
    lado:`<path d="M44 71q10 3 17-6" ${L}/>`,
    z:`<ellipse cx="50" cy="70" rx="4" ry="3.5" fill="${T}"/>`,
  };
  const HOJA=`<path d="M50 24q0-9 5-15" ${L}/><path d="M50 20Q32 2 20 14q10 15 30 6z" fill="#6FAF2A" ${R}/>`;
  const EXTRAS={
    hoja:HOJA,
    fiesta:`<path d="M33 27L54 0l13 29q-17-9-34-2z" fill="#FFC94A" ${R}/><path d="M42 16l19 1M37 23l26 3" stroke="#FF4D8D" stroke-width="4"/><circle cx="54" cy="2" r="5" fill="#FF4D8D"/>`,
    gafas:HOJA+`<path d="M24 46h23v7a11 11 0 0 1-23 0zM53 46h23v7a11 11 0 0 1-23 0z" fill="${T}"/><path d="M45 48h10M29 50l5 6" stroke="${B}" stroke-width="0"/><path d="M45 48h10" ${L}/><path d="M30 50l6 0M59 50l6 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
    corona:`<path d="M29 29L25 5l14 10L50 0l11 15L75 5l-4 24q-21-8-42 0z" fill="#FFC94A" ${R}/><circle cx="50" cy="17" r="3.5" fill="#FF4D8D"/>`,
    hielo:`<path d="M26 29q-3-18 17-20l2-7h10l2 7q20 2 17 20q-24-9-48 0z" fill="#8FE3F5" ${R}/><path d="M43 10h14" ${L}/><path d="M36 20l6-3" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    bigote:HOJA+`<path d="M50 65q-9-8-16 0q-4 4-9 1q5 11 16 8q6-1 9-6q3 5 9 6q11 3 16-8q-5 3-9-1q-7-8-16 0z" fill="${T}"/>`,
    antifaz:HOJA+`<path d="M18 44q32 9 64 0q2 19-13 21q-10 1-19-8q-9 9-19 8Q16 63 18 44z" fill="#FF4D8D" ${R}/><circle cx="37" cy="54" r="6" fill="${B}"/><circle cx="63" cy="54" r="6" fill="${B}"/>${ojo(38)}${ojo(64)}`,
    chistera:`<path d="M33 24L30 0h40l-3 24z" fill="${T}"/><path d="M19 27q31-10 62 0" stroke="${T}" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M32 17h36" stroke="#FF4D8D" stroke-width="6"/>`,
    cascos:`<path d="M15 54Q12 14 50 14t35 40" fill="none" stroke="${T}" stroke-width="7"/><rect x="6" y="46" width="15" height="24" rx="7" fill="#FFC94A" ${R}/><rect x="79" y="46" width="15" height="24" rx="7" fill="#FFC94A" ${R}/>`,
    vaquero:`<path d="M31 26q0-24 11-22q8 5 16 0q11-2 11 22z" fill="#C07A3E" ${R}/><path d="M8 20q42 16 84 0q-8 18-42 16T8 20z" fill="#C07A3E" ${R}/>`,
    lazo:`<path d="M50 20L27 6v28zM50 20L73 6v28z" fill="#FF4D8D" ${R}/><circle cx="50" cy="20" r="6.5" fill="#FF4D8D" ${R}/>`,
    tirita:HOJA+`<g transform="rotate(-28 70 38)"><rect x="57" y="32" width="26" height="12" rx="6" fill="#FFD9B0" ${R}/><path d="M70 36v4" stroke="${T}" stroke-width="3" stroke-linecap="round"/></g>`,
    zetas:HOJA+`<path d="M76 8h12L76 22h12M66 24h7l-7 8h7" ${L}/>`,
    lagrimas:HOJA+`<path d="M24 58q-9 12-2 15t7-7zM76 58q9 12 2 15t-7-7z" fill="#8FE3F5" ${R}/>`,
    nariz:HOJA+`<path d="M50 60q24-4 42-1q4 6-2 8q-20 2-40-1z" fill="#FFB65C" ${R}/>`,
  };
  // id: [color, ojos, boca, extra]
  const UVAS={
    u1:['#C8F250','felices','risa','fiesta'], u2:['#B58CFF','','sonrisa','gafas'], u3:['#FF9CC2','guino','lengua','corona'],
    u4:['#9DB8FF','dormidos','ola','hielo'], u5:['#FFB65C','listo','','bigote'], u6:['#7BE0A8','','lado','antifaz'],
    u7:['#FF8F7A','listo','lado','chistera'], u8:['#7FDDF0','felices','sonrisa','cascos'], u9:['#FFE066','guino','sonrisa','vaquero'],
    u10:['#E58CF0','felices','o','lazo'], u11:['#A5D94C','mareo','ola','tirita'], u12:['#C9B3FF','dormidos','z','zetas'],
  };
  const REAC={
    risa:['#FFE066','felices','risa','lagrimas'], amor:['#FF9CC2','amor','sonrisa','hoja'], susto:['#9DB8FF','susto','o','hoja'],
    asco:['#A5D94C','mareo','lengua','hoja'], trola:['#FFB65C','listo','sonrisa','nariz'],
  };
  const pinta=([c,o,b,x])=>`<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="59" r="37" fill="${c}"/><path d="M50 96a37 37 0 0 0 36-46q-6 30-44 36q-12 2-20-2q11 12 28 12z" fill="${T}" opacity=".14"/><circle cx="50" cy="59" r="37" fill="none" ${R}/><ellipse cx="29" cy="40" rx="6" ry="4" transform="rotate(-40 29 40)" fill="#fff" opacity=".75"/>${OJOS[o]||''}${BOCAS[b]||''}${EXTRAS[x]||''}</svg>`;
  const ids=Object.keys(UVAS);
  // los avatares antiguos eran emoticonos: se les asigna siempre la misma uva
  const id=a=>UVAS[a]?a:ids[[...String(a)].reduce((n,c)=>n+c.codePointAt(0),0)%ids.length];

  const ico=(d,v=48)=>`<svg class="ico" viewBox="0 0 ${v} ${v}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const P={ // .r = relleno de color; .n = relleno de tinta
    houdini:'<path class="r" d="M14 9h20l-2 24H16z"/><path d="M5 33q19 9 38 0M15.5 25h17"/>',
    llegando:'<circle class="r" cx="24" cy="27" r="15"/><path d="M24 18v9l6 5M12 7L5 13M36 7l7 6M14 39l-4 4M34 39l4 4"/>',
    excusa:'<path class="r" d="M8 9q16 6 32 0v15q0 16-16 19Q8 40 8 24z"/><path d="M15 21q3-4 6 0M27 21q3-4 6 0M16 29q8 9 16 0"/>',
    rata:'<circle class="r" cx="12" cy="14" r="8"/><circle class="r" cx="36" cy="14" r="8"/><path class="r" d="M24 42Q8 32 12 19q12-9 24 0q4 13-12 23z"/><path d="M4 31l9 1M5 39l10-3M44 31l-9 1M43 39l-10-3"/><circle class="n" cx="19" cy="25" r="1.5"/><circle class="n" cx="29" cy="25" r="1.5"/><circle class="n" cx="24" cy="39" r="2"/>',
    fantasma:'<path class="r" d="M9 43V21a15 15 0 0 1 30 0v22l-5-5-5 5-5-5-5 5-5-5z"/><circle class="n" cx="19" cy="21" r="1.8"/><circle class="n" cx="29" cy="21" r="1.8"/><ellipse class="n" cx="24" cy="29" rx="2.5" ry="3"/>',
    idea:'<path class="r" d="M17 35q0-5-4-9a14 14 0 1 1 22 0q-4 4-4 9z"/><path d="M18 41h12M26 12l-6 9h8l-5 8"/>',
    bailarin:'<path d="M24 3v8"/><circle class="r" cx="24" cy="27" r="16"/><ellipse cx="24" cy="27" rx="7" ry="16"/><path d="M10 20h28M8 28h32M11 36h26"/>',
    peorligue:'<path class="r" d="M24 42C8 31 4 21 8 14c4-7 13-5 16 2 3-7 12-9 16-2 4 7 0 17-16 28z"/><path d="M24 16l-5 7 9 4-5 7"/>',
    amador:'<path class="n" d="M4 17h17v6a8.500 8.500 0 0 1-17 0zM27 17h17v6a8.500 8.500 0 0 1-17 0z"/><path d="M20 19q4-3 8 0M16 38q9 5 17-4"/><path stroke="#fff" d="M9 21l4 0M32 21l4 0"/>',
    equipo:'<path class="r" d="M16 7L4 14l5 9 4-2v21h22V21l4 2 5-9-12-7q-8 8-16 0z"/><path d="M21 23l4-3v14"/>',
    zombie:'<path class="r" d="M11 19h26l-3 24H14z"/><path d="M9 9l2 10M37 9l-2 10M9 9h30"/><circle cx="20" cy="27" r="2"/><circle cx="28" cy="33" r="2"/><circle cx="21" cy="37" r="1"/><circle cx="27" cy="14" r="1"/>',
    borrachera:'<path class="r" d="M9 17h23v26H9z"/><path d="M32 23h8v14h-8M17 25v11M24 25v11"/><path fill="#fff" d="M8 19q-5-7 3-9 3-7 10-3 8-4 10 3 7 2 2 9-3 3-6 0-3 4-7 0-3 4-6 0-3 3-6 0z"/>',
    cagadon:'<path class="r" d="M23 4q9 6 6 11 9 1 6 10 9 2 7 11-1 7-9 7H15q-8 0-9-7-1-8 7-11-3-8 5-10 6-3 5-11z"/><circle class="n" cx="18" cy="29" r="1.8"/><circle class="n" cx="30" cy="29" r="1.8"/><path d="M18 35q6 5 12 0"/>',
    momento:'<path class="r" d="M6 21h36v22H6z"/><path class="r" d="M6 21L4 13l34-9 2 8z"/><path d="M13 11l6 6M24 8l6 6M20 27l9 5-9 5z"/>',
    mvp:'<path class="r" d="M14 6h20v14a10 10 0 0 1-20 0z"/><path d="M14 11H6q0 11 9 12M34 11h8q0 11-9 12M24 30v6M15 42q0-6 9-6t9 6z"/>',
  };
  const U={
    listo:'<path d="M10 25l10 10 19-22" stroke-width="6"/>', lapiz:'<path d="M9 39l2-10L32 8l8 8-21 21z"/>', idea:P.idea,
    micro:'<rect class="n" x="17" y="4" width="14" height="24" rx="7"/><path d="M10 22a14 14 0 0 0 28 0M24 36v8"/>',
    bajar:'<path d="M24 6v24M14 21l10 10 10-10M8 41h32" stroke-width="5"/>', atras:'<path d="M30 8L14 24l16 16" stroke-width="5"/>',
    batuta:'<path d="M12 40L40 8" stroke-width="4"/><circle class="n" cx="11" cy="41" r="4"/><path d="M6 20q8-10 16 0M28 36q7-8 14 0"/>',
  };
  return{uva:a=>pinta(UVAS[id(a)]),color:a=>UVAS[id(a)][0],ids,reac:k=>pinta(REAC[k]),reacs:Object.keys(REAC),premio:k=>ico(P[k]||P.mvp),ui:k=>ico(U[k])};
})();
