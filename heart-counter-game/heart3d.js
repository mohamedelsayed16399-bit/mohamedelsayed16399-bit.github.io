/* عدّاد القلوب v11 — مدينة وشخصيات 3D حقيقية بمحرك Three.js (MIT).
   خامات PBR وHDRI من Poly Haven ومجسمات Kenney — كلها CC0 عبر ../shared3d/ (زر © أصول CC0).
   العمق يحسمه WebGL depth buffer، والمباني تصبح شفافة إذا وقفت الشخصية خلفها. */
(function(){
'use strict';
if(typeof THREE==='undefined')return;
var renderer;
try{
  renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
}catch(e){return;}
renderer.domElement.id='game3d';
renderer.domElement.style.cssText='position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none;z-index:0';
var cv2d=document.getElementById('game');
cv2d.parentNode.insertBefore(renderer.domElement,cv2d.nextSibling);
cv2d.style.opacity='0'; /* يبقى لاستقبال اللمس/العجلة فوق المشهد */
cv2d.style.zIndex='1';
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.12;

var scene=new THREE.Scene();
scene.fog=new THREE.Fog(0x9fd8f7,55,150);
if(window.Shared3D){Shared3D.env(scene,renderer,'day',0.55,false);Shared3D.credits();Shared3D.adaptive(renderer);}
var camera=new THREE.PerspectiveCamera(46,1,0.1,300);
var hemi=new THREE.HemisphereLight(0xcfeaff,0x6fae5e,0.95);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d8,1.55);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-30;sun.shadow.camera.right=30;
sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;
sun.shadow.camera.far=120;sun.shadow.bias=-0.0006;
scene.add(sun);scene.add(sun.target);

function X(x){return x-20;} function Z(y){return y-20;}
function mat(c,rough,metal){return new THREE.MeshStandardMaterial({color:new THREE.Color(c),roughness:rough==null?0.85:rough,metalness:metal||0});}
var PM={};
function pmat(name,color,rx,ry){ if(!window.Shared3D) return mat(color==null?0xffffff:color,0.95);
  var k=name+rx+'x'+ry+String(color&&color.getHexString?color.getHexString():color);
  if(!PM[k]) PM[k]=Shared3D.mat(name,color==null?0xffffff:color,rx,ry); return PM[k]; }
function tint(c,f){ return new THREE.Color(c).lerp(new THREE.Color(0xffffff),f); }
function decorM(name,x,y,z,scale,ry,parent){ if(!window.Shared3D) return;
  Shared3D.model(name,function(g){g.position.set(x,y||0,z);g.scale.set(scale,scale,scale);g.rotation.y=ry||0;(parent||scene).add(g);}); }
function box(w,h,d,c,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='object'?c:mat(c));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function cyl(rt,rb,h,c,x,y,z,parent,seg){
  var m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||18),typeof c==='object'?c:mat(c));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function sph(r,c,x,y,z,parent){
  var m=new THREE.Mesh(new THREE.SphereGeometry(r,22,16),typeof c==='object'?c:mat(c,0.7));
  m.position.set(x||0,y||0,z||0);m.castShadow=true;m.receiveShadow=true;
  (parent||scene).add(m);return m;
}
function canvasTex(w,h,draw){
  var c=document.createElement('canvas');c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}

/* ---------- الأرض: خامة واحدة مرسومة بخريطة المدينة + أحياء محيطة ---------- */
var groundTex=canvasTex(1024,1024,function(g,W,H){
  var s=W/120; /* العالم المرئي 120 وحدة: المدينة 40 + أحياء حولها */
  function px(x){return (x+40)*s;} function py(y){return (y+40)*s;}
  g.fillStyle='#74bd63';g.fillRect(0,0,W,H);
  /* شبكة أحياء محيطة */
  for(var i=0;i<120;i+=4)for(var j=0;j<120;j+=4){
    g.fillStyle=((i+j)/4)%2?'#7cc46a':'#6fb45c';
    g.fillRect(i*s,j*s,4*s,4*s);
  }
  g.fillStyle='#d9c49a';
  for(var r=-40;r<=80;r+=10){g.fillRect(px(r),0,1.6*s,H);g.fillRect(0,py(r),W,1.6*s);}
  /* بلاطات المدينة الأصلية */
  for(var x=0;x<40;x++)for(var y=0;y<40;y++){
    var dc=Math.hypot(x+.5-20,y+.5-20),col;
    if(dc<4.6)col=(x+y)%2?'#f2d8b3':'#eac79b';
    else if((x>=19&&x<=20)||(y>=19&&y<=20))col=(x+y)%2?'#f6e3bb':'#eed3a1';
    else if(x>=13&&x<=27&&y>=13&&y<=27)col=(x+y)%2?'#79c96f':'#6dbd63';
    else if(x>=27&&y<=11)col=(x+y)%2?'#f7e7c3':'#f1d9a8';
    else col=(x+y)%2?'#8fd07e':'#82c473';
    g.fillStyle=col;g.fillRect(px(x),py(y),s+1,s+1);
  }
  /* أرصفة حول الطرق */
  g.fillStyle='rgba(255,255,255,.5)';
  for(var k=0;k<40;k+=2){g.fillRect(px(19.85),py(k),0.3*s,1.1*s);g.fillRect(px(k),py(19.85),1.1*s,0.3*s);}
});
var ground=new THREE.Mesh(new THREE.PlaneGeometry(120,120),
  new THREE.MeshStandardMaterial({map:groundTex,roughness:1}));
