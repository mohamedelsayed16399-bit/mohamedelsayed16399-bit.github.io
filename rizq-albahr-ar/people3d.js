/* people3d.js — real skinned animated characters.
   Models: Quaternius "Ultimate Animated Character Pack" (Matt/Sam/Shaun),
   CC0 1.0 — https://quaternius.com (use freely, no attribution required;
   credited in-game anyway). Geometry quantized offline, weapons removed,
   clips Idle/Walk/Run/Wave/Yes/No resampled to 12fps. Sit pose is ours. */
(function(){
"use strict";
if(!window.THREE||!window.PEOPLE_DATA)return;
var D=window.PEOPLE_DATA;
function bytes(s){var bin=atob(s),u=new Uint8Array(bin.length);
 for(var i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u}
function typed(s,Type){var u=bytes(s);
 return new Type(u.buffer,u.byteOffset,u.byteLength/Type.BYTES_PER_ELEMENT)}
var geoms=D.chars.map(function(c){
 var geo=new THREE.BufferGeometry();
 var pos=typed(c.pos,Int16Array),pf=new Float32Array(pos.length);
 for(var i=0;i<pos.length;i++)pf[i]=pos[i]/1000;
 geo.setAttribute("position",new THREE.BufferAttribute(pf,3));
 geo.setAttribute("normal",new THREE.BufferAttribute(typed(c.nor,Int8Array),3,true));
 var uv=typed(c.uv,Uint16Array),uf=new Float32Array(uv.length);
 for(var j=0;j<uv.length;j++)uf[j]=uv[j]/65535;
 geo.setAttribute("uv",new THREE.BufferAttribute(uf,2));
 geo.setAttribute("skinIndex",new THREE.BufferAttribute(typed(c.jnt,Uint8Array),4));
 geo.setAttribute("skinWeight",new THREE.BufferAttribute(typed(c.wgt,Uint8Array),4,true));
 geo.setIndex(new THREE.BufferAttribute(typed(c.idx,Uint16Array),1));
 return geo});
var ibmRaw=typed(D.ibm,Int16Array),ibm=[];
for(var k=0;k<D.nodes.length;k++){var m=new THREE.Matrix4(),e=[];
 for(var q=0;q<16;q++)e.push(ibmRaw[k*16+q]/1000);
 m.fromArray(e);ibm.push(m)}
var clips={};
Object.keys(D.clips).forEach(function(name){var c=D.clips[name];
 clips[name]={dur:c.dur,frames:c.frames,bones:c.bones,
  rot:typed(c.rot,Int16Array),
  pos:["root","hips","body"].filter(function(p){return c[p+"Pos"]}).map(function(p){
   return{idx:c[p+"Idx"],vals:typed(c[p+"Pos"],Int16Array)}})}});
var texCache=D.chars.map(function(c){
 var t=new THREE.Texture();t.flipY=false;
 t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 var img=new Image();
 img.onload=function(){t.image=img;t.needsUpdate=true;
  (t.userData.waiters||[]).forEach(function(fn){fn(img)})};img.src=c.tex;
 t.userData.img=img;return t});
/* skin-tone variants: recolor only skin-like palette pixels toward the
   target tone, preserving shading; clothes/hair keep their colors */
var skinTexCache={};
function skinTexture(charIdx,skin,tint){
 var key=charIdx+"_"+skin+"_"+(tint||0);
 if(skinTexCache[key])return skinTexCache[key];
 var t=new THREE.Texture();t.flipY=false;
 t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
 skinTexCache[key]=t;
 var tr=(skin>>16)&255,tg=(skin>>8)&255,tb=skin&255;
 var cr=((tint||0xffffff)>>16)&255,cg=((tint||0xffffff)>>8)&255,cb=(tint||0xffffff)&255;
 function paint(img){
  var cv=document.createElement("canvas");cv.width=img.width;cv.height=img.height;
  var g=cv.getContext("2d");g.drawImage(img,0,0);
  var id=g.getImageData(0,0,cv.width,cv.height),d=id.data;
  for(var i=0;i<d.length;i+=4){
   var r=d[i],gg=d[i+1],b=d[i+2];
   if(r>52&&r>gg&&gg>=b&&(r-gg)>8&&(r-gg)<110&&(gg-b)>2&&(gg-b)<85&&r<248){
    var lum=(r*.55+gg*.35+b*.1)/150;
    d[i]=Math.min(255,tr*lum);d[i+1]=Math.min(255,tg*lum);d[i+2]=Math.min(255,tb*lum)}
   else if(tint&&Math.max(r,gg,b)-Math.min(r,gg,b)>34&&Math.max(r,gg,b)>45){
    /* recolor clothes only: skin/hair/white keep their own colors,
       so faces are never tinted green/pink by the shirt color */
    var cl=(r*.35+gg*.45+b*.2)/150;
    d[i]=Math.min(255,cr*cl);d[i+1]=Math.min(255,cg*cl);d[i+2]=Math.min(255,cb*cl)}}
  g.putImageData(id,0,0);t.image=cv;t.needsUpdate=true}
 var base=texCache[charIdx],img=base.userData.img;
 if(img.complete&&img.width)paint(img);
 else{base.userData.waiters=base.userData.waiters||[];base.userData.waiters.push(paint)}
 return t}
var matCache={};
var FACE_IDX={oval:0,round:1,square:2,long:3};
function material(charIdx,tint,skin,full,face){
 var key=charIdx+"_"+(tint||0xffffff)+"_"+(skin||0)+"_"+(full?1:0)+"_"+(face||"oval");
 if(!matCache[key]){
  var m=new THREE.MeshStandardMaterial({
   map:texCache[charIdx],color:0xffffff,roughness:.82,metalness:0,envMapIntensity:.5});
  /* GPU recolor: skin pixels take the skin tone, saturated clothes take
     the shirt tint. One shared texture per character — no canvas repaint
     per variant (that blocked the main thread), faces never tinted. */
  m.onBeforeCompile=function(sh){
   sh.uniforms.uSkin={value:new THREE.Color(skin||0xe3ac7d)};
   sh.uniforms.uTint={value:new THREE.Color(tint||0xffffff)};
   sh.uniforms.uFace={value:FACE_IDX[face]||0};
   /* v10 ONE face only: vertices skinned to the Head bone (index 7) get
      their painted texture erased to flat skin, so the model's original
      eyes/brows/beard/hair can never show under the built face. The
      protruding painted-beard geometry is flattened back to the jaw. */
   sh.vertexShader="uniform float uFace;varying float vHeadBlank;\n"+sh.vertexShader
    .replace("#include <beginnormal_vertex>",
     "#include <beginnormal_vertex>\n"+
     "float hw=0.0;"+
     "if(abs(skinIndex.x-7.0)<0.5)hw=max(hw,skinWeight.x);"+
     "if(abs(skinIndex.y-7.0)<0.5)hw=max(hw,skinWeight.y);"+
     "if(abs(skinIndex.z-7.0)<0.5)hw=max(hw,skinWeight.z);"+
     "if(abs(skinIndex.w-7.0)<0.5)hw=max(hw,skinWeight.w);"+
     "vHeadBlank=step(0.02,hw);"+
     /* smooth the sculpted original face: one ellipsoid normal, so its
        cheek/nose/mouth facet lines cannot read as a second face */
     "if(vHeadBlank>0.5&&position.z>0.0&&position.y>1.02&&position.y<1.46)"+
     "objectNormal=normalize(vec3(position.x*1.35,(position.y-1.27)*0.55,1.0));")
    .replace("#include <begin_vertex>",
     "#include <begin_vertex>\n"+
     "if(vHeadBlank>0.5&&transformed.y>1.02&&transformed.y<1.46)"+
     "transformed.z=min(transformed.z,0.118-transformed.x*transformed.x*0.55);"+
     /* v14 REAL face shapes: morph the head geometry itself per shape.
        oval=tapered chin, round=wide cheeks+short, square=wide jaw+
        flat chin, long=narrow+tall+pointed chin. No layered shell. */
     "if(vHeadBlank>0.5&&transformed.y>0.98&&transformed.y<1.58){"
     +"float fy=transformed.y;"
     +"float cheek=exp(-pow((fy-1.24)/0.13,2.0));"
     +"float jawb=exp(-pow((fy-1.10)/0.095,2.0));"
     +"float browb=exp(-pow((fy-1.42)/0.085,2.0));"
     +"float chin=smoothstep(1.18,1.02,fy);"
     +"if(uFace<0.5){transformed.x*=1.0-0.12*chin;}"
     +"else if(uFace<1.5){transformed.x*=1.0+0.21*cheek+0.11*jawb;"
     +"transformed.y=1.30+(fy-1.30)*0.87;"
     +"transformed.z+=0.020*cheek*step(0.0,transformed.z);}"
     +"else if(uFace<2.5){transformed.x*=1.0+0.26*jawb+0.11*browb+0.05*cheek;"
     +"transformed.y=max(transformed.y,1.042+0.030*abs(transformed.x));"
     +"transformed.z+=0.022*jawb*step(0.0,transformed.z);}"
     +"else{transformed.x*=0.83-0.16*chin;"
     +"transformed.y=1.30+(fy-1.30)*1.17;}"
     +"}");
   sh.fragmentShader="uniform vec3 uSkin;uniform vec3 uTint;varying float vHeadBlank;\n"+sh.fragmentShader.replace(
    "#include <map_fragment>",
    "vec4 sampledDiffuseColor = texture2D( map, vMapUv );"+
    "float lum = dot(sampledDiffuseColor.rgb, vec3(0.35,0.45,0.20));"+
    "float mx = max(sampledDiffuseColor.r, max(sampledDiffuseColor.g, sampledDiffuseColor.b));"+
    "float mn = min(sampledDiffuseColor.r, min(sampledDiffuseColor.g, sampledDiffuseColor.b));"+
    "bool isSkin = sampledDiffuseColor.r > 0.34 && sampledDiffuseColor.r > sampledDiffuseColor.g"+
    " && sampledDiffuseColor.g >= sampledDiffuseColor.b"+
    " && (sampledDiffuseColor.r - sampledDiffuseColor.g) > 0.03"+
    " && (sampledDiffuseColor.r - sampledDiffuseColor.g) < 0.30"+
    " && (sampledDiffuseColor.g - sampledDiffuseColor.b) > 0.02 && mx < 0.92;"+
    "if(vHeadBlank>0.5) sampledDiffuseColor.rgb = uSkin * 1.12;"+
    "else if(isSkin) sampledDiffuseColor.rgb = uSkin * clamp(lum * 2.35, 0.32, 1.3);"+
    (full?"else if(mx - mn > 0.06 && mx > 0.24) sampledDiffuseColor.rgb = uTint * clamp(lum * 1.9, 0.28, 1.2);":
     "else if(mx - mn > 0.07 && mx > 0.17 && sampledDiffuseColor.b >= sampledDiffuseColor.r) sampledDiffuseColor.rgb = uTint * clamp(lum * 2.1, 0.3, 1.25);")+
    "diffuseColor *= sampledDiffuseColor;")};
  m.customProgramCacheKey=function(){return full?"people-face14-full":"people-face14"};
  matCache[key]=m}
 return matCache[key]}
var _qa=new THREE.Quaternion(),_qb=new THREE.Quaternion(),_qc=new THREE.Quaternion();
function sampleClip(clip,t,bones,weight,acc){
 var f=clip.frames,tt=((t%clip.dur)+clip.dur)%clip.dur,ft=tt/clip.dur*(f-1);
 var i0=Math.floor(ft),i1=Math.min(f-1,i0+1),fr=ft-i0;
 for(var b=0;b<clip.bones.length;b++){
  var base=(b*f+i0)*4,base1=(b*f+i1)*4;
  _qa.set(clip.rot[base]/32767,clip.rot[base+1]/32767,
          clip.rot[base+2]/32767,clip.rot[base+3]/32767);
  _qb.set(clip.rot[base1]/32767,clip.rot[base1+1]/32767,
          clip.rot[base1+2]/32767,clip.rot[base1+3]/32767);
  if(_qa.dot(_qb)<0){_qb.x*=-1;_qb.y*=-1;_qb.z*=-1;_qb.w*=-1}
  _qa.slerp(_qb,fr);
  var slot=acc[clip.bones[b]];
  if(!slot){acc[clip.bones[b]]={q:_qa.clone(),w:weight}}
  else{var cur=slot.q;if(cur.dot(_qa)<0){_qa.x*=-1;_qa.y*=-1;_qa.z*=-1;_qa.w*=-1}
   cur.slerp(_qa,weight/(slot.w+weight));slot.w+=weight}}
 clip.pos.forEach(function(p){
  var a=(i0)*3,b2=(i1)*3;
  var v=[(p.vals[a]+(p.vals[b2]-p.vals[a])*fr)/1000,
         (p.vals[a+1]+(p.vals[b2+1]-p.vals[a+1])*fr)/1000,
         (p.vals[a+2]+(p.vals[b2+2]-p.vals[a+2])*fr)/1000];
  var slot=acc["p"+p.idx];
  if(!slot)acc["p"+p.idx]={v:v,w:weight};
  else{for(var i=0;i<3;i++)slot.v[i]+=(v[i]-slot.v[i])*weight/(slot.w+weight);
   slot.w+=weight}})}
var SIT={}; /* filled by bone name below */
function makePerson(opts){
 opts=opts||{};
 var charIdx=opts.char!==undefined?opts.char:((Math.random()*3)|0);
 var g=new THREE.Group();
 var bones=D.nodes.map(function(n){
  var b=new THREE.Bone();b.name=n[1];
  b.position.set(n[2][0],n[2][1],n[2][2]);
  b.quaternion.set(n[3][0],n[3][1],n[3][2],n[3][3]);
  b.scale.set(n[4][0],n[4][1],n[4][2]);return b});
 D.nodes.forEach(function(n,i){if(n[0]>=0)bones[n[0]].add(bones[i])});
 var mesh=new THREE.SkinnedMesh(geoms[charIdx],material(charIdx,opts.tint,opts.skin,opts.fullClothes,opts.face));
 mesh.castShadow=true;mesh.receiveShadow=false;mesh.frustumCulled=false;
 /* GLTFLoader structure: mesh and root bone are siblings under one parent,
    bound with identity bind matrix (IBM from file). */
 mesh.bind(new THREE.Skeleton(bones,ibm),new THREE.Matrix4());
 g.add(mesh);g.add(bones[0]);
 var byName={};bones.forEach(function(b){byName[b.name]=b});
 var state={cur:opts.anim||"Idle",prev:null,t:Math.random()*2,prevT:0,
  blend:1,speed:opts.speed||1,sit:!!opts.sit,sitDrop:opts.sitDrop!==undefined?opts.sitDrop:.18,phase:Math.random()*6.28};
 function setAnim(name,speed){
  if(speed!==undefined)state.speed=speed;
  if(name===state.cur||!clips[name])return;
  state.prev=state.cur;state.prevT=state.t;state.cur=name;state.t=0;state.blend=0}
 function update(dt){dt=Math.max(0,Math.min(.1,dt||0));
  state.t+=dt*state.speed;
  if(state.blend<1){state.blend=Math.min(1,state.blend+dt*3.2);state.prevT+=dt*state.speed}
  var acc={};
  if(state.prev&&state.blend<1)
   sampleClip(clips[state.prev],state.prevT,bones,1-state.blend,acc);
  sampleClip(clips[state.cur],state.t,bones,state.blend,acc);
  Object.keys(acc).forEach(function(key){
   if(key[0]==="p"){var p=acc[key].v;bones[+key.slice(1)].position.set(p[0],p[1],p[2])}
   else bones[+key].quaternion.copy(acc[key].q)});
  if(state.sit)applySit(byName,state);
 }
 var _e=new THREE.Euler();
 function applySit(bn,st){
  /* seated: thighs forward, shins down, body lowered onto seat */
  var sway=Math.sin(st.t*1.6+st.phase)*.04;
  [["UpperLeg.L",1],["UpperLeg.R",1]].forEach(function(s){
   var b=bn[s[0]];_e.set(-1.45,0,0);_qc.setFromEuler(_e);
   b.quaternion.copy(_qc)});
  [["LowerLeg.L"],["LowerLeg.R"]].forEach(function(s){
   var b=bn[s[0]];_e.set(1.42,0,0);_qc.setFromEuler(_e);
   b.quaternion.copy(_qc)});
  [["Foot.L"],["Foot.R"]].forEach(function(s){
   var b=bn[s[0]];if(b){_e.set(0,0,0);_qc.setFromEuler(_e);b.quaternion.copy(_qc)}});
  if(bn.Body)bn.Body.position.y-=st.sitDrop;
  if(bn.Torso){_e.set(sway,0,sway*.6);_qc.setFromEuler(_e);
   bn.Torso.quaternion.multiply(_qc)}
 }
 g.userData.setLook=function(tint,skin,face){mesh.material=material(charIdx,tint,skin,opts.fullClothes,face)};
 g.userData.charIdx=charIdx;
 g.userData.setAnim=setAnim;
 g.userData.updatePerson=update;
 g.userData.setSit=function(v,drop){state.sit=!!v;if(drop!==undefined)state.sitDrop=drop};
 g.userData.personState=state;
 g.userData.bones=byName;
 var bindMats={};D.nodes.forEach(function(n,i){bindMats[n[1]]=ibm[i]});
 g.userData.bindMats=bindMats;
 update(0.001);
 return g}
window.People3D={makePerson:makePerson,clips:Object.keys(clips)};
})();
