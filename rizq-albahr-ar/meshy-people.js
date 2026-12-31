/* meshy-people.js — Meshy CC BY 4.0 people (grandma/farmer/woman/keeper),
   drawn reference -> image-to-3D, used as-is. Minimal GLB loader for
   these four skinned models on the global THREE r160 build.
   Customisation recolours the model's own texture (skin-like and
   dark-hair pixels) — no face/hair layer is ever pasted on top. */
(function(){
"use strict";
if(!window.THREE)return;
var FILES={farmer:"meshy-people/farmer.glb",woman:"meshy-people/woman.glb",
 keeper:"meshy-people/keeper.glb",grandma:"meshy-people/grandma.glb"};
var cache={};
function loadRaw(name){
 if(!cache[name])cache[name]=fetch(FILES[name]).then(function(r){
  if(!r.ok)throw new Error(name+" "+r.status);return r.arrayBuffer()})
  .then(function(buf){return parse(buf)});
 return cache[name]}
function parse(buf){
 var dv=new DataView(buf);
 var jsonLen=dv.getUint32(12,true);
 var json=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,20,jsonLen)));
 var off=20+jsonLen,bin=null;
 if(off<buf.byteLength){var bl=dv.getUint32(off,true);
  bin=new Uint8Array(buf,off+8,bl)}
 return{json:json,bin:bin}}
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
function imageURL(raw,img){
 var bv=raw.json.bufferViews[img.bufferView];
 var bytes=raw.bin.subarray(bv.byteOffset||0,(bv.byteOffset||0)+bv.byteLength);
 return URL.createObjectURL(new Blob([bytes],{type:img.mimeType||"image/png"}))}
/* texture variants: recolour skin-like / dark-hair pixels of the
   model's own painted texture toward the chosen tones, keeping shading */
var texVariants={};
function variantTexture(raw,baseImg,skin,hair,clothes,eyes){
 if(!raw._id)raw._id='m'+Math.random().toString(36).slice(2);
 var key=raw._id+'|'+baseImg+"|"+skin+"|"+hair+"|"+clothes+"|"+eyes;
 if(texVariants[key])return texVariants[key];
 var tex=new THREE.Texture();tex.flipY=false;
 tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 texVariants[key]=tex;
 var img=new Image();
 img.onload=function(){
  var cv=document.createElement("canvas");
  cv.width=img.width;cv.height=img.height;
  var g=cv.getContext("2d");g.drawImage(img,0,0);
  try{
   var id=g.getImageData(0,0,cv.width,cv.height),d=id.data;
   var sr=(skin>>16)&255,sg=(skin>>8)&255,sb=skin&255;
   var hr=(hair>>16)&255,hg=(hair>>8)&255,hb=hair&255;
   var cr=(clothes>>16)&255,cg=(clothes>>8)&255,cb=clothes&255;
   var er=((eyes||0x2b1a10)>>16)&255,eg=((eyes||0x2b1a10)>>8)&255,eb=(eyes||0x2b1a10)&255;
   for(var i=0;i<d.length;i+=4){
    var r=d[i],gg=d[i+1],b=d[i+2];
    var mx=Math.max(r,gg,b),mn=Math.min(r,gg,b),sat=mx?((mx-mn)/mx):0;
    var skinLike=r>110&&r>gg&&gg>b&&(r-b)>35&&(r-b)<130&&sat>.15&&sat<.55;
    if(skinLike){var lum=mx/255,f=.45;
     d[i]=r*(1-f)+Math.min(255,sr*(.55+lum*.7))*f;
     d[i+1]=gg*(1-f)+Math.min(255,sg*(.55+lum*.7))*f;
     d[i+2]=b*(1-f)+Math.min(255,sb*(.55+lum*.7))*f;continue}
    if(mx<20&&sat<.5){var f3=.45; /* pupils/iris: eye colour */
     d[i]=r*(1-f3)+er*f3;d[i+1]=gg*(1-f3)+eg*f3;d[i+2]=b*(1-f3)+eb*f3;continue}
    if(mx<38&&sat<.5){var f2=.5;
     d[i]=r*(1-f2)+hr*.55*f2;d[i+1]=gg*(1-f2)+hg*.55*f2;d[i+2]=b*(1-f2)+hb*.55*f2;continue}}
   g.putImageData(id,0,0);
  }catch(e){/* keep original texture */}
  tex.image=cv;tex.needsUpdate=true};
 img.src=imageURL(raw,raw.json.images[baseImg]);
 return tex}