ground.rotation.x=-Math.PI/2;ground.position.y=-0.02;ground.receiveShadow=true;scene.add(ground);
(function(){
  function flat(w,d,material,x,y,z){var m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);
    m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;}
  [[-4.1,-4.1],[4.1,-4.1],[-4.1,4.1],[4.1,4.1]].forEach(function(q){
    flat(5.8,5.8,pmat('grass',0xffffff,7,7),q[0],0.008,q[1]);});
  flat(2,40,pmat('asphalt',0xffffff,1,16),0,0.014,0);
  flat(40,2,pmat('asphalt',0xffffff,16,1),0,0.015,0);
  [-1.3,1.3].forEach(function(o){
    flat(0.55,40,pmat('pavement',0xffffff,0.4,14),o,0.017,0);
    flat(40,0.55,pmat('pavement',0xffffff,14,0.4),0,0.018,o);});
  var plaza=new THREE.Mesh(new THREE.CircleGeometry(4.6,40),pmat('cobble',0xf6e7c8,6,6));
  plaza.rotation.x=-Math.PI/2;plaza.position.y=0.022;plaza.receiveShadow=true;scene.add(plaza);
})();

/* ---------- واجهة مبنى بخامة مرسومة: نوافذ وباب ولافتة ---------- */
function facadeTex(b){
  return canvasTex(512,512,function(g,W,H){
    g.fillStyle=b.wall;g.fillRect(0,0,W,H);
    g.fillStyle='rgba(255,255,255,.25)';g.fillRect(0,0,W,26);
    g.fillStyle='rgba(0,0,0,.10)';g.fillRect(0,H-40,W,40);
    var cols=Math.max(2,Math.round(b.w)),rows=b.h>3?2:2;
    for(var r=0;r<rows;r++)for(var c=0;c<cols;c++){
      if(r===rows-1&&c===Math.floor(cols/2))continue; /* مكان الباب */
      var wx=34+c*(W-68)/cols,wy=52+r*150,ww=(W-68)/cols-30,wh=104;
      g.fillStyle='#ffffff';g.fillRect(wx-5,wy-5,ww+10,wh+10);
      var grad=g.createLinearGradient(wx,wy,wx+ww,wy+wh);
      grad.addColorStop(0,'#dff4ff');grad.addColorStop(.55,'#9fd4f2');grad.addColorStop(1,'#6fb6dd');
      g.fillStyle=grad;g.fillRect(wx,wy,ww,wh);
      g.fillStyle='rgba(255,255,255,.75)';
      g.beginPath();g.moveTo(wx+8,wy+wh-8);g.lineTo(wx+ww*.55,wy+8);g.lineTo(wx+ww*.8,wy+8);g.lineTo(wx+ww*.32,wy+wh-8);g.fill();
      g.fillStyle='#ffffff';g.fillRect(wx+ww/2-3,wy,6,wh);g.fillRect(wx,wy+wh/2-3,ww,6);
      g.fillStyle='#ff8fab';
      for(var f=0;f<4;f++){g.beginPath();g.arc(wx+10+f*(ww-20)/3,wy+wh+16,7,0,7);g.fill();}
      g.fillStyle='#7a4a2b';g.fillRect(wx-2,wy+wh+20,ww+4,12);
    }
    /* باب */
    var dw=92,dh=168,dx=W/2-dw/2,dy=H-dh;
    g.fillStyle='#ffffff';g.fillRect(dx-8,dy-8,dw+16,dh+8);
    g.fillStyle=b.roof;g.fillRect(dx,dy,dw,dh);
    g.fillStyle='rgba(255,255,255,.28)';g.fillRect(dx+10,dy+12,dw-20,58);
    g.fillStyle='#ffd166';g.beginPath();g.arc(dx+dw-16,dy+dh/2+14,8,0,7);g.fill();
    /* لافتة */
    g.fillStyle='#ffffff';
    var tw=300;g.beginPath();
    if(g.roundRect)g.roundRect(W/2-tw/2,8,tw,58,29);else g.rect(W/2-tw/2,8,tw,58);
    g.fill();g.strokeStyle=b.roof;g.lineWidth=7;g.stroke();
    g.fillStyle='#26324a';g.font='900 40px "Noto Sans Arabic",Tahoma';
    g.textAlign='center';g.textBaseline='middle';g.fillText(b.sign,W/2,39);
  });
}
var buildingMeshes=[];
function makeBuilding(b,decorative){
  var grp=new THREE.Group();
  var h=b.h*1.75,w=b.w,d=b.d;
  var sideMat=decorative?mat(b.wall,0.95)
    :new THREE.MeshStandardMaterial({map:facadeTex(b),roughness:0.9,transparent:true});
  if(decorative)sideMat.transparent=true;
  var plainMat=pmat('plaster',tint(b.wall,0.35),2,2).clone();plainMat.transparent=true;
  var roofMat=pmat('roof',tint(b.roof,0.45),3,3).clone();roofMat.transparent=true;
  var body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    [sideMat,plainMat,roofMat,plainMat,sideMat,plainMat]);
  body.position.y=h/2;body.castShadow=!decorative;body.receiveShadow=true;grp.add(body);
  /* سطح مائل */
  var roof=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*0.64,h*0.27,4),roofMat);
  roof.position.y=h+h*0.135;roof.rotation.y=Math.PI/4;
  roof.scale.set(w/Math.max(w,d),1,d/Math.max(w,d));
  roof.castShadow=!decorative;grp.add(roof);
  var aw=null;
  if(!decorative){
    aw=box(w*0.42,0.09,0.85,mat(b.roof,0.7),0,h*0.34,d/2+0.42,grp);
    aw.rotation.x=0.38;aw.material.transparent=true;
    box(w*0.34,0.12,0.7,mat('#e8dcc4'),0,0.06,d/2+0.35,grp);
    box(0.42,0.9,0.42,mat('#b08968'),w*0.3,h+h*0.18,-d*0.22,grp);
  }
  grp.position.set(X(b.x+b.w/2),0,Z(b.y+b.d/2));
  scene.add(grp);
  var rec={grp:grp,b:b,mats:aw?[sideMat,plainMat,roofMat,aw.material]:[sideMat,plainMat,roofMat],decorative:!!decorative};
  buildingMeshes.push(rec);return rec;
}
BUILDINGS.forEach(function(b){makeBuilding(b,false);});
/* أحياء محيطة: مدينة أكبر بكثير حول منطقة اللعب */
(function(){
  var walls=['#ffe3c2','#ffd6e7','#d7f0ff','#e6ffd9','#fff3b0','#f3d9ff','#ffe0d6'];
  var roofs=['#e76f51','#2a9d8f','#7b5cff','#c9184a','#457b9d','#fb8500','#588157'];
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  var placed=0,rects=[];
  for(var i=0;i<900&&placed<90;i++){
    /* داخل أرض المدينة بالكامل مع طرق طرفية سالكة حول الأحياء، فلا مبنى
       يخرج عن الأرض ولا يسدّ حافة المدينة؛ والمشي حر بينها كلها. */
    var w=4+rnd()*4,d=4+rnd()*3.5,h=2.2+rnd()*3.4;
    var x=-36+rnd()*(112-w),y=-36+rnd()*(112-d);
    if(x+w>-4&&x<44&&y+d>-4&&y<44)continue; /* خارج منطقة اللعب الأساسية */
    var overlap=false;
    for(var j=0;j<rects.length;j++){var r=rects[j];
      if(x<r.x+r.w+1.6&&x+w+1.6>r.x&&y<r.y+r.d+1.6&&y+d+1.6>r.y){overlap=true;break;}}
    if(overlap)continue; /* ممرات سالكة بين المباني، لا جيوب مغلقة */
    rects.push({x:x,y:y,w:w,d:d});
    makeBuilding({x:x,y:y,w:w,d:d,h:h,wall:walls[placed%walls.length],
      roof:roofs[placed%roofs.length],sign:'حي النور'},true);
    placed++;
  }
})();

