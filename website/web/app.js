const N=240;
const slider=document.querySelector('#price'),fallback=document.querySelector('#fallback');
const fmt=(val,d=2)=>val.toLocaleString('es-PE',{minimumFractionDigits:d,maximumFractionDigits:d});
const willingness=Array.from({length:N},(_,i)=>30+50*(i+.5)/N);
// Fixed shuffled population: the same consumers face all alternatives.
let seed=42; const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
for(let i=N-1;i>0;i--){const j=Math.floor(random()*(i+1));[willingness[i],willingness[j]]=[willingness[j],willingness[i]];}
for(let i=0;i<N;i++)fallback.append(document.createElement('b'));
const angles=Array.from({length:N},(_,i)=>i*2.399963229728653);
const ranks=Array.from({length:N},(_,i)=>(i+.5)/N);
let acceptance=willingness.map(w=>w>=50);
let price=50,update3D=()=>{},paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
const motion=document.querySelector('#motion');
function refresh(){price=Number(slider.value);const bought=willingness.map(w=>w>=price);acceptance=bought;const ratio=bought.filter(Boolean).length/N;
document.querySelector('#priceOut').textContent=price+' UM';document.querySelector('#conversion').textContent=fmt(ratio*100,1)+'%';document.querySelector('#revenue').textContent=fmt(price*ratio);document.querySelector('#margin').textContent=fmt((price-20)*ratio);
bought.forEach((v,i)=>fallback.children[i].classList.toggle('on',v));document.querySelectorAll('.presets button').forEach(b=>{b.classList.toggle('selected',Number(b.dataset.price)===price);b.setAttribute('aria-pressed',String(Number(b.dataset.price)===price));});update3D(bought);}
document.querySelectorAll('.presets button').forEach(b=>b.addEventListener('click',()=>{slider.value=b.dataset.price;refresh()}));slider.addEventListener('input',refresh);document.querySelector('#reset').addEventListener('click',()=>{slider.value='50';refresh()});motion.textContent=paused?'Reanudar':'Pausar';motion.addEventListener('click',()=>{paused=!paused;motion.textContent=paused?'Reanudar':'Pausar';motion.setAttribute('aria-label',paused?'Reanudar animación':'Pausar animación')});refresh();
const cases=[
['RETAIL','Precio óptimo','¿Qué precio maximiza la contribución?','Compara aceptación, facturación y margen por cliente potencial: el precio de mayor ingreso puede ser distinto del de mayor beneficio.'],
['COMERCIO','Descuentos y promociones','¿Las ventas adicionales compensan el descuento?','Evalúa cuánto margen pierdes por unidad y cuánto recuperas mediante una mayor conversión.'],
['EDUCACIÓN Y SERVICIOS','Mercados heterogéneos','¿Cómo responde cada segmento a un mismo precio?','Representa distintos perfiles de disposición a pagar y examina cómo cambia su aceptación.'],
['STARTUPS Y SAAS','Precio y funcionalidades','¿Qué propuesta conviene probar antes de construir?','Contrasta diferentes conjuntos de funcionalidades y precios, sin confundir aceptación simulada con demanda demostrada.'],
['B2B','Barreras de cambio','¿Qué ocurre si los clientes ya tienen otro proveedor?','Explora el efecto de costos de migración, formación y adaptación sobre la aceptación.'],
['SUSCRIPCIONES','Economía de suscripción','¿Qué precio crea más valor a 12 meses?','Evalúa precio, adquisición y retención bajo hipótesis alternativas de abandono.'],
['MANUFACTURA','Traslado de costos','¿Cuánto ajustar precios al subir los insumos?','Compara margen y volumen cuando cambia el costo unitario, antes de modificar una tarifa.'],
['INVESTIGACIÓN DE MERCADO','Calibración con evidencia','¿Cómo contrastar los supuestos de demanda?','Usa respuestas de investigación y conversiones observadas para contrastar hipótesis, separando ajuste de validación.'],
['FINANCIAMIENTO','Tasa de interés comercial','¿Qué tasa equilibra aceptación y riesgo?','Explora el efecto de la composición y el riesgo de una cartera bajo tasas alternativas. No es un modelo de aprobación individual.'],
['FINTECH Y FINANZAS','Resiliencia crediticia','¿Qué pasa si las condiciones empeoran?','Compara escenarios de estrés y dependencia entre incumplimientos para formular hipótesis que merezcan validación.']
];
const caseList=document.querySelector('#case-list');
for (const [sector,title,q,body] of cases){const el=document.createElement('details');el.className='case';el.innerHTML='<summary><div><span class="sector">'+sector+'</span><span class="case-title">'+title+'</span></div><span class="plus" aria-hidden="true">+</span></summary><p class="question">'+q+'</p><p class="case-body">'+body+'</p>';caseList.append(el);}
async function start3D(){
try{
const T=await import('./three.module.min.js');const host=document.querySelector('#scene');
const renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;host.insertBefore(renderer.domElement,host.firstChild);renderer.domElement.setAttribute('aria-hidden','true');
const scene=new T.Scene();const camera=new T.PerspectiveCamera(40,1,.1,100);camera.position.set(9,10,14);camera.lookAt(0,0,0);
scene.add(new T.AmbientLight(0x9dbdff,1.55));const key=new T.DirectionalLight(0xc9ebff,3.2);key.position.set(3,8,6);scene.add(key);const bounce=new T.DirectionalLight(0x4a81ff,1.8);bounce.position.set(-7,3,-5);scene.add(bounce);
const board=new T.Mesh(new T.CylinderGeometry(6.6,6.8,.22,96),new T.MeshStandardMaterial({color:0x102c50,roughness:.4,metalness:.65}));board.position.y=-.21;scene.add(board);
for(const r of [2,3.8,5.5,6.6]){const ring=new T.Mesh(new T.TorusGeometry(r,.018,6,96),new T.MeshBasicMaterial({color:r===6.6?0x307bff:0x235083,transparent:true,opacity:.82}));ring.rotation.x=-Math.PI/2;ring.position.y=-.08;scene.add(ring);}
const core=new T.Mesh(new T.IcosahedronGeometry(.71,0),new T.MeshStandardMaterial({color:0x83caff,emissive:0x135dec,emissiveIntensity:.75,metalness:.45,roughness:.2,wireframe:false}));core.position.y=.78;scene.add(core);const edges=new T.LineSegments(new T.EdgesGeometry(core.geometry),new T.LineBasicMaterial({color:0xd1edff}));core.add(edges);const halo=new T.Mesh(new T.TorusGeometry(1.12,.035,8,64),new T.MeshBasicMaterial({color:0x77dcff}));halo.rotation.x=-Math.PI/2;halo.position.y=.12;scene.add(halo);
const mesh=new T.InstancedMesh(new T.SphereGeometry(.15,12,10),new T.MeshStandardMaterial({roughness:.27,metalness:.18,emissive:0x183554,emissiveIntensity:.45}),N);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
const dummy=new T.Object3D();const blue=new T.Color(0x54cbff),coral=new T.Color(0xff6b63);const radii=ranks.map((r,i)=>acceptance[i]?1.6+3.2*Math.sqrt(r):4.5+1.9*Math.sqrt(r));
update3D=(bought)=>{for(let i=0;i<N;i++)mesh.setColorAt(i,bought[i]?blue:coral);mesh.instanceColor.needsUpdate=true;};refresh();
let theta=0,drag=0,lastX=0,down=false;
renderer.domElement.addEventListener('pointerdown',e=>{down=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(down){drag+=(e.clientX-lastX)*.009;lastX=e.clientX;}});renderer.domElement.addEventListener('pointerup',()=>down=false);renderer.domElement.addEventListener('pointercancel',()=>down=false);
const size=()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<450?52:42;camera.zoom=w<450?1.18:1.38;camera.updateProjectionMatrix();};new ResizeObserver(size).observe(host);size();
function frame(){requestAnimationFrame(frame);if(!paused)theta+=.012;const orbit=.50+Math.sin(theta*.33)*.13+drag;camera.position.set(Math.sin(orbit)*16,12.8,Math.cos(orbit)*16);camera.lookAt(0,0,0);core.rotation.y=theta*.55;core.rotation.x=.2;for(let i=0;i<N;i++){const target=acceptance[i]?1.6+3.2*Math.sqrt(ranks[i]):4.5+1.9*Math.sqrt(ranks[i]);radii[i]+=(target-radii[i])*.07;const a=angles[i]+theta*.035;const x=Math.cos(a)*radii[i],z=Math.sin(a)*radii[i];dummy.position.set(x,.15+Math.sin(theta*1.5+i*.25)*.05,z);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}mesh.instanceMatrix.needsUpdate=true;renderer.render(scene,camera);}
frame();fallback.style.display='none';
}catch(e){console.warn('WebGL no disponible: activando Three.js CSS3D.',e);startCSS3D();}
}
async function startCSS3D(){
try{
const T=await import('./three.module.min.js'),{CSS3DRenderer,CSS3DSprite,CSS3DObject}=await import('./CSS3DRenderer.js');const host=document.querySelector('#scene');
const renderer=new CSS3DRenderer();renderer.domElement.className='css3d-render';renderer.domElement.setAttribute('aria-hidden','true');host.insertBefore(renderer.domElement,host.firstChild);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,1,5000);
const tile=document.createElement('div');tile.className='market-tile';const board=new CSS3DObject(tile);board.rotation.x=-Math.PI/2;board.position.y=-14;scene.add(board);const coreEl=document.createElement('div');coreEl.className='market-core';const core=new CSS3DSprite(coreEl);core.position.set(0,35,0);scene.add(core);
const sprites=[];const radii=ranks.map((r,i)=>acceptance[i]?75+150*Math.sqrt(r):215+90*Math.sqrt(r));
for(let i=0;i<N;i++){const el=document.createElement('div');el.className='market-dot';const sp=new CSS3DSprite(el);sp.position.set(Math.cos(angles[i])*radii[i],0,Math.sin(angles[i])*radii[i]);scene.add(sp);sprites.push(sp);}
update3D=bought=>bought.forEach((b,i)=>sprites[i].element.classList.toggle('on',b));refresh();
function size(){const w=host.clientWidth,h=host.clientHeight-33;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w<450?50:42;camera.zoom=w<450?1.30:1.72;camera.updateProjectionMatrix();}new ResizeObserver(size).observe(host);size();
let theta=0,drag=0,lastX=0,down=false;
renderer.domElement.addEventListener('pointerdown',e=>{down=true;lastX=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)});renderer.domElement.addEventListener('pointermove',e=>{if(down){drag+=(e.clientX-lastX)*.008;lastX=e.clientX;}});renderer.domElement.addEventListener('pointerup',()=>down=false);renderer.domElement.addEventListener('pointercancel',()=>down=false);
function frame(){requestAnimationFrame(frame);if(!paused)theta+=.012;const orbit=.52+Math.sin(theta*.30)*.13+drag;camera.position.set(Math.sin(orbit)*900,720,Math.cos(orbit)*900);camera.lookAt(0,0,0);sprites.forEach((sp,i)=>{const target=acceptance[i]?75+150*Math.sqrt(ranks[i]):215+90*Math.sqrt(ranks[i]);radii[i]+=(target-radii[i])*.07;const a=angles[i]+theta*.035;sp.position.set(Math.cos(a)*radii[i],7+Math.sin(theta*1.5+i*.25)*2,Math.sin(a)*radii[i]);});renderer.render(scene,camera);}frame();fallback.style.display='none';
}catch(e){console.warn('Representación estática activa.',e);motion.hidden=true;}
}
start3D();

const downloadForm=document.querySelector('#download-form');
downloadForm.addEventListener('submit',async event=>{
 event.preventDefault();
 const btn=document.querySelector('#download-button'), status=document.querySelector('#download-status');
 const email=document.querySelector('#download-email').value.trim();
 status.hidden=false;status.classList.remove('error');status.textContent='Preparando tu descarga…';btn.disabled=true;btn.textContent='Preparando…';
 try{
 const response=await fetch('/api/download',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email})});
 if(!response.ok){let message='No fue posible descargar el documento. Intenta nuevamente.';try{message=(await response.json()).error||message}catch{}throw Error(message)}
 const blob=await response.blob();const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='Prezzio_Pricing_Simulation_Playbook_2026.pdf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Listo. Ya puedes consultar el playbook en tus descargas.';
 }catch(error){status.classList.add('error');status.textContent=error.message}
 finally{btn.disabled=false;btn.textContent='Descargar PDF'}
});
