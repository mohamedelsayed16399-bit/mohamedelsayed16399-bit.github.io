/* على الخط — مشهد 3D حقيقي بمحرك Three.js r160 (MIT) — خامات PBR ومجسمات وHDRI
   مرخصة CC0 من Poly Haven (انظر CREDITS.md) + إجرائيات من عندنا
   ترقية جرافيك: ظلال PCFSoft، ACES، سماء متدرجة بسحب ونجوم، خامات شوارع/واجهات
   بيافطات عربية ونوافذ مضيئة، انعكاس مبتل وهمي (لمعان + خطوط توهج + برك)،
   قطار/ميكروباص مفصّل الواجهة، شرارات بانترجراف، كاميرا قريبة منخفضة وFOV مع السرعة.
   الواجهة مع index.html كما هي: globals (MODES, modeKey, S, cam, night, rain,
   paused, T, walkers, stationPos, draw, updateHud) ويعرّف window.__ala3d. */
(function(){
"use strict";
if(!window.THREE)return;
var stage=document.getElementById("stage"),cv2=document.getElementById("cv");
var renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:"high-performance"})}catch(e){return}
var PR=Math.min(1.5,window.devicePixelRatio||1);
renderer.setPixelRatio(PR);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.14;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.domElement.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
stage.insertBefore(renderer.domElement,stage.firstChild);
cv2.style.display="none";
var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcfe4f2,62,265);
var camera=new THREE.PerspectiveCamera(56,1.6,.1,700);

/* ---------- helpers ---------- */
function RNG(seed){return function(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function lerp(a,b,t){return a+(b-a)*t}
function canvasTex(w,h,fn){var c=document.createElement("canvas");c.width=w;c.height=h;fn(c.getContext("2d"),w,h);
 var t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
function std(o){o=o||{};if(o.envMapIntensity===undefined)o.envMapIntensity=.42;
 return new THREE.MeshStandardMaterial(o)}
var unitBox=new THREE.BoxGeometry(1,1,1);
function box(w,h,d,mat,x,y,z,parent,cast,recv){var m=new THREE.Mesh(unitBox,mat);
 m.scale.set(w,h,d);m.position.set(x||0,y||0,z||0);
 m.castShadow=!!cast;m.receiveShadow=recv!==false;(parent||scene).add(m);return m}
function cyl(rt,rb,h,mat,x,y,z,parent,seg,cast){var m=new THREE.Mesh(
 new THREE.CylinderGeometry(rt,rb,h,seg||14),mat);
 m.position.set(x||0,y||0,z||0);m.castShadow=!!cast;m.receiveShadow=true;
 (parent||scene).add(m);return m}
function plane(w,h,mat,x,y,z,parent){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
 m.position.set(x||0,y||0,z||0);m.receiveShadow=true;(parent||scene).add(m);return m}
/* merged vertex-coloured parts: many details, one draw call */
function Parts(){this.items=[]}
Parts.prototype.addM=function(geo,color,matrix){this.items.push({geo:geo,color:color,matrix:matrix})};
Parts.prototype.add=function(geo,color,x,y,z,rx,ry,rz,sx,sy,sz){
 var q=new THREE.Quaternion().setFromEuler(new THREE.Euler(rx||0,ry||0,rz||0));
 this.addM(geo,color,new THREE.Matrix4().compose(
  new THREE.Vector3(x||0,y||0,z||0),q,
  new THREE.Vector3(sx===undefined?1:sx,sy===undefined?1:sy,sz===undefined?1:sz)))};
Parts.prototype.box=function(w,h,d,color,x,y,z,rx,ry,rz){
 this.add(unitBox,color,x,y,z,rx,ry,rz,w,h,d)};
Parts.prototype.cyl=function(rt,rb,h,color,x,y,z,rx,ry,rz,seg){
 this.add(new THREE.CylinderGeometry(rt,rb,h,seg||12),color,x,y,z,rx,ry,rz)};
Parts.prototype.sph=function(r,color,x,y,z,sx,sy,sz){
 this.add(new THREE.SphereGeometry(r,14,11),color,x,y,z,0,0,0,sx,sy,sz)};
Parts.prototype.tube=function(x1,y1,z1,x2,y2,z2,r,color){
 var a=new THREE.Vector3(x1,y1,z1),b=new THREE.Vector3(x2,y2,z2);
 var dir=b.clone().sub(a),len=dir.length();
 var q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
 this.addM(new THREE.CylinderGeometry(r,r,len,8),color,
  new THREE.Matrix4().compose(a.add(b).multiplyScalar(.5),q,new THREE.Vector3(1,1,1)))};
Parts.prototype.build=function(mat,cast,recv){
 var pos=[],nor=[],uv=[],col=[],tmpC=new THREE.Color();
 this.items.forEach(function(it){
  var g=it.geo.index?it.geo.toNonIndexed():it.geo.clone();
  g.applyMatrix4(it.matrix);
  var p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
  tmpC.setHex(it.color);
  for(var i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));
   nor.push(n.getX(i),n.getY(i),n.getZ(i));
   uv.push(u?u.getX(i):0,u?u.getY(i):0);col.push(tmpC.r,tmpC.g,tmpC.b)}
  g.dispose()});
 var geo=new THREE.BufferGeometry();
 geo.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));
 geo.setAttribute("normal",new THREE.Float32BufferAttribute(nor,3));
 geo.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2));
 geo.setAttribute("color",new THREE.Float32BufferAttribute(col,3));
 var m=new THREE.Mesh(geo,mat);m.castShadow=!!cast;m.receiveShadow=recv!==false;return m};
var VC=std({vertexColors:true,roughness:.84,metalness:.06,envMapIntensity:.38});
var VCmetal=std({vertexColors:true,roughness:.42,metalness:.55,envMapIntensity:.8});
var VCrough=std({vertexColors:true,roughness:.97,metalness:0,envMapIntensity:.22});

/* glow / blob / streak sprites & planes (fake wet reflections) */
var glowTex=canvasTex(128,128,function(g,w,h){
 var gr=g.createRadialGradient(64,64,2,64,64,64);
 gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(.25,"rgba(255,255,255,.55)");
 gr.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=gr;g.fillRect(0,0,w,h)});
var blobTex=canvasTex(128,128,function(g,w,h){
 var gr=g.createRadialGradient(64,64,4,64,64,62);
 gr.addColorStop(0,"rgba(0,0,0,.85)");gr.addColorStop(.7,"rgba(0,0,0,.4)");
 gr.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=gr;g.fillRect(0,0,w,h)});
var streakTex=canvasTex(64,256,function(g,w,h){
 var gr=g.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,"rgba(255,255,255,0)");gr.addColorStop(.75,"rgba(255,255,255,.5)");
 gr.addColorStop(1,"rgba(255,255,255,.95)");g.fillStyle=gr;g.fillRect(0,0,w,h);
 var gr2=g.createLinearGradient(0,0,w,0);
 gr2.addColorStop(0,"rgba(0,0,0,1)");gr2.addColorStop(.5,"rgba(0,0,0,0)");
 gr2.addColorStop(1,"rgba(0,0,0,1)");g.globalCompositeOperation="destination-out";
 g.fillStyle=gr2;g.fillRect(0,0,w,h)});
function glow(color,scale,opacity){var s=new THREE.Sprite(new THREE.SpriteMaterial({
 map:glowTex,color:color,transparent:true,opacity:opacity||0,depthWrite:false,
 blending:THREE.AdditiveBlending,fog:false}));
 s.scale.set(scale,scale,1);return s}
var blobMat=new THREE.MeshBasicMaterial({map:blobTex,transparent:true,opacity:.42,depthWrite:false});
function blob(w,d,x,y,z,parent,op){var m=plane(w,d,op?blobMat.clone():blobMat,x,y,z,parent);
 if(op)m.material.opacity=op;m.rotation.x=-Math.PI/2;m.receiveShadow=false;m.renderOrder=1;return m}
function streak(color,w,len,x,y,z,parent){var m=plane(w,len,new THREE.MeshBasicMaterial({
 map:streakTex,color:color,transparent:true,opacity:0,depthWrite:false,
 blending:THREE.AdditiveBlending}),x,y,z,parent);
 m.rotation.x=-Math.PI/2;m.receiveShadow=false;m.renderOrder=2;return m}

/* environment reflections (one tiny gradient equirect, no HDR file) */
var envTex=canvasTex(512,256,function(g,w,h){
 var gr=g.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,"#7db9e8");gr.addColorStop(.48,"#dff2fb");
 gr.addColorStop(.55,"#ffe9bb");gr.addColorStop(.62,"#8a7355");gr.addColorStop(1,"#4a3d2e");
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 var sg=g.createRadialGradient(370,118,2,370,118,60);
 sg.addColorStop(0,"rgba(255,255,240,1)");sg.addColorStop(1,"rgba(255,240,200,0)");
 g.fillStyle=sg;g.fillRect(280,40,190,160);
 ["#ff5f8f","#37e0c8","#ffb52e","#5fb2ff"].forEach(function(c,i){
  g.fillStyle=c;g.globalAlpha=.75;g.fillRect(30+i*120,132,54,7)});g.globalAlpha=1});
envTex.mapping=THREE.EquirectangularReflectionMapping;
scene.environment=envTex;

/* ---------- licensed CC0 assets (Poly Haven, see CREDITS.md) ----------
   Real PBR sets (diffuse+normal+roughness, <=1024, webp) and glTF models
   converted offline to a compact local binary; HDRI equirect -> PMREM for
   true environment reflections. Procedural canvas textures stay as the
   instant fallback until each asset arrives (all local, SW-cached). */
var maxAniso=Math.min(8,renderer.capabilities.getMaxAnisotropy());
var texLoader=new THREE.TextureLoader();
var assetsLoaded=0,modelsLoaded=false;
var scrollTex=[];
function regScroll(tex,tileLen){scrollTex.push({tex:tex,tile:tileLen})}
function cloneTex(t,rx,ry){var c=t.clone();c.wrapS=c.wrapT=THREE.RepeatWrapping;
 c.repeat.set(rx,ry);c.anisotropy=maxAniso;c.needsUpdate=true;return c}
var pbrCache={},pbrWaiters={};
function loadPBR(name,cb){
 if(pbrCache[name]){cb(pbrCache[name]);return}
 (pbrWaiters[name]=pbrWaiters[name]||[]).push(cb);
 if(pbrWaiters[name].length>1)return;
 var set={},kinds=name==="plaster"?["nor","rough"]:["diff","nor","rough"],left=kinds.length;
 kinds.forEach(function(kind){
  texLoader.load("assets/"+name+"_"+kind+".webp",function(t){
   if(kind==="diff")t.colorSpace=THREE.SRGBColorSpace;
   set[kind]=t;
   if(--left===0){pbrCache[name]=set;assetsLoaded++;
    pbrWaiters[name].forEach(function(f){f(set)});delete pbrWaiters[name]}
  },undefined,function(){if(--left===0){pbrCache[name]=set;assetsLoaded++;
    pbrWaiters[name].forEach(function(f){f(set)});delete pbrWaiters[name]}})})}
function applyPBR(mat,name,rx,ry,opts){
 opts=opts||{};
 loadPBR(name,function(set){
  if(set.diff&&!opts.noDiff)mat.map=cloneTex(set.diff,rx,ry);
  if(set.nor){mat.normalMap=cloneTex(set.nor,rx,ry);
   var ns=opts.normalScale===undefined?.85:opts.normalScale;
   mat.normalScale=new THREE.Vector2(ns,ns)}
  if(set.rough&&!opts.noRough)mat.roughnessMap=cloneTex(set.rough,rx,ry);
  if(opts.color!==undefined)mat.color.setHex(opts.color);
  if(opts.roughness!==undefined)mat.roughness=opts.roughness;
  if(opts.metalness!==undefined)mat.metalness=opts.metalness;
  if(opts.envMapIntensity!==undefined)mat.envMapIntensity=opts.envMapIntensity;
  mat.needsUpdate=true;
  if(opts.scrollTile)[mat.map,mat.normalMap,mat.roughnessMap].forEach(function(t){
   if(t)regScroll(t,opts.scrollTile)});
  if(opts.onDone)opts.onDone(mat)})}
/* real HDRI reflection via PMREM (tonemapped derivative of the CC0 HDRI) */
texLoader.load("assets/env.webp",function(t){
 t.mapping=THREE.EquirectangularReflectionMapping;
 t.colorSpace=THREE.SRGBColorSpace;
 var pm=new THREE.PMREMGenerator(renderer);
 scene.environment=pm.fromEquirectangular(t).texture;
 assetsLoaded++;t.dispose();pm.dispose()});

/* ---------- sky, sun/moon, stars, clouds ---------- */
var skyUni={topColor:{value:new THREE.Color(0x2e7cc9)},
 horizonColor:{value:new THREE.Color(0xd6ecf7)},
 bottomColor:{value:new THREE.Color(0xe6d3ac)},
 sunDir:{value:new THREE.Vector3(.45,.62,.3).normalize()},
 sunColor:{value:new THREE.Color(0xffe9bb)},sunI:{value:1}};
var sky=new THREE.Mesh(new THREE.SphereGeometry(390,28,14),new THREE.ShaderMaterial({
 uniforms:skyUni,side:THREE.BackSide,depthWrite:false,fog:false,
 vertexShader:"varying vec3 vDir;void main(){vDir=position;"+
  "gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
 fragmentShader:"uniform vec3 topColor,horizonColor,bottomColor,sunColor,sunDir;"+
  "uniform float sunI;varying vec3 vDir;void main(){vec3 d=normalize(vDir);"+
  "vec3 col=d.y>0.0?mix(horizonColor,topColor,pow(min(d.y*1.55,1.0),0.62))"+
  ":mix(horizonColor,bottomColor,min(-d.y*3.0,1.0));"+
  "float s=max(dot(d,normalize(sunDir)),0.0);"+
  "col+=sunColor*(pow(s,420.0)*1.5+pow(s,10.0)*0.20)*sunI;"+
  "gl_FragColor=vec4(col,1.0);}"}));
sky.renderOrder=-10;scene.add(sky);
var starGeo=new THREE.BufferGeometry(),starPos=new Float32Array(750*3),sr=RNG(77);
for(var i=0;i<750;i++){var th=sr()*Math.PI*2,ph=Math.acos(sr()*.92);
 starPos[i*3]=Math.sin(ph)*Math.cos(th)*365;
 starPos[i*3+1]=Math.cos(ph)*365+8;
 starPos[i*3+2]=Math.sin(ph)*Math.sin(th)*365}
starGeo.setAttribute("position",new THREE.BufferAttribute(starPos,3));
var stars=new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xeaf2ff,size:1.7,
 sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false,fog:false}));
scene.add(stars);
var sunSprite=glow(0xffe6a8,95,.85);scene.add(sunSprite);
var moonTex=canvasTex(128,128,function(g){g.clearRect(0,0,128,128);
 g.fillStyle="#f4f1de";g.beginPath();g.arc(64,64,34,0,7);g.fill();
 g.fillStyle="#d9d4bd";[[50,52,8],[76,72,10],[62,84,6],[82,46,5]].forEach(function(c){
  g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.fill()})});
var moonSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:moonTex,transparent:true,
 opacity:0,depthWrite:false,fog:false}));
moonSprite.scale.set(34,34,1);moonSprite.position.set(-150,175,-300);scene.add(moonSprite);
var cloudTex=canvasTex(256,128,function(g){var r=RNG(9);
 for(var i=0;i<26;i++){var x=30+r()*196,y=45+r()*42,rad=16+r()*30;
  var gr=g.createRadialGradient(x,y,2,x,y,rad);
  gr.addColorStop(0,"rgba(255,255,255,.75)");gr.addColorStop(1,"rgba(255,255,255,0)");
  g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,7);g.fill()}});
var clouds=[],cr=RNG(31);
for(var i=0;i<10;i++){var cs=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,
 transparent:true,opacity:.55,depthWrite:false,fog:false}));
 cs.position.set((cr()-.5)*330,58+cr()*52,-270+cr()*310);
 var cw=55+cr()*75;cs.scale.set(cw,cw*.34,1);scene.add(cs);clouds.push(cs)}

/* ---------- lights ---------- */
var hemi=new THREE.HemisphereLight(0xcfe8ff,0x8a6f4d,.78);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff0d4,2.95);
sun.castShadow=true;
var shadowSize=(window.innerWidth>=760)?2048:1024;
sun.shadow.mapSize.set(shadowSize,shadowSize);
sun.shadow.camera.left=-46;sun.shadow.camera.right=46;
sun.shadow.camera.top=62;sun.shadow.camera.bottom=-62;
sun.shadow.camera.near=8;sun.shadow.camera.far=240;
sun.shadow.bias=-0.0003;sun.shadow.normalBias=.05;sun.shadow.radius=1.6;
sun.position.set(40,66,-36);scene.add(sun);
sun.target.position.set(0,0,-20);scene.add(sun.target);
var headSpot=new THREE.SpotLight(0xffe9a8,0,110,.46,.5,1.15);
scene.add(headSpot);scene.add(headSpot.target);
var rearSpot=new THREE.SpotLight(0xffffff,0,80,.5,.55,1.1);
scene.add(rearSpot);scene.add(rearSpot.target);
var stationLight=new THREE.PointLight(0xffd9a0,0,42,1.6);
stationLight.position.set(4.5,5.6,0);scene.add(stationLight);
var sparkLight=new THREE.PointLight(0xa8d8ff,0,16,1.8);scene.add(sparkLight);
var interiorLight=new THREE.PointLight(0xffe6bb,0,15,1.5);
interiorLight.position.set(0,3.35,0);scene.add(interiorLight);

/* ---------- shared materials / wet registry ---------- */
var M={
 steel:std({color:0xc3d0d6,metalness:.88,roughness:.28,envMapIntensity:1.15}),
 darkSteel:std({color:0x39474f,metalness:.62,roughness:.48,envMapIntensity:.7}),
 concrete:std({color:0xcabfa8,roughness:.95}),
 platform:std({color:0xe3dac6,roughness:.92}),
 roof:std({color:0x0b5a4a,roughness:.62,metalness:.25,envMapIntensity:.6}),
 glass:std({color:0x142c3a,metalness:.55,roughness:.14,envMapIntensity:1.5,side:THREE.DoubleSide}),
 tyre:std({color:0x15181c,roughness:.94}),
 lampOn:std({color:0xffe082,emissive:0xffc94d,emissiveIntensity:.35}),
 red:std({color:0xff3b30,emissive:0xff2a20,emissiveIntensity:.25}),
 green:std({color:0x2ecc71,emissive:0x1fd66a,emissiveIntensity:.25}),
 wood:std({color:0x8a5a33,roughness:.92})
};
applyPBR(M.roof,"corrugated",2,33,{color:0x2f9e7d,roughness:.55,metalness:.45,
 envMapIntensity:.85,normalScale:.9});
applyPBR(M.platform,"pavement",8,2,{color:0xe8dcc4,normalScale:.5});
applyPBR(M.concrete,"pavement",2,2,{color:0xd8cbb2,normalScale:.5});
applyPBR(M.wood,"planks",1,1,{color:0xb98a5e,normalScale:.5});
var wetMats=[];
function wet(mat,wetRough,wetMetal){wetMats.push({mat:mat,r0:mat.roughness,m0:mat.metalness,
 r1:wetRough,m1:wetMetal===undefined?mat.metalness:wetMetal});return mat}
function applyWet(w){wetMats.forEach(function(e){
 e.mat.roughness=lerp(e.r0,e.r1,w);e.mat.metalness=lerp(e.m0,e.m1,w)})}

/* ---------- procedural textures ---------- */
function speckle(g,w,h,n,cols,r,s0,s1){for(var i=0;i<n;i++){
 g.fillStyle=cols[(r()*cols.length)|0];
 g.fillRect(r()*w,r()*h,s0+r()*(s1-s0),s0+r()*(s1-s0))}}
var groundTex=canvasTex(512,512,function(g,w,h){var r=RNG(4);
 g.fillStyle="#a58d6b";g.fillRect(0,0,w,h);
 speckle(g,w,h,2600,["#97805f","#b39b76","#8a7557","#c0aa84"],r,2,7);
 g.strokeStyle="rgba(70,55,38,.4)";g.lineWidth=3;
 for(var i=0;i<=4;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();
  g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke()}
 for(var i=0;i<10;i++){g.fillStyle="rgba(80,64,44,.20)";
  g.beginPath();g.ellipse(r()*w,r()*h,20+r()*60,12+r()*30,r()*3,0,7);g.fill()}});