/* ---------- طبيعة وديكور ---------- */
var treeKinds=['pine','tree','palm','tree'],treeN=0;
function makeTree(x,y,s){
  var g=new THREE.Group();
  if(window.Shared3D){decorM(treeKinds[treeN++%treeKinds.length],0,0,0,2.3,(x*7+y*13)%6.28,g);
    g.position.set(X(x),0,Z(y));g.scale.setScalar(s);scene.add(g);return g;}
  cyl(0.14*s,0.2*s,1.1*s,mat('#8a5a33',1),0,0.55*s,0,g,10);
  sph(0.78*s,mat('#3f9e4d',0.95),0,1.65*s,0,g);
  sph(0.68*s,mat('#4cb25c',0.95),0.55*s,1.35*s,0.25*s,g);
  sph(0.6*s,mat('#358544',0.95),-0.55*s,1.45*s,-0.2*s,g);
  for(var i=0;i<5;i++)sph(0.09*s,mat('#ff8fab',0.6),
    Math.sin(i*2.4)*0.8*s,(1.5+((i*37)%40)/60)*s,Math.cos(i*2.4)*0.8*s,g);
  g.position.set(X(x),0,Z(y));scene.add(g);return g;
}
TREES.forEach(function(t){makeTree(t.x,t.y,t.s*0.82);});
for(var ti=0;ti<34;ti++){
  var tx=-34+((ti*53)%108),ty=-34+((ti*89)%108);
  if(tx>-3&&tx<43&&ty>-3&&ty<43)continue;
  makeTree(tx,ty,1+((ti*29)%50)/45);
}
var lampHeads=[];
LAMPS.forEach(function(l){
  var g=new THREE.Group();
  cyl(0.06,0.09,2.3,mat('#45546e',0.6,0.4),0,1.15,0,g,10);
  var head=sph(0.21,new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffd98a,emissiveIntensity:0.15,roughness:0.4}),0,2.42,0,g);
  lampHeads.push(head.material);
  g.position.set(X(l.x),0,Z(l.y));scene.add(g);
});
BENCHES.forEach(function(bn){
  var g=new THREE.Group();
  box(1.5,0.1,0.45,pmat('wood',0xe0b98c,1,1),0,0.45,0,g);
  box(1.5,0.42,0.09,pmat('wood',0xe0b98c,1,1),0,0.78,-0.2,g);
  box(0.1,0.45,0.4,mat('#5d3d22'),-0.62,0.22,0,g);
  box(0.1,0.45,0.4,mat('#5d3d22'),0.62,0.22,0,g);
  g.position.set(X(bn.x),0,Z(bn.y));g.rotation.y=(bn.x+bn.y)%3;scene.add(g);
});
STALLS.forEach(function(st){
  var g=new THREE.Group();
  box(1.9,0.95,0.95,pmat('wood',0xe0b98c,1,1),0,0.48,0,g);
  box(2.05,0.1,1.1,mat('#c98d5e',0.9),0,1.0,0,g);
  [-0.95,0.95].forEach(function(dx){cyl(0.045,0.045,1.5,mat('#6d4c2f'),dx,1.55,0.4,g,8);});
  for(var i=0;i<6;i++){
    var seg=box(0.36,0.06,1.25,mat(i%2?'#ffffff':st.c,0.8),-0.9+i*0.36,2.32,0.1,g);
    seg.rotation.x=0.3;
  }
  for(var k=0;k<6;k++)sph(0.15,mat(['#ff5d8f','#ffd166','#7bd88a'][k%3],0.55),-0.7+k*0.28,1.18,0.15,g);
  g.position.set(X(st.x),0,Z(st.y));scene.add(g);
});
var balloons=[];
BALLOONS.forEach(function(bl){
  var g=new THREE.Group();
  var b=sph(0.34,mat(bl.c,0.35),0,2.5,0,g);b.scale.y=1.18;
  cyl(0.012,0.012,2.1,mat('#45546e'),0,1.15,0,g,5);
  g.position.set(X(bl.x),0,Z(bl.y));scene.add(g);
  balloons.push({g:g,ph:bl.x+bl.y});
});
/* نافورة */
var fountainWater,fountainSpray=[];
(function(){
  var g=new THREE.Group();
  cyl(2.35,2.55,0.55,pmat('pavement',0xe8eef6,2,2),0,0.28,0,g,28);
  fountainWater=cyl(2.1,2.1,0.16,new THREE.MeshStandardMaterial({color:0x3fa7d6,roughness:0.15,metalness:0.1,transparent:true,opacity:0.9}),0,0.58,0,g,28);
  cyl(0.22,0.3,1.5,pmat('pavement',0xe8eef6,2,2),0,1.15,0,g,16);
  cyl(0.85,0.6,0.28,mat('#aebdd2',0.7),0,1.95,0,g,22);
  for(var i=0;i<26;i++){
    var drop=sph(0.055,new THREE.MeshStandardMaterial({color:0xbfeaff,roughness:0.1,transparent:true,opacity:0.85}),0,2.4,0,g);
    fountainSpray.push({m:drop,a:i/26*Math.PI*2,ph:(i%7)/7});
  }
  g.position.set(0,0,0);scene.add(g);
})();
/* زهور */
FLOWERS.forEach(function(f){
  sph(0.1,mat(f.c,0.6),X(f.x),0.16,Z(f.y),scene);
  cyl(0.02,0.02,0.18,mat('#2e7d32'),X(f.x),0.07,Z(f.y),scene,5);
});

