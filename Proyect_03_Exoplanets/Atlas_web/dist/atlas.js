'use strict';
const state={sample:0,one:true,two:true,band:true,physical:false,derived:false,selected:''};
const sampleLabels=['Principal','Mayor precisión','Solo tránsito'];
const predictions=new Map(D.predictions.map(p=>[p.nombre,p]));
const write=(id,html)=>q(id).innerHTML=html;
const on=(id,event,fn)=>q(id).addEventListener(event,fn);
const options=list=>list.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('');
const cards=list=>'<div class="score-grid">'+list.map(([label,val])=>'<div><strong>'+val+'</strong><small>'+label+'</small></div>').join('')+'</div>';
function planetInfo(r){
  return '<strong>'+esc(r.nombre)+'</strong> · '+esc(r.estrella)+'<br>'+esc(method(r.metodo))+' · '+r.anio+'<br>M '+mag(r.M)+' M⊕ · R '+mag(r.R)+' R⊕ · P '+mag(r.P)+' d<br>a '+mag(r.a)+' au · Tₑq '+num(r.T)+' K · clase '+esc(r.tipo)+'<br>Procedencia de la masa · '+esc(r.origen_m);
}
function plotModel(){
  massChart(q('mass-plot'),state,selectPlanet);
  const keys=[['Planetas del ajuste',blue]];
  if(state.one)keys.push(['Una potencia · trazo discontinuo',blue]);
  if(state.two)keys.push(['Dos tramos',peach]);
  if(state.two&&state.band&&state.sample===0)keys.push(['Banda puntual del 95 %','#b08566']);
  if(state.physical)keys.push(['Densidad constante',mint]);
  if(state.derived)keys.push(['Masas derivadas · '+num(derived.length)+' pares',rose]);
  write('mass-legend',legend(keys));
}
function selectPlanet(r){
  state.selected=r.nombre;q('planet-name').value=r.ajuste?r.nombre:'';
  const p=state.sample===0?predictions.get(r.nombre):null;
  write('planet-details',planetInfo(r)+(p?'<br><strong>Radios predichos al retener el grupo '+p.grupo+'</strong><br>Único '+mag(r.R/10**p.simple)+' R⊕ · Tramos '+mag(r.R/10**p.tramos)+' R⊕':''));
  plotModel();
}
function showModel(reset=false){
  const m=D.models[state.sample];
  q('model-label').textContent=num(m.n)+' planetas · '+num(m.estrellas)+' anfitriones';
  q('band').disabled=state.sample!==0||!state.two;
  q('band').closest('label').title='Banda puntual disponible para la muestra principal';
  write('model-stats',cards([['RMSE único [dex]',num(m.RMSE_1,4)],['RMSE tramos [dex]',num(m.RMSE_2,4)],['Nudo [M⊕]',num(m.Mb)],['Pendientes s₁ y s₂',num(m.s1,3)+' / '+num(m.s2,3)]]));
  if(reset){
    state.selected='';q('planet-name').value='';
    write('planet-names',options(samples[state.sample].map(r=>[r.nombre,r.nombre])));
    q('planet-details').textContent='Pulsa un punto o busca un planeta en la lista.';
  }
  plotModel();
}
on('sample','change',e=>{state.sample=Number(e.target.value);showModel(true);});
for(const field of ['one','two','band','physical','derived'])on(field,'change',e=>{
  state[field]=e.target.checked;
  if(field==='derived'&&!state.derived&&state.selected&&!names.get(state.selected).ajuste){
    state.selected='';q('planet-details').textContent='Pulsa un punto o busca un planeta en la lista.';
  }
  showModel();
});
on('find-planet','submit',e=>{
  e.preventDefault();
  const term=q('planet-name').value.trim().toLowerCase();
  const r=samples[state.sample].find(p=>p.nombre.toLowerCase()===term);
  if(r)selectPlanet(r);
  else{state.selected='';q('planet-details').textContent='Ese nombre no aparece en la muestra seleccionada.';plotModel();}
});
showModel(true);