groundTex.wrapS=groundTex.wrapT=THREE.RepeatWrapping;groundTex.repeat.set(2,30);
var pavementTex=canvasTex(256,256,function(g,w,h){var r=RNG(6);
 g.fillStyle="#b7ab94";g.fillRect(0,0,w,h);
 speckle(g,w,h,900,["#a99c83","#c4b9a2","#9c8f74"],r,2,5);
 g.strokeStyle="rgba(80,70,52,.55)";g.lineWidth=3;
 for(var i=0;i<=2;i++){g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke();
  g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke()}
 g.fillStyle="#c9a13b";g.fillRect(0,0,14,h);
 g.fillStyle="#2e2a24";for(var y=0;y<h;y+=42)g.fillRect(0,y,14,21)});
pavementTex.wrapS=pavementTex.wrapT=THREE.RepeatWrapping;pavementTex.repeat.set(1,95);
var ballastTex=canvasTex(256,256,function(g,w,h){var r=RNG(8);
 g.fillStyle="#5d4c3a";g.fillRect(0,0,w,h);
 speckle(g,w,h,3200,["#6f5b45","#4c3d2e","#7f6a50","#3e3226","#8a7660"],r,3,8);
 g.fillStyle="rgba(30,22,15,.35)";g.fillRect(w*.42,0,w*.16,h)});
ballastTex.wrapS=ballastTex.wrapT=THREE.RepeatWrapping;ballastTex.repeat.set(1,64);
function asphalt(g,w,h,r){g.fillStyle="#34383e";g.fillRect(0,0,w,h);
 speckle(g,w,h,2400,["#3d4249","#2c3036","#484e56","#23272c"],r,2,5);
 g.strokeStyle="rgba(15,17,20,.5)";g.lineWidth=2;
 for(var i=0;i<5;i++){g.beginPath();var x=r()*w,y=r()*h;g.moveTo(x,y);
  g.lineTo(x+(r()-.5)*90,y+(r()-.5)*90);g.stroke()}}
var roadTex=canvasTex(512,512,function(g,w,h){var r=RNG(11);asphalt(g,w,h,r);
 g.fillStyle="#e8ecf0";g.fillRect(16,0,7,h);g.fillRect(w-23,0,7,h);
 [w/3,2*w/3].forEach(function(x){g.fillRect(x-4,20,8,150);g.fillRect(x-4,300,8,150)});
 g.fillStyle="rgba(255,209,102,.85)";g.fillRect(w/2-3,0,6,h)});
roadTex.wrapS=roadTex.wrapT=THREE.RepeatWrapping;roadTex.repeat.set(1,34);
var crossTex=canvasTex(512,256,function(g,w,h){var r=RNG(12);asphalt(g,w,h,r);
 g.fillStyle="#ffd166";for(var x=10;x<w;x+=64)g.fillRect(x,h/2-4,38,8);
 g.fillStyle="rgba(240,244,248,.9)";
 for(var y=18;y<h-10;y+=34){g.fillRect(52,y,26,18);g.fillRect(w-78,y,26,18)}});
crossTex.wrapS=THREE.RepeatWrapping;crossTex.repeat.set(3,1);
var waterTex=canvasTex(256,256,function(g,w,h){var r=RNG(13);
 var gr=g.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,"#1d7494");gr.addColorStop(1,"#14586f");
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(var i=0;i<130;i++){g.strokeStyle="rgba(210,240,255,"+(.12+r()*.3)+")";
  g.lineWidth=1+r()*2;g.beginPath();var y=r()*h,x=r()*w;
  g.moveTo(x,y);g.lineTo(x+14+r()*44,y+2);g.stroke()}});
waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;waterTex.repeat.set(5,34);
var platformTex=canvasTex(256,256,function(g,w,h){var r=RNG(14);
 g.fillStyle="#cfc6b0";g.fillRect(0,0,w,h);
 speckle(g,w,h,700,["#c0b59c","#ddd4c0","#b3a78c"],r,2,5);
 g.strokeStyle="rgba(95,84,64,.5)";g.lineWidth=3;
 for(var i=0;i<=2;i++){g.beginPath();g.moveTo(0,i*128);g.lineTo(w,i*128);g.stroke();
  g.beginPath();g.moveTo(i*128,0);g.lineTo(i*128,h);g.stroke()}
 g.fillStyle="#f2f4f6";g.fillRect(6,0,9,h);
 g.fillStyle="#e8b93b";g.fillRect(24,0,26,h);
 g.fillStyle="#c79a26";for(var y=8;y<h;y+=24)for(var x=30;x<46;x+=12){
  g.beginPath();g.arc(x,y,3.4,0,7);g.fill()}});
platformTex.wrapS=platformTex.wrapT=THREE.RepeatWrapping;platformTex.repeat.set(1,18);
var frondTex=canvasTex(256,128,function(g,w,h){g.clearRect(0,0,w,h);
 g.strokeStyle="#2c7a45";g.lineCap="round";
 for(var f=0;f<7;f++){var y0=h-6,x0=w/2,ang=-Math.PI/2+(f-3)*.34;
  var x1=x0+Math.cos(ang)*105,y1=y0+Math.sin(ang)*105+26;
  g.lineWidth=5;g.strokeStyle="#256b3c";g.beginPath();
  g.moveTo(x0,y0);g.quadraticCurveTo(x0+Math.cos(ang)*60,y0+Math.sin(ang)*70,x1,y1);g.stroke();
  g.lineWidth=3;
  for(var t=.25;t<1;t+=.11){var px=lerp(x0,x1,t),py=lerp(y0,y1,t)-Math.sin(t*3)*10;
   g.strokeStyle=t%0.22<0.11?"#2e8b57":"#37a05f";
   g.beginPath();g.moveTo(px,py);g.lineTo(px-20*(1-t*.5),py+13);g.stroke();
   g.beginPath();g.moveTo(px,py);g.lineTo(px+20*(1-t*.5),py+13);g.stroke()}}});

/* building facades: colour + emissive (lit windows / neon shop) pairs */
var SHOPS=[["قهوة بلدي","#ff8c42"],["صيدلية النور","#37e0c8"],["سوبر ماركت","#ffd166"],
 ["مخبز وحلويات","#ff5f8f"],["حلاق الأسطى","#5fb2ff"],["مكتبة المعرفة","#b48cff"],
 ["كشري أبو طارق","#ff5252"],["موبايلات","#4dd0e1"]];
function facadePair(seed,base,floors,shop){var r=RNG(seed);
 var mapC=document.createElement("canvas");mapC.width=256;mapC.height=512;
 var emiC=document.createElement("canvas");emiC.width=256;emiC.height=512;
 var g=mapC.getContext("2d"),e=emiC.getContext("2d");
 var gr=g.createLinearGradient(0,0,0,512);
 gr.addColorStop(0,base);gr.addColorStop(1,"#8a7358");
 g.fillStyle=gr;g.fillRect(0,0,256,512);
 speckle(g,256,512,900,["rgba(90,70,48,.25)","rgba(255,244,220,.18)"],r,2,6);
 e.fillStyle="#000";e.fillRect(0,0,256,512);
 var shopH=86,topH=512-shopH,rowH=topH/floors;
 for(var f=0;f<floors;f++){var y=f*rowH;
  g.fillStyle="rgba(70,52,34,.45)";g.fillRect(0,y+rowH-4,256,4);
  for(var c=0;c<3;c++){var x=22+c*76,wy=y+rowH*.2,ww=48,wh=rowH*.52;
   var lit=r()<.42;
   g.fillStyle="#f0e6d2";g.fillRect(x-4,wy-4,ww+8,wh+8);
   var wg=g.createLinearGradient(x,wy,x+ww,wy+wh);
   if(lit){wg.addColorStop(0,"#ffe2a0");wg.addColorStop(1,"#e8a94e")}
   else{wg.addColorStop(0,"#7fa6ba");wg.addColorStop(.5,"#47687c");wg.addColorStop(1,"#2e4a5c")}
   g.fillStyle=wg;g.fillRect(x,wy,ww,wh);
   g.fillStyle="rgba(255,255,255,.35)";
   g.beginPath();g.moveTo(x+6,wy+wh);g.lineTo(x+22,wy);g.lineTo(x+32,wy);
   g.lineTo(x+16,wy+wh);g.fill();
   g.strokeStyle="#3a3f44";g.lineWidth=3;g.strokeRect(x,wy,ww,wh);
   if(r()<.55){g.fillStyle="#2e6b4f";g.fillRect(x-13,wy-2,10,wh+4);g.fillRect(x+ww+3,wy-2,10,wh+4);
    g.strokeStyle="rgba(0,0,0,.45)";g.lineWidth=1.4;
    for(var sh2=0;sh2<7;sh2++){g.beginPath();g.moveTo(x-13,wy+4+sh2*wh/7);
     g.lineTo(x-3,wy+4+sh2*wh/7);g.moveTo(x+ww+3,wy+4+sh2*wh/7);
     g.lineTo(x+ww+13,wy+4+sh2*wh/7);g.stroke()}}
   g.beginPath();g.moveTo(x+ww/2,wy);g.lineTo(x+ww/2,wy+wh);g.stroke();
   if(lit){var eg=e.createLinearGradient(x,wy,x,wy+wh);
    eg.addColorStop(0,"#ffd98a");eg.addColorStop(1,"#c47b2a");
    e.fillStyle=eg;e.fillRect(x,wy,ww,wh);
    if(r()<.6){e.fillStyle="rgba(60,30,10,.85)";
     e.beginPath();e.arc(x+ww*(0.3+r()*.4),wy+wh*.55,7,0,7);e.fill();
     e.fillRect(x+ww*.3,wy+wh*.62,ww*.4,wh*.38)}}
   if(r()<.5){g.fillStyle="#e8e8e8";g.fillRect(x+ww-16,wy+wh+5,24,15);
    g.strokeStyle="#9aa4aa";g.lineWidth=1.6;g.strokeRect(x+ww-16,wy+wh+5,24,15);
    g.beginPath();g.arc(x+ww-4,wy+wh+12,5,0,7);g.stroke()}
   if(c===1&&r()<.8){g.fillStyle="rgba(60,44,30,.8)";
    g.fillRect(x-10,wy+wh+2,ww+20,5);
    for(var bx=x-8;bx<x+ww+8;bx+=7)g.fillRect(bx,wy+wh-13,2.4,15);
    g.fillRect(x-10,wy+wh-15,ww+20,3);
    if(r()<.55){var cols=["#e23b3b","#2e86de","#f7f7f7","#20bf6b"];
     for(var li=0;li<3;li++){g.fillStyle=cols[(r()*4)|0];
      g.fillRect(x+2+li*15,wy+wh-13,12,13)}}}
   if(r()<.3){g.fillStyle="rgba(70,54,36,.28)";
    g.fillRect(x+4,wy+wh+8,7,26+r()*30)}}}
 /* ground-floor shop */
 var sy=512-shopH;
 g.fillStyle="#4a3b2c";g.fillRect(0,sy,256,shopH);
 g.fillStyle=shop[1];g.fillRect(0,sy,256,30);
 g.fillStyle="#14100c";g.font="bold 25px Tahoma";g.textAlign="center";
 g.fillText(shop[0],128,sy+23);
 e.fillStyle=shop[1];e.shadowColor=shop[1];e.shadowBlur=16;
 e.font="bold 25px Tahoma";e.textAlign="center";e.fillText(shop[0],128,sy+23);
 e.shadowBlur=0;
 for(var i=0;i<8;i++){g.fillStyle=i%2?"#c0392b":"#f4f0e6";
  g.beginPath();g.moveTo(i*32,sy+30);g.lineTo(i*32+32,sy+30);
  g.lineTo(i*32+26,sy+46);g.lineTo(i*32+6,sy+46);g.fill()}
 var sg=g.createLinearGradient(0,sy+46,0,512);
 sg.addColorStop(0,"#ffe9bb");sg.addColorStop(1,"#b97e3e");
 g.fillStyle=sg;g.fillRect(14,sy+48,228,shopH-50);
 e.fillStyle="#8a5a24";e.fillRect(14,sy+48,228,shopH-50);
 g.globalAlpha=.5;
 for(var sh=0;sh<3;sh++){g.fillStyle="rgba(90,50,20,.8)";
  g.fillRect(20,sy+58+sh*11,216,3);
  for(var it=0;it<12;it++){g.fillStyle=["#c0392b","#2980b9","#27ae60","#f39c12"][(r()*4)|0];
   g.fillRect(25+it*18,sy+51+sh*11,7,6)}}
 g.globalAlpha=1;
 g.fillStyle="rgba(255,255,255,.20)";
 g.beginPath();g.moveTo(30,512);g.lineTo(90,sy+48);g.lineTo(125,sy+48);
 g.lineTo(70,512);g.fill();
 g.strokeStyle="#2c241c";g.lineWidth=4;g.strokeRect(14,sy+48,228,shopH-50);
 function tx(cnv){var t=new THREE.CanvasTexture(cnv);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
 return {map:tx(mapC),emissive:tx(emiC)}}
var facadeMats=[],facadeMatsFlip=[];
[["#d9b48a",6],["#c99b6d",6],["#e6cba3",7],["#b98a5e",6],["#d8c9b8",7],["#cbb59a",6],
 ["#d9b48a",10],["#c4a37e",11],["#e0c9a8",10],["#b98a5e",11]].forEach(function(cfg,i){
 var pair=facadePair(100+i*17,cfg[0],cfg[1],SHOPS[i%SHOPS.length]);
 function mk(flip){var m=pair.map,e=pair.emissive;
  if(flip){m=pair.map.clone();e=pair.emissive.clone();
   [m,e].forEach(function(t){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;t.needsUpdate=true})}
  return std({map:m,emissive:0xffffff,emissiveMap:e,emissiveIntensity:0,
   roughness:.92,envMapIntensity:.3})}
 facadeMats.push(mk(false));facadeMatsFlip.push(mk(true))});
var allFacadeMats=facadeMats.concat(facadeMatsFlip);
allFacadeMats.forEach(function(m){
 applyPBR(m,"plaster",2,3,{noDiff:true,normalScale:.32})});
var shopSignMats=SHOPS.map(function(s){
 var t=canvasTex(512,96,function(g,w,h){g.fillStyle="#171310";g.fillRect(0,0,w,h);
  g.strokeStyle=s[1];g.lineWidth=5;g.strokeRect(6,6,w-12,h-12);
  g.fillStyle=s[1];g.shadowColor=s[1];g.shadowBlur=18;
  g.font="bold 52px Tahoma";g.textAlign="center";g.fillText(s[0],w/2,66)});
 return std({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.18,roughness:.6})});
var posterMats=[["سافر معانا","#0b5a4a","#ffd166"],["حلويات الشرق","#7a1f2b","#ffe9bb"],
 ["موبايلات بالتقسيط","#123c5e","#7ee0ff"],["قهوة بلدي أصيلة","#4a2c14","#ffb52e"]].map(function(p){
 var t=canvasTex(512,320,function(g,w,h){var r=RNG(p[0].length*7);
  var gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,p[1]);gr.addColorStop(1,"#0d1418");
  g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.fillStyle=p[2];g.globalAlpha=.25;
  g.beginPath();g.arc(w*.82,h*.25,90,0,7);g.fill();g.globalAlpha=1;
  speckle(g,w,h,160,["rgba(255,255,255,.14)"],r,2,5);
  g.fillStyle=p[2];g.font="bold 64px Tahoma";g.textAlign="center";
  g.shadowColor=p[2];g.shadowBlur=14;g.fillText(p[0],w/2,h/2+10);
  g.shadowBlur=0;g.fillStyle="#fff";g.font="bold 34px Tahoma";
  g.fillText("على الخط · سواق مصر",w/2,h/2+72)});
 return std({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:.22,
  roughness:.55,side:THREE.DoubleSide})});

/* ---------- ground, embankment, water, cross streets ---------- */
var groundMat=wet(std({map:groundTex,roughness:1,envMapIntensity:.3}),.55,.08);
regScroll(groundTex,14.67);
var waterMats=[];
applyPBR(groundMat,"sand",6,110,{color:0xe6d7b8,scrollTile:4,normalScale:.7});
var ground=plane(25.6,440,groundMat,0,-.58,-95);ground.rotation.x=-Math.PI/2;
var embankMat=wet(std({map:ballastTex,roughness:1,envMapIntensity:.35}),.42,.1);
applyPBR(embankMat,"gravel",4,110,{color:0xcbb59a,scrollTile:4});
var embank=box(17.4,.62,440,embankMat,0,-.36,-95,scene,false,true);
var paveMat=wet(std({map:pavementTex,roughness:.94,envMapIntensity:.4}),.3,.12);
regScroll(pavementTex,4.63);
applyPBR(paveMat,"pavement",1,110,{color:0xf2e8d8,scrollTile:4,normalScale:.6});
[-1,1].forEach(function(s){
 var sw=box(3.6,.75,440,paveMat,s*10.6,-.36,-95,scene,false,true);
 var wall=box(.5,2.6,440,std({color:0x6e6252,roughness:1}),s*12.55,-1.6,-95);
 var waterMat=wet(std({map:waterTex,color:0x8fb8c8,roughness:.14,
  metalness:.35,envMapIntensity:1.6}),.05,.5);
 waterMats.push(waterMat);
 var water=plane(96,440,waterMat,s*60,-2.75,-95);
 water.rotation.x=-Math.PI/2;water.receiveShadow=false;
 var shore=box(20,2.9,440,std({color:0x9a8668,roughness:1}),s*50,-1.45,-95)});
var crossStreets=[];
var crossMarkTex=canvasTex(512,256,function(g,w,h){g.clearRect(0,0,w,h);
 g.fillStyle="#ffd166";for(var x=10;x<w;x+=64)g.fillRect(x,h/2-4,38,8);
 g.fillStyle="rgba(240,244,248,.92)";
 for(var y=18;y<h-10;y+=34){g.fillRect(52,y,26,18);g.fillRect(w-78,y,26,18)}});
crossMarkTex.wrapS=THREE.RepeatWrapping;crossMarkTex.repeat.set(3,1);
for(var i=0;i<5;i++){var cg=new THREE.Group();
 var slabMat=wet(std({map:crossTex,roughness:.95,envMapIntensity:.45}),.22,.15);
 applyPBR(slabMat,"asphalt",22,2,{color:0xb8bcc2,normalScale:.7});
 var slab=plane(86,7.6,slabMat,0,-.015,0,cg);slab.rotation.x=-Math.PI/2;
 var cmark=plane(86,7.6,new THREE.MeshStandardMaterial({map:crossMarkTex,
  transparent:true,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,
  envMapIntensity:.3}),0,.005,0,cg);
 cmark.rotation.x=-Math.PI/2;cmark.receiveShadow=false;
 var cp=new Parts();cp.box(86,.22,.4,0xcabfa8,0,-.05,-4);
 cp.box(86,.22,.4,0xcabfa8,0,-.05,4);cg.add(cp.build(VC,false));
 cg.position.z=18-i*58;scene.add(cg);crossStreets.push(cg)}
waterMats.forEach(function(m){
 applyPBR(m,"plaster",24,110,{noDiff:true,noRough:true,normalScale:.55,
  onDone:function(mat){waterNorTex=mat.normalMap}})});
var waterNorTex=null;
/* puddles: glossy fake reflections */
var puddleMat=std({color:0x16283a,roughness:.05,metalness:.72,
 envMapIntensity:1.7,transparent:true,opacity:0});
var puddles=[],pr=RNG(55);
for(var i=0;i<10;i++){var pd=plane(1,1,puddleMat,(pr()-.5)*17,.02,-pr()*235+22);
 pd.rotation.x=-Math.PI/2;pd.scale.set(1.6+pr()*3.4,2.4+pr()*5,1);
 pd.receiveShadow=false;pd.renderOrder=1;scene.add(pd);puddles.push(pd)}

/* ---------- rails: 3 tracks, sleepers, catenary, branches ---------- */
var railGroup=new THREE.Group();scene.add(railGroup);
var ballastMat=wet(std({map:ballastTex,roughness:1,envMapIntensity:.35}),.42,.1);
regScroll(ballastTex,6.875);
applyPBR(ballastMat,"gravel",1,110,{color:0xd8c2a4,scrollTile:4});
[-5,0,6.8].forEach(function(tx){
 var bal=plane(3.5,440,ballastMat,tx,-.03,-95,railGroup);bal.rotation.x=-Math.PI/2;
 [-.75,.75].forEach(function(o){
  box(.16,.1,440,M.darkSteel,tx+o,.03,-95,railGroup);
  var rail=box(.11,.15,440,M.steel,tx+o,.13,-95,railGroup);rail.receiveShadow=false})});