/* ديكور Kenney CC0: أحواض وشجيرات حول النافورة وبيوت وسيارات في الأحياء */
(function(){
  for(var q=0;q<8;q++){var qa=q/8*Math.PI*2+0.39;
    decorM('planter',Math.cos(qa)*5.7,0,Math.sin(qa)*5.7,3.0,qa);
    decorM(q%2?'bush':'flower',Math.cos(qa+0.2)*7.6,0,Math.sin(qa+0.2)*7.6,q%2?2.4:2.0,qa);}
  decorM('house-a',-27,0,-25,7,0.6);decorM('house-b',27,0,-24,6.4,-0.5);
  decorM('house-c',-26,0,26,7,2.6);decorM('building-a',28,0,25,6,3.4);
  decorM('sedan',2.8,0,-27,1.42,0);decorM('taxi',-2.8,0,27,1.42,Math.PI);
  decorM('suv',27,0,2.8,1.42,Math.PI/2);
  /* تصادم بيوت/مبنى الأحياء المزخرفة نفسها (مراكزها بإحداثيات اللعب) */
  [[-7,-5],[47,-4],[-6,46],[48,45]].forEach(function(c){
    buildingMeshes.push({grp:null,b:{x:c[0]-3,y:c[1]-3,w:6,d:6},mats:[],decorative:true});});
})();
/* ---------- شخصية 3D مفصلة متحركة ---------- */
function textSprite(draw,w,h,scaleX,scaleY){
  var tex=canvasTex(w,h,draw);
  var sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false,transparent:true}));
  sp.scale.set(scaleX,scaleY,1);sp.renderOrder=99;return sp;
}
function counterSprite(){
  return textSprite(function(){},256,128,1.55,0.78);
}
function paintCounter(sp,count,gold){
  var c=sp.material.map.image,g=c.getContext('2d');
  g.clearRect(0,0,256,128);
  g.fillStyle='rgba(38,50,74,.25)';
  g.beginPath();if(g.roundRect)g.roundRect(28,22,204,72,36);else g.rect(28,22,204,72);g.fill();
  var grad=g.createLinearGradient(0,14,0,86);
  grad.addColorStop(0,'#ffffff');grad.addColorStop(1,gold?'#ffe9a3':'#ffd6e7');
  g.fillStyle=grad;
  g.beginPath();if(g.roundRect)g.roundRect(24,14,204,72,36);else g.rect(24,14,204,72);g.fill();
  g.strokeStyle=gold?'#ffb703':'#ff5d8f';g.lineWidth=7;g.stroke();
  g.beginPath();g.moveTo(112,84);g.lineTo(140,84);g.lineTo(126,108);g.closePath();
  g.fillStyle=gold?'#ffe9a3':'#ffd6e7';g.fill();g.stroke();
  /* قلب */
  g.save();g.translate(72,52);g.scale(2.6,2.6);g.fillStyle=gold?'#ffb703':'#ff3b6b';
  g.beginPath();g.moveTo(0,5);g.bezierCurveTo(-8,-3,-4,-9,0,-5);g.bezierCurveTo(4,-9,8,-3,0,5);g.fill();g.restore();
  g.fillStyle='#26324a';g.font='900 46px "Noto Sans Arabic",Tahoma';
  g.textAlign='left';g.textBaseline='middle';g.fillText(String(count),104,52);
  sp.material.map.needsUpdate=true;
}
function nameSprite(name,color){
  return textSprite(function(g,W,H){
    g.font='900 44px "Noto Sans Arabic",Tahoma';g.textAlign='center';g.textBaseline='middle';
    g.lineWidth=9;g.strokeStyle='rgba(255,255,255,.92)';
    g.strokeText(name,W/2,H/2);g.fillStyle=color;g.fillText(name,W/2,H/2);
  },384,96,1.9,0.48);
}
function makeCharacter(o){
  var root=new THREE.Group();
  var s=o.small?0.74:1;
  var skin=mat(o.skin,0.65),shirt=mat(o.shirt,0.8),pants=mat(o.pants||'#3d5a80',0.85),hairM=mat(o.hair,0.9);
  /* أرجل بمفصل ورك */
  function leg(side){
    var hip=new THREE.Group();hip.position.set(0.16*side,0.92,0);root.add(hip);
    var th=cyl(0.13,0.11,0.52,pants,0,-0.26,0,hip,12);
    var shin=new THREE.Group();shin.position.y=-0.52;hip.add(shin);
    cyl(0.1,0.085,0.42,pants,0,-0.2,0,shin,12);
    var shoe=box(0.19,0.11,0.34,mat('#26324a',0.6),0,-0.42,0.06,shin);
    return{hip:hip,shin:shin};
  }
  var legL=leg(-1),legR=leg(1);
  /* جذع */
  var torso=new THREE.Group();torso.position.y=0.92;root.add(torso);
  var chest=cyl(0.30,0.24,0.62,shirt,0,0.32,0,torso,18);chest.scale.z=0.78;
  var belly=sph(0.27,shirt,0,0.1,0,torso);belly.scale.set(1,0.75,0.8);
  var collar=cyl(0.17,0.24,0.12,mat('#ffffff',0.8),0,0.64,0,torso,16);
  if(o.pattern==='stripe'){
    [0.24,0.42].forEach(function(y){var b=cyl(0.315,0.29,0.09,mat('#ffffff',0.8),0,y,0,torso,18);b.scale.z=0.79;});
  }
  if(o.hero){
    var heart=sph(0.11,mat('#ffffff',0.5),0,0.38,0.24,torso);heart.scale.set(1,1.15,0.45);
  }
  if(o.acc==='apron'){
    var ap=box(0.42,0.5,0.05,mat('#ffffff',0.85),0,0.28,0.22,torso);
  }
  if(o.acc==='scarf'){
    var sc=cyl(0.21,0.23,0.16,mat('#ffd166',0.85),0,0.62,0,torso,16);
    box(0.16,0.42,0.05,mat('#ffd166',0.85),0.14,0.34,0.22,torso);
  }
  /* أذرع بمفصل كتف وكوع ويد */
  function arm(side){
    var sh=new THREE.Group();sh.position.set(0.34*side,0.56,0);torso.add(sh);
    sh.rotation.z=side*0.14;
    cyl(0.105,0.09,0.4,shirt,0,-0.2,0,sh,12);
    var el=new THREE.Group();el.position.y=-0.4;sh.add(el);
    cyl(0.08,0.07,0.36,skin,0,-0.17,0,el,12);
    sph(0.095,skin,0,-0.4,0,el);
    return{sh:sh,el:el};
  }
  var armL=arm(-1),armR=arm(1);
  /* رأس */
  var headG=new THREE.Group();headG.position.y=0.72;torso.add(headG);
  cyl(0.1,0.12,0.16,skin,0,0.02,0,headG,12);
  var head=sph(0.335,skin,0,0.36,0,headG);head.scale.set(0.94,1.05,0.98);
  /* شعر: قبة + جوانب */
  var hairTop=sph(0.355,hairM,0,0.54,-0.06,headG);hairTop.scale.set(0.98,0.6,1);
  var faceCut=sph(0.325,skin,0,0.33,0.045,headG);faceCut.scale.set(0.9,1,0.95);
  if(o.longHair){
    box(0.56,0.72,0.16,hairM,0,0.05,-0.27,headG);
    box(0.13,0.55,0.3,hairM,-0.31,0.12,0,headG);
    box(0.13,0.55,0.3,hairM,0.31,0.12,0,headG);
  }
  /* وجه: عيون وحواجب وأنف وفم وخدود */
  [-1,1].forEach(function(side){
    var eye=sph(0.045,mat('#26324a',0.35),0.125*side,0.4,0.3,headG);
    sph(0.016,mat('#ffffff',0.3),0.135*side,0.42,0.34,headG);
    var brow=box(0.13,0.028,0.03,hairM,0.125*side,0.52,0.31,headG);
    brow.rotation.z=side*(o.mood==='serious'?-0.35:0.12);
    var cheek=sph(0.06,new THREE.MeshStandardMaterial({color:0xff8fab,roughness:0.8,transparent:true,opacity:o.blush?0.75:0.35}),
      0.2*side,0.27,0.27,headG);cheek.scale.set(1,0.65,0.4);
  });
  var nose=sph(0.045,skin,0,0.32,0.34,headG);nose.scale.set(0.8,1.15,0.8);
  var mouth=new THREE.Mesh(new THREE.TorusGeometry(0.085,0.018,8,18,Math.PI),mat('#8a4b3a',0.6));
  mouth.position.set(0,0.22,0.31);mouth.rotation.z=Math.PI;headG.add(mouth);
  /* إكسسوارات */
  if(o.acc==='cap'){
    var cap=sph(0.36,mat(o.hero?'#ff3b6b':'#2a9d8f',0.75),0,0.6,0,headG);cap.scale.set(1,0.55,1);
    box(0.34,0.045,0.3,mat(o.hero?'#c9184a':'#1f7a6d',0.75),0,0.58,0.42,headG);
  }
  if(o.acc==='hat'){
    cyl(0.46,0.46,0.045,mat('#e9c46a',0.9),0,0.56,0,headG,22);
    cyl(0.27,0.3,0.24,mat('#e9c46a',0.9),0,0.68,0,headG,20);
  }
  if(o.acc==='glasses'){
    [-1,1].forEach(function(side){
      var ring=new THREE.Mesh(new THREE.TorusGeometry(0.105,0.016,8,24),mat('#26324a',0.4,0.3));
      ring.position.set(0.125*side,0.4,0.33);headG.add(ring);
    });
    box(0.09,0.025,0.025,mat('#26324a'),0,0.42,0.33,headG);
  }
  if(o.acc==='flower'||o.ribbon){
    var fg=new THREE.Group();fg.position.set(0.27,0.62,0.18);headG.add(fg);
    for(var i=0;i<5;i++)sph(0.055,mat(o.ribbon?'#ffd60a':'#4cc9f0',0.6),
      Math.cos(i*1.257)*0.075,Math.sin(i*1.257)*0.075,0,fg);
    sph(0.045,mat('#ffffff',0.6),0,0,0.03,fg);
  }
  if(o.acc==='bow'){
    [-1,1].forEach(function(side){
      var wing=sph(0.11,mat('#ff5d8f',0.7),0.13*side,0.68,0.12,headG);
      wing.scale.set(1.35,0.65,0.5);wing.rotation.z=side*0.5;
    });
    sph(0.06,mat('#c9184a',0.7),0,0.68,0.14,headG);
  }
  if(o.acc==='earrings'){
    [-1,1].forEach(function(side){sph(0.04,mat('#ffd166',0.3,0.7),0.33*side,0.24,0.05,headG);});
  }
  if(o.acc==='oud'){
    var oud=new THREE.Group();oud.position.set(0.42,0.18,0.28);oud.rotation.z=-0.6;torso.add(oud);
    var bodyO=sph(0.24,mat('#a9713f',0.75),0,0,0,oud);bodyO.scale.set(1,1.25,0.5);
    box(0.07,0.55,0.05,mat('#6d4c2f',0.8),0,0.45,0,oud);
  }
  root.scale.setScalar(s*1.28);
  scene.add(root);
  var counter=counterSprite();counter.position.y=2.62*s;root.add(counter);
  var name=nameSprite(o.name,o.hero?'#c9184a':'#26324a');
  name.position.y=-0.18;root.add(name);
  return{root:root,torso:torso,head:headG,legL:legL,legR:legR,armL:armL,armR:armR,
         counter:counter,lastCount:null,lastGold:null,face:0,s:s};
}
var hero3d=makeCharacter({name:'سامي (أنت)',shirt:'#ff5d8f',hair:'#26324a',skin:'#ffd9b3',
  pants:'#2b50aa',hero:true,pattern:'hearts',acc:'cap',mood:'grin',blush:true});
