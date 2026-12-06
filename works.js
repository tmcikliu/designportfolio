import * as THREE from './vendor/three/three.module.js';

const body = document.body;
const mount = document.querySelector('.scene');
const projects = Array.from(document.querySelectorAll('.card'), link => ({
  link, title:link.querySelector('strong').textContent,
  label:link.querySelector('small').textContent, image:link.querySelector('img').getAttribute('src')
}));
const count = projects.length;
document.querySelector('.archive-bar small').textContent = 'WORK INDEX / ' + String(count).padStart(2,'0');
const mod = (v,n) => ((v%n)+n)%n;
const clamp = v => Math.min(1,Math.max(0,v));
const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a)); return t*t*(3-2*t)};
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const cardVertex = `
varying vec2 vUv;
uniform vec2 res;
uniform float x,w,h,top,scale,mobile;
void main(){
 vUv=uv;
 float dx=(uv.x-.5)*w*scale;
 float lift=.032*smoothstep(.30,.49,abs((x+dx)/res.x)*mix(1.,1.6,mobile));
 float y=top+h*.5+(vUv.y-.5)*(-h)*scale-lift*res.y*vUv.y;
 gl_Position=vec4((x+dx)/res.x*2.,1.-y/res.y*2.,0.,1.);
}`;
const cardFragment = `
varying vec2 vUv;
uniform sampler2D poster;
uniform vec2 cover,size;
uniform float reveal,seed,hovered;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.545);}
void main(){
 float r=size.x*.046;
 vec2 q=abs((vUv-.5)*size)-size*.5+r;
 float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
 if(d>0.)discard;
 vec2 cell=floor(vUv*vec2(5.,7.));
 float threshold=.04+.92*hash(cell+seed);
 vec2 uv=(vUv-.5)*cover+.5;
 vec3 color=texture2D(poster,uv).rgb;
 vec2 block=((cell+.5)/vec2(5.,7.)-.5)*cover+.5;
 color=mix(texture2D(poster,block).rgb*.8,color,smoothstep(threshold-.04,threshold+.04,reveal));
 color=mix(vec3(.045,.043,.06),color,smoothstep(threshold-.13,threshold-.10,reveal));
 vec3 accent=mix(vec3(62.,91.,255.),vec3(155.,117.,255.),vUv.x)/255.;
 float border=smoothstep(-2.5,-1.5,d)*hovered;
 gl_FragColor=vec4(mix(color*(1.+.08*hovered),accent,border),1.);
}`;
const glass = `
varying vec2 vUv;
uniform sampler2D frame;
uniform vec2 res;
uniform float time;
float slab(vec2 p,float radius){
 vec2 q=abs(p)-res*.5+radius;
 return length(max(q,0.))+min(max(q.x,q.y),0.)-radius;
}
void main(){
 vec2 p=(vUv-.5)*res;
 float m=min(res.x,res.y), radius=.22*m;
 float d=slab(p,radius),rim=.17*m*(1.+.3*(1.-smoothstep(0.,.25,vUv.y)));
 float t=clamp(1.+d/rim,0.,1.);
 vec2 n=normalize(vec2(slab(p+vec2(1.,0.),radius)-d,slab(p+vec2(0.,1.),radius)-d)+.00001);
 vec2 off=n*t*t*rim*.46/res;
 vec3 c=vec3(0.);
 for(int i=-2;i<=2;i++){
  vec2 uv=vUv+vec2(-n.y,n.x)*float(i)*.0015*m*t*t*t/res;
  c+=vec3(texture2D(frame,uv-off*1.06).r,texture2D(frame,uv-off).g,texture2D(frame,uv-off*.94).b);
 }
 c*=.2;
 float a=atan(p.y/res.y,p.x/res.x),T=time;
 vec3 L=.5+.5*vec3(.62*sin(2.*a+.55*T)+.38*sin(3.*a-.41*T+1.7),.62*sin(2.*a-.47*T+2.3)+.38*sin(a-.33*T+4.1),.62*sin(a+.38*T+4.6)+.38*sin(3.*a+.52*T+.9));
 L=smoothstep(vec3(.32),vec3(.9),L); L.g*=1.-.65*L.r;
 L+=vec3(.16,.15,.34); L=mix(L,vec3(dot(L,vec3(.299,.587,.114))),.12);
 float k=min(min(vUv.x,1.-vUv.x)/.12,min(vUv.y/.19,(1.-vUv.y)/.09));
 float grain=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.545)-.5)*.009;
 gl_FragColor=vec4(c+L*pow(1.-clamp(k,0.,1.),1.7)*.34+grain,1.);
}`;