var sleeperCount=132,sleeperMat=std({color:0xffffff,roughness:.95});
applyPBR(sleeperMat,"planks",1,1,{normalScale:.5});
var sleepers=new THREE.InstancedMesh(unitBox,sleeperMat,sleeperCount*3);
sleepers.receiveShadow=true;
(function(){var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),r=RNG(21),idx=0;
 [-5,0,6.8].forEach(function(tx){for(var i=0;i<sleeperCount;i++){
  m4.compose(new THREE.Vector3(tx,-.01,26-i*1.42),q,new THREE.Vector3(2.45,.13,.58));
  sleepers.setMatrixAt(idx,m4);
  sleepers.setColorAt(idx,new THREE.Color().setHSL(.07,.32,.16+r()*.13));idx++}});
 sleepers.instanceMatrix.needsUpdate=true;
 if(sleepers.instanceColor)sleepers.instanceColor.needsUpdate=true})();
railGroup.add(sleepers);
[-5,0,6.8].forEach(function(tx){
 var wire=box(.045,.045,440,M.darkSteel,tx,6.18,-95,railGroup);
 wire.receiveShadow=false;
 var mess=box(.04,.04,440,M.darkSteel,tx,7.05,-95,railGroup);mess.receiveShadow=false});
var poles=[];
for(var i=0;i<8;i++){var pp=new Parts();
 [-7.6,7.6].forEach(function(x){
  pp.cyl(.13,.18,7.9,0x39474f,x,3.85,0,0,0,0,10);
  pp.box(.7,.5,.7,0x8a7a5f,x,.1,0)});
 pp.box(16,.24,.24,0x39474f,0,7.75,0);
 pp.box(16,.14,.14,0x2c383f,0,7.25,0);
 for(var dx=-7;dx<=7;dx+=2)pp.tube(dx,7.75,0,dx+1,7.25,0,.035,0x2c383f);
 [-5,0,6.8].forEach(function(tx){
  pp.tube(tx,7.25,0,tx,6.55,0,.04,0x22282c);
  pp.box(.5,.09,.09,0x22282c,tx,6.5,0)});
 var poleMesh=pp.build(VCmetal,true);railGroup.add(poleMesh);
 poleMesh.position.z=16-i*34;poles.push(poleMesh)}
var branchNames=["خط فرعي — الورشة","خط الصعيد","خط إسكندرية","خط الدلتا","خط الميناء","خط العاصمة"];
function branchTex(txt){return canvasTex(512,128,function(g,w,h){
 g.fillStyle="#123c5e";g.fillRect(0,0,w,h);
 g.strokeStyle="#ffd166";g.lineWidth=6;g.strokeRect(7,7,w-14,h-14);
 g.fillStyle="#fff";g.font="bold 44px Tahoma";g.textAlign="center";
 g.fillText(txt,w/2,82)})}
var branches=[];
for(var bi=0;bi<3;bi++){var bg=new THREE.Group();
 [-.75,.75].forEach(function(o){var r=box(.11,.15,95,M.steel,o,.13,-47,bg);
  r.rotation.y=.15;r.receiveShadow=false});
 var bt=plane(3.4,95,ballastMat,-7,-.03,-47,bg);
 bt.rotation.x=-Math.PI/2;bt.rotation.z=.15;
 var board=box(4.8,1.2,.16,std({map:branchTex(branchNames[bi*2]),roughness:.6,
  emissive:0x223a55,emissiveIntensity:.35}),-3.6,2.5,-18,bg,true);
 board.rotation.y=.5;
 cyl(.07,.09,2.5,M.darkSteel,-3.6,1.1,-18,bg,10,true);
 bg.position.set(-5,0,-55-bi*88);railGroup.add(bg);branches.push(bg)}

/* ---------- road (microbus) ---------- */
var roadGroup=new THREE.Group();scene.add(roadGroup);
var roadMat=wet(std({map:roadTex,roughness:.94,envMapIntensity:.5}),.16,.22);
regScroll(roadTex,12.94);
applyPBR(roadMat,"asphalt",3,110,{color:0xc4c9cf,scrollTile:4,normalScale:.75});
var road=plane(12.4,440,roadMat,0,.012,-95,roadGroup);road.rotation.x=-Math.PI/2;
var markTex=canvasTex(512,512,function(g,w,h){g.clearRect(0,0,w,h);
 g.fillStyle="rgba(232,236,240,.95)";g.fillRect(16,0,7,h);g.fillRect(w-23,0,7,h);
 [w/3,2*w/3].forEach(function(x){g.fillRect(x-4,20,8,150);g.fillRect(x-4,300,8,150)});
 g.fillStyle="rgba(255,209,102,.9)";g.fillRect(w/2-3,0,6,h)});
markTex.wrapS=markTex.wrapT=THREE.RepeatWrapping;markTex.repeat.set(1,34);
regScroll(markTex,12.94);
var roadMark=plane(12.4,440,new THREE.MeshStandardMaterial({map:markTex,
 transparent:true,roughness:.8,polygonOffset:true,polygonOffsetFactor:-2,
 envMapIntensity:.35}),0,.03,-95,roadGroup);
roadMark.rotation.x=-Math.PI/2;roadMark.receiveShadow=false;
[-1,1].forEach(function(s){
 box(3.4,.3,440,paveMat,s*7.9,.02,-95,roadGroup,false,true)});

/* ---------- buildings: near detailed + far skyline ---------- */
var buildings=[],farBuildings=[];
function buildBuilding(i,side,far){
 var r=RNG(300+i*13+(side>0?7:0));
 var w=far?11+r()*7:9.5+r()*4.5,d=far?10+r()*6:9+r()*4;
 var h=far?22+r()*15:(i%3===0?19+r()*6:12.5+r()*6);
 var fi=far?6+(i%4):i%6;
 var grp=new THREE.Group();
 var body=new THREE.Mesh(unitBox,side>0?facadeMatsFlip[fi]:facadeMats[fi]);
 body.scale.set(w,h,d);body.position.y=h/2+.12;
 body.castShadow=!far;body.receiveShadow=true;grp.add(body);
 if(!far){
  var p=new Parts(),face=-side;
  p.box(w+3.4,2.7,d+3.4,0x77664e,0,-1.22,0);            /* plinth to the water */
  p.box(w+3.7,.35,d+3.7,0x5d5040,0,-2.35,0);             /* wet band */
  p.box(w+.6,.75,d+.6,0x8a5a33,0,h+.45,0);               /* parapet */
  p.box(w+.9,.22,d+.9,0xa8763e,0,h+.9,0);
  var floors=Math.max(3,Math.round(h/3.1));
  for(var f=1;f<floors;f+=2){var by=.4+f*(h/floors);
   [-d*.26,d*.26].forEach(function(bz){
    p.box(1.15,.16,2.5,0xbfae92,face*(w/2+.55),by,bz);
    p.box(.07,.75,2.5,0x3c4650,face*(w/2+1.08),by+.42,bz);
    p.box(1.1,.07,2.5,0x3c4650,face*(w/2+.55),by+.8,bz)})}
  for(var a=0;a<3;a++)p.box(.55,.62,.95,0xe8ecee,face*(w/2+.3),
   3.4+r()*(h-5),(r()-.5)*(d-2.4));
  p.cyl(1.05,1.05,1.7,0x37474f,w*.26,h+1.75,0,0,0,0,14);  /* roof tank */
  p.cyl(.12,1.15,.6,0x263238,w*.26,h+2.9,0,0,0,0,14);
  p.box(1.7,1.1,2.2,0x9a8668,-w*.28,h+1.35,d*.2);         /* roof room */
  for(var dsh=0;dsh<3;dsh++){var dx2=(r()-.5)*(w-3),dz2=(r()-.5)*(d-3);
   p.cyl(.08,.08,1.1,0x39474f,dx2,h+1.4,dz2,0,0,0,8);
   p.add(new THREE.CylinderGeometry(.95,.25,.42,16),0xe8ecee,dx2,h+2.1,dz2,.7,0,face*.5)}
  if(i%9===4){p.cyl(.62,1.05,h*.62,0xd8cdb4,face*(w/2+1.6),h*.72,0,0,0,0,12);
   p.cyl(.05,1.05,2.7,0x0b5a4a,face*(w/2+1.6),h*1.12,0,0,0,0,12);
   p.sph(.22,0xffd166,face*(w/2+1.6),h*1.12+1.55,0)}
  var awn=p.box(1.9,.13,d*.78,[0xc0392b,0x0b5a4a,0x1d5f8a,0xd4820a][i%4],
   face*(w/2+.85),3.32,0,0,0,face*.42);
  var detail=p.build(VC,true);grp.add(detail);
  var sign=plane(d*.82,1.05,shopSignMats[i%shopSignMats.length],
   face*(w/2+.09),4.15,0,grp);
  sign.rotation.y=side>0?-Math.PI/2:Math.PI/2;sign.receiveShadow=false;
  grp.userData.sign=sign;
 }
 grp.position.set(side*(far?47+r()*7:18.6+r()*3.4),far?0:0,0);
 scene.add(grp);return grp}
for(var i=0;i<24;i++){var side=i%2?1:-1;
 var b=buildBuilding(i,side,false);
 b.position.z=24-Math.floor(i/2)*22.5;buildings.push(b)}
var farMesh=new THREE.InstancedMesh(unitBox,facadeMats[7],16);
farMesh.receiveShadow=true;scene.add(farMesh);
for(var i=0;i<16;i++){var side2=i%2?1:-1,fr=RNG(900+i*7);
 farBuildings.push({x:side2*(46+fr()*8),z:10-Math.floor(i/2)*36,
  w:11+fr()*7,h:22+fr()*15,d:10+fr()*6})}
var farM4=new THREE.Matrix4(),farQ=new THREE.Quaternion(),
 farV1=new THREE.Vector3(),farV2=new THREE.Vector3();
function updateFar(){farBuildings.forEach(function(f,i){
 farM4.compose(farV1.set(f.x,f.h/2,f.z),farQ,farV2.set(f.w,f.h,f.d));
 farMesh.setMatrixAt(i,farM4)});farMesh.instanceMatrix.needsUpdate=true}
updateFar();

/* palms, lamps, billboards, sidewalk props */
var palms=[],lamps=[],billboards=[],props=[];
var frondMat=std({map:frondTex,transparent:true,alphaTest:.42,side:THREE.DoubleSide,
 roughness:.9,envMapIntensity:.3});
for(var i=0;i<10;i++){var side=i%2?1:-1,pg=new THREE.Group(),pp2=new Parts();
 var lean=side*.5;
 pp2.tube(0,0,0,lean*.4,2.4,0,.21,0x7a5a3a);
 pp2.tube(lean*.4,2.4,0,lean*.8,4.8,0,.17,0x84643f);
 pp2.tube(lean*.8,4.8,0,lean,6.6,0,.14,0x7a5a3a);
 for(var cn=0;cn<4;cn++)pp2.sph(.24,0x6b4a26,lean+Math.cos(cn*1.7)*.34,6.45,Math.sin(cn*1.7)*.34);
 var trunk=pp2.build(VCrough,true);pg.add(trunk);
 for(var a=0;a<2;a++){var fr=plane(5.6,2.9,frondMat,lean,7.6,0,pg);
  fr.rotation.y=a*Math.PI/2+.4;fr.rotation.z=.1;fr.castShadow=false;fr.receiveShadow=false}
 blob(3.4,3.4,0,.05,0,pg,.3);
 pg.position.set(side*12.1,0,20-Math.floor(i/2)*53);scene.add(pg);palms.push(pg)}
for(var i=0;i<10;i++){var side=i%2?1:-1,lg=new THREE.Group(),lp=new Parts();
 lp.cyl(.09,.14,7.2,0x2e3a42,0,3.6,0,0,0,0,10);
 lp.box(.65,.5,.65,0x8a7a5f,0,.22,0);
 lp.tube(0,7.1,0,-side*2.3,7.45,0,.07,0x2e3a42);
 lp.box(.85,.16,.4,0x22282c,-side*2.55,7.42,0);
 lg.add(lp.build(VCmetal,true));
 var bulb=new THREE.Mesh(new THREE.SphereGeometry(.27,14,11),M.lampOn.clone());
 bulb.position.set(-side*2.55,7.28,0);lg.add(bulb);
 var lgGlow=glow(0xffc978,4.6,0);lgGlow.position.copy(bulb.position);lg.add(lgGlow);
 var lgStreak=streak(0xffb75e,1.7,11,-side*2.55,.07,5.2,lg);
 lg.userData={bulb:bulb,glow:lgGlow,streak:lgStreak,side:side};
 lg.position.set(side*9.9,0,16-Math.floor(i/2)*53);scene.add(lg);lamps.push(lg)}
for(var i=0;i<6;i++){var side=i%2?1:-1,bb=new THREE.Group(),bp=new Parts();
 bp.cyl(.14,.18,6.4,0x39474f,-2.2,3.2,0,0,0,0,10);
 bp.cyl(.14,.18,6.4,0x39474f,2.2,3.2,0,0,0,0,10);
 bp.box(7.6,3.9,.22,0x22282c,0,7.6,0);
 bb.add(bp.build(VCmetal,true));
 var panel=plane(7.2,3.5,posterMats[i%posterMats.length],0,7.6,.14,bb);
 panel.receiveShadow=false;
 bb.rotation.y=side>0?-Math.PI/2+.38:Math.PI/2-.38;
 var bbStreak=streak(0xff9a5e,2.6,12,-side*1.5,.07,5.5,bb);
 bb.userData.streak=bbStreak;
 bb.position.set(side*17.5,0,-8-Math.floor(i/2)*86);scene.add(bb);billboards.push(bb)}
for(var i=0;i<8;i++){var side=i%2?1:-1,prp=new Parts(),r=RNG(600+i);
 if(i%3===0){prp.box(1.1,1.1,1.1,0xa8763e,0,.55,0,0,r()*.6,0);
  prp.box(.9,.9,.9,0x8a5a33,.3,1.5,.1,0,r()*.8,0);
  prp.cyl(.42,.42,1.05,0x1d5f8a,1.15,.53,.3,0,0,0,14)}
 else if(i%3===1){prp.box(2.4,.14,.7,0x8a5a33,0,.62,0);
  prp.box(2.4,.7,.13,0x7a4e2c,0,1.05,side*.34);
  prp.box(.14,.62,.6,0x39474f,-1,.31,0);prp.box(.14,.62,.6,0x39474f,1,.31,0)}
 else{prp.cyl(.34,.28,.95,0x0b5a4a,0,.48,0,0,0,0,12);
  prp.cyl(.38,.38,.14,0x084a3e,0,1.0,0,0,0,0,12)}
 var propMesh=prp.build(VC,true);
 var propGrp=new THREE.Group();propGrp.add(propMesh);
 propGrp.position.set(side*10.9,0,6-Math.floor(i/2)*62);
 propGrp.userData={fallback:propMesh,kind:i%3,side:side,seed:i};
 scene.add(propGrp);props.push(propGrp)}

/* iron truss bridges (train passes through, water both sides) */
var bridges=[];
var bridgeMat=std({vertexColors:true,roughness:.9,metalness:.5,envMapIntensity:.85});
applyPBR(bridgeMat,"rusty",3,3,{color:0x9fb4c0,normalScale:.6});
for(var i=0;i<2;i++){var br=new THREE.Group(),bp2=new Parts();
 [-6.6,6.6].forEach(function(x){
  bp2.box(.55,.7,62,0x8fa5b2,x,9.3,-28);
  bp2.box(.55,.7,62,0x8fa5b2,x,.1,-28);
  for(var k=0;k<5;k++){bp2.box(.44,9.4,.44,0xa8bcc8,x,4.7,2-k*15);
   bp2.tube(x,.4,2-k*15,x,9.1,-13-k*15,.17,0xa8bcc8);
   bp2.tube(x,9.1,2-k*15,x,.4,-13-k*15,.17,0x8fa5b2)}
  bp2.cyl(1.7,2.2,5.4,0x8a7a5f,x,-2.2,-10,0,0,0,14);
  bp2.cyl(1.7,2.2,5.4,0x8a7a5f,x,-2.2,-46,0,0,0,14)});
 for(var k=0;k<5;k++){bp2.box(13.8,.45,.45,0xa8bcc8,0,9.35,2-k*15);
  bp2.tube(-6.6,9.35,2-k*15,6.6,9.35,-6-k*15,.13,0x8fa5b2)}
 br.add(bp2.build(bridgeMat,true));
 var bsign=box(6.6,1.5,.2,std({map:branchTex("كوبري على النيل"),roughness:.6,
  emissive:0x223a55,emissiveIntensity:.4}),0,10.7,3,br,true);
 br.position.z=-95-i*150;scene.add(br);bridges.push(br)}

/* ---------- people: varied, merged body + swinging arms ---------- */
var pcols=[0xe67e22,0x2980b9,0x27ae60,0xc0392b,0x8e44ad,0xd4ac0d,0x16a085,0x2c3e50,
 0xe91e63,0x795548];
var skinTones=[0xf2c79b,0xe0ac7e,0xc68642,0x9c6642];
var hijabCols=[0xe91e63,0x5e35b1,0x00897b,0x3949ab,0x6d4c41,0x212121];
var peopleReg=[];
function figure(seed,opts){opts=opts||{};var r=RNG(seed*37+5);
 if(window.People3D){
  var shirt0=opts.shirt!==undefined?opts.shirt:pcols[(r()*pcols.length)|0];
  var tint=new THREE.Color(shirt0).lerp(new THREE.Color(0xffffff),.68).getHex();
  var person=window.People3D.makePerson({char:Math.abs(seed)%3,tint:tint,
   anim:opts.anim||(opts.seated?"Idle":(seed%4===0?"Wave":"Idle")),
   sit:!!opts.seated,sitDrop:opts.sitDrop});
  person.scale.setScalar(1.5);person.rotation.y=Math.PI;
  var gg=new THREE.Group();gg.add(person);
  var sc0=opts.scale||(.93+r()*.13);gg.scale.setScalar(sc0);
  var dL=new THREE.Group(),dR=new THREE.Group();
  gg.userData.armL=dL;gg.userData.armR=dR;gg.userData.arm=dR;
  gg.userData.person=person;
  gg.userData.setAnim=function(n,sp){person.userData.setAnim(n,sp)};
  peopleReg.push({g:gg,person:person});
  return gg;
 }
 var shirt=opts.shirt!==undefined?opts.shirt:pcols[(r()*pcols.length)|0];
 var pants=[0x37474f,0x263238,0x4e342e,0x1a237e,0x616161][(r()*5)|0];
 var skin=skinTones[(r()*skinTones.length)|0];
 var dress=opts.dress!==undefined?opts.dress:r()<.34;
 var hijab=dress&&r()<.75,cap=!hijab&&r()<.3;
 var g=new THREE.Group(),p=new Parts();
 if(opts.seated){
  p.box(.62,.85,.42,shirt,0,1.12,0);                       /* torso */
  p.box(.24,.2,.72,pants,-.17,.68,-.3);p.box(.24,.2,.72,pants,.17,.68,-.3);
  p.cyl(.1,.09,.55,pants,-.17,.32,-.62);p.cyl(.1,.09,.55,pants,.17,.32,-.62);
  p.box(.2,.12,.34,0x212121,-.17,.06,-.7);p.box(.2,.12,.34,0x212121,.17,.06,-.7);
 }else if(dress){
  p.cyl(.34,.52,1.32,shirt,0,.72,0,0,0,0,14);              /* abaya/galabeya */
  p.box(.6,.62,.4,shirt,0,1.52,0);
  p.box(.2,.12,.36,0x212121,-.16,.06,-.08);p.box(.2,.12,.36,0x212121,.16,.06,-.08);
 }else{
  p.cyl(.1,.09,.78,pants,-.16,.42,0);p.cyl(.1,.09,.78,pants,.16,.42,0);
  p.box(.2,.12,.36,0x212121,-.16,.06,-.07);p.box(.2,.12,.36,0x212121,.16,.06,-.07);
  p.add(new THREE.CapsuleGeometry(.33,.55,4,12),shirt,0,1.22,0);
 }
 var headY=opts.seated?1.82:2.02;
 p.sph(.29,skin,0,headY,-.03);
 if(hijab){var hc=hijabCols[(r()*hijabCols.length)|0];
  p.sph(.34,hc,0,headY+.04,.06,1,1.12,1);
  p.cyl(.3,.44,.5,hc,0,headY-.42,.05,0,0,0,14)}
 else if(cap){p.sph(.305,shirt,0,headY+.07,.02,1,.72,1);
  p.box(.42,.06,.34,shirt,0,headY+.1,-.36)}
 else p.sph(.305,[0x212121,0x3e2723,0x616161][(r()*3)|0],0,headY+.06,.07,1,.88,1);
 if(r()<.5&&!opts.seated){var bagC=pcols[(r()*pcols.length)|0];
  p.box(.16,.52,.42,bagC,.48,1.02,.05);
  p.tube(.4,1.62,0,.48,1.3,.05,.035,0x263238)}
 if(r()<.3)p.box(.34,.44,.1,0xf5f0e0,-.42,1.05,-.12,0,.3,0); /* newspaper/folder */
 var body=p.build(VC,true);g.add(body);
 function arm(side){var ag=new THREE.Group();
  ag.position.set(side*.4,opts.seated?1.42:1.62,0);
  var ap=new Parts();
  ap.cyl(.1,.085,.8,shirt,0,-.38,0,0,0,side*.07,10);
  ap.sph(.11,skin,0,-.82,0);
  ag.add(ap.build(VC,true));g.add(ag);return ag}
 g.userData.armL=arm(-1);g.userData.armR=arm(1);
 g.userData.arm=g.userData.armR;
 var sc=opts.scale||(.93+r()*.13);g.scale.setScalar(sc);
 return g}