var npc3d={};
Object.keys(NPCS).forEach(function(id){
  var n=NPCS[id],st=NPC_STYLE[id]||{};
  npc3d[id]=makeCharacter({name:n.name,shirt:n.shirt,hair:n.hair,skin:n.skin,small:n.small,
    pants:st.pants,acc:st.acc,pattern:st.pattern,mood:st.mood,blush:n.blush,
    longHair:['reem','layla','salma','mona','mom'].indexOf(id)>=0,ribbon:id==='reem'});
});
function poseCharacter(c,rt,t,animKind,animP){
  c.root.position.set(X(rt.x),0,Z(rt.y));
  var moving=!!rt.moving;
  var ph=rt.walk*7.5;
  var swing=moving?Math.sin(ph)*0.75:0;
  c.legL.hip.rotation.x=swing;c.legR.hip.rotation.x=-swing;
  c.legL.shin.rotation.x=moving?Math.max(0,-Math.cos(ph))*0.9:0.04;
  c.legR.shin.rotation.x=moving?Math.max(0,Math.cos(ph))*0.9:0.04;
  c.armL.sh.rotation.x=-swing*0.85;c.armR.sh.rotation.x=swing*0.85;
  c.armL.el.rotation.x=-0.25-Math.max(0,swing)*0.4;
  c.armR.el.rotation.x=-0.25-Math.max(0,-swing)*0.4;
  var bob=moving?Math.abs(Math.sin(ph))*0.07:Math.sin(t*2+rt.x)*0.018;
  if(animKind&&animP>0&&animP<1){
    if(animKind==='jump')bob+=Math.sin(animP*Math.PI)*0.42;
    else if(animKind==='dance'){bob+=Math.abs(Math.sin(animP*Math.PI*4))*0.14;
      c.armL.sh.rotation.z=2.4;c.armR.sh.rotation.z=-2.4;}
    else if(animKind==='wave'){c.armR.sh.rotation.z=-2.75+Math.sin(animP*Math.PI*6)*0.4;}
    else if(animKind==='spin')c.root.rotation.y+=0; /* الدوران أدناه */
    else if(animKind==='bow')c.torso.rotation.x=Math.sin(animP*Math.PI)*0.5;
  }
  if(animKind!=='dance'){c.armL.sh.rotation.z=0.14;}
  if(animKind!=='wave'&&animKind!=='dance')c.armR.sh.rotation.z=-0.14;
  if(animKind!=='bow')c.torso.rotation.x=moving?0.07:0;
  c.root.position.y=bob;
  c.torso.rotation.y=moving?Math.sin(ph)*0.1:Math.sin(t*0.8+rt.y)*0.05;
  c.head.rotation.y=Math.sin(t*0.6+rt.x*1.7)*0.14;
  /* اتجاه الوجه نحو الحركة أو نحو سامي عند القرب */
  var targetFace=c.face;
  if(moving&&rt.tx!=null&&Math.hypot(rt.tx-rt.x,rt.ty-rt.y)>0.1)
    targetFace=Math.atan2(rt.tx-rt.x,rt.ty-rt.y);
  else if(rt.dir)targetFace=rt.dir>0?0.65:-0.65;
  if(animKind==='spin'&&animP>0&&animP<1)targetFace+=animP*Math.PI*2;
  var diff=((targetFace-c.face+Math.PI*3)%(Math.PI*2))-Math.PI;
  c.face+=diff*0.16;
  c.root.rotation.y=c.face;
}
function syncCounter(c,count,gold){
  if(c.lastCount!==count||c.lastGold!==!!gold){
    paintCounter(c.counter,count,gold);c.lastCount=count;c.lastGold=!!gold;
  }
  c.counter.position.y=2.62*c.s+Math.sin(performance.now()/420)*0.05;
}