function start(){
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
 mount.append(renderer.domElement);
 const targetFrame=new THREE.WebGLRenderTarget(1,1,{depthBuffer:true});
 const camera=new THREE.OrthographicCamera(-1,1,1,-1,.1,2000);
 camera.position.z=500;
 const scene=new THREE.Scene(), pass=new THREE.Scene();
 const background=new THREE.Vector3(.059,.055,.078),base=background.clone();
 const loader=new THREE.TextureLoader();
 const textures=projects.map(p=>loader.load(p.image));
 const surface=new THREE.PlaneGeometry(1,1,48,1);
 function uniform(value){return {value}}
 const cards=Array.from({length:count*3},(_,i)=>{
   const index=i%count;
   const u={res:uniform(new THREE.Vector2()),x:uniform(0),w:uniform(0),h:uniform(0),top:uniform(0),scale:uniform(1),mobile:uniform(0),poster:uniform(textures[index]),cover:uniform(new THREE.Vector2(1,1)),size:uniform(new THREE.Vector2()),reveal:uniform(0),seed:uniform(i+.9),hovered:uniform(0)};
   const mesh=new THREE.Mesh(surface,new THREE.ShaderMaterial({uniforms:u,vertexShader:cardVertex,fragmentShader:cardFragment,depthTest:false,depthWrite:false}));
   mesh.frustumCulled=false;scene.add(mesh);
   const label=document.createElement('span');label.className='poster-label';label.textContent=projects[index].label;
   mount.append(label);
   return {mesh,u,label,index,i,entered:0,shown:false};
 });
 const post={frame:uniform(targetFrame.texture),res:uniform(new THREE.Vector2()),time:uniform(0)};
 pass.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:post,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:glass})));
 const chrome=new THREE.ShaderMaterial({vertexShader:'varying vec3 normalV;void main(){normalV=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 normalV;void main(){float v=dot(normalize(normalV),normalize(vec3(.35,.85,.45)));vec3 c=mix(vec3(.12,.11,.22),vec3(.78,.94,.96),smoothstep(-.6,.9,v));c+=vec3(.22,.06,.27)*sin(v*9.);gl_FragColor=vec4(c,1.);}'});
 const cross=new THREE.Group();
 for(const [w,h] of [[1,.38],[.38,1]])cross.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,.32),chrome));
 scene.add(cross);
 let W,H,pitch,width,position=0,goal=0,focus=-1,last=0,lastCode=0,mode='gallery',pointer=null,drag=null,hover=null,audio=null,sound=false;
 const title=document.querySelector('.current'),tick=document.querySelector('.meter i');
 function resize(){
   W=innerWidth;H=Math.max(1,innerHeight-document.querySelector('header').offsetHeight);
   width=W*(W<760?.51:.174);pitch=width+(W<760?8:W*.0046);
   const ratio=Math.min(devicePixelRatio,1.6);renderer.setPixelRatio(ratio);renderer.setSize(W,H,false);
   targetFrame.setSize(Math.round(W*ratio),Math.round(H*ratio));post.res.value.set(W,H);
   camera.left=-W/2;camera.right=W/2;camera.top=H/2;camera.bottom=-H/2;camera.updateProjectionMatrix();
   cross.position.y=-.22*H;cross.scale.setScalar(Math.min(40,H*.052));
 }
 function beep(hz){
   if(!sound||!audio)return;
   const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type='square';oscillator.frequency.value=hz;
   gain.gain.setValueAtTime(.017,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.055);
   oscillator.connect(gain).connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+.06);
 }
 function view(value){
   mode=value;body.classList.toggle('gallery',mode==='gallery');
   document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===mode)));
   resize();cards.forEach(c=>c.shown=false);
 }
 function cardBounds(index) {
   const x = (mod(index-position+count/2,count)-count/2)*pitch;
   const mobile=W<760, offset=document.querySelector('header').offsetHeight;
   const top=H*(mobile?.26:.19);
   const bottom=H*((mobile?.62:.65)-.135*smooth(.12,.39,Math.abs(x/W)*(mobile?1.6:1)));
   return {left:W/2+x-width/2,top:offset+top,width,height:bottom-top};
 }
 function switchView(next) {
   if(next===mode)return;
   const galleryFirst=mode==='gallery';
   const bounds=(p,i)=>galleryFirst?cardBounds(i):p.link.getBoundingClientRect();
   const before=projects.map(bounds);
   view(next);
   document.querySelectorAll('.morph-cover').forEach(node=>node.remove());
   if(reduced.matches)return;
   projects.forEach((p,i)=>{
     const a=before[i], b=galleryFirst?p.link.getBoundingClientRect():cardBounds(i);
     if(!a.width||!b.width)return;
     const img=p.link.querySelector('img').cloneNode();
     img.className='morph-cover';img.alt='';img.loading='eager';
     Object.assign(img.style,{left:b.left+'px',top:b.top+'px',width:b.width+'px',height:b.height+'px'});
     document.body.append(img);
     const from='translate('+(a.left-b.left)+'px,'+(a.top-b.top)+'px) scale('+a.width/b.width+','+a.height/b.height+')';
     const anim=img.animate([{transform:from},{transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.8,.2,1)'});
     anim.onfinish=()=>img.remove();
   });
 }
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>switchView(b.dataset.view));
 document.querySelectorAll('[data-base]').forEach(b=>b.onclick=()=>{
   base.fromArray(b.dataset.base.split(',').map(Number));
   document.querySelectorAll('[data-base]').forEach(s=>s.setAttribute('aria-pressed',String(s===b)));
 });
 document.querySelector('.sfx').onclick=e=>{
   audio??=new AudioContext();audio.resume();sound=!sound;e.currentTarget.setAttribute('aria-pressed',String(sound));e.currentTarget.textContent=sound?'声音 开':'声音 关';beep(660);
 };
 document.querySelector('.jump').onclick=()=>{goal+=Math.min(count-1,3+Math.floor(Math.random()*3));beep(220)};
 mount.addEventListener('wheel',e=>{e.preventDefault();const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;goal+=d*(e.deltaMode===1?16:1)*.0024},{passive:false});
 mount.onpointerdown=e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:goal,moved:false};mount.setPointerCapture(e.pointerId)};
 mount.onpointermove=e=>{pointer={x:e.clientX-W/2,y:e.clientY-mount.getBoundingClientRect().top};if(drag){const dx=e.clientX-drag.x;if(Math.abs(dx)>5)drag.moved=true;if(drag.moved)goal=drag.start-dx/pitch}};
 function hit(x,y){return cards.find(c=>c.shown&&Math.abs(x-c.x)<width*.5&&y>=c.top&&y<=c.bottom)}
 mount.onpointerup=e=>{if(drag&&!drag.moved&&Math.abs(e.clientY-drag.y)<8){const c=hit(e.clientX-W/2,e.clientY-mount.getBoundingClientRect().top);if(c)projects[c.index].link.click()}drag=null};
 mount.onpointercancel=()=>{drag=null;pointer=null};mount.onpointerleave=()=>{pointer=null};
 addEventListener('keydown',e=>{if(mode==='gallery'&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();goal=Math.round(goal)+(e.key==='ArrowRight'?1:-1)}});
 function render(ms){
   if(mode!=='gallery'||document.hidden){last=ms;return}
   const dt=Math.min(.06,(ms-last)/1000);last=ms;
   position+=(goal-position)*(reduced.matches?1:1-Math.pow(.88,dt*30));
   const mobile=W<760,time=ms/1000;
   hover=pointer&&!drag?hit(pointer.x,pointer.y):null;
   mount.style.cursor=drag?'grabbing':hover?'pointer':'grab';
   for(const c of cards){
     const x=(mod(c.i-position+cards.length/2,cards.length)-cards.length/2)*pitch;
     const visible=Math.abs(x)<W*.5+width*.6;
     if(visible&&!c.shown)c.entered=time+.08*Math.random();
     c.mesh.visible=c.shown=visible;c.label.hidden=!visible;
     if(!visible)continue;
     const top=H*(mobile?.26:.19),bottom=H*((mobile?.62:.65)-.135*smooth(.12,.39,Math.abs(x/W)*(mobile?1.6:1)));
     const h=bottom-top,u=c.u;Object.assign(c,{x,top:top-H*.032*smooth(.30,.49,Math.abs(x/W)),bottom});
     u.res.value.set(W,H);u.size.value.set(width,h);u.x.value=x;u.w.value=width;u.h.value=h;u.top.value=top;u.mobile.value=+mobile;
     u.reveal.value=reduced.matches?1:clamp((time-c.entered)/.75);
     u.hovered.value=+(c===hover);u.scale.value=1+.015*u.hovered.value;
     const image=textures[c.index].image;
     if(image){const a=(width/h)/(image.width/image.height);u.cover.value.set(Math.min(1,a),Math.min(1,1/a))}
     const edge=(x-width*.5)/W,lift=.032*smooth(.30,.49,Math.abs(edge)*(mobile?1.6:1));
     c.label.style.transform='translate('+Math.round(W*.5+x-width*.5+2)+'px,'+Math.round(top-H*lift-20)+'px)';
   }
   const active=mod(Math.round(position),count);
   if(active!==focus){if(focus>=0)beep(1400);focus=active;title.href=projects[focus].link.href;title.setAttribute('aria-label','查看'+projects[focus].title);tick.style.left=(100*focus/Math.max(1,count-1))+'%'}
   if(Math.abs(goal-position)>.035&&!reduced.matches){if(ms-lastCode>85){title.textContent=Math.random().toString(36).slice(2,5).toUpperCase()+' '+Math.random().toString(36).slice(2,6).toUpperCase();lastCode=ms}}
   else if(title.textContent!==projects[focus].title)title.textContent=projects[focus].title;
   cross.rotation.set(.52,reduced.matches?.5:time*.8,.42);
   background.lerp(base,.05);renderer.setClearColor(new THREE.Color(background.x,background.y,background.z),1);
   renderer.setRenderTarget(targetFrame);renderer.render(scene,camera);renderer.setRenderTarget(null);post.time.value=reduced.matches?0:time;renderer.render(pass,camera);
 }
 renderer.domElement.addEventListener('webglcontextlost',()=>{view('grid');body.classList.remove('enabled');renderer.setAnimationLoop(null)});
 body.classList.add('enabled');view('gallery');addEventListener('resize',resize);renderer.setAnimationLoop(render);
}
try {if(projects.length)start()} catch(e){body.classList.remove('enabled','gallery');console.warn('作品目录使用网格视图',e)}
