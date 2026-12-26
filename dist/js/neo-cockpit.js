/* ZN8 six-speed, right-hand drive. Local units are metres, facing -Z. */
(() => {
  'use strict';
  const N=window.TougeNeo86,T=THREE;
  const {GeometryBatch,box,rod,tube,texture}=TougeCarGeometry;
  const tau=Math.PI*2,{clamp,lerp:mix}=T.MathUtils;
  const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
  const up=[0,1,0],down=[0,-1,0],front=[0,0,-1],aft=[0,0,1];
  const ink=0x181a1e,onyx=0x24252a,graphite=0x33363b,ash=0x44474c,metal=0xb7babd;
  const thread=0xe34446,claret=0x862d36;
  const hub=[.346,.798,-.181],rake=-.334,radius=.164;
  const meter=[.346,.818,-.414],slope=-.221;
  const driverScale=.975,driverOffset=[hub[0]-.345*driverScale,.005,.217];
  const meterAngle=rpm=>Math.PI*(.5+1.5*clamp(rpm,0,9000)/9000);
  const view={eye:[.034,1.146,.286],target:[.027,.702,-.415],fov:66};

  // Switch legends, embossed trim, dial and map share one static sRGB atlas.
  // The moving readout below addresses just three quads in its digit strip.
  const tile={
    boxer:[12,9,1000,324],navi:[12,352,474,253],keys:[500,352,68,251],
    left:[583,351,122,122],fan:[716,351,122,122],right:[849,351,122,122],
    start:[582,483,112,112],mode:[707,485,112,112],lever:[834,483,124,124],
    leftPad:[610,621,126,124],rightPad:[746,621,126,124],hazard:[886,624,86,84],
    seat:[10,715,338,292],speaker:[358,716,205,205],stitch:[10,696,512,10],
    gr:[575,758,178,97],wheel:[762,754,216,158],bar:[364,933,646,78],
    airbag:[580,875,157,43]
  };
  const glyphX=d=>12+52*d;
  const uv=(id,u,v)=>{
    const [x,y,w,h]=tile[id];return [(x+w*u)/1024,1-(y+h*(1-v))/1024];
  };
  function atlas(){
    return texture(1024,1024,g=>{
      const white='#eff2f4',red='#e72d3f',grey='#868c98',amber='#ffd499',black='#070a0f';
      g.textAlign='center';g.textBaseline='middle';
      const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
      const text=(s,x,y,size,c=white,width=900,weight='bold')=>{
        g.fillStyle=c;g.font=weight+' '+size+'px Arial, sans-serif';g.fillText(s,x,y,width);
      };
      const arc=(x,y,r,c,w=0,a=0,b=tau)=>{
        g.beginPath();g.arc(x,y,r,a,b);
        if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}else{g.fillStyle=c;g.fill();}
      };
      const line=(x,y,X,Y,w,c)=>{
        g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=c;g.stroke();
      };
      const panel=(id,fn)=>{
        const [x,y,w,h]=tile[id];g.save();g.translate(x,y);
        g.beginPath();g.rect(0,0,w,h);g.clip();fn(w,h);g.restore();
      };
      fill(0,0,1024,1024,'#24262b');
      panel('boxer',(w,h)=>{
        fill(0,0,w,h,black);
        const cx=w*.5,cy=h*.5;
        for(const k of [-1,1]){
          line(47,cy+94*k,953,cy+94*k,2,'#a1adbc');
          for(let j=0;j<5;j++)for(const s of [-1,1])fill(cx+s*(398+14*j),cy+94*k-3,9,6,grey);
        }
        arc(cx,cy,148,black);arc(cx,cy,147,grey,2);
        arc(cx,cy,106,'#bd2f35',2);arc(cx,cy,99,'#4e232b',1);
        for(let i=0;i<=135;i++){
          const a=meterAngle(i*9000/135),c=Math.cos(a),s=Math.sin(a),r=i%5?118:113;
          line(cx+r*c,cy+r*s,cx+136*c,cy+136*s,i%5?2:3,i>=111?red:white);
          if(!(i%15))text(String(i/15),cx+87*c,cy+87*s,23,white,27,'500');
        }
        text('km/h',cx+41,cy+37,15);
        line(450,120,550,120,2,'#932632');line(450,211,550,211,2,'#932632');
        text('SPORT',577,245,13,red,68,'italic bold');
        text('x1000r/min',573,270,13,white,80);
        for(let i=0;i<2;i++){
          const y=103+64*i;
          fill(99,y,165,23,'#172331');fill(99,y,i?65:115,23,white);
          for(let j=0;j<4;j++){
            line(99+j*55,y,99+j*55,y+23,1,grey);
            text(String(i?50+40*j:10+2*j),99+j*55,y+34,14,white,31);
          }
          text(i?'°C':'V',285,y+34,14);
        }
        text('BATT',126,85,14,grey);text('OIL',197,221,14,grey);text('ODO     0086 km',191,284,16);
        text('OUT TEMP',783,88,15,amber);text('17°C',787,109,19,amber);
        text('5:46',879,108,20,amber);
        for(let i=0;i<2;i++){
          const y=141+i*51;
          line(755,y+12,894,y+12,2,amber);
          for(const k of [-1,1]){
            line(824+k*70,y-12,824+k*70,y+12,2,amber);
            text((i?'EF':'CH')[+(k>0)],824+k*88,y,18,amber);
          }
          for(let j=0;j<9;j++)if(i||j===4)fill(759+j*10,y-10,8,20,amber);
        }
      });
      fill(7,615,584,76,black);
      for(let i=0;i<10;i++)text(String(i),glyphX(i)+26,654,57,white,48,'500');
      // A local vector road map on the Japanese two-DIN navigation option.
      panel('navi',(w,h)=>{
        fill(0,0,w,h,'#172330');fill(0,0,w,25,'#11171d');
        text('登録地点',42,14,13);text('AUDIO',118,14,13,grey);text('FM     86.0',366,14,14);text('5:46',438,14,16);
        for(let i=0;i<12;i++){
          g.beginPath();g.moveTo(0,47+i*22);
          g.bezierCurveTo(210,27+i*10,300,90+i*36,480,34+i*22);
          g.strokeStyle='#2f444a';g.lineWidth=1;g.stroke();
        }
        g.beginPath();g.moveTo(0,51);g.bezierCurveTo(92,69,36,128,98,119);
        g.bezierCurveTo(219,133,72,175,0,184);g.fillStyle='#17497a';g.fill();
        const road=[[4,203],[127,205],[168,180],[151,165],[211,156],[209,135],[241,119],
          [306,124],[334,106],[269,89],[281,79],[334,75],[364,52],[452,38]];
        for(const [sw,c] of [[12,'#10171d'],[7,'#45d4ed']]){
          g.beginPath();for(const row of road)g.lineTo(...row);
          g.strokeStyle=c;g.lineJoin='round';g.lineWidth=sw;g.stroke();
        }
        text('山中湖',48,128,15,'#9accef');text('三国峠',380,153,21,white);
        for(const a of [200,133,323]){fill(a-14,a*.53,28,19,'#315ab6');text('730',a,a*.53+10,13);}
        arc(241,119,13,'#f1f4fa');text('▲',241,118,18,'#ed4946');
        fill(0,218,w,40,'#12181e');text('N',29,235,19,'#c7cbcc');text('三国峠  /  MIKUNI PASS',147,235,16,white,174);
        text('200 m',414,235,16,'#45d4ed');line(37,31,68,31,3,red);
      });
      panel('keys',(w,h)=>{
        fill(0,0,w,h,'#25262a');
        ['＋','VOL','−','MENU','現在地','AUDIO'].forEach((label,j)=>{
          line(4,j*42,64,j*42,2,black);text(label,34,22+42*j,j===0||j===2?22:14,white,58);
        });
      });
      for(const [i,id] of ['left','fan','right'].entries())panel(id,(w,h)=>{
        fill(0,0,w,h,'#111318');arc(61,61,55,grey,2);
        if(i===1){text('AUTO',61,43,17);for(let j=0;j<6;j++)fill(35+9*j,83-j*4,6,5+j*4,j<4?white:grey);}
        else{
          text('22.0',61,55,34,white,86,'500');text(i?'A/C':'DUAL',61,87,16);
          arc(61,61,49,'#4e96fb',4,2.60,3.73);arc(61,61,49,red,4,-.60,.54);
        }
      });
      panel('bar',()=>{
        fill(0,0,646,78,'#30343a');
        ['AUTO','OFF','A/C','DUAL','FRONT','REAR'].forEach((s,i)=>{
          const x=53+i*108;text(s,x,41,23,white,93);
          if(!i||i===2)fill(x-13,12,26,4,amber);
        });
      });
      panel('start',()=>{
        fill(0,0,112,112,'#aa212b');text('ENGINE',56,28,16);text('START',56,55,22);text('STOP',56,79,19);
      });
      panel('mode',()=>{
        fill(0,0,112,112,'#232429');text('TRACK',56,44,24,white,100,'italic bold');line(25,73,87,73,6,red);
      });
      panel('lever',()=>{
        fill(0,0,124,124,'#25272c');line(21,61,102,61,4,white);
        for(let i=0;i<4;i++){
          const x=22+26*i;line(x,44,x,i?80:61,4,white);text(i?String(2*i-1):'R',x,30,21,i?white:red);
          if(i)text(String(2*i),x,97,21);
        }
      });
      panel('hazard',()=>{
        fill(0,0,86,84,'#22242a');line(13,65,43,15,6,red);line(43,15,73,65,6,red);line(13,65,73,65,6,red);
      });
      for(const id of ['leftPad','rightPad'])panel(id,()=>{
        fill(0,0,126,124,'#20232a');arc(63,61,55,'#757a86',3);arc(63,61,27,'#91929b',2);
        ['＋','❮','−','❯',id==='leftPad'?'MODE':'OK'].forEach((s,i)=>{
          text(s,[63,20,63,106,63][i],[21,61,101,61,61][i],i===4?14:21,white,44);
        });
      });
      panel('speaker',(w,h)=>{
        fill(0,0,w,h,'#34363b');
        for(let j=0;j<25;j++)for(let i=0;i<24;i++)arc(i*9+(j%2)*4,j*8,3,'#0c0e13');
      });
      panel('seat',(w,h)=>{
        fill(0,0,w,h,'#46464c');
        for(let j=0;j<35;j++)for(let i=0;i<33;i++){
          const x=i*11+(j%2)*5,y=j*9;
          line(x,y,x+5,y-2,3,'#2d3034');line(x,y+2,x+5,y,1,'#64666c');
        }
        for(const x of [9,329]){
          line(x,0,x,h,5,'#292a2c');
          for(let y=0;y<h;y+=7)line(x+2,y,x+2,y+4,1.7,'#e94845');
        }
      });
      panel('stitch',(w,h)=>{
        fill(0,0,w,h,'#3a3739');
        for(let i=0;i<w;i+=10)line(i,5,i+7,5,3,'#ff4844');
      });
      panel('gr',(w,h)=>{
        fill(0,0,w,h,'#c1c2c4');fill(4,4,85,h-8,'#151518');fill(89,4,85,h-8,'#cd2531');
        text('G',47,53,84,white,79,'italic 900');text('R',129,53,84,white,79,'italic 900');
      });
      panel('wheel',(w,h)=>{
        fill(0,0,w,h,'#17191c');
        for(const [x,y,rx,ry,width] of [[108,79,99,71,13],[108,49,79,25,12],[108,87,24,60,13]]){
          g.beginPath();g.ellipse(x,y,rx,ry,0,0,tau);g.lineWidth=width;g.strokeStyle='#e2e2e0';g.stroke();
          g.lineWidth=3;g.strokeStyle='#fffdf9';g.stroke();
        }
      });
      panel('airbag',()=>text('SRS AIRBAG',78,22,19,'#777981',144));
    });
  }

  const rounded=(x,p)=>Math.sign(x)*Math.pow(Math.abs(x),p);
  const blend=(p,q,t)=>p.map((x,i)=>mix(x,q[i],t));
  function sample(rows,t){
    const n=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(n));
    return blend(rows[i],rows[i+1],n-i);
  }
  function faceAt(p,angle=0){
    const c=Math.cos(angle),s=Math.sin(angle);
    return (x,y,d=0)=>add(p,x,c*y-s*d,s*y+c*d);
  }
  function print(b,id,at,normal=aft,lit=true){
    b.patch(lit?'instruments':'clothInsert',1,1,at,normal,0xffffff,(u,v)=>uv(id,u,v));
  }
  function lens(b,id,at,normal=aft,lit=true,segments=20){
    const circle=(u,v)=>[v*Math.cos(tau*u),v*Math.sin(tau*u)];
    b.patch(lit?'instruments':'clothInsert',segments,1,(u,v)=>at(...circle(u,v)),normal,
      0xffffff,(u,v)=>{const [x,y]=circle(u,v);return uv(id,.5+.49*x,.5+.49*y);});
  }
  function seam(b,at,n,count=10){
    b.patch('clothInsert',count,1,at,n,0xffffff,(u,v)=>uv('stitch',u,v));
  }
  // Extrude a soft rectangular bezel along its local normal. The printable
  // surface is exactly at the last station to avoid intersecting its legend.
  function bezel(b,mat,p,w,h,depth,color,angle=0,power=.32,n=20){
    const point=faceAt(p,angle),c=Math.cos(angle),s=Math.sin(angle);
    const shape=[[.967,-depth],[1,-.27*depth],[.964,0]];
    b.patch(mat,n,2,(u,v)=>{
      const [k,d]=shape[Math.round(v*2)];
      return point(.5*w*k*rounded(Math.cos(u*tau),power),.5*h*k*rounded(Math.sin(u*tau),power),d);
    },(u,v)=>{
      const z=v<.49?0:.73,y=Math.sin(tau*u);
      return [Math.cos(tau*u),y*c-s*z,z*c+s*y];
    },color);
    b.patch(mat,n,1,(u,v)=>point(.482*w*v*rounded(Math.cos(u*tau),power),
      .482*h*v*rounded(Math.sin(u*tau),power),0),[0,-s,c],color);
  }

  function dashboard(b,skin){
    // The lower lip reaches underneath the ceramic strip at the base of the
    // windshield. The firewall closes the entire space below it to the floor.
    const profile=(q,t)=>{
      const foot=skin.canopy(-.760,.991*q),x=.745*q,a=q*q;
      return sample([
        add(foot,0,-.006,.007),[.765*q,.778-.015*a,-.719+.018*a],
        [x,.811-.016*a,-.625],[x,.828-.018*a,-.538],[x,.828-.017*a,-.489],
        [x,.817-.015*a,-.462],[x,.795-.012*a,-.448],[x,.745-.009*a,-.438],
        [x,.730-.009*a,-.433],[x,.724-.009*a,-.444],[x,.717,-.496],
        [x,.685,-.507],[x,.669,-.464],[x,.657,-.424],[x,.639,-.412],
        [x,.587,-.410],[x,.536,-.445],[x,.506,-.545],[x,.482,-.663],
        [.764*q,.465,-.688],[.764*q,.320,-.604],[.764*q,.273,-.575]
      ],t);
    };
    b.patch('trim',30,21,(u,v)=>profile(2*u-1,v),(_,v)=>v<.27?up:v<.46?aft:v<.56?[0,.4,1]:v<.90?[0,-.33,1]:aft,graphite);
    b.patch('interior',26,1,(u,v)=>add(profile(2*u-1,(2.21+.49*v)/21),0,.002,0),up,ink);
    b.patch('metal',24,1,(u,v)=>add(profile(2*u-1,(7.67+.42*v)/21),0,0,.0014),aft,0xa09d9b);
    seam(b,(u,v)=>add(profile(-.798+.61*u,(5.37+.19*v)/21),0,.0011,.001),[0,.5,1]);
    // Passenger glove box and elliptical handle.
    bezel(b,'trim',[-.361,.589,-.402],.407,.129,.063,ink,.189,.255);
    bezel(b,'trim',[-.361,.589,-.398],.398,.122,.025,0x383b40,.189,.255);
    bezel(b,'trim',[-.361,.621,-.388],.104,.027,.012,onyx,.189,.57,16);
    box(b,'trim',[-.361,.624,-.379],[.081,.012,.012],ash,.189);
    // The end registers are deep cylinders with radial vanes and bright
    // thumb controls, angled upward toward the seated occupants.
    for(const s of [-1,1]){
      const at=faceAt([s*.614,.773,-.366],-.154);
      const ring=(mat,d,h,r,R,col,n=32)=>rod(b,mat,at(0,0,d),at(0,0,d+h),r,col,n,R);
      ring('trim',-.153,.153,.071,.066,ash);
      ring('metal',-.007,.009,.061,.059,0x888b8e);
      ring('trim',.002,.002,.056,.056,ink);
      for(let j=0;j<8;j++){
        const a=tau*j/8;
        const p=(r,d)=>at(r*Math.cos(a),r*Math.sin(a),d);
        rod(b,'trim',p(.011,.009),p(.054,.005),.0027,ash,4,.0022);
      }
      ring('metal',.004,.009,.019,.018,metal,16);ring('trim',.013,.004,.015,.014,onyx,16);
      bezel(b,'trim',[s*.625,.571,-.400],.117,.156,.081,graphite,.122,.47,20);
      if(s>0){
        bezel(b,'trim',[.62,.605,-.384],.089,.059,.036,onyx,.122,.46,16);
        for(const x of [.604,.636]){
          box(b,'trim',[x,.604,-.378],[.025,.034,.012],ash,.178);
          box(b,'metal',[x,.613,-.370],[.015,.003,.003],metal);
        }
      }
      const trimEnd=skin.foot(s,-.59);
      b.patch('interior',21,1,(u,v)=>blend(profile(s,u),[trimEnd[0]*.941,.603,-.531],v),[-s,0,0],onyx);
    }
    // Steering shaft, lower instrument doors and left/right indicator stalks.
    bezel(b,'trim',[.357,.626,-.386],.433,.213,.127,graphite,-.116,.40);
    const shaft=faceAt(hub,rake);
    rod(b,'trim',shaft(0,-.020,-.32),shaft(0,0,-.047),.063,onyx,18,.047);
    for(const s of [-1,1]){
      const a=shaft(.047*s,0,-.135),q=shaft(.123*s,.021,-.119);
      rod(b,'trim',a,q,.009,onyx,8);
      rod(b,'trim',add(q,-.022*s,-.004,-.004),add(q,.014*s,.003,.002),.012,graphite,10,.014);
      rod(b,'metal',q,add(q,.002*s,.0004,.0003),.014,0x84878a,10);
    }
    const angle=-.167,start=faceAt([.197,.703,-.346],angle);
    rod(b,'trim',start(0,0,-.091),start(0,0),.027,ink,20);
    rod(b,'metal',start(0,0),start(0,0,.003),.023,metal,20);
    lens(b,'start',(x,y)=>start(.019*x,.019*y,.0035));
  }

  function binnacle(b){
    const at=faceAt(meter,slope);
    const hood=(u,v,inside)=>{
      const q=2*u-1,x=.183*rounded(Math.sin(q*Math.PI*.5),.77);
      const y=.086*Math.pow(Math.max(0,Math.cos(q*Math.PI*.5)),.66)-.017-.063*Math.abs(q)**7;
      const inset=inside?.009:0;
      return at(x*(1-inset/.181)*(1-.15*(1-v)**3),y-inset-.078*(1-v)**3,
        mix(-.18,.062-.040*q*q,v));
    };
    for(const inner of [false,true]){
      b.patch('trim',28,6,(u,v)=>hood(u,v,inner),u=>[2*u-1,inner?-1:1,0],inner?ink:onyx);
    }
    b.patch('trim',28,1,(u,v)=>blend(hood(u,1,true),hood(u,1,false),v),aft,graphite);
    seam(b,(u,v)=>add(hood(u,.933+.019*v,false),0,.0009,0),up,28);
    bezel(b,'trim',at(0,0,0),.357,.138,.107,ink,slope,.285,28);
    print(b,'boxer',(u,v)=>at(.317*(u-.5),.102708*(v-.5),.001));
  }

  function stack(b){
    const angle=-.283,p=faceAt([0,.667,-.319],angle);
    const bezelAt=(x,y,d,w,h,depth,color,mat='trim',power=.29,n=16)=>
      bezel(b,mat,p(x,y,d),w,h,depth,color,angle,power,n);
    const panel=(id,x,y,d,w,h,lit=true)=>print(b,id,(u,v)=>p(x+(u-.5)*w,y+(v-.5)*h,d),aft,lit);
    // Stepped pad follows the dashboard brow. The two centre slots share
    // a raised hazard button, and a ridge separates them from the radio.
    bezelAt(0,.004,-.011,.282,.371,.157,graphite);
    bezelAt(0,.132,.006,.269,.079,.145,ash);
    bezelAt(0,.131,.010,.245,.052,.023,ink);
    for(const s of [-1,1]){
      for(const y of [.117,.131,.145])box(b,'trim',p(.064*s,y,.012),[.101,.004,.012],ash,angle);
      for(const x of [.048,.081])box(b,'trim',p(x*s,.131,.011),[.003,.047,.005],graphite,angle);
      box(b,'metal',p(.062*s,.131,.019),[.026,.006,.006],metal,angle);
    }
    bezelAt(0,.131,.022,.037,.048,.013,graphite);
    panel('hazard',0,.131,.0225,.028,.028);
    bezelAt(0,.033,.004,.259,.144,.029,0x999d9f,'metal');
    bezelAt(0,.033,.009,.254,.139,.012,ink,'satin');
    panel('navi',.012,.033,.0098,.209,.118);
    panel('keys',-.108,.033,.0097,.025,.116);
    bezelAt(0,-.095,.003,.249,.098,.020,onyx);
    for(const [i,id] of ['left','fan','right'].entries()){
      const x=(i-1)*.075,y=-.079;
      const ring=(m,z,r,R,h,c)=>rod(b,m,p(x,y,z),p(x,y,z+h),r,c,22,R);
      ring('trim',.002,.034,.031,.013,ink);ring('metal',.013,.030,.029,.010,metal);
      ring('trim',.023,.026,.026,.002,onyx);lens(b,id,(u,v)=>p(x+.025*u,y+.025*v,.0257));
    }
    bezelAt(0,-.136,.008,.232,.035,.009,ink);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.036;
      box(b,'trim',p(x,-.136,.015),[.034,.025,.015],graphite,angle);
      box(b,'metal',p(x,-.146,.023),[.034,.004,.006],metal,angle);
      b.patch('instruments',1,1,(u,v)=>p(x+(u-.5)*.033,-.133+(v-.5)*.019,.023),aft,0xffffff,
        (u,v)=>uv('bar',(i+u)/6,v));
    }
    // Close the foot of the centre stack against the tunnel.
    box(b,'trim',p(0,-.171,-.043),[.242,.053,.086],onyx,angle);
  }

  function steering(materials,body){
    const b=new GeometryBatch(materials);
    function rim(u,v,d=0){
      const a=tau*u,t=tau*v;
      const thumb=.006*Math.max(0,Math.cos(2*a))**5;
      const r=radius+(.017+thumb+d)*Math.cos(t)-thumb;
      return [r*Math.cos(a),r*Math.sin(a),(.018+d)*Math.sin(t)];
    }
    b.patch('trim',60,10,rim,(u,v)=>[Math.cos(tau*u)*Math.cos(tau*v),Math.sin(tau*u)*Math.cos(tau*v),Math.sin(tau*v)],onyx);
    for(let j=0;j<4;j++)seam(b,(u,v)=>rim((u+j)/4,.341+.039*v,.0012),aft,16);
    for(const side of [-1,1]){
      for(const a of [.50,-.77,-1.29]){
        const at=(u,v)=>rim((side<0?.5:0)+side*(a+.013*u)/tau,v,.00045);
        b.patch('trim',1,10,at,(_,v)=>[side*Math.cos(a)*Math.cos(tau*v),Math.sin(a)*Math.cos(v*tau),Math.sin(v*tau)],ash);
      }
      b.patch('trim',12,6,(u,v)=>{
        const y=.031+.008*Math.cos(tau*v),z=.015+.006*v;
        return [side*(.052+v*.105),.005*v+y*rounded(Math.cos(u*tau),.55),-.011+z*rounded(Math.sin(u*tau),.48)];
      },u=>[0,Math.cos(tau*u),Math.sin(tau*u)],graphite);
      b.patch('metal',8,3,(u,v)=>[side*(.061+.081*u),.029+.007*v-.008*u,
        .013+.002*Math.sin(Math.PI*v)-.003*v-.003*u],[0,.4,1],0x77797d);
      const x=.105*side;
      rod(b,'trim',[x,0,.003],[x,0,.018],.028,ink,18,.025);
      lens(b,side<0?'leftPad':'rightPad',(u,v)=>[x+u*.023,v*.023,.0186],aft,false);
      for(let i=0;i<2;i++)bezel(b,'trim',[x-.012+.024*i,-.030,.007],.021,.011,.010,onyx,0,.53,12);
      // Two tapered silver struts flank the open lower spoke.
      b.patch('metal',9,3,(u,v)=>{
        const a=tau*u;
        return [side*(.035-.013*v)+(.012-.006*v)*Math.cos(a),-.045-.113*v,-.012+.014*v+.007*Math.sin(a)];
      },u=>[Math.cos(tau*u),0,Math.sin(u*tau)],0xb5b5b7);
    }
    bezel(b,'trim',[0,-.145,.010],.063,.032,.019,graphite,0,.42,16);
    print(b,'gr',(u,v)=>[(u-.5)*.034,-.145+(v-.5)*.019,.011],aft,false);
    // Circular airbag, polished outer ring, Toyota ovals and recessed lettering.
    const boss=(u,v)=>{
      const [z,r]=sample([[-.065,.049],[-.034,.073],[-.010,.080],[.014,.080],
        [.026,.074],[.030,.068],[.032,.042],[.033,.002]],v);
      return [r*Math.cos(tau*u),r*Math.sin(tau*u),z];
    };
    b.patch('trim',36,7,boss,(u,v)=>[Math.cos(u*tau),Math.sin(u*tau),v-.51],0x36393d);
    tube(b,'trim',seq(36,u=>boss(u,5/7)),.0017,ink,5);
    rod(b,'trim',[0,.007,.026],[0,.007,.035],.029,onyx,32);
    lens(b,'wheel',(x,y)=>[.028*x,.007+.020*y,.0356],aft,false,28);
    for(const [cy,w,h] of [[.007,.0254,.018],[.0144,.020,.0063],[.005,.006,.015]]){
      tube(b,'metal',seq(22,u=>[w*Math.cos(tau*u),cy+h*Math.sin(tau*u),.0361]),.0014,0xd6d6d6,5);
    }
    print(b,'airbag',(u,v)=>[(u-.5)*.040,-.039+(v-.5)*.009,.033],aft,false);
    const wheel=b.build('GR leather wheel');
    wheel.position.fromArray(hub);wheel.rotation.x=rake;body.add(wheel);
    return wheel;
  }

  function digitalMeter(materials,body){
    const lit=new GeometryBatch(materials),strip=new GeometryBatch(materials);
    // A variable index range grows the illuminated BOXER arc against the
    // printed ticks. No atlas repaint or texture upload on a frame update.
    lit.patch('needles',135,1,(u,v)=>{
      const a=meterAngle(9000*u),r=(114+21*v)*.000317;
      return [r*Math.cos(a),-r*Math.sin(a),0];
    },aft,0xffc19b);
    const ribbon=lit.build('BOXER rev band'),arc=ribbon.children[0].geometry;
    ribbon.position.fromArray(faceAt(meter,slope)(0,0,.0016));ribbon.rotation.x=slope;
    for(let i=0;i<3;i++)strip.patch('instruments',1,1,(u,v)=>[.011*(i+u-1.5),.018*(v-.5),0],
      aft,0xffffff,(u,v)=>[0,1-(625+56*(1-v))/1024]);
    const readout=strip.build('Digital km/h'),digits=readout.children[0].geometry.attributes.uv;
    readout.position.fromArray(faceAt(meter,slope)(0,0,.0017));readout.rotation.x=slope;
    body.add(ribbon,readout);
    let previous=-1;
    return (speed,rpm)=>{
      arc.setDrawRange(0,Math.round(clamp(rpm,0,9000)*135/9000)*6);
      const kmh=Math.min(999,Math.round(Math.abs(speed)*3.6));
      if(kmh===previous)return;
      previous=kmh;
      const places=kmh>=100?3:kmh>=10?2:1;
      readout.position.x=meter[0]+.0055*(places-3);
      for(let i=0;i<3;i++){
        const digit=i<3-places?10:Math.floor(kmh/(i===0?100:i===1?10:1))%10;
        for(let j=0;j<4;j++)digits.setX(i*4+j,(glyphX(digit)+(j%2?50:2))/1024);
      }
      digits.needsUpdate=true;
    };
  }

  N.cockpitControls=function cockpitControls(materials,body,driver){
    driver.scale.setScalar(driverScale);driver.position.fromArray(driverOffset);
    const wheel=steering(materials,body),update=digitalMeter(materials,body);
    function motion(steer,speed,rpm){wheel.rotation.z=steer*13.5;update(speed,rpm);}
    function night(on){
      materials.instruments.emissiveIntensity=on?.57:.39;
      materials.needles.emissiveIntensity=on?.96:.75;
    }
    motion(0,0,850);night(false);
    return {view,wheel,motion,night};
  };

  // The tunnel has a two-piece lid, pull-up handbrake, six-speed boot
  // and a rising silver surround which dives under the climate switch bank.
  function transmission(b){
    const tunnel=(u,v)=>{
      const a=u*tau,[z,h,w]=sample([[-.464,.444,.136],[-.336,.501,.133],[-.242,.491,.126],
        [-.198,.488,.121],[.174,.485,.108],[.416,.474,.108],[.515,.431,.111],[.651,.373,.115]],v);
      return [w*rounded(Math.cos(a),.29),.361+(h-.361)*rounded(Math.sin(a),.265),z];
    };
    b.patch('trim',20,7,tunnel,(u,v)=>[Math.cos(u*tau),Math.sin(u*tau),v-.5],graphite);
    box(b,'interior',[0,.344,.296],[.214,.147,.945],onyx);
    for(const s of [-1,1]){
      const lid=faceAt([s*.052,.493,.263],-Math.PI/2);
      bezel(b,'trim',lid(0,0),.099,.330,.026,0x39393c,-Math.PI/2,.33);
      seam(b,(u,v)=>lid(s*(.033+.004*v),.133-.274*u,.001),up);
      const path=[[-.266,.488,.111],[-.222,.495,.112],[-.159,.493,.111],[.025,.492,.105],[.093,.488,.099]];
      b.patch('metal',4,1,(u,v)=>{
        const [z,y,x]=sample(path,u);
        return [s*(x-.006*v),y+.002*v,z];
      },up,0xa3a09d);
    }
    bezel(b,'trim',[0,.496,.078],.058,.041,.016,onyx,-Math.PI/2);
    box(b,'metal',[0,.498,.077],[.037,.002,.005],metal);
    const shiftX=-.025;
    bezel(b,'trim',[shiftX,.496,-.134],.160,.193,.020,ink,-Math.PI/2,.44);
    bezel(b,'metal',[shiftX,.499,-.134],.143,.174,.008,metal,-Math.PI/2,.60,28);
    // Radial pleats tighten into the reverse-lockout collar.
    const boot=(u,v)=>{
      const a=u*tau,r=.020+(.046+.006*Math.sin(a*7+v*1.6)*Math.sin(v*Math.PI))*(1-v)**1.71;
      return [shiftX+r*rounded(Math.cos(a),.72),.50+.066*v,-.134+.013*v+1.19*r*rounded(Math.sin(a),.72)];
    };
    b.patch('trim',32,6,boot,u=>[Math.cos(u*tau),.9,Math.sin(u*tau)],onyx);
    for(const k of [.181,.392,.769])tube(b,'trim',seq(6,t=>boot(k,t)),.0012,claret,4);
    rod(b,'metal',[shiftX,.564,-.121],[shiftX,.585,-.121],.020,metal,16,.017);
    const knob=(u,v)=>{
      const a=tau*u,[y,r]=sample([[.580,.017],[.584,.027],[.596,.031],[.611,.030],[.619,.025],[.625,.019],[.626,0]],v);
      return [shiftX+r*Math.cos(a),y,-.121+r*Math.sin(a)];
    };
    b.patch('trim',24,6,knob,(u,v)=>[Math.cos(tau*u),v-.22,Math.sin(tau*u)],onyx);
    tube(b,'trim',seq(18,u=>knob(u,4/6)),.0013,thread,5);
    lens(b,'lever',(x,y)=>[shiftX+.018*x,.6265,-.121-.018*y],up,false,18);
    for(let i=0;i<3;i++){
      const x=shiftX+.045*(i-1);
      bezel(b,'trim',[x,.495,.010],.041,.055,.010,onyx,-Math.PI/2,.36,12);
      if(i===1)print(b,'mode',(u,v)=>[x+.037*(u-.5),.4957,.01-.042*(v-.5)],up);
      else box(b,'trim',[x,.496,.020],[.018,.002,.002],ash);
    }
    const pivot=[.079,.492,.057],point=[.083,.543,-.084],tip=[.086,.577,-.166];
    rod(b,'trim',pivot,point,.029,onyx,10,.020);
    rod(b,'trim',point,tip,.016,graphite,12,.014);
    rod(b,'metal',tip,add(tip,0,.006,-.014),.009,metal,10,.008);
    tube(b,'trim',[add(point,-.010,.012,.004),add(tip,-.009,.011,.004)],.0015,thread,4);
  }

  function footwells(b){
    box(b,'interior',[0,.257,.238],[1.54,.049,2.018],0x232428);
    box(b,'interior',[0,.483,-.705],[1.541,.464,.074],0x26272c);
    box(b,'interior',[0,.529,1.153],[1.518,.526,.108],onyx);
    for(const s of [-1,1]){
      box(b,'interior',[s*.737,.451,.224],[.071,.373,1.918],onyx);
      box(b,'interior',[s*.37,.284,-.197],[.448,.008,.597],0x313136);
      for(const sign of [-1,1]){
        box(b,'trim',[s*.37+sign*.153,.325,.228],[.023,.083,.536],ink);
        box(b,'metal',[s*.37+sign*.153,.360,.228],[.026,.011,.547],0x555556);
      }
    }
    box(b,'trim',[.363,.291,-.333],[.291,.007,.196],onyx);
    for(let i=0;i<7;i++)box(b,'trim',[.363,.297,-.416+i*.028],[.278,.004,.004],graphite);
    for(const [x,w,h,y,z] of [[.171,.057,.129,.363,-.458],[.256,.063,.056,.379,-.442],
      [.354,.063,.056,.379,-.442],[.452,.044,.099,.365,-.438]]){
      const angle=-.31,at=faceAt([x,y,z],angle);
      rod(b,'trim',at(0,0,-.018),at(0,.154,-.042),.010,ink,6);
      bezel(b,'metal',at(0,0),w,h,.021,metal,angle,.44,16);
      const n=Math.round(h/.019);
      for(let j=0;j<n;j++)for(const s of [-1,0,1]){
        const a=at(.27*s*w,(j-(n-1)*.5)*.83*h/n,.0005);
        rod(b,'trim',a,add(a,0,.0009,.002),.0047,onyx,5);
      }
    }
  }

  // The outside skins are front-facing. Close the cabin up to the bonded
  // edges from inside as well, using the actual window curves and stations.
  function lining(b,skin,{sillGlass,headGlass,glassStation}){
    for(const s of [-1,1]){
      const n=[-s,0,0];
      const edge=(z,t,d)=>{
        const low=skin.foot(s,z)[1],span=2*(skin.cabinSide(s,z,.5)[1]-low);
        const height=mix(sillGlass(z)+.019+.012*clamp((-.39-z)/.065,0,1)+.009*clamp((z-.794)/.104,0,1),headGlass(z)-.023,t);
        return skin.cabinSide(s,z,clamp((height-low)/span,.02,.985),d);
      };
      const pane=u=>mix(-.633,.969,1-(1-u)**1.38);
      b.patch('trim',42,2,(u,v)=>{
        const z=pane(u),low=skin.foot(s,z)[1];
        const p=edge(z,0,.007+.025*clamp((-.39-z)/.065,0,1));
        return blend([s*.682,low-.036,z],p,v);
      },[-s,1,0],onyx);
      b.patch('trim',42,2,(u,v)=>{
        const z=pane(u);
        return blend(edge(z,1,.007),add(skin.canopy(z,s*.937),0,-.028,0),v);
      },[-s,-.7,0],onyx);
      b.patch('trim',2,10,(u,v)=>edge(.515+.023*v+.080*u,v,.017+.006*Math.sin(Math.PI*u)),n,onyx);
      for(const side of [-1,1])b.patch('trim',5,4,(u,v)=>{
        const z=side>0?mix(.931,.996,u):mix(-.686,-.602,u);
        return edge(z,v,.008);
      },n,onyx);
      // The pillar and rear deck form a boxed return outside the fixed shelf.
      b.patch('interior',14,2,(u,v)=>{
        const z=mix(.914,1.546,u);
        const outer=skin.foot(s,z);
        return blend([s*.586,.735+.103*u,z],add(outer,-s*.017,-.015,0),v);
      },[-s,1,0],graphite);
      b.patch('interior',16,4,(u,v)=>{
        const z=mix(.928,1.565,u);
        return add(skin.cabinSide(s,z,v,.042),0,-.016,.002);
      },n,graphite);
      b.patch('interior',14,3,(u,v)=>{
        const z=mix(.804,1.54,u);
        return add(skin.canopy(z,s*mix(.896,.988,v)),0,-.033,.002);
      },[-s,-1,0],graphite);
      b.patch('trim',18,3,(u,v)=>{
        const z=mix(-.757,-.048,u);
        return add(skin.canopy(z,s*mix(.915,.997,v)),-s*.007,-.011-.019*v,.006);
      },[-s,-1,.48],graphite);
      // The narrow sail panel between the door mirror and the windshield.
      b.patch('trim',8,3,(u,v)=>{
        const z=mix(-.762,-.559,u);
        const at=skin.canopy(z,s*.965);
        return blend([s*.715,.727,z],add(at,0,-.007,0),v);
      },[-s,.3,.3],onyx);
    }
    b.patch('trim',28,3,(u,v)=>{
      const q=2*u-1,p=skin.canopy(-.731,.968*q);
      return blend([q*.749,.753,-.691],add(p,0,-.004,.004),v);
    },[0,.7,.4],onyx);
    const glass=(q,t,offset)=>{
      const z=glassStation(q,t);
      return add(skin.canopy(z,q),0,-offset,-.003);
    };
    for(const s of [-1,1])b.patch('interior',20,3,(u,v)=>{
      const q=mix(.785-.056*u**7,.94,v);
      return glass(q*s,u,.008+.014*v);
    },[-s*.3,-1,-.4],graphite);
    b.patch('interior',34,3,(u,v)=>{
      const q=(2*u-1)*.927,p=glass(q,.958-.241*q**8,.007);
      return blend(add(p,0,-.082,-.033),p,v);
    },[0,.3,-1],onyx);
  }

  function doors(b,skin){
    for(const s of [-1,1]){
      const normal=[-s,0,0],p=(x,y,z)=>[s*x,y,z];
      // Continuous sill and armrest. The shoulder turns outward to meet the
      // original side lining, including the rising quarter window in back.
      const door=(u,v)=>{
        const z=mix(-.708,1.170,u),flange=skin.foot(s,z);
        const shoulder=flange[1]-.015;
        const [x,y]=sample([[.699,.265],[.683,.375],[.695,.479],[.690,.554],
          [.691,.617],[.687,.709],[.685,shoulder-.026],[.697,shoulder-.006],
          [s*flange[0]-.019,shoulder]],v);
        return [s*(x+.026*Math.exp(-(((z-.60)/.10)**2))),y,z];
      };
      b.patch('interior',28,8,door,[-s,.38,0],graphite);
      b.patch('trim',28,3,(u,v)=>add(door(u,.735+.263*v),-s*.002,.001,0),[-s,.36,0],onyx);
      b.patch('trim',9,3,(u,v)=>{
        const y=mix(.527+.039*u,.720,v);
        return p(.679-.005*Math.sin(Math.PI*v),y,.504-.483*u-(.179-.056*u)*v);
      },normal,0x46474b);
      seam(b,(u,v)=>p(.674,.576-.049*u+.004*v,.032+.465*u),normal);
      // Recessed pull handle in a swept dark surround with a bright lock pin.
      const handle=(u,v)=>{
        const z=-.221+.179*u+.033*v;
        return p(.663+.011*Math.sin(Math.PI*v),.646+.072*v+.025*(1-u)**2,z);
      };
      b.patch('trim',8,4,handle,normal,ink);
      tube(b,'trim',seq(8,u=>handle(u,0)),.009,ash,6);
      for(const edge of [0,1]){
        b.patch('trim',1,4,(u,v)=>add(handle(edge,v),s*.035*u,0,0),[0,0,edge===0?-1:1],graphite);
        b.patch('trim',6,1,(u,v)=>add(handle(u,edge),s*.035*v,0,0),edge?up:down,graphite);
      }
      tube(b,'metal',[p(.665,.665,-.173),p(.652,.674,-.164),p(.654,.694,-.054)],.0072,metal,7);
      box(b,'trim',p(.668,.687,-.172),[.006,.007,.017],thread);
      const pad=t=>p(.652,.561+.026*t,-.139+.605*t);
      const cushion=(u,v)=>{
        const a=tau*u,t=.5-.5*Math.cos(Math.PI*v),k=Math.sin(Math.PI*v)**.27;
        return add(pad(t),.039*k*rounded(Math.cos(a),.61),.032*k*rounded(Math.sin(a),.55),0);
      };
      b.patch('trim',12,10,cushion,(u,v)=>[Math.cos(u*tau),Math.sin(u*tau),v-.5],0x3a3d41);
      seam(b,(u,v)=>add(cushion((s>0?.5:0)-s*(.037+.014*v),u),-s*.0012,.0005,0),normal);
      box(b,'trim',p(.646,.549,-.108),[.079,.043,.179],onyx);
      for(let i=0;i<(s>0?3:1);i++){
        box(b,'trim',p(.642,.573,-.158+.040*i),[.034,.014,.031],graphite,-.234);
        box(b,'metal',p(.642,.582,-.145+.040*i),[.024,.003,.003],metal);
      }
      bezel(b,'trim',p(.658,.455,.097),.074,.587,.131,onyx,-Math.PI/2,.35,20);
      bezel(b,'trim',p(.654,.456,.097),.061,.541,.005,ink,-Math.PI/2,.38,20);
      rod(b,'trim',p(.705,.44,-.298),p(.64,.44,-.298),.108,onyx,24,.089);
      lens(b,'speaker',(u,v)=>p(.639,.440+.081*v,-.298+.081*u),normal,false,24);
      // A-post returns and side rails close the headliner to the window trim.
      const rail=(z,u)=>{
        const q=skin.canopy(z,s*(.898+.092*u));
        return add(q,-s*.016,-.021-.012*Math.sin(Math.PI*u),.002);
      };
      b.patch('interior',18,5,(u,v)=>rail(mix(-.703,-.029,u),v),[-s,-1,.4],ash);
      tube(b,'trim',seq(30,u=>rail(mix(-.665,.555,u),1)),.013,onyx,6);
      const guide=skin.cabinSide(s,.562,.768,.046);
      box(b,'trim',guide,[.026,.043,.055],onyx);
      b.patch('interior',1,2,(u,v)=>add(blend(p(.612,.330,.511),guide,v),0,0,(u-.5)*.047),normal,ink);
      // Folded visors follow the bow of the existing header.
      const visor=(u,v,d)=>add(skin.canopy(-.008+.128*v,s*(.209+.595*u)),0,-.030-d,0);
      b.patch('interior',7,3,(u,v)=>visor(u,v,.017),down,ash);
      for(const edge of [0,1]){
        b.patch('trim',7,1,(u,v)=>visor(u,edge,.017*v),edge?aft:front,graphite);
        b.patch('trim',3,1,(u,v)=>visor(edge,u,.017*v),[s*(edge*2-1),0,0],graphite);
      }
      box(b,'trim',visor(.901,.217,.017),[.034,.011,.038],graphite,-.1);
      if(s<0){
        b.patch('trim',5,1,(u,v)=>visor(.169+.425*u,.209+.562*v,.018),down,onyx);
        b.patch('metal',5,1,(u,v)=>visor(.194+.375*u,.235+.512*v,.019),down,0x818587);
      }
    }
    bezel(b,'trim',[0,1.231,.048],.194,.127,.016,graphite,Math.PI/2,.35);
    for(const s of [-1,1])bezel(b,'trim',[s*.051,1.226,.036],.068,.057,.018,0x85868a,Math.PI/2,.36,12);
    box(b,'trim',[0,1.226,.073],[.044,.009,.029],onyx);
  }

  function seats(b){
    const pad=(x,rows,color,n=16,power=.53)=>{
      const at=(u,v)=>{
        const k=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(k)),t=k-i;
        const [y,w,d,z,dx=0]=rows[i].map((value,j)=>{
          const p0=rows[Math.max(0,i-1)][j],p1=value,p2=rows[i+1][j],p3=rows[Math.min(rows.length-1,i+2)][j];
          return clamp(mix(p1,p2,t*t*(3-2*t))+.5*t*(1-t)*((p2-p0)*(1-t)-(p3-p1)*t),
            Math.min(p1,p2),Math.max(p1,p2));
        });
        const a=u*tau;
        return [x+dx+w*rounded(Math.cos(a),power),y,z+d*rounded(Math.sin(a),power)];
      };
      b.patch('interior',n,(rows.length>=6?2:1)*(rows.length-1),at,(u,v)=>[Math.cos(u*tau),v-.48,Math.sin(u*tau)],color);
      return at;
    };
    // Preserve the established front and rear head restraints and the gap
    // behind them to the diagonal of the existing cage.
    const headrest=(center,radii,flare,lean,color)=>{
      const at=(u,v)=>{
        const a=tau*u,t=(v-.5)*Math.PI,vertical=Math.sin(t),span=Math.max(0,Math.cos(t))**.65;
        return [center[0]+radii[0]*span*(1+flare*vertical)*rounded(Math.cos(a),.66),
          center[1]+radii[1]*rounded(vertical,.68),
          center[2]+lean*vertical+radii[2]*span*rounded(Math.sin(a),.64)];
      };
      b.patch('interior',flare>0?34:18,flare>0?18:10,at,(u,v)=>[Math.cos(tau*u),Math.sin((v-.5)*Math.PI),Math.sin(tau*u)],color);
    };
    for(const s of [-1,1]){
      const x=s*.346;
      pad(x,[[.337,.161,.175,.210],[.357,.203,.237,.209],[.414,.203,.244,.207],
        [.472,.166,.231,.189],[.484,.154,.203,.186]],onyx);
      pad(x,[[.445,.156,.047,.357],[.565,.172,.062,.373],[.674,.180,.069,.401],
        [.772,.185,.068,.417],[.854,.190,.061,.421],[.897,.152,.054,.433],
        [.915,.127,.043,.448],[.922,.001,.001,.452]],graphite,22);
      // Separate thigh and shoulder pads flank the perforated suede insert.
      const insert=(u,v)=>{
        const [y,w,z]=sample([[.458,.129,.276],[.549,.129,.282],[.640,.118,.306],
          [.710,.124,.311],[.721,.125,.315],[.731,.125,.314],[.822,.131,.333],
          [.890,.111,.345],[.910,.089,.379]],v);
        return [x+(2*u-1)*w,y,z+.008*Math.sin(Math.PI*u)];
      };
      b.patch('clothInsert',12,8,insert,front,0xffffff,(u,v)=>uv('seat',u,v));
      for(const edge of [0,1]){
        b.patch('interior',8,2,(u,v)=>add(insert(edge,u),(.020*edge-.010)*v,0,.037*v),
          [edge?1:-1,0,-.26],graphite);
      }
      b.patch('interior',12,2,(u,v)=>add(insert(u,1),0,.005*Math.sin(Math.PI*v),.034*v),up,graphite);
      seam(b,(u,v)=>add(insert(u,.491+.019*v),0,0,-.0011),front);
      const base=(u,v)=>[x+.296*(u-.5),.506-.036*v-.009*Math.sin(Math.PI*u),-.047+.370*v];
      b.patch('clothInsert',12,4,base,up,0xffffff,(u,v)=>uv('seat',u,v));
      b.patch('interior',12,5,(u,v)=>add(base(u,0),0,-.090*v*v,-.017*Math.sin(Math.PI*v)+.017*v**5),[0,.38,-1],graphite);
      b.patch('interior',12,1,(u,v)=>add(base(u,.066+.041*v),0,.0013,0),up,0xaaa8a4);
      for(const edge of [0,1])b.patch('interior',6,2,(u,v)=>add(base(edge,u),0,-.049*v,0),[edge?1:-1,.4,0],graphite);
      for(const k of [-1,1]){
        const wing=pad(x,[[.441,.037,.064,.329,k*.157],[.524,.052,.091,.319,k*.174],
          [.638,.052,.095,.309,k*.172],[.724,.047,.091,.316,k*.164],
          [.755,.043,.082,.332,k*.160],[.818,.054,.066,.368,k*.169],
          [.856,.049,.062,.400,k*.164],[.897,.033,.049,.423,k*.145],
          [.916,.010,.018,.435,k*.114]],0x414247,16);
        const thigh=pad(x,[[.385,.044,.171,.189,k*.161],[.453,.049,.225,.179,k*.178],
          [.489,.048,.227,.176,k*.181],[.527,.033,.192,.175,k*.183],
          [.541,.007,.065,.178,k*.183],[.543,.001,.001,.178,k*.183]],ash,16);
        seam(b,(u,v)=>add(wing(.75+k*(.083+.015*v),u),k*.001,0,-.001),front,16);
        seam(b,(u,v)=>add(wing(.75-k*(.078+.016*v),u),-k*.001,0,-.001),front,16);
        seam(b,(u,v)=>add(thigh(.75+.5*u,.659+.012*v),k*.0007,.001,0),up,16);
        rod(b,'metal',[x+k*.050,.902,.459],[x+k*.050,.970,.468],.0054,metal,10);
        box(b,'trim',[x+k*.050,.918,.460],[.036,.008,.025],onyx);
      }
      headrest([x,1.026,.467],[.113,.082,.062],.055,.010,0x2d3132);
      box(b,'trim',[x+.187*s,.851,.389],[.027,.041,.052],onyx,-.155);
      box(b,'metal',[x+.192*s,.857,.366],[.022,.018,.009],0x65676c,-.155);
      bezel(b,'trim',[s*.130,.533,.210],.032,.058,.054,onyx,-1.42,.41,12);
      box(b,'trim',[s*.130,.535,.212],[.023,.009,.031],thread,.137);

      pad(.293*s,[[.317,.215,.186,.846],[.403,.242,.208,.853],[.477,.244,.209,.856],
        [.527,.207,.183,.867],[.548,.001,.001,.880]],graphite);
      pad(.28*s,[[.438,.227,.082,.963],[.629,.247,.084,1.012],[.753,.215,.076,1.065],
        [.789,.198,.051,1.087],[.797,.001,.001,1.087]],graphite);
      b.patch('clothInsert',7,4,(u,v)=>[.286*s+.289*(u-.5),.491+.262*v,
        .856+.115*v+.011*Math.sin(Math.PI*u)],front,0xbcbcc0,(u,v)=>uv('seat',u,v));
      headrest([s*.285,.806,1.087],[.118,.067,.059],-.115,.013,0x292d2e);
    }
    box(b,'interior',[0,.554,1.063],[1.084,.399,.071],onyx,.236);
    pad(0,[[.295,.133,.213,.864],[.464,.109,.193,.864],[.485,.091,.172,.864],[.497,0,0,.864]],graphite);
  }

  N.buildCockpit=N.staged(function* buildCockpit({b,materials},skin,edges){
    const map=atlas();
    materials.cloth=materials.interior;
    materials.clothInsert=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,map});
    materials.instruments=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,map,emissiveMap:map,emissive:0xfaf8ff});
    materials.needles=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,emissive:0xffceab});
    yield;
    footwells(b);doors(b,skin);lining(b,skin,edges);
    yield;
    dashboard(b,skin);binnacle(b);stack(b);
    yield;
    transmission(b);seats(b);
  });

  N.createDriver=materials=>{
    // Resolve after ae86.js has registered the shared helmeted driver.
    // Convert the nine-and-three grips into the actor's local coordinates.
    const grip=[radius,(hub[1]-driverOffset[1]),(hub[2]-driverOffset[2])].map(x=>x/driverScale);
    return TougeCarGeometry.buildDriver(new TougeCarGeometry.GeometryBatch(materials),
      {grip,helmetZ:.050,eye:[.345,1.098,.009],beltAnchor:[.630,1.150,.346],stripe:0xc53533});
  };
})();