/* علامة الهدف */
var marker=new THREE.Group();
var markerRing=new THREE.Mesh(new THREE.TorusGeometry(0.62,0.07,10,36),
  new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.55,roughness:0.4}));
markerRing.rotation.x=Math.PI/2;markerRing.position.y=0.08;marker.add(markerRing);
var markerCone=new THREE.Mesh(new THREE.ConeGeometry(0.34,0.85,20),
  new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.5,roughness:0.4}));
markerCone.rotation.x=Math.PI;markerCone.castShadow=true;marker.add(markerCone);
scene.add(marker);
/* أدلة مرئية */
var clueMeshes={};
Object.keys(CLUES).forEach(function(id){
  var c=CLUES[id],g=new THREE.Group();
  var gem=new THREE.Mesh(new THREE.OctahedronGeometry(0.3),
    new THREE.MeshStandardMaterial({color:0xffd166,emissive:0xcc8500,emissiveIntensity:0.7,roughness:0.25,metalness:0.3}));
  gem.castShadow=true;g.add(gem);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.5,0.045,8,30),
    new THREE.MeshStandardMaterial({color:0xffb703,emissive:0xcc8500,emissiveIntensity:0.5}));
  ring.rotation.x=Math.PI/2;ring.position.y=-0.55;g.add(ring);
  g.position.set(X(c.x),0.85,Z(c.y));scene.add(g);
  clueMeshes[id]={g:g,gem:gem};
});
/* قلوب متطايرة */
var heartParticles=[];
function heartMesh(){
  var shape=new THREE.Shape();
  shape.moveTo(0,0.22);
  shape.bezierCurveTo(-0.34,0.02,-0.2,-0.3,0,-0.12);
  shape.bezierCurveTo(0.2,-0.3,0.34,0.02,0,0.22);
  var geo=new THREE.ExtrudeGeometry(shape,{depth:0.09,bevelEnabled:true,bevelSize:0.03,bevelThickness:0.03});
  var m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0xff3b6b,roughness:0.35,
    emissive:0x8f0f36,emissiveIntensity:0.35,transparent:true}));
  m.castShadow=true;scene.add(m);return m;
}
for(var hp=0;hp<36;hp++){var hm=heartMesh();hm.visible=false;heartParticles.push(hm);}