function scoreRow(label,left,right){
  return '<div class="score-row"><span>'+label+'</span><div class="lines" aria-hidden="true"><i style="width:'+100*left/.23+'%"></i><i style="width:'+100*right/.23+'%"></i></div><span>'+num(left,4)+' / '+num(right,4)+'</span></div>';
}
write('folds','<div class="legend">'+legend([['Una potencia',blue],['Dos tramos',peach]])+'</div>'+
  D.validation.map(r=>scoreRow(r.grupo==='Global'?'Global':'Grupo '+esc(r.grupo),r.RMSE_1,r.RMSE_2)).join('')+
  '<p class="muted">RMSE en dex · cada anfitrión pertenece a un solo grupo.</p>');
q('boot-note').textContent='Los percentiles 2,5 y 97,5 del remuestreo pareado de la reducción del RMSE son '+num(tests.bootstrap.low,1)+' % y '+num(tests.bootstrap.high,1)+' %. Se remuestrearon '+num(tests.bootstrap.replicas)+' veces los anfitriones y sus errores retenidos con ambos modelos ya ajustados.';
function temporal(){
  const t=tests.temporal.find(r=>r.cutoff===Number(q('cut').value));
  write('temporal',cards([['RMSE único [dex]',num(t.one,4)],['RMSE tramos [dex]',num(t.two,4)],['Reducción del RMSE',num(t.gain,1)+' %'],['Planetas en prueba',num(t.test)]])+
    '<p>'+num(t.train)+' planetas de '+num(t.train_hosts)+' anfitriones en entrenamiento. '+num(t.test_hosts)+' anfitriones en prueba. '+num(t.excluded)+' planetas descubiertos desde el corte pertenecen a anfitriones ya conocidos y quedaron fuera.</p>');
}
on('cut','change',temporal);temporal();
write('robust',table(['Muestra','Planetas','Nudo [M⊕]','s₁','s₂','RMSE único [dex]','RMSE tramos [dex]'],
  D.models.map((m,i)=>[sampleLabels[i],num(m.n),num(m.Mb),num(m.s1,3),num(m.s2,3),num(m.RMSE_1,4),num(m.RMSE_2,4)])));