/* ---------- station ---------- */
var signCanvas=document.createElement("canvas");signCanvas.width=1024;signCanvas.height=256;
var signTex=new THREE.CanvasTexture(signCanvas);signTex.colorSpace=THREE.SRGBColorSpace;
signTex.anisotropy=8;
function drawSign(name,sub){var g=signCanvas.getContext("2d");
 var gr=g.createLinearGradient(0,0,0,256);
 gr.addColorStop(0,"#1450b4");gr.addColorStop(1,"#082a66");
 g.fillStyle=gr;g.fillRect(0,0,1024,256);
 g.strokeStyle="#ffffff";g.lineWidth=13;g.strokeRect(11,11,1002,234);
 g.fillStyle="#fff";g.font="bold 94px Tahoma";g.textAlign="center";
 g.shadowColor="rgba(0,0,0,.55)";g.shadowBlur=10;
 g.fillText(name,512,112);g.shadowBlur=0;
 g.fillStyle="#ffd166";g.font="bold 46px Tahoma";g.fillText(sub,512,178);
 g.fillStyle="#ffffff";g.font="bold 34px Tahoma";g.fillText("مصر · EGYPT",512,228);
 signTex.needsUpdate=true}
drawSign("حلوان","الخط الأول · حلوان – المرج");
var station=new THREE.Group();scene.add(station);
box(4.4,1.1,66,M.platform,4.15,.08,0,station,false,true);
var platTopMat=wet(std({map:platformTex,roughness:.9,envMapIntensity:.5}),.24,.14);
applyPBR(platTopMat,"tiles",1.1,16.5,{color:0xf0e6d2,normalScale:.55});
var platTop=plane(4.4,66,platTopMat,4.15,.645,0,station);platTop.rotation.x=-Math.PI/2;
box(.5,.045,66,std({color:0xe8b93b,roughness:.8}),2.5,.665,0,station,false,true);
box(.16,.045,66,std({color:0xf2f4f6,roughness:.8}),2.12,.665,0,station,false,true);
box(2.6,.9,66,M.platform,-7.6,-.02,0,station,false,true);
blob(6,68,4.15,.02,0,station,.3);
var stParts=new Parts();
for(var i=0;i<6;i++){var cz=-27.5+i*11;
 stParts.cyl(.17,.2,5.4,0x0b5a4a,5.9,3.35,cz,0,0,0,12);
 stParts.tube(5.9,5.6,cz,3.2,6.25,cz,.09,0x084a3e);
 stParts.box(.8,.5,.8,0x8a7a5f,5.9,.85,cz)}
/* benches: real CC0 model placed by the model loader below */
stParts.box(2.3,2.8,3.6,0xe67e22,5.55,2.05,16);           /* kiosk */
stParts.box(2.9,.16,4.3,0x0b5a4a,5.55,3.6,16,0,0,.1);
for(var gi=0;gi<14;gi++)stParts.box(.3,.42,.3,
 pcols[gi%pcols.length],4.55,1.35+(gi%2)*.5,14.6+(gi%7)*.42);
stParts.box(1.15,2.1,.85,0xc0392b,5.7,1.7,-14);           /* vending machine */
stParts.box(.75,1.35,.1,0xbfe3f2,5.08,1.95,-14);
for(var fi2=0;fi2<22;fi2++)stParts.box(.09,1.5,.09,0x39474f,6.28,1.4,-31+fi2*3);
stParts.box(.08,.1,64,0x39474f,6.28,2.12,0);
stParts.box(.08,.1,64,0x39474f,6.28,1.45,0);
for(var si=0;si<5;si++)stParts.box(2.6,.32,1.1,0xb7ab94,7.6,.3+si*.34,26+si*.0);
stParts.cyl(.34,.28,.95,0x0b5a4a,3.1,1.12,-6,0,0,0,12);
stParts.cyl(.34,.28,.95,0x0b5a4a,3.1,1.12,9,0,0,0,12);
station.add(stParts.build(VC,true));
var canopy=box(4.3,.22,66,M.roof,4.9,6.35,0,station,true);
var canopyMat=canopy.material;
var stBldg=new THREE.Group();station.add(stBldg);
var stBldgBody=box(3.4,4.6,14,std({color:0xd9b48a,roughness:.9}),8.6,2.9,-8,stBldg,true);
var stBldgRoof=box(3.9,.35,14.8,std({color:0x8a3324,roughness:.8}),8.6,5.4,-8,stBldg,true);
var stTower=new THREE.Group();stTower.position.set(8.4,0,14);station.add(stTower);
(function(){var tp=new Parts();
 tp.cyl(1.5,1.7,3.2,0x7a8a94,0,7.6,0,0,0,0,14);
 tp.cyl(.12,.12,6.2,0x39474f,-1,3.1,-1,0,0,0,8);tp.cyl(.12,.12,6.2,0x39474f,1,3.1,-1,0,0,0,8);
 tp.cyl(.12,.12,6.2,0x39474f,-1,3.1,1,0,0,0,8);tp.cyl(.12,.12,6.2,0x39474f,1,3.1,1,0,0,0,8);
 stTower.add(tp.build(VCmetal,true))})();
var stMinaret=new THREE.Group();stMinaret.position.set(11,0,-24);station.add(stMinaret);
(function(){var mp=new Parts();
 mp.cyl(.55,.75,11,0xe6d3ac,0,5.5,0,0,0,0,12);
 mp.cyl(1.05,1.05,.5,0xc9a86a,0,8.6,0,0,0,0,12);
 mp.cyl(.05,.85,2.6,0x14665a,0,12.2,0,0,0,0,12);
 stMinaret.add(mp.build(VC,true))})();
var stSpeaker=new THREE.Group();stSpeaker.position.set(3.1,5.9,4);station.add(stSpeaker);
(function(){var sp=new Parts();
 sp.cyl(.07,.07,1.1,0x39474f,0,-.5,0,0,0,0,8);
 sp.cyl(.16,.5,.75,0xe8e2d4,-.35,.15,0,0,0,1.35,14);
 sp.cyl(.16,.5,.75,0xe8e2d4,.35,.15,0,0,0,-1.35,14);
 stSpeaker.add(sp.build(VCmetal,true))})();
canopy.rotation.z=.07;
box(.18,.85,66,std({color:0xffb52e,roughness:.55,emissive:0xcc7a00,
 emissiveIntensity:.22}),2.82,5.95,0,station,true);
var signMat=std({map:signTex,emissive:0xffffff,emissiveMap:signTex,
 emissiveIntensity:.3,roughness:.5});
[8,-16].forEach(function(sz){
 var sign=box(7.6,2.25,.24,signMat,4.3,5.05,sz,station,true);
 var sg=glow(0xffc978,7,0);sg.position.set(4.3,5.05,sz-.6);station.add(sg);
 station.userData["signGlow"+sz]=sg});
(function(){var fb=new Parts();
 fb.box(15,.35,2.2,0x5d6d7e,0,7.6,-20);
 fb.box(15,.9,.12,0x39474f,0,8.2,-21.05);fb.box(15,.9,.12,0x39474f,0,8.2,-18.95);
 [-6.8,6.8].forEach(function(x){fb.box(.5,7.6,.5,0x5d6d7e,x,3.8,-20.8);
  fb.box(.5,7.6,.5,0x5d6d7e,x,3.8,-19.2);
  for(var st2=0;st2<7;st2++)fb.box(1.6,.16,2.0,0x8a9aa4,x+(x<0?-1:1)*(1+st2*.55),6.9-st2*.95,-20)});
 for(var tr=0;tr<10;tr++)fb.tube(3.0,6.45,-30+tr*6.4,6.2,6.0,-27+tr*6.4,.06,0x39474f);
 station.add(fb.build(VCmetal,true));
 [-26,2,26].forEach(function(bz){var bd=box(4.6,1.15,.16,signMat,4.15,3.9,bz,station,true)})})();
var clockG=new THREE.Group();clockG.position.set(4.5,4.9,-5);station.add(clockG);
var clockFace=cyl(1.05,1.05,.18,std({color:0xffffff,roughness:.4,
 emissive:0xfff2d8,emissiveIntensity:.25}),0,0,0,clockG,28,true);
clockFace.rotation.z=Math.PI/2;
var clockRim=new THREE.Mesh(new THREE.TorusGeometry(1.05,.09,10,32),M.darkSteel);
clockRim.rotation.y=Math.PI/2;clockG.add(clockRim);
var hourP=new THREE.Group(),minP=new THREE.Group();
hourP.position.x=-.15;minP.position.x=-.17;clockG.add(hourP);clockG.add(minP);
box(.06,.6,.11,M.darkSteel,0,.26,0,hourP);
box(.05,.88,.08,M.darkSteel,0,.4,0,minP);
posterMats.forEach(function(pm,i){
 var poster=plane(2.6,1.65,pm,6.34,3.4,-20+i*13,station);
 poster.rotation.y=Math.PI/2;poster.receiveShadow=false});
var stationGlows=[];
[-22,0,22].forEach(function(lz){
 var lampBall=new THREE.Mesh(new THREE.SphereGeometry(.24,14,11),M.lampOn.clone());
 lampBall.position.set(4.6,5.75,lz);station.add(lampBall);
 var lg2=glow(0xffd9a0,5.2,0);lg2.position.copy(lampBall.position);station.add(lg2);
 var ls=streak(0xffc978,2,10,3.4,.68,lz+4.6,station);
 stationGlows.push({ball:lampBall,glow:lg2,streak:ls})});
var stationPeople=[];
for(var i=0;i<14;i++){var seated=i%4===3;
 var f=figure(40+i,{seated:seated,scale:i===6?.68:undefined,
  anim:seated?"Idle":(i%3===0?"Wave":"Walk"),sitDrop:.18});
 if(seated)f.position.set(5.2,.65,-12+Math.floor(i/4)*12);
 else f.position.set(3.4+(i%3)*.8,.65,-27+i*4.3);
 f.rotation.y=Math.PI/2;f.userData.baseZ=f.position.z;
 f.userData.baseY=f.position.y;f.userData.phase=i*1.7;
 f.userData.seated=seated;station.add(f);stationPeople.push(f)}

/* signal + level crossing */
var signalG=new THREE.Group();scene.add(signalG);
var sigParts=new Parts();
sigParts.cyl(.14,.18,6.6,0x39474f,2.9,3.3,0,0,0,0,10);
sigParts.box(.95,2,.55,0x1c242a,2.9,6.35,0);
sigParts.box(1.3,.16,.8,0x1c242a,2.9,7.45,0);
signalG.add(sigParts.build(VCmetal,true));
var sigRed=new THREE.Mesh(new THREE.SphereGeometry(.3,16,12),M.red.clone());
sigRed.position.set(2.9,6.82,.32);signalG.add(sigRed);
var sigGreen=new THREE.Mesh(new THREE.SphereGeometry(.3,16,12),M.green.clone());
sigGreen.position.set(2.9,5.92,.32);signalG.add(sigGreen);
var sigGlowR=glow(0xff4030,2.6,0);sigGlowR.position.copy(sigRed.position);signalG.add(sigGlowR);
var sigGlowG=glow(0x2eff7a,2.6,0);sigGlowG.position.copy(sigGreen.position);signalG.add(sigGlowG);
var crossG=new THREE.Group();scene.add(crossG);
var crossParts=new Parts();
crossParts.box(1,3.4,1,0xd8cdb4,3.8,1.7,0);
crossParts.box(1.3,.5,1.3,0xc0392b,3.8,3.55,0);
crossG.add(crossParts.build(VC,true));
var barrier=new THREE.Group();barrier.position.set(3.8,3.25,0);crossG.add(barrier);
var barParts=new Parts();
for(var i=0;i<5;i++)barParts.box(1.55,.32,.15,i%2?0xf4f6f8:0xe23b3b,-0.85-i*1.55,0,0);
barParts.box(.7,.7,.7,0x39474f,.55,-.3,0);
barrier.add(barParts.build(VC,true));
var crossL1=new THREE.Mesh(new THREE.SphereGeometry(.27,14,11),M.red.clone());
crossL1.position.set(3.8,4.15,.55);crossG.add(crossL1);
var crossL2=crossL1.clone();crossL2.position.x=4.55;crossG.add(crossL2);
var crossGlow=glow(0xff4030,3.4,0);crossGlow.position.set(4.15,4.15,.6);crossG.add(crossGlow);

/* ---------- geography themes by line (real-area character) ---------- */
var fieldTex=canvasTex(512,512,function(g,w,h){var r=RNG(21);
 var cols=["#3e7d32","#4c8a38","#5da244","#2f6b2c","#7aa64a"];
 for(var i=0;i<8;i++){g.fillStyle=cols[i%cols.length];g.fillRect(i*64,0,64,h);
  g.strokeStyle="rgba(30,70,25,.55)";g.lineWidth=2;
  for(var y=0;y<h;y+=16){g.beginPath();g.moveTo(i*64,y);g.lineTo(i*64+64,y+8);g.stroke()}}
 speckle(g,w,h,500,["rgba(255,255,220,.15)","rgba(20,60,20,.25)"],r,2,5)});
fieldTex.wrapS=fieldTex.wrapT=THREE.RepeatWrapping;fieldTex.repeat.set(3,26);
regScroll(fieldTex,16.9);
var themeG=new THREE.Group();scene.add(themeG);
var fieldMat=std({map:fieldTex,roughness:1,envMapIntensity:.25});
var fields=[];
[-1,1].forEach(function(s){var f=plane(85,440,fieldMat,s*58,-.5,-95,themeG);
 f.rotation.x=-Math.PI/2;f.receiveShadow=true;fields.push(f)});
var seaMat=std({map:waterTex,color:0x2e86de,roughness:.12,metalness:.1,envMapIntensity:1.2});
var sea=plane(150,440,seaMat,-95,-.35,-95,themeG);sea.rotation.x=-Math.PI/2;
var sandStrip=plane(16,440,std({color:0xe6d3a3,roughness:1}),-24,-.42,-95,themeG);
sandStrip.rotation.x=-Math.PI/2;
var yardDepot=new THREE.Group();themeG.add(yardDepot);
(function(){var yp=new Parts();
 [-14,14].forEach(function(x){yp.box(10,6,54,0x8a7a5f,x,3,-70);
  yp.box(11,.5,55,0x5d4037,x,6.3,-70);
  for(var d=0;d<4;d++)yp.box(.2,4.2,7,0x2c383f,x+(x<0?5.1:-5.1),2.1,-88+d*12)});
 for(var t2=0;t2<4;t2++){var tx2=-12+t2*8;
  yp.box(3.2,.18,300,0x4c3d2e,tx2,-.02,-80);
  yp.box(.12,.14,300,0xc3d0d6,tx2-.75,.12,-80);yp.box(.12,.14,300,0xc3d0d6,tx2+.75,.12,-80)}
 for(var c2=0;c2<8;c2++)yp.box(1.4,1.4,1.4,[0xa8763e,0x8a3324,0x3d5a45][c2%3],
  (c2%2?9.5:-9.5),.7,-30-c2*11,0,c2*.4,0);
 for(var cn2=0;cn2<10;cn2++){yp.add(new THREE.ConeGeometry(.42,.95,12),0xe67e22,
   (cn2%2?5.6:-5.6),.48,-18-cn2*7);yp.box(.8,.14,.8,0xf4f6f8,(cn2%2?5.6:-5.6),.42,-18-cn2*7)}
 yp.box(9,.5,.4,0xffb52e,0,1.1,-14);yp.box(9,.5,.4,0x22282c,0,.55,-14);
 yardDepot.add(yp.build(VCmetal,true))})();
var themeName="";
function applyTheme(){var rural=modeKey.indexOf("dawahi")===0,man=modeKey==="manashi",
  seaLine=modeKey==="abuquir",yard=modeKey==="yard"||modeKey==="freight";
 var name=seaLine?"sea":yard?"yard":rural?"delta-fields":man?"nile-westbank":
  modeKey==="train"?"delta-urban":"urban";
 if(name===themeName)return;themeName=name;
 fields.forEach(function(f){f.visible=rural||man||modeKey==="train"});
 sea.visible=sandStrip.visible=seaLine;
 yardDepot.visible=yard;
 var density=seaLine?.45:yard?.25:rural?.3:man?.5:1;
 buildings.forEach(function(b,i){b.visible=(i%10)<density*10});
 farMesh.visible=density>.4;
 palms.forEach(function(p,i){p.visible=rural||man||seaLine?true:i%2===0});
 groundMat.color.setHex(rural||man?0xb9c49a:seaLine?0xe8d9ae:0xffffff)}

/* ---------- landmarks (own procedural): pyramids + Cairo tower ---------- */
var landmarks=new THREE.Group();scene.add(landmarks);
(function(){var lp=new Parts();
 lp.add(new THREE.ConeGeometry(26,30,4),0xd9b48a,-105,15,-215,0,Math.PI/4,0);
 lp.add(new THREE.ConeGeometry(19,22,4),0xc9a86a,-68,11,-228,0,Math.PI/4,0);
 lp.add(new THREE.ConeGeometry(12,14,4),0xe2c491,-42,7,-205,0,Math.PI/4,0);
 lp.cyl(1.6,3.4,34,0xb7ab94,72,17,-205,0,0,0,12);
 lp.cyl(4.6,2.2,7,0xc9bda6,72,37,-205,0,0,0,12);
 lp.cyl(.16,.16,7,0x8a7a5f,72,43,-205,0,0,0,8);
 for(var li=0;li<7;li++)lp.box(3.4,.5,.5,0x9a8a6d,72,8+li*4.2,-201.6);
 lp.box(16,12,10,0xc9bda6,96,6,-190);lp.cyl(2.2,2.6,17,0xb7ab94,88,8.5,-190,0,0,0,10);
 lp.cyl(2.2,2.6,17,0xb7ab94,104,8.5,-190,0,0,0,10);lp.box(18,2,12,0x9a8a6d,96,13,-190);
 lp.add(new THREE.CylinderGeometry(11,11,2.4,24),0xd9c9a8,-88,13,-196,Math.PI/2.6,0,.4);
 landmarks.add(lp.build(VC,false))})();