function skyForHour(){
  var h=S.hour,w=weatherForDay(S.day).id;
  if(h>=20)return{sky:0x232c52,fog:0x2b3a67,sun:0xbfd0ff,sunI:0.55,hemi:0.5};
  if(w==='rain'&&h<17)return{sky:0x8fa9c4,fog:0xa9bfd4,sun:0xdfe9f5,sunI:0.8,hemi:0.75};
  if(h<9)return{sky:0xaee3ff,fog:0xcfeaf7,sun:0xffe0b3,sunI:1.35,hemi:0.9};
  if(h<16.5)return{sky:0x7ec8f7,fog:0xbfe6fa,sun:0xfff2d8,sunI:1.55,hemi:0.95};
  if(h<18.5)return{sky:0xffc79a,fog:0xffdcc0,sun:0xffb37e,sunI:1.25,hemi:0.85};
  return{sky:0xff9e7e,fog:0xffc4a3,sun:0xff8c69,sunI:1.0,hemi:0.7};
}
function resize3d(){
  var w=window.innerWidth,h=window.innerHeight;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
  renderer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize3d);resize3d();

var lastTarget=null;
function targetPos(){
  try{
    if(!S.playing)return null;
    var pos=null;
    if(!S.freeRoam){var st=currentStep();if(st)pos=stepTargetPos(st);}
    if(!pos){var pt=currentPostTask();if(pt)pos=postTargetPos(pt);}
    if(!pos){var et=currentEpiTask();if(et)pos=epiTargetPos(et);}
    if(!pos)pos=escortTargetPos()||chainTargetPos()||starTargetPos()||gentleTargetPos();
    return pos;
  }catch(e){return null;}
}

