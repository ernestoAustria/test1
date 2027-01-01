/* Schematische, selbst gezeichnete Lernabbildungen. Keine amtlichen Grafiken. */
function drawVisual(canvas,type){
 const c=canvas.getContext('2d'),W=400,H=150;canvas.width=W*2;canvas.height=H*2;c.scale(2,2);
 const red='#d6383f',blue='#2061b6',white='#fff',dark='#203348';
 function poly(pts,fill,stroke,width=4){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.lineJoin='round';c.stroke()}}
 function rect(x,y,w,h,fill){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function line(x,y,x2,y2,stroke,w=4){c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=stroke;c.lineWidth=w;c.lineCap='round';c.stroke()}
 function circle(x,y,r,fill,stroke,width=5){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 function label(text,x,y,size,color=dark){c.font='800 '+size+'px Arial';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y)}
 function arrow(x,y,x2,y2,color=white,width=7){line(x,y,x2,y2,color,width);const a=Math.atan2(y2-y,x2-x);poly([[x2,y2],[x2-15*Math.cos(a-.52),y2-15*Math.sin(a-.52)],[x2-15*Math.cos(a+.52),y2-15*Math.sin(a+.52)]],color)}
 function car(x,y,rotate,col,name){c.save();c.translate(x,y);c.rotate(rotate);c.fillStyle=col;c.beginPath();c.roundRect(-13,-23,26,46,7);c.fill();rect(-9,-12,18,8,'#b7d0e7');rect(-9,8,18,7,'#405975');c.restore();if(name)label(name,x,y+34,12,dark)}
 function person(x,y,s=1){circle(x,y-13*s,4*s,dark);line(x,y-8*s,x,y+8*s,dark,5*s);line(x,y-3*s,x-10*s,y+1*s,dark,3*s);line(x,y-3*s,x+8*s,y+5*s,dark,3*s);line(x,y+7*s,x-8*s,y+16*s,dark,4*s);line(x,y+7*s,x+8*s,y+17*s,dark,4*s)}
 const X=200,Y=73;
 rect(0,0,W,H,'#edf1f7');
 if(type==='right'||type==='leftturn'){
  rect(0,0,W,H,'#d7e8d9');rect(155,0,90,H,'#657484');rect(0,39,W,72,'#657484');
  c.setLineDash([12,9]);line(200,0,200,39,'#dce4e9',2);line(200,111,200,150,'#dce4e9',2);line(0,75,155,75,'#dce4e9',2);line(245,75,400,75,'#dce4e9',2);c.setLineDash([]);
  car(226,127,0,'#5063e8');arrow(225,102,225,78,white,4);label('Du',270,128,13);
  if(type==='right'){car(302,55,-Math.PI/2,'#f6b454');arrow(275,56,248,56,white,4);label('Pkw',304,20,13)}
  else{car(176,23,Math.PI,'#f6b454');arrow(175,46,175,69,white,4);arrow(216,86,163,86,white,4);label('Pkw',128,18,13)}
  return;
 }
 if(type==='rescue'){rect(68,0,264,H,'#67737f');rect(67,0,4,H,white);rect(329,0,4,H,white);c.setLineDash([12,8]);line(156,0,156,H,white,2);line(244,0,244,H,white,2);c.setLineDash([]);[[99,35],[99,110],[222,35],[222,110],[309,35],[309,110]].forEach(([x,y],i)=>car(x,y,0,['#f6b454','#5063e8','#e5ebf5'][i%3]));rect(131,0,52,H,'#d5f7e4aa');arrow(157,124,157,24,'#087756',7);label('Gasse',156,75,13,'#075c43');return}
 if(type.includes('light')){rect(X-24,8,48,125,'#243545');['#f0454b','#fbc744','#22c07f'].forEach((col,i)=>circle(X,30+i*39,15,(type==='redlight'&&i===0)||(type==='yellowlight'&&i===1)?col:'#5a646e'));return}
 // Standardisierte Zeichen, vereinfacht und ohne amtliche Bildvorlage
 const R=49;
 if(type==='stop'){let pts=[];for(let i=0;i<8;i++){let a=Math.PI/8+i*Math.PI/4;pts.push([X+R*Math.cos(a),Y+R*Math.sin(a)])}poly(pts,red,white,4);label('STOP',X,Y,25,white);return}
 if(type==='yield'){poly([[X-58,Y-40],[X+58,Y-40],[X,Y+57]],red);poly([[X-43,Y-30],[X+43,Y-30],[X,Y+42]],white);return}
 if(type==='prioritysign'){poly([[X,Y-55],[X+55,Y],[X,Y+55],[X-55,Y]],white,dark,2);poly([[X,Y-42],[X+42,Y],[X,Y+42],[X-42,Y]],'#f7ce40');return}
 if(type==='oneway'){rect(X-64,Y-31,128,62,blue);arrow(X-42,Y,X+43,Y,white,9);return}
 if(type==='crosswalk'){rect(X-48,Y-48,96,96,blue);poly([[X,Y-35],[X-36,Y+34],[X+36,Y+34]],white);person(X,Y+3,.92);for(let i=-2;i<=2;i++)rect(X+i*11-3,Y+25,6,6,dark);return}
 if(['works','children','curve'].includes(type)){poly([[X,Y-59],[X-62,Y+49],[X+62,Y+49]],red);poly([[X,Y-45],[X-49,Y+39],[X+49,Y+39]],white);if(type==='children'){person(X-11,Y+14,.8);person(X+12,Y+19,.65)}if(type==='curve'){c.beginPath();c.moveTo(X-9,Y+30);c.bezierCurveTo(X-12,Y+0,X-4,Y-4,X+21,Y-12);c.strokeStyle=dark;c.lineWidth=12;c.stroke()}if(type==='works'){person(X-12,Y+12,.8);line(X-3,Y+14,X+25,Y+36,dark,4);poly([[X+13,Y+31],[X+25,Y+17],[X+43,Y+34]],dark)}return}
 if(type==='noentry'){circle(X,Y,R,red);rect(X-35,Y-9,70,18,white);return}
 if(type==='closed'||type==='speed30'){circle(X,Y,R,white,red,11);if(type==='speed30')label('30',X,Y+1,36,dark);return}
 if(type==='rightonly'||type==='roundabout'){circle(X,Y,R,blue);if(type==='rightonly')arrow(X-28,Y,X+29,Y,white,10);else for(let i=0;i<3;i++){let a=i*2*Math.PI/3-1.6;c.beginPath();c.arc(X,Y,25,a,a-1.24,true);c.strokeStyle=white;c.lineWidth=7;c.stroke();let b=a-1.24,x=X+25*Math.cos(b),y=Y+25*Math.sin(b);arrow(x-7*Math.sin(b),y+7*Math.cos(b),x+7*Math.sin(b),y-7*Math.cos(b),white,5)}return}
 if(type==='nopark'||type==='nostop'){circle(X,Y,R,blue,red,10);line(X-34,Y-34,X+34,Y+34,red,10);if(type==='nostop')line(X+34,Y-34,X-34,Y+34,red,10);return}
}
