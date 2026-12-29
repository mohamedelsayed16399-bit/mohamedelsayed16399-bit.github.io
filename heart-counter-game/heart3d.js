/* عدّاد القلوب v12 — مدينة كبيرة 160×160 بأحياء وشوارع ومحلات وحدائق وسكان متجولين بعدّادات قلوب،
   وشخصيات 3D حقيقية بمحرك Three.js (MIT).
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
scene.fog=new THREE.Fog(0x9fd8f7,75,260);
if(window.Shared3D){Shared3D.env(scene,renderer,'day',0.55,false);Shared3D.credits();Shared3D.adaptive(renderer);}
var camera=new THREE.PerspectiveCamera(50,1,0.1,460);
var hemi=new THREE.HemisphereLight(0xcfeaff,0x6fae5e,0.95);scene.add(hemi);
var sun=new THREE.DirectionalLight(0xfff2d8,1.55);
sun.castShadow=true;
sun.shadow.mapSize.set(1024,1024);
sun.shadow.camera.left=-34;sun.shadow.camera.right=34;
sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;
sun.shadow.camera.far=160;sun.shadow.bias=-0.0006;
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

/* ---------- الأرض: مدينة 160×160 — أحياء وشوارع وحدائق وساحات ---------- */
var CITY_MIN3=-60,CITY_MAX3=100;
var AVENUES=[-52,-36,-20,-4,12,28,44,60,76,92];
var DISTRICTS=['حي النور','حي الياسمين','حي الورد','حي النجوم','حي السلام','حي الأمل',
  'حي البحر','حي الشمس','حي القمر','حي الربيع','حي الصفا','حي المروة','وسط البلد','حي الحديقة'];
