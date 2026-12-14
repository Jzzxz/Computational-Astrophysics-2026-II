'use strict';
const D = window.ATLAS;
const tests = window.PRUEBAS;
const q = id => document.getElementById(id);
const formatters = new Map();
function num(value, digits=0) {
  if (value == null) return '—';
  if (!formatters.has(digits)) formatters.set(digits,new Intl.NumberFormat('es-CO',{minimumFractionDigits:digits,maximumFractionDigits:digits,useGrouping:'always'}));
  return formatters.get(digits).format(value);
}
const mag = v => v == null ? '—' : num(v, Math.abs(v)<1?3:2);
const esc = v => String(v ?? '—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const rows = D.catalog.map(row=>Object.fromEntries(D.fields.map((key,i)=>[key,row[i]])));
const names = new Map(rows.map(row=>[row.nombre,row]));
const fit = rows.filter(row=>row.ajuste===1);
const precise = row => row.em != null && row.er != null && row.em<=.3 && row.er<=.1;
const samples = [fit,fit.filter(precise),fit.filter(row=>row.metodo==='Transit')];
const derived = rows.filter(row=>row.origen_m==='M-R relationship' && row.M && row.R);
const period = rows.filter(row=>row.r_pub && row.P && row.R);
const spectra = rows.filter(row=>row.r_pub && row.R && row.tipo);
const colors = ['#bde4d7','#a5c2fc','#ffc49b','#f2a5ba','#a2abc4'];
const [mint,blue,peach,rose,gray] = colors;
const methodNames = {Transit:'Tránsito','Radial Velocity':'Velocidad radial',Microlensing:'Microlente',Imaging:'Imagen',Astrometry:'Astrometría','Transit Timing Variations':'Variación en tiempos de tránsito','Eclipse Timing Variations':'Variación en tiempos de eclipse','Pulsar Timing':'Cronometría de púlsar','Pulsation Timing Variations':'Variación en pulsaciones','Disk Kinematics':'Cinemática de disco','Orbital Brightness Modulation':'Modulación del brillo orbital'};
const method = key => methodNames[key] || key;
const majors = ['Transit','Radial Velocity','Microlensing','Imaging'];
const groupNames = [...majors.map(method),'Otros'];
const group = m => majors.includes(m) ? majors.indexOf(m) : 4;
const zone = t => t == null?'Sin dato':t<273?'Fría':t<373?'Templada':'Caliente';
const extent = (values,pad=.08) => [10**(Math.log10(Math.min(...values))-pad),10**(Math.log10(Math.max(...values))+pad)];
const lerp = (start,end,count) => Array.from({length:count},(_,i)=>start+(end-start)*i/(count-1));
const quantile = (values,p) => {
  const x=p*(values.length-1),i=Math.floor(x);
  return values[i]+(values[Math.ceil(x)]-values[i])*(x-i);
};
const legend = pairs => pairs.map(([name,color])=>'<span><i style="--key:'+color+'"></i>'+esc(name)+'</span>').join('');
function table(headers, content) {
  return '<table><thead><tr>'+headers.map(h=>'<th scope="col">'+h+'</th>').join('')+'</tr></thead><tbody>'+
    (content.length?content.map(row=>'<tr>'+row.map(cell=>'<td>'+cell+'</td>').join('')+'</tr>').join(''):'<tr><td colspan="'+headers.length+'">Sin coincidencias</td></tr>')+'</tbody></table>';
}
function axis(root, opts) {
  const tooltip=document.createElement('div');
  tooltip.className='tooltip';tooltip.hidden=true;
  const canvas=document.createElement('canvas');
  canvas.setAttribute('role','img');canvas.setAttribute('aria-label',opts.xLabel+' y '+opts.yLabel);
  root.replaceChildren(canvas,tooltip);
  const {width:w,height:h}=canvas.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  const ctx=canvas.getContext('2d');ctx.scale(d,d);
  const l=w>500?64:52,r=w-15,t=15,b=h-48;
  const trans = (v,m) => m==='log'?Math.log10(v):m==='symlog'?Math.sign(v)*(Math.abs(v)<=1?Math.abs(v):1+Math.log10(Math.abs(v))):v;
  function position(v, domain, scale) {
    return (trans(v,scale)-trans(domain[0],scale))/(trans(domain[1],scale)-trans(domain[0],scale));
  }
  const X=v=>l+(r-l)*position(v,opts.x,opts.xScale);
  const Y=v=>b-(b-t)*position(v,opts.y,opts.yScale);
  function ticks(range,mode) {
    if(mode==='log') return Array.from({length:19},(_,i)=>10**(i-8)).filter(v=>v>=range[0]&&v<=range[1]);
    if(mode==='symlog')return [-1000,-100,-10,-1,0,1,10,100,1000].filter(v=>v>=range[0]&&v<=range[1]);
    const raw=(range[1]-range[0])/5, base=10**Math.floor(Math.log10(raw));
    const step=[1,2,2.5,5,10].find(z=>z>=raw/base)*base;
    const result=[];
    for(let i=Math.ceil(range[0]/step);i*step<=range[1]+step*1e-9;i++)result.push(i*step);
    return result;
  }
  const tick = v => opts.year ? String(v) : Number.isInteger(v) ? num(v) : Math.abs(v)<.1 ? num(v,3) : num(v,2);
  ctx.fillStyle='#111827';ctx.fillRect(l,t,r-l,b-t);
  ctx.strokeStyle='#303b50';ctx.fillStyle='#c9d3e5';ctx.lineWidth=1;ctx.font=(w<500?11:13)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='top';
  const xt=opts.xticks||ticks(opts.x,opts.xScale);
  xt.forEach((v,i)=>{ctx.beginPath();ctx.moveTo(X(v),t);ctx.lineTo(X(v),b);ctx.stroke();if(w>560||xt.length<7||i%2===0)ctx.fillText(opts.xLabels?.[i]??tick(v),X(v),b+7);});
  ctx.textAlign='right';ctx.textBaseline='middle';
  (opts.yticks||ticks(opts.y,opts.yScale)).forEach(v=>{ctx.beginPath();ctx.moveTo(l,Y(v));ctx.lineTo(r,Y(v));ctx.stroke();ctx.fillText(Number.isInteger(v)?num(v):num(v,2),l-6,Y(v));});
  ctx.textAlign='center';ctx.fillText(opts.xLabel,(l+r)/2,h-12);
  ctx.save();ctx.translate(10,(t+b)/2);ctx.rotate(-Math.PI/2);ctx.fillText(opts.yLabel,0,0);ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(l,t,r-l,b-t);ctx.clip();
  return {ctx,X,Y,canvas,tooltip,end:()=>ctx.restore()};
}
function plotLine(A, points, color, width=2, dash=[]) {
  A.ctx.beginPath();
  points.forEach(([x,y],i)=>i?A.ctx.lineTo(A.X(x),A.Y(y)):A.ctx.moveTo(A.X(x),A.Y(y)));
  A.ctx.strokeStyle=color;A.ctx.lineWidth=width;A.ctx.setLineDash(dash);A.ctx.stroke();A.ctx.setLineDash([]);
}
function polygon(A, points, color) {
  A.ctx.beginPath();
  points.forEach(([x,y],i)=>i?A.ctx.lineTo(A.X(x),A.Y(y)):A.ctx.moveTo(A.X(x),A.Y(y)));
  A.ctx.closePath();A.ctx.fillStyle=color;A.ctx.fill();
}
function dots(A, points, color, size=2) {
  if(typeof color!=='function') A.ctx.fillStyle=color;
  for(const v of points){
    if(typeof color==='function')A.ctx.fillStyle=color(v);
    A.ctx.beginPath();A.ctx.arc(A.X(v[0]),A.Y(v[1]),size,0,2*Math.PI);A.ctx.fill();
  }
}
function interval(A, values, color) {
  polygon(A,values.map(r=>[r[0],r[1]]).concat([...values].reverse().map(r=>[r[0],r[2]])),color);
}
function hover(A, points, details, onSelect) {
  const xy=points.map(p=>[A.X(p[0]),A.Y(p[1]),p]);
  function nearest(e) {
    const rect=A.canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
    let best=null,min=196;
    for(const [px,py,item] of xy){
      const dist=(px-x)**2+(py-y)**2;
      if(dist<min){best=item;min=dist;}
    }
    return {best,x,y,rect};
  }
  A.canvas.addEventListener('pointermove',e=>{
    const {best,x,y,rect}=nearest(e);A.tooltip.hidden=!best;
    A.canvas.style.cursor=best&&onSelect?'pointer':'crosshair';
    if(best){
      A.tooltip.innerHTML=details(best);
      A.tooltip.style.left=Math.max(0,Math.min(x+12,rect.width-A.tooltip.offsetWidth))+'px';
      A.tooltip.style.top=Math.max(0,Math.min(y+12,rect.height-A.tooltip.offsetHeight))+'px';
    }
  });
  A.canvas.addEventListener('pointerleave',()=>{A.tooltip.hidden=true;});
  if(onSelect)A.canvas.addEventListener('click',e=>{const {best}=nearest(e);if(best)onSelect(best[2]);});
}
const mp = row => [row.M,row.R,row];
const massPoints = fit.concat(derived);
const massAxes = {x:extent(massPoints.map(r=>r.M)),y:extent(massPoints.map(r=>r.R)),xScale:'log',yScale:'log',xLabel:'Masa planetaria [M⊕]',yLabel:'Radio planetario [R⊕]'};
const pointText = ([x,y,r])=>'<strong>'+esc(r.nombre)+'</strong><br>'+mag(x)+' M⊕ · '+mag(y)+' R⊕';
const logPred = (m,M,two) => {
  const x=Math.log10(M);
  return two?m.b+m.s1*x+(m.s2-m.s1)*Math.max(0,x-Math.log10(m.Mb)):m.b0+m.s*x;
};
function massChart(root, state, onSelect) {
  const m=D.models[state.sample], sample=samples[state.sample];
  const A=axis(root,massAxes), measured=sample.map(mp), synthetic=state.derived?derived.map(mp):[];
  dots(A,synthetic,'rgba(242,165,186,.43)',2);
  if(state.two&&state.band&&state.sample===0)interval(A,D.band,'rgba(255,196,155,.34)');
  dots(A,measured,'rgba(165,194,252,.51)',2.05);
  const min=Math.min(...sample.map(r=>r.M)),max=Math.max(...sample.map(r=>r.M));
  const x=lerp(Math.log10(min),Math.log10(max),160).map(v=>10**v);
  if(state.physical)plotLine(A,x.map(M=>[M,Math.cbrt(M)]),mint,1.8,[3,4]);
  if(state.one)plotLine(A,x.map(M=>[M,10**logPred(m,M,false)]),blue,2.1,[7,4]);
  if(state.two){
    plotLine(A,x.concat(m.Mb).sort((a,b)=>a-b).map(M=>[M,10**logPred(m,M,true)]),peach,2.8);
    plotLine(A,[[m.Mb,massAxes.y[0]],[m.Mb,massAxes.y[1]]],peach,1,[4,4]);
  }
  if(state.selected){
    const target=names.get(state.selected);
    if(target&&(sample.includes(target)||(state.derived&&derived.includes(target)))){
      A.ctx.beginPath();A.ctx.arc(A.X(target.M),A.Y(target.R),6.5,0,2*Math.PI);
      A.ctx.strokeStyle='white';A.ctx.lineWidth=2;A.ctx.stroke();
    }
  }
  A.end();
  hover(A,measured.concat(synthetic),p=>pointText(p)+(p[2].ajuste?'':'<br>Masa derivada'),onSelect);
}

const figures = [
 ['metodos','Métodos','Métodos de descubrimiento','Sectores y barras · opción D','Compara la composición del censo con la muestra que admite el ajuste.','El tránsito representa 74,6 % del censo y 96,1 % del ajuste. Los denominadores cambian porque medir simultáneamente masa y radio exige más información.'],
 ['tiempo','Cronología','Descubrimientos por año','Cronología · opción D','Alterna entre los nuevos descubrimientos de cada año y el total que se acumula.','El pico de 2016 recoge 1.501 planetas atribuidos a ese año. La cronología refleja campañas, publicación y actualización del catálogo.'],
 ['periodo','Periodo y radio','Periodo orbital y radio','Dispersión · opción D','4.542 pares con radio de referencia admitida. Ambos ejes son logarítmicos.','Los planetas cercanos a su estrella tienen mayor probabilidad geométrica de transitar, a igualdad de los demás parámetros. Las campañas y sus límites instrumentales moldean la muestra.'],
 ['masa','Masa y radio','Comparación de los dos ajustes','Dispersión y ajustes · opción D','Masa y radio en unidades terrestres. La línea vertical muestra el cambio de pendiente estimado.','El error disminuye cuando se evalúan anfitriones retenidos. La banda principal cuantifica la variabilidad de la curva al remuestrear anfitriones.'],
 ['temperatura','Temperatura','Temperatura de equilibrio','Histograma · opción D','5.575 temperaturas puntuales en intervalos de 100 K. Hay 457 registros sin esa magnitud.','273 y 373 K son umbrales descriptivos. La temperatura de equilibrio depende de supuestos de irradiación, albedo y redistribución térmica.'],
 ['espectros','Tipos estelares','Radio por clase espectral','Diagramas de caja · opción D','1.171 pares con clase estelar y radio admitido. El eje vertical es logarítmico.','Compara los tamaños de cada grupo. Una clase con un único objeto se muestra como punto. La selección dificulta inferir una relación intrínseca.'],
 ['residuos','Residuos','Dónde se equivocan los modelos','Diagnóstico · predicciones retenidas','Cada punto representa la mediana de un decil de masa. Las bandas están entre los percentiles 16 y 84.','Un residuo negativo indica sobrepredicción del radio. Evalúa dónde cambia el signo y cuánto se dispersan los errores.'],
 ['mapa','Correlaciones','Correlaciones en logaritmos','Diagnóstico · Pearson','La matriz usa las mismas 1.435 observaciones completas del ajuste en todas las celdas.','Periodo y semieje pueden estar vinculados por la forma de cálculo. Una correlación alta invita a verificar la dependencia entre campos.'],
 ['kepler','Kepler','Consistencia del semieje orbital','Diagnóstico · tercera ley de Kepler','1.216 planetas del ajuste con una estrella registrada. La escala vertical se comprime fuera de ±1 %.','KOI-2513.01 tiene 0,500 au en el catálogo frente a 0,136 au reconstruidas. El caso pide cotejar referencias, unidades y supuestos.'],
 ['procedencia','Procedencia','Qué ocurre con las masas derivadas','Diagnóstico · posible circularidad','Contrasta los pares del ajuste con los pares cuya masa procede de una relación masa–radio.','Si incorporas al entrenamiento masas inferidas del radio, parte de la relación puede reproducir la regla usada para completar el catálogo.']
];
const figureOptions = {
 metodos:[['','Censo completo'],['fit','Ajuste principal']],
 tiempo:[['','Acumulados'],['annual','Por año']],
 periodo:[['','Todas las zonas'],['Fría','Fría'],['Templada','Templada'],['Caliente','Caliente'],['Sin dato','Sin temperatura']],
 masa:[['0','Principal'],['1','Mayor precisión'],['2','Solo tránsito']],
 procedencia:[['','Ambas procedencias'],['fit','Ajuste'],['derived','Masas derivadas']]
};
function gallery(root,key,mode='') {
  const title=figures.find(f=>f[0]===key)[2];
  if(key==='metodos'){
    const records=mode==='fit'?fit:rows, values=Array(5).fill(0);
    records.forEach(r=>values[group(r.metodo)]++);
    let offset=0;
    const conic=values.map((v,i)=>{const low=offset;offset+=100*v/records.length;return colors[i]+' '+low+'% '+offset+'%';}).join(',');
    root.innerHTML='<div class="method-grid"><div class="donut" role="img" aria-label="Gráfico de sectores por método" style="background:conic-gradient('+conic+')"><div>'+num(records.length)+'<small>planetas</small></div></div><div>'+values.map((v,i)=>'<div class="bar-row"><span>'+groupNames[i]+'</span><span class="bar"><i style="width:'+100*v/Math.max(...values)+'%;--key:'+colors[i]+'"></i></span><span>'+num(v)+' · '+num(100*v/records.length,1)+' %</span></div>').join('')+'</div></div>';
    return;
  }
  if(key==='mapa'){
    const labels=['P','a','Mₚ','Rₚ','Tₑq','M★'];
    root.innerHTML='<div class="matrix"><b></b>'+labels.map(x=>'<b>'+x+'</b>').join('')+D.corr.map((row,i)=>'<b>'+labels[i]+'</b>'+row.map((v,j)=>{
      const hue=v<0?10:197, light=20+Math.abs(v)*20;
      return '<button type="button" data-i="'+i+'" data-j="'+j+'" aria-label="'+labels[i]+' y '+labels[j]+', '+num(v,3)+'" style="background:hsl('+hue+' 42% '+light+'%)">'+num(v,2)+'</button>';
    }).join('')).join('')+'</div><p class="matrix-info" aria-live="polite">Selecciona una celda para ver el coeficiente con tres decimales.</p>';
    root.querySelectorAll('.matrix button').forEach(btn=>btn.addEventListener('click',()=>{
      const {i,j}=btn.dataset;
      root.querySelector('.matrix-info').textContent=labels[i]+' y '+labels[j]+' · Pearson r = '+num(D.corr[i][j],3)+' · 1.435 filas';
    }));return;
  }
  root.innerHTML='<div class="chart" aria-label="'+esc(title)+'"></div><div class="legend"></div>';
  const canvas=root.firstElementChild, keyBox=root.lastElementChild;
  if(key==='masa'){
    massChart(canvas,{sample:Number(mode),one:true,two:true,band:true});
    keyBox.innerHTML=legend([['Una potencia',blue],['Dos tramos',peach],...(Number(mode)===0?[['Bootstrap 95 %','#b08566']]:[])]);
    return;
  }
  if(key==='tiempo'){
    const annual=mode==='annual', hist=lerp(1992,2025,34).map(t=>[t,0,0,0,0,0]);
    rows.forEach(r=>hist[r.anio-1992][1+group(r.metodo)]++);
    if(!annual)for(let i=1;i<hist.length;i++)for(let j=1;j<6;j++)hist[i][j]+=hist[i-1][j];
    const totals=hist.map(([year,...counts])=>[year,counts.reduce((a,b)=>a+b,0)]);
    const A=axis(canvas,{x:[1992,2025],y:[0,annual?1600:6500],xticks:[1992,1997,2002,2007,2012,2017,2022,2025],year:true,xLabel:'Año de descubrimiento',yLabel:annual?'Planetas por año':'Planetas acumulados'});
    const step = list => list.flatMap(([a,b],i)=>i?[[a,list[i-1][1]],[a,b]]:[[a,b]]);
    groupNames.forEach((_,i)=>plotLine(A,step(hist.map(r=>[r[0],r[i+1]])),colors[i],1.9));
    plotLine(A,step(totals),'#f5f0ec',2,[5,4]);A.end();
    hover(A,totals,([year,total])=>'<strong>'+year+'</strong><br>'+num(total)+' planetas');
    keyBox.innerHTML=legend([['Total','#f5f0ec'],...groupNames.map((x,i)=>[x,colors[i]])]);return;
  }
  if(key==='periodo'){
    const visible=period.filter(r=>!mode||zone(r.T)===mode);
    const A=axis(canvas,{x:extent(period.map(r=>r.P)),y:extent(period.map(r=>r.R)),xScale:'log',yScale:'log',xLabel:'Periodo orbital [días]',yLabel:'Radio [R⊕]'});
    const tc = t => t==null?gray:'hsl('+Math.max(18,Math.min(240,275-81*(Math.log10(t)-1.35)))+' 83% 69%)';
    const points=visible.map(r=>[r.P,r.R,r]);dots(A,points,p=>tc(p[2].T),1.8);A.end();
    hover(A,points,([x,y,r])=>'<strong>'+esc(r.nombre)+'</strong><br>'+mag(x)+' d · '+mag(y)+' R⊕<br>'+num(r.T)+' K');
    keyBox.innerHTML=legend([['100 K',tc(100)],['500 K',tc(500)],['1.000 K',tc(1000)],['3.000 K',tc(3000)],['Sin dato',gray]])+' <span>'+num(points.length)+' pares visibles</span>';return;
  }
  if(key==='temperatura'){
    const valid=rows.filter(r=>r.T!=null), max=Math.floor(Math.max(...valid.map(r=>r.T))/100)+1;
    const bins=Array.from({length:max},(_,i)=>[100*i,0,0,0]);
    valid.forEach(r=>{bins[Math.floor(r.T/100)][r.T<273?1:r.T<373?2:3]++;});
    const peak=Math.max(...bins.map(([,a,b,c])=>a+b+c));
    const A=axis(canvas,{x:[0,100*max],y:[0,peak*1.12],xLabel:'Temperatura de equilibrio [K]',yLabel:'Planetas por intervalo de 100 K'});
    bins.forEach(([x,...ns])=>{let start=0;ns.forEach((v,i)=>{polygon(A,[[x,start],[x+95,start],[x+95,start+v],[x,start+v]],[blue,mint,peach][i]);start+=v;});});
    [273,373].forEach(x=>plotLine(A,[[x,0],[x,peak*1.12]],'#fff',1,[4,4]));A.end();
    hover(A,bins.filter(([,a,b,c])=>a+b+c).map(([x,a,b,c])=>[x+50,a+b+c,[x,a,b,c]]),([,,[x,a,b,c]])=>'<strong>['+x+', '+(x+100)+') K</strong><br>'+a+' fríos · '+b+' templados · '+c+' calientes');
    keyBox.innerHTML=legend([['Fría <273 K · 508',blue],['Templada [273, 373) K · 350',mint],['Caliente ≥373 K · 4.717',peach]]);return;
  }
  if(key==='espectros'){
    const types='OBAFGKM'.split('').map(type=>[type,spectra.filter(r=>r.tipo===type)]).filter(([,r])=>r.length);
    const A=axis(canvas,{x:[-.65,types.length-.35],y:extent(spectra.map(r=>r.R)),yScale:'log',xticks:types.map((_,i)=>i),xLabels:types.map(([t,z])=>t+' ('+z.length+')'),xLabel:'Clase espectral (planetas)',yLabel:'Radio [R⊕]'});
    const points=[];
    types.forEach(([,r],i)=>{
      const cloud=r.map((row,j)=>[i+.35*((j*.6180339)%1-.5),row.R,row]);
      points.push(...cloud);dots(A,cloud,'rgba(165,194,252,.48)',2);
      const values=r.map(row=>row.R).sort((a,b)=>a-b);
      if(values.length<2)return;
      const [lo,md,hi]=[.25,.5,.75].map(p=>quantile(values,p)),d=hi-lo;
      const within=values.filter(v=>v>=lo-1.5*d&&v<=hi+1.5*d);
      polygon(A,[[i-.2,lo],[i+.2,lo],[i+.2,hi],[i-.2,hi]],'rgba(189,228,215,.77)');
      plotLine(A,[[i-.2,md],[i+.2,md]],'#15283a',2.3);
      for(const [start,end] of [[lo,within[0]],[hi,within.at(-1)]]){
        plotLine(A,[[i,start],[i,end]],mint,1.4);
        plotLine(A,[[i-.08,end],[i+.08,end]],mint,1.4);
      }
    });
    A.end();hover(A,points,([,y,r])=>'<strong>'+esc(r.nombre)+'</strong><br>Clase '+esc(r.tipo)+' · '+mag(y)+' R⊕');
    keyBox.innerHTML=legend([['Rango intercuartílico',mint],['Planetas',blue]]);return;
  }
  if(key==='residuos'){
    const x=extent(D.bins.map(b=>b[1])), errors=D.bins.flatMap(b=>[...b[2],...b[3]]), max=Math.max(...errors.map(Math.abs))*1.1;
    const A=axis(canvas,{x,y:[-max,max],xScale:'log',xLabel:'Masa mediana del decil [M⊕]',yLabel:'log₁₀(R observado / R predicho) [dex]'});
    plotLine(A,[[x[0],0],[x[1],0]],gray,1,[4,4]);
    let dotsAll=[];
    [[2,blue,'rgba(165,194,252,.24)','Una potencia'],[3,peach,'rgba(255,196,155,.24)','Dos tramos']].forEach(([i,c,shade,label])=>{
      interval(A,D.bins.map(b=>[b[1],b[i][0],b[i][2]]),shade);
      const pts=D.bins.map(b=>[b[1],b[i][1],[b[0],label]]);
      plotLine(A,pts,c);dots(A,pts,c,3.4);dotsAll=dotsAll.concat(pts);
    });
    A.end();hover(A,dotsAll,([x,y,[count,label]])=>'<strong>'+label+'</strong><br>'+mag(x)+' M⊕ · '+num(y,3)+' dex · n = '+count);
    keyBox.innerHTML=legend([['Una potencia',blue],['Dos tramos',peach]]);return;
  }
  if(key==='kepler'){
    const x=extent(D.orb.map(r=>r.P)), ms=D.orb.map(r=>r.desvio_pct);
    const A=axis(canvas,{x,y:[Math.min(-1,Math.min(...ms)*1.12),Math.max(...ms)*1.12],xScale:'log',yScale:'symlog',xLabel:'Periodo orbital [días]',yLabel:'100(a / aₖ − 1) [%]'});
    const pts=D.orb.map(r=>[r.P,r.desvio_pct,r]);plotLine(A,[[x[0],0],[x[1],0]],gray,1,[4,4]);
    dots(A,pts,'rgba(189,228,215,.58)');dots(A,pts.slice(0,1),peach,4.6);A.end();
    hover(A,pts,([,y,r])=>'<strong>'+esc(r.nombre)+'</strong><br>'+num(y,2)+' % · a '+mag(r.a)+' au · aₖ '+mag(r.aK)+' au');
    keyBox.innerHTML=legend([['Planetas del control',mint],['KOI-2513.01',peach]])+'<span>Mediana absoluta '+num(D.kepler[0],3)+' %</span>';return;
  }
  const A=axis(canvas,massAxes), pts=mode==='fit'?[]:derived.map(mp), selected=mode==='derived'?[]:fit.map(mp);
  dots(A,pts,'rgba(242,165,186,.5)');dots(A,selected,'rgba(165,194,252,.54)');A.end();
  hover(A,pts.concat(selected),pointText);
  keyBox.innerHTML=legend([['Masas derivadas · '+num(pts.length)+' visibles',rose],['Pares del ajuste · '+num(selected.length)+' visibles',blue]]);
}