function build(raw,look){
 var j=raw.json,root=new THREE.Group();
 var nodes=j.nodes.map(function(n){
  var o=n.skin!==undefined||n.mesh!==undefined?null:new THREE.Bone();
  if(!o)o=new THREE.Group();
  o.name=(n.name||"node").replace(/:/g,"_");
  if(n.matrix){var m=new THREE.Matrix4().fromArray(n.matrix);
   m.decompose(o.position,o.quaternion,o.scale)}
  else{if(n.translation)o.position.fromArray(n.translation);
   if(n.rotation)o.quaternion.fromArray(n.rotation);
   if(n.scale)o.scale.fromArray(n.scale)}
  return o});
 j.nodes.forEach(function(n,i){
  (n.children||[]).forEach(function(c){nodes[i].add(nodes[c])})});
 var sceneNodes=(j.scenes[j.scene||0]||{nodes:[]}).nodes;
 sceneNodes.forEach(function(i){root.add(nodes[i])});
 var bones={},mixer=null,actions={};
 j.nodes.forEach(function(n,i){
  if(n.mesh===undefined)return;
  var meshDef=j.meshes[n.mesh];
  meshDef.primitives.forEach(function(prim){
   if(raw._geo){var geo=raw._geo}else{
   var geo=new THREE.BufferGeometry();
   var names={POSITION:"position",NORMAL:"normal",TEXCOORD_0:"uv",
    JOINTS_0:"skinIndex",WEIGHTS_0:"skinWeight"};
   Object.keys(prim.attributes).forEach(function(k){
    if(!names[k])return;
    var a=accessor(raw,prim.attributes[k]);
    geo.setAttribute(names[k],
     new THREE.BufferAttribute(a.arr,a.item,a.normalized))});
   if(prim.indices!==undefined){
    var ia=accessor(raw,prim.indices);
    geo.setIndex(new THREE.BufferAttribute(ia.arr,1))}
   raw._geo=geo}
   var matDef=j.materials&&prim.material!==undefined?j.materials[prim.material]:null;
   var pbr=(matDef&&matDef.pbrMetallicRoughness)||{};
   var matKey=look.skin+'|'+look.hair+'|'+look.clothes+'|'+look.eyes;
   raw._mats=raw._mats||{};
   var mat=raw._mats[matKey];
   if(!mat){mat=new THREE.MeshStandardMaterial({roughness:pbr.roughnessFactor!==undefined?pbr.roughnessFactor:.72,
    metalness:pbr.metallicFactor||0,envMapIntensity:.45});raw._mats[matKey]=mat}
   var baseImg=0;
   if(pbr.baseColorTexture&&j.textures){
    var t=j.textures[pbr.baseColorTexture.index];
    if(t&&t.source!==undefined)baseImg=t.source}
   mat.map=variantTexture(raw,baseImg,look.skin,look.hair,look.clothes,look.eyes);
   mat.color.setHex(look.clothes||0xffffff).lerp(new THREE.Color(0xffffff),.84);
   mat.userData.baseImg=baseImg;
   var mesh;
   if(n.skin!==undefined){
    mesh=new THREE.SkinnedMesh(geo,mat);
    var skinDef=j.skins[n.skin];
    var joints=skinDef.joints.map(function(ji){return nodes[ji]});
    var ibm=[];
    if(skinDef.inverseBindMatrices!==undefined){
     var ia2=accessor(raw,skinDef.inverseBindMatrices);
     for(var q=0;q<joints.length;q++)
      ibm.push(new THREE.Matrix4().fromArray(ia2.arr,q*16))}
    mesh.add(nodes[skinDef.skeleton!==undefined?skinDef.skeleton:skinDef.joints[0]]);
    root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(joints,ibm.length?ibm:undefined));
    mesh.frustumCulled=true;mesh.geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.95,0),1.25);
   }else mesh=new THREE.Mesh(geo,mat);
   mesh.castShadow=true;mesh.receiveShadow=false;
   mesh.name="meshyMesh";
   nodes[i].add(mesh);
   root.userData.mesh=mesh;root.userData.material=mat;
  })});
 j.nodes.forEach(function(n,i){if(n.name)bones[n.name.replace(/:/g,"_")]=nodes[i]});
 var clips=raw._clips||{};
 if(!raw._clips)(j.animations||[]).forEach(function(anim){
  var tracks=[];
  anim.channels.forEach(function(ch){
   var s=anim.samplers[ch.sampler];
   var times=accessor(raw,s.input).arr;
   var vals=accessor(raw,s.output).arr;
   var nodeName=(j.nodes[ch.target.node].name||"").replace(/:/g,"_");
   var path=ch.target.path;
   var Track=path==="rotation"?THREE.QuaternionKeyframeTrack:
    THREE.VectorKeyframeTrack;
   var prop=path==="rotation"?"quaternion":path==="translation"?"position":"scale";
   tracks.push(new Track(nodeName+"."+prop,
    Float32Array.from(times),Float32Array.from(vals)))});
  if(tracks.length)clips[anim.name||"clip"]=new THREE.AnimationClip(anim.name||"clip",-1,tracks)});
 raw._clips=clips;
 mixer=new THREE.AnimationMixer(root);
 Object.keys(clips).forEach(function(nm){
  actions[nm]=mixer.clipAction(clips[nm])});
 root.userData.bones=bones;
 root.userData.mixer=mixer;root.userData.actions=actions;
 root.userData.raw=raw;
 return root}