function districtName(x,y){
  if(x>=-6&&x<=46&&y>=-6&&y<=46)return 'وسط البلد';
  var ix=x<20?0:1,iy=y<20?0:1;
  var ring=Math.max(Math.abs(x-20),Math.abs(y-20))>52?4:0;
  return DISTRICTS[(iy*2+ix+ring+((Math.abs(x+y)/32)|0))%DISTRICTS.length];
}
var PARK_BLOCKS={};
var groundTex=canvasTex(2048,2048,function(g,W,H){
  var s=W/160;
  function px(x){return (x+60)*s;} function py(y){return (y+60)*s;}
  g.fillStyle='#79c46a';g.fillRect(0,0,W,H);
  /* تدرجات أحياء: كل منطقة بلون أرضية مختلف قليلًا */
  var tints=['#82cb72','#74bd63','#8fd07e','#6fb45c','#7cc46a','#86c96f'];
  for(var bx=-60;bx<100;bx+=16)for(var by=-60;by<100;by+=16){
    g.fillStyle=tints[Math.abs(((bx+60)/16)*3+((by+60)/16)*7)%tints.length];
    g.fillRect(px(bx),py(by),16*s,16*s);
  }
  /* بلوكات: رصيف فاتح حول كل بلوك سكني/تجاري */
  var edges=[-60].concat(AVENUES.map(function(a){return a-1.7;})).concat([100]);
  var edges2=[-60].concat(AVENUES.map(function(a){return a+1.7;})).concat([100]);
  for(var i=0;i<edges.length-1;i++)for(var j=0;j<edges.length-1;j++){
    var x0=edges2[i],x1=edges[i+1],y0=edges2[j],y1=edges[j+1];
    if(x1-x0<4||y1-y0<4)continue;
    var park=((i*7+j*13)%9===4)&&!(x0>-8&&x0<44&&y0>-8&&y0<44);
    if(park)PARK_BLOCKS[i+','+j]={x0:x0,x1:x1,y0:y0,y1:y1};
    g.fillStyle=park?'#5faf52':'#e6d7b8';
    g.fillRect(px(x0),py(y0),(x1-x0)*s,(y1-y0)*s);
    g.fillStyle=park?'#6cbf5e':'#dcc9a4';
    g.fillRect(px(x0+0.7),py(y0+0.7),(x1-x0-1.4)*s,(y1-y0-1.4)*s);
    if(park){ /* ممرات الحديقة */
      g.fillStyle='#f2e2bd';
      g.fillRect(px((x0+x1)/2-0.8),py(y0),1.6*s,(y1-y0)*s);
      g.fillRect(px(x0),py((y0+y1)/2-0.8),(x1-x0)*s,1.6*s);
    }
  }
  /* شوارع رئيسية أسفلتية بخطوط وسط وأرصفة */
  AVENUES.forEach(function(a){
    g.fillStyle='#cbbfa5';g.fillRect(px(a-2.1),0,4.2*s,H);g.fillRect(0,py(a-2.1),W,4.2*s);
    g.fillStyle='#4a5568';g.fillRect(px(a-1.7),0,3.4*s,H);g.fillRect(0,py(a-1.7),W,3.4*s);
    g.fillStyle='#ffd166';
    for(var d=-60;d<100;d+=4){g.fillRect(px(a-0.14),py(d),0.28*s,2*s);g.fillRect(px(d),py(a-0.14),2*s,0.28*s);}
  });
  /* ممرات عبور عند التقاطعات */
  g.fillStyle='rgba(255,255,255,.85)';
  AVENUES.forEach(function(a){AVENUES.forEach(function(b){
    for(var k=-1;k<=1;k++){
      g.fillRect(px(a+k*0.9-0.3),py(b-2.5),0.6*s,0.8*s);
      g.fillRect(px(a-2.5),py(b+k*0.9-0.3),0.8*s,0.6*s);
    }});});
  /* بلاطات وسط البلد الأصلية */
  for(var x=0;x<40;x++)for(var y=0;y<40;y++){
    var dc=Math.hypot(x+.5-20,y+.5-20),col;
    if(dc<4.6)col=(x+y)%2?'#f2d8b3':'#eac79b';
    else if((x>=19&&x<=20)||(y>=19&&y<=20))col=(x+y)%2?'#f6e3bb':'#eed3a1';
    else if(x>=13&&x<=27&&y>=13&&y<=27)col=(x+y)%2?'#79c96f':'#6dbd63';
    else if(x>=27&&y<=11)col=(x+y)%2?'#f7e7c3':'#f1d9a8';
    else col=(x+y)%2?'#8fd07e':'#82c473';
    g.fillStyle=col;g.fillRect(px(x),py(y),s+1,s+1);
  }
  g.fillStyle='rgba(255,255,255,.5)';
  for(var k=0;k<40;k+=2){g.fillRect(px(19.85),py(k),0.3*s,1.1*s);g.fillRect(px(k),py(19.85),1.1*s,0.3*s);}
});
var ground=new THREE.Mesh(new THREE.PlaneGeometry(160,160),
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
var facadeCache={};
function facadeMat(b){
  var k=b.wall+'|'+b.roof+'|'+b.sign;
  if(!facadeCache[k])facadeCache[k]=new THREE.MeshStandardMaterial({map:facadeTex(b),roughness:0.9,transparent:true});
  return facadeCache[k].clone();
}
function makeBuilding(b,decorative){
  var grp=new THREE.Group();
  var h=b.h*1.75,w=b.w,d=b.d;
  var sideMat=facadeMat(b);
  var plainMat=pmat('plaster',tint(b.wall,0.35),2,2).clone();plainMat.transparent=true;
  var roofMat=pmat('roof',tint(b.roof,0.45),3,3).clone();roofMat.transparent=true;
  var body=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),
    decorative?[sideMat,sideMat,roofMat,plainMat,sideMat,sideMat]
              :[sideMat,plainMat,roofMat,plainMat,sideMat,plainMat]);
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
/* أحياء المدينة الكبيرة: بلوكات سكنية وتجارية وحدائق حول وسط البلد */
var SHOP_SIGNS=['مخبز النور','مقهى الياسمين','محل الورد','صيدلية الشفاء','مطعم الحارة','محل عصير',
  'مكتبة المعرفة','محل حلويات','سوبر ماركت السلام','محل هدايا','صالون الأناقة','ورشة النجار',
  'محل ألعاب','مطعم البحر','كافيه النجوم','محل ملابس','مخبز البلد','محل عطور','مكتبة الأطفال',
  'محل خضار','حلويات الشرق','محل أدوات','مقهى الحديقة','محل زهور'];
var HOME_SIGNS=['عمارة النور','بيت الياسمين','عمارة الورد','بيت السلام','عمارة الأمل','بيت الشمس',
  'عمارة القمر','بيت الربيع','عمارة الصفا','بيت المروة','عمارة الحديقة','بيت النجوم'];