let current='metodos';
const modes={};
write('tabs',figures.map(([key,label])=>'<button type="button" role="tab" data-key="'+key+'" id="tab-'+key+'" aria-controls="figure-panel">'+label+'</button>').join(''));
function paintFigure(){gallery(q('figure-view'),current,modes[current]);}
function showFigure(key,focus=false){
  current=key;
  const [,,title,tag,text,note]=figures.find(f=>f[0]===key);
  q('figure-title').textContent=title;q('figure-tag').textContent=tag;
  q('figure-text').textContent=text;q('figure-note').textContent=note;
  q('figure-panel').setAttribute('aria-labelledby','tab-'+key);
  for(const b of q('tabs').children){
    const active=b.dataset.key===key;b.tabIndex=active?0:-1;b.setAttribute('aria-selected',String(active));
    if(active&&focus)b.focus({preventScroll:true});
  }
  const opts=figureOptions[key];
  write('figure-controls',opts?'<label class="stack">Vista<select id="figure-option">'+options(opts)+'</select></label>':'');
  if(opts){
    q('figure-option').value=modes[key]??opts[0][0];modes[key]=q('figure-option').value;
    on('figure-option','change',e=>{modes[key]=e.target.value;paintFigure();});
  }
  paintFigure();
}
on('tabs','click',e=>{const key=e.target.closest('button')?.dataset.key;if(key)showFigure(key);});
on('tabs','keydown',e=>{
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
  const i=figures.findIndex(f=>f[0]===current),n=figures.length;
  e.preventDefault();
  showFigure(figures[e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowLeft'?-1:1)+n)%n][0],true);
});
showFigure(current);

let page=0, filtered=[], sortKey='nombre', direction=1;
const fields=[['nombre','Planeta'],['estrella','Anfitrión'],['metodo','Método'],['anio','Año'],['M','M [M⊕]'],['R','R [R⊕]'],['P','P [d]'],['T','Tₑq [K]'],['tipo','Clase']];
const pageSize=12, collator=new Intl.Collator('es',{numeric:true,sensitivity:'base'});
q('method').insertAdjacentHTML('beforeend',options(D.methods.map(r=>[r.metodo,method(r.metodo)]).sort((a,b)=>collator.compare(a[1],b[1]))));
function catalog(reset=false){
  if(reset){page=0;q('card').hidden=true;}
  const terms=q('search').value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const m=q('method').value,z=q('zone').value,sub=q('scope').value;
  filtered=rows.filter(r=>(!m||r.metodo===m)&&(!z||zone(r.T)===z)&&(!sub||(r.ajuste&&(sub==='fit'||precise(r))))&&
    terms.every(t=>(r.nombre+' '+r.estrella).toLowerCase().includes(t))).sort((a,b)=>{
      const x=sortKey==='metodo'?method(a[sortKey]):a[sortKey], y=sortKey==='metodo'?method(b[sortKey]):b[sortKey];
      if(x==null||y==null)return x==null?(y==null?0:1):-1;
      return direction*(typeof x==='number'?x-y:collator.compare(x,y));
    });
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize));page=Math.max(0,Math.min(page,pages-1));
  q('cat-count').textContent=num(filtered.length)+' de '+num(rows.length)+' planetas';
  q('cat-page').textContent='Página '+num(page+1)+' de '+num(pages);
  q('previous').disabled=page===0;q('next').disabled=page===pages-1;q('csv').disabled=!filtered.length;
  const headers=fields.map(([k,title])=>'<button type="button" data-sort="'+k+'">'+title+(sortKey===k?(direction===1?' ↑':' ↓'):'')+'</button>');
  const values=filtered.slice(page*pageSize,(page+1)*pageSize).map(r=>fields.map(([k])=>{
    if(k==='nombre')return '<button type="button" data-name="'+esc(r.nombre)+'">'+esc(r.nombre)+'</button>';
    if(k==='metodo')return esc(method(r.metodo));
    if(k==='anio')return r.anio;
    if(k==='T')return num(r.T);
    return typeof r[k]==='number'?mag(r[k]):esc(r[k]);
  }));
  write('cat-rows',table(headers,values));
  q('cat-rows').querySelector('[data-sort="'+sortKey+'"]').closest('th').setAttribute('aria-sort',direction===1?'ascending':'descending');
}
on('catalog-filters','input',()=>catalog(true));
on('catalog-filters','submit',e=>e.preventDefault());
on('previous','click',()=>{page--;catalog();});
on('next','click',()=>{page++;catalog();});
on('reset','click',()=>{q('catalog-filters').reset();catalog(true);});
on('cat-rows','click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.sort){
    const k=b.dataset.sort;direction=sortKey===k?-direction:1;sortKey=k;catalog(true);
    q('cat-rows').querySelector('[data-sort="'+k+'"]').focus();
  } else {
    const r=names.get(b.dataset.name);
    write('card',planetInfo(r)+(r.ajuste?'<br><button type="button" data-plot="'+esc(r.nombre)+'">Marcar en el modelo</button>':''));
    q('card').hidden=false;q('card').scrollIntoView({block:'nearest'});
  }
});
on('card','click',e=>{
  const r=names.get(e.target.dataset.plot);if(!r)return;
  q('sample').value='0';state.sample=0;showModel(true);selectPlanet(r);
  q('modelo').scrollIntoView();
});
on('csv','click',()=>{
  const cell=v=>{
    if(v==null)return '';
    if(typeof v==='number')return String(v);
    const raw=String(v);
    return '"'+(/^[\t\n\r=+@-]/.test(raw)?"'":'')+raw.replace(/"/g,'""')+'"';
  };
  const csv=[D.fields,...filtered.map(r=>D.fields.map(k=>r[k]))].map(r=>r.map(cell).join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='seleccion_exoplanetas.csv';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
});
catalog();

write('funnel',D.selection.map(r=>'<div class="bar-row"><span>'+esc(r.paso)+'</span><div class="bar"><i style="width:'+r.porcentaje_bruto+'%"></i></div><span>'+num(r.n)+'</span></div>').join(''));
write('origin-funnel',table(['Registros','Filas'],D.selection.map(r=>[esc(r.paso),num(r.n)])));
q('adql').textContent=D.adql;q('hash').textContent='SHA-256 · '+D.provenance.sha256;q('ddl').textContent=D.schema;
write('schema','<p class="note">'+Object.entries(D.counts).map(([k,v])=>'<code>'+esc(k)+'</code> '+num(v)).join(' · ')+'</p>');
write('dictionary',table(['Campo','Significado'],D.dictionary.map(r=>[esc(r.campo),esc(r.descripcion)])));
const queryMethod='SELECT metodo, COUNT(*) AS n, COUNT(P) AS con_P,\n       AVG(P) AS media_d, SUM(ajuste) AS aptos\nFROM catalogo\nGROUP BY metodo\nORDER BY n DESC;';
const queryTime='WITH RECURSIVE y(t) AS (\n SELECT MIN(anio) FROM planeta UNION ALL\n SELECT t+1 FROM y WHERE t<(SELECT MAX(anio) FROM planeta)\n), f AS (\n SELECT metodo_id, anio, COUNT(*) n FROM planeta\n GROUP BY metodo_id, anio\n)\nSELECT t, m.metodo, COALESCE(n,0) AS nuevos,\n SUM(COALESCE(n,0)) OVER (PARTITION BY m.id ORDER BY t) AS acumulado\nFROM y CROSS JOIN metodo m\nLEFT JOIN f ON f.metodo_id=m.id AND f.anio=t\nORDER BY t DESC, m.metodo;';
function sql(){
  const type=q('sql-type').value;
  q('sql-in').hidden=type!=='mass';
  if(type==='mass'){
    const lo=q('sql-min').valueAsNumber,hi=q('sql-max').valueAsNumber;
    const ok=Number.isFinite(lo)&&Number.isFinite(hi)&&lo>=0&&hi>=lo;
    const set=ok?fit.filter(r=>r.M>=lo&&r.M<=hi).sort((a,b)=>a.M-b.M):[];
    q('sql-code').textContent=D.query.replace(' FROM ','\nFROM ').replace(' WHERE ','\nWHERE ').replace(' ORDER BY ','\nORDER BY ')+';\n\n-- Parámetros '+(ok?'('+lo+', '+hi+')':'pendientes');
    q('sql-plan').textContent='Plan de consulta de SQLite · '+D.plan[0];
    q('sql-count').textContent=ok?num(set.length)+' filas'+(set.length>100?' · primeras 100 visibles':''):'Indica un intervalo válido de masas no negativas.';
    write('sql-rows',table(['Planeta','M [M⊕]','R [R⊕]','Anfitrión'],set.slice(0,100).map(r=>[esc(r.nombre),mag(r.M),mag(r.R),esc(r.estrella)])));
  } else if(type==='method'){
    q('sql-code').textContent=queryMethod;q('sql-plan').textContent='COUNT(P) omite los valores nulos.';
    q('sql-count').textContent=num(D.methods.length)+' técnicas de descubrimiento';
    write('sql-rows',table(['Método','N','Con P','P medio [d]','Aptos'],D.methods.map(r=>[esc(method(r.metodo)),num(r.n),num(r.con_P),num(r.media_d,2),num(r.aptos)])));
  } else {
    const counts=new Map();
    rows.forEach(r=>{const k=r.anio+'|'+r.metodo;counts.set(k,(counts.get(k)||0)+1);});
    const result=D.methods.flatMap(({metodo})=>{
      let sum=0;return lerp(1992,2025,34).map(y=>{const n=counts.get(y+'|'+metodo)||0;sum+=n;return [y,metodo,n,sum];});
    }).sort((a,b)=>b[0]-a[0]||a[1].localeCompare(b[1]));
    q('sql-code').textContent=queryTime;q('sql-plan').textContent='La CTE genera 34 años completos. La ventana acumula por método.';
    q('sql-count').textContent=num(result.length)+' filas · 34 años';
    write('sql-rows',table(['Año','Método','Nuevos','Acumulados'],result.map(([y,m,n,a])=>[y,esc(method(m)),num(n),num(a)])));
  }
}
on('sql-type','change',sql);on('sql-in','input',sql);sql();

const files=[
  ['notebook.ipynb','Cuaderno y resultados'],['astro_project.db','Base relacional SQLite'],
  ['dashboard.pdf','Panel original'],['report.pdf','Informe de trabajo'],
  ['raw_data.csv','Catálogo de referencia'],
  ['requirements.txt','Dependencias'],['consultas.sql','Consultas reproducibles'],
  ['procedencia.json','Trazabilidad'],['predicciones.csv','Residuos retenidos'],
  ['Validacion_Ampliada.pdf','Método y resultados adicionales'],
  ['validacion_temporal.csv','Resultados por año de corte'],['errores_por_masa.csv','Errores por intervalo'],['comparacion_por_grupo.csv','Tres modelos por partición']
];
if(document.documentElement.dataset.offline==='solo'){
  write('downloads','<p class="note">El ZIP del proyecto incluye el cuaderno, la base, las figuras, los PDF, los datos y el código fuente.</p>');
} else {
  const prefix=document.documentElement.dataset.layout==='fuentes'?'../../':'';
  const paths={
    'raw_data.csv':'Exoplanetas/datos/', 'consultas.sql':'Exoplanetas/datos/', 'procedencia.json':'Exoplanetas/datos/',
    'predicciones.csv':'Exoplanetas/tablas/', 'validacion_temporal.csv':'Exoplanetas/tablas/',
    'comparacion_por_grupo.csv':'Exoplanetas/tablas/', 'errores_por_masa.csv':'Exoplanetas/tablas/', 'Validacion_Ampliada.pdf':'Documentacion/'
  };
  write('downloads',files.map(([name,description])=>'<a href="'+prefix+(paths[name]||'Exoplanetas/')+name+'" download>'+name+'<small>'+description+'</small></a>').join(''));
}
const slides=[['inicio','Pregunta científica'],['origen','Origen y criterios de selección'],
  ['censo','Procedencia de la masa','procedencia'],['metodo','Consulta y base relacional'],
  ['modelo','Relación masa–radio'],['fisica','Forma del modelo'],['laboratorio','Elasticidad y densidad implícita'],
  ['evidencia','Predicción en sistemas nuevos'],['comparacion','Dónde mejora el modelo'],['bootstrap','Incertidumbre y sensibilidad'],
  ['censo','Sesgo de selección','metodos'],['censo','Consistencia orbital','kepler'],['conclusiones','Resultados']];
let slide=-1;
function showSlide(i){
  slide=Math.min(slides.length-1,Math.max(0,i));
  const [id,label,figure]=slides[slide];if(figure)showFigure(figure);
  q('slide-progress').textContent=(slide+1)+' / '+slides.length+' · '+label;
  q('prev-slide').disabled=slide===0;q('next-slide').disabled=slide===slides.length-1;
  q(id).scrollIntoView({block:'start'});
}
function end(){
  slide=-1;q('presentation').hidden=true;document.body.classList.remove('exposing');
  q('presentar').focus({preventScroll:true});
}
on('presentar','click',()=>{q('presentation').hidden=false;document.body.classList.add('exposing');showSlide(0);q('next-slide').focus({preventScroll:true});});
on('prev-slide','click',()=>showSlide(slide-1));on('next-slide','click',()=>showSlide(slide+1));on('end-slide','click',end);
document.addEventListener('keydown',e=>{
  if(slide<0)return;
  if(e.key==='Escape'){end();return;}
  if(e.target.closest('input,select,textarea,[role=tablist]'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();showSlide(slide+(e.key==='ArrowRight'?1:-1));}
});
let resize;
window.addEventListener('resize',()=>{clearTimeout(resize);resize=setTimeout(()=>{plotModel();paintFigure();},100);});