/* ---------- opposing train + standing suburban train ---------- */
function simpleTrain(color,accent,cars,label){
 var g=new THREE.Group();var glows=[];
 var pair=vehicleSidePair(color,accent,label,false);
 var sideM=std({map:pair.map,emissive:0xffffff,emissiveMap:pair.emissive,
  emissiveIntensity:.25,roughness:.42,metalness:.3,envMapIntensity:.9});
 var endM=std({color:new THREE.Color(color),roughness:.45,metalness:.3});
 for(var c=0;c<cars;c++){var cz=c*12.4;
  var car=new THREE.Mesh(unitBox,endM);car.scale.set(3.2,3.3,12);
  car.position.set(0,2.35,cz);car.castShadow=true;g.add(car);
  [-1,1].forEach(function(sx){var sp=plane(12,3.3,sideM,sx*1.615,2.35,cz,g);
   sp.rotation.y=sx>0?Math.PI/2:-Math.PI/2;sp.receiveShadow=false});
  var rp=new Parts();rp.box(2.9,.5,11.6,0x232b31,0,.58,cz);
  rp.box(1.9,.4,3.4,0x93a5ae,0,4.35,cz);g.add(rp.build(VCmetal,true));
  bogie(g,0,cz-4.1,.55,1.18);bogie(g,0,cz+4.1,.55,1.18);
  blob(4.6,13,0,.03,cz,g,.4)}
 var front=cabFront(g,-6.05,color,accent,false);
 /* cabFront pushes into headGlows/headCones: steal last two as ours */
 glows=headGlows.splice(headGlows.length-2,2);
 headCones.splice(headCones.length-2,2);
 g.userData.glows=glows;g.userData.len=cars*12.4;
 scene.add(g);return g}
var oppTrain=null,standTrain=null;
function ensureOtherTrains(){
 if(!oppTrain){oppTrain=simpleTrain("#e8ecee","#c8102e",3,"سكك حديد مصر");
  oppTrain.rotation.y=Math.PI;oppTrain.visible=false}
 if(!standTrain){standTrain=simpleTrain("#dfe5e8","#1d4e89",2,"ضواحي");
  standTrain.visible=false}}
/* ---------- vehicle: detailed sides, cab front, bogies, pantograph ---------- */
function vehicleSidePair(color,accent,label,isMicro){var r=RNG(label.length*31);
 var mapC=document.createElement("canvas");mapC.width=1024;mapC.height=320;
 var emiC=document.createElement("canvas");emiC.width=1024;emiC.height=320;
 var g=mapC.getContext("2d"),e=emiC.getContext("2d");
 var gr=g.createLinearGradient(0,0,0,320);
 gr.addColorStop(0,color);gr.addColorStop(.55,color);gr.addColorStop(1,"#5a6068");
 g.fillStyle=gr;g.fillRect(0,0,1024,320);
 g.fillStyle="rgba(255,255,255,.20)";g.fillRect(0,0,1024,26);
 g.fillStyle=accent;g.fillRect(0,196,1024,44);
 if(!isMicro){g.save();g.beginPath();g.rect(0,150,1024,132);g.clip();
  for(var ds=-2;ds<9;ds++){g.fillStyle=ds%2?"rgba(200,16,46,.92)":"rgba(20,70,160,.92)";
   g.beginPath();g.moveTo(ds*170,282);g.lineTo(ds*170+74,150);
   g.lineTo(ds*170+112,150);g.lineTo(ds*170+38,282);g.closePath();g.fill()}
  g.restore();g.fillStyle="rgba(255,255,255,.85)";g.fillRect(0,146,1024,5)}
 g.fillStyle="rgba(0,0,0,.28)";g.fillRect(0,238,1024,7);
 g.fillStyle="rgba(20,22,26,.55)";g.fillRect(0,282,1024,38);
 speckle(g,1024,60,260,["rgba(40,36,30,.35)"],r,2,6);
 g.save();g.translate(0,262);speckle(g,1024,58,420,["rgba(30,26,20,.5)"],r,2,7);g.restore();
 e.fillStyle="#000";e.fillRect(0,0,1024,320);
 var wins=isMicro?5:6;
 for(var i=0;i<wins;i++){var x=52+i*(920/wins),ww=920/wins-34;
  g.fillStyle="#20262c";g.fillRect(x-5,42,ww+10,118);
  var wg=g.createLinearGradient(x,42,x+ww,160);
  wg.addColorStop(0,"#9fc6da");wg.addColorStop(.45,"#33566b");wg.addColorStop(1,"#16262f");
  g.fillStyle=wg;g.fillRect(x,47,ww,108);
  var eg=e.createLinearGradient(x,47,x,155);
  eg.addColorStop(0,"#ffe3a6");eg.addColorStop(1,"#c9852f");
  e.fillStyle=eg;e.fillRect(x,47,ww,108);
  var heads=1+((r()*2.4)|0);
  for(var hd=0;hd<heads;hd++){var hx=x+ww*(.25+r()*.5);
   g.fillStyle="rgba(18,24,30,.88)";
   g.beginPath();g.arc(hx,108,17,0,7);g.fill();
   g.fillRect(hx-24,122,48,33);
   e.fillStyle="rgba(70,38,12,.9)";
   e.beginPath();e.arc(hx,108,17,0,7);e.fill();e.fillRect(hx-24,122,48,33)}
  g.fillStyle="rgba(255,255,255,.38)";
  g.beginPath();g.moveTo(x+8,155);g.lineTo(x+44,47);g.lineTo(x+66,47);
  g.lineTo(x+30,155);g.fill();
  g.strokeStyle="#11161a";g.lineWidth=4;g.strokeRect(x,47,ww,108);
  g.fillStyle="rgba(17,22,26,.85)";g.fillRect(x+ww/2-2,47,4,108);
  g.fillRect(x,98,ww,3)}
 if(!isMicro)[.258,.742].forEach(function(u){var x=u*1024-72;
  var og=g.createLinearGradient(x,38,x,284);
  og.addColorStop(0,"#f58a1f");og.addColorStop(1,"#c85f08");
  g.fillStyle=og;g.fillRect(x,38,144,246);
  g.fillStyle="#16262f";g.fillRect(x+16,56,112,86);
  g.fillStyle="rgba(255,255,255,.35)";
  g.beginPath();g.moveTo(x+24,142);g.lineTo(x+58,56);g.lineTo(x+78,56);
  g.lineTo(x+44,142);g.fill();
  g.strokeStyle="#7a3c04";g.lineWidth=5;g.strokeRect(x+3,41,138,240);
  g.fillStyle="#7a3c04";g.fillRect(x+69,38,6,246);
  g.fillStyle="#ffd166";g.fillRect(x+52,196,14,34);g.fillRect(x+78,196,14,34);
  e.fillStyle="#3a1c00";e.fillRect(x+16,56,112,86)});
 g.fillStyle="rgba(8,20,34,.78)";g.fillRect(302,228,420,58);
 g.fillStyle="#fff";g.font="bold 47px Tahoma";g.textAlign="center";
 g.shadowColor="rgba(0,0,0,.6)";g.shadowBlur=6;
 g.fillText(label,512,272);g.shadowBlur=0;
 g.font="bold 30px Tahoma";g.fillStyle=accent;
 g.fillText(isMicro?"٤٢":"١٠٣",70,272);g.fillText(isMicro?"٤٢":"١٠٣",954,272);
 if(!isMicro){g.fillStyle="#fff";g.font="bold 25px Tahoma";
  g.fillText("درجة أولى مكيفة",512,196);
  g.fillStyle="rgba(20,24,28,.8)";for(var vt=0;vt<8;vt++)g.fillRect(120+vt*104,286,58,7);
  g.fillStyle="#c8102e";g.fillRect(28,24,54,13);g.fillStyle="#fff";g.fillRect(28,37,54,13);
  g.fillStyle="#111";g.fillRect(28,50,54,13);
  g.fillStyle="#fff";g.font="bold 22px Tahoma";g.fillText("EGYPT",55,86)}
 function tx(cnv){var t=new THREE.CanvasTexture(cnv);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
 return {map:tx(mapC),emissive:tx(emiC)}}
var destCanvas=document.createElement("canvas");destCanvas.width=512;destCanvas.height=96;
var destTex=new THREE.CanvasTexture(destCanvas);destTex.colorSpace=THREE.SRGBColorSpace;
function drawDest(name){var g=destCanvas.getContext("2d");
 g.fillStyle="#0c0f12";g.fillRect(0,0,512,96);
 g.fillStyle="#ffb52e";g.font="bold 52px Tahoma";g.textAlign="center";
 g.shadowColor="#ffb52e";g.shadowBlur=12;g.fillText(name,256,66);
 destTex.needsUpdate=true}
drawDest("المرج الجديدة");
var doorTex=canvasTex(128,256,function(g,w,h){
 var gr=g.createLinearGradient(0,0,0,h);
 gr.addColorStop(0,"#f7d774");gr.addColorStop(1,"#d9a83b");
 g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.fillStyle="#1c2c38";g.fillRect(16,22,w-32,86);
 g.fillStyle="rgba(255,255,255,.4)";
 g.beginPath();g.moveTo(24,108);g.lineTo(58,22);g.lineTo(76,22);g.lineTo(42,108);g.fill();
 g.strokeStyle="#8a6a1c";g.lineWidth=5;g.strokeRect(4,4,w-8,h-8);
 g.fillStyle="#8a6a1c";g.fillRect(0,196,w,10)});
var vehicle=null,vehMode="",doorMeshes=[],wheelMeshes=[],panto=null;
var headGlows=[],tailGlows=[],headCones=[],vehStreak=null,doorGlowMat=null,vehSideMats=[];
var vehDisposables=[];
function vDispose(o){vehDisposables.push(o);return o}
function bogie(parent,x,z,radius,spread){
 var p=new Parts();
 p.box(spread*2+.5,.42,1.5,0x1e262c,0,0,0);
 p.box(spread*2+.7,.3,.24,0x2c383f,0,.05,-.78);
 p.box(spread*2+.7,.3,.24,0x2c383f,0,.05,.78);
 [-spread,spread].forEach(function(wx){
  p.cyl(.17,.17,.34,0x39474f,wx,.34,-.5,0,0,0,10);
  p.cyl(.17,.17,.34,0x39474f,wx,.34,.5,0,0,0,10)});
 var frame=p.build(VCmetal,true);frame.position.set(x,radius+.08,z);parent.add(frame);
 [-spread,spread].forEach(function(wx){
  var wg=new THREE.Group();wg.position.set(wx,radius,z);
  var wp=new Parts();
  wp.cyl(radius,radius,.3,0x2a3138,0,0,0,0,0,Math.PI/2,22);
  wp.cyl(radius*.48,radius*.48,.36,0x9fb2ba,0,0,0,0,0,Math.PI/2,16);
  wp.cyl(radius*.18,radius*.18,.42,0x39474f,0,0,0,0,0,Math.PI/2,12);
  for(var b=0;b<6;b++)wp.sph(.07,0x5a6a72,wx>0?.2:-.2,
   Math.cos(b*1.047)*radius*.3,Math.sin(b*1.047)*radius*.3);
  wg.add(wp.build(VCmetal,true));parent.add(wg);wheelMeshes.push(wg)})}
function cabFront(parent,frontZ,color,accent,isMicro){
 var g=new THREE.Group();g.position.z=frontZ;parent.add(g);
 var p=new Parts(),W=isMicro?2.8:3.2,H=isMicro?3.3:4.0;
 p.box(W,H-.55,.5,new THREE.Color(color).getHex(),0,(H-.55)/2+.55,.1);
 p.box(W+.12,.5,.62,0x22282c,0,.62,.08);                       /* bumper/valance */
 p.box(W*.72,.34,.14,new THREE.Color(accent).getHex(),0,1.06,-.2);
 for(var i=0;i<5;i++)p.box(.16,.3,.1,0x14181c,-.7+i*.35,1.06,-.26); /* grille */
 p.box(W*.94,.16,.3,0xdfe6ea,0,H-.18,.02);                     /* brow */
 [-1,1].forEach(function(s){
  p.box(.14,.85,.5,0x22282c,s*(W/2+.22),H-1.15,.25);          /* mirrors */
  p.tube(s*W/2,H-.85,.3,s*(W/2+.22),H-.8,.25,.045,0x22282c)});
 var nose=p.build(VCmetal,true);g.add(nose);
 var shield=plane(W*.82,1.25,M.glass,0,H-1.02,-.17,g);
 var cabP=new Parts();
 cabP.box(.16,1.3,.1,0x1c242a,0,H-1.02,-.24);
 cabP.box(W+.2,.34,.3,0xc8102e,0,.78,-.28);
 [-1,1].forEach(function(s){cabP.cyl(.17,.17,.34,0x22282c,s*(W/2-.42),.78,-.5,Math.PI/2,0,0,14);
  cabP.cyl(.24,.24,.1,0x39474f,s*(W/2-.42),.78,-.68,Math.PI/2,0,0,14)});
 g.add(cabP.build(VCmetal,true));
 shield.rotation.x=-.16;shield.receiveShadow=false;
 var shine=plane(W*.3,1.15,new THREE.MeshBasicMaterial({color:0xbfe3f7,
  transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),-W*.2,H-1.02,-.24,g);
 shine.rotation.x=-.16;shine.rotation.z=.35;shine.receiveShadow=false;
 [-1,1].forEach(function(s){var wiper=box(.05,.95,.04,M.darkSteel,
   s*W*.2,H-1.25,-.26,g);wiper.rotation.z=s*.5;wiper.rotation.x=-.16});
 var dest=plane(1.9,.38,std({map:destTex,emissive:0xffffff,emissiveMap:destTex,
  emissiveIntensity:.85,roughness:.4}),0,H-.42,-.22,g);
 dest.rotation.y=Math.PI;dest.receiveShadow=false;
 [-1,1].forEach(function(s){
  var lamp=cyl(.3,.3,.14,std({color:0xfff3c4,emissive:0xffdf8a,
   emissiveIntensity:.7,roughness:.25}),s*(W/2-.48),1.62,-.22,g,20);
  lamp.rotation.x=Math.PI/2;
  var ring=new THREE.Mesh(new THREE.TorusGeometry(.31,.05,8,22),M.steel);
  ring.position.set(s*(W/2-.48),1.62,-.28);g.add(ring);
  var hg=glow(0xffe2a0,2.6,0);hg.position.set(s*(W/2-.48),1.62,-.55);g.add(hg);
  headGlows.push(hg);
  var cone=new THREE.Mesh(new THREE.ConeGeometry(2.1,17,20,1,true),
   new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:0,
    depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));
  cone.rotation.x=Math.PI/2;cone.position.set(s*(W/2-.48),1.45,-8.8);
  cone.renderOrder=3;g.add(cone);headCones.push(cone);
  var tail=cyl(.17,.17,.12,M.red.clone(),s*(W/2-.42),1.62,.42,g,14);
  tail.rotation.x=Math.PI/2});
 var plate=plane(1.05,.34,std({color:0xf4f6f8,roughness:.5}),0,.98,-.3,g);
 plate.rotation.y=Math.PI;
 var cp=new Parts();cp.box(.34,.3,.8,0x22282c,0,.72,-.55);
 cp.cyl(.09,.09,.5,0x39474f,0,.95,-.5,.7,0,0,10);g.add(cp.build(VCmetal,true));
 return g}
function buildVehicle(){
 if(vehicle){scene.remove(vehicle);
  vehicle.traverse(function(o){if(o.geometry&&o.geometry!==unitBox)o.geometry.dispose()});
  vehDisposables.forEach(function(d){if(d.dispose)d.dispose()});
  wetMats=wetMats.filter(function(e){return vehDisposables.indexOf(e.mat)<0});
  vehDisposables=[]}
 vehicle=new THREE.Group();doorMeshes=[];wheelMeshes=[];vehSideMats=[];
 headGlows=[];tailGlows=[];headCones=[];panto=null;vehMode=modeKey+"|"+(MODES[modeKey].typeName||"");
 var m=MODES[modeKey],isMicro=modeKey==="micro";
 if(isMicro){
  var pair=vehicleSidePair("#f4f6f8","#e23b3b","وسط البلد — مدينة نصر",true);
  vDispose(pair.map);vDispose(pair.emissive);
  function sideMatMicro(flip){var mp=pair.map,em=pair.emissive;
   if(flip){mp=pair.map.clone();em=pair.emissive.clone();
    [mp,em].forEach(function(t){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;
     t.needsUpdate=true});vDispose(mp);vDispose(em)}
   var mat=wet(std({map:mp,emissive:0xffffff,emissiveMap:em,emissiveIntensity:0,
    roughness:.42,metalness:.18,envMapIntensity:.9}),.18,.3);vDispose(mat);vehSideMats.push(mat);return mat}
  var plain=wet(std({color:0xf4f6f8,roughness:.42,metalness:.18,
   envMapIntensity:.9}),.18,.3);vDispose(plain);vehSideMats.push(plain);
  var body=new THREE.Mesh(unitBox,plain);
  body.scale.set(2.8,2.65,9);body.position.y=2.02;
  body.castShadow=true;body.receiveShadow=true;vehicle.add(body);
  [-1,1].forEach(function(sx){
   var sp=plane(9,2.65,sideMatMicro(false),sx*1.415,2.02,0,vehicle);
   sp.rotation.y=sx>0?Math.PI/2:-Math.PI/2;sp.receiveShadow=false});
  var rp=new Parts();
  rp.box(2.9,.22,9.15,0xe8ecee,0,3.46,0);
  rp.box(2.2,.34,3.4,0x8a5a33,0,3.72,1.6);                    /* roof luggage */
  rp.box(1.7,.3,1.5,0x2980b9,-.2,3.95,1.4);
  rp.box(1.3,.26,1.1,0xc0392b,.35,3.9,2.5);
  rp.box(2.86,.4,9.05,0x39474f,0,.62,0);
  vehicle.add(rp.build(VCmetal,true));
  doorGlowMat=std({map:doorTex,emissive:0xffc978,emissiveMap:doorTex,
   emissiveIntensity:0,roughness:.45,metalness:.2});
  vDispose(doorGlowMat);
  var door=box(.1,2.15,1.25,doorGlowMat,1.44,1.85,-2.35,vehicle,true);
  door.userData={micro:true};doorMeshes.push(door);
  [[-1.18,-3.05],[1.18,-3.05],[-1.18,3.05],[1.18,3.05]].forEach(function(p){
   var wg=new THREE.Group();wg.position.set(p[0],.62,p[1]);
   var wp=new Parts();
   wp.cyl(.62,.62,.42,0x15181c,0,0,0,0,0,Math.PI/2,22);
   wp.cyl(.3,.3,.48,0xc3d0d6,0,0,0,0,0,Math.PI/2,16);
   wg.add(wp.build(VCmetal,true));vehicle.add(wg);wheelMeshes.push(wg)});
  cabFront(vehicle,-4.55,"#f4f6f8","#e23b3b",true);
  var drv=figure(7,{shirt:0x123c5e,scale:.85,dress:false,seated:true,sitDrop:.3});
  drv.position.set(.62,1.28,-3.55);vehicle.add(drv);
  vehicle.userData.frontZ=-4.8;vehicle.userData.rearZ=4.6;
  vehStreak=streak(0xff8a6a,3.2,15,0,.045,2.5,vehicle);
  blob(4.2,10.6,0,.035,0,vehicle,.4);
 }else{
  var cars=(m.cars||(modeKey==="train"?3:2)),carLen=12,step=12.4;
  var pair2=vehicleSidePair(m.color,m.accent,
   modeKey==="metro"?"مترو القاهرة":"سكك حديد مصر",false);
  vDispose(pair2.map);vDispose(pair2.emissive);
  function sideMatRail(flip){var mp=pair2.map,em=pair2.emissive;
   if(flip){mp=pair2.map.clone();em=pair2.emissive.clone();
    [mp,em].forEach(function(t){t.wrapS=THREE.RepeatWrapping;t.repeat.x=-1;
     t.needsUpdate=true});vDispose(mp);vDispose(em)}
   var mat=wet(std({map:mp,emissive:0xffffff,emissiveMap:em,emissiveIntensity:0,
    roughness:.38,metalness:.32,envMapIntensity:1.0}),.15,.42);vDispose(mat);vehSideMats.push(mat);return mat}
  var endMat=wet(std({color:new THREE.Color(m.color),roughness:.42,metalness:.3,
   envMapIntensity:.9}),.18,.4);vDispose(endMat);vehSideMats.push(endMat);
  var doorMat=std({map:doorTex,emissive:0xffc978,emissiveMap:doorTex,
   emissiveIntensity:0,roughness:.42,metalness:.25,envMapIntensity:.7});
  vDispose(doorMat);doorGlowMat=doorMat;
  for(var c=0;c<cars;c++){var cz=(c-(cars-1)/2)*step;
   var car=new THREE.Mesh(unitBox,endMat);
   car.scale.set(3.2,3.3,carLen);car.position.set(0,2.35,cz);
   car.castShadow=true;car.receiveShadow=true;vehicle.add(car);
   [-1,1].forEach(function(sx){
    var sp2=plane(carLen,3.3,sideMatRail(false),sx*1.615,2.35,cz,vehicle);
    sp2.rotation.y=sx>0?Math.PI/2:-Math.PI/2;sp2.receiveShadow=false});
   var rp2=new Parts();
   var roofCyl=new THREE.CylinderGeometry(1.62,1.62,carLen-.2,20,1,false,Math.PI/2,Math.PI);
   rp2.add(roofCyl,0xc7d2d9,0,4.0,cz,Math.PI/2,0,0,.96,1,.34);
   rp2.box(1.9,.42,3.6,0x93a5ae,0,4.42,cz-2.6);              /* roof AC pods */
   rp2.box(1.9,.42,3.6,0x8799a2,0,4.42,cz+2.6);
   rp2.box(2.9,.55,carLen-.4,0x232b31,0,.58,cz);              /* skirt */
   for(var v=0;v<6;v++)rp2.box(.08,.5,.9,0x2c383f,1.62,3.55,cz-4.6+v*1.85);
   rp2.box(2.1,.62,2.6,0x2c383f,0,.62,cz-1.4);rp2.box(1.7,.55,2.0,0x39474f,0,.6,cz+1.8);
   rp2.cyl(.42,.42,2.4,0x4a565e,-.8,.58,cz+.2,Math.PI/2,0,0,12);
   [-1,1].forEach(function(sx){[-2.9,2.9].forEach(function(dz){
    rp2.tube(sx*1.7,1.0,cz+dz-1.05,sx*1.7,3.1,cz+dz-1.05,.035,0xd8e2e8);
    rp2.tube(sx*1.7,1.0,cz+dz+1.05,sx*1.7,3.1,cz+dz+1.05,.035,0xd8e2e8);
    rp2.box(.5,.12,1.9,0x39474f,sx*1.78,.62,cz+dz);
    rp2.box(.62,.12,1.9,0x2c383f,sx*1.86,.34,cz+dz)})});
   vehicle.add(rp2.build(VCmetal,true));
   [-1,1].forEach(function(sx){[-2.9,2.9].forEach(function(dz){
    [-.44,.44].forEach(function(off,di){
     var d=box(.11,2.6,.86,doorMat,sx*1.64,2.1,cz+dz+off,vehicle,true);
     d.userData={z0:cz+dz+off,dir:di===0?-1:1};doorMeshes.push(d)})})});
   bogie(vehicle,0,cz-4.1,.55,1.18);
   bogie(vehicle,0,cz+4.1,.55,1.18);
   blob(4.6,carLen+1,0,.03,cz,vehicle,.42);
   if(c<cars-1){var bp3=new Parts();
    bp3.box(2.5,2.7,.55,0x1c242a,0,2.3,cz+step/2);
    for(var gr2=0;gr2<4;gr2++)bp3.box(2.62,2.82,.09,0x2c383f,0,2.3,cz+step/2-.24+gr2*.16);
    vehicle.add(bp3.build(VCrough,true))}}
  var frontZ=-((cars-1)/2)*step-carLen/2,rearZ=((cars-1)/2)*step+carLen/2;
  if(m.freight){/* loco + 15 wagons + caboose (سبنسة) — rebuild as freight */
   vehicle.children.slice().forEach(function(ch){vehicle.remove(ch)});
   doorMeshes=[];wheelMeshes=[];headGlows=[];headCones=[];tailGlows=[];panto=null;
   var wagonCols=[0x8a3324,0x5d6d7e,0x7a4a1f,0x3d5a45,0x6e3b2a,0x44546a];
   var locoG=new THREE.Group();vehicle.add(locoG);
   var locoBody=new THREE.Mesh(unitBox,endMat);
   locoBody.scale.set(3.1,2.5,11);locoBody.position.set(0,2.55,-52);locoBody.castShadow=true;locoG.add(locoBody);
   var lp=new Parts();
   lp.box(2.9,1.7,3.4,new THREE.Color(m.color).getHex(),0,4.35,-48.6); /* cab */
   lp.box(2.5,.9,.16,0x142c3a,0,4.6,-50.35);
   lp.box(3.2,.6,11.4,0x232b31,0,1.05,-52);
   lp.cyl(.34,.42,1.1,0x22282c,0,4.35,-56.4,0,0,0,12); /* exhaust stack */
   lp.box(1.6,.5,2.2,0x39474f,0,3.95,-54);
   locoG.add(lp.build(VCmetal,true));
   cabFront(locoG,-57.6,m.color,m.accent,false);
   bogie(locoG,0,-55.6,.6,1.18);bogie(locoG,0,-48.4,.6,1.18);
   var drvF=figure(9,{shirt:0x123c5e,scale:.85,dress:false,seated:true,sitDrop:.3});
   drvF.position.set(.68,3.6,-49.4);locoG.add(drvF);
   vehicle.userData.wagons=[];
   for(var wi=0;wi<15;wi++){var wz=-42.5+wi*6.9;
    var wg=new THREE.Group();wg.position.z=wz;wg.userData.z0=wz;vehicle.add(wg);
    vehicle.userData.wagons.push(wg);
    var wc=wagonCols[wi%wagonCols.length],wp=new Parts();
    wp.box(3.0,.55,6.4,0x2c3138,0,.95,0);
    if(wi%4===1){wp.cyl(1.25,1.25,5.6,wc,0,2.5,0,Math.PI/2,0,0,18);
     wp.cyl(.4,.4,.7,0x39474f,0,3.85,0,0,0,0,10)}
    else if(wi%4===3){wp.box(2.9,1.1,6.2,wc,0,1.8,0);
     wp.box(2.5,.9,2.2,0xb98a5e,0,2.8,-1.4);wp.box(2.2,.8,1.8,0x8a5a33,.2,2.75,1.3);
     wp.box(1.8,.7,1.5,0xd9b48a,-.3,3.5,-1.2)}
    else{wp.box(3.0,2.5,6.3,wc,0,2.5,0);
     wp.box(3.15,.28,6.45,0x39474f,0,3.85,0);
     for(var rib=0;rib<5;rib++)wp.box(3.06,2.3,.18,0x000000,0,2.5,-2.6+rib*1.3)}
    wg.add(wp.build(VCmetal,true));
    bogie(wg,0,-2.2,.5,1.15);bogie(wg,0,2.2,.5,1.15);
    blob(4.2,7,0,.03,0,wg,.38)}
   /* السبنسة: آخر عربة بقبة مراقبة ونور أحمر وحارس */
   var caboose=new THREE.Group();caboose.position.z=63.5;
   caboose.userData.z0=63.5;vehicle.add(caboose);
   vehicle.userData.wagons.push(caboose);
   var cbp=new Parts();
   cbp.box(3.0,.55,6.2,0x2c3138,0,.95,0);
   cbp.box(2.9,2.4,5.6,0x8a3324,0,2.45,0);
   cbp.box(3.15,.3,6.0,0x39474f,0,3.8,0);
   cbp.box(1.7,1.0,2.4,0xa03a2a,0,4.35,0);       /* cupola */
   cbp.box(1.75,.55,.14,0xffe9a8,0,4.45,-1.22);
   cbp.box(1.75,.55,.14,0xffe9a8,0,4.45,1.22);
   cbp.box(.14,.8,1.1,0xffe9a8,1.47,2.9,0);cbp.box(.14,.8,1.1,0xffe9a8,-1.47,2.9,0);
   cbp.box(2.2,.18,1.1,0x5d4037,0,1.35,3.4);      /* rear platform */
   caboose.add(cbp.build(VCmetal,true));
   bogie(caboose,0,-2.1,.5,1.15);bogie(caboose,0,2.1,.5,1.15);
   var guard=figure(31,{shirt:0x263238,scale:.9,dress:false,anim:"Wave"});
   guard.position.set(.6,1.45,3.35);guard.rotation.y=Math.PI;caboose.add(guard);
   [-1,1].forEach(function(sx){
    var tl2=cyl(.2,.2,.14,M.red.clone(),sx*1.1,2.2,3.35,caboose,14);
    tl2.rotation.x=Math.PI/2;
    var tg2=glow(0xff3526,2.6,.8);tg2.position.set(sx*1.1,2.2,3.75);
    caboose.add(tg2);tailGlows.push(tg2)});
   vehicle.userData.frontZ=-58;vehicle.userData.rearZ=67;
   vehStreak=streak(0xe67e22,4,120,0,.04,4,vehicle);
   scene.add(vehicle);
   vehSideMats.forEach(function(mm){applyPBR(mm,"rusty",3,1,{noDiff:true,normalScale:.14})});
   railGroup.visible=true;roadGroup.visible=false;station.position.x=0;
   return;
  }
  var hasLoco=modeKey!=="metro"&&modeKey!=="yard";
  if(hasLoco){var locoPair=vehicleSidePair("#e8ecee","#c8102e","سكك حديد مصر",false);
   vDispose(locoPair.map);vDispose(locoPair.emissive);
   var locoSide=std({map:locoPair.map,emissive:0xffffff,emissiveMap:locoPair.emissive,
    emissiveIntensity:.18,roughness:.4,metalness:.32,envMapIntensity:1});
   vDispose(locoSide);vehSideMats.push(locoSide);
   var locoEnd=std({color:0xe8ecee,roughness:.42,metalness:.3,envMapIntensity:.9});
   vDispose(locoEnd);vehSideMats.push(locoEnd);
   var locoZ=frontZ-3.6,locoBody=new THREE.Mesh(unitBox,locoEnd);
   locoBody.scale.set(3.2,3.3,7.2);locoBody.position.set(0,2.35,locoZ);
   locoBody.castShadow=true;locoBody.receiveShadow=true;vehicle.add(locoBody);
   [-1,1].forEach(function(sx){
    var lsp=plane(7.2,3.3,locoSide,sx*1.615,2.35,locoZ,vehicle);
    lsp.rotation.y=sx>0?Math.PI/2:-Math.PI/2;lsp.receiveShadow=false});
   var lpp=new Parts();
   var prof={es30:{hood:3.9,stacks:2,grille:5},wabtec22:{hood:3.9,stacks:2,grille:6},
    es40:{hood:4.15,stacks:2,grille:7},henschel:{hood:3.5,stacks:1,grille:3},
    g22:{hood:3.6,stacks:2,grille:4},class66:{hood:3.8,stacks:1,grille:6},
    khanfas:{hood:2.6,stacks:1,grille:2},dashash:{hood:3.0,stacks:1,grille:3}}[m.loco]||{hood:3.7,stacks:1,grille:4};
   lpp.box(2.7,prof.hood-3.3+.9,4.6,new THREE.Color(m.color).getHex(),0,3.55,locoZ+1.1);
   for(var stk=0;stk<prof.stacks;stk++)lpp.cyl(.22,.3,.85,0x22282c,stk?.55:-.55,prof.hood+.55,locoZ-.4,0,0,0,10);
   for(var gr3=0;gr3<prof.grille;gr3++){lpp.box(.08,.85,.5,0x1c242a,1.62,3.1,locoZ-1.6+gr3*.62);
    lpp.box(.08,.85,.5,0x1c242a,-1.62,3.1,locoZ-1.6+gr3*.62)}
   lpp.box(2.9,.55,7.0,0x232b31,0,.58,locoZ);
   lpp.box(2.2,.5,3.2,0xc8102e,0,4.22,locoZ+.6);
   lpp.cyl(.3,.38,1.0,0x22282c,0,4.35,locoZ-2.2,0,0,0,12);
   lpp.box(1.7,.42,1.8,0x39474f,0,4.15,locoZ-1.1);
   vehicle.add(lpp.build(VCmetal,true));
   bogie(vehicle,0,locoZ-2.3,.58,1.18);bogie(vehicle,0,locoZ+2.3,.58,1.18);
   blob(4.6,8.4,0,.03,locoZ,vehicle,.42);
   cabFront(vehicle,frontZ-7.25,"#c8102e","#e8ecee",false);
  }else cabFront(vehicle,frontZ-.05,m.color,m.accent,false);
  var tailP=new Parts();
  tailP.box(3.2,3.3,.4,new THREE.Color(m.color).getHex(),0,2.35,rearZ+.1);
  tailP.box(2.5,1.15,.14,0x142c3a,0,3.15,rearZ+.32);
  vehicle.add(tailP.build(VCmetal,true));
  [-1,1].forEach(function(s){
   var tl=cyl(.19,.19,.13,M.red.clone(),s*1.15,1.65,rearZ+.34,vehicle,14);
   tl.rotation.x=Math.PI/2;
   var tg=glow(0xff3526,2.2,0);tg.position.set(s*1.15,1.65,rearZ+.65);
   vehicle.add(tg);tailGlows.push(tg)});
  /* pantograph on the front car */
  panto=new THREE.Group();
  panto.position.set(0,4.32,-((cars-1)/2)*step);vehicle.add(panto);
  var pp3=new Parts();
  pp3.box(1.7,.14,2.1,0x39474f,0,.05,0);
  [-.7,.7].forEach(function(x){[-.85,.85].forEach(function(z){
   pp3.cyl(.09,.12,.3,0x8a3324,x,.24,z,0,0,0,10)})});
  [-.62,.62].forEach(function(x){
   pp3.tube(x,.3,-.9,x*.55,1.02,0,.05,0x2c383f);
   pp3.tube(x,.3,.9,x*.55,1.02,0,.05,0x2c383f);
   pp3.tube(x*.55,1.02,0,x,1.72,-.5,.045,0x39474f);
   pp3.tube(x*.55,1.02,0,x,1.72,.5,.045,0x39474f)});
  pp3.box(2.3,.09,.62,0x22282c,0,1.8,0);
  pp3.box(2.3,.05,.2,0xc3d0d6,0,1.87,0);
  panto.add(pp3.build(VCmetal,true));
  var drv2=figure(8,{shirt:0x123c5e,scale:.85,dress:false,seated:true,sitDrop:.3});
  drv2.position.set(.68,1.95,hasLoco?frontZ-5.6:frontZ+1.15);vehicle.add(drv2);
  vehicle.userData.frontZ=hasLoco?frontZ-7.55:frontZ-.3;vehicle.userData.rearZ=rearZ+.3;
  vehStreak=streak(new THREE.Color(m.accent).getHex(),3.8,rearZ-frontZ+9,
   0,.04,4,vehicle);
 }
 scene.add(vehicle);
 vehSideMats.forEach(function(m){
  applyPBR(m,"rusty",3,1,{noDiff:true,normalScale:.14})});
 railGroup.visible=!isMicro;roadGroup.visible=isMicro;
 station.position.x=isMicro?2.3:0;
 lamps.forEach(function(l){l.position.x=l.userData.side*(isMicro?7.3:9.9)});
}
buildVehicle();

/* ---------- real CC0 glTF models (Poly Haven, compact local binary) ----------
   street lamp / station bench / wooden crate / barrel, converted offline
   from the official glTF (decimated for mobile). Procedural fallbacks hide
   once the models arrive. */
var lampGlassMats=[],lampBulbMats=[];
function buildModelGeos(manifest,buf,name){
 var def=manifest.models[name],mn=def.min,mx=def.max,geos=[];
 def.groups.forEach(function(g){
  var off=g.off,n=g.verts;
  var qpos=new Uint16Array(buf.slice(off,off+n*6));off+=n*6;
  var qnor=new Int8Array(buf,off,n*3);off+=n*3;
  var quv=new Uint16Array(buf.slice(off,off+n*4));off+=n*4;
  var idx=g.idx32?new Uint32Array(buf.slice(off,off+g.idx*4))
                 :new Uint16Array(buf.slice(off,off+g.idx*2));
  var pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);
  for(var i=0;i<n;i++)for(var a=0;a<3;a++){
   pos[i*3+a]=mn[a]+(qpos[i*3+a]/65535)*(mx[a]-mn[a]);
   nor[i*3+a]=qnor[i*3+a]/127}
  for(var i2=0;i2<n*2;i2++)uv[i2]=quv[i2]/65535;
  var geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("normal",new THREE.BufferAttribute(nor,3));
  geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
  geo.setIndex(new THREE.BufferAttribute(idx.slice(),1));
  geos.push({kind:g.kind,geo:geo})});
 return geos}
