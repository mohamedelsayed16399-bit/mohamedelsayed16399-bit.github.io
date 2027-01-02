/* crowd-people.js — ready-made animated people from the character library.
   Models (see CREDITS.md in each project):
   - "Low Poly Characters: 55 Rigged & Animated 3D People" crowd_* /
     farmer_bento / mentor_zelia by kkyqr (Kayque Rotondo), CC0 1.0.
   - Quaternius Ultimate Modular Men/Women, CC0 1.0 (quaternius.com).
   - "Food Worker" / "Retail Worker" by J-Toastie, CC BY 3.0
     (poly.pizza) — attribution in CREDITS.md and in-game credits.
   Minimal GLB loader on the global THREE build: skinned meshes,
   embedded textures, animation clips. One whole model per person —
   no pasted faces, no layered bodies, no duplicate limbs. */
(function(){
"use strict";
/* THREE may load after this script (egypt-games embed it in the
   game script); it is only referenced when a person is made. */
var MODELS={};   /* name -> {file, nativeH, faceY} */
var cache={};    /* file -> Promise<raw> */
var registry=[]; /* live person groups, for updateAll */
function register(map){Object.keys(map).forEach(function(k){MODELS[k]=map[k]})}
function loadRaw(file){
 if(!cache[file])cache[file]=fetch(file).then(function(r){
  if(!r.ok)throw new Error(file+" "+r.status);return r.arrayBuffer()})
  .then(parse);
 return cache[file]}
function parse(buf){
 var dv=new DataView(buf);
 var jsonLen=dv.getUint32(12,true);
 var json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jsonLen)));
 var off=20+jsonLen,bin=null;
 if(off<buf.byteLength){var bl=dv.getUint32(off,true);
  bin=new Uint8Array(buf,off+8,bl)}
 return{json:json,bin:bin,_geo:{},_mats:{},_tex:{},_clips:null}}
var TYPES={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,
 5125:Uint32Array,5126:Float32Array};
var NCOMP={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function accessor(raw,idx){
 var a=raw.json.accessors[idx],bv=raw.json.bufferViews[a.bufferView];
 var Type=TYPES[a.componentType],n=NCOMP[a.type];
 var start=(bv.byteOffset||0)+(a.byteOffset||0);
 if(bv.byteStride&&bv.byteStride!==Type.BYTES_PER_ELEMENT*n){
  var out=new Type(a.count*n),src=new Type(raw.bin.buffer,
   raw.bin.byteOffset+start,Math.floor((raw.bin.byteLength-start)/Type.BYTES_PER_ELEMENT));
  var stride=bv.byteStride/Type.BYTES_PER_ELEMENT;
  for(var i=0;i<a.count;i++)for(var k=0;k<n;k++)out[i*n+k]=src[i*stride+k];
  return{arr:out,item:n,normalized:!!a.normalized}}
 return{arr:new Type(raw.bin.buffer,raw.bin.byteOffset+start,a.count*n),
  item:n,normalized:!!a.normalized}}
function texture(raw,texIdx){
 if(raw._tex[texIdx])return raw._tex[texIdx];
 var t=raw.json.textures[texIdx],img=raw.json.images[t.source];
 var tex=new THREE.Texture();tex.flipY=false;
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 raw._tex[texIdx]=tex;
 if(img.bufferView!==undefined){
  var bv=raw.json.bufferViews[img.bufferView];
  var bytes=raw.bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength);
  var url=URL.createObjectURL(new Blob([bytes],{type:img.mimeType||"image/png"}));
  var im=new Image();
  im.onload=function(){tex.image=im;tex.needsUpdate=true};
  im.src=url}
 return tex}
function material(raw,matIdx){
 if(raw._mats[matIdx])return raw._mats[matIdx];
 var j=raw.json,def=(j.materials&&j.materials[matIdx])||{};
 var pbr=def.pbrMetallicRoughness||{};
 var mat=new THREE.MeshStandardMaterial({
  roughness:pbr.roughnessFactor!==undefined?pbr.roughnessFactor:.75,
  metalness:pbr.metallicFactor||0,envMapIntensity:.5});
 if(pbr.baseColorFactor)mat.color.fromArray(pbr.baseColorFactor);
 if(pbr.baseColorTexture)mat.map=texture(raw,pbr.baseColorTexture.index);
 if(def.alphaMode==="BLEND"){mat.transparent=true}
 if(def.doubleSided)mat.side=THREE.DoubleSide;
 raw._mats[matIdx]=mat;return mat}
