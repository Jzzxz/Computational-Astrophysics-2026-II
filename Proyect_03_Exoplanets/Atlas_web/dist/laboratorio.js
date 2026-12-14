'use strict';
const E=window.EVIDENCIA_FISICA;
const modelNames=['Densidad constante (s = 1/3)','Una potencia','Dos tramos'];
const statKeys=['fijo','simple','tramos'];
const statColors=[mint,blue,peach];
const massText=m=>num(m,m<1?3:m<20?2:0);
function powerRadius(m,b,s){return 10**(b+s*Math.log10(m));}
function radiusPieces(m,model){
  const x=Math.log10(m),k=Math.log10(model.Mb);
  return 10**(model.b+model.s1*x+(model.s2-model.s1)*Math.max(0,x-k));
}
const labBounds=samples.map(set=>[Math.min(...set.map(r=>r.M)),Math.max(...set.map(r=>r.M))]);
const labButtons=[['lab-earth',1],['lab-ten',10],['lab-break','nudo'],['lab-jupiter',317.8]];
function updateLab(changeRange=false){
  const i=Number(q('lab-sample').value), model=D.models[i], slider=q('lab-mass');
  const [lo,hi]=labBounds[i];
  if(changeRange){
    slider.min=Math.log10(lo);slider.max=Math.log10(hi);
    slider.value=Math.min(Number(slider.max),Math.max(Number(slider.min),Number(slider.value)));
  }
  const m=10**Number(slider.value);
  slider.setAttribute('aria-valuetext',massText(m)+' masas terrestres');
  q('lab-value').textContent=massText(m)+' M⊕';
  const current=[Math.cbrt(m),powerRadius(m,model.b0,model.s),radiusPieces(m,model)];
  const doubled=[Math.cbrt(2*m),powerRadius(2*m,model.b0,model.s),radiusPieces(2*m,model)];
  const ids=['rho','one','two'];
  for(let j=0;j<ids.length;j++){
    q('lab-'+ids[j]).textContent=num(current[j],3)+' R⊕';
    q('dens-'+ids[j]).textContent=num(m/current[j]**3,3)+' ρ⊕';
    q('double-'+ids[j]).textContent=2*m>hi?'Fuera del rango':(num(100*(doubled[j]/current[j]-1),2)+' %');
  }
  const atBreak=Math.abs(Math.log10(m/model.Mb))<.00002;
  const either=m<model.Mb?model.s1:model.s2;
  q('lab-regime').textContent=atBreak?'En el nudo · derivadas laterales '+num(model.s1,3)+' y '+num(model.s2,3):
    (m<model.Mb?'Antes del nudo':'Después del nudo')+' · d log R / d log M = '+num(either,3);
  q('lab-note').textContent=2*m>hi?'Duplicar esta masa excede los datos de la muestra.':
    (!atBreak&&m<model.Mb&&2*m>=model.Mb?'Duplicar cruza el nudo. El cálculo usa ambos tramos.':
    'La referencia de densidad constante se normaliza a la Tierra en este laboratorio.');
}
q('lab-sample').addEventListener('change',()=>updateLab(true));
q('lab-mass').addEventListener('input',()=>updateLab());
labButtons.forEach(([id,m])=>q(id).addEventListener('click',()=>{
  const i=Number(q('lab-sample').value), target=m==='nudo'?D.models[i].Mb:m;
  const bounds=labBounds[i];
  q('lab-mass').value=Math.log10(Math.max(bounds[0],Math.min(bounds[1],target)));
  updateLab();
}));
updateLab(true);

function evidence(){
  const byMass=q('evidence-view').value==='mass';
  const measure=q('evidence-measure').value;
  const chosen=byMass?E.masa:E.folds.concat(E.global);
  const maximum=.30;
  q('ref-bars').innerHTML=chosen.map(row=>'<div class="ev-stripe"><div><strong>'+esc(row.etiqueta)+(byMass?' M⊕':'')+'</strong><small>n = '+num(row.n)+'</small></div><div class="ev-values">'+
    statKeys.map((key,i)=>{
      const v=row[measure+'_'+key];
      return '<div><span class="ev-track" role="img" aria-label="'+esc(modelNames[i])+' '+num(v,4)+' dex"><i style="--paint:'+statColors[i]+';width:'+Math.min(100,100*v/maximum)+'%"></i></span><b>'+num(v,4)+'</b></div>';
    }).join('')+'</div></div>').join('');
  q('ref-legend').innerHTML=legend(modelNames.map((name,i)=>[name,statColors[i]]));
  q('ev-help').textContent=byMass?
    'Son predicciones retenidas de modelos globales. Los tramos se usan aquí para resumir sus errores, sin volver a ajustar dentro de cada intervalo.':
    'En la referencia física se ajusta el intercepto en cada entrenamiento y se fija s = 1/3. Los tres modelos comparten particiones y observaciones de prueba.';
}
q('evidence-view').addEventListener('change',evidence);
q('evidence-measure').addEventListener('change',evidence);
evidence();

const bootOrder=D.bootstrap.map(r=>r.Mb).sort((a,b)=>a-b);
function bootInfo(){
  const mass=Number(q('boot-cut').value);
  q('boot-cut-value').textContent=num(mass)+' M⊕';
  const covered=bootOrder.filter(x=>x<=mass).length;
  q('boot-cdf').textContent=num(covered)+' de '+num(bootOrder.length)+' réplicas estimaron un nudo menor o igual a este valor.';
  q('boot-meter').value=covered;
}
q('boot-cut').addEventListener('input',bootInfo);
q('boot-fit').addEventListener('click',()=>{q('boot-cut').value=Math.round(D.models[0].Mb);bootInfo();});
q('boot-precise').addEventListener('click',()=>{q('boot-cut').value=Math.round(D.models[1].Mb);bootInfo();});
bootInfo();