function modelMesh(geos,tex,opts){
 opts=opts||{};var grp=new THREE.Group();
 var mat=std({map:tex,roughness:opts.roughness===undefined?.72:opts.roughness,
  metalness:opts.metalness===undefined?.22:opts.metalness,
  envMapIntensity:opts.envMapIntensity===undefined?.7:opts.envMapIntensity});
 geos.forEach(function(g){
  var m;
  if(g.kind==="glass"){
   var gm=std({color:0xffe6b0,transparent:true,opacity:.5,roughness:.25,
    metalness:.1,emissive:0xffc978,emissiveIntensity:.15,envMapIntensity:1.2,
    side:THREE.DoubleSide});
   lampGlassMats.push(gm);m=new THREE.Mesh(g.geo,gm)}
  else if(g.kind==="bulb"){
   var bm=std({color:0xfff3c4,emissive:0xffc978,emissiveIntensity:.4,roughness:.4});
   lampBulbMats.push(bm);m=new THREE.Mesh(g.geo,bm)}
  else m=new THREE.Mesh(g.geo,mat);
  m.castShadow=true;m.receiveShadow=true;grp.add(m)});
 return grp}
fetch("assets/models.bin").then(function(r){return r.arrayBuffer()}).then(function(ab){
 var headLen=new DataView(ab).getUint32(0,true);
 var manifest=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,headLen)));
 var buf=ab.slice(4+headLen);
 var names=Object.keys(manifest.models),left=names.length,store={};
 names.forEach(function(name){
  texLoader.load("assets/"+manifest.models[name].tex,function(t){
   t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=maxAniso;
   store[name]={geos:buildModelGeos(manifest,buf,name),tex:t};
   if(--left===0)placeModels(store)},
   undefined,function(){if(--left===0)placeModels(store)})});
 function placeModels(store){
  modelsLoaded=true;assetsLoaded++;
  var lamp=store.street_lamp_01,bench=store.painted_wooden_bench,
      crate=store.wooden_crate_01,barrel=store.barrel_03;
  if(lamp)lamps.forEach(function(lg){
   lg.children[0].visible=false;
   var m=modelMesh(lamp.geos,lamp.tex,{roughness:.5,metalness:.55,envMapIntensity:.9});
   m.scale.setScalar(1.89);lg.add(m);
   lg.userData.bulb.position.set(0,6.28,0);
   lg.userData.glow.position.set(0,6.28,0);
   lg.userData.streak.position.x=0});
  if(bench)for(var i=0;i<5;i++){
   var b=modelMesh(bench.geos,bench.tex,{roughness:.78,metalness:0});
   b.scale.setScalar(1.34);b.position.set(5.35,.645,-24+i*12);
   b.rotation.y=Math.PI/2;station.add(b)}
  if(lamp)[-26,26].forEach(function(lz){
   var sl=modelMesh(lamp.geos,lamp.tex,{roughness:.5,metalness:.55,envMapIntensity:.9});
   sl.scale.setScalar(1.32);sl.position.set(5.95,.645,lz);station.add(sl)});
  if(crate&&barrel){
   var c1=modelMesh(crate.geos,crate.tex,{});c1.scale.setScalar(1.7);
   c1.position.set(5.5,.645,20.6);c1.rotation.y=.4;station.add(c1);
   var b1=modelMesh(barrel.geos,barrel.tex,{metalness:.45,roughness:.55});
   b1.scale.setScalar(1.05);b1.position.set(4.6,.645,21.8);station.add(b1)}
  props.forEach(function(pg){
   var u=pg.userData;
   if(u.kind===0&&crate&&barrel){
    u.fallback.visible=false;
    var c=modelMesh(crate.geos,crate.tex,{});c.scale.setScalar(1.65);
    c.rotation.y=.35+u.seed*.2;pg.add(c);
    var c2=modelMesh(crate.geos,crate.tex,{});c2.scale.setScalar(1.25);
    c2.position.set(.15,.56,.05);c2.rotation.y=-.3+u.seed*.15;pg.add(c2);
    var bb=modelMesh(barrel.geos,barrel.tex,{metalness:.45,roughness:.55});
    bb.scale.setScalar(1.05);bb.position.set(1.15,0,.35);pg.add(bb)}
   else if(u.kind===1&&bench){
    u.fallback.visible=false;
    var bn=modelMesh(bench.geos,bench.tex,{roughness:.78,metalness:0});
    bn.scale.setScalar(1.4);bn.rotation.y=u.side*Math.PI/2;bn.position.y=.02;pg.add(bn)}
   else if(u.kind===2&&barrel){
    u.fallback.visible=false;
    var bA=modelMesh(barrel.geos,barrel.tex,{metalness:.45,roughness:.55});
    bA.scale.setScalar(1.1);pg.add(bA);
    var bB=modelMesh(barrel.geos,barrel.tex,{metalness:.45,roughness:.55});
    bB.scale.setScalar(.92);bB.position.set(.78,0,.3);pg.add(bB)}});
 }
}).catch(function(){/* procedural fallbacks remain */});