function geometry(raw,meshIdx,primIdx){
 var key=meshIdx+"_"+primIdx;
 if(raw._geo[key])return raw._geo[key];
 var prim=raw.json.meshes[meshIdx].primitives[primIdx];
 var geo=new THREE.BufferGeometry();
 var names={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv",
  JOINTS_0:"skinIndex",WEIGHTS_0:"skinWeight",COLOR_0:"color"};
 Object.keys(prim.attributes).forEach(function(k){
  if(!names[k])return;
  var a=accessor(raw,prim.attributes[k]);
  geo.setAttribute(names[k],
   new THREE.BufferAttribute(a.arr,a.item,a.normalized))});
 if(prim.indices!==undefined){
  var ia=accessor(raw,prim.indices);
  geo.setIndex(new THREE.BufferAttribute(ia.arr,1))}
 raw._geo[key]=geo;return geo}
function clipsOf(raw){
 if(raw._clips)return raw._clips;
 var j=raw.json,clips={};
 (j.animations||[]).forEach(function(anim){
  var tracks=[];
  anim.channels.forEach(function(ch){
   var s=anim.samplers[ch.sampler];
   var times=accessor(raw,s.input).arr;
   var vals=accessor(raw,s.output).arr;
   var nodeName=(j.nodes[ch.target.node].name||"").replace(/[:.]/g,"_");
   var path=ch.target.path;
   var Track=path==="rotation"?THREE.QuaternionKeyframeTrack:
    THREE.VectorKeyframeTrack;
   var prop=path==="rotation"?"quaternion":path==="translation"?"position":"scale";
   tracks.push(new Track(nodeName+"."+prop,
    Float32Array.from(times),Float32Array.from(vals)))});
  if(tracks.length)clips[anim.name||"clip"]=
   new THREE.AnimationClip(anim.name||"clip",-1,tracks)});
 raw._clips=clips;return clips}
function build(raw){
 var j=raw.json,root=new THREE.Group();
 var nodes=j.nodes.map(function(n){
  var o=n.skin!==undefined||n.mesh!==undefined?new THREE.Group():new THREE.Bone();
  o.name=(n.name||"node").replace(/[:.]/g,"_");
  if(n.matrix){var m=new THREE.Matrix4().fromArray(n.matrix);
   m.decompose(o.position,o.quaternion,o.scale)}
  else{if(n.translation)o.position.fromArray(n.translation);
   if(n.rotation)o.quaternion.fromArray(n.rotation);
   if(n.scale)o.scale.fromArray(n.scale)}
  return o});
 j.nodes.forEach(function(n,i){
  (n.children||[]).forEach(function(c){nodes[i].add(nodes[c])})});
 ((j.scenes[j.scene||0]||{nodes:[]}).nodes).forEach(function(i){root.add(nodes[i])});
 j.nodes.forEach(function(n,i){
  if(n.mesh===undefined)return;
  j.meshes[n.mesh].primitives.forEach(function(prim,pi){
   var geo=geometry(raw,n.mesh,pi);
   var mat=material(raw,prim.material!==undefined?prim.material:0);
   if(geo.attributes.color&&!mat.vertexColors){
    mat=mat.clone();mat.vertexColors=true}
   var mesh;
   if(n.skin!==undefined){
    mesh=new THREE.SkinnedMesh(geo,mat);
    var skinDef=j.skins[n.skin];
    var joints=skinDef.joints.map(function(ji){return nodes[ji]});
    var ibm=[];
    if(skinDef.inverseBindMatrices!==undefined){
     var ia=accessor(raw,skinDef.inverseBindMatrices);
     for(var q=0;q<joints.length;q++)
      ibm.push(new THREE.Matrix4().fromArray(ia.arr,q*16))}
    mesh.frustumCulled=false;
    mesh.userData._joints=joints;mesh.userData._ibm=ibm;
   }else mesh=new THREE.Mesh(geo,mat);
   mesh.castShadow=true;mesh.receiveShadow=false;
   nodes[i].add(mesh)})});
 /* bind AFTER meshes sit under their node transforms (some packs put
    scale-100/rotated transforms on the mesh node) */
 root.updateMatrixWorld(true);
 root.traverse(function(o){
  if(o.isSkinnedMesh&&o.userData._joints)
   o.bind(new THREE.Skeleton(o.userData._joints,
    o.userData._ibm.length?o.userData._ibm:undefined))});
 var mixer=new THREE.AnimationMixer(root),actions={},clips=clipsOf(raw);
 Object.keys(clips).forEach(function(nm){actions[nm]=mixer.clipAction(clips[nm])});
 root.userData.mixer=mixer;root.userData.actions=actions;
 return root}
