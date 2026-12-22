// Scene units are centimetres. The desk surface is y = 0.
function buildStudio(root) {
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-hidden','true');
 const world=new T.Scene(), cam=new T.OrthographicCamera(-116,116,77.333,-77.333,1,800);
 cam.position.set(93,104,390);cam.lookAt(0,-22,0);
 world.add(new T.HemisphereLight(0xffffff,0xf7e8dd,1.76));
 function light(x,y,z,intensity){
   const l=new T.DirectionalLight(0xffffff,intensity);l.position.set(x,y,z);world.add(l)
 }
 light(-4,8,4,1.65);light(5,3,-3,1);
 const paperColors=[];
 function paperBox(parent,day,dark,...dimensions){
   const {color}=box(parent,day,...dimensions).material;
   paperColors.push({color,day,dark})
 }
 const pi=Math.PI,black=0x222327,metal=0xb4b6bb,white=0xe0e1e2;
 function put(parent,o,x,y,z){parent.add(o);o.position.set(x,y,z);return o}
 const group=(...args)=>put(args[0],new T.Group(),...args.slice(1));
 function solid(p,geo,c,x,y,z){
   return put(p,new T.Mesh(geo,c.isMaterial?c:new T.MeshStandardMaterial({color:c,roughness:.48,metalness:c===metal?.34:.04})),x,y,z)
 }
 const box=(p,c,x,y,z,w,h,d,r=.1)=>solid(p,new T.RoundedBoxGeometry(w,h,d,2,r),c,x,y,z);
 function disc(p,c,x,y,z,r,h,front=false){
   const m=solid(p,new T.CylinderGeometry(r,r,h,48),c,x,y,z);
   if(front)m.rotation.x=pi/2;return m
 }
 function paint(draw,w=512,h=320){
   const a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);
   const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
   return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})
 }
 const plane=(p,c,x,y,z,w,h)=>solid(p,new T.PlaneGeometry(w,h),c,x,y,z);
 const shade=paint(g=>{
   let f=g.createRadialGradient(128,128,0,128,128,128);
   f.addColorStop(0,'rgba(42,30,20,.45)');f.addColorStop(.55,'rgba(50,34,20,.17)');f.addColorStop(1,'rgba(60,40,20,0)');
   g.fillStyle=f;g.fillRect(0,0,256,256)
 },256,256);
 function shadow(x,y,z,w,d,opacity=1){
   const m=shade.clone();m.opacity=opacity;const s=plane(world,m,x,y,z,w,d);s.rotation.x=-pi/2;return s
 }
 // Continuous moulded shell with an open arch.
 const s=new T.Shape();s.moveTo(-88,-1);
 s.lineTo(81,-1);s.quadraticCurveTo(89,-1,89,-10);s.lineTo(89,-73);
 s.quadraticCurveTo(87,-75,85,-73);s.lineTo(84,-14);s.quadraticCurveTo(84,-4,73,-4);
 s.bezierCurveTo(-28,-4,-54,-4,-78,-72);s.quadraticCurveTo(-79,-74,-87,-73);
 s.bezierCurveTo(-86,-43,-65,-22,-88,-3);s.quadraticCurveTo(-90,-2,-88,-1);
 // Rounded aperture and a sculpted reveal sweeping from the foot to the arch.
 const hole=new T.Path();hole.moveTo(-69,-27);
 hole.bezierCurveTo(-69,-14,-59,-7,-50,-7);
 hole.bezierCurveTo(-38,-7,-50,-23,-60,-30);
 hole.bezierCurveTo(-66,-34,-69,-33,-69,-27);s.holes.push(hole);
 const casting=new T.ExtrudeGeometry(s,{depth:74,bevelThickness:1,bevelSize:1,bevelSegments:6,curveSegments:40});
 // Refine only the front of the support. Shared edges split at the same midpoint.
 const verts=[],normals=[];
 const field=(x,y)=>{
   const u=Math.min(1,Math.max(0,(-y-1)/72));
   const axis=-26-60*Math.sqrt(u+.018);
   const ridge=Math.exp(-(((x-axis)/5.2)**2));
   const sweep=Math.exp(-(((x-axis+7)/14)**2));
   const under=Math.exp(-(((y+6)/5)**2)-(((x+67)/21)**2));
   const fade=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)));
   return fade(-y/12)*fade((y+75)/23)*
      (2.35*ridge+2.1*sweep-1.65*under)
 };
 function vertex(x,y,z,nx,ny,nz){
   if(x<-9&&z>64){
     const w=Math.min(1,(z-64)/10);
     const dx=(field(x+.05,y)-field(x-.05,y))*10;
     const dy=(field(x,y+.05)-field(x,y-.05))*10;
     z+=field(x,y)*w;
     nx-=nz*dx*w;ny-=nz*dy*w
   }
   verts.push(x,y,z);normals.push(nx,ny,nz)
 }
 function refine(a,b,c){
   if(Math.min(a[0],b[0],c[0])<-9&&Math.max(a[2],b[2],c[2])>64){
     const dist=(p,q)=>(p[0]-q[0])**2+(p[1]-q[1])**2+(p[2]-q[2])**2;
     const ab=dist(a,b),bc=dist(b,c),ca=dist(c,a);
     const longest=Math.max(ab,bc,ca);
     if(longest>2.25){
       if(longest===bc)[a,b,c]=[b,c,a];else if(longest===ca)[a,b,c]=[c,a,b];
       const mid=a.map((v,i)=>(v+b[i])/2);
       refine(a,mid,c);refine(mid,b,c);return
     }
   }
   vertex(...a);vertex(...b);vertex(...c)
 }
 const {position,normal}=casting.attributes;
 const read=i=>[position.getX(i),position.getY(i),position.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i)];
 for(let i=0;i<position.count;i+=3)refine(read(i),read(i+1),read(i+2));
 casting.clearGroups();casting.deleteAttribute('uv');
 casting.setAttribute('position',new position.constructor(new Float32Array(verts),3));
 casting.setAttribute('normal',new normal.constructor(new Float32Array(normals),3));
 casting.normalizeNormals();
 const shell=solid(world,casting,0xe4e3e2,0,0,-37);
 shadow(0,-75,0,208,119,.48);
 for(const x of [-83,87])for(let z=-30;z<=30;z+=15)shadow(x,-75,z,18,38,.65);
 // Computer
 const laptopYaw=.36;
 const laptop=group(world,-27,0,-10);laptop.rotation.y=laptopYaw;
 const laptopShade=shadow(-26,.05,-9,63,46);box(laptop,metal,0,.65,0,38,1.25,25,.6);
 box(laptop,0x898b90,0,1.29,7,14,.06,8,.02);
 for(let j=0;j<6;j++)for(let i=0;i<15;i++)if(j!==5||i<5||i>9)
   box(laptop,black,(i-7)*2.15,1.34,-9.7+j*2,1.97,.19,1.63);
 box(laptop,black,0,1.34,.3,10.5,.19,1.63);
 const legends=paint(g=>{
   g.textAlign='center';g.fillStyle='#dddddf';g.font='24px Arial';
   ['               ',' 1234567890-=  ',' QWERTYUIOP[]  ',' ASDFGHJKL;    ',' ZXCVBNM,./    '].forEach((row,j)=>{
     [...row].forEach((char,i)=>g.fillText(char,40+i*80,43+j*74))
   })
 },1200,370);
 plane(laptop,legends,0,1.45,-5.7,32.25,10).rotation.x=-pi/2;
 box(laptop,0x717276,0,.86,12.47,6.5,.24,.09);
 const lid=group(laptop,0,1,-12);lid.rotation.x=-.21;
 box(lid,metal,0,11.9,0,38,24,.65,.31);box(lid,black,0,11.9,.33,37.8,23.8,.16);
 const screen=paint((g,w,h)=>{
   g.fillStyle='#1c2128';g.fillRect(0,0,w,h);g.strokeStyle='#c6ccd1';g.lineWidth=1.4;
   for(let i=0;i<28;i++){
     const x=238+i*22,r=i<6?233-i*4:150-i*2;
     g.beginPath();g.ellipse(x,320,r*.74,r,0,0,2*pi);g.stroke()
   }
   g.translate(238,320);g.scale(.74,1);g.fillStyle='#252a31';g.beginPath();g.arc(0,0,223,0,7);g.fill();g.stroke();
   for(let i=0;i<26;i++){g.rotate(pi/13);g.beginPath();g.moveTo(34,0);g.quadraticCurveTo(160,10,205,87);g.stroke()}
   g.beginPath();g.arc(0,0,35,0,7);g.stroke()
 },1024,640);
 plane(lid,screen,0,12,.43,36.6,22.2);
 // Bound journal
 const book=group(world,-54,0,21);book.rotation.y=-.08;
 const bookShade=shadow(-54,.05,21,30,35);
 const green=0x87927a;
 box(book,green,0,.21,0,16,.38,22);paperBox(book,0xfff7e4,0x303640,0,1.4,0,15.6,2.1,21.6);
 box(book,green,-7.9,1.4,0,.52,2.7,22,.24);
 const cover=group(book,-8,3.06,0);
 box(cover,green,8,0,0,16,.36,22);box(cover,0x525e49,13.8,.21,0,.68,.08,22);
 for(let i=1;i<8;i++)paperBox(book,0xd6c8ad,0x69717b,0,.37+.255*i,10.81,15.35,.029,.02,.006);
 box(book,0x896143,3,1.74,11.12,.58,.1,1.36,.04);
 const pages=Array.from({length:4},(_,i)=>{
   const page=group(book,-7.8,2.82-i*.09,0);
   paperBox(page,0xfff9ef,0x303640,7.75,0,0,15.45,.065,21.5,.02);
   for(let k=0;k<10;k++)paperBox(page,0x9e988e,0x69717b,7.7,0,-7+k*1.55,12,.08,.075,0);
   return page
 });
 // Camera and concentric zoom barrel
 const camera=group(world,65,0,18);camera.rotation.y=-.08;
 const cameraShade=shadow(65,.05,21,30,24);
 // Satin controls, machined dial edges and a fine stippled grip.
 function surfaced(draw,w,h,roughness=.5){
   const map=paint(draw,w,h).map;
   map.anisotropy=4;
   return new T.MeshStandardMaterial({map,roughness})
 }
 const grip=surfaced(g=>{
   g.fillStyle='#252527';g.fillRect(0,0,512,256);
   let seed=17;
   for(let i=0;i<17000;i++){
     seed=(seed*16807)%2147483647;
     g.fillStyle=i%2?'#303032':'#191a1c';
     g.fillRect(seed%512,(seed>>10)%256,1.9,2.2)
   }
 },512,256,.78);
 const knurl=surfaced(g=>{
   for(let i=0;i<1024;i+=8){
     g.fillStyle='#191a1b';g.fillRect(i,0,8,128);
     g.fillStyle='#4a4a4c';g.fillRect(i,0,3,128)
   }
 },1024,128);
 const graphiteTrim=0x47474b;
 function mark(parent,label,x,y,z,w,h,back=false){
   const tag=plane(parent,paint(g=>{
     g.fillStyle='#eee';g.font='600 74px Arial';g.textAlign='center';
     g.fillText(label,256,93,492)
   },512,128),x,y,z,w,h);
   if(back)tag.rotation.y=pi;
   return tag
 }
 box(camera,grip,0,4,0,15,7.8,5,.7);
 box(camera,grip,-6,4,2,3.4,7.9,4,.9);
 box(camera,0x313134,0,7.12,0,15.08,1.55,5.1,.46);
 box(camera,black,.5,8.1,0,5.5,2.7,5,.65);
 box(camera,graphiteTrim,.5,9.47,-.2,2.45,.15,2.6);
 for(const x of [-.48,1.48])box(camera,metal,x,9.6,-.2,.22,.18,2.4);
 for(const x of [-5.7,-3,5.6]){
   disc(camera,knurl,x,8,0,1.26,1);
   disc(camera,graphiteTrim,x,8.51,0,1.22,.08);
   disc(camera,black,x,8.58,0,1.09,.09);
   const ticks=paint(g=>{
     g.translate(128,128);g.fillStyle='white';
     for(let j=0;j<18;j++){g.fillRect(-3,-112,6,j%3?11:23);g.rotate(pi/9)}
   },256,256);
   plane(camera,ticks,x,8.64,0,2.3,2.3).rotation.x=-pi/2
 }
 for(const side of [-1,1]){
   const path=Array.from({length:21},(_,i)=>new T.Vector3(.54*Math.sin(i*pi/10),.65*Math.cos(i*pi/10),0));
   solid(camera,new T.TubeGeometry(new T.CatmullRomCurve3(path),24,.115,8),metal,7.56*side,6.3,.2)
 }
 disc(camera,metal,-6,8,2.4,.89,.28);
 disc(camera,black,-6,8.23,2.4,.68,.22);
 disc(camera,0xab452c,-4,8,1.85,.34,.16);
 mark(camera,'X-S20',5.46,7.13,2.58,2.88,.87);
 disc(camera,0xe16830,-3.46,6.55,2.6,.145,.12,true);
 const lens=group(camera,.4,4,2);
 disc(camera,graphiteTrim,.4,4,2.9,3.68,1.2,true);
 for(const [z,r,d,c] of [[.74,3.8,1.1,black],[1.45,3.92,.38,graphiteTrim],[2.12,3.96,1,knurl],[2.97,3.82,.72,black],[3.43,3.91,.18,graphiteTrim],[4.22,3.97,1.45,knurl],[5.16,3.91,.47,black],[5.43,3.84,.1,graphiteTrim],[5.54,3.75,.14,0x101011]])
   disc(lens,c,0,0,z,r,d,true);
 const glass=paint(g=>{
   g.translate(384,384);
   const f=g.createRadialGradient(-30,-28,0,0,0,380);
   ['#090d16','#182627','#64713e','#1d302e','#192037','#070909','#141418','#2c2d31'].forEach((c,i)=>f.addColorStop([0,.22,.32,.41,.55,.68,.71,1][i],c));
   g.fillStyle=f;g.beginPath();g.arc(0,0,378,0,7);g.fill();
   for(const r of [82,131,199,247,268,278,292,362,373]){
     g.strokeStyle=r>260?'#69686b':'#acbb9355';g.lineWidth=3;g.beginPath();g.arc(0,0,r,0,7);g.stroke()
   }
   g.fillStyle='#080b11';g.beginPath();g.arc(0,0,78,0,7);g.fill();
   for(const [x,y,r,c] of [[-122,-121,48,'#d6e7bc88'],[-68,-72,15,'#ffffffca'],[98,94,33,'#9f7cc266']]){
     g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()
   }
   g.font='bold 29px Arial';g.fillStyle='#d9d9d8';g.textAlign='center';
   const text='FUJINON   ASPHERICAL   LENS';
   g.rotate(-.94);for(const letter of text){g.fillText(letter,0,-316);g.rotate(.072)}
 },768,768);
 plane(lens,glass,0,0,5.63,7.45,7.45);
 plane(camera,paint(g=>{g.fillStyle='white';g.font='bold 95px Arial';g.fillText('FUJIFILM',33,110)},512,150),.5,8.38,2.55,4.6,1.35);
 // The LCD folds face-in against the back of the body.
 const hinge=group(camera,6.95,3.62,-3.05);
 disc(hinge,0x444548,0,0,0,.31,5.2);
 box(hinge,0x18191b,-4.65,0,0,9.2,6.1,.53,.21);
 box(hinge,0x303133,-4.65,0,-.27,8.85,5.75,.06);
 box(camera,0x121315,2.25,3.62,-2.51,9.3,6.1,.14);
 box(camera,black,.5,8,-2.95,4.4,2.7,1.2,.4);
 box(camera,0x101519,.5,8,-3.58,3.1,1.75,.12);
 for(const [x,y,r] of [[-5,5.7,.48],[-4.65,3,1.18],[-4.65,3,.65],[-3,6.9,.33],[-6.1,1,.32],[-3.25,1,.32],[5.7,7.28,.33],[4.3,7.28,.33]]){
   disc(camera,r===1.18?0x444549:0x121315,x,y,r===.65?-2.94:-2.67,r,.36,true)
 }
 mark(camera,'MENU',-4.65,3.12,-3.14,1.03,.41,true);
 mark(camera,'OK',-4.65,2.8,-3.14,.58,.38,true);
 mark(camera,'DISP',-3.26,1,-2.87,.65,.34,true);
 mark(camera,'Q',-5,5.7,-2.87,.85,.64,true);
 const dayScreen={bg:'#fff',text:'#202121',muted:'#585858',accent:'#ab4518',active:'#b44717',button:'#f0efec'};
 const nightScreen={bg:'#181b20',text:'#f7f3ed',muted:'#ccc9c4',accent:'#ff995e',active:'#ff995e',button:'#323943'};
 let palette=dayScreen;
 function repaint(material,drawScreen){
   const {image}=material.map;
   drawScreen(image.getContext('2d'),image.width,image.height);
   material.map.needsUpdate=true
 }
 function paintPhotography(g,w,h){
   g.fillStyle=palette.bg;g.fillRect(0,0,w,h);
   g.fillStyle=palette.accent;g.font='28px system-ui';g.fillText('03   /   Photography',62,105);
   g.fillStyle=palette.text;g.font='bold 72px system-ui';g.fillText('Photography',58,248);
 }
 const themedPrints=[];
 function themedPaint(drawPage,w,h){
   const material=paint(drawPage,w,h);
   themedPrints.push([material,drawPage]);
   return material
 }
 const lcd=paint(paintPhotography,900,600);
 const display=plane(hinge,lcd,-4.65,0,.28,8.4,5.6);
 camera.rotation.order='YXZ';
 function turnCamera(t){
   const rise=ease(t/.4),turn=ease((t-.08)/.36),open=ease((t-.45)/.3),enter=ease((t-.76)/.24);
   camera.position.y=49*rise;
   camera.rotation.y=-.08+(pi+Math.atan2(93,390)+.08)*turn;
   camera.rotation.x=Math.atan2(126,Math.hypot(93,390))*turn;
   hinge.rotation.y=-pi*open;
   const focus=camera.localToWorld(new T.Vector3(0,4,0));
   focus.lerp(display.getWorldPosition(new T.Vector3()),.48*open+.52*ease((t-.73)/.15));
   cam.clearViewOffset();cam.zoom=1;cam.updateProjectionMatrix();focus.project(cam);
   cam.zoom=1+5.5*rise*rise-1.2*open+16*enter;
   cam.setViewOffset(208,208/1.5,focus.x*104*cam.zoom*rise,-focus.y*104/1.5*cam.zoom*rise,208,208/1.5);
   canvas.style.opacity=1-ease((t-.9)/.1);
   draw()
 }
 // Airliner, separate from its plinth
 const jetShade=shadow(40,.06,-13,36,27);const base=disc(world,metal,40,.55,-13,8.7,1.1);
 const stem=solid(world,new T.TubeGeometry(new T.CatmullRomCurve3([[40,1,-13],[41,6,-13],[46,13,-13]].map(a=>new T.Vector3(...a))),24,.63,12),metal,0,0,0);
 const jet=group(world,40,14,-13);jet.rotation.y=.65;
 // Wrap a continuous cabin texture around the tapered fuselage.
 const rotors=[];
 const body=[[-25,0],[-24.9,.48],[-24.55,1],[-23.7,1.59],[-22.6,2.04],[-21,2.51],[-19.5,2.74],[-18,2.8],[12,2.8],[15,2.64],[17,2.35],[24,.57],[25,0]];
 const hull=new T.LatheGeometry(body.map(([x,r])=>new T.Vector2(r,x)),96,pi/2);
 const uv=hull.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,(body[i%body.length][0]+25)/50,Math.floor(i/body.length)/96);
 const cabin=surfaced((g,w,h)=>{
   g.fillStyle='#e9e9e7';g.fillRect(0,0,w,h);
   for(const sign of [-1,1]){
     g.save();g.translate(0,512);g.scale(1,sign);
     g.fillStyle='#24313e';
     for(const pts of [[[31,3],[76,3],[103,119],[48,105]],[[51,111],[108,125],[166,154],[125,173],[74,151]],[[133,176],[177,157],[211,169],[190,193]]]){
       g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fill()
     }
     for(let i=0;i<43;i++){
       if([17,18,19,20].includes(i))continue;
       g.beginPath();g.roundRect(418+43*i,213,18,28,8);g.fill()
     }
     for(const x of [291,1135,1221,2295]){
       g.strokeStyle='#85888b';g.lineWidth=3;g.beginPath();g.roundRect(x,176,65,162,15);g.stroke();
       g.fillRect(x+24,214,16,22);g.fillRect(x+37,256,14,4)
     }
     g.restore()
   }
 },3072,1024,.34);
 solid(jet,hull,cabin,0,0,0).rotation.z=-pi/2;
 function foil(points,c,angle){
   const shape=new T.Shape(points.map(a=>new T.Vector2(...a)));
   const wing=solid(jet,new T.ExtrudeGeometry(shape,{depth:.22,bevelSize:.07,bevelThickness:.08,bevelSegments:2}),c,0,0,0);
   wing.rotation.x=angle;return wing
 }
 foil([[11,1],[19,10],[21.3,10],[20,1]],0xdd6022,0);
 for(const side of [-1,1]){
   foil([[-6,1],[6,21],[7.4,21],[3.6,1]],0xb7babb,side*1.52).position.y=-1;
   foil([[15,0],[22,7],[23,7],[20,0]],white,side*1.48);
   box(jet,metal,-2,-1,side*8,3,2,.34);
   // Thin flap seams, a swept tip and a rounded nacelle with a recessed fan.
   for(const offset of [0,1]){
     const seam=box(jet,0x81868a,3.68-offset*.68,-.5,side*10.3,.055,.045,15.3,.01);
     seam.rotation.order='YXZ';seam.rotation.y=side*.235;seam.rotation.x=-side*.052;
     seam.position.y+=.32
   }
   const tip=foil([[5.88,0],[7.4,0],[8.86,1.38],[8.18,1.38]],white,side*.53);
   tip.position.set(0,.04,side*20.88);
   const engine=group(jet,-3,-2.42,side*8);
   engine.rotation.z=-pi/2;
   const profile=[[-2.48,1.49],[-2.3,1.64],[-1.6,1.72],[.6,1.67],[1.68,1.46],[1.85,1.25],[1.85,.97],[-2.38,1.24],[-2.48,1.49]];
   solid(engine,new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),48),white,0,0,0);
   disc(engine,metal,0,2,0,1.05,.78);
   disc(engine,black,0,2.44,0,.86,.14);
   const lip=[[-2.26,1.645],[-2.48,1.56],[-2.54,1.39],[-2.43,1.26],[-2.1,1.22]];
   solid(engine,new T.LatheGeometry(lip.map(([x,r])=>new T.Vector2(r,x)),64),new T.MeshStandardMaterial({color:0xc2c6cc,side:T.DoubleSide,metalness:.35}),0,0,0);
   disc(engine,black,0,-2,0,1.27,.1);
   const fan=paint(g=>{
     g.translate(256,256);
     for(let i=0;i<22;i++){
       g.fillStyle='#656b74';g.beginPath();g.moveTo(45,0);g.quadraticCurveTo(160,9,229,85);g.lineTo(210,110);g.quadraticCurveTo(155,35,45,0);g.fill();g.rotate(pi/11)
     }
   },512,512);
   const rotor=plane(engine,fan,0,-2.07,0,2.45,2.45);
   rotor.rotation.x=pi/2;rotors.push(rotor);
   disc(engine,0x85898e,0,-2.15,0,.31,.35);
 }
 // Adjustable task lamp with a warm pool of light.
 const lamp=group(world,-80,0,-13),lampShade=shadow(-80,.04,-13,24,22);
 const graphite=0x414342,brass=0xcb9664;
 disc(lamp,graphite,0,.62,0,8.3,1.24);
 disc(lamp,brass,0,1.32,0,1.65,.24);
 const arm=group(lamp,0,1,0);
 box(arm,graphite,0,16,0,1.45,32,1.25,.36);arm.rotation.z=.18;
 const elbow=group(arm,0,31.7,0);
 disc(elbow,brass,0,0,0,1.48,2.1,true);
 const reach=group(elbow,0,0,0);reach.rotation.z=-1.18;
 box(reach,graphite,0,11.5,0,1.45,23,1.25,.3);
 const head=group(reach,0,23,0);head.rotation.z=1.89;head.rotation.order="ZXY";head.rotation.x=-.46;
 disc(head,brass,0,0,0,1.8,3);
 solid(head,new T.CylinderGeometry(2.5,9.1,6.6,48),graphite,0,-4.45,0);
 const bulb=new T.MeshBasicMaterial({color:0xffedcc});
 disc(head,bulb,0,-7.8,0,8.85,.36);
 // A broad, feathered cone follows the lamp head. The desktop receives
 // its shadows while the screen casts a softer, cooler fill from the lid.
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 const glow=put(head,new T.SpotLight(0xffb56d,0,270,1.21,.89,1.5),0,-8.4,0);
 glow.target=put(world,new T.Group(),6,0,10);
 glow.castShadow=true;
 glow.shadow.mapSize.set(1024,1024);
 Object.assign(glow.shadow.camera,{near:1,far:280});
 glow.shadow.bias=-.00045;
 glow.shadow.normalBias=.085;
 const displayLights=[-11,10].map(x=>put(lid,new T.PointLight(0x70baff,0,64,1.8),x,10,5));
 const spill=put(world,new T.PointLight(0xffbc73,0,106,1.8),-63,30,13);
 const reflection=put(world,new T.PointLight(0xffcb94,0,215,1.65),53,43,57);
 const [ambient,key,rim]=world.children;
 
 shell.receiveShadow=true;

 let panelBrightness=0,night=0,lightFrame;
 pose.light=(dark,instant=false)=>{
   palette=dark?nightScreen:dayScreen;
   for(const {color,day,dark:shade} of paperColors)color.setHex(dark?shade:day);
   for(const [material,drawPage] of themedPrints)repaint(material,drawPage);
   repaint(lcd,paintPhotography);
   repaint(preview,paintEngineering);
   cancelAnimationFrame(lightFrame);
   const start=performance.now(),from=night;
   function step(now){
     const t=instant?1:Math.min(1,(now-start)/520);
     night=from+(Number(dark)-from)*ease(t);
     ambient.intensity=1.76-1.62*night;
     key.intensity=1.65-1.52*night;rim.intensity=1-.48*night;
     rim.color.setRGB(1-night*.63,1-night*.39,1);
     bulb.color.setRGB(.74+.26*night,.73+.07*night,.7-.27*night);
     draw();
     if(t<1)lightFrame=requestAnimationFrame(step);else pulseWhenVisible()
   }
   step(start)
 };

 // Small stack of printed cards. Rotate the top card around its long edge.
 const cards=group(world,14,0,21),cardShade=shadow(cards.position.x,.05,21,27,19);
 cards.rotation.y=-.12;
 for(let i=0;i<7;i++)paperBox(cards,i%2?0xe7dfd1:0xfffbf5,i%2?0x454c56:0x333943,0,.14+i*.27,0,13,.25,8,.08);
 const card=group(cards,0,2.08,0);
 paperBox(card,0xfdfaf4,0x303640,0,0,0,13,.25,8,.12);
 function printPage(parent,w,h,z,drawText){
   const ink=themedPaint((g,width,height)=>{
     g.fillStyle=palette===nightScreen?palette.bg:'#fffaf3';g.fillRect(0,0,width,height);drawText(g,width,height)
   },1040,Math.round(1040*h/w));
   ink.transparent=false;ink.depthWrite=true;
   return plane(parent,ink,0,0,z,w,h)
 }
 const face=printPage(card,12.9,7.9,0,g=>{
   g.fillStyle=palette===nightScreen?palette.text:'#232729';g.font='bold 190px system-ui';g.fillText('Jeremy',86,382);
   g.fillStyle=palette===nightScreen?palette.accent:'#cc571f';g.fillRect(91,473,152,20)
 });
 face.rotation.x=-pi/2;face.position.y=.135;
 const reverse=printPage(card,12.9,7.9,0,g=>{
   g.fillStyle=palette===nightScreen?palette.accent:'#ab4518';g.font='38px system-ui';g.fillText('05   /   Contact',80,130);
   g.fillStyle=palette===nightScreen?palette.text:'#212325';g.font='bold 115px system-ui';g.fillText('Get in touch',74,305);
   g.font='48px system-ui';g.fillText('Jeremy',80,488)
 });
 reverse.rotation.x=pi/2;reverse.position.y=-.135;

 // Ring-bound calendar, with the current local month on the front.
 // Side-mounted hooks and a hinge parallel to the depth of the desktop.
 const hooks=group(world,92,-9,8);
 hooks.rotation.y=pi/2;
 const calendar=group(world,92,-9,8);
 calendar.rotation.order='YXZ';
 calendar.rotation.y=pi/2;
 calendar.scale.setScalar(1.72);
 for(const side of [-1,1]){
   const x=side*9.46;
   box(hooks,brass,x,4.6,-.65,1.15,9.9,.8,.26);
   box(hooks,brass,x,9.46,-6,1.15,.76,11.4,.3);
   disc(hooks,graphite,x,0,.1,.86,1.6,true)
 }
 const pad=group(calendar,0,0,0);
 box(pad,graphite,0,-6.8,-.29,18.5,14,.53,.16);
 paperBox(pad,0xf8f4eb,0x303640,0,-6.7,0,18,13.5,.65);
 const month=new Date(),year=month.getFullYear(),idx=month.getMonth();
 printPage(pad,17.8,13.3,.36,g=>{
   g.fillStyle=palette===nightScreen?palette.accent:'#ab4518';g.font='42px system-ui';g.fillText('06   /   Calendar',74,174);
   g.fillStyle=palette===nightScreen?palette.text:'#202121';g.font='bold 110px system-ui';g.fillText('2027 Calendar',68,376,910);
   g.font='52px system-ui';g.fillText('Jeremy',75,558)
 }).position.y=-6.7;
 const leaf=group(pad,0,0,.46);
 paperBox(leaf,0xfffaf3,0x303640,0,-6.7,0,17.9,13.4,.12);
 printPage(leaf,17.8,13.3,.08,(g,w)=>{
   g.fillStyle=palette===nightScreen?palette.accent:'#c05629';g.fillRect(0,0,w,163);
   g.fillStyle=palette===nightScreen?palette.bg:'white';g.font='bold 76px system-ui';g.fillText(month.toLocaleDateString('en',{month:'long',year:'numeric'}),58,118);
   g.textAlign='center';g.font='bold 55px system-ui';
   const offset=new Date(year,idx,1).getDay();
   for(let d=1;d<=new Date(year,idx+1,0).getDate();d++){
     const i=d+offset-1,x=100+(i%7)*140,y=260+Math.floor(i/7)*92;
     g.fillStyle=palette===nightScreen?palette.text:'#28292a';
     if(d===month.getDate()){g.fillStyle=palette===nightScreen?palette.accent:'#c05629';g.beginPath();g.arc(x,y-19,42,0,7);g.fill();g.fillStyle=palette===nightScreen?palette.bg:'white'}
     g.fillText(d,x,y)
   }
 }).position.y=-6.7;
 for(let i=-3;i<=3;i++){
   const pts=Array.from({length:17},(_,j)=>new T.Vector3(i*2.2,Math.sin(j*pi/8)*.94,Math.cos(j*pi/8)*.94));
   solid(calendar,new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.13,6),graphite,0,0,.1)
 }
 function stationery(id,t){
   const lift=ease(t/.59),flip=ease((t-.23)/.45),zoom=ease((t-.7)/.29);
   let center;
   if(id==='contact'){
     cards.rotation.y=-.12+(bearing+.12)*lift;
     card.position.set(0,2.08+27*lift,7*lift);
     card.rotation.x=-(pi/2+pitch)*flip;
     center=card.getWorldPosition(new T.Vector3())
   }else{
     calendar.rotation.x=-pitch*lift;
     // Move the viewpoint around the corner while the hooks stay fixed.
     const az=bearing+(pi/2-bearing)*lift;
     const radius=Math.hypot(home.x,home.z);
     cam.position.set(radius*Math.sin(az),home.y,radius*Math.cos(az));
     if(!t)cam.position.copy(home);
     cam.lookAt(pivot);cam.updateMatrixWorld();
     leaf.rotation.x=-pi*flip;
     center=pad.localToWorld(new T.Vector3(0,-6.7,0))
   }
   cam.clearViewOffset();cam.zoom=1;cam.updateProjectionMatrix();center.project(cam);
   cam.zoom=1+(id==='contact'?7:2.6)*lift+(id==='contact'?10:6.6)*zoom;
   cam.setViewOffset(208,208/1.5,center.x*104*cam.zoom*lift,-center.y*104/1.5*cam.zoom*lift,208,208/1.5);
   canvas.style.opacity=1-ease((t-.9)/.1);draw()
 }
 const objects={lamp,contact:cards,timeline:calendar,life:book,engineering:laptop,photography:camera,travel:jet};
 const links=[...root.querySelectorAll('a,button')];
 cam.updateMatrixWorld();world.updateMatrixWorld(true);
 const bounds=links.map(a=>{
   const id=a.hash?.slice(1)||"lamp",o=objects[id],b=new T.Box3();
   o.traverse(m=>{
     if(!m.geometry)return;
     const pts=m.geometry.attributes.position;
     for(let i=0;i<pts.count;i++)b.expandByPoint(new T.Vector3().fromBufferAttribute(pts,i).applyMatrix4(m.matrixWorld).project(cam))
   });
   if(id==='travel')b.expandByPoint(new T.Vector3(40,0,-13).project(cam));
   return [a,b]
 });
 for(const obj of Object.values(objects)){
   obj.traverse(m=>{
     if(m.isMesh&&!m.material.isMeshBasicMaterial){
       m.castShadow=true;m.receiveShadow=true
     }
   })
 }
 const aura=paint(g=>{
   const f=g.createRadialGradient(128,128,0,128,128,128);
   f.addColorStop(0,'#ffcb7a');f.addColorStop(.25,'rgba(255,168,72,.55)');
   f.addColorStop(1,'rgba(255,142,44,0)');
   g.fillStyle=f;g.fillRect(0,0,256,256)
 },256,256);
 aura.blending=T.AdditiveBlending;aura.depthTest=false;aura.opacity=0;
 const halo=plane(world,aura,0,0,0,33,27);halo.renderOrder=5;

 // Emissive windows follow the same UV layout as the cabin paint.
 cabin.emissiveMap=paint(g=>{
   g.fillStyle='#000';g.fillRect(0,0,3072,1024);
   for(const sign of [-1,1]){
     g.save();g.translate(0,512);g.scale(1,sign);
     for(let i=0;i<43;i++){
       if(i>=17&&i<=20)continue;
       g.fillStyle=i%7===4?'#856a51':'#fff';
       g.beginPath();g.roundRect(416+43*i,212,22,30,9);g.fill()
     }
     g.restore()
   }
 },3072,1024).map;
 cabin.emissive.set(0xffb766);cabin.emissiveIntensity=0;
 const lights=group(jet,0,0,0);
 const glowMap=paint(g=>{
   const f=g.createRadialGradient(64,64,0,64,64,64);
   for(const [r,a] of [[0,1],[.09,1],[.19,.48],[.45,.13],[1,0]])f.addColorStop(r,'rgba(255,255,255,'+a+')');
   g.fillStyle=f;g.fillRect(0,0,128,128)
 },128,128).map;
 function jetLight(x,y,z,color,size){
   const halo=new T.MeshBasicMaterial({map:glowMap,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
   const light=plane(lights,halo,x,y,z,size,size);
   light.renderOrder=6;
   return light
 }
 const positionLights=[
   jetLight(8.35,1.29,21.62,0xff2414,5.4),
   jetLight(8.35,1.29,-21.62,0x11ff73,5.4),
   jetLight(25,.02,0,0xfffaff,3.8)
 ];
 // Light the surface from the wingtip positions so the spill follows the plane.
 const spillLights=positionLights.map((marker,i)=>
   put(jet,new T.PointLight([0xff3322,0x29ff87,0xffeee0][i],0,30,2),marker.position.x-3,marker.position.y-4,marker.position.z));
 const indicator=new T.MeshBasicMaterial({color:0x19372e});
 disc(camera,0x141715,5.73,5.78,2.57,.42,.15,true);
 disc(camera,indicator,5.73,5.78,2.68,.29,.09,true);
 const statusGlow=plane(camera,new T.MeshBasicMaterial({
   map:glowMap,color:0x57ff9a,transparent:true,depthWrite:false,blending:T.AdditiveBlending
 }),5.73,5.78,2.75,3.6,3.6);
 statusGlow.renderOrder=6;
 const beacon=jetLight(-3,2.93,0,0xff2414,4.5);
 const landing=[-1,1].map(side=>jetLight(-4.35,-.74,side*4,0xfff5dd,5.8));
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let flight=0,pulseTimer;
 function updateAircraft(){
   lights.visible=night>0;
   cabin.emissiveIntensity=night?ease(night/.55)*1.9:0;
   indicator.color.setRGB(.01+.26*night,.04+night,.025+.41*night);
   statusGlow.material.opacity=night*.78;
   for(const [i,light] of spillLights.entries()){
     light.intensity=night&&jet.visible?ease((night-.26)/.52)*([82,74,26][i]):0
   }
   if(!lights.visible)return;
   lights.quaternion.copy(jet.quaternion).invert().multiply(cam.quaternion);
   // Only billboard the lenses, keeping their positions fixed to the airframe.
   for(const light of lights.children)light.quaternion.copy(lights.quaternion);
   lights.quaternion.identity();
   for(const light of positionLights)light.material.opacity=ease((night-.26)/.52);
   const pulse=reduced.matches?.48:.16+.84*Math.pow(.5+.5*Math.cos(performance.now()*.004),5);
   beacon.material.opacity=ease((night-.55)/.45)*pulse;
   for(const light of landing)light.material.opacity=night*ease((flight-.21)/.35)
 }
 function pulseWhenVisible(){
   clearInterval(pulseTimer);
   if(night && !reduced.matches && !document.hidden && !root.closest('section').hidden){
     pulseTimer=setInterval(()=>{
       if(!root.classList.contains('playing')&&!pose.finishIntro)draw()
     },85)
   }
 }
 new MutationObserver(pulseWhenVisible).observe(root.closest('section'),{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',pulseWhenVisible);
 reduced.addEventListener('change',()=>{pulseWhenVisible();draw()});
 // Apply small offsets only while rendering, leaving the navigation poses intact.
 const hover={lamp:0,contact:0,timeline:0,life:0,engineering:0,photography:0,travel:0};
 let desired='',frame=0,last=0;
 let pan=null;
 function draw(){
   const coverAngle=cover.rotation.z,tilt=lid.rotation.x,bank=jet.rotation.x;
   const altitude=jet.position.y,extension=lens.position.z;
   cover.rotation.z+=.23*hover.life;
   lid.rotation.x-=.095*hover.engineering;

   jet.rotation.x+=.12*hover.travel;
   jet.position.y+=1.65*hover.travel;
   lens.position.z+=2.2*hover.photography;
   glass.color.setScalar(1+1.38*hover.photography);
   const cardY=card.position.y,angle=calendar.rotation.x;
   card.position.y+=1.55*hover.contact;card.rotation.z=.09*hover.contact;
   const sway=hover.timeline;
   calendar.rotation.x-=.12*sway+.12*Math.sin(pi*sway)*sway**2*3;
   head.rotation.z=1.89-.18*hover.lamp;
   glow.intensity=(2020*night+220*hover.lamp)*Number(lamp.visible);
   reflection.intensity=night*1240*Number(lamp.visible);
   spill.intensity=night*930*Number(lamp.visible);
   for(const light of displayLights)light.intensity=night*(264+80*hover.engineering+120*panelBrightness);
   screen.color.setRGB(1,1+.55*night,1+1.3*night).multiplyScalar(1+.82*hover.engineering);
   halo.position.copy(head.localToWorld(new T.Vector3(0,-10,0)));
   halo.quaternion.copy(cam.quaternion);
   aura.opacity=night*.34*Number(lamp.visible);
   updateAircraft();
   renderView();
   card.position.y=cardY;card.rotation.z=0;calendar.rotation.x=angle;head.rotation.z=1.89;
   cover.rotation.z=coverAngle;lid.rotation.x=tilt;jet.rotation.x=bank;
   jet.position.y=altitude;lens.position.z=extension;
   screen.color.setScalar(1);glass.color.setScalar(1)
 }
 function hoverFrame(now){
   const blend=1-Math.exp(-Math.min(60,now-last)/78);
   last=now;frame=0;
   for(const key in hover){
     const target=Number(key===desired);
     hover[key]+=(target-hover[key])*(key==="timeline"?1-Math.pow(1-blend,.44):blend);
     if(Math.abs(target-hover[key])<.012)hover[key]=target;
     else if(!frame)frame=requestAnimationFrame(hoverFrame)
   }
   if(!root.classList.contains('playing'))draw()
 }
 pose.hover=id=>{
   if(id===desired)return;
   desired=id;
   if(!frame){last=performance.now();frame=requestAnimationFrame(hoverFrame)}
 };

 function resize(){
   const w=root.clientWidth;if(!w)return;
   const h=w/1.5;
   const scale=Math.min(2.5,Math.max(1.65,window.devicePixelRatio));
   renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
   for(const [a,b] of bounds){
     const x=(b.max.x+b.min.x+2)*w/4,y=(2-b.min.y-b.max.y)*h/4;
     const width=Math.max(44,(b.max.x-b.min.x)*w/2+6),height=Math.max(44,(b.max.y-b.min.y)*h/2+6);
     a.style.cssText='left:'+(x-width/2)+'px;top:'+(y-height/2)+'px;width:'+width+'px;height:'+height+'px'
   }
   draw()
 }
 root.prepend(canvas);resize();root.classList.add('live');
 const observer=new ResizeObserver(resize);observer.observe(root);
 const ease=t=>.5-.5*Math.cos(pi*Math.max(0,Math.min(t,1)));
 // Match the desk framing at the focal plane while blending into perspective.
 const runway=jet.position.clone().applyMatrix4(cam.matrixWorldInverse);
 const distance=cam.position.length();
 const bearing=Math.atan2(93,390), pitch=Math.atan2(126,Math.hypot(93,390));
 jet.rotation.order='YZX';
 function fly(t){
   const turn=ease(t/.59), bank=Math.sin(pi*turn);
   const advance=465*t*t;
   cam.clearViewOffset();cam.zoom=1;cam.updateProjectionMatrix();
   const p=ease(t/.45),m=cam.projectionMatrix.elements;
   const near=cam.near,far=cam.far;
   m[11]=-p/distance;m[15]=1-p;
   m[10]=-(2*(1-p)+(far+near)*p/distance)/(far-near);
   m[14]=near*m[10]-(1-p+near*p/distance);
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   jet.position.copy(runway);
   jet.position.x*=1-turn;
   jet.position.y+=20*bank-runway.y*turn+13*ease((t-.74)/.23);
   jet.position.z+=advance;
   jet.position.applyMatrix4(cam.matrixWorld);
   jet.rotation.set(-.43*bank+.12*ease((t-.71)/.22),.65+(pi/2+bearing-.65)*turn,
     -pitch*turn-.14*bank-.19*ease((t-.72)/.22),'YZX');
   canvas.style.opacity=1-ease((t-.87)/.11);
   draw()
 }
 // Populate the display from the same content as the Engineering section.
 const engineering=document.getElementById('engineering');
 function paintEngineering(g,w,h=850){
   g.fillStyle=palette.bg;g.fillRect(0,0,w,h);
   g.fillStyle=palette.muted;g.font='25px system-ui';
   g.fillText(engineering.querySelector('.back').textContent,88,108);
   g.fillStyle=palette.accent;g.fillText(engineering.querySelector('small').textContent,299,108);
   g.fillStyle=palette.text;g.font='bold 102px system-ui';
   g.fillText(engineering.querySelector('h1').textContent,82,250);
   let x=88;
   g.font='600 32px system-ui';
   engineering.querySelectorAll('[role="tab"]').forEach(tab=>{
     const active=tab.getAttribute('aria-selected')==='true';
     g.fillStyle=active?palette.active:palette.muted;
     g.fillText(tab.textContent,x,350);
     const width=g.measureText(tab.textContent).width;
     if(active)g.fillRect(x,372,width,5);
     x+=width+62
   });
   const article=engineering.querySelector('article:not([hidden])');
   g.fillStyle=palette.text;g.font='bold 44px system-ui';
   g.fillText(article.querySelector('h2, .project-title').textContent,88,490);
   g.font='30px system-ui';
   let line='',y=560;
   for(const word of article.querySelector('p, .project-description').textContent.split(/\s+/)){
     if(g.measureText(line+word).width>1050){g.fillText(line,88,y);y+=46;line=''}
     line+=word+' '
   }
   g.fillText(line,88,y)
 }
 const preview=paint(paintEngineering,1400,850);
 engineering.addEventListener('tabchange',()=>repaint(preview,paintEngineering));
 preview.opacity=0;
 const panel=plane(lid,preview,0,12,.445,36.6,22.2);
 panel.renderOrder=2;
 // Draw the pointer on the laptop, independent of the visitor's real cursor.
 const pointer=paint(()=>{},1024,640);
 pointer.opacity=0;
 const overlay=plane(lid,pointer,0,12,.46,36.6,22.2);
 overlay.renderOrder=1;
 function selectTurbine(t){
   pointer.opacity=ease((t-.14)/.07)*(1-ease((t-.63)/.06));
   if(!pointer.opacity)return;
   const g=pointer.map.image.getContext('2d');
   g.clearRect(0,0,1024,640);
   const aim=ease((t-.15)/.15),move=ease((t-.33)/.19);
   const x=650-412*aim+497*move,y=492-172*aim-53*Math.sin(move*pi)+18*move;
   const selected=ease((t-.26)/.07);
   g.save();
   g.globalAlpha=selected;
   g.strokeStyle='#ff995e';g.lineWidth=5;
   g.beginPath();g.ellipse(238,320,166,223,0,0,Math.PI*2);g.stroke();
   g.beginPath();g.moveTo(238,320);g.lineTo(478,320);g.stroke();
   g.fillStyle='#ff995e';g.beginPath();g.arc(238,320,11,0,7);g.fill();
   const press=Math.sin(pi*ease((t-.53)/.08));
   g.translate(690,320);g.scale(1-.055*press,1-.055*press);
   g.fillStyle=move>.72?'#ff995e':palette.bg;
   g.beginPath();g.roundRect(-212,-52,424,104,52);g.fill();
   g.fillStyle=move>.72?'#171d23':palette.text;g.textAlign='center';g.font='600 41px system-ui';
   g.fillText('Open portfolio  ↗',0,14);g.restore();
   drawCursor(g,x,y,press,ease((t-.55)/.11))
 }
 function clickBack(u){
   pointer.opacity=ease((u-.1)/.08)*(1-ease((u-.55)/.06));
   if(!pointer.opacity)return;
   const g=pointer.map.image.getContext('2d');
   g.clearRect(0,0,1024,640);
   const move=ease((u-.15)/.26),press=Math.sin(pi*ease((u-.42)/.1));
   g.save();g.translate(128,74);g.scale(1-.09*press,1-.09*press);
   g.fillStyle=move>.94?'#ff995e':palette.button;
   g.beginPath();g.roundRect(-83,-24,166,48,24);g.fill();
   g.fillStyle=move>.94?'#202121':palette.text;g.textAlign='center';g.font='600 20px system-ui';
   g.fillText('← Back to desk',0,7);g.restore();
   drawCursor(g,592-440*move,370-285*move-40*Math.sin(pi*move),press,ease((u-.45)/.13),'180,71,23')
 }
 function drawCursor(g,x,y,press,wave,color='255,255,255'){
   g.save();g.translate(x,y);
   g.strokeStyle='rgba('+color+','+(1-wave)+')';g.lineWidth=5;
   if(wave){g.beginPath();g.arc(0,0,86*wave,0,7);g.stroke()}
   g.scale(1-.24*press,1-.24*press);
   g.fillStyle='white';g.strokeStyle='#15191f';g.lineWidth=5;g.lineJoin='round';
   g.beginPath();g.moveTo(0,0);g.lineTo(5,71);g.lineTo(22,54);g.lineTo(36,83);
   g.lineTo(52,75);g.lineTo(38,47);g.lineTo(63,45);g.closePath();g.fill();g.stroke();
   g.restore();pointer.map.needsUpdate=true
 }
 function enterLaptop(t,returning){
   const align=ease(t/.32),enter=ease((t-.76)/.22);
   overlay.renderOrder=returning?3:1;
   if(returning)clickBack(1-t);else selectTurbine(t);
   laptop.rotation.y=laptopYaw+(bearing-laptopYaw)*align;
   lid.rotation.x=-.21+(.21-pitch)*align;
   const reveal=returning?ease((t-.3)/.14):ease((t-.61)/.13);
   preview.opacity=returning?ease((t-.32)/.12):ease((t-.61)/.07);
   panelBrightness=preview.opacity;
   panel.scale.setScalar(.3+.7*reveal);
   panel.position.x=returning?0:6.35*(1-reveal);
   if(returning)panel.scale.setScalar(.96+.04*reveal);
   cam.clearViewOffset();cam.zoom=1;cam.updateProjectionMatrix();
   const center=lid.localToWorld(new T.Vector3(0,12,.445)).project(cam);
   cam.zoom=1+2.65*align+2.65*enter;
   cam.setViewOffset(208,208/1.5,center.x*104*cam.zoom*align,-center.y*104/1.5*cam.zoom*align,208,208/1.5);
   canvas.style.opacity=1-ease((t-.9)/.1);
   draw()
 }
 // Read the introduction straight from the About Me section.
 const life=document.getElementById('life');
 const paper=themedPaint((g,w,h)=>{
   g.fillStyle=palette===nightScreen?palette.bg:'#fffaf0';g.fillRect(0,0,w,h);
   g.fillStyle=palette===nightScreen?palette.accent:'#ab4518';g.font='32px system-ui';
   g.fillText(life.querySelector('small').textContent,68,277);
   g.fillStyle=palette===nightScreen?palette.text:'#202121';g.font='bold 77px system-ui';
   g.fillText(life.querySelector('h1').textContent,64,397,w-128);
   g.font='37px system-ui';
   let line='',y=489;
   for(const word of life.querySelector('p').textContent.split(/\s+/)){
     if(g.measureText(line+word).width>w-140){g.fillText(line,68,y);y+=56;line=''}
     line+=word+' '
   }
   g.fillText(line,68,y);
 },900,1250);
 paper.transparent=false;paper.depthWrite=true;
 plane(book,paper,0,2.46,0,15.45,21.5).rotation.x=-pi/2;
 const home=cam.position.clone(),pivot=new T.Vector3(0,-22,0);
 function readJournal(t){
   const overhead=ease(t/.64),approach=ease(t/.55),enter=ease((t-.69)/.3);
   cover.rotation.z=3.13*ease(t/.38);
   pages.forEach((page,i)=>{
     const flip=ease((t-.115-i*.077)/.31);
     page.rotation.z=3.12*flip;
     page.position.y=2.82-i*.09+(.49+i*.18)*flip;
   });
   // Orbit to a reading angle, then move from the binding to the right page.
   const elevation=pitch+(pi/2-.001-pitch)*overhead;
   const azimuth=bearing+(-.08-bearing)*overhead;
   const radius=home.distanceTo(pivot);
   cam.position.set(Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),
     Math.cos(azimuth)*Math.cos(elevation)).multiplyScalar(radius).add(pivot);
   if(!t)cam.position.copy(home);
   cam.lookAt(pivot);cam.updateMatrixWorld();
   cam.clearViewOffset();cam.zoom=1;cam.updateProjectionMatrix();
   const center=book.localToWorld(new T.Vector3(-7.6*approach*(1-enter),2.46,-2*enter)).project(cam);
   cam.zoom=1+4.2*approach+8.6*enter;
   cam.setViewOffset(208,208/1.5,center.x*104*cam.zoom*approach,-center.y*104/1.5*cam.zoom*approach,208,208/1.5);
   canvas.style.opacity=1-ease((t-.91)/.09);
   draw()
 }
 // Carry a common close framing across the boundary between two object poses.
 const anchors={contact:new T.Vector3(cards.position.x,3,cards.position.z),timeline:new T.Vector3(92,-20,8),
   life:new T.Vector3(-57,3,21),engineering:new T.Vector3(laptop.position.x,11,laptop.position.z),
   travel:new T.Vector3(40,14,-13),photography:new T.Vector3(65,5,18)
 };
 const wide=cam.projectionMatrix.clone();
 function renderView(){
   if(!pan){renderer.render(world,cam);return}
   const {from,to,progress}=pan;
   const amount=ease((progress+.34)/.68);
   const weight=1-ease((Math.abs(progress)-.06)/.34);
   anchors.contact.y=card.position.y;
   anchors.photography.y=camera.position.y+5;
   anchors.travel.copy(jet.position);
   const center=anchors[from].clone().lerp(anchors[to],amount);
   center.y+=5*Math.sin(pi*amount);
   center.applyMatrix4(cam.matrixWorldInverse);
   const zoom=2.6-.42*Math.sin(pi*amount);
   const original=cam.projectionMatrix.clone();
   const close=wide.clone().elements;
   close[0]*=zoom;close[5]*=zoom;
   close[12]=-center.x*close[0];close[13]=-center.y*close[5];
   const m=cam.projectionMatrix.elements;
   for(let i=0;i<16;i++)m[i]+=(close[i]-m[i])*weight;
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   renderer.render(world,cam);
   cam.projectionMatrix.copy(original);
   cam.projectionMatrixInverse.copy(original).invert()
 }
 function pose(id,t,returning=false,route=null){
   pan=route;flight=id==='travel'?t:0;
   if(id==="travel")for(const rotor of rotors)rotor.rotation.z=2*pi*t*t;
   if(id==='contact'||id==='timeline')return stationery(id,t);
   if(id==='desk'){
     const pulse=Math.sin(pi*t)**2;
     cam.clearViewOffset();cam.zoom=1+.045*pulse;cam.updateProjectionMatrix();
     cam.setViewOffset(208,208/1.5,0,-2.7*pulse,208,208/1.5);
     draw();return
   }
   if(returning && id==='travel'){
     // Approach from above right, level the wings and settle on the stand.
     const lift=ease(t/.87);
     jet.position.set(40+75*t*t,14+32*lift+18*t*t,-13-39*t*t);
     jet.rotation.set(-.29*Math.sin(pi*t),.65+.25*lift,.11*lift,'YZX');
     canvas.style.opacity=1-ease((t-.74)/.26);
     draw();return
   }
   if(id==='engineering')return enterLaptop(t,returning);
   if(id==='travel')return fly(t);
   if(id==='photography')return turnCamera(t);
   if(id==='life')return readJournal(t);
 }
 // Stagger the four arrivals only on a fresh desk load.
 pose.intro=()=>{
   const arrivals=[
     [[lamp],lampShade],[[book],bookShade],[[laptop],laptopShade],
     [[cards],cardShade],[[jet,base,stem],jetShade],[[camera],cameraShade],[[calendar,hooks],null]
   ].map(([parts,shade])=>{
     const id=Object.keys(objects).find(key=>objects[key]===parts[0]);
     const title=id==='lamp'?document.querySelector('nav button'):document.querySelector('nav a[href="#'+id+'"]');
     const tile=document.querySelector('.desk-grid a[href="#'+id+'"]');
     const materials=new Map();
     const positions=parts.map(part=>{
       part.traverse(({material:m})=>{
         if(m)materials.set(m,{opacity:m.opacity,transparent:m.transparent})
       });
       return part.position.y
     });
     return progress=>{
       const fade=ease(progress*2.4),settle=1-(1-progress)**3;
       parts.forEach((part,i)=>{
         part.visible=progress>0;
         part.position.y=positions[i]+(id==="timeline"?0:6)*(1-settle);
         if(part===calendar)calendar.rotation.x=-.42*(1-settle)
       });
       title.style.opacity=progress===1?'':ease((progress-.12)/.64);
       if(tile)tile.style.opacity=title.style.opacity;
       if(shade)shade.material.opacity=settle;
       for(const [m,initial] of materials){
         m.transparent=fade<1||initial.transparent;
         m.opacity=initial.opacity*fade
       }
     }
   });
   let request,start;
   const delay=300, stagger=265, settleTime=550;
   const settledAt=delay+(arrivals.length-1)*stagger+settleTime;
   const promptFade=350, introDuration=settledAt+promptFade;
   const nameLink=document.querySelector(".name"),prompt=document.querySelector("#desk p");
   const copyright=document.querySelector("footer small"),editLink=document.querySelector(".edit-site");
   function renderIntro(ms){
     canvas.style.opacity=ease(ms/390);
     nameLink.style.opacity=ms>=390?"":canvas.style.opacity;
     const fadeIn=ease((ms-settledAt)/promptFade);
     prompt.style.opacity=ms>=introDuration?"":fadeIn;
     copyright.style.opacity=ms>=introDuration?"":.7*fadeIn;
     if(editLink)editLink.style.opacity=ms>=introDuration?"":fadeIn;
     arrivals.forEach((arrive,i)=>arrive(Math.min(1,Math.max(0,(ms-delay-i*stagger)/settleTime))));
     draw()
   }
   function tick(now){
     start??=now;
     renderIntro(now-start);
     if(now-start<introDuration)request=requestAnimationFrame(tick);
     else pose.finishIntro=null
   }
   pose.finishIntro=()=>{
     cancelAnimationFrame(request);
     renderIntro(introDuration);
     pose.finishIntro=null
   };
   renderIntro(0);
   request=requestAnimationFrame(tick)
 };
 return pose
}