var frameEMA=16,lastFrameT=0,qualityDropped=false;
function render3d(t){
  var nowMs=performance.now();
  if(lastFrameT){frameEMA=frameEMA*0.92+(nowMs-lastFrameT)*0.08;
    if(!qualityDropped&&frameEMA>55&&t>4){qualityDropped=true;
      renderer.shadowMap.enabled=false;renderer.setPixelRatio(1);
      scene.traverse(function(o){if(o.material)o.material.needsUpdate=true;});}}
  lastFrameT=nowMs;
  var sk=skyForHour();
  scene.background=new THREE.Color(sk.sky);
  scene.fog.color.setHex(sk.fog);
  sun.color.setHex(sk.sun);sun.intensity=sk.sunI;hemi.intensity=sk.hemi;
  var night=S.hour>=17||S.hour<8;
  lampHeads.forEach(function(m){m.emissiveIntensity=night?1.6:0.15;});

  /* كاميرا تملأ الشاشة وتتبع سامي */
  var camDist=23/Math.max(0.62,Math.min(1.65,cam.zoom));
  if(window.innerHeight>window.innerWidth)camDist*=1.05;
  var tx=X(cam.x),tz=Z(cam.y);
  var shake=camShake>0?(Math.random()-0.5)*camShake*0.03:0;
  camera.position.set(tx+camDist*0.62+shake,camDist*0.78,tz+camDist*0.62);
  camera.lookAt(tx,0.7,tz);
  sun.position.set(tx+26,34,tz+14);sun.target.position.set(tx,0,tz);

  /* شفافية المبنى إذا وقف سامي أو شخصية خلفه فلا يختفي أحد تحته */
  buildingMeshes.forEach(function(rec){
    var b=rec.b;
    var behind=function(px,py){
      return px>b.x-1.6&&px<b.x+b.w+1.6&&py>b.y-1.6&&py<b.y+b.d+1.6&&
             (px+py)<(b.x+b.w/2+b.y+b.d/2)+1.2;
    };
    var occ=behind(player.x,player.y);
    if(!occ)for(var id in npcRt){if(behind(npcRt[id].x,npcRt[id].y)){occ=true;break;}}
    if(!occ){
      /* مبنى بين الكاميرا وسامي (كما عند أركان المدينة) يصبح شفافًا أيضًا */
      var gx=cam.x+camDist*0.62,gy=cam.y+camDist*0.62;
      for(var s=0.08;s<0.96&&!occ;s+=0.04){
        var qx=gx+(player.x-gx)*s,qy=gy+(player.y-gy)*s;
        if(qx>b.x-0.4&&qx<b.x+b.w+0.4&&qy>b.y-0.4&&qy<b.y+b.d+0.4)occ=true;
      }
    }
    var target=occ?0.32:1;
    rec.mats.forEach(function(m){m.opacity=target;m.depthWrite=m.opacity>0.9;});
  });

  poseCharacter(hero3d,{x:player.x,y:player.y,dir:player.dir,walk:player.walk,moving:player.moving,
    tx:player.x+(player.dir||1),ty:player.y+0.6},t,player.animKind,animProgress(player,t));
  syncCounter(hero3d,S.heroHearts,!!S.flags.confessed);
  Object.keys(NPCS).forEach(function(id){
    var r=npcRt[id];
    var kind=r.animKind||(((S.relations[id]||0)>=30&&dist(r,player)<3.6&&!r.moving&&((t*0.5+id.length)%6)<1.2)?'wave':null);
    var p=r.animKind?animProgress(r,t):(((t*0.5+id.length)%6)/1.2);
    poseCharacter(npc3d[id],r,t,kind,p);
    syncCounter(npc3d[id],npcHearts(id),(id==='reem'&&S.flags.confessed)||(S.relations[id]||0)>=70);
  });

  var pos=targetPos();
  marker.visible=!!pos;
  if(pos){
    marker.position.set(X(pos.x),0,Z(pos.y));
    markerCone.position.y=2.9+Math.sin(t*3.4)*0.22;
    markerRing.scale.setScalar(1+Math.sin(t*4)*0.12);
  }
  Object.keys(CLUES).forEach(function(id){
    var cm=clueMeshes[id],vis=false;
    try{vis=clueVisible(id);}catch(e){}
    cm.g.visible=!!vis;
    if(vis){cm.g.position.y=0.85+Math.sin(t*3+CLUES[id].x)*0.14;cm.gem.rotation.y=t*2.2;}
  });
  balloons.forEach(function(b){b.g.position.y=Math.sin(t*1.8+b.ph)*0.14;});
  fountainWater.rotation.y=t*0.25;
  fountainSpray.forEach(function(d){
    var f=((t*0.75+d.ph)%1);
    d.m.position.set(Math.cos(d.a)*f*1.55,2.35+Math.sin(f*Math.PI)*0.85-f*f*1.5,Math.sin(d.a)*f*1.55);
  });
  /* قلوب الانفجار من نظام الجسيمات الأصلي */
  heartParticles.forEach(function(m,i){
    var pt=particles[i];
    if(!pt){m.visible=false;return;}
    m.visible=true;
    m.position.set(X(pt.x),1.9+(1.6-pt.life)*0.9,Z(pt.y));
    m.rotation.y=t*3+i;m.scale.setScalar(pt.s);
    m.material.opacity=Math.max(0,Math.min(1,pt.life));
  });
  renderer.render(scene,camera);
}
var render2d=render;
render=function(t){
  try{render3d(t);}
  catch(e){cv2d.style.opacity='1';render=render2d;render2d(t);}
};
window.__heart3d={renderer:renderer,scene:scene,camera:camera,hero:hero3d,npcs:npc3d,
  buildings:buildingMeshes,render3d:render3d};
})();