/* English intent -> clip names across the three packs
   (crowd pack clips are Portuguese: parado/andar/correr/acenar/
   sentar/pular/torcer/comemorar/apontar/empurrar) */
var ALIAS={
 Idle:["parado","CharacterArmature|Flying_Idle","CharacterArmature|Idle","CharacterArmature|Idle_Neutral","Armature|Idle","Idle"],
 IdleGun:["CharacterArmature|Idle_Gun","parado","CharacterArmature|Idle"],
 Walk:["andar","CharacterArmature|Fast_Flying","CharacterArmature|Walk","Armature|Walk","Walk"],
 Run:["correr","CharacterArmature|Run","Armature|Sprint","Run"],
 Wave:["acenar","CharacterArmature|Wave","parado"],
 Yes:["comemorar","acenar","CharacterArmature|Wave","parado"],
 No:["apontar","parado","CharacterArmature|Idle"],
 Cheer:["torcer","comemorar","acenar","parado"],
 Sit:["sentar","parado","CharacterArmature|Idle"],
 Jump:["pular","Armature|Jump","correr","CharacterArmature|Run"],
 Punch:["CharacterArmature|Punch_Right","empurrar","CharacterArmature|Punch_Left"],
 PunchL:["CharacterArmature|Punch_Left","empurrar"],
 Kick:["CharacterArmature|Kick_Right","pular","CharacterArmature|Kick_Left"],
 KickL:["CharacterArmature|Kick_Left","pular"],
 Hit:["CharacterArmature|HitRecieve","parado"],
 Death:["CharacterArmature|Death","parado"],
 Roll:["CharacterArmature|Roll","correr"],
 Shoot:["CharacterArmature|Gun_Shoot","CharacterArmature|Idle_Gun_Shoot","apontar"],
 Point:["apontar","CharacterArmature|Idle_Gun_Pointing","acenar"]};
function make(name,opts){
 opts=opts||{};
 var def=MODELS[name];
 var g=new THREE.Group();g.name="crowd-"+name;
 g.userData.modelName=name;
 g.userData.wantAnim=opts.anim||"Idle";
 g.userData.current=null;g.userData.currentName=null;
 g.userData.setAnim=function(want,speed,once){
  g.userData.wantAnim=want;
  var inner=g.userData.inner;if(!inner)return;
  var acts=inner.userData.actions||{};
  var names=ALIAS[want]||[want,"parado","CharacterArmature|Idle"];
  var next=null,nextName=null;
  for(var i=0;i<names.length;i++)if(acts[names[i]]){next=acts[names[i]];nextName=names[i];break}
  if(!next){var ks=Object.keys(acts);if(ks.length){next=acts[ks[0]];nextName=ks[0]}}
  if(!next)return;
  if(g.userData.current===next&&!once){next.timeScale=speed||1;return}
  if(g.userData.current&&g.userData.current!==next)g.userData.current.fadeOut(.18);
  next.reset().fadeIn(.18).play();
  next.timeScale=speed||1;
  if(once){next.setLoop(THREE.LoopOnce,1);next.clampWhenFinished=true}
  else next.setLoop(THREE.LoopRepeat,Infinity);
  g.userData.current=next;g.userData.currentName=nextName};
 g.userData.updatePerson=function(dt){
  var inner=g.userData.inner;
  if(inner&&inner.userData.mixer)inner.userData.mixer.update(dt)};
 if(!def){console.warn("[crowd-people] unknown model",name);return g}
 loadRaw(def.file).then(function(raw){
  var inner=build(raw);
  var target=opts.height||def.height||1.72;
  var native=def.nativeH||1.72;
  inner.scale.setScalar(target/native);
  inner.rotation.y=(def.faceY||0)+(opts.faceY||0);
  if(opts.sitY)inner.position.y=opts.sitY;
  g.add(inner);g.userData.inner=inner;window.__crowdBuilt=(window.__crowdBuilt||0)+1;
  g.userData.current=null;
  g.userData.setAnim(g.userData.wantAnim,opts.speed||1);
 }).catch(function(e){console.warn("[crowd-people] failed",name,e&&e.message)});
 registry.push(g);window.__crowdMade=(window.__crowdMade||0)+1;
 return g}