/* pantograph sparks + micro exhaust */
var sparkN=80,sparkPos=new Float32Array(sparkN*3),sparkVel=new Float32Array(sparkN*3),
 sparkLife=new Float32Array(sparkN);
var sparkGeo=new THREE.BufferGeometry();
sparkGeo.setAttribute("position",new THREE.BufferAttribute(sparkPos,3));
var sparks=new THREE.Points(sparkGeo,new THREE.PointsMaterial({color:0xffc978,size:.15,
 transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));
sparks.frustumCulled=false;scene.add(sparks);
var exhaust=[];
for(var i=0;i<10;i++){var ex=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,
 color:0x9aa4aa,transparent:true,opacity:0,depthWrite:false}));
 ex.userData.life=i/10;scene.add(ex);exhaust.push(ex)}

/* traffic (micro) + boarding walkers */
var traffic3d=[];
for(var i=0;i<7;i++){var tg=new THREE.Group();
 var cm=wet(std({color:[0xe23b3b,0x2e86de,0xf7b731,0x20bf6b,0x8854d0,0xf4f6f8,0x34495e][i],
  roughness:.34,metalness:.35,envMapIntensity:1.0}),.14,.45);
 var tp=new Parts();
 tp.box(2.05,.78,4.7,0xffffff,0,.82,0);
 tp.box(2.1,.34,4.75,0x22282c,0,.42,0);
 var tbody=tp.build(VCmetal,true);
 tbody.material=cm;tg.add(tbody);
 var cabin=box(1.82,.82,2.5,M.glass,0,1.55,-.15,tg,true);
 var tp2=new Parts();
 tp2.box(1.9,.14,2.6,0xdfe6ea,0,2.0,-.15);
 tp2.box(2.0,.3,.16,0x22282c,0,.62,-2.42);
 tp2.box(2.0,.3,.16,0x22282c,0,.62,2.42);
 tg.add(tp2.build(VCmetal,true));
 var rp9=new Parts();
 rp9.box(1.5,.42,.1,0xf4f6f8,0,.78,2.42);rp9.box(1.1,.2,.12,0x1d4e89,0,.78,2.44);
 rp9.box(.42,.2,.1,0xff3526,-.78,1.02,2.42);rp9.box(.42,.2,.1,0xff3526,.78,1.02,2.42);
 if(i%3===0){rp9.box(.95,.34,.5,0xffb52e,0,2.28,-.15);rp9.box(1.7,.14,2.2,0x39474f,0,2.14,-.15)}
 if(i%3===1)rp9.box(1.6,.5,.9,0x8a5a33,0,2.3,.7);
 tg.add(rp9.build(VCmetal,true));
 tg.userData.turnT=6+i*4;tg.userData.turning=0;
 tg.userData.wheels=[];
 [-1.62,1.62].forEach(function(wz){
  var wg=new THREE.Group();wg.position.set(0,.46,wz);
  var wp=new Parts();
  [-.98,.98].forEach(function(wx){
   wp.cyl(.46,.46,.32,0x15181c,wx,0,0,0,0,Math.PI/2,18);
   wp.cyl(.22,.22,.36,0xc3d0d6,wx,0,0,0,0,Math.PI/2,12)});
  wp.cyl(.09,.09,1.9,0x39474f,0,0,0,0,0,Math.PI/2,10);
  wg.add(wp.build(VCmetal,true));tg.add(wg);tg.userData.wheels.push(wg)});
 tg.userData.glows=[];
 [-1,1].forEach(function(s){
  var hg2=glow(0xffe2a0,1.9,0);hg2.position.set(s*.72,.85,-2.65);tg.add(hg2);
  var tg2=glow(0xff3526,1.3,0);tg2.position.set(s*.72,.9,2.6);tg.add(tg2);
  tg.userData.glows.push(hg2,tg2)});
 blob(3,5.6,0,.04,0,tg,.38);
 tg.position.set(i%2?3.2:-3.2,0,-i*30-10);
 if(i%2)tg.rotation.y=Math.PI;
 tg.userData.lane=i%2;scene.add(tg);traffic3d.push(tg)}
var boarders=[];
for(var i=0;i<8;i++){var bf=figure(90+i,{anim:"Walk"});bf.visible=false;scene.add(bf);boarders.push(bf)}

/* sidewalk pedestrians: real walkers on both pavements (x=+-8.3, clear of
   road +-6.2 and building faces ~+-13), recycled with the scrolling world */
var streetWalkers=[];
for(var wi=0;wi<12;wi++){
 var wf=figure(200+wi,{anim:wi%5===0?"Wave":"Walk"});
 var wside=wi%2?1:-1;
 wf.position.set(wside*8.3,.17,18-wi*21);
 wf.userData.dir=wi%3===0?1:-1;
 wf.rotation.y=wf.userData.dir>0?Math.PI:0;
 scene.add(wf);streetWalkers.push(wf)}

/* ---------- cab + carriage interior (cameras 3 and 4) ---------- */
var cabG=new THREE.Group();cabG.visible=false;scene.add(cabG);
var dashTex=canvasTex(1024,384,function(g,w,h){g.fillStyle="#10222e";g.fillRect(0,0,w,h);
 for(var i=0;i<4;i++){var x=150+i*240;
  g.fillStyle="#e8f3ef";g.beginPath();g.arc(x,170,95,0,7);g.fill();
  g.strokeStyle="#07332e";g.lineWidth=8;g.beginPath();g.moveTo(x,170);
  g.lineTo(x+Math.cos(-2+i*.7)*72,170+Math.sin(-2+i*.7)*72);g.stroke();
  g.fillStyle="#07332e";g.font="bold 34px Tahoma";g.textAlign="center";
  g.fillText(["سرعة","فرامل","هواء","قوة"][i],x,322)}
 g.fillStyle="#ffb52e";g.font="bold 42px Tahoma";g.fillText("كابينة السواق",512,62)});
var dash=box(3.4,1.25,.5,std({map:dashTex,roughness:.55,
 emissive:0xffffff,emissiveMap:dashTex,emissiveIntensity:.28}),0,1.95,-3.1,cabG);
dash.rotation.x=-.3;
var cabParts=new Parts();
cabParts.box(3.6,.35,1.15,0x2c383f,0,.82,-2.9);
[-1.65,1.65].forEach(function(x){cabParts.box(.24,3.5,.24,0x2c383f,x,2.6,-3.55)});
cabParts.box(3.6,.34,.26,0x2c383f,0,4.3,-3.55);
cabParts.box(3.6,.5,.2,0x39474f,0,.55,-3.55);
cabG.add(cabParts.build(VCmetal,false));
var lever=new THREE.Group();lever.position.set(.95,1.05,-2.72);cabG.add(lever);
cyl(.055,.055,1.05,M.steel,0,.5,0,lever,10);
var knob=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),
 std({color:0xe23b3b,roughness:.35}));knob.position.y=1.05;lever.add(knob);
var lever2=lever.clone();lever2.position.x=-.95;cabG.add(lever2);
var cabDriver=figure(12,{shirt:0x123c5e,dress:false,seated:true,sitDrop:.22});
cabDriver.position.set(.88,.55,-1.65);cabG.add(cabDriver);

var interiorG=new THREE.Group();interiorG.visible=false;scene.add(interiorG);
var intParts=new Parts();
intParts.box(3.1,.14,22,0x455a64,0,.62,2);
intParts.box(3.1,.14,22,0xe8f3ef,0,3.82,2);
[-1.52,1.52].forEach(function(x){
 intParts.box(.12,3.2,22,0xcfc8b8,x,2.22,2);
 intParts.box(.85,.18,20,0x1d7fd1,x*.72,1.3,2);
 intParts.box(.16,.9,20,0x1565a8,x*.95,1.78,2)});
for(var i=0;i<5;i++)intParts.cyl(.05,.05,3.15,0x9fb2ba,0,2.22,-5+i*4.2,0,0,0,10);
interiorG.add(intParts.build(VC,false));
var intWinMat=std({color:0x6fa8c4,emissive:0x5f9fc4,emissiveIntensity:.6,
 side:THREE.DoubleSide,roughness:.2,metalness:.3,envMapIntensity:1.2});
[-1.45,1.45].forEach(function(x){for(var i=0;i<6;i++){
 var win=plane(2.25,1.08,intWinMat,x,2.78,-6.5+i*3.4,interiorG);
 win.rotation.y=Math.PI/2;win.receiveShadow=false}});
var intLampMat=std({color:0xfff3d0,emissive:0xffdf9a,emissiveIntensity:1.1});
for(var i=0;i<5;i++)box(.75,.09,1.8,intLampMat,0,3.72,-5+i*4.2,interiorG);
posterMats.forEach(function(pm,i){
 var ad=plane(1.9,1.15,pm,i%2?1.44:-1.44,3.28,-5+i*3.6,interiorG);
 ad.rotation.y=i%2?-Math.PI/2:Math.PI/2;ad.receiveShadow=false});
var seated=[],standers=[];
for(var i=0;i<14;i++){var sf=figure(120+i,{seated:true,scale:.94,sitDrop:.16,
  anim:i%5===0?"Yes":"Idle"});
 sf.position.set(i%2?1.02:-1.02,.95,-7.5+i*1.28);
 sf.rotation.y=i%2?Math.PI/2:-Math.PI/2;
 sf.userData.phase=i*1.9;interiorG.add(sf);seated.push(sf)}
for(var i=0;i<6;i++){var stf=figure(150+i,{anim:i%3===0?"Wave":"Idle"});
 stf.position.set(i%2?.55:-.55,.68,-3.5+i*4.2);stf.rotation.y=Math.PI;
 stf.userData.phase=i*2.3;interiorG.add(stf);standers.push(stf)}

/* الكمسري يلف على العربيات ويراجع التذاكر */
var conductor=figure(77,{shirt:0x1a2f4a,dress:false,anim:"Walk"});
conductor.position.set(0,.68,-6);conductor.rotation.y=Math.PI;
interiorG.add(conductor);
var punchBox=box(.34,.12,.24,std({color:0xffb52e,roughness:.4,metalness:.4}),
 .42,1.62,-.3,conductor,true);
/* rain streaks + speed lines */
var rainN=330,rainPos=new Float32Array(rainN*6),rainDrops=[];
for(var i=0;i<rainN;i++)rainDrops.push({x:(Math.random()-.5)*72,y:Math.random()*30,
 z:-Math.random()*115+20});
var rainGeo=new THREE.BufferGeometry();
rainGeo.setAttribute("position",new THREE.BufferAttribute(rainPos,3));
var rainLines=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({
 color:0xcfe8ff,transparent:true,opacity:.55}));
rainLines.visible=false;rainLines.frustumCulled=false;scene.add(rainLines);
var speedN=80,speedPos=new Float32Array(speedN*6),speedPts=[];
for(var i=0;i<speedN;i++)speedPts.push({x:(Math.random()<.5?-1:1)*(4.5+Math.random()*7),
 y:.6+Math.random()*6,z:-Math.random()*90+24});
var speedGeo=new THREE.BufferGeometry();
speedGeo.setAttribute("position",new THREE.BufferAttribute(speedPos,3));
var speedLines=new THREE.LineSegments(speedGeo,new THREE.LineBasicMaterial({
 color:0xffffff,transparent:true,opacity:0}));
speedLines.frustumCulled=false;scene.add(speedLines);

/* ---------- environment state (smooth day/night/rain) ---------- */
var nf=0,rf=0,sf=0,wetF=0,lastWet=-1;
var ENV={
 day:{top:new THREE.Color(0x2e7cc9),hor:new THREE.Color(0xd6ecf7),
  bot:new THREE.Color(0xe6d3ac),fog:new THREE.Color(0xcfe4f2),
  sun:new THREE.Color(0xfff0d4),sunI:2.95,hemiS:new THREE.Color(0xcfe8ff),
  hemiG:new THREE.Color(0x8a6f4d),hemiI:.78,exp:1.1,sunPos:new THREE.Vector3(40,66,-36)},
 sunset:{top:new THREE.Color(0x3a4a8a),hor:new THREE.Color(0xff9a4a),
  bot:new THREE.Color(0x8a5a3a),fog:new THREE.Color(0xe8a06a),
  sun:new THREE.Color(0xff8a3a),sunI:2.1,hemiS:new THREE.Color(0xffc49a),
  hemiG:new THREE.Color(0x6d4a34),hemiI:.62,exp:1.12,sunPos:new THREE.Vector3(-52,17,-42)},
 rain:{top:new THREE.Color(0x5d7488),hor:new THREE.Color(0xa9bcc9),
  bot:new THREE.Color(0x8a7f6d),fog:new THREE.Color(0x9db2c2),
  sun:new THREE.Color(0xd8e2ea),sunI:1.15,hemiS:new THREE.Color(0xb9c9d6),
  hemiG:new THREE.Color(0x6d6050),hemiI:.8,exp:1.02,sunPos:new THREE.Vector3(28,64,-24)},
 night:{top:new THREE.Color(0x040b1c),hor:new THREE.Color(0x17334f),
  bot:new THREE.Color(0x0c1622),fog:new THREE.Color(0x0e2138),
  sun:new THREE.Color(0x9db8e8),sunI:.55,hemiS:new THREE.Color(0x33507a),
  hemiG:new THREE.Color(0x1c2733),hemiI:.5,exp:1.06,sunPos:new THREE.Vector3(-38,62,-30)}
};
var tmpC1=new THREE.Color(),tmpC2=new THREE.Color(),tmpV=new THREE.Vector3();
function mixEnv(key,target){tmpC1.copy(ENV.day[key]).lerp(ENV.sunset[key],sf).lerp(ENV.rain[key],rf);
 target.copy(tmpC1).lerp(ENV.night[key],nf)}
function updateEnv(dt){
 nf+=((night?1:0)-nf)*Math.min(1,dt*2.2);
 sf+=(((typeof dayPhase!=="undefined"&&dayPhase==="sunset")?1:0)-sf)*Math.min(1,dt*2.2);
 rf+=((rain?1:0)-rf)*Math.min(1,dt*2.6);
 var wetTarget=clamp(rf+nf*.55+sf*.25,0,1);
 wetF+=(wetTarget-wetF)*Math.min(1,dt*1.8);
 if(Math.abs(wetF-lastWet)>.008){applyWet(wetF);lastWet=wetF}
 mixEnv("top",skyUni.topColor.value);mixEnv("hor",skyUni.horizonColor.value);
 mixEnv("bot",skyUni.bottomColor.value);mixEnv("fog",scene.fog.color);
 mixEnv("sun",sun.color);mixEnv("hemiS",hemi.color);mixEnv("hemiG",hemi.groundColor);
 sun.intensity=lerp(lerp(lerp(ENV.day.sunI,ENV.sunset.sunI,sf),ENV.rain.sunI,rf),ENV.night.sunI,nf);
 hemi.intensity=lerp(lerp(ENV.day.hemiI,ENV.rain.hemiI,rf),ENV.night.hemiI,nf);
 renderer.toneMappingExposure=lerp(lerp(ENV.day.exp,ENV.rain.exp,rf),ENV.night.exp,nf);
 tmpV.copy(ENV.day.sunPos).lerp(ENV.sunset.sunPos,sf).lerp(ENV.rain.sunPos,rf).lerp(ENV.night.sunPos,nf);
 sun.position.copy(tmpV);
 skyUni.sunDir.value.copy(tmpV).normalize();
 skyUni.sunI.value=(1-nf*.92)*(1-rf*.72);
 skyUni.sunColor.value.copy(sun.color);
 sunSprite.position.copy(tmpV).normalize().multiplyScalar(355);
 sunSprite.material.opacity=.85*(1-nf)*(1-rf*.8);
 moonSprite.material.opacity=nf*.95;
 stars.material.opacity=nf*(1-rf*.85)*.95;
 stars.rotation.y=T*.004;
 scene.fog.near=lerp(62,40,rf)-nf*8;
 scene.fog.far=lerp(265,185,rf)-nf*45;
 clouds.forEach(function(c,i){
  c.material.opacity=lerp(.55,.85,rf)*(1-nf*.72);
  c.material.color.setScalar(lerp(1,.42,nf)).multiplyScalar(lerp(1,.72,rf))});
 allFacadeMats.forEach(function(m){
  m.emissiveIntensity=nf*1.45});
 shopSignMats.forEach(function(m){m.emissiveIntensity=.18+nf*1.9});
 posterMats.forEach(function(m){m.emissiveIntensity=.22+nf*1.35});
 signMat.emissiveIntensity=.3+nf*1.15;
 puddleMat.opacity=wetF*.8;
 intWinMat.emissiveIntensity=lerp(.65,.34,nf)+rf*.1;
}

/* ---------- resize + adaptive quality (mobile guard) ---------- */
var lastW=0,lastH=0,qualityLevel=0,frameEMA=16,qualityTimer=0,fpsShown=60;
function resize3(){var r=stage.getBoundingClientRect();
 lastW=Math.max(50,r.width);lastH=Math.max(50,r.height);
 renderer.setSize(lastW,lastH,false);
 camera.aspect=lastW/lastH;camera.updateProjectionMatrix()}
window.addEventListener("resize",resize3);resize3();
window.__setQualityMode=function(q){
 if(q==="high"){PR=Math.min(2,window.devicePixelRatio||1);qualityLevel=0}
 else if(q==="med"){PR=1.2;qualityLevel=1}
 else if(q==="low"){PR=1;qualityLevel=3;
  if(shadowSize>1024){shadowSize=1024;sun.shadow.mapSize.set(1024,1024);
   if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}}
 else qualityLevel=0;
 renderer.setPixelRatio(PR);resize3()};