(function(){
  var walls=['#ffe3c2','#ffd6e7','#d7f0ff','#e6ffd9','#fff3b0','#f3d9ff','#ffe0d6','#d9f2e6'];
  var roofs=['#e76f51','#2a9d8f','#7b5cff','#c9184a','#457b9d','#fb8500','#588157','#9d4edd'];
  var seed=1234567;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  var placed=0;
  /* مبانٍ إضافية داخل وسط البلد في الفراغات، بلا سدّ أبواب أو أدلة */
  var inner=[
    {x:11,y:3,w:5,d:4,h:2.6,sign:'مخبز الحي'},{x:22,y:2.5,w:5,d:4,h:2.8,sign:'عيادة الحي'},
    {x:2,y:14,w:4.5,d:4,h:2.6,sign:'محل عصير'},{x:26.5,y:15,w:4.5,d:4,h:2.6,sign:'أدوات مدرسية'},
    {x:33,y:21,w:4.5,d:4,h:2.6,sign:'محل هدايا'},{x:4,y:33,w:5,d:4,h:2.6,sign:'محل ألعاب'},
    {x:24,y:33,w:5,d:4,h:2.8,sign:'مطعم الحي'},{x:11,y:10,w:4,d:3.5,h:2.4,sign:'مكتبة الأطفال'}];
  inner.forEach(function(b,i){
    b.wall=walls[i%walls.length];b.roof=roofs[(i*3)%roofs.length];
    makeBuilding(b,true);placed++;
  });
  /* بلوكات الأحياء بين الشوارع الرئيسية */
  var edges=[-60].concat(AVENUES.map(function(a){return a-1.7;})).concat([100]);
  var edges2=[-60].concat(AVENUES.map(function(a){return a+1.7;})).concat([100]);
  for(var i=0;i<edges.length-1;i++)for(var j=0;j<edges.length-1;j++){
    var x0=edges2[i],x1=edges[i+1],y0=edges2[j],y1=edges[j+1];
    if(x1-x0<6||y1-y0<6)continue;
    if(PARK_BLOCKS[i+','+j])continue; /* حديقة حي */
    var cx=(x0+x1)/2,cy=(y0+y1)/2;
    if(cx>-4&&cx<44&&cy>-4&&cy<44)continue; /* وسط البلد له مبانيه */
    var bw=x1-x0,bd=y1-y0;
    var slots=(bw>10&&bd>10)?[[0.27,0.27],[0.73,0.27],[0.27,0.73],[0.73,0.73]]
                             :[[0.5,0.5]];
    slots.forEach(function(sl,si){
      if(slots.length===4&&rnd()<0.2)return; /* فناء/ساحة صغيرة بين المباني */
      var w=Math.min(8.6,bw*0.46)*(0.88+rnd()*0.24);
      var d=Math.min(8.2,bd*0.46)*(0.88+rnd()*0.24);
      var x=x0+bw*sl[0]-w/2,y=y0+bd*sl[1]-d/2;
      var distC=Math.hypot(cx-20,cy-20);
      var h=distC<34?3+rnd()*3.2:2.1+rnd()*2.4; /* أطول قرب الوسط */
      var shop=rnd()<0.45;
      var combo=placed%36;
      makeBuilding({x:x,y:y,w:w,d:d,h:h,
        wall:walls[combo%walls.length],roof:roofs[(combo*3+1)%roofs.length],
        sign:shop?SHOP_SIGNS[combo%SHOP_SIGNS.length]:HOME_SIGNS[combo%HOME_SIGNS.length]},true);
      placed++;
    });
  }
  window.__heartCityBuildings=placed;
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
/* أشجار ومصابيح وسياج وزهور ومقاعد عبر المدينة كلها (instanced لخفة الموبايل) */
var lampHeads=[];
var propSeed=987654;function prnd(){propSeed=(propSeed*16807)%2147483647;return propSeed/2147483647;}
function instanced(geo,material,list,shadow){
  var im=new THREE.InstancedMesh(geo,material,list.length);
  var m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  list.forEach(function(it,i){
    e.set(it.rx||0,it.ry||0,it.rz||0);q.setFromEuler(e);
    v.set(it.x,it.y,it.z);sc.set(it.sx||it.s||1,it.sy||it.s||1,it.sz||it.s||1);
    m4.compose(v,q,sc);im.setMatrixAt(i,m4);
    if(it.c)im.setColorAt(i,new THREE.Color(it.c));
  });
  im.instanceMatrix.needsUpdate=true;
  if(im.instanceColor)im.instanceColor.needsUpdate=true;
  im.castShadow=!!shadow;im.receiveShadow=true;scene.add(im);return im;
}
(function(){
  var trunks=[],canopies=[],canopies2=[],poles=[],heads=[],hedges=[],flowers=[],seats=[],backs=[];
  var leafCols=['#3f9e4d','#4cb25c','#358544','#57b368','#2e8b57'];
  function tree(x,y,s){
    trunks.push({x:X(x),y:0.55*s,z:Z(y),s:s});
    canopies.push({x:X(x),y:1.75*s,z:Z(y),s:s,c:leafCols[(Math.abs(x*7+y*13)|0)%leafCols.length]});
    canopies2.push({x:X(x)+0.55*s,y:1.4*s,z:Z(y)+0.25*s,s:s*0.82,c:leafCols[(Math.abs(x*3+y*11)|0)%leafCols.length]});
  }
  function lamp(x,y){poles.push({x:X(x),y:1.15,z:Z(y)});heads.push({x:X(x),y:2.42,z:Z(y)});}
  function bench(x,y,ry){
    seats.push({x:X(x),y:0.45,z:Z(y),ry:ry});
    backs.push({x:X(x)-Math.sin(ry)*0.2,y:0.78,z:Z(y)-Math.cos(ry)*0.2,ry:ry});
  }
  /* على جوانب الشوارع الرئيسية */
  AVENUES.forEach(function(a){
    for(var d=-56;d<=96;d+=11){
      if(prnd()<0.62)tree(a-2.6,d+prnd()*3,0.95+prnd()*0.55);
      if(prnd()<0.62)tree(d+prnd()*3,a+2.6,0.95+prnd()*0.55);
      if(prnd()<0.45)lamp(a+2.4,d+4);
      if(prnd()<0.45)lamp(d+4,a-2.4);
    }
  });
  /* حدائق الأحياء: أشجار وزهور ومقاعد وسياج */
  Object.keys(PARK_BLOCKS).forEach(function(k){
    var b=PARK_BLOCKS[k],cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
    for(var t=0;t<10;t++)tree(b.x0+1.5+prnd()*(b.x1-b.x0-3),b.y0+1.5+prnd()*(b.y1-b.y0-3),1+prnd()*0.7);
    for(var f=0;f<26;f++)flowers.push({x:X(b.x0+1+prnd()*(b.x1-b.x0-2)),y:0.22,z:Z(b.y0+1+prnd()*(b.y1-b.y0-2)),
      s:0.8+prnd()*0.7,c:['#ff5d8f','#ffd166','#c77dff','#ff8fa3','#ffffff'][f%5]});
    bench(cx-2,cy-2,0.6);bench(cx+2,cy+2,-2.2);bench(cx-2,cy+2,2.4);bench(cx+2,cy-2,-0.8);
    lamp(cx-3,cy);lamp(cx+3,cy);lamp(cx,cy-3);lamp(cx,cy+3);
    for(var hd=0;hd<8;hd++){
      hedges.push({x:X(b.x0+1+hd*(b.x1-b.x0-2)/7),y:0.35,z:Z(b.y0+0.6),sx:1.5,sy:0.7,sz:0.6});
      hedges.push({x:X(b.x0+1+hd*(b.x1-b.x0-2)/7),y:0.35,z:Z(b.y1-0.6),sx:1.5,sy:0.7,sz:0.6});
    }
  });
  /* أشجار وسياج داخل بلوكات الأحياء حتى لا تبدو الساحات فارغة */
  function inBuilding(x,y){for(var i=0;i<buildingMeshes.length;i++){var b=buildingMeshes[i].b;
    if(x>b.x-0.7&&x<b.x+b.w+0.7&&y>b.y-0.7&&y<b.y+b.d+0.7)return true;}return false;}
  function onAvenue(x,y){for(var i=0;i<AVENUES.length;i++)
    if(Math.abs(x-AVENUES[i])<2.4||Math.abs(y-AVENUES[i])<2.4)return true;return false;}
  for(var bt=0;bt<420&&trunks.length<520;bt++){
    var bx=-57+prnd()*154,by=-57+prnd()*154;
    if(inBuilding(bx,by)||onAvenue(bx,by))continue;
    if(bx>12&&bx<28&&by>12&&by<28)continue; /* حديقة الوسط */
    tree(bx,by,0.9+prnd()*0.6);
    if(prnd()<0.55)hedges.push({x:X(bx+1.2),y:0.35,z:Z(by),sx:1.6,sy:0.7,sz:0.6,ry:prnd()*3.14});
    if(prnd()<0.4)flowers.push({x:X(bx-1),y:0.22,z:Z(by+1),s:0.9,
      c:['#ff5d8f','#ffd166','#c77dff','#ff8fa3'][bt%4]});
  }
  /* زهور ومقاعد إضافية في وسط البلد */
  for(var f2=0;f2<90;f2++)flowers.push({x:X(2+prnd()*36),y:0.22,z:Z(2+prnd()*36),
    s:0.8+prnd()*0.6,c:['#ff5d8f','#ffd166','#c77dff','#ff8fa3'][f2%4]});
  instanced(new THREE.CylinderGeometry(0.14,0.2,1.1,8),mat('#8a5a33',1),trunks,true);
  instanced(new THREE.SphereGeometry(0.85,8,6),mat('#ffffff',0.95),canopies,true);
  instanced(new THREE.SphereGeometry(0.68,8,6),mat('#ffffff',0.95),canopies2,false);
  instanced(new THREE.CylinderGeometry(0.06,0.09,2.3,8),mat('#45546e',0.6,0.4),poles,false);
  var headMat=new THREE.MeshStandardMaterial({color:0xfff3c4,emissive:0xffd98a,emissiveIntensity:0.2,roughness:0.4});
  instanced(new THREE.SphereGeometry(0.21,8,6),headMat,heads,false);
  lampHeads.push(headMat);
  instanced(new THREE.BoxGeometry(1,1,1),mat('#2e7d32',0.95),hedges,false);
  instanced(new THREE.SphereGeometry(0.13,6,5),mat('#ffffff',0.6),flowers,false);
  instanced(new THREE.BoxGeometry(1.5,0.1,0.45),pmat('wood',0xe0b98c,1,1),seats,false);
  instanced(new THREE.BoxGeometry(1.5,0.42,0.09),pmat('wood',0xe0b98c,1,1),backs,false);
  window.__heartCityProps={trees:trunks.length,lamps:poles.length,flowers:flowers.length,benches:seats.length};
})();
/* أكشاك سوق في الأحياء */
(function(){
  var cols=['#ff5d8f','#2ec4b6','#ffb703','#7b5cff','#fb8500','#4cc9f0'];
  var spots=[];
  AVENUES.forEach(function(a){for(var d=-44;d<=88;d+=16){
    if(prnd()<0.55)spots.push([a+3.4,d+prnd()*6]);
    if(prnd()<0.55)spots.push([d+prnd()*6,a-3.4]);
  }});
  spots.slice(0,44).forEach(function(sp,i){
    if(sp[0]>0&&sp[0]<40&&sp[1]>0&&sp[1]<40)return;
    var g=new THREE.Group();
    box(1.9,0.95,0.95,pmat('wood',0xe0b98c,1,1),0,0.48,0,g);
    for(var k=0;k<5;k++){var seg=box(0.42,0.06,1.3,mat(k%2?'#ffffff':cols[i%cols.length],0.8),-0.84+k*0.42,2.05,0.08,g);seg.rotation.x=0.3;}
    for(var q=0;q<5;q++)sph(0.15,mat(cols[(i+q)%cols.length],0.55),-0.6+q*0.3,1.15,0.18,g);
    g.position.set(X(sp[0]),0,Z(sp[1]));g.rotation.y=(i%4)*Math.PI/2;scene.add(g);
  });
})();
/* لافتات أسماء الأحياء عند التقاطعات */
(function(){
  var spots=[[-36,-36],[-4,-36],[28,-36],[60,-36],[-36,-4],[60,-4],[-36,28],[60,28],
             [-4,60],[28,60],[60,60],[-36,60],[76,-4],[76,44],[-52,44],[44,-52]];
  spots.forEach(function(sp){
    var name=districtName(sp[0],sp[1]);
    var tex=canvasTex(512,128,function(g,W,H){
      g.fillStyle='#26324a';g.beginPath();
      if(g.roundRect)g.roundRect(6,14,W-12,H-28,36);else g.rect(6,14,W-12,H-28);g.fill();
      g.strokeStyle='#ffd166';g.lineWidth=8;g.stroke();
      g.fillStyle='#ffffff';g.font='900 56px "Noto Sans Arabic",Tahoma';
      g.textAlign='center';g.textBaseline='middle';g.fillText(name,W/2,H/2+2);
    });
    var g2=new THREE.Group();
    cyl(0.07,0.09,2.6,mat('#45546e',0.6,0.4),0,1.3,0,g2,8);
    var board=new THREE.Mesh(new THREE.BoxGeometry(3.4,0.85,0.12),
      [mat('#26324a'),mat('#26324a'),mat('#26324a'),mat('#26324a'),
       new THREE.MeshStandardMaterial({map:tex,roughness:0.8}),
       new THREE.MeshStandardMaterial({map:tex,roughness:0.8})]);
    board.position.y=2.9;board.castShadow=true;g2.add(board);
    g2.position.set(X(sp[0]+2.6),0,Z(sp[1]+2.6));g2.rotation.y=0.6;scene.add(g2);
  });
})();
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
  decorM('house-a',-43,0,43,7,0.4);decorM('building-a',63,0,-43,6,2.2);
  decorM('house-b',63,0,63,6.4,-0.7);decorM('house-c',-43,0,-43,7,1.8);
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
/* سكان المدينة: 140 مواطنًا متجولًا بعدّادات قلوب (instanced) */
var citizens=[];
var citizenParts=null,carParts=null,cars=[];
function cityCollides(x,y){
  if(x<CITY_MIN3+0.8||y<CITY_MIN3+0.8||x>CITY_MAX3-0.8||y>CITY_MAX3-0.8)return true;
  for(var i=0;i<buildingMeshes.length;i++){var b=buildingMeshes[i].b;
    if(x>b.x-0.38&&x<b.x+b.w+0.38&&y>b.y-0.38&&y<b.y+b.d+0.38)return true;}
  return false;
}
(function(){
  var shirts=['#ff5d8f','#2a9d8f','#4361ee','#fb8500','#9d4edd','#e9c46a','#4cc9f0','#588157','#c9184a','#ffd166'];
  var skins=['#ffd9b3','#f2c79b','#e0ac82','#c98d5e','#ffe0bd'];
  var hairs=['#26324a','#3b2f2f','#5c3317','#888888','#6d3b1f','#1d1d1d'];
  var pantsC=['#264653','#9d4edd','#1d3557','#6d3b1f','#386641','#3a0ca3','#7f5539'];
  var seed=424242;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  function spawn(near){
    for(var t=0;t<60;t++){
      var x,y;
      if(near){var a=rnd()*Math.PI*2,r=6+rnd()*26;x=20+Math.cos(a)*r;y=20+Math.sin(a)*r;}
      else{x=-56+rnd()*152;y=-56+rnd()*152;}
      if(!cityCollides(x,y))return{x:x,y:y};
    }
    return{x:20,y:24};
  }
  var N=140;
  for(var i=0;i<N;i++){
    var p=spawn(i<44);
    var hearts=Math.floor(Math.pow(rnd(),1.6)*29);
    var c={x:p.x,y:p.y,tx:p.x,ty:p.y,wait:rnd()*3,speed:1.1+rnd()*1.15,walk:rnd()*6,
      face:rnd()*6.28,hearts:hearts,scale:0.92+rnd()*0.22,dress:rnd()<0.42,
      shirt:shirts[i%shirts.length],skin:skins[i%skins.length],hair:hairs[i%hairs.length],
      pants:pantsC[i%pantsC.length],moving:false};
    var sp=counterSprite();sp.scale.set(1.12,0.56,1);
    paintCounter(sp,hearts,hearts>=20);
    sp.position.set(X(c.x),2.5,Z(c.y));scene.add(sp);c.sprite=sp;
    citizens.push(c);
  }
  function part(geo,material,colorKey){
    var im=new THREE.InstancedMesh(geo,material,N);
    im.castShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    citizens.forEach(function(c,i){im.setColorAt(i,new THREE.Color(c[colorKey]));});
    if(im.instanceColor)im.instanceColor.needsUpdate=true;
    scene.add(im);return im;
  }
  citizenParts={
    torso:part(new THREE.CylinderGeometry(0.30,0.24,0.62,10),mat('#ffffff',0.85),'shirt'),
    dress:part(new THREE.ConeGeometry(0.42,0.85,10),mat('#ffffff',0.85),'shirt'),
    head:part(new THREE.SphereGeometry(0.335,10,8),mat('#ffffff',0.65),'skin'),
    hair:part(new THREE.SphereGeometry(0.355,10,8),mat('#ffffff',0.9),'hair'),
    armL:part(new THREE.CylinderGeometry(0.09,0.075,0.72,8),mat('#ffffff',0.85),'shirt'),
    armR:part(new THREE.CylinderGeometry(0.09,0.075,0.72,8),mat('#ffffff',0.85),'shirt'),
    legL:part(new THREE.CylinderGeometry(0.115,0.09,0.92,8),mat('#ffffff',0.85),'pants'),
    legR:part(new THREE.CylinderGeometry(0.115,0.09,0.92,8),mat('#ffffff',0.85),'pants')
  };
  /* سيارات متحركة على الشوارع الرئيسية */
  var carCols=['#e63946','#457b9d','#ffb703','#2a9d8f','#f4f1de','#9d4edd','#fb8500','#4cc9f0'];
  for(var k=0;k<22;k++){
    var vert=k%2===0,avenue=AVENUES[k%AVENUES.length];
    var lane=(k%4<2)?-0.85:0.85;
    cars.push({vert:vert,avenue:avenue,lane:lane,pos:-54+((k*37)%148),
      dir:lane<0?1:-1,speed:6.5+(k%5)*1.3,color:carCols[k%carCols.length]});
  }
  function carPart(geo,material,colored){
    var im=new THREE.InstancedMesh(geo,material,cars.length);
    im.castShadow=true;im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    if(colored)cars.forEach(function(c,i){im.setColorAt(i,new THREE.Color(c.color));});
    if(im.instanceColor)im.instanceColor.needsUpdate=true;
    scene.add(im);return im;
  }
  carParts={
    body:carPart(new THREE.BoxGeometry(1.7,0.55,3.4),mat('#ffffff',0.35,0.25),true),
    cabin:carPart(new THREE.BoxGeometry(1.45,0.55,1.7),
      new THREE.MeshStandardMaterial({color:0x22344d,roughness:0.2,metalness:0.3}),false),
    wheels:carPart(new THREE.BoxGeometry(1.85,0.42,3.0),mat('#1c2430',0.9),false)
  };
})();
var _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_v=new THREE.Vector3(),_sc=new THREE.Vector3();
function setPart(im,i,x,y,z,rx,ry,rz,sx,sy,sz){
  _e.set(rx||0,ry||0,rz||0);_q.setFromEuler(_e);_v.set(x,y,z);_sc.set(sx||1,sy||1,sz||1);
  _m4.compose(_v,_q,_sc);im.setMatrixAt(i,_m4);
}
var lastCitT=0;
function updateCitizens(t){
  var dt=lastCitT?Math.min(0.25,t-lastCitT):0.016;lastCitT=t; /* زمن حقيقي: السكان والسيارات يتحركون حتى لو الإطارات بطيئة */
  citizens.forEach(function(c,i){
    var dx=c.tx-c.x,dy=c.ty-c.y,d=Math.hypot(dx,dy);
    c.moving=false;
    if(d<0.4){
      c.wait-=dt;
      if(c.wait<=0){
        /* هدف جديد على شارع رئيسي أو رصيف قريب */
        if(Math.random()<0.72){
          var a=AVENUES[(Math.random()*AVENUES.length)|0];
          if(Math.random()<0.5){c.tx=a+(Math.random()<0.5?-2.6:2.6);c.ty=c.y+(Math.random()-0.5)*56;}
          else{c.ty=a+(Math.random()<0.5?-2.6:2.6);c.tx=c.x+(Math.random()-0.5)*56;}
        }else{c.tx=c.x+(Math.random()-0.5)*44;c.ty=c.y+(Math.random()-0.5)*44;}
        c.tx=Math.max(-57,Math.min(97,c.tx));c.ty=Math.max(-57,Math.min(97,c.ty));
        if(cityCollides(c.tx,c.ty)){c.tx=c.x;c.ty=c.y;}
        c.wait=1+Math.random()*4;
      }
    }else{
      var vx=dx/d*c.speed*dt,vy=dy/d*c.speed*dt,moved=false;
      if(!cityCollides(c.x+vx,c.y)){c.x+=vx;moved=true;}
      if(!cityCollides(c.x,c.y+vy)){c.y+=vy;moved=true;}
      if(moved){c.moving=true;c.walk+=dt*2.1;c.face=Math.atan2(dx,dy);}
      else{c.tx=c.x;c.ty=c.y;c.wait=0.4;}
    }
    var s=c.scale*1.28,bob=c.moving?Math.abs(Math.sin(c.walk*3.7))*0.07:Math.sin(t*2+i)*0.015;
    var swing=c.moving?Math.sin(c.walk*3.7)*0.55:0;
    var fx=Math.sin(c.face),fz=Math.cos(c.face),px=fz,pz=-fx;
    var bx=X(c.x),bz=Z(c.y);
    setPart(citizenParts.torso,i,bx,(1.24+bob)*s,bz,0,c.face,0,s,s,s);
    setPart(citizenParts.dress,i,bx,(0.72+bob)*s,bz,0,c.face,0,c.dress?s:0.001,s,s);
    setPart(citizenParts.head,i,bx,(1.95+bob)*s,bz,0,c.face,0,s,s,s);
    setPart(citizenParts.hair,i,bx-fx*0.15*s,(2.2+bob)*s,bz-fz*0.15*s,0,c.face,0,s,s*0.5,s);
    setPart(citizenParts.armL,i,bx-px*0.4*s+fx*Math.sin(swing)*0.3*s,(1.18+bob)*s,bz-pz*0.4*s+fz*Math.sin(swing)*0.3*s,swing,c.face,0.14,s,s,s);
    setPart(citizenParts.armR,i,bx+px*0.4*s-fx*Math.sin(swing)*0.3*s,(1.18+bob)*s,bz+pz*0.4*s-fz*Math.sin(swing)*0.3*s,-swing,c.face,-0.14,s,s,s);
    setPart(citizenParts.legL,i,bx-px*0.17*s-fx*Math.sin(swing)*0.34*s,(0.48+bob*0.4)*s,bz-pz*0.17*s-fz*Math.sin(swing)*0.34*s,-swing,c.face,0,s,s,s);
    setPart(citizenParts.legR,i,bx+px*0.17*s+fx*Math.sin(swing)*0.34*s,(0.48+bob*0.4)*s,bz+pz*0.17*s+fz*Math.sin(swing)*0.34*s,swing,c.face,0,s,s,s);
    c.sprite.position.set(bx,(2.62*c.scale+bob)+Math.sin(t*2.4+i)*0.04,bz);
    c.sprite.visible=Math.hypot(c.x-player.x,c.y-player.y)<50;
  });
  Object.keys(citizenParts).forEach(function(k){citizenParts[k].instanceMatrix.needsUpdate=true;});
  cars.forEach(function(car,i){
    car.pos+=car.dir*car.speed*dt;
    if(car.pos>98)car.pos=-58;if(car.pos<-58)car.pos=98;
    var x=car.vert?car.avenue+car.lane:car.pos;
    var y=car.vert?car.pos:car.avenue+car.lane;
    var ry=car.vert?(car.dir>0?0:Math.PI):(car.dir>0?Math.PI/2:-Math.PI/2);
    setPart(carParts.body,i,X(x),0.55,Z(y),0,ry,0,1,1,1);
    setPart(carParts.cabin,i,X(x),1.05,Z(y),0,ry,0,1,1,1);
    setPart(carParts.wheels,i,X(x),0.24,Z(y),0,ry,0,1,1,1);
  });
  Object.keys(carParts).forEach(function(k){carParts[k].instanceMatrix.needsUpdate=true;});
}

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
  var q='auto';try{q=(JSON.parse(localStorage.getItem('heartCounterPrefs14')||'{}').quality)||'auto';}catch(e){}
  if(window.__hcQuality)q=window.__hcQuality;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,q==='light'?1:1.5));
  renderer.setSize(w,h);
  camera.aspect=w/h;camera.updateProjectionMatrix();
}
window.addEventListener('resize',resize3d);window.__heart3dResize=resize3d;resize3d();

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
  var camDist=28/Math.max(0.62,Math.min(1.65,cam.zoom));
  if(window.innerHeight>window.innerWidth)camDist*=1.05;
  var tx=X(cam.x),tz=Z(cam.y);
  var shake=camShake>0?(Math.random()-0.5)*camShake*0.03:0;
  camera.position.set(tx+camDist*0.62+shake,camDist*0.78,tz+camDist*0.62);
  camera.lookAt(tx,0.7,tz);
  sun.position.set(tx+26,34,tz+14);sun.target.position.set(tx,0,tz);

  /* شفافية المبنى إذا وقف سامي أو شخصية خلفه فلا يختفي أحد تحته */
  buildingMeshes.forEach(function(rec){
    var b=rec.b;
    if(Math.hypot(b.x+b.w/2-player.x,b.y+b.d/2-player.y)>46){
      if(rec._opaque!==true){rec.mats.forEach(function(m){m.opacity=1;m.depthWrite=true;});rec._opaque=true;}
      return;
    }
    rec._opaque=false;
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

  updateCitizens(t);
  poseCharacter(hero3d,{x:player.x,y:player.y,dir:player.dir,walk:player.walk,moving:player.moving,
    tx:player.x+(player.dir||1),ty:player.y+0.6},t,player.animKind,animProgress(player,t));
  syncCounter(hero3d,S.heroHearts,!!S.flags.confessed);
  Object.keys(NPCS).forEach(function(id){
    var r=npcRt[id];
    npc3d[id].root.visible=Math.hypot(r.x-player.x,r.y-player.y)<52;
    if(!npc3d[id].root.visible)return;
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
  buildings:buildingMeshes,citizens:citizens,cars:cars,districts:DISTRICTS,
  city:{min:CITY_MIN3,max:CITY_MAX3,avenues:AVENUES,parks:Object.keys(PARK_BLOCKS).length},
  render3d:render3d};
})();