/* جاهزات بيئة (props) بنفس المحمّل: نسخ مكررة كتير بمصفوفة واحدة */
function makeInstanced(name,list,height){
 var def=MODELS[name],g=new THREE.Group();g.name="inst-"+name;
 if(!def){console.warn("[crowd-people] unknown model",name);return g}
 loadRaw(def.file).then(function(raw){
  var inner=build(raw);inner.updateMatrixWorld(true);
  var sc=(height||def.height||1)/ (def.nativeH||1);
  var meshes=[];inner.traverse(function(o){if(o.isMesh)meshes.push(o)});
  meshes.forEach(function(m){
   var im=new THREE.InstancedMesh(m.geometry,m.material,list.length);
   var M=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),
       V=new THREE.Vector3(),S=new THREE.Vector3(),local=m.matrixWorld.clone();
   list.forEach(function(t,i){
    E.set(0,t.ry||0,0);Q.setFromEuler(E);
    V.set(t.x,t.y||0,t.z);var k=sc*(t.s||1);S.set(k,k,k);
    M.compose(V,Q,S);M.multiply(local);im.setMatrixAt(i,M)});
   im.castShadow=true;im.receiveShadow=false;im.instanceMatrix.needsUpdate=true;
   g.add(im)});
  window.__crowdBuilt=(window.__crowdBuilt||0)+1;
 }).catch(function(e){console.warn("[crowd-people] instanced failed",name,e&&e.message)});
 return g}
window.CrowdPeople={
 register:register,make:make,makeInstanced:makeInstanced,models:MODELS,registry:registry,
 preload:function(names){
  (names||Object.keys(MODELS)).forEach(function(n){
   if(MODELS[n])loadRaw(MODELS[n].file).catch(function(){})})},
 updateAll:function(dt){
  for(var i=0;i<registry.length;i++)
   if(registry[i].userData.updatePerson)registry[i].userData.updatePerson(dt)}};
})();

CrowdPeople.register({"headscarf": {"file": "../crowd-people/headscarf.glb", "nativeH": 1.561}, "pink": {"file": "../crowd-people/pink.glb", "nativeH": 1.626}, "purple": {"file": "../crowd-people/purple.glb", "nativeH": 1.678}, "blue": {"file": "../crowd-people/blue.glb", "nativeH": 1.768}, "gray": {"file": "../crowd-people/gray.glb", "nativeH": 1.862}, "greenjeans": {"file": "../crowd-people/greenjeans.glb", "nativeH": 1.68}, "navy": {"file": "../crowd-people/navy.glb", "nativeH": 1.761}, "redshorts": {"file": "../crowd-people/redshorts.glb", "nativeH": 1.696}, "whitepolo": {"file": "../crowd-people/whitepolo.glb", "nativeH": 1.888}, "beard": {"file": "../crowd-people/beard.glb", "nativeH": 1.92}, "straw": {"file": "../crowd-people/straw.glb", "nativeH": 1.754}, "worker": {"file": "../crowd-people/worker.glb", "nativeH": 1.697}, "mechman": {"file": "../crowd-people/mechman.glb", "nativeH": 1.818}, "marshal": {"file": "../crowd-people/marshal.glb", "nativeH": 1.818}, "marshalred": {"file": "../crowd-people/marshalred.glb", "nativeH": 1.889}, "farmer": {"file": "../crowd-people/farmer.glb", "nativeH": 1.775}, "ghost": {"file": "../crowd-people/ghost.glb", "nativeH": 3.1}});

/* أصول بيئة جاهزة (دفعة 5) — انظر CREDITS.md: Polyfork CC BY 4.0 (برج القاهرة/المسجد/
   عربية الفول/القهوة/العمارة الحمراء)، Kenney وQuaternius وMint CC0 (الباقي). */
CrowdPeople.register({
 "cairo-tower":{file:"../props/cairo-tower.glb",nativeH:90},
 "mosque":{file:"../props/mosque.glb",nativeH:25.94},
 "ful-cart":{file:"../props/ful-cart.glb",nativeH:2.43},
 "ahwa":{file:"../props/ahwa.glb",nativeH:.88},
 "palm":{file:"../props/palm.glb",nativeH:2.69},
 "floodlight":{file:"../props/floodlight.glb",nativeH:3.42},
 "red-brick":{file:"../props/red-brick.glb",nativeH:23.69},
 "sphinx":{file:"../props/sphinx.glb",nativeH:1.19},
 "obelisk":{file:"../props/obelisk.glb",nativeH:1.91},
 "dish":{file:"../props/dish.glb",nativeH:.62},
 "crate":{file:"../props/crate.glb",nativeH:.77},
 "barrel":{file:"../props/barrel.glb",nativeH:.34}});