function adaptQuality(dt){
 if(window.__qualityMode&&window.__qualityMode!=="auto")return;
 frameEMA=frameEMA*.96+(dt*1000)*.04;
 fpsShown=Math.round(1000/Math.max(1,frameEMA));
 qualityTimer+=dt;
 if(qualityTimer<2.6)return;qualityTimer=0;
 if(frameEMA<27||qualityLevel>=3)return;
 qualityLevel++;
 if(qualityLevel===1&&PR>1.2){PR=1.2;renderer.setPixelRatio(PR);resize3()}
 else if(qualityLevel===2&&PR>1){PR=1;renderer.setPixelRatio(PR);resize3()}
 else if(shadowSize>1024){shadowSize=1024;
  sun.shadow.mapSize.set(1024,1024);
  if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
}

/* ---------- main draw (replaces 2D draw, same contract) ---------- */
var lastSign="",lastT=performance.now(),scrollZ=0,lastCam=-1;
var camPos=new THREE.Vector3(9.2,4.3,13),camLook=new THREE.Vector3(-1,2.1,-13);
var desiredPos=new THREE.Vector3(),desiredLook=new THREE.Vector3();
var sparkAcc=0,exhaustAcc=0;
var draw2D=draw;
draw=function(){
 var now=performance.now(),rawDt=Math.min(.25,(now-lastT)/1000),
  dt=Math.min(.05,rawDt);lastT=now;
 if(stage.clientWidth&&Math.abs(stage.clientWidth-lastW)>2||
    stage.clientHeight&&Math.abs(stage.clientHeight-lastH)>2)resize3();
 adaptQuality(rawDt);
 if(vehMode!==modeKey+"|"+(MODES[modeKey].typeName||""))buildVehicle();
 var spd=S?S.speed:26,effSpd=paused?0:spd;
 var scroll=effSpd*.34*dt;scrollZ+=scroll;
 updateEnv(dt);
 function recycle(arr,span,limit){arr.forEach(function(o){o.position.z+=scroll;
  if(o.position.z>(limit||28))o.position.z-=span})}
 recycle(buildings,270);
 farBuildings.forEach(function(f){f.z+=scroll;if(f.z>32)f.z-=288});updateFar();
 recycle(palms,265);recycle(lamps,265);recycle(poles,272);
 recycle(bridges,300,42);recycle(branches,264);
 recycle(crossStreets,290,34);recycle(billboards,258,6);
 recycle(props,248);recycle(puddles,240);
 scrollTex.forEach(function(st){st.tex.offset.y=(scrollZ/st.tile)%1});
 waterTex.offset.y=(T*.018)%1;waterTex.offset.x=(T*.006)%1;
 if(waterNorTex){waterNorTex.offset.y=(T*.03)%1;waterNorTex.offset.x=(T*.011)%1}
 sleepers.position.z=scrollZ%1.42;
 clouds.forEach(function(c,i){c.position.z+=scroll*.22+dt*.7;
  c.position.x+=Math.sin(T*.05+i*2)*dt*1.1;
  if(c.position.z>70)c.position.z-=340});
 palms.forEach(function(p,i){p.rotation.z=Math.sin(T*1.6+i*1.4)*.03});
 lampGlassMats.forEach(function(m){m.emissiveIntensity=.15+nf*1.7+rf*.5});
 lampBulbMats.forEach(function(m){m.emissiveIntensity=.4+nf*2.6+rf*.7});
 lamps.forEach(function(l,i){var u=l.userData;
  u.bulb.material.emissiveIntensity=.3+nf*(2.1+Math.sin(T*14+i*3)*.3)+rf*.7;
  u.glow.material.opacity=nf*.72+rf*.28;
  u.streak.material.opacity=wetF*(.14+nf*.55)});
 billboards.forEach(function(b){
  b.userData.streak.material.opacity=wetF*(.1+nf*.45)});
 /* station from real distance */
 var distNext=9999,name="—";
 if(S&&S.stoppedAt>=0&&Math.abs(S.pos-stationPos(S.stoppedAt))<240){
  distNext=stationPos(S.stoppedAt)-S.pos;name=S.m.stations[S.stoppedAt]}
 else if(S&&S.nextIdx<S.m.stations.length){
  distNext=stationPos(S.nextIdx)-S.pos;name=S.m.stations[S.nextIdx]}
 else if(!S){distNext=260;name=MODES[modeKey].stations[1]}
 station.position.z=clamp(-distNext*.18,-150,14);
 station.visible=distNext<900;
 stationLight.position.set(station.position.x+4.5,5.6,station.position.z);
 stationLight.intensity=station.visible?nf*95+rf*28:0;
 var sub=MODES[modeKey].line||(modeKey==="metro"?"الخط الأول · حلوان – المرج":
  modeKey==="train"?"قاهرة – إسكندرية":"موقف ميكروباص");
 if(name!==lastSign){lastSign=name;drawSign(name,sub);drawDest(name);
  var h=0;for(var hi=0;hi<name.length;hi++)h=(h*31+name.charCodeAt(hi))>>>0;
  var rural=MODES[modeKey].suburban||modeKey==="manashi";
  canopy.scale.z=rural?.45+((h>>3)%4)*.14:1;
  canopy.position.z=rural?-8+((h>>5)%3)*7:0;
  canopyMat.color.setHex([0x0b5a4a,0x7a4a1f,0x17557a,0x5d4037][h%4]);
  stBldg.visible=h%5!==0;
  stBldgBody.scale.set(1,.65+((h>>7)%5)*.22,.6+((h>>9)%4)*.35);
  stBldgBody.material.color.setHex([0xd9b48a,0xe6cba3,0xc99b6d,0xb7c9c2,0xd8b4a0][(h>>4)%5]);
  stBldgRoof.visible=h%3!==0;stBldgRoof.scale.copy(stBldgBody.scale);
  stTower.visible=h%3===0;stMinaret.visible=h%4===1;
  stationPeople.forEach(function(f,fi){f.visible=fi<(rural?6+(h%5):14)})}
 stationGlows.forEach(function(sg,i){
  sg.ball.material.emissiveIntensity=.35+nf*2.2;
  sg.glow.material.opacity=nf*.8+rf*.3;
  sg.streak.material.opacity=wetF*(.16+nf*.6)});
 [8,-16].forEach(function(sz){var sg=station.userData["signGlow"+sz];
  if(sg)sg.material.opacity=nf*.42});
 stationPeople.forEach(function(f,i){
  f.visible=station.position.z>-75;
  if(f.userData.seated)return;
  if(i%3===0)return;
  f.position.z=f.userData.baseZ+Math.sin(T*.5+f.userData.phase)*2.3;
  f.rotation.y=Math.cos(T*.5+f.userData.phase)>=0?Math.PI:0});
 var clk=S?S.clock:450;
 hourP.rotation.x=-((clk/60)%12)/12*Math.PI*2;
 minP.rotation.x=-((clk%60)/60)*Math.PI*2;
 /* signal + crossing */
 var sigDist=S?S.signalAt-S.pos:400;
 signalG.position.z=clamp(-sigDist*.18,-150,20);
 signalG.visible=modeKey!=="micro"&&sigDist<900&&sigDist>-60;
 var red=S?S.signalRed:false,pulse=1.7+Math.sin(T*6)*.9;
 sigRed.material.emissiveIntensity=red?pulse:.08;
 sigGreen.material.emissiveIntensity=red?.08:pulse;
 sigGlowR.material.opacity=red?.55+nf*.4:.03;
 sigGlowG.material.opacity=red?.03:.55+nf*.4;
 var crossDist=S&&S.crossAt?S.crossAt-S.pos:S?(Math.floor(S.pos/6000)*6000+3000)-S.pos:9999;
 crossG.position.z=clamp(-crossDist*.18,-150,20);
 crossG.visible=modeKey!=="micro"&&modeKey!=="metro"&&Math.abs(crossDist)<900;
 var near=clamp(1-Math.abs(crossG.position.z)/46,0,1);
 barrier.rotation.z=-(1-near)*1.22;
 var fl=Math.floor(T*2.4)%2===0;
 crossL1.material.emissiveIntensity=fl?2.4:.1;
 crossL2.material.emissiveIntensity=fl?.1:2.4;
 crossGlow.material.opacity=.25+nf*.6;
 /* vehicle life */
 var bobY=Math.sin(T*(effSpd>1?14:4.5))*(effSpd>1?.045+effSpd/1100:.03);
 vehicle.position.y=bobY;
 vehicle.rotation.z=Math.sin(T*8.2)*.006*(1+effSpd/32);
 vehicle.rotation.x=Math.sin(T*10.5)*.0035*(1+effSpd/45);
 wheelMeshes.forEach(function(w){w.rotation.x-=effSpd*dt*.6});
 var da=S?S.doorAnim:0;
 doorMeshes.forEach(function(d){
  if(d.userData.micro)d.position.z=-2.35-da*1.1;
  else d.position.z=d.userData.z0+d.userData.dir*da*.82});
 if(doorGlowMat)doorGlowMat.emissiveIntensity=da*(.5+nf*1.9);
 vehSideMats.forEach(function(m){m.emissiveIntensity=nf*1.25});
 if(panto)panto.position.y=4.32+Math.sin(T*13)*.045;
 var frontZ=vehicle.userData.frontZ||-4.8,rearZ=vehicle.userData.rearZ||4.6;
 var lightsOn=(S&&S.light)||night||rain;
 headSpot.position.set(0,2.4,frontZ);
 headSpot.target.position.set(0,.4,frontZ-46);
 headSpot.intensity=lightsOn?620+nf*420:130;
 headGlows.forEach(function(h){h.material.opacity=lightsOn?1:.42});
 headCones.forEach(function(c){
  c.material.opacity=lightsOn?.13+nf*.17+rf*.1:.035});
 tailGlows.forEach(function(t){t.material.opacity=.3+nf*.65});
 /* كشاف خلفي أبيض لجرار الجنرال */
 var rearOn=!!(S&&S.rearLight&&S.m.loco==="general");
 rearSpot.position.set(0,2.6,rearZ+.4);
 rearSpot.target.position.set(0,.3,rearZ+42);
 rearSpot.intensity=rearOn?520+nf*380:0;
 if(!window.__rearGlow){window.__rearGlow=glow(0xffffff,4.2,0);scene.add(window.__rearGlow)}
 window.__rearGlow.position.set(0,2.6,rearZ+.8);
 window.__rearGlow.material.opacity=rearOn?.95:0;
 if(vehStreak)vehStreak.material.opacity=wetF*(.16+nf*.42);
 /* pantograph sparks */
 if(panto&&effSpd>9&&!paused){
  sparkAcc+=dt*effSpd*1.15;
  var sx=0,sy=6.24+bobY,sz=panto.position.z;
  while(sparkAcc>1){sparkAcc-=1;
   for(var si=0;si<sparkN;si++)if(sparkLife[si]<=0){
    sparkLife[si]=.22+Math.random()*.4;
    sparkPos[si*3]=sx+(Math.random()-.5)*.7;
    sparkPos[si*3+1]=sy;sparkPos[si*3+2]=sz+(Math.random()-.5)*.4;
    sparkVel[si*3]=(Math.random()-.5)*4.5;
    sparkVel[si*3+1]=-Math.random()*2.4;
    sparkVel[si*3+2]=2.5+Math.random()*5.5;break}}
  sparkLight.position.set(sx,sy,sz);
  sparkLight.intensity=(Math.random()<.4?16:3)*(0.35+nf+rf*.7);
 }else sparkLight.intensity=0;
 for(var si2=0;si2<sparkN;si2++){
  if(sparkLife[si2]>0){sparkLife[si2]-=dt;
   sparkVel[si2*3+1]-=9.5*dt;
   sparkPos[si2*3]+=sparkVel[si2*3]*dt;
   sparkPos[si2*3+1]+=sparkVel[si2*3+1]*dt;
   sparkPos[si2*3+2]+=sparkVel[si2*3+2]*dt;
   if(sparkLife[si2]<=0)sparkPos[si2*3+1]=-10}
  else sparkPos[si2*3+1]=-10}
 sparkGeo.attributes.position.needsUpdate=true;
 sparks.material.opacity=.55+nf*.45;
 /* micro exhaust */
 exhaust.forEach(function(ex){
  ex.visible=modeKey==="micro"&&cam<3;
  if(!ex.visible)return;
  ex.userData.life+=dt*(.5+effSpd/55);
  if(ex.userData.life>1)ex.userData.life-=1;
  var lf=ex.userData.life;
  ex.position.set(.95+Math.sin(lf*7)*.22,.5+lf*1.5,rearZ+.4+lf*6.5);
  var es=.7+lf*2.6;ex.scale.set(es,es*.72,1);
  ex.material.opacity=(1-lf)*.3*clamp(effSpd/22,0,1)});
 /* opposing train on the other track + headlight flash reply */
 applyTheme();
 landmarks.visible=(modeKey==="train"||modeKey==="manashi"||modeKey==="metro"||modeKey==="freight"||modeKey==="yard");
 ensureOtherTrains();
 var opp=S&&S.opp;
 if(opp&&modeKey!=="micro"){oppTrain.visible=true;
  oppTrain.position.set(-5,0,clamp(-opp.dist*.10,-170,60));
  var replyFlash=opp.replied&&Math.floor(T*7)%2===0;
  oppTrain.userData.glows.forEach(function(gl){
   gl.material.opacity=replyFlash?1:(.45+nf*.5)});
 }else if(oppTrain)oppTrain.visible=false;
 /* standing suburban train at suburban stations */
 var showStand=(MODES[modeKey].suburban||MODES[modeKey].yard)&&station.visible&&station.position.z>-90;
 if(standTrain){standTrain.visible=!!showStand;
  if(showStand){if(MODES[modeKey].yard)standTrain.position.set(0,0,station.position.z-24);else standTrain.position.set(6.8,0,station.position.z-8);
   standTrain.userData.glows.forEach(function(gl){
    gl.material.opacity=.25+nf*.6})}}
 /* conductor walks the carriage, faster while collecting */
 if(cam===4){var collecting=S&&S.conductorT>0;
  var cz2=conductor.position.z+(collecting?dt*1.5:dt*.55);
  if(cz2>11){cz2=-7;conductor.rotation.y=Math.PI}
  conductor.position.z=cz2;
  conductor.position.x=Math.sin(T*1.4)*.28;
  if(conductor.userData.setAnim)conductor.userData.setAnim("Walk",collecting?1.5:.8)}
 /* coupling slack wave through wagons on departure */
 if(vehicle.userData.wagons){var ct=S&&S.clankT>0?S.clankT:0;
  vehicle.userData.wagons.forEach(function(wg,wi2){
   var ph=ct>0?Math.sin((2.6-ct)*9-wi2*.85)*Math.exp(-(2.6-ct)*1.1)*.34:0;
   wg.position.z=wg.userData.z0+ph;
   wg.rotation.x=ct>0?Math.sin((2.6-ct)*9-wi2*.85)*Math.exp(-(2.6-ct)*1.2)*.012:0})}
 /* boarders */
 boarders.forEach(function(b,i){
  var show=S&&S.doors&&i<Math.min(8,walkers.length);
  b.visible=!!show;if(!show)return;
  var w=walkers[i],prog=Math.min(1,w.t*.55);
  b.position.set(station.position.x+4.7-prog*2.9,.65,
   station.position.z-6.5+i*2.1+Math.sin(T*6+i)*.1);
  b.rotation.y=Math.PI/2});
 /* traffic */
 traffic3d.forEach(function(t,i){
  t.visible=modeKey==="micro";if(!t.visible)return;
  var rel=t.userData.lane?(effSpd*.34+7.5):(effSpd*.34-6.5);
  t.position.z+=rel*dt;
  t.userData.turnT-=dt;
  if(t.userData.turnT<=0&&!t.userData.turning){t.userData.turning=1.6;t.userData.turnT=14+Math.random()*16}
  if(t.userData.turning>0){t.userData.turning-=dt;
   t.rotation.y+=(t.userData.lane?-1:1)*dt*1.95;
   t.position.x+=Math.sin(t.rotation.y)*dt*3.2}
  else t.rotation.y=t.userData.lane?Math.PI:0;
  if(t.position.z>27)t.position.z-=225;
  if(t.position.z<-215)t.position.z+=225;
  t.userData.wheels.forEach(function(w){
   w.rotation.x-=dt*(t.userData.lane?-8:8)});
  t.userData.glows.forEach(function(g){g.material.opacity=.14+nf*.72})});
 /* street pedestrians pace along pavements, recycle behind camera */
 streetWalkers.forEach(function(w,i){
  w.visible=modeKey==="micro";
  if(!w.visible)return;
  w.position.z+=scroll+w.userData.dir*dt*1.35;
  if(w.position.z>30)w.position.z-=252;
  if(w.position.z<-222)w.position.z+=252});
 /* animate every real character that is actually in the visible scene */
 for(var pi=peopleReg.length-1;pi>=0;pi--){
  var pr=peopleReg[pi],node=pr.g,vis=true,top=null;
  while(node){if(node.visible===false){vis=false;break}top=node;node=node.parent}
  if(top!==scene){peopleReg.splice(pi,1);continue}
  if(vis&&!paused)pr.person.userData.updatePerson(dt)}
 /* rain + speed lines */
 rainLines.visible=rf>.04;
 if(rainLines.visible){
  rainLines.material.opacity=.55*rf;
  for(var ri=0;ri<rainN;ri++){var d=rainDrops[ri];
   d.y-=dt*30;d.x+=dt*4.5;d.z+=scroll*.7;
   if(d.y<0){d.y=29;d.x=(Math.random()-.5)*72;d.z=-Math.random()*115+20}
   rainPos[ri*6]=d.x;rainPos[ri*6+1]=d.y;rainPos[ri*6+2]=d.z;
   rainPos[ri*6+3]=d.x-.14;rainPos[ri*6+4]=d.y+.95;rainPos[ri*6+5]=d.z}
  rainGeo.attributes.position.needsUpdate=true}
 var speedF=clamp((effSpd-42)/72,0,1);
 speedLines.material.opacity=cam<3?speedF*.42:0;
 if(speedF>0){
  for(var qi=0;qi<speedN;qi++){var q=speedPts[qi];
   q.z+=(effSpd*.95+10)*dt;
   if(q.z>26){q.z=-95;q.x=(Math.random()<.5?-1:1)*(4.5+Math.random()*7);
    q.y=.6+Math.random()*6}
   var len=1.2+speedF*3.4;
   speedPos[qi*6]=q.x;speedPos[qi*6+1]=q.y;speedPos[qi*6+2]=q.z;
   speedPos[qi*6+3]=q.x;speedPos[qi*6+4]=q.y;speedPos[qi*6+5]=q.z-len}
  speedGeo.attributes.position.needsUpdate=true}
 /* cameras: 0 side-back low, 1 behind, 2 front-side, 3 cab, 4 carriage */
 var shake=effSpd>1?Math.min(.13,effSpd/650):.018;
 var shX=Math.sin(T*36)*shake,shY=Math.cos(T*42)*shake;
 cabG.visible=cam===3;interiorG.visible=cam===4;
 interiorLight.intensity=cam===4?30:nf*9;
 vehicle.visible=cam<3;
 var portrait=camera.aspect<1?1.32:1;
 if(cam===3){cabG.position.set(0,bobY,frontZ+4.7);
  lever.rotation.x=-.7+(S?S.notch:2)*.23;
  lever2.rotation.x=.45-(S?S.notch:2)*.12;
  desiredPos.set(0,3.28,frontZ+4.35);
  desiredLook.set(0,2.12,frontZ-42)}
 else if(cam===4){interiorG.position.y=bobY;
  standers.forEach(function(f,i){
   f.rotation.z=Math.sin(T*3.1+f.userData.phase)*.05*(1+effSpd/38)});
  desiredPos.set(0,2.92,13.4);desiredLook.set(0,1.95,-16)}
 else if(cam===1){
  desiredPos.set(0,5.1*portrait,rearZ+11.5*portrait);
  desiredLook.set(0,2.35,-36)}
 else if(cam===2){
  desiredPos.set(-11.4*portrait,4.1,frontZ-10.5*portrait);
  desiredLook.set(0,2.2,frontZ+7)}
 else if(modeKey==="micro"){
  desiredPos.set(7.7*portrait,3.7+(portrait>1?.9:0),7.1*portrait);
  desiredLook.set(-.7,1.75,-9.5)}
 else{
  desiredPos.set(10.7*portrait,5.05+(portrait>1?1.2:0),(rearZ*.72+6.2)*portrait);
  desiredLook.set(-1.1,2.0,-11.5)}
 if(cam!==lastCam&&(cam>=3||lastCam>=3)){
  camPos.copy(desiredPos);camLook.copy(desiredLook)}
 lastCam=cam;
 var k=1-Math.exp(-dt*(cam>=3?11:3.6));
 camPos.lerp(desiredPos,k);camLook.lerp(desiredLook,k);
 camera.position.set(camPos.x+shX,camPos.y+shY,camPos.z);
 camera.lookAt(camLook.x,camLook.y+shY*.4,camLook.z);
 var baseFov=camera.aspect<.8?64:camera.aspect<1.2?60:56;
 var fovTarget=baseFov+clamp((effSpd-24)/96,0,1)*(cam>=3?8:14);
 if(Math.abs(camera.fov-fovTarget)>.02){
  camera.fov+=(fovTarget-camera.fov)*Math.min(1,dt*3.2);
  camera.updateProjectionMatrix()}
 renderer.render(scene,camera);
 updateHud();
};
window.__ala3d={renderer:renderer,scene:scene,camera:camera,
 info:function(){return{drawCalls:renderer.info.render.calls,
  triangles:renderer.info.render.triangles,
  stationZ:station.position.z,vehMode:vehMode,fps:fpsShown,
  pixelRatio:PR,shadowSize:shadowSize,qualityLevel:qualityLevel,
  wet:+wetF.toFixed(2),nightF:+nf.toFixed(2),fov:+camera.fov.toFixed(1),
  assetsLoaded:assetsLoaded,modelsLoaded:modelsLoaded,
  oppVisible:!!(oppTrain&&oppTrain.visible),
  standVisible:!!(standTrain&&standTrain.visible),
  wagons:vehicle&&vehicle.userData.wagons?vehicle.userData.wagons.length:0,
  conductorZ:+conductor.position.z.toFixed(2),rearLight:!!(S&&S.rearLight&&S.m.loco==="general"),theme:themeName}},setQuality:function(q){window.__qualityMode=q;window.__setQualityMode(q)}};
})();
