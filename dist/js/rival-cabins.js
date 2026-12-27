// Period-specific car interiors. Only the selected car creates a texture atlas
// or geometry. Instruments and steering remain in local dashboard coordinates.
(()=>{
  'use strict';

  // GF-GC8 WRX Type R, Version V. RH drive, white-face STi instruments,
  // four-spoke airbag wheel and cherry-stitched five-speed trim.
  const {imprezaFinishes,imprezaCabin,imprezaControls}=(()=>{
    const {GeometryBatch,box,rod,tube,texture}=TougeCarGeometry;
    const tau=Math.PI*2,mix=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
    const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
    const shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
    const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
    const front=[0,0,-1],aft=[0,0,1],up=[0,1,0],low=[0,-1,0];
    const trim=0x45484e, graphite=0x32343a, coal=0x26272c, ink=0x16181b, alloy=0x999da2;
    const cherry=0xc83d48, backing=0x36373d;
    const wheel=[.345,.867,-.353], rake=-.315, radius=.165;
    const meter=[.337,.881,-.551], tilt=-.161;
    const dialYaw=t=>Math.PI*(.745+1.51*t);
    const zones={dials:[10,10,1000,336],climate:[8,359,583,172],radio:[8,541,583,241],
      momo:[596,362,211,211],shift:[826,368,174,162],logo:[604,590,372,102],
      suede:[604,704,404,302],hazard:[8,795,72,72],diff:[95,797,113,192],
      mesh:[223,797,198,198],sport:[437,797,147,91],icon:[445,910,110,92]};
    const uv=(tile,u,v)=>{
      const [x,y,w,h]=zones[tile];return [(x+w*u)/1024,1-(y+h*(1-v))/1024];
    };
    function plate(b,id,at,n=aft,lit=true,color=0xffffff){
      const q=[[0,0],[1,0],[1,1],[0,1]];
      b.face(lit?'instruments':'clothInsert',q.map(([u,v])=>at(u,v)),n,color,q.map(([u,v])=>uv(id,u,v)));
    }

    // The complete cabin shares this single sRGB atlas. The needle pivots
    // below use the same angular scale and gauge centres as the print.
    function instrumentMap(){
      return texture(1024,1024,g=>{
        const ivory='#ededdf',black='#15171c',red='#d73545',green='#98e5b5';
        g.textAlign='center';g.textBaseline='middle';
        function fill(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
        function text(s,x,y,px,c=ivory,max=900,style='bold'){
          g.fillStyle=c;g.font=style+' '+px+'px Arial, sans-serif';g.fillText(s,x,y,max);
        }
        function line(x,y,X,Y,w,c){
          g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.lineWidth=w;g.strokeStyle=c;g.stroke();
        }
        function disc(x,y,r,c,a=0,b=tau,w=0){
          g.beginPath();g.arc(x,y,r,a,b);
          if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
          else{g.fillStyle=c;g.fill();}
        }
        const tick=(x,y,a,r,R,w,c)=>line(x+r*Math.cos(a),y+r*Math.sin(a),x+R*Math.cos(a),y+R*Math.sin(a),w,c);
        fill(0,0,1024,1024,'#22252a');
        for(const [x,y,r] of [[504,180,137],[817,180,137],[119,171,72],[280,171,72]]){
          disc(x,y,r+11,'#77797e');
          disc(x,y,r+7,black);
          const silver=g.createRadialGradient(x,y,0,x,y,r);
          silver.addColorStop(0,'#fcf9ef');silver.addColorStop(.88,ivory);silver.addColorStop(1,'#a4a4a1');
          disc(x,y,r,silver);
          if(r<100){
            for(let i=0;i<=8;i++)tick(x,y,3.79+i*.233,i%4?54:45,61,i%4?2:4,i===(x<180?8:0)?red:black);
            text(x<180?'C':'E',x-47,y-7,16,black);text(x<180?'H':'F',x+47,y-7,16,black);
            text(x<180?'TEMP':'FUEL',x,y+28,14,black);
            tick(x,y,x<180?4.69:5.14,-12,54,5,red);disc(x,y,9,black);
            continue;
          }
          const tach=x===504;
          if(tach)disc(x,y,119,red,dialYaw(8/9),dialYaw(1),18);
          for(let i=0;i<=90;i++){
            const a=dialYaw(i/90),large=i%10===0,half=i%5===0;
            tick(x,y,a,large?101:half?109:118,128,large?4:half?3:2,tach&&i>=80?ivory:black);
            if(large)text(String(tach?i/10:i*2),x+84*Math.cos(a),y+84*Math.sin(a),
              tach?28:21,tach&&i>=80?red:black,41,'italic bold');
          }
          text(tach?'x1000r/min':'km/h',x,y-39,14,black,84);
          if(tach)text('STi',x,y+45,34,red,69,'italic 900');
          else{
            fill(x-51,y+32,102,31,'#535851');text('056 197',x,y+48,22,ivory,90);
          }
        }
        fill(144,39,110,36,'#261a1a');text('4:36',199,57,27,'#ffba6e');
        for(let i=0;i<7;i++)fill(655,110+i*16,14,11,['#df7a25','#ab972f','#4b8d69','#36835f','#2e7151','#276454','#46c994'][i]);
        text('LOCK',662,96,11,ivory);text('DCCD',662,237,11,ivory);
        text('AWD',192,279,22,'#878d8d');
        for(const k of [-1,1])text(k<0?'◀':'▶',638+k*48,60,26,'#496659');

        // Auto A/C with the three early rotary dials, and the two-DIN
        // Subaru cassette / CD unit with its green LCD and preset row.
        fill(0,352,595,185,'#24262a');
        for(let i=0;i<3;i++){
          const x=114+i*187,y=451;
          disc(x,y,70,'#111217');
          for(let j=0;j<=14;j++){
            const a=dialYaw(j/14);
            tick(x,y,a,57,67,4,i===1?j<7?'#4e9cfa':'#f06053':ivory);
            if(!(j%7))text([['OFF','AUTO','4'],['18','25','32'],['FOOT','AUTO','DEF']][i][j/7],
              x+80*Math.cos(a),y+80*Math.sin(a),13,ivory);
          }
          text(['FAN','A/C','MODE'][i],x,y+63,14,i===1?green:ivory);
        }
        fill(4,538,590,248,'#27282c');
        text('SUBARU',70,562,19,'#d1d6dd',112,'italic bold');
        text('LOGIC CONTROL',510,563,12);
        fill(141,554,304,24,'#0a0b10');fill(147,558,292,3,'#515256');
        fill(95,589,422,82,black);fill(105,597,402,64,'#183a33');
        text('FM  1',148,623,17,green);
        text('82.5',294,631,48,green,148,'normal');
        text('ST   MHz',453,626,17,green);
        for(let i=0;i<6;i++){
          const x=101+i*69;fill(x,678,64,31,'#3a3e45');fill(x,678,64,3,'#66686c');
          text(i+1,x+32,694,16);
        }
        for(const [i,s] of ['FM/AM','TAPE','CD','SEEK','SCAN','RPT'].entries()){
          fill(32+i*91,735,81,31,'#393b43');text(s,72+i*91,751,15);
        }
        text('VOL',53,682,13);text('TUNE',549,682,13);
        fill(597,356,211,222,'#25252a');
        disc(701,468,101,'#bcc0c2');disc(701,468,93,'#4c535c');disc(701,468,89,'#151619');
        text('momo',701,468,38,'#eee7cf',135,'italic 900');text('SRS AIRBAG',701,509,10,'#a7a5a3');
        line(645,437,717,437,7,ivory);line(715,436,749,449,7,ivory);
        fill(817,360,194,178,'#242329');
        for(let i=0;i<3;i++){
          const x=861+i*52;line(x,422,x,478,6,ivory);
          text(1+2*i,x,399,31);text(i===2?'R':2+2*i,x,500,31,i===2?'#ff6373':ivory);
        }
        line(861,449,965,449,6,ivory);
        fill(598,584,413,111,'#303036');text('STi',787,641,119,'#f34162',282,'italic 900');
        fill(2,790,82,83,'#731e2d');text('△',44,833,53);
        fill(85,792,132,210,black);text('DCCD',151,813,24);
        text('LOCK',151,845,17);text('FREE',151,971,18);
        for(let i=0;i<7;i++)fill(120,864+i*12,62,5,i===0?red:ivory);
        fill(218,791,212,212,'#35373e');
        for(let j=0;j<32;j++)for(let i=0;i<32;i++)disc(223+i*6.35+(j%2)*3,797+j*6.35,2.23,black);
        fill(433,792,155,101,'#2a2c30');text('STi',511,831,55,red,103,'italic 900');
        text('SUBARU TECNICA',511,871,11);
        fill(436,900,125,110,'#26272c');text('AUTO',500,962,28);
        // Fixed seed: repeatable mottling of the synthetic suede.
        fill(600,700,421,317,'#8a868a');
        let seed=8273;
        const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
        for(let i=0;i<10800;i++)fill(600+rand()*416,700+rand()*312,1+rand()*2,rand()*4,
          i%2?'rgba(40,32,49,.13)':'rgba(244,239,223,.14)');
      });
    }
    function imprezaFinishes(std){
      const map=instrumentMap();
      return {
        instruments:std(.59,.035,{map,emissiveMap:map,emissive:0xfff9ef,emissiveIntensity:.36}),
        clothInsert:std(.91,.003,{map}),
        needles:std(.50,.04,{emissive:0xff370e,emissiveIntensity:.21})
      };
    }

    const rounded=(x,p=.48)=>Math.sign(x)*Math.abs(x)**p;
    const sample=(rows,t)=>{
      const x=t*(rows.length-1),i=Math.min(Math.floor(x),rows.length-2);
      return between(rows[i],rows[i+1],x-i);
    };
    const panelPoint=([x,y,z],a)=>(u,v,d=0)=>[
      x+u,y+v*Math.cos(a)-d*Math.sin(a),z+v*Math.sin(a)+d*Math.cos(a)];
    // Two rolled shoulders around a flat, rounded-rectangular control face.
    function bezel(b,mat,base,w,h,d,color,tilt=0,corner=.33,steps=20){
      const at=panelPoint(base,tilt);
      const edge=(u,v)=>{
        const a=u*tau,k=1-.058*v*v;
        return at(.5*w*rounded(Math.cos(a),corner)*k,.5*h*rounded(Math.sin(a),corner)*k,d*(1-(1-v)**2));
      };
      b.patch(mat,steps,2,edge,u=>[Math.cos(tau*u),Math.sin(tau*u),.25],color);
      // Tessellate the cap from the centre, so the latch and adjacent
      // vent shadows never streak across a broad glovebox cover.
      b.patch(mat,steps,w>.15?3:1,(u,v)=>between(at(0,0,d),edge(u,1),v),aft,color);
    }
    function pad(b,x,rows,color,mat='cloth',power=.54,steps=18){
      b.patch(mat,steps,rows.length-1,(u,v)=>{
        const [y,w,d,z,dx=0]=sample(rows,v),a=tau*u;
        return [x+dx+w*rounded(Math.cos(a),power),y,z+d*rounded(Math.sin(a),power)];
      },(u,v)=>[Math.cos(u*tau),v-.48,Math.sin(u*tau)],color);
    }

    function dashboard(b,c){
      const section=(q,t)=>{
        const heel=c.roof(0,.984*q),edge=q*q,x=heel[0];
        const y=.856-.022*edge, bow=.026*edge;
        return sample([
          shift(heel,0,.009,.024),shift(heel,0,-.005,.038),
          [x,y,-.865+.115*edge],[x,y,-.751+.049*edge],
          [x,y+.004,-.679+bow],[x,y-.004,-.611+bow],
          [x,y-.020,-.572+bow],[x,y-.042,-.556+bow],
          [x,y-.118,-.544+bow],[x,y-.134,-.550+bow],
          [x,y-.143,-.576+bow],[x,y-.151,-.549+bow],
          [x,y-.255,-.576+bow],[x,y-.277,-.604+bow],
          [x,y-.287,-.771+bow]
        ],t);
      };
      b.patch('trim',28,14,(u,v)=>section(2*u-1,v),(_,v)=>v<=.42?up:v>.90?low:aft,trim);
      b.patch('trim',28,1,(u,v)=>shift(section(2*u-1,v/14),0,.0004,.0003),up,ink);
      b.patch('trim',26,1,(u,v)=>section(2*u-1,(9.6+.94*v)/14),aft,coal);
      // Recessed defroster grille over the scuttle, with a level pad
      // at x=55 mm for the water cup, clear of both screen and vents.
      for(const k of [-1,1]){
        b.patch('trim',12,1,(u,v)=>shift(section(k*(.208+.603*u),(1.74+v*.23)/14),0,.0014,0),up,ink);
        b.patch('trim',10,1,(u,v)=>shift(section(k*(.217+.572*u),1.886/14),0,.0021,v*.002),up,alloy);
        const side=[k*.601,.841,-.650];
        b.patch('trim',14,2,(u,v)=>shift(side,.046*v*Math.cos(u*tau),.0017-.004*v*Math.sin(u*tau),
          .027*v*Math.sin(u*tau)),up,ink);
        for(let j=-1;j<=1;j++)box(b,'trim',shift(side,0,.002-.001*j,.008*j),[.074,.003,.002],graphite);
      }
      // Upper passenger storage door with inset latch; separate lower glovebox.
      bezel(b,'trim',[-.338,.782,-.568],.399,.131,.023,ink,-.142,.41,28);
      bezel(b,'trim',[-.338,.783,-.547],.393,.126,.008,0x4b4e53,-.142,.41,28);
      bezel(b,'trim',[-.338,.766,-.537],.063,.035,.008,coal,-.142,.42,16);
      box(b,'trim',[-.338,.765,-.526],[.046,.021,.006],trim,-.142);
      bezel(b,'trim',[-.340,.628,-.571],.418,.146,.019,ink,.188,.38,24);
      bezel(b,'trim',[-.340,.628,-.555],.407,.136,.012,trim,.188,.38,24);
      bezel(b,'trim',[-.340,.656,-.538],.100,.030,.008,ink,.188,.36,12);
      box(b,'trim',[-.340,.660,-.529],[.078,.013,.006],graphite,.188);
      bezel(b,'trim',[.365,.624,-.577],.407,.168,.023,graphite,.208);

      // Left and right face registers flank the split centre vent.
      function register(x,y,z,w,h){
        bezel(b,'trim',[x,y,z-.029],w+.016,h+.015,.026,0x55585c,-.11,.34);
        bezel(b,'trim',[x,y,z-.009],w,h,.011,ink,-.11,.31);
        const at=panelPoint([x,y,z],-.11);
        for(let j=-2;j<=2;j++){
          box(b,'trim',at(0,j*h/6,.005),[w*.89,.003,.007],0x494b4e,-.165);
        }
        for(const k of [-1,1])box(b,'trim',at(k*w*.22,0,.003),[.002,h*.76,.002],graphite,-.11);
        box(b,'trim',at(0,0,.011),[.027,.007,.008],0x8c8e92,-.11);
      }
      for(const k of [-1,1])register(.615*k,.774,-.495,.105,.079);
      bezel(b,'trim',[.615,.655,-.546],.143,.067,.035,graphite);
      for(let j=-1;j<=1;j++){
        box(b,'trim',[.615+.037*j,.655,-.507],[.034,.045,.012],ink);
        box(b,'trim',[.615+.037*j,.656,-.500],[.030,.041,.006],0x414347);
      }
      // Dash-top lidded pocket and the satin radio/HVAC stack. The centre
      // fascia tips forward as it rises and meets the shifter surround.
      box(b,'trim',[0,.853,-.634],[.222,.012,.162],ink,.075);
      box(b,'trim',[0,.858,-.634],[.215,.015,.158],trim,.075);
      bezel(b,'trim',[0,.836,-.558],.222,.046,.032,trim,-.12);
      bezel(b,'trim',[0,.846,-.528],.057,.021,.009,ink,0,.55,12);
      box(b,'trim',[0,.841,-.516],[.041,.010,.009],0x65676a);
      box(b,'trim',[0,.781,-.529],[.218,.110,.068],graphite,-.11);
      for(const k of [-1,1])register(.052*k,.787,-.483,.093,.078);
      const angle=-.294,stack=panelPoint([0,.602,-.429],angle);
      box(b,'trim',stack(0,0,-.086),[.226,.284,.166],graphite,angle);
      bezel(b,'trim',stack(0,.005,-.021),.225,.294,.020,0x85888d,angle,.208);
      bezel(b,'trim',stack(0,.011,-.003),.208,.239,.006,ink,angle,.22);
      // Cup-holder bar and warning switch just under the vents.
      box(b,'trim',stack(-.017,.129,.004),[.143,.014,.008],coal,angle);
      box(b,'trim',stack(-.017,.129,.009),[.079,.005,.003],0x626369,angle);
      box(b,'trim',stack(.082,.129,.008),[.024,.021,.009],0x642630,angle);
      plate(b,'hazard',(u,v)=>stack(.071+.022*u,.119+.020*v,.013));
      plate(b,'climate',(u,v)=>stack(.188*(u-.5),.044+.062*v,.005));
      plate(b,'radio',(u,v)=>stack(.188*(u-.5),-.050+.086*v,.005));
      const knob=(x,y,r,a)=>{
        rod(b,'trim',stack(x,y,.005),stack(x,y,.016),r,0x414246,16,r*.95);
        rod(b,'trim',stack(x,y,.016),stack(x,y,.019),r*.92,coal,14,r*.85);
        const P=(u,v)=>stack(x+r*(u*Math.cos(a)+v*Math.sin(a)),
          y+r*(v*Math.cos(a)-u*Math.sin(a)),.0192);
        b.face('trim',[P(-.08,.25),P(.08,.25),P(.08,.78),P(-.08,.78)],aft,0xdeddd9);
      };
      for(let j=0;j<3;j++)knob(.060*(j-1),.073,.016,[-1.32,-.43,.89][j]);
      for(const k of [-1,1])knob(.080*k,.002,.009,.25);
      box(b,'trim',stack(.018,-.078,.008),[.134,.031,.009],graphite,angle);
      box(b,'trim',stack(.018,-.068,.014),[.102,.006,.004],coal,angle);
      rod(b,'trim',stack(-.071,-.078,.006),stack(-.071,-.078,.023),.014,coal,12,.012);
      plate(b,'sport',(u,v)=>stack(-.026+.052*u,-.134+.027*v,.003));
      // Foot controls in the right well, plus a ribbed clutch rest.
      box(b,'trim',[.173,.405,-.635],[.068,.137,.018],graphite,-.619);
      for(let j=-2;j<=2;j++)box(b,'trim',[.173+.010*j,.406,-.624],[.004,.115,.004],ink,-.619);
      for(const [x,y,w,h] of [[.270,.434,.060,.061],
        [.368,.434,.067,.064],[.473,.427,.050,.098]]){
        rod(b,'metal',[x,.581,-.692],[x,y,-.675],.007,graphite,5);
        box(b,'trim',[x,y,-.658],[w,h,.014],ink,-.36);
        for(let i=-2;i<=2;i++)box(b,'trim',[x,y+.011*i,-.650-.004*i],[w-.010,.003,.004],trim,-.36);
      }
    }

    function binnacle(b){
      const at=panelPoint(meter,tilt);
      const contour=[[-.215,-.086],[-.209,.004],[-.194,.051],[-.171,.071],[-.129,.082],
        [-.064,.090],[.012,.092],[.079,.088],[.136,.079],[.168,.064],[.189,.039],[.202,-.017],[.206,-.087]];
      function shroud(u,v,inner){
        const [x,y]=sample(contour,u),depth=.074-.239*v;
        return at(x*(1-.17*v)*(inner?.938:1),mix(y-(inner?.011:0),-.050,v*v),
          depth-.010*(x/.21)**2);
      }
      const n=contour.length-1;
      const normal=u=>{const [x,y]=sample(contour,u);return [x*Math.abs(x)*16,y+.115,0];};
      b.patch('trim',n,6,(u,v)=>shroud(u,v,false),normal,trim);
      b.patch('trim',n,1,(u,v)=>between(shroud(u,0,true),shroud(u,0,false),v),aft,graphite);
      b.patch('trim',n,2,(u,v)=>shroud(u,.43*v,true),u=>normal(u).map(x=>-x),coal);
      b.patch('trim',n,1,(u,v)=>{
        const p=shroud(u,.314,true);return at(p[0]-meter[0],mix(-.081,p[1]-meter[1]-.002,v),-.002);
      },aft,0x1c1f23);
      plate(b,'dials',(u,v)=>at(.344*(u-.5),.1156*(v-.5)));
      for(const [dx,dy,r] of [[-.002,.0,.050],[.1056,.0,.050],[-.135,.0025,.0275],[-.079,.0025,.0275]]){
        b.patch('trim',32,2,(u,v)=>{
          const a=tau*u,w=r+.0027*v;return at(dx+w*Math.cos(a),dy+w*Math.sin(a),.004*Math.sin(Math.PI*v)+.0005);
        },aft,0x626468);
      }
      // Steering-column shroud, wiper and turn-indicator stalks.
      rod(b,'trim',[wheel[0],.762,-.563],[wheel[0],.848,-.396],.063,graphite,16,.045);
      bezel(b,'trim',[wheel[0],.829,-.462],.136,.096,.044,coal,-.304);
      for(const k of [-1,1]){
        const p=[wheel[0]+k*.134,.845,-.428];
        rod(b,'trim',[wheel[0]+k*.031,.826,-.463],p,.010,coal,9,.008);
        rod(b,'trim',shift(p,-k*.020,0,0),shift(p,k*.027,.004,.004),.013,graphite,12,.016);
        for(const t of [.005,.012,.018])rod(b,'trim',shift(p,k*t,.002,.003),shift(p,k*(t+.002),.002,.003),.015,t===.005?0x85878a:coal,8);
      }
    }

    function transmission(b){
      box(b,'cloth',[0,.381,-.015],[.235,.129,1.293],backing);
      box(b,'trim',[0,.441,-.077],[.199,.047,.771],graphite);
      box(b,'trim',[0,.465,-.258],[.205,.011,.346],0x85878c);
      box(b,'trim',[0,.470,-.186],[.169,.014,.177],ink);
      box(b,'trim',[0,.473,-.359],[.172,.013,.101],coal);
      box(b,'trim',[0,.479,-.359],[.158,.006,.088],ink);
      const rows=[[.475,.077],[.493,.060],[.500,.048],[.512,.053],[.520,.037],
        [.531,.044],[.537,.025],[.552,.029],[.569,.016],[.579,.014]];
      const boot=(u,v,d=0)=>{
        const a=tau*u,[y,r]=sample(rows,v),fold=Math.sin(Math.PI*v);
        const w=r+d+.006*Math.sin(4*a+v*7)*fold;
        return [w*rounded(Math.cos(a),.57),y+.008*fold*Math.sin(2*a+v*4),
          -.186+v*.024+w*rounded(Math.sin(a),.57)];
      };
      b.patch('trim',24,rows.length-1,boot,u=>[Math.cos(u*tau),.53,Math.sin(u*tau)],coal);
      for(const k of [0,.5])b.patch('trim',1,rows.length-1,(u,v)=>boot(k+.127+u*.009,v,.001),
        k===0?aft:front,0x984043);
      rod(b,'metal',[0,.572,-.162],[0,.594,-.162],.014,alloy,12);
      pad(b,0,[[.580,.012,.012,-.162],[.590,.024,.022,-.162],[.610,.032,.030,-.162],
        [.627,.029,.028,-.162],[.635,.019,.018,-.162],[.636,0,0,-.162]],0x28282c,'trim',.746,20);
      b.patch('instruments',20,2,(u,v)=>[.017*v*Math.cos(u*tau),.6367-.0008*v*v,-.162-.017*v*Math.sin(u*tau)],
        up,0xffffff,(u,v)=>uv('shift',.5+.488*v*Math.cos(u*tau),.5+.488*v*Math.sin(u*tau)));
      // The handbrake and knurled DCCD thumbwheel live between the seats.
      box(b,'trim',[0,.466,.041],[.179,.024,.213],graphite);
      box(b,'trim',[.039,.480,.031],[.052,.012,.177],ink);
      rod(b,'trim',[.039,.486,.093],[.039,.518,.041],.020,0x28282c,10);
      rod(b,'trim',[.039,.518,.041],[.039,.548,-.086],.015,0x242428,12,.017);
      rod(b,'metal',[.039,.548,-.086],[.039,.550,-.099],.009,alloy,8);
      plate(b,'diff',(u,v)=>[-.074+.046*u,.479,.044-.084*v],up);
      rod(b,'trim',[-.064,.479,.004],[-.039,.479,.004],.016,graphite,14);
      for(let j=-2;j<=2;j++)
        box(b,'trim',[-.051,.495-.0006*j*j,.004+j*.004],[.021,.002,.001],alloy);
      box(b,'trim',[0,.498,.243],[.198,.142,.215],coal);
      pad(b,0,[[.553,.097,.102,.241],[.570,.098,.105,.241],[.584,.085,.094,.241],
        [.587,.078,.088,.241],[.588,.043,.041,.241],[.588,0,0,.241]],trim,'trim',.31,16);
    }

    function seats(b){
      for(const k of [-1,1]){
        const x=k*.345;
        box(b,'trim',[x,.362,.076],[.364,.093,.452],ink);
        for(const sign of [-1,1])box(b,'metal',[x+sign*.154,.349,.084],[.024,.036,.593],0x47494e);
        pad(b,x,[[.373,.175,.189,.075],[.408,.214,.242,.068],[.457,.211,.237,.059],
          [.472,.169,.212,.050],[.474,.002,.002,.051]],backing,'cloth',.42,20);
        // The inner surfaces and shoulder bolsters share stations; the
        // returning seam meets a single dark seatback rather than a shell
        // pushed through the suede. All dimensions are in vehicle space.
        const rows=[[.429,.188,.141,.254,.139],[.532,.209,.134,.267,.135],
          [.626,.203,.127,.291,.122],[.766,.193,.148,.329,.111],
          [.885,.216,.166,.362,.118],[.958,.222,.163,.375,.136],
          [1.003,.192,.189,.386,.133],[1.047,.142,.205,.392,.118],
          [1.091,.116,.212,.396,.111],[1.169,.114,.231,.401,.101],
          [1.206,.096,.254,.388,.087],[1.221,.054,.277,.363,.047],
          [1.225,.002,.315,.319,.001]].map(([y,w,f,r,sw])=>{
            const offset=.086+.035*clamp((y-.90)*3.1,0,1);
            return [y,w,f-offset,r-offset,sw];
          });
        // Round the outside seams between stations, preserving endpoints.
        const n=rows.length-1;
        const section=v=>{
          const x=v*n,i=Math.min(Math.floor(x),n-1),t=x-i;
          const l=rows[Math.max(0,i-1)],a=rows[i],z=rows[i+1],r=rows[Math.min(n,i+2)];
          return a.map((p,j)=>mix(p,z[j],t*t*(3-2*t))+
            .5*t*(1-t)*((z[j]-l[j])*(1-t)-(r[j]-p)*t));
        };
        const back=(u,v)=>{
          const [y,w,f,r]=section(v),a=Math.PI*u;
          return [x+w*rounded(Math.cos(a)),y,f+(r-f)*(.39+.61*rounded(Math.sin(a)))];
        };
        b.patch('cloth',12,n*2,back,u=>[Math.cos(Math.PI*u),0,Math.sin(Math.PI*u)],backing);
        const centre=(u,v)=>{
          const [y,,f,r,sw]=section(v),t=u*2-1;
          const curve=(r-f)*(.255-.093*t*t),seam=.004*Math.sin(v*tau*3);
          return [x+t*sw,y,f+curve+seam];
        };
        b.patch('clothInsert',8,12,(u,v)=>centre(u,6*v/n),front,0xffffff,
          (u,v)=>uv('suede',u,v));
        b.patch('cloth',8,(n-6)*2,(u,v)=>centre(u,(6+v*(n-6))/n),front,backing);
        // A broad outer red stripe is visible at the hip and narrows
        // over the shoulders. Use separate joins so it never floats.
        function bolster(side,u,v){
          const [y,,f]=section(v),inner=centre(side,v),edge=back(1-side,v);
          return sample([inner,[mix(inner[0],edge[0],.32),y,f+.016],
            [mix(inner[0],edge[0],.61),y,f-.008],[mix(inner[0],edge[0],.88),y,f+.001],edge],u);
        }
        for(const side of [0,1]){
          const dir=side?1:-1;
          for(const [i,j,a,d,col] of [[0,1,0,7,backing],[1,3,0,7,cherry],[3,4,0,7,backing],[0,4,7,n,backing]]){
            b.patch('cloth',j-i,2*(d-a),(u,v)=>bolster(side,mix(i,j,u)/4,mix(a,d,v)/n),
              u=>[(mix(i,j,u)/4-.64)*dir,0,-.439],col);
          }
          tube(b,'cloth',seq(14,t=>shift(bolster(side,.25,7*t/n),0,0,-.001)),.0016,0xc45357,4);
        }
        b.patch('clothInsert',6,3,(u,v)=>{
          const sw=section((8.15+.455*v)/n)[4];
          const q=(.5-u)*.125/sw;return shift(centre(.5+.5*q,(8.15+.455*v)/n),0,0,-.002);
        },front,0xffffff,(u,v)=>uv('logo',u,v));
        const cushion=(u,v)=>{
          const t=u*2-1,r=.129-.012*v;
          return [x+t*r,.481+.013*(1-v)+.006*t*t+.004*Math.sin(v*4*Math.PI),mix(-.169,.089,v)];
        };
        b.patch('clothInsert',8,10,cushion,up,0xffffff,(u,v)=>uv('suede',u,v));
        for(const side of [0,1]){
          const direction=side*2-1;
          const hip=(u,v)=>{
            const p=cushion(side,v),z=p[2],q=Math.sin(v*Math.PI);
            return sample([p,[x+direction*.151,.506+.011*q,z],[x+direction*.177,.515+.012*q,z],
              [x+direction*.202,.505+.009*q,z],[x+direction*.214,.469,z],
              [x+direction*.203,.435,z]],u);
          };
          for(const [i,j,col] of [[0,1,backing],[1,3,cherry],[3,5,backing]])
            b.patch('cloth',j-i,10,(u,v)=>hip(mix(i,j,u)/5,v),u=>[direction*mix(i,j,u)/5,1,0],col);
          b.patch('cloth',5,1,(u,v)=>shift(hip(u,0),0,-.054*v,-.002*v),front,backing);
        }
        const clip=[k*.112,.522,.086];
        box(b,'trim',clip,[.029,.071,.044],coal,.086);
        box(b,'trim',shift(clip,0,.035,0),[.020,.010,.032],cherry,.086);
      }
    }

    function backSeat(b,c){
      const tray=(q,v)=>{
        const heel=c.roof(3,q*.984),end=shift(heel,0,.014,-.035);
        const nose=[q*.697,.882+.018*Math.exp(-(((Math.abs(q)-.57)/.24)**2)),.964-.053*q*q];
        const p=between(nose,end,v);p[1]-=.006*Math.sin(Math.PI*v);return p;
      };
      b.patch('cloth',24,5,(u,v)=>tray(2*u-1,v),up,0x36383d);
      b.patch('trim',24,2,(u,v)=>shift(tray(2*u-1,.96+.04*v),0,.001,0),up,ink);
      // Share the tray's 24 divisions so the seat back joins it without pinholes.
      b.patch('cloth',24,4,(u,v)=>between([.665*(2*u-1),.334,.675],tray(2*u-1,0),v),front,backing);
      pad(b,0,[[.339,.594,.115,.690],[.443,.610,.196,.682],[.477,.556,.179,.691],
        [.480,.003,.002,.695]],backing,'cloth',.33,20);
      for(const k of [-1,1]){
        const x=.291*k;
        pad(b,x,[[.437,.248,.074,.747],[.656,.247,.082,.807],[.790,.232,.080,.874],
          [.863,.211,.056,.900],[.875,.011,.004,.903]],backing,'cloth',.45,16);
        const face=(u,v)=>[x+(2*u-1)*(.177-.035*v),.487+.358*v,
          .626+.162*v+.004*Math.cos(v*tau*2)+.011*(2*u-1)**2];
        b.patch('clothInsert',6,10,face,front,0xb3b2be,(u,v)=>uv('suede',u,v));
        b.patch('clothInsert',6,5,(u,v)=>shift(face(u,0),0,-.005+.005*v,-.142*v),up,0xb3b2be,
          (u,v)=>uv('suede',u,.6*v));
        for(const edge of [0,1])b.patch('cloth',4,10,(u,v)=>
          shift(face(edge,v),.069*(edge*2-1)*u,0,.058*u**2-.035*Math.sin(u*Math.PI)),front,backing);
        pad(b,x,[[.792,.168,.053,.871],[.868,.163,.078,.89],[.914,.151,.069,.908],
          [.939,.117,.049,.919],[.945,.002,.002,.923]],graphite,'cloth',.62,14);
        b.patch('trim',16,3,(u,v)=>shift(tray(k*.648+.124*v*Math.cos(tau*u),.57+.194*v*Math.sin(tau*u)),
          0,.003+.009*(1-v*v),0),up,coal);
        b.patch('trim',16,1,(u,v)=>shift(tray(k*.648+(.118+.008*v)*Math.cos(tau*u),.57+(.181+.014*v)*Math.sin(tau*u)),0,.005,0),up,trim);
        const lock=[k*.081,.501,.629];
        box(b,'trim',lock,[.038,.037,.047],coal);
        box(b,'trim',shift(lock,0,.019,0),[.023,.010,.027],cherry);
        b.patch('cloth',1,2,(u,v)=>[k*(.502+.043*u+.029*v),.485+.389*v,.636+.182*v],front,ink);
        // Shut off the boot and the inboard faces of the rear wheelhouses.
        b.patch('cloth',5,2,(u,v)=>[k*(.535+.141*v),.367+.43*v,.631+.390*u],[-k,0,0],backing);
      }
    }

    function cabinTrim(b,c){
      // Continuous footwells, bulkhead and heel shelf. The upper edge of
      // the door card follows the *same* rail as the side glazing.
      box(b,'cloth',[0,.322,0],[1.372,.038,1.64],0x30323a);
      box(b,'cloth',[0,.573,-.744],[1.397,.508,.062],graphite);
      b.patch('cloth',12,2,(u,v)=>[1.381*(u-.5),.342+.182*v,-.638-.097*v],[0,.67,1],backing);
      for(const k of [-1,1]){
        const inside=[-k,0,0],rail=p=>c.sidePane(k,p,0);
        const wall=(p,v)=>{
          const edge=rail(p),z=edge[2];
          const rear=clamp((z-.72)*4.8,0,1);
          return sample([[k*(.647-.103*rear),.318,z],[k*(.666-.071*rear),.425,z],
            [k*(.670-.056*rear),.652,z],[k*.670,.747,z],[k*.665,edge[1]-.055,z],
            [k*.672,edge[1]-.014,z],shift(edge,-k*.003,-.004,0)],v);
        };
        b.patch('trim',32,6,(u,v)=>wall(3*u,v),inside,graphite);
        b.patch('trim',18,1,(u,v)=>shift(wall(2.92*u,.966+.034*v),-k*.001,0,0),up,ink);
        b.patch('cloth',12,5,(u,v)=>[k*(.654+.003*(2*v-1)**2),
          .572+.213*v+.031*Math.sin(u*Math.PI),-.369+.802*u+.03*v],inside,trim);
        // A black armrest with a brushed release and power-window switches.
        pad(b,k*.629,[[.538,.009,.159,.045],[.550,.035,.219,.032],[.581,.050,.252,.020],
          [.602,.050,.252,.020],[.610,.041,.232,.017],[.611,0,0,.017]],trim,'trim',.38,18);
        box(b,'trim',[k*.616,.607,-.092],[.058,.024,.175],coal);
        for(let i=0;i<(k===1?2:1);i++)box(b,'trim',[k*.615,.624,-.123+.050*i],[.037,.011,.042],graphite,.095);
        plate(b,'icon',(u,v)=>[k*.615+.029*(u-.5),.630,-.123-.022*(v-.5)],up);
        box(b,'trim',[k*.623,.615,.119],[.042,.009,.176],ink);
        pad(b,k*.622,[[.566,.035,.038,-.184,0],[.589,.042,.053,-.186,0],[.607,.042,.047,-.201,0],
          [.635,.031,.041,-.224,0],[.679,.023,.035,-.269,.008*k],[.700,.020,.035,-.288,.022*k],
          [.711,.017,.034,-.294,.042*k],[.713,0,0,-.294,.046*k]],trim,'trim',.49,14);
        pad(b,k*.640,[[.696,.014,.054,-.205],[.706,.021,.079,-.205],[.764,.021,.079,-.205],
          [.775,.005,.052,-.205],[.776,0,0,-.205]],graphite,'trim',.34,12);
        box(b,'trim',[k*.622,.736,-.205],[.010,.055,.132],ink);
        rod(b,'trim',[k*.615,.731,-.242],[k*.610,.732,-.166],.010,trim,6,.012);
        rod(b,'metal',[k*.607,.734,-.242],[k*.601,.735,-.166],.006,alloy,8,.007);
        box(b,'trim',[k*.613,.751,-.246],[.012,.009,.023],0x9c4043);
        box(b,'trim',[k*.615,.416,.031],[.102,.112,.514],graphite);
        box(b,'trim',[k*.615,.473,.031],[.076,.003,.486],ink);
        rod(b,'trim',[k*.681,.496,-.334],[k*.644,.496,-.334],.094,coal,20,.085);
        b.patch('clothInsert',18,2,(u,v)=>[k*.643,.496+.079*v*Math.sin(u*tau),-.334+.079*v*Math.cos(u*tau)],
          inside,0xffffff,(u,v)=>uv('mesh',.5+.47*v*Math.cos(u*tau),.5+.47*v*Math.sin(u*tau)));
        const railPoint=(t,x)=>shift(c.sidePane(k,mix(...c.h.post,t)+.015,t),-k*x,-.008,0);
        const guide=railPoint(.767,.031),anchor=[k*.630,.398,.464];
        box(b,'trim',guide,[.036,.051,.053],coal);
        b.patch('cloth',1,2,(u,v)=>shift(between(anchor,guide,v),0,0,.046*(u-.5)),inside,ink);
        box(b,'metal',between(anchor,guide,.54),[.012,.036,.054],0x615e64);
        // Solid A-post return and a padded headliner roll around the door.
        b.patch('cloth',12,4,(u,v)=>{
          const p=c.roof(.034+.993*u,k*(.908+.081*v));
          return shift(p,-k*.008,-.012-.018*Math.sin(Math.PI*v),.015);
        },[-k,-1,.36],0x555960);
        tube(b,'trim',seq(16,u=>shift(c.roof(.099+2.251*u,k*.99),-k*.016,-.022,.011)),.014,trim,6);
        // The visor follows the curved rail and tucks under the roof skin.
        const visor=(u,v,d)=>shift(c.roof(1.023+.104*v,k*(.248+.537*u)),0,-.014-d,0);
        b.patch('cloth',8,3,(u,v)=>visor(u,v,.014),low,0x65676d);
        for(const edge of [0,1]){
          b.patch('cloth',8,1,(u,v)=>visor(u,edge,v*.014),edge?aft:front,trim);
          b.patch('cloth',3,1,(u,v)=>visor(edge,u,v*.014),[k*(2*edge-1),0,0],trim);
        }
        box(b,'trim',visor(.901,.215,.014),[.026,.014,.039],graphite,.235);
        if(k<0){
          b.patch('trim',6,2,(u,v)=>visor(.152+.48*u,.15+.68*v,.016),low,trim);
          b.patch('metal',6,2,(u,v)=>visor(.173+.44*u,.19+.60*v,.017),low,0x74777a);
        }
        box(b,'cloth',[k*.364,.346,-.326],[.403,.010,.459],0x272930);
        if(k>0){
          box(b,'trim',[.364,.353,-.459],[.270,.009,.173],backing);
          for(let i=0;i<6;i++)box(b,'trim',[.364,.359,-.521+i*.024],[.242,.004,.004],coal);
        }
      }
      const mirror=[0,1.245,-.248];
      box(b,'trim',mirror,[.202,.062,.023],coal);
      box(b,'trim',shift(mirror,0,-.034,0),[.027,.013,.012],coal);
      bezel(b,'trim',shift(mirror,0,0,-.010),.213,.067,.022,graphite,.021,.35);
      bezel(b,'mirrors',shift(mirror,0,0,.012),.199,.054,.003,0x8e9899,.021,.35);
      rod(b,'trim',shift(mirror,0,.016,0),[0,1.351,-.089],.008,coal,8);
      box(b,'trim',[0,1.344,-.098],[.081,.022,.075],trim,-.195);
      box(b,'trim',[0,1.367,.150],[.263,.032,.172],trim,-.071);
      box(b,'trim',[0,1.348,.150],[.233,.012,.146],graphite,-.071);
      box(b,'trim',[0,1.337,.203],[.071,.018,.038],coal,-.071);
    }

    function imprezaCabin(b,c){
      cabinTrim(b,c);backSeat(b,c);seats(b);
      dashboard(b,c);binnacle(b);transmission(b);
      return [.055,.856,-.807];
    }

    function steering(materials,body){
      const b=new GeometryBatch(materials);
      function rim(u,v,d=0){
        const a=tau*u,t=tau*v,thumb=.004*Math.max(0,Math.cos(2*a))**12;
        const r=radius+(.016+thumb+d)*Math.cos(t)-thumb;
        return [r*Math.cos(a),r*Math.sin(a),(.017+d)*Math.sin(t)];
      }
      b.patch('trim',64,11,rim,(u,v)=>[Math.cos(u*tau)*Math.cos(v*tau),Math.sin(u*tau)*Math.cos(v*tau),Math.sin(v*tau)],coal);
      b.patch('trim',64,1,(u,v)=>rim(u,.339+v*.013,.0007),aft,0xa5404d);
      for(const k of [-1,1]){
        for(const a of [.632,-.86,-1.13]){
          const at=(u,v)=>rim((k<0?.5:0)+k*(a+.017*u)/tau,v,.00055);
          b.patch('trim',1,10,at,(_,v)=>[k*Math.cos(a)*Math.cos(v*tau),Math.sin(a)*Math.cos(v*tau),Math.sin(v*tau)],graphite);
        }
        for(const low of [false,true]){
          const span=(u,v)=>{
            const a=tau*u,c1=low?.625:.073,side=Math.cos(a),depth=Math.sin(a);
            const x=low?mix(.038,.096,v):mix(.061,.164,v),y=low?mix(-.040,-.131,v):mix(.000,.020,v);
            const w=(low?.017:.023)+.011*(1-v)**2+.004*v*v;
            return [k*(x+w*Math.sin(c1)*side),y+w*Math.cos(c1)*side,-.014+.013*v+.015*depth];
          };
          b.patch('trim',10,5,span,u=>[.5*k*Math.cos(tau*u),Math.cos(tau*u),Math.sin(tau*u)],low?coal:graphite);
        }
      }
      // Four-spoke MOMO airbag. A satin boss, bright outer ring and
      // round inset at the centre carry the printed horn-button mark.
      const centre=(u,v)=>{
        const a=u*tau,y=rounded(Math.sin(a),.63),x=rounded(Math.cos(a),.63);
        const [z,s]=sample([[-.049,.633],[-.036,.91],[-.009,1],[.007,.979],
          [.018,.821],[.025,.55],[.026,.104],[.026,.002]],v);
        return [x*s*(.086+.006*y),-.006+y*s*.075,z];
      };
      b.patch('trim',24,7,centre,(u,v)=>[Math.cos(tau*u),Math.sin(tau*u),v-.28],0x34343a);
      rod(b,'trim',[0,.006,.021],[0,.006,.029],.035,ink,26);
      rod(b,'metal',[0,.006,.027],[0,.006,.030],.0315,0xc2c8cd,26);
      b.patch('clothInsert',28,2,(u,v)=>[.029*v*Math.cos(u*tau),.006+.029*v*Math.sin(u*tau),.0307],
        aft,0xffffff,(u,v)=>uv('momo',.5+.493*v*Math.cos(u*tau),.5+.493*v*Math.sin(u*tau)));
      const control=b.build('MOMO leather wheel');
      control.position.fromArray(wheel);control.rotation.x=rake;body.add(control);return control;
    }
    function imprezaControls(materials,body,c){
      const rim=steering(materials,body);
      const hands=[-.002,.1056].map((dx,i)=>{
        const b=new GeometryBatch(materials);
        b.face('needles',[[-.010,-.0018,0],[.044,-.0008,0],[.044,.0008,0],[-.010,.0018,0]],aft,0xff391a);
        rod(b,'needles',[0,0,0],[0,0,.003],.006,ink,12,.0049);
        const hand=b.build(i?'180 km/h speedometer':'STi tachometer');
        hand.position.fromArray(shift(meter,dx,0,.004));hand.rotation.x=tilt;
        body.add(hand);return hand;
      });
      function motion(steer,speed,rpm){
        rim.rotation.z=steer*15;
        hands[0].rotation.z=-dialYaw(clamp(rpm/9000,0,1));
        hands[1].rotation.z=-dialYaw(clamp(Math.abs(speed)/50,0,1));
      }
      function night(value){
        materials.instruments.emissiveIntensity=value?.52:.33;
        materials.needles.emissiveIntensity=value?.45:.16;
      }
      motion(0,0,c.s.idle);night(false);
      const view={eye:[0,1.139,.114],target:[.025,.743,-.491],fov:72};
      return {view,wheel:rim,motion,night};
    }
    return {imprezaFinishes,imprezaCabin,imprezaControls};
  })();

  // FC3S ∞ III and BNR32 V-spec II. Dashboard and seat construction
  // share the right-hand-drive datum used for both helmeted drivers.
  const {fc3sInterior,bnr32Interior}=(()=>{
    const {GeometryBatch,box,rod,tube,texture}=TougeCarGeometry;
    const tau=2*Math.PI,white=0xffffff,up=[0,1,0],black=0x1c2023;
    const mix=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp;
    const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
    const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));

    // Column, moving rim and gloves all share the same hub datum.
    const wheelHub=fc=>[fc?.165:.173,fc?.834:.827,-.353];
    function fcAndSkylineCabin(b,c){
      const {s,h,roof,sidePane}=c,fc=c.id==='fc3s',dy=s.height-1.34;
      const front=[0,0,-1],aft=[0,0,1],low=[0,-1,0];
      const cover=fc?0x34363a:0x44474d;
      const dash=fc?0x25282c:0x34383e,liner=fc?0x4d5158:0x52575d;
      const edging=fc?0x74767c:0xa1a2a4,dark=0x141618;
      const wheelX=.345,[,wheelY,wheelZ]=wheelHub(fc);
      const local=(x,y,z)=>[x,y+dy,z];
      const shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
      const point=(row,u)=>row[Math.round(u*(row.length-1))];
      const signed=(x,p=.63)=>Math.sign(x)*Math.abs(x)**p;
      const loop=(u,w,d)=>[signed(Math.cos(u*tau))*w,signed(Math.sin(u*tau))*d];
      function roundPad(cx,rows,color){
        b.patch('cloth',16,rows.length-1,(u,v)=>{
          const [y,w,d,z]=point(rows,v),[x,r]=loop(u,w,d);
          return local(cx+x,y,z+r);
        },u=>[Math.cos(u*tau),0,Math.sin(u*tau)],color);
      }
      // A cut-through shoulder opening below a fixed head restraint on the
      // Mazda. On the Nissan the head pad grows out of the two shoulders
      // and a central bridge divides the openings. Rows are height, outside
      // half-width, cloth width, front surface, seat thickness and wing depth.
      const back=fc?[
        [.431,.168,.113,.077,.091,.035],[.535,.200,.121,.047,.096,.111],
        [.707,.188,.125,.063,.092,.086],[.833,.223,.135,.094,.081,.078],
        [.887,.224,.117,.105,.076,.061],[.914,.202,.092,.109,.077,.036],
        [.927,.185,.081,.115,.078,.029],[.973,.145,.081,.123,.089,.015],
        [1.000,.121,.087,.125,.095,.008],[1.104,.108,.086,.119,.103,.006],
        [1.154,.099,.074,.128,.090,.004],[1.176,.078,.052,.145,.057,.002],
        [1.183,.047,.034,.160,.028,.000],[1.185,.010,.006,.174,.001,.000]
      ]:[
        [.436,.170,.123,.061,.099,.030],[.555,.212,.132,.047,.106,.079],
        [.698,.205,.138,.064,.115,.066],[.798,.223,.149,.079,.109,.062],
        [.861,.220,.142,.088,.103,.056],[.909,.208,.121,.102,.083,.043],
        [.938,.189,.104,.114,.079,.035],[.985,.163,.104,.125,.086,.024],
        [1.018,.139,.099,.123,.101,.020],[1.095,.126,.098,.113,.126,.013],
        [1.146,.111,.080,.118,.117,.011],[1.178,.092,.063,.132,.092,.008],
        [1.191,.061,.045,.150,.062,.001],[1.195,.007,.004,.177,.001,.000]
      ];
      // Leave room for the helmet at the top of the seat shell.
      for(let i=8;i<back.length;i++)back[i][3]+=fc?.006:.014;
      function frontBucket(cx){
        const edge=(sgn,u,v)=>{
          const [y,w,a,z,t,d]=point(back,v);
          const [q,r,j]=point([[0,0,0],[.23,-.60,.04],[.49,-1,.01],[.76,-.92,0],
            [.965,-.48,.09],[1,0,.36],[.919,0,.83],[.56,0,.979],[0,0,1]],u);
          return local(cx+sgn*mix(a,w,q),y,z+r*d+t*j);
        };
        for(const side of [-1,1]){
          b.patch('cloth',8,back.length-1,(u,v)=>edge(side,u,v),(u,v)=>{
            const a=edge(side,Math.max(0,u-.125),v),z=edge(side,Math.min(1,u+.125),v);
            return [side*(z[2]-a[2]),0,side*(a[0]-z[0])];
          },cover);
          tube(b,'cloth',back.slice(0,7).map((_,i)=>edge(side,0,i/(back.length-1))),.0018,edging,4);
        }
        const surface=(i,q,r)=>{
          const [y,,a,z,d]=back[i];
          return local(cx+a*q,y,z+d*r);
        };
        for(const [i0,i1] of [[0,6],[7,back.length-1]]){
          for(const t of [0,1])b.patch(t||i0?'cloth':'clothInsert',6,i1-i0,(u,v)=>{
            const i=i0+Math.round(v*(i1-i0)),q=2*u-1,p=surface(i,q,t);
            const crown=Math.sin(Math.PI*v)*(1-q*q);
            p[2]+=(t?.006:i0?-.013:-.006)*crown;return p;
          },t?aft:front,t||i0?cover:white,(u,v)=>cabinInk('cloth',v,u));
        }
        for(const i of [6,7]){
          b.patch('trim',4,1,(u,v)=>surface(i,2*u-1,v),i===6?up:low,dark);
          for(const v of [0,1])tube(b,'cloth',[surface(i,-1,v),surface(i,1,v)],.0045,dark,6);
        }
        for(const k of [-1,1]){
          b.patch('trim',1,1,(u,v)=>between(surface(6,k,u),surface(7,k,u),v),[-k,0,0],dark);
          for(const v of [0,1])rod(b,'trim',surface(6,k,v),surface(7,k,v),.005,dark,5);
        }
        if(!fc)box(b,'cloth',local(cx,.962,.158),[.038,.058,.088],cover,-.21);
        b.patch('cloth',1,1,(u,v)=>surface(back.length-1,u*2-1,v),up,cover);
        // Pleated fabric lying inside deep, sewn side rolls.
        for(const i of fc?[1,2,3]:[1,2,3,4]){
          const a=back[i][2];
          tube(b,'cloth',seq(4,t=>local(cx+(2*t-1)*a,back[i][0],back[i][3]-.006*Math.sin(t*Math.PI))),.0016,cover,4);
        }
        const y=fc?.485:.469;
        roundPad(cx,[[.412,.169,.18,-.095],[y-.018,.204,.208,-.119],[y,.197,.216,-.121],
          [y+.012,.178,.197,-.114],[y+.013,.001,.001,-.117]],cover);
        b.patch('clothInsert',6,6,(u,v)=>local(cx+.246*(u-.5),y+.02+.016*(2*u-1)**2+.007*Math.cos(6*v*Math.PI),
          mix(-.298,.081,v)),up,white,(u,v)=>cabinInk('cloth',v,u));
        for(const k of [-1,1]){
          roundPad(cx+k*.161,[[y-.038,.044,.211,-.102],[y+.031,.047,.213,-.105],
            [y+.064,.035,.186,-.095],[y+.069,.002,.151,-.085]],cover);
        }
        const x=cx-Math.sign(cx)*.225;
        box(b,'trim',local(x,y+.041,.05),[.032,.057,.043],dark,-.33);
        box(b,'trim',local(x,y+.067,.042),[.023,.010,.031],0xa93027,-.33);
      }
      for(const k of [-1,1])frontBucket(k*wheelX);

      // Dark door returns close the gap between the side glass, floorpan
      // and wheel housings. The Skyline already has a separate headlining.
      if(fc)b.patch('cloth',14,6,(u,v)=>shift(roof(1+v,1.964*u-.982),0,-.014,0),low,liner);
      for(const k of [-1,1]){
        const inside=[-k,0,0];
        const door=(u,v)=>{
          const p=sidePane(k,.025+u*2.94,0);
          return shift(p,-k*(.016+.056*(1-v)+.037*Math.sin(v*Math.PI)),.300+(p[1]-.315)*v-p[1],0);
        };
        b.patch('trim',19,5,door,inside,dash);
        b.patch('trim',19,1,(u,v)=>{
          const p=sidePane(k,.025+u*2.94,.018);
          return between(door(u,1),shift(p,-k*.006,-.003,0),v);
        },inside,dash);
        b.patch('clothInsert',9,3,(u,v)=>shift(door(.050+.507*u,.385+.45*v),-k*.018,0,0),inside,cover,(u,v)=>cabinInk('cloth',u,v));
        const card=door(.328,.53);card[0]-=k*.029;
        const button=(x,y,z)=>shift(card,k*x,y,z);
        for(const j of [-1,1]){
          box(b,'trim',button(-.044,.033,-.103+j*.022),[.025,.012,.034],liner);
          box(b,'trim',button(-.045,.039,-.113+j*.022),[.013,.001,.004],0xe7e7d9);
        }
        b.patch('clothInsert',1,1,(u,v)=>button((u-.5)*.026-.045,.040,-.085+(v-.5)*.013),up,white,
          (u,v)=>cabinInk('key',u,v));
        box(b,'trim',card,[.069,.046,.358],dash);
        box(b,'satin',shift(card,-k*.040,.022,-.107),[.026,.016,.091],dark);
        rod(b,'trim',shift(card,-k*.022,.008,.117),shift(card,-k*.021,.111,.214),.023,dash,7);
        box(b,'trim',shift(card,-k*.013,.128,-.081),[.048,.048,.149],dark);
        box(b,'metal',shift(card,-k*.041,.132,-.088),[.014,.014,.095],0x9fa3a4);
        box(b,'trim',button(-.043,.132,-.026),[.008,.017,.015],0x9a3b35);
        const loud=door(.145,.275);
        rod(b,'trim',shift(loud,k*.009,0,0),shift(loud,-k*.027,0,0),.084,dash,16,.075);
        rod(b,'trim',shift(loud,-k*.027,0,0),shift(loud,-k*.030,0,0),.069,dark,16);
        for(let i=-4;i<=4;i++)b.patch('trim',1,1,(u,v)=>shift(loud,-k*.032,i*.014+(v-.5)*.006,(u-.5)*(.129-.004*i*i)),inside,cover);
        tube(b,'cloth',seq(10,t=>shift(door(.072+t*.501,.79),-k*.023,0,0)),.002,edging,4);
        const belt=(t,x)=>shift(sidePane(k,mix(h.post[0],h.post[1],t)+.032,t),-k*x,-.004,0);
        if(fc){
          for(const rear of [false,true])b.patch('cloth',4,8,(u,v)=>{
            const t=.064+.936*v;
            const p=rear?mix(...h.post,t)+.012+mix(...h.postWidth,t)*u*.91:.012+.061*u;
            return shift(sidePane(k,p,t),-k*(.017+.022*(1-t)),-.009,0);
          },inside,liner);
        }
        const guide=belt(.785,.044);
        box(b,'trim',guide,[.038,.046,.056],dark);
        const anchor=shift(belt(0,.066),-k*.05,.455-belt(0,.066)[1],-.071);
        b.patch('cloth',1,1,(u,v)=>shift(between(anchor,guide,v),0,0,.046*(u-.5)),inside,0x1e2023);
        box(b,'metal',between(anchor,guide,.51),[.011,.038,.043],0x686768);
        roundPad(k*.574,[[.364,.112,.228,.990],[.568,.134,.269,1.004],
          [.686,.134,.224,1.049],[.732,.114,.180,1.071],[.747,.014,.018,1.083]],dash);
      }
      box(b,'cloth',[0,.349,0],[1.392,.018,1.61],0x25282d);
      box(b,'trim',[0,.512,h.cabin[0]+.062],[1.392,.405,.068],dash);

      // The two-seat ∞ III replaces the rear cushions with lidded lockers.
      // A low carpeted cargo floor runs back below its wraparound liftback.
      if(fc){
        box(b,'cloth',[0,.529,.687],[1.188,.343,.555],dash);
        for(const k of [-1,1]){
          box(b,'trim',[.253*k,.704,.644],[.460,.020,.363],dark);
          box(b,'cloth',[.253*k,.714,.644],[.444,.008,.342],cover);
          box(b,'trim',[.253*k,.721,.765],[.098,.010,.023],dark);
        }
        b.patch('cloth',16,4,(u,v)=>{
          const q=u*2-1,p=roof(3,q*.941);
          return between([.688*q,.694,.832],shift(p,0,-.044,-.016),v);
        },up,dash);
        for(const k of [-1,1]){
          const a=shift(sidePane(k,2.264,.721),-k*.034,-.018,0);
          const d=shift(sidePane(k,2.799,.011),-k*.035,-.036,0);
          rod(b,'satin',a,between(a,d,.60),.008,dark,6);
          rod(b,'metal',between(a,d,.58),d,.004,0x938e87,5);
        }
      }else{
        const shelf=(q,v)=>{
          const p=roof(3,q*.976),heel=shift(p,0,-.013,-.017);
          const nose=[q*.702,.883+.021*Math.exp(-(((Math.abs(q)-.56)/.268)**2)),.936-.046*q*q];
          return between(nose,heel,v);
        };
        b.patch('cloth',22,4,(u,v)=>shelf(2*u-1,v),up,0x36393d);
        b.patch('cloth',12,3,(u,v)=>{
          const q=2*u-1;
          return between([q*.647,.395,.621],shelf(q,0),v);
        },[0,.55,-1],cover);
        roundPad(0,[[.336,.485,.113,.592],[.420,.511,.157,.620],
          [.466,.464,.151,.623],[.469,.004,.003,.640]],cover);
        for(const k of [-1,1]){
          roundPad(k*.249,[[.440,.236,.096,.762],[.656,.235,.092,.820],[.799,.229,.091,.876],
            [.861,.191,.074,.901],[.870,.001,.002,.917]],cover);
          const inset=(u,v)=>{
            const q=2*u-1,spread=.128+.017*Math.sin(Math.PI*v),rib=.004*Math.cos(v*tau*3);
            return local(k*.249+q*spread,.493+.314*v,.671+.091*v+.007*q*q+rib*(1-q*q));
          };
          b.patch('clothInsert',6,9,inset,front,0xdbdbdb,(u,v)=>cabinInk('cloth',v,u));
          for(const edge of [0,1]){
            b.patch('cloth',4,9,(u,v)=>{
              const p=inset(edge,v);p[0]+=(edge?1:-1)*.074*u;
              p[2]+=.039*u**3-.021*Math.sin(u*Math.PI);return p;
            },front,cover);
          }
          b.patch('cloth',6,4,(u,v)=>shift(inset(u,0),0,-.015-.020*v*v,-.198*v),up,0x626569);
          const latch=local(k*.073,.486,.611);
          box(b,'trim',latch,[.031,.034,.039],dark);
          box(b,'trim',shift(latch,0,.018,0),[.020,.007,.020],0xa23b30);
          roundPad(k*.287,[[.777,.172,.072,.853],[.866,.163,.079,.885],
            [.905,.148,.068,.899],[.917,.119,.054,.905],[.921,.001,.001,.906]],cover);
          const strap=(u,v)=>local(k*(.435+.045*u+.055*v),.566+.303*v,.664+.195*v);
          b.patch('cloth',1,1,strap,front,black);
          b.patch('trim',16,3,(u,v)=>shift(shelf(k*.595+.142*v*Math.cos(tau*u),.57+.175*v*Math.sin(tau*u)),
            0,.003+.008*(1-v*v),0),up,dark);
          tube(b,'trim',seq(16,u=>shift(shelf(k*.595+.141*Math.cos(tau*u),.57+.174*Math.sin(tau*u)),0,.004,0)),.004,cover,4);
        }
      }

      // Back the windshield's ceramic band with a continuous interior
      // flange. Otherwise the road is visible between the hood and crash pad.
      const flange=(q,t)=>shift(roof(t,q),-.008*q,-.011,.008);
      b.patch('trim',24,1,(u,v)=>{
        const q=1.964*u-.982;
        return between(flange(q,.044),shift(roof(0,q),-.013*q,-.056,.018),v);
      },aft,dark);
      b.patch('trim',24,1,(u,v)=>flange(1.964*u-.982,.954+.054*v),low,liner);
      for(const k of [-1,1]){
        const corner=(t,a)=>flange(k*(.908+.074*a),t);
        b.patch('cloth',3,12,(u,v)=>corner(v,u),[-k,-1,1],liner);
        b.patch('trim',1,12,(u,v)=>between(corner(v,1),shift(sidePane(k,.043,v),-(.019+.024*(1-v))*k,-.010,.002),u),[-k,-.3,.6],liner);
        tube(b,'trim',seq(12,v=>corner(.031+.935*v,0)),.003,dark,4);
      }

      // Span the curved scuttle, crest and lower crash pad with continuous
      // strips. Keep the water cup mount level and clear of the glass.
      const H=c.top(h.cabin[0],0)[1],cup=[.055,H-.008,h.cabin[0]+(fc?.219:.162)];
      const zDash=fc?-.510:-.564;
      const fascia=(q,v)=>{
        const p=roof(0,q*.966),lift=q*q;
        const x=p[0],y=H-.008-.017*lift,span=zDash+.047*lift;
        // The FC's centre pad overhangs the vents so the whole cup
        // holder sits level and the rim clears the raked windscreen.
        const padOverhang=fc?.078*(1-THREE.MathUtils.smoothstep(Math.abs(q),.12,.27)):0;
        const stations=[
          shift(p,0,-.018,.015),[x,y,h.cabin[0]+.083+.083*lift],
          [x,y,fc?span-.023+padOverhang:h.cabin[0]+.200+.063*lift],[x,y-.003,span-(fc?.014:.047)+padOverhang],
          [x,y-.018,span-(fc?.006:.012)+.89*padOverhang],[x,y-.041,span],[x,y-.123,span+.002],
          [x,y-.170,span-.017],[x,y-.254,span-.076],[x,y-.282,h.cabin[0]+.075]
        ];
        return point(stations,v);
      };
      b.patch('trim',20,9,(u,v)=>fascia(2*u-1,v),(_,v)=>v<.4?up:v>.79?low:aft,dash);

      const ash=fc?0x3a3c40:0x484b50,rim=0x63676e;
      const ink=(id,at,axis=aft,lit=true)=>b.patch(lit?'instruments':'clothInsert',1,1,at,axis,white,(u,v)=>cabinInk(id,u,v));
      // A bevelled trim pad swept along its local normal. Face, corners
      // and side walls are independent so the broad surfaces stay planar.
      const pad=(at,w,h,d,t,color,finish='trim',closed=false)=>{
        const r=Math.min(t,w*.47,h*.47),segments=Math.min(w,h)<.030?8:12;
        const base=at(0,0,0),dir=(x,y,z)=>at(x,y,z).map((t,i)=>t-base[i]);
        const path=(u,s=0)=>{
          const q=u*4,a=(Math.floor(q)+clamp((q%1)*(segments===8?2:1.5),0,1))*Math.PI/2;
          return [Math.sign(Math.cos((Math.floor(q)+.5)*Math.PI/2))*(w*.5-r)+(r-s)*Math.cos(a),
            Math.sign(Math.sin((Math.floor(q)+.5)*Math.PI/2))*(h*.5-r)+(r-s)*Math.sin(a)];
        };
        const edge=Math.min(.003,r*.45);
        b.patch(finish,segments,2,(u,v)=>{
          const [x,y]=path(u,v===1?edge:0);
          return at(x,y,v===1?0:v===0?-d:-edge);
        },(u,v)=>{const [x,y]=path(u);return dir(x/w,y/h,v===1?.6:0);},color);
        b.patch(finish,segments,1,(u,v)=>{
          const [x,y]=path(u,edge);
          return at(x*v,y*v,0);
        },dir(0,0,1),color);
        if(closed)b.patch(finish,segments,1,(u,v)=>{const [x,y]=path(u);return at(x*v,y*v,-d);},dir(0,0,-1),color);
      };
      const plane=(p,tilt=0,yaw=0)=>{
        const cs=Math.cos(tilt),sn=Math.sin(tilt),a=Math.cos(yaw),d=Math.sin(yaw);
        return (x,y,z)=>shift(p,a*x+d*(sn*y+cs*z),cs*y-sn*z,a*(sn*y+cs*z)-d*x);
      };
      const decal=(print,at,x,y,z,w,h,lit=true)=>ink(print,(u,v)=>at(x+(u-.5)*w,y+(v-.5)*h,z),aft,lit);
      const register=(x,y,z,width,tilt,yaw=0)=>{
        const at=plane([x,y,z],tilt,yaw);
        pad(at,width,.067,.050,fc?.006:.016,ash);
        pad((x,y,z)=>at(x,y,z+.003),width-.009,.058,.009,fc?.004:.012,dark);
        for(let j=-2;j<=2;j++)b.patch('trim',1,2,(u,v)=>at((u-.5)*(width-.015),.009*j+.003*(v-.5),v===0?.003:.009-.001*v),aft,0x44484e);
        for(const p of [-.27,.27])b.patch('trim',1,1,(u,v)=>at(width*p+(u-.5)*.003,(v-.5)*.052,.008),aft,0x6c6e73);
        pad((x,y,z)=>at(x,y,z+.012),.019,.007,.007,.003,liner);
      };
      for(const k of [-1,1]){
        for(const j of [-1,0,1]){
          const path=seq(8,t=>shift(fascia(k*(.28+.58*t),2/9),0,.0007,-.047+.005*j));
          tube(b,'trim',path,.0019,dark,4);
        }
        register(k*.632,H-.070,zDash+.067,.096,-.16,-k*.19);
        const base=shift(fascia(k*.892,2/9),-k*.023,.001,.012);
        b.patch('trim',16,1,(u,v)=>shift(base,v*.041*Math.cos(u*tau),0,v*.044*Math.sin(u*tau)),up,dark);
        for(let i=-3;i<=3;i++)box(b,'trim',shift(base,0,.001,.009*i),[.077-.004*i*i,.002,.002],ash);
      }
      const glove=plane([-.362,H-.160,zDash+.022],-.173);
      pad(glove,.427,.147,.066,.018,dark);
      pad((x,y,z)=>glove(x,y,z+.005),.421,.141,.015,.014,dash);
      pad((x,y,z)=>glove(x,.026+y,z+.009),.092,.025,.018,.006,dark);
      box(b,'trim',glove(0,.032,.014),[.079,.012,.015],ash,-.173);
      rod(b,'metal',glove(0,.031,.021),glove(0,.031,.023),.004,0x989490,8);
      decal('passenger',plane([-.351,H-.058,zDash+.021]),0,0,0,.131,.016,false);

      // FC satellites flank the rectangular meter panel. The GT-R's broad
      // rounded shroud curves into the driver-facing centre stack.
      const layout=rivalPanel(fc);
      const panel=plane(local(...layout.center),layout.tilt);
      const hood=fc?[
        [-.222,-.099],[-.212,.032],[-.202,.063],[-.184,.078],[-.162,.083],[.165,.083],
        [.185,.078],[.202,.066],[.214,.032],[.222,-.099]
      ]:[
        [-.235,-.091],[-.219,.009],[-.206,.043],[-.185,.066],[-.155,.081],
        [-.084,.094],[0,.097],[.089,.093],[.151,.081],[.185,.067],[.205,.047],[.220,.015],[.227,-.097]
      ];
      const outline=(u,inside=false)=>{
        const [x,y]=point(hood,u);return [x*(inside?.96:1),y-(inside?.009:0)];
      };
      const shell=(u,v,inside=false)=>{
        const [x,y]=outline(u,inside);
        const edge=panel(x,y,.048+.012*(1-(x/.23)**2));
        const p=[wheelX+x*.78,H-.028,fc?-.602:-.667];
        return [mix(edge[0],p[0],v),mix(edge[1],p[1],v**2.5),mix(edge[2],p[2],v)];
      };
      const sides=hood.length-1;
      b.patch('trim',sides,4,shell,u=>{const [x,y]=outline(u);return [x,.119+y,0];},dash);
      b.patch('trim',sides,1,(u,v)=>between(shell(u,0),shell(u,0,true),v),aft,ash);
      b.patch('trim',sides,1,(u,v)=>{
        const [x,y]=outline(u,true);return between(shell(u,0,true),panel(x,y,-.012),v);
      },u=>{const [x,y]=outline(u);return [-x,-.119-y,0];},dark);
      b.patch('trim',sides,1,(u,v)=>{
        const [x,y]=outline(u,true);return panel(x,mix(-.099,y,v),-.009);
      },aft,dark);
      decal('meters',panel,0,0,0,.3528,.1176);
      for(const cx of [layout.speed,layout.tach]){
        const r=fc&&cx===layout.speed?.0487:.0521;
        b.patch('trim',40,2,(u,v)=>panel((cx-512)*.00035+Math.cos(u*tau)*(r+v*.0035),
          Math.sin(u*tau)*(r+v*.0035),v===.5?.005:.0003),aft,ash);
      }
      for(const k of [-1,1]){
        const post=(x,y,z)=>panel(x+k*.192,y-.023,z+.054);
        pad(post,fc?.045:.039,.121,.062,.007,dash);
        decal(k<0?'rocker':'lights',post,0,-.021,.001,fc?.035:.031,.045);
        rod(b,'trim',post(0,.026,-.001),post(0,.026,.017),.016,dark,12,.015);
        rod(b,'trim',post(0,.026,.014),post(0,.026,.018),.014,ash,12);
        box(b,'trim',post(.001,.032,.019),[.002,.008,.003],0xc0bdbd,layout.tilt);
        const stalk=local(.345+k*.126,.814,-.418);
        rod(b,'trim',local(wheelX+k*.038,.776,-.427),stalk,.007,dark,8);
        rod(b,'trim',stalk,shift(stalk,k*.048,.009,.004),.012,dark,10,.017);
        rod(b,'trim',shift(stalk,k*.029,.005,.003),shift(stalk,k*.032,.006,.004),.016,ash,8);
      }
      rod(b,'trim',local(wheelX,.762,-.556),local(wheelX,wheelY-.003,wheelZ-.009),.060,dark,15,.036);
      pad(plane(local(wheelX,.773,-.412),-.16),.125,.076,.144,.017,dash);

      // Centre console: the two climate controls, DIN cassette, triple
      // auxiliary panel or period graphic equaliser share one printed sheet.
      const stack=plane(local(fc?0:-.009,fc?.691:.683,fc?-.429:-.450),fc?-.248:-.294,fc?0:.135);
      pad(stack,.253,.357,.159,fc?.011:.024,dash);
      pad((x,y,z)=>stack(x,y,z+.004),.222,.335,.015,.011,dark);
      for(const k of [-1,1]){
        const p=stack(k*(fc?.051:.058),fc?.127:.122,.009);
        register(...p,fc?.095:.085,fc?-.248:-.294,fc?0:.135);
        if(fc)pad((x,y,z)=>stack(k*.132+x,-.035+y,z+.011),.034,.196,.070,.014,cover,'cloth');
      }
      decal('clock',stack,fc?-.042:0,.081,.006,.060,.015);
      pad((x,y,z)=>stack(x+(fc?.079:0),y+(fc?.081:.126),z+.012),.024,.021,.012,.004,ash);
      decal('hazard',stack,fc?.079:0,fc?.081:.126,.013,.017,.017);
      const ac=fc?.035:-.034,bank=fc?-.035:.035;
      for(const [name,y,height] of [['climate',ac,.059],['bank',bank,.062],['radio',-.106,.066]]){
        pad((x,h,z)=>stack(x,h+y,.009+z),.205,height+.004,.013,.004,ash);
        decal(name,stack,0,y,.010,.199,height);
      }
      for(const k of [-1,1]){
        const x=.075*k;
        rod(b,'trim',stack(x,-.105,.009),stack(x,-.105,.026),.012,ash,12);
        rod(b,'trim',stack(x,-.105,.025),stack(x,-.105,.027),.010,black,10);
        if(fc)pad((x,y,z)=>stack(x+k*.044,.024+y,z+.022),.020,.008,.013,.003,liner);
      }
      if(!fc)for(const x of [-.065,0,.065]){
        b.patch('trim',20,2,(u,v)=>stack(x+(.0275+.003*v)*Math.cos(tau*u),bank+(.0275+.003*v)*Math.sin(tau*u),v===.5?.015:.0102),aft,rim);
      }
      pad((x,y,z)=>stack(x,y-.153,z+.014),.127,.018,.012,.004,ash);

      // Raised transmission tunnel, stitched gaiter, shift pattern and brake.
      box(b,'cloth',local(0,.416,-.081),[.250,.118,.768],dash);
      box(b,'trim',local(0,.470,-.083),[.222,.055,.708],black);
      for(const k of [-1,1]){
        pad(plane(local(.106*k,.488,-.154),-1.57),.018,.466,.085,.007,ash);
        if(fc)pad(plane(local(.096*k,.490,-.240),-1.41),.027,.112,.027,.009,cover,'cloth');
      }
      const surround=plane(local(0,.498,-.180),-Math.PI/2);
      pad(surround,.186,.192,.029,.017,ash);
      pad((x,y,z)=>surround(x,y,z+.003),.166,.170,.014,.014,dark);
      const boot=[[.501,.075],[.510,.070],[.514,.048],[.524,.056],[.535,.039],[.542,.043],[.552,.025],[.570,.014]];
      const pleat=(u,v)=>{
        const [y,w]=point(boot,v),[x,z]=loop(u,w,w);
        return local(x,y+.004*Math.sin(tau*4*u)*Math.sin(v*Math.PI),-.183+z+.021*v);
      };
      b.patch('trim',24,boot.length-1,pleat,u=>[Math.cos(tau*u),.6,Math.sin(tau*u)],0x2b2a2c);
      for(const n of [.125,.375,.625,.875])tube(b,'trim',seq(7,t=>pleat(n,t)),.00087,0x706764,4);
      rod(b,'metal',local(0,.569,-.162),local(0,.604,-.158),.009,0x9d999a,9);
      rod(b,'satin',local(0,.582,-.162),local(0,.599,-.158),.012,dark,10,.014);
      const knob=plane(local(0,.619,-.155),.285);
      b.patch('trim',16,6,(u,v)=>{
        const [y,w]=point([[-.033,.012],[-.023,.018],[0,.026],[.016,.026],[.024,.022],[.027,.018],[.027,.001]],v);
        return knob(w*Math.cos(u*tau),y,w*Math.sin(u*tau));
      },u=>[Math.cos(u*tau),.6,Math.sin(u*tau)],0x262529);
      b.patch('clothInsert',16,1,(u,v)=>knob(.018*v*Math.cos(u*tau),.0274,.018*v*Math.sin(u*tau)),up,white,
        (u,v)=>cabinInk('knob',.5+.5*v*Math.cos(u*tau),.5-.5*v*Math.sin(u*tau)));
      box(b,'trim',local(0,.510,-.045),[.112,.021,.048],ash);
      for(const k of [-1,1])box(b,'trim',local(k*.026,.524,-.045),[.034,.008,.028],black);
      rod(b,'trim',local(.057,.491,.159),local(.063,.539,.043),.017,black,9,.014);
      rod(b,'trim',local(.063,.539,.043),local(.063,.563,-.039),.016,dash,11,.014);
      rod(b,'metal',local(.063,.563,-.039),local(.063,.566,-.050),.006,0x959390,7);
      pad(plane(local(0,.555,.232),-Math.PI/2),.179,.247,.074,.017,cover,'cloth');
      // The footwells continue below the dash, ending in a carpeted toe
      // board behind the clutch, brake and raised accelerator pedal.
      const toe=fc?-.613:-.705;
      b.patch('cloth',2,1,(u,v)=>[1.235*(u-.5),.354+.217*v,toe+.100*(1-v)],aft,0x272a30);
      for(const k of [-1,1]){
        const mat=plane([k*.352,.365,-.283],-Math.PI/2);
        pad(mat,.404,.430,.012,.031,0x1c1f24,'cloth');
        pad((x,y,z)=>mat(x,y,z+.002),.395,.421,.005,.028,0x27292e,'cloth');
        if(k===1){
          box(b,'trim',mat(0,0,.005),[.199,.004,.156],0x202125);
          for(let i=-4;i<=4;i++)b.patch('trim',1,1,(u,v)=>mat(i*.021+(u-.5)*.003,(v-.5)*.144,.008),up,0x404248);
        }
        const mount=shift(roof(1.08,k*.47),0,-.041,0);
        const visor=plane(mount,1.368);
        pad(visor,.321,.126,.012,.010,liner,'cloth',true);
        rod(b,'trim',shift(mount,-.119,-.001,-.044),shift(mount,.117,-.001,-.044),.004,dark,6);
        pad((x,y,z)=>visor(x,y,z+.003),.190,.084,.006,.006,ash);
        if(k<0)pad((x,y,z)=>visor(x,y,z+.004),.170,.056,.006,.006,0x474e52,'metal');
      }
      for(const [x,w,h] of [[.234,.063,.067],[.345,.067,.066],[.454,.046,.105]]){
        const pedal=plane([x,.455,toe+.145],-.34);
        rod(b,'trim',pedal(0,.013,-.009),[x,.571,toe],.010,0x1b1d1e,6);
        pad(pedal,w,h,.017,.007,0x151719);
        for(let j=-2;j<=2;j++)b.patch('trim',1,1,(u,v)=>pedal((u-.5)*(w-.014),h*j*.17+(v-.5)*.004,.0025),aft,0x4b4b49);
      }
      const lamp=plane(shift(roof(1.48,0),0,-.035,0),1.57);
      pad(lamp,.157,.070,.014,.013,liner);
      pad((x,y,z)=>lamp(x-.010,y,z+.002),.104,.052,.006,.006,0xbab49f);
      pad((x,y,z)=>lamp(x+.055,y,z+.004),.015,.027,.010,.003,ash);
      const mirror=fc?[.012,1.107,-.084]:[0,s.height-.111,-.204];
      const glassPlane=z=>plane(shift(mirror,0,0,z),0,fc?.245:0);
      pad(glassPlane(0),.212,.064,.027,.011,black,'trim',true);
      pad(glassPlane(.002),.195,.049,.010,.006,0x849091,'mirrors');
      if(fc){
        const boss=shift(roof(1.018,0),0,-.013,0);
        rod(b,'trim',shift(mirror,0,.019,0),shift(boss,0,-.013,0),.008,black,7);
        rod(b,'trim',shift(boss,0,-.017,0),boss,.018,black,10);
      }else rod(b,'trim',shift(mirror,0,.019,0),shift(mirror,0,.070,.066),.008,black,6);
      return cup;
    }

    // One printed sheet per cabin. Needles rotate around the same pivots
    // used to draw the scales, without touching a texture while driving.
    const cabinPrint={
      meters:[8,8,1008,336],climate:[8,352,486,142],radio:[8,502,486,153],
      bank:[504,352,500,153],clock:[504,513,203,51],hazard:[715,513,52,51],
      horn:[780,513,219,92],knob:[506,569,163,163],passenger:[8,664,401,50],
      rocker:[678,614,126,135],lights:[818,614,130,135],key:[422,668,75,48],cloth:[8,768,1008,248]
    };
    function cabinInk(id,u,v){
      const [x,y,w,h]=cabinPrint[id];
      return [(x+u*w)/1024,1-(y+(1-v)*h)/1024];
    }
    const meterSweep=t=>(.754+1.492*t)*Math.PI;
    function rivalPanel(fc){
      return {center:[.345,fc?.894:.883,fc?-.463:-.506],tilt:-.238,
        tach:fc?512:679,speed:fc?825:345,rev:fc?9:10};
    }
    function fcAndSkylineFinishes(std,fc){
      const m={};
      const layout=rivalPanel(fc);
      const sheet=texture(1024,1024,ctx=>{
        const c=ctx;
        c.textBaseline='middle';c.textAlign='center';
        const dark='#111316',light=fc?'#f8ecd4':'#f1f1ec',alum='#a8a9a5',red='#fa5538';
        const lcd=fc?'#a5ecc6':'#a6e5e4';
        const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
        const text=(s,x,y,size,color=light,w=512,bold=600)=>{
          c.font=bold+' '+size+'px Arial,sans-serif';c.fillStyle=color;c.fillText(s,x,y,w);
        };
        const line=(x,y,X,Y,w,col)=>{
          c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
        };
        function circle(x,y,r,w,col,a=0,z=tau){
          c.beginPath();c.arc(x,y,r,a,z);
          if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke();}
          else{c.fillStyle=col;c.fill();}
        }
        function ray(x,y,angle,a,b,w,col){
          const u=Math.cos(angle),v=Math.sin(angle);
          line(x+a*u,y+a*v,x+b*u,y+b*v,w,col);
        }
        fill(0,0,1024,1024,dark);
        for(const tach of [true,false]){
          const x=tach?layout.tach:layout.speed,y=176,r=(fc&&!tach)?133:143;
          const max=tach?layout.rev:9,n=max*5,hot=(fc?7.5:8)/max;
          circle(x,y,r+4,4,'#36393d');
          circle(x,y,r,0,'#101115');
          circle(x,y,r-9,1.7,alum,meterSweep(0),meterSweep(1));
          if(tach)circle(x,y,r-17,14,'#a82620',meterSweep(hot),meterSweep(1));
          for(let i=0;i<=n;i++){
            const a=meterSweep(i/n),col=tach&&i/n>=hot?red:light;
            ray(x,y,a,r-(i%5?18:29),r-9,i%5?2.0:4,col);
            if(i%5===0)text(i/5*(tach?1:20),x+(r-46)*Math.cos(a),y+(r-46)*Math.sin(a),tach?22:19,col);
          }
          if(tach){
            text('×1000 r/min',x,y-33,14,light);
            if(fc)text('TURBO',x,y+58,15,'#e38d56');
            else{text('GT',x,y+47,19,alum);text('R',x,y+67,26,'#b5362d');}
          }else{
            text('km/h',x,y+33,16,light);
            for(let i=0;i<6;i++){
              fill(x-52+17*i,y-56,16,23,'#262928');
              text((fc?'079418':'062571')[i],x-44+17*i,y-44,17,light,15);
            }
            text('0 0 0 . 0',x,y+72,17,alum);
          }
        }
        function auxiliary(x,y,r,name,left,right,value,bank=false){
          const a0=bank?.77:1.11,a1=bank?2.23:1.89;
          const a=t=>mix(a0,a1,t)*Math.PI;
          circle(x,y,r,2.5,'#43454b');circle(x,y,r-3,0,'#101114');
          const ticks=bank?12:8;
          for(let i=0;i<=ticks;i++)ray(x,y,a(i/ticks),r-(i%4?11:16),r-6,i%4?1.25:2.7,light);
          for(const k of [0,1])text(k?right:left,x+(r-26)*Math.cos(a(k)),y+(r-26)*Math.sin(a(k)),13,k&&name==='TEMP'?red:light,28);
          text(name,x,y+(bank?30:21),bank?13:12,alum,r*1.37);
          if(value!==null){
            ray(x,y,a(value),-9,r-13,3.5,fc?'#ef8b3c':'#f36742');
            circle(x,y,6,0,'#46454b');
          }
        }
        const sub=fc?[['OIL P','0','8',.41],['FUEL','E','F',.75],['BOOST','−','+',.26],['TEMP','C','H',.44]]:
          [['FUEL','E','F',.73],['FRONT TQ','0','50',.02],['OIL P','0','8',.45],['TEMP','C','H',.46]];
        sub.forEach((g,i)=>auxiliary(fc?[92,242,92,242][i]:[91,91,933,933][i],(fc?i>1:i%2)?247:106,65,...g));
        for(let i=0;i<5;i++)fill(428+i*37,318,31,14,i===1?'#54211d':'#2e3232');
        // Slider-controlled Mazda unit and the Nissan automatic climate head.
        const key=(x,y,w,h,label,lit=false)=>{
          fill(x,y,w,h,'#3e4246');fill(x+1,y+3,w-2,h-4,'#25282b');
          text(label,x+w/2,y+h*.56,Math.min(16,h*.51),lit?lcd:light,w-6);
          if(lit)fill(x+w*.33,y+3,w*.34,2,lcd);
        };
        if(fc){
          ['VENT','BI-L','HEAT','MIX','DEF','REC','A/C'].forEach((v,i)=>key(16+i*68,359,62,42,v,i===2));
          for(let i=0;i<2;i++){
            const x=20+i*243;
            for(let j=0;j<12;j++)fill(x+j*18,419-(i?j*.86:0),16,5+(i?j*.86:0),i?alum:(j<6?'#5078bf':red));
            fill(x,452,215,7,'#3d4144');
            text(i?'OFF   1      2      3      4':'COOL                   HOT',x+106,479,13,light,208);
          }
          fill(511,363,487,47,'#243635');
          text('GRAPHIC   EQUALIZER',625,386,15,lcd);
          for(let i=0;i<13;i++)for(let j=0;j<2+Math.floor(2+2*Math.sin(i*2));j++)fill(764+17*i,400-6*j,12,4,j<4?lcd:'#ee9c60');
          for(let i=0;i<9;i++){
            const x=555+i*49,y=456+12*Math.sin(1.1*i);
            fill(x-2,423,4,66,'#37393c');fill(x-12,y,24,9,alum);
          }
        }else{
          fill(77,363,227,48,'#23302f');text('AUTO    23.0 °C',193,390,24,lcd);
          for(const [i,s] of ['OFF','AUTO','MODE','FAN','VENT','A/C','↺'].entries())key(15+68*i,428,62,52,s,i===1);
          key(320,365,72,44,'▲');key(396,365,80,44,'▼');
          [['VOLT','8','18',.61],['OIL °C','50','150',.4],['BOOST','−7','7',.22]].forEach((g,i)=>auxiliary(591+163*i,429,71,...g,true));
        }
        // Single DIN cassette deck with an illuminated tuner and push keys.
        fill(96,511,279,25,'#3c4145');fill(102,515,267,16,'#07090a');key(394,509,67,29,'▲');
        fill(104,548,270,54,'#203939');text('FM  1      80.0  MHz',239,574,22,lcd);
        for(let i=0;i<6;i++)key(74+57*i,611,51,34,String(i+1));
        for(const x of [26,405])text(x===26?'VOL':'TUNE',x+30,626,13,alum);
        text('12:46',605,540,39,lcd);
        line(722,555,742,521,4,red);line(742,521,762,555,4,red);line(722,555,762,555,4,red);
        text('!',742,542,19,red);
        if(fc){
          fill(782,515,215,87,'#232423');
          text('momo',889,556,55,'#e5be75',194,800);
        }else{
          fill(752,511,259,98,'#292b2e');
          text('GT',889,536,39,'#96979a',120,800);
          text('R',889,581,55,'#b7afb0',116,800);
        }
        text(fc?'SAVANNA   RX-7':'S K Y L I N E',207,689,35,alum,375,500);
        fill(503,569,167,163,'#1d1d1e');
        line(548,649,626,649,4,alum);
        for(let i=0;i<3;i++){
          const x=548+i*39;line(x,627,x,670,4,alum);
          text(String(i*2+1),x,611,26,light);text(['2','4','R'][i],x,688,26,light);
        }
        key(684,618,114,44,'AUTO',true);key(684,667,114,35,'WASH');key(684,708,114,36,'INT');
        key(824,618,118,44,'LIGHTS');key(824,667,118,35,'FOG');key(824,708,118,36,'OFF');
        text('AUTO',459,692,21,light,66);
        // Woven, muted two-tone yarn on the door cards and seat inserts.
        fill(0,754,1024,270,fc?'#51555c':'#727884');
        for(let i=0;i<90;i++)line(-300+16*i,758,16*i,1019,3,fc?'#606367':'#838893');
        for(let y=765;y<1023;y+=5)fill(0,y,1024,2,'rgba(0,0,0,.145)');
        for(let y=766;y<1023;y+=7)for(let x=(y%2)*5;x<1024;x+=10)fill(x,y,3,2,'rgba(245,239,237,.21)');
      });
      m.instruments=std(.58,.03,{map:sheet,emissiveMap:sheet,emissive:fc?0xffe6c5:0xe1efe5,emissiveIntensity:.22});
      m.clothInsert=std(.91,.005,{map:sheet});
      m.needles=std(.47,.04,{emissive:0xff490d,emissiveIntensity:.26});
      return m;
    }

    // Rotate complete subassemblies in their inclined local planes. These
    // transforms do not rebuild the batch or dirty the atlas while driving.
    function fcAndSkylineControls(materials,body,c){
      const fc=c.id==='fc3s',dy=c.s.height-1.34,layout=rivalPanel(fc);
      const b=new GeometryBatch(materials),aft=[0,0,1];
      const [rim,y,z]=wheelHub(fc),leather=fc?0x242528:0x2c2d30;
      const polar=(a,r,z=0)=>[Math.cos(a)*r,Math.sin(a)*r,z];
      b.patch('trim',48,8,(u,v)=>{
        const angle=u*tau,p=v*tau;
        const pad=.0057*Math.exp(-((Math.sin(angle)-.29)**2)/.023);
        const r=(fc?.014:.016)+pad;
        return polar(angle,rim+r*Math.cos(p)-pad,.9*r*Math.sin(p));
      },(u,v)=>polar(u*tau,Math.cos(v*tau),Math.sin(v*tau)),leather);
      tube(b,'trim',seq(40,u=>polar(u*tau,rim-(fc?.011:.012),.008)),.0011,0x696566,4);
      for(const a of [fc?.03:-.094,Math.PI-(fc?.03:-.094),1.5*Math.PI]){
        const cs=Math.cos(a),sn=Math.sin(a);
        const spoke=(u,v)=>{
          const t=v*tau,d=mix(.016,rim-.004,u);
          const taper=.016+(fc?.010:.024)*(1-u)**3+.010*u**6;
          const q=taper*Math.sign(Math.cos(t))*Math.abs(Math.cos(t))**.51;
          return [cs*d-sn*q,sn*d+cs*q,-.011*(1-u)+(fc?.005:.011)*Math.sin(t)];
        };
        b.patch('trim',6,8,spoke,(_,v)=>[-sn*Math.cos(v*tau),cs*Math.cos(v*tau),Math.sin(v*tau)],fc?0x484b50:leather);
        if(fc){
          rod(b,'trim',polar(a,.102,.001),polar(a,.102,.004),.008,0x111214,10);
          rod(b,'trim',polar(a,.072,.000),polar(a,.072,.002),.006,0x18191b,9);
        }
      }
      if(fc){
        rod(b,'trim',[0,0,-.028],[0,0,.007],.049,0x27282a,20,.045);
        for(let i=0;i<6;i++)rod(b,'trim',polar(tau*i/6,.037,.005),polar(tau*i/6,.037,.008),.0028,0x908e87,6);
        rod(b,'trim',[0,0,.007],[0,0,.016],.028,0x141719,22,.024);
      }else{
        const curve=v=>Math.sign(v)*Math.abs(v)**.61;
        b.patch('trim',24,6,(u,v)=>{
          const a=tau*u,t=v*Math.PI,x=curve(Math.cos(a)),y=curve(Math.sin(a));
          return [(.075+.017*y)*x*Math.sin(t),-.013+.055*y*Math.sin(t),-.006+.031*Math.cos(t)];
        },(u,v)=>polar(u*tau,Math.sin(v*Math.PI),Math.cos(v*Math.PI)),leather);
      }
      b.patch('clothInsert',1,1,(u,v)=>[(u-.5)*(fc?.041:.046),(v-.5)*(fc?.016:.030)-(fc?0:.007),fc?.0165:.0258],
        aft,white,(u,v)=>cabinInk('horn',u,v));
      const wheel=b.build(fc?'MOMO leather wheel':'GT-R leather wheel');
      wheel.position.set(.345,y+dy,z);wheel.rotation.x=-.356;body.add(wheel);
      const pointers=[layout.speed,layout.tach].map((pivot,i)=>{
        const batch=new GeometryBatch(materials),r=fc&&!i?.042:.046;
        batch.face('needles',[[-.009,-.00145,0],[r,-.00083,0],[r,.00083,0],[-.009,.00145,0]],aft,0xff6c36);
        rod(batch,'needles',[0,0,0],[0,0,.003],.0048,0x241e18,10);
        const needle=batch.build(i?'Tachometer':'Speedometer'),[x,y,z]=layout.center;
        needle.position.set(x+(pivot-512)*.00035,y+dy+.00086,z+.0036);needle.rotation.x=layout.tilt;
        body.add(needle);return needle;
      });
      const controls={
        wheel,view:{eye:[.004,1.097+dy,.204],target:[.026,.737+dy,fc?-.471:-.505],fov:67},
        motion(steer,speed,rpm){
          wheel.rotation.z=steer*(fc?15.2:16.5);
          pointers[0].rotation.z=-meterSweep(clamp(Math.abs(speed)/50,0,1));
          pointers[1].rotation.z=-meterSweep(clamp(rpm/(layout.rev*1000),0,1));
        },
        night(night){
          materials.instruments.emissiveIntensity=night?.54:.29;
          materials.needles.emissiveIntensity=night?.44:.21;
        }
      };
      controls.motion(0,0,c.s.idle);controls.night(false);return controls;
    }
    const interior=fc=>({
      finishes:std=>fcAndSkylineFinishes(std,fc),build:fcAndSkylineCabin,controls:fcAndSkylineControls,
      grip:wheelHub(fc)
    });
    return {fc3sInterior:interior(true),bnr32Interior:interior(false)};
  })();

  // Early ɛ̃fini Type R. All coordinates are in the body frame. The bifurcated
  // fascia, meter cluster and saddle share the same right-hand driver datum.
  const {fdCabin,fdControls,fdFinishes}=(()=>{
    const {GeometryBatch,texture,box,rod,tube}=TougeCarGeometry;
    const {lerp:mix,clamp}=THREE.MathUtils,pi=Math.PI,turn=2*pi;
    const aft=[0,0,1],up=[0,1,0],down=[0,-1,0],forward=[0,0,-1];
    const rubber=0x1a1c1e,ebony=0x27292b,vinyl=0x3c3e42,pewter=0x9fa7aa;
    const seq=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
    const join=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
    const plus=(a,b)=>a.map((v,i)=>v+b[i]);
    const flatten=(x,n)=>Math.sign(x)*Math.abs(x)**n;
    const driver=.345,hub=[driver,.744,-.341],rake=-.289;
    const faces={
      tach:[4,4,338,338],speed:[352,4,312,312],press:[682,4,160,160],
      fuel:[852,4,160,160],temp:[682,172,160,160],horn:[852,172,160,160],
      climate:[4,353,629,193],radio:[4,555,629,269],knob:[649,348,132,132],
      grille:[789,348,222,222],controls:[648,493,123,74],seat:[648,577,364,438],
      plate:[4,834,252,61],stalk:[4,909,221,66],timer:[265,834,319,80]
    };
    const uv=(name,u,v)=>{
      const [x,y,w,h]=faces[name];
      return [(x+w*u)/1024,1-(y+h*(1-v))/1024];
    };
    const sweep=t=>(.810+t*1.375)*pi;
    function fdFinishes(std){
      const map=texture(1024,1024,c=>{
        const ink='#151618',lit='#fff6dd',hot='#f44623',green='#b4ecbd';
        const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
        const disc=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill();};
        const line=(color,width,...pts)=>{
          c.beginPath();c.moveTo(pts[0],pts[1]);
          for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
          c.strokeStyle=color;c.lineWidth=width;c.stroke();
        };
        const text=(str,x,y,size,color=lit,font='Arial')=>{
          c.textAlign='center';c.textBaseline='middle';
          c.font='bold '+size+'px '+font;c.fillStyle=color;c.fillText(str,x,y);
        };
        const draw=(id,fn)=>{
          const [x,y,w,h]=faces[id];
          c.save();c.translate(x,y);fn(w,h);c.restore();
        };
        fill(0,0,1024,1024,ink);
        // Printed railway scales. Only the two moving pointers are geometry.
        function meter(name,max,step,scale,label){
          draw(name,w=>{
            c.translate(w/2,w/2);c.scale(w/330,w/330);
            disc(0,0,164,'#101113');
            const tach=name==='tach';
            for(let i=0;i<=max*step;i++){
              const a=sweep(i/(max*step)),co=Math.cos(a),si=Math.sin(a);
              const major=i%step===0,color=tach&&i>=step*8?hot:lit;
              const r=major?125:139;
              line(color,major?5:2,r*co,r*si,151*co,151*si);
              if(major)text(String(i/step*scale),101*co,101*si+1,tach?27:22,color);
              if(tach&&i===step*8){
                c.beginPath();c.arc(0,0,116,sweep(8/max),sweep(1));c.strokeStyle=hot;c.lineWidth=8;c.stroke();
              }
            }
            text(label,0,-49,tach?14:19);
            if(tach){
              text('ROTARY',0,54,12,'#c8c2b8');
              text('TWIN TURBO',0,73,13,'#b7b1a6');
            }else{
              fill(-62,39,124,28,'#030508');
              [...'063887'].forEach((ch,i)=>{
                fill(-60+i*20,41,19,23,'#232526');text(ch,-50+i*20,54,20);
              });
              fill(-40,82,80,24,'#090b0e');
              text('048',-9,95,18);fill(21,83,17,21,lit);text('6',29,95,18,ink);
            }
          });
        }
        meter('tach',9,5,1,'x1000r/min');meter('speed',9,4,20,'km/h');
        for(const [name,labels,unit,pointer] of [
          ['press',['0','4','8'],'OIL',.46],['fuel',['E','½','F'],'FUEL',.69],['temp',['C','','H'],'WATER',.47]
        ])draw(name,()=>{
          disc(80,80,79,'#101113');
          const polar=(t,r)=>[80+r*Math.cos((1.05+t*.90)*pi),91+r*Math.sin((1.05+t*.90)*pi)];
          for(let i=0;i<=8;i++){
            line(i===8&&name==='temp'?hot:lit,i%4?2:4,...polar(i/8,66),...polar(i/8,i%4?61:55));
            if(i%4===0)text(labels[i/4],...polar(i/8,43),17);
          }
          text(unit,80,119,14);
          line(hot,4,80,91,...polar(pointer,59));disc(80,91,10,'#35383a');
        });
        draw('horn',()=>{
          disc(80,80,79,'#303134');disc(80,80,72,'#18191d');disc(80,80,65,'#34363a');
          c.lineWidth=7;c.strokeStyle='#b1b2ae';c.lineJoin='round';
          c.beginPath();c.moveTo(39,65);c.bezierCurveTo(48,37,112,37,121,65);
          c.bezierCurveTo(111,92,91,110,80,114);
          c.bezierCurveTo(65,106,48,89,47,75);
          c.bezierCurveTo(60,58,87,60,100,67);
          c.bezierCurveTo(92,78,66,86,50,87);c.stroke();
        });
        draw('climate',(w,h)=>{
          fill(0,0,w,h,'#2a2c2e');
          for(const [x,y] of [[210,104],[445,86]]){
            disc(x,y,81,ink);
            for(let i=0;i<=14;i++){
              const a=sweep(i/14),ca=Math.cos(a),sa=Math.sin(a);
              line(x===210?i<7?'#5fbcff':'#f57248':lit,x===210?12:3,
                x+ca*64,y+sa*64,x+ca*76,y+sa*76);
            }
          }
          for(let i=0;i<5;i++){
            const a=sweep(i/4);
            text(['0','1','2','3','4'][i],445+Math.cos(a)*66,86+Math.sin(a)*66,14);
          }
          text('A/C',325,63,16);fill(310,76,29,6,green);
          text('AUTO',328,138,14);text('OFF',443,152,13);
          text('20',161,44,14);text('25',210,21,14);text('30',262,44,14);
          for(const [x,y,label] of [[567,55,'↻'],[567,111,'⇈'],[565,163,'⌁']]){
            fill(x-34,y-22,68,41,'#131619');fill(x-30,y-18,60,33,'#36393b');
            text(label,x,y,22);
          }
          disc(66,134,38,'#101115');disc(66,134,32,'#d42114');
          line(lit,4,49,146,66,115,83,146,49,146);
        });
        draw('radio',(w,h)=>{
          fill(0,0,w,h,'#0e1012');
          for(const y of [6,135]){
            fill(6,y,w-12,124,'#303337');fill(11,y+3,w-22,118,'#222628');
          }
          fill(93,25,397,61,'#080d0e');fill(99,29,385,52,'#152522');
          text('FM  1',142,53,19,green);text('79.5',272,56,44,green,'monospace');
          text('MHz',349,65,15,green);text('ST',462,44,12,green);
          for(let i=0;i<8;i++)fill(377+7*i,61,5,8+5*Math.sin(i*1.54),'#92d4aa');
          text('VOLUME',51,104,13);text('TUNE',562,103,14);
          for(let i=0;i<6;i++){
            fill(97+66*i,91,61,30,ink);text(i+1,126+66*i,107,15);
          }
          fill(90,151,402,52,'#0d0f10');fill(102,157,379,39,'#1b1c1f');
          text('AUTO REVERSE    ◀ ◀    ▶ ▶',291,175,14,'#e4e4d4');
          for(const [i,label] of ['AM/FM','TAPE','SCAN','SEEK','DISC','DOLBY NR','▲'].entries()){
            fill(21+i*84,218,79,31,'#121518');text(label,59+i*84,235,13);
          }
          text('BOSE',555,172,25);
        });
        draw('knob',()=>{
          fill(0,0,132,132,'#202123');
          line(lit,4,30,65,102,65);
          for(let i=0;i<3;i++){
            line(lit,4,30+36*i,44,30+36*i,87);
            text(1+2*i,30+36*i,25,24);text(i===2?'R':2+2*i,30+i*36,105,24);
          }
        });
        draw('grille',()=>{
          fill(0,0,222,222,'#35373b');
          for(let y=0;y<=222;y+=5)for(let x=(y%10)/2;x<=222;x+=5)disc(x,y,1.9,'#121416');
        });
        draw('controls',()=>{
          fill(0,0,123,74,'#16181b');
          for(const x of [6,64]){
            fill(x,6,53,60,'#393b3e');fill(x,8,53,6,'#575b5e');
            text(x===6?'AUTO':'▱',x+26,37,x===6?12:23);
          }
        });
        draw('seat',()=>{
          fill(0,0,364,438,'#525461');
          for(let y=0;y<438;y+=6)for(let i=0;i<365;i+=8){
            const x=i+(y%12?4:0);
            fill(x,y,4,3,'#686978');fill(x+2,y+3,4,2,'#404250');
          }
          for(const y of [108,218,328]){
            fill(0,y-2,364,4,'#3f4250');fill(0,y+2,364,1,'#828291');
          }
        });
        draw('plate',()=>text('R X - 7',126,31,46,'#cfbea3'));
        draw('stalk',()=>{text('◀   OFF   ◉    ☰   ▶',109,34,17);});
        draw('timer',()=>{
          fill(0,0,319,80,'#101316');
          text('  5 : 4 0',156,39,44,'#89cf9c','monospace');
          text('H',27,38,14);text('M',289,38,14);
        });
      });
      return {
        instruments:std(.57,.02,{map,emissiveMap:map,emissive:0xffefdf,emissiveIntensity:.26}),
        clothInsert:std(.85,.01,{map}),
        needles:std(.45,.045,{emissive:0xff2704,emissiveIntensity:.28})
      };
    }

    // A local (right, up, depth) plane. A sloped control panel, its switches,
    // the printed legends and the return surfaces use the same transform.
    const frame=(x,y,z,tilt=0,yaw=0)=>(u,v,d=0)=>[x+u,y+v,z+v*tilt-u*yaw+d];
    const inset=(at,x,y,d=0)=>(u,v,z=0)=>at(u+x,v+y,d+z);
    function decal(b,name,at,w,h,light=true,dir=aft){
      b.patch(light?'instruments':'clothInsert',1,1,
        (u,v)=>at((u-.5)*w,(v-.5)*h),dir,0xffffff,(u,v)=>uv(name,u,v));
    }
    // Rolled and turned bands. Each row gives horizontal/vertical radii and
    // depth. A final radius of zero caps the control without a second mesh.
    function band(b,mat,at,rows,col,N=20,power=1,out=aft){
      const xy=t=>[flatten(Math.cos(t),power),flatten(Math.sin(t),power)];
      const atRow=(a,i)=>{
        const [x,y]=xy(a),[w,h,d]=rows[i];return at(x*w,y*h,d);
      };
      const cap=rows.at(-1)[0]===0,steps=rows.length-(cap?2:1);
      b.patch(mat,N,steps,(u,v)=>atRow(turn*u,Math.round(v*steps)),
        (u,v)=>{
          const i=Math.max(1,Math.round(v*steps)),s=Math.sign(rows[i][2]-rows[i-1][2]);
          if(!s)return out;
          const p=atRow(turn*u,i-1),q=at(0,0,rows[i-1][2]);
          return p.map((x,j)=>(x-q[j])*s+.010*out[j]);
        },col);
      if(cap){
        const last=rows[steps],centre=at(0,0,last[2]);
        for(let i=0;i<N;i++)b.face(mat,[centre,atRow(i*turn/N,steps),atRow((i+1)*turn/N,steps)],out,col);
      }
    }
    function disc(b,name,at,r,light=true,out=aft){
      b.patch(light?'instruments':'clothInsert',28,1,
        (u,v)=>at(r*v*Math.cos(turn*u),r*v*Math.sin(turn*u)),out,0xffffff,
        (u,v)=>uv(name,.5+.5*v*Math.cos(turn*u),.5+.5*v*Math.sin(turn*u)));
    }

    function fascia(b,c){
      const base=q=>c.roof(0,q*.971);
      const xOf=q=>base(q)[0];
      const crossSection=q=>{
        const x=xOf(q),p=base(q),m=Math.exp(-(((x-driver)/.219)**12));
        const y=.767-.018*q*q,z=-.489+.051*q*q-.124*m;
        return [[x,p[1]-.011,p[2]+.007],[x,p[1]-.006,p[2]+.042],
          [x,y-.004,mix(p[2],z,.48)],[x,y,z-.060],
          [x,y-.002,z-.028],[x,y-.011,z-.009],[x,y-.034,z],
          [x,y-.092,z+.019],[x,y-.146,z+.015],
          [x,y-.157,z+.011],[x,y-.161,z+.002],
          [x,y-.228,z-.013],[x,y-.263,z-.107],
          [x,y-.294,-.705],[x,.225,-.747]];
      };
      const row=(u,v)=>crossSection(2*u-1)[Math.round(v*14)];
      b.patch('trim',44,14,row,(_,v)=>v<.31?up:v<.82?aft:[0,-.36,1],vinyl);
      b.patch('trim',30,1,(u,v)=>{
        const p=base(u*2-1);return [p[0],p[1]-.117*v-.003,p[2]+.004];
      },aft,rubber);
      for(const k of [-1,1]){
        const slot=t=>{
          const q=k*(.182+.594*t),[x,y,z]=base(q);
          return [x,y-.0015,z+.064];
        };
        tube(b,'trim',seq(12,slot),.006,rubber,6);
        // Inner A-pillar returns end in the sill roll.
        b.patch('trim',14,4,(u,v)=>{
          const a=c.roof(u,k*.939),d=c.sidePane(k,u,.935);
          const p=join(a,d,v);
          return [p[0]-k*(.006+.011*Math.sin(pi*v)),p[1]-.012,p[2]+.006];
        },[-k,-1,1],ebony);
        tube(b,'trim',seq(11,u=>{
          const p=c.roof(.02+.981*u,k*.970);return [p[0]-k*.018,p[1]-.020,p[2]+.008];
        }),.012,0x343639,8);
        // Weatherstrip and headliner continue behind the B-post, closing the
        // inside of the narrow flange above the side glass.
        b.patch('cloth',18,3,(u,v)=>{
          const p=join(c.roof(1+u,k*.969),c.sidePane(k,1+u,.935),v);
          p[0]-=.010*k;p[1]-=.012;return p;
        },[-k,-1,0],0x36393a);
        tube(b,'trim',seq(18,u=>{
          const p=c.sidePane(k,1+u,.944);
          p[0]-=k*.016;p[1]-=.011;return p;
        }),.009,ebony,7);
      }
      // Glovebox seam and the vertical passenger air outlet.
      const bin=frame(-.368,.673,-.445,-.136,.061);
      const shape=(t,w,h,d)=>bin(w*flatten(Math.cos(turn*t),.32),h*flatten(Math.sin(turn*t),.39),d);
      const edge=seq(36,t=>shape(t,.224,.061,0));
      tube(b,'trim',edge,.0033,rubber,6);
      band(b,'trim',bin,[[.231,.066,-.049],[.227,.064,-.003],[.223,.059,.002],[0,0,.005]],0x414348,36,.32);
      const pull=inset(bin,.129,-.057,.003);
      band(b,'trim',pull,[[.044,.013,0],[.041,.012,.006],[0,0,.007]],rubber,16,.5);
      rod(b,'satin',pull(-.032,.003,.007),pull(.032,.003,.007),.004,0x66696a,8);
      const vent=inset(bin,-.164,.002,.005);
      band(b,'trim',vent,[[.049,.054,-.003],[.046,.051,.009],[0,0,.010]],rubber,20,.52);
      for(let j=-3;j<=3;j++)
        rod(b,'trim',vent(-.034,j*.011,.011),vent(.034,j*.011,.011),.0032,0x666869,5);
      // The original speaker perforations and small defroster grilles are
      // inset flush into the sloping passenger cover.
      const speaker=(x,z,d=0)=>[-.340+x,.758+.008*x-.040*z+d,-.624-z];
      band(b,'trim',speaker,[[.068,.046,-.010],[.065,.043,.005],[0,0,.005]],ebony,20,.54,up);
      b.patch('clothInsert',20,1,(u,v)=>{
        const x=flatten(Math.cos(turn*u),.54),y=flatten(Math.sin(turn*u),.54);
        return speaker(.062*x*v,.040*y*v,.0058);
      },up,0xc4c5c8,(u,v)=>uv('grille',.5+.48*v*Math.cos(turn*u),.5+.48*v*Math.sin(turn*u)));
      // A level perch for the 70 mm water cup clears the sloped screen.
      const cup=[-.123,.769,-.568];
      rod(b,'trim',plus(cup,[0,-.014,0]),cup,.042,ebony,20,.040);
      return cup;
    }

    const bank=frame(driver,.755,-.533,-.226);
    const meters=[
      ['tach',0,.012,.055],['speed',.111,.001,.048],
      ['press',-.084,.035,.027],['fuel',-.140,-.007,.026],['temp',-.081,-.024,.026]
    ];
    function meterHood(b){
      // The instrument hood grows from the shoulder of the centre fascia.
      // Its visor curves around both outer gauges and rolls back to the glass.
      const arc=u=>{
        const t=pi*(1-u);
        return [.202*flatten(Math.cos(t),.88),-.070+.176*flatten(Math.sin(t),.85)];
      };
      const skin=(u,v)=>{
        const [x,y]=arc(u),p=bank(x,y,.101-.155*x*x);
        const k=Math.sin(pi*u),drop=Math.max(0,(v-.557)/.443);
        return [p[0]-.045*x*v,p[1]+.011*Math.sin(pi*v)-(.016+.101*k)*drop**1.45,
          mix(p[2],-.644,v)];
      };
      const out=u=>[Math.cos(pi*(1-u)),Math.sin(pi*u),.20];
      b.patch('trim',32,8,skin,out,vinyl);
      b.patch('trim',32,1,(u,v)=>{
        const p=skin(u,0),n=out(u);return [p[0]-.009*v*n[0],p[1]-.011*v*n[1],p[2]+.003*v];
      },aft,0x404245);
      b.patch('trim',32,4,(u,v)=>{
        const p=skin(u,v),n=out(u);return [p[0]-.009*n[0],p[1]-.011*n[1],p[2]+.003];
      },u=>out(u).map(n=>-n),ebony);
      for(const u of [0,1]){
        b.patch('trim',7,1,(v,l)=>{
          const p=skin(u,v);
          return [p[0],mix(.567,p[1],l),p[2]];
        },[2*u-1,0,1],vinyl);
      }
      b.patch('trim',32,1,(u,v)=>{
        const [x,y]=arc(u);return bank(x,mix(-.077,y-.003,v),-.004);
      },aft,0x1d2024);
      b.patch('trim',24,5,(u,v)=>{
        const x=.405*(u-.5);
        return [x+driver,.675-.049*v-.029*Math.sin(v*pi),-.568+.126*v];
      },up,ebony);
      for(const [name,x,y,r] of meters){
        const at=inset(bank,x,y);
        band(b,'satin',at,[[r+.003,r+.003,-.006],[r+.003,r+.003,.005],[r+.001,r+.001,.008],[r,r,.002]],0x545960,28);
        disc(b,name,at,r);
      }
      decal(b,'timer',inset(bank,-.001,-.053,.002),.075,.018);
      // The combination switch shroud and both stalks sit behind the wheel.
      // A narrow neck keeps the gauge faces visible from the driver's eye.
      rod(b,'trim',[driver,.665,-.572],[driver,.692,-.426],.048,vinyl,14,.044);
      rod(b,'trim',[driver,.692,-.426],hub,.044,rubber,16,.031);
      for(const k of [-1,1]){
        const a=[driver+k*.035,.699,-.418],d=[driver+k*.112,.722,-.405];
        rod(b,'trim',a,d,.008,ebony,7,.009);
        rod(b,'trim',d,plus(d,[k*.032,.003,0]),.014,0x383a3b,9);
        decal(b,'stalk',frame(d[0]+k*.015,.725,-.391,-.43),.029,.009,false);
      }
      for(const x of [-.181,.181]){
        const p=bank(x,-.022,.034);
        rod(b,'satin',bank(x,-.022,0),p,.008,rubber,10);
        rod(b,'trim',p,plus(p,[0,0,.006]),.010,0x414449,10);
      }
    }

    // The HVAC panel faces the driver. Its paired round controls rise up to
    // the right, following the oblong centre outlets and meter nacelle.
    function stack(b){
      const at=frame(.005,.591,-.402,-.216,.198);
      band(b,'trim',at,[[.155,.168,-.169],[.153,.164,-.047],[.145,.162,-.014],[.135,.155,0],[0,0,.003]],0x3c3f43,40,.24);
      const ac=inset(at,-.017,.052,.007);
      band(b,'satin',ac,[[.115,.039,-.009],[.113,.037,.003],[0,0,.004]],0x1d1f21,20,.32);
      decal(b,'climate',inset(ac,0,0,.005),.217,.066);
      for(const [dx,dy] of [[-.036,-.002],[.045,.004]]){
        const knob=inset(ac,dx,dy,.005);
        band(b,'satin',knob,[[.020,.020,0],[.018,.018,.016],[.016,.016,.018],[0,0,.019]],0x292d30,18);
        rod(b,'trim',knob(0,-.012,.019),knob(0,.012,.019),.0044,0x626567,6);
        rod(b,'trim',knob(0,.005,.023),knob(0,.012,.023),.0017,0xe2e6e4,5);
      }
      const player=inset(at,-.013,-.040,.010);
      band(b,'trim',player,[[.109,.052,-.015],[.106,.050,.003],[0,0,.004]],rubber,20,.24);
      decal(b,'radio',inset(player,0,0,.005),.198,.085);
      for(const k of [-1,1]){
        const knob=inset(player,k*.080,.024,.005);
        band(b,'satin',knob,[[.010,.010,0],[.010,.010,.010],[.009,.009,.012],[0,0,.012]],0x282a2b,13);
      }
      // A two-piece register with slightly up-swept horizontal vanes.
      const slot=(x,y,d=0)=>at(-.018+x,.115+y+.11*x,d+.004);
      band(b,'trim',slot,[[.110,.034,-.016],[.109,.034,.007],[.103,.030,.013],[0,0,.014]],rubber,28,.72);
      for(let j=-2;j<=2;j++){
        const w=.093-.003*j*j;
        b.patch('trim',8,3,(u,v)=>{
          const [height,depth]=[[.007,.014],[.004,.017],[.002,.0175],[0,.014]][Math.round(v*3)];
          return slot((2*u-1)*w+.006*j*.25,j*.009+height-.003,depth);
        },aft,0x393c40);
      }
      for(const k of [-1,1])for(const j of [1,2,3]){
        const w=k*.024*j;
        rod(b,'trim',slot(w,-.023,.014),slot(w+.004,.021,.014),.0016,0x202124,4);
      }
      rod(b,'satin',slot(-.004,-.027,.013),slot(.003,.027,.013),.0065,0x737579,8);
      for(const k of [-1,1])rod(b,'trim',slot(k*.065,-.005,.017),slot(k*.065,.006,.017),.004,0x858585,6);
      tube(b,'trim',seq(9,u=>{
        const t=u*pi/2;
        return at(-.142+.016*(1-Math.cos(t)),.126-.260*u,-.002+.009*Math.sin(t));
      }),.004,ebony,6);
    }

    function consoleTrim(b){
      // The gearbox casing rises into the lower edge of the centre stack.
      const shroud=(u,v)=>{
        const q=2*u-1,z=-.461+.872*v;
        const top=.425+.029*Math.exp(-(((z+.387)/.161)**2))-.010*v;
        return [(.143-.024*v)*q,top-.020*q**4-.178*q**12,z];
      };
      b.patch('trim',18,13,shroud,(u,v)=>[2*u-1,1,0],vinyl);
      for(const v of [0,1])b.patch('trim',18,1,(u,t)=>{
        const p=shroud(u,v);p[1]=mix(.212,p[1],t);return p;
      },v?aft:forward,ebony);
      const saddle=(x,z,h=0)=>(a,l,d=0)=>[x+a,h+d,z-l];
      const tray=saddle(-.018,.044,.422);
      band(b,'trim',tray,[[.082,.153,-.025],[.081,.149,.002],[0,0,.004]],rubber,24,.26,up);
      const cover=saddle(-.004,.094,.422);
      band(b,'trim',cover,[[.057,.091,.004],[.056,.091,.009],[.051,.084,.012],[0,0,.013]],0x484b50,22,.32,up);
      for(const z of [.048,.103]){
        const seat=saddle(-.076,z,.426);
        band(b,'trim',seat,[[.014,.021,-.001],[.013,.020,.003],[0,0,.004]],0x424249,15,.48,up);
        box(b,'trim',[-.076,.431,z],[.017,.005,.024],rubber);
      }
      decal(b,'controls',saddle(-.011,-.057,.431),.079,.041,false,up);
      // The five speed lever and leather gaiter are separate from the high
      // handbrake boot on the driver's side. Ripples terminate at seams.
      for(const lever of [true,false]){
        const x=lever?-.021:.091,z=lever?-.206:-.079;
        const w=lever?.068:.028,l=lever?.073:.055;
        const seat=saddle(x,z,lever?.433:.422);
        band(b,'satin',seat,[[w+.008,l+.008,-.025],[w+.006,l+.006,.002],[w,l,.006],[0,0,.007]],0x262728,22,.58,up);
        const boot=(u,v)=>{
          const t=turn*u,s=Math.sin(t),d=Math.cos(t);
          const f=1-.74*v+.12*Math.sin(3*pi*v+4*t)*Math.sin(pi*v);
          return seat(w*f*d,l*f*s+v*(lever?-.004:.063),.006+(lever?.071:.082)*v);
        };
        b.patch('trim',20,6,boot,u=>[Math.cos(turn*u),.44,-Math.sin(turn*u)],0x202124);
        for(const i of [2,12])tube(b,'trim',seq(6,v=>boot(i/20,v)),.0015,0x59585a,4);
        const anchor=boot(0,1),base=seat(0,lever?-.004:.063,0);
        base[1]=anchor[1]-.008;
        if(lever){
          rod(b,'metal',base,plus(base,[0,.023,0]),.009,pewter,9);
          const knob=saddle(x,base[2],base[1]+.013);
          band(b,'trim',knob,[[.017,.017,0],[.022,.022,.020],[.028,.027,.052],[.026,.026,.059],[.019,.019,.065],[0,0,.065]],ebony,20,.86,up);
          disc(b,'knob',saddle(x,base[2],base[1]+.079),.018,false,up);
        }else{
          const end=plus(base,[0,.109,-.152]);
          rod(b,'trim',base,end,.018,ebony,12,.015);
          rod(b,'metal',end,plus(end,[0,.009,-.013]),.007,pewter,10);
          tube(b,'trim',[plus(base,[-.018,0,0]),plus(end,[-.015,0,0])],.0016,0x696566,4);
        }
      }
    }

    function door(b,c,k){
      // On both doors a heavily padded waist rail rolls into a deep handle
      // recess. A second sweep takes the armrest forward to the switch bank.
      const dir=[-k,0,0];
      const card=(u,v)=>{
        const a=c.sidePane(k,u*3,0),z=a[2];
        const w=.667+.044*Math.max(0,z-.42);
        return [k*mix(Math.abs(a[0])-.008,w,Math.min(1,v*4)),
          mix(a[1]-.011,.202,v),z];
      };
      b.patch('trim',28,6,card,dir,0x33363a);
      const edge=t=>c.sidePane(k,1.62*t,0);
      b.patch('trim',21,1,(u,v)=>{
        const p=edge(u);return [p[0]-k*(.007+.010*v),p[1]-.011+.029*v*clamp((u-.231)*16,0,1),p[2]];
      },dir,ebony);
      b.patch('trim',21,1,(u,v)=>{
        const p=edge(u);return [p[0]-k*(.017-.011*v),p[1]-.011+(.029-.003*v)*clamp((u-.231)*16,0,1),p[2]];
      },up,rubber);
      box(b,'trim',[k*.659,.448,-.690],[.064,.572,.133],rubber);
      // An inner moulding hides the mirror mounting foot from inside, while
      // avoiding the base of the lever where it meets the outside panel.
      b.patch('trim',8,1,(u,v)=>{
        const a=edge(.294*u);
        return [k*(.649+.006*v),mix(.764,.772+.013*Math.sin(Math.PI*u)**.7,v),a[2]];
      },dir,ebony);
      b.patch('trim',21,5,(u,v)=>{
        const a=edge(u);
        return [k*mix(Math.abs(a[0])-.007,.626,Math.sin(v*pi*.72)),a[1]-.011-.127*v**1.45,a[2]];
      },[-k,.56,0],vinyl);
      const plane=(z,y,w)=>(x,h,d=0)=>[k*(w-d),y+h,z-k*x];
      const pull=plane(-.137,.620,.648);
      band(b,'trim',pull,[[.186,.080,-.038],[.180,.076,.011],[.165,.068,.019],[.139,.054,-.004],[0,0,-.006]],0x27292c,24,.83,dir);
      const run=[[.309,.506,.676],[.279,.504,.644],[.185,.492,.606],[-.074,.485,.598],
        [-.181,.495,.602],[-.251,.522,.606],[-.285,.587,.610],[-.241,.644,.622],[-.138,.671,.625],[-.090,.665,.657],[-.075,.651,.675]];
      const handle=run.map(([z,y,w])=>[k*w,y,z]);
      tube(b,'trim',handle,.033,vinyl,8);
      tube(b,'satin',[[k*.623,.654,-.122],[k*.588,.662,-.110],[k*.579,.544,-.124],[k*.603,.493,-.091]],.017,0x4b4d50,9);
      rod(b,'metal',[k*.610,.606,-.218],[k*.607,.623,-.133],.008,pewter,7);
      box(b,'satin',[k*.606,.525,.027],[.049,.012,.115],rubber);
      decal(b,'controls',(x,y)=>[k*.606+y,.532,.027+x*k],.080,.038,false,up);
      const speaker=plane(-.407,.373,.665);
      band(b,'trim',speaker,[[.102,.102,-.014],[.100,.100,.014],[.094,.094,.017],[0,0,.017]],rubber,24,1,dir);
      disc(b,'grille',inset(speaker,0,0,.018),.092,false,dir);
      if(k>0){
        const outlet=plane(-.364,.650,.609);
        band(b,'trim',outlet,[[.062,.081,-.077],[.057,.076,.006],[0,0,.008]],rubber,18,.7,dir);
        for(let j=-4;j<=4;j++){
          const w=.047-.0014*j*j;
          rod(b,'trim',outlet(-w,j*.012,.009),outlet(w,j*.012,.009),.003,0x606365,5);
        }
      }
      tube(b,'trim',[[k*.645,.929,.623],[k*.607,.850,.331],[k*.581,.475,.035]],.013,0x1f2329,6);
    }

    function footwells(b){
      box(b,'cloth',[0,.206,.012],[1.364,.017,1.575],0x25282c);
      box(b,'trim',[0,.429,-.755],[1.386,.444,.040],0x212224);
      for(const k of [-1,1]){
        const x=k*driver;
        box(b,'cloth',[x,.218,-.481],[.386,.008,.430],0x36373b);
        decal(b,'plate',(a,h)=>[x+a,.224,-.303-h],.092,.022,false,up);
        tube(b,'trim',seq(24,t=>[x+.182*flatten(Math.cos(turn*t),.24),.223,-.481+.202*flatten(Math.sin(turn*t),.24)]),.003,0x242629,4);
        for(let i=0;i<9;i++){
          const z=-.651+i*.029;
          rod(b,'trim',[x-.130,.224,z],[x+.130,.224,z],.0023,ebony,5);
        }
      }
      for(const [x,h,l] of [[.233,.295,.032],[.361,.300,.030],[.472,.298,.047]]){
        rod(b,'trim',[x,.527,-.669],[x,h,-.621],.010,ebony,6);
        box(b,'metal',[x,h,-.612],[.043,l*2,.009],0xb0b2b2,-.44);
        for(let i=-2;i<=2;i++)box(b,'trim',[x,h+l*.335*i,-.605-l*.159*i],[.031,.005,.004],rubber,-.44);
      }
    }

    function rearSeats(b,c,tray){
      // A pair of low vinyl seats straddles the prop-shaft tunnel. The
      // package shelf extends into the returns of the wraparound hatch.
      for(const k of [-1,1]){
        const x=k*.314;
        b.patch('trim',12,3,(u,v)=>{
          const p=c.sidePane(k,1.94+1.06*u,0);
          return join(tray(k,u),[p[0]-k*.013,p[1]-.018,p[2]-.007],v);
        },up,ebony);
        tube(b,'trim',seq(13,u=>{
          const p=tray(k,u);p[1]+=.003;return p;
        }),.006,ebony,5);
        // Rolled shoulder continues from squab to cushion with a deep
        // scallop over the small rear footwell.
        const profile=[
          [.232,.242,.00],[.345,.237,.017],[.372,.264,.029],[.370,.321,.031],
          [.330,.453,.040],[.349,.497,.044],[.384,.513,.045],[.508,.568,.066],
          [.685,.649,.071],[.752,.692,.057],[.787,.721,.025],[.805,.754,.004],[.795,.792,0]
        ];
        const pad=(q,i)=>{
          const [y,z,bend]=profile[i],wing=(Math.abs(q)**3-.93*Math.abs(q)**15)*1.68*bend;
          return [x+.266*q,y+(i<7?wing:.17*wing)-.018*Math.abs(q)**7,z-(i<6?.33:1)*wing];
        };
        const aim=(_,v)=>v<.46?[0,.74,-.43]:v>.84?[0,1,-.28]:[0,.40,-1];
        b.patch('trim',16,12,(u,v)=>pad(2*u-1,Math.round(v*12)),aim,0x282a30);
        for(const j of [-1,1]){
          tube(b,'trim',seq(9,t=>pad(j*.5,2+Math.round(9*t))),.003,rubber,5);
          b.patch('trim',1,10,(u,v)=>{
            const p=pad(j,1+Math.round(v*10));
            p[0]+=.026*j*u;p[1]-=.056*u;p[2]+=.091*u;return p;
          },[j,.5,-1],rubber);
        }
        for(const i of [4,6,8,10])tube(b,'trim',[pad(-.50,i),pad(0,i),pad(.50,i)],.0027,rubber,5);
        const belt=[[k*.585,.814,.798],[k*.512,.789,.680],[k*.528,.585,.525],[k*.554,.420,.448]];
        b.patch('trim',1,3,(u,v)=>plus(belt[Math.round(v*3)],[.042*(u-.5),0,0]),forward,rubber);
        box(b,'metal',[k*.527,.575,.515],[.035,.048,.007],0x636465,-.45);
        box(b,'trim',[k*.105,.388,.414],[.026,.056,.045],ebony);
        box(b,'trim',[k*.105,.418,.413],[.022,.006,.033],0x9e3931);
      }
      b.patch('trim',10,4,(u,v)=>{
        const q=2*u-1;
        return [.112*q,.447+.016*v-.123*q**6,.275+.328*v];
      },up,ebony);
    }

    function chairs(b,c){
      b.patch('cloth',18,8,(u,v)=>{
        const p=c.roof(1+v,2*u-1);p[1]-=.013;return p;
      },down,0x494b4d);
      const tray=(q,v)=>{
        const p=c.roof(3,.968*q);
        return join([q*.684,.805-.019*q*q,.780+.083*q*q],[p[0],p[1]-.015,p[2]-.018],v);
      };
      rearSeats(b,c,tray);
      b.patch('cloth',18,4,(u,v)=>tray(2*u-1,v),up,0x2f3337);
      b.patch('cloth',18,4,(u,v)=>join([1.34*(u-.5),.21,.52],tray(2*u-1,0),v),[0,.36,-1],0x35373c);
      for(const k of [-1,1]){
        // The integrated head restraint tapers away from the back of the helmet.
        const atRow=(rows,u,v)=>{
          const [y,w,d,z,wing=0]=rows[Math.round(v*(rows.length-1))],x=flatten(Math.cos(turn*u),.59);
          return [driver*k+w*x,y,z+d*flatten(Math.sin(turn*u),.59)-wing*x*x];
        };
        const seat=(rows,col)=>b.patch('cloth',20,rows.length-1,(u,v)=>atRow(rows,u,v),
          u=>[Math.cos(turn*u),0,Math.sin(turn*u)],col);
        seat([[.220,.188,.16,-.09],[.299,.211,.216,-.116],[.349,.210,.213,-.109],
          [.358,.154,.208,-.122],[.363,.015,.005,-.120]],0x3b4046);
        const back=[[.317,.171,.063,.008,.028],[.416,.208,.079,.037,.075],
          [.61,.202,.079,.108,.078],[.765,.205,.067,.140,.054],[.853,.19,.062,.146,.032],
          [.893,.132,.059,.145,.009],[.909,.111,.054,.145],[.998,.104,.054,.145],
          [1.044,.090,.046,.140],[1.055,.065,.031,.144],[1.060,.003,.003,.145]];
        seat(back,0x33363f);
        const check=(u,v)=>uv('seat',u,v);
        b.patch('clothInsert',4,4,(u,v)=>{
          const p=atRow(back,.65+.2*u,(1+v*4)/10);p[2]-=.003;return p;
        },forward,0xffffff,check);
        b.patch('clothInsert',6,4,(u,v)=>{
          const x=2*u-1;
          return [driver*k+.129*x,.369+.008*x**2,-.047-.248*v];
        },up,0xffffff,check);
        for(const j of [-1,1]){
          tube(b,'cloth',[[k*driver+j*.153,.37,-.058],[k*driver+j*.169,.475,-.052],
            [k*driver+j*.166,.64,-.008],[k*driver+j*.168,.765,.042],[k*driver+j*.149,.810,.074]],.031,0x383a3f,8);
          rod(b,'cloth',[k*driver+j*.149,.810,.074],[k*driver+j*.133,.837,.098],.031,0x383a3f,8,.013);
          tube(b,'cloth',[[k*driver+j*.156,.355,-.051],[k*driver+j*.160,.381,-.157],
            [k*driver+j*.157,.376,-.262],[k*driver+j*.148,.325,-.309]],.035,0x424552,8);
        }
        box(b,'trim',[k*.143,.398,.022],[.026,.060,.039],ebony);
        box(b,'trim',[k*.143,.428,.024],[.022,.007,.030],0xc74636);
      }
      box(b,'trim',[0,1.107,-.214],[.205,.058,.027],ebony);
      box(b,'mirrors',[0,1.107,-.199],[.188,.046,.004],0x8b9597);
      rod(b,'satin',[0,1.131,-.221],[0,1.193,-.108],.007,rubber,8);
    }

    function fdCabin(b,c){
      chairs(b,c);
      footwells(b);
      for(const k of [-1,1])door(b,c,k);
      const cup=fascia(b,c);
      meterHood(b);
      stack(b);
      consoleTrim(b);
      return cup;
    }

    function steeringWheel(materials){
      const b=new GeometryBatch(materials);
      const wheel=(u,v)=>{
        const a=turn*u,t=turn*v,r=.016+.003*Math.abs(Math.cos(a))**15;
        const w=.161+r*Math.cos(t);
        return [w*Math.cos(a),w*Math.sin(a),r*Math.sin(t)];
      };
      b.patch('trim',60,10,wheel,(u,v)=>[Math.cos(turn*u)*Math.cos(turn*v),Math.sin(turn*u)*Math.cos(turn*v),Math.sin(turn*v)],0x26292c);
      tube(b,'trim',seq(60,u=>wheel(u,.395)),.00155,0x626060,4);
      for(const a of [.100,pi-.100,1.5*pi]){
        const c=Math.cos(a),s=Math.sin(a);
        const spoke=[[.019,.050,.021,.003],[.064,.037,.016,.001],
          [.110,.024,.015,-.004],[.139,.024,.016,-.004],[.155,.031,.015,-.002]];
        b.patch('trim',12,4,(u,v)=>{
          const [r,w,h,d]=spoke[Math.round(v*4)],x=w*flatten(Math.cos(turn*u),.58);
          return [r*c-x*s,r*s+x*c,d+h*flatten(Math.sin(turn*u),.58)];
        },u=>[-s*Math.cos(turn*u),c*Math.cos(turn*u),Math.sin(turn*u)],0x333537);
        const stitch=seq(12,t=>{
          const x=.026*flatten(Math.cos(turn*t),.58);
          return [.123*c-x*s,.123*s+x*c,.0153*flatten(Math.sin(turn*t),.58)-.004];
        });
        tube(b,'trim',stitch,.00185,rubber,4);
      }
      // Rounded triangular pad with a recessed ɛ̃fini horn button.
      const rows=[[.064,-.023],[.068,.006],[.065,.018],[.056,.026],[.027,.031],[0,.031]];
      b.patch('trim',30,5,(u,v)=>{
        const [r,z]=rows[Math.round(5*v)],a=turn*u,R=r*(1+.097*Math.sin(a*3));
        return [R*Math.cos(a)*1.14,R*Math.sin(a),z];
      },(u,v)=>[Math.cos(turn*u),Math.sin(turn*u),v>.47?2:.08],0x36383b);
      disc(b,'horn',frame(0,0,.0317),.021,false);
      const rim=b.build('Type R wheel');rim.position.fromArray(hub);rim.rotation.x=rake;
      return rim;
    }

    function fdControls(materials,body,c){
      const wheel=steeringWheel(materials);
      body.add(wheel);
      const hands=meters.slice(0,2).map(([name,x,y,r])=>{
        const b=new GeometryBatch(materials);
        b.face('needles',[[-.012,-.0019,0],[r*.87,-.0009,0],[r*.87,.0009,0],[-.012,.0019,0]],aft,0xfc5226);
        rod(b,'needles',[0,0,0],[0,0,.002],.0045,ebony,10);
        const hand=b.build(name==='tach'?'Rotary tachometer':'Speedometer');
        hand.rotation.x=Math.atan(-.226);
        hand.position.fromArray(bank(x,y,.002));
        body.add(hand);return hand;
      });
      function motion(steer,speed,rpm){
        wheel.rotation.z=steer*14.4;
        hands[0].rotation.z=-sweep(clamp(rpm/9000,0,1));
        hands[1].rotation.z=-sweep(clamp(Math.abs(speed)/50,0,1));
      }
      const night=on=>{
        materials.instruments.emissiveIntensity=on?.47:.27;
        materials.needles.emissiveIntensity=on?.41:.19;
      };
      motion(0,0,c.s.idle);
      return {wheel,view:{eye:[.022,1.035,.111],target:[.049,.646,-.488],fov:71},motion,night};
    }
    return {fdCabin,fdControls,fdFinishes};
  })();

  window.TougeRivalCabins={
    fd3s:{finishes:fdFinishes,build:fdCabin,controls:fdControls,grip:[.161,.854,-.341]},
    fc3s:fc3sInterior,bnr32:bnr32Interior,
    gc8:{finishes:imprezaFinishes,build:imprezaCabin,controls:imprezaControls,grip:[.165,.802,-.353]}
  };
})();