var ALIAS={Idle:["Idle"],Walk:["Walk","Casual_Walk","Walking"],
 Run:["Running","Walk","Casual_Walk"],Wave:["Wave","Idle"],
 Yes:["Wave","Idle"],No:["Idle"]};
window.MeshyPeople={
 ready:{},loaded:0,total:4,builtCount:0,
 preload:function(){
  var self=this;
  Object.keys(FILES).forEach(function(nm){
   loadRaw(nm).then(function(){self.ready[nm]=true;self.loaded++})
    .catch(function(e){console.warn("[meshy-people]",nm,e&&e.message)})})},
 /* returns a Group immediately; the model swaps in when its GLB
    arrives (no placeholder body, no pasted face — empty until real) */
 makePerson:function(name,look,anim,sit,eager){
  var g=new THREE.Group();g.name="meshy-"+name;
  g.userData.modelName=name;g.userData.look=look;
  g.userData.current=null;g.userData.wantAnim=anim||"Idle";
  g.userData.sit=!!sit;
  g.userData.setAnim=function(want,speed){
   g.userData.wantAnim=want;
   var inner=g.userData.inner;if(!inner)return;
   var acts=inner.userData.actions||{};
   var names=ALIAS[want]||[want,"Idle"],next=null;
   for(var i=0;i<names.length;i++)if(acts[names[i]]){next=acts[names[i]];break}
   if(!next){var ks=Object.keys(acts);if(ks.length)next=acts[ks[0]]}
   if(!next||g.userData.current===next){
    if(next)next.timeScale=speed||1;return}
   if(g.userData.current)g.userData.current.fadeOut(.22);
   next.reset().fadeIn(.22).play();next.timeScale=speed||1;
   g.userData.current=next};
  g.userData.setLook=function(next){
   g.userData.look=next;
   var inner=g.userData.inner;
   if(inner&&inner.userData.material){
    inner.userData.material.map=variantTexture(inner.userData.raw,
     inner.userData.material.userData.baseImg||0,
     next.skin,next.hair,next.clothes,next.eyes);
    inner.userData.material.color.setHex(next.clothes||0xffffff).lerp(new THREE.Color(0xffffff),.84);
    inner.userData.material.needsUpdate=true}};
  g.userData.updatePerson=function(dt){
   if(!g.userData.inner&&!g.userData.building)g.userData.ensure();
   var inner=g.userData.inner;
   if(inner&&inner.userData.mixer)inner.userData.mixer.update(dt)};
  g.userData.ensure=function(){
   if(g.userData.inner||g.userData.building)return;
   if(!eager&&window.MeshyPeople.builtCount>=14)return;
   window.MeshyPeople.builtCount++;
   g.userData.building=true;
   loadRaw(name).then(function(raw){
   var inner=build(raw,g.userData.look);
   /* models are ~1.90m tall in bind pose; scale to a human 1.72m
      (grandma shorter) so doors/buildings read at true scale */
   var target=name==="grandma"?1.52:1.72;
   inner.scale.setScalar(target/1.90);
   if(g.userData.sit){inner.position.y=-.42;inner.rotation.x=.06}
   g.add(inner);g.userData.inner=inner;
   g.userData.bones=inner.userData.bones;
   g.userData.current=null;
   g.userData.setAnim(g.userData.wantAnim,1);
   }).catch(function(e){g.userData.building=false;
    console.warn("[meshy-people] failed",name,e&&e.message)})};
  if(eager)g.userData.ensure();
  return g}
};
window.MeshyPeople.preload();
})();
