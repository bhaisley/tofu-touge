/* Sculpted GR86 coupe and NEO86 wide-body panels. All dimensions are in metres. */
(() => {
  'use strict';
  const N = window.TougeNeo86;
  const mix = (a,b,t) => a+(b-a)*t;
  const clamp = (x,lo=0,hi=1) => Math.max(lo,Math.min(hi,x));
  const smooth = (a,b,x) => {const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const bell = v => Math.exp(-v*v);
  const pi = Math.PI, up=[0,1,0], down=[0,-1,0], forward=[0,0,-1], back=[0,0,1];
  const {pandaTrim}=N;
  const white=0xeceeea, flare=0x191b1e, weatherstrip=0x161a1d;
  const frontAxle=-1.320, rearAxle=1.255, radius=.316, frontCab=-.790, backCab=1.635;

  // Shape-preserving tangents keep highlights continuous across the roof stations.
  function curve(rows) {
    const slope=rows.map((p,i)=>i ? (p[1]-rows[i-1][1])/(p[0]-rows[i-1][0]):0);
    const tangents=rows.map((_,i)=>{
      if (!i) return slope[1];
      if (i===rows.length-1) return slope[i];
      const a=slope[i],b=slope[i+1];
      return a*b>0 ? 2*a*b/(a+b) : 0;
    });
    return z=>{
      if (z<=rows[0][0]) return rows[0][1];
      for(let i=1;i<rows.length;i++){
        const [x,y]=rows[i];
        if (z>x) continue;
        const [prev,v]=rows[i-1],d=x-prev,t=(z-prev)/d,t2=t*t,t3=t2*t;
        return (2*t3-3*t2+1)*v+(t3-2*t2+t)*d*tangents[i-1]+(3*t2-2*t3)*y+(t3-t2)*d*tangents[i];
      }
      return rows[rows.length-1][1];
    };
  }
  // Separate the almost planar front lite from the short header bend.
  // A station is measured on the painted rail. The centre of the screen
  // advances gradually from the scuttle, never backtracking over the hood.
  const windBase=frontCab+.016,windHead=-.078;
  const roofSide=curve([[frontCab,.775],[-.59,.891],[-.34,1.034],[-.18,1.121],
    [windHead,1.174],[-.023,1.200],[.051,1.220],[.126,1.229],[.277,1.2363],
    [.46,1.2319],[.65,1.2099],[.84,1.1559]]);
  const roofWidth=curve([[frontCab,.802],[-.62,.771],[-.27,.693],[0,.641],[.30,.623],
    [.61,.622],[.88,.651],[1.15,.707],[1.35,.760],[1.51,.801],[backCab,.824]]);
  const roofCrown=curve([[frontCab,0],[-.61,.015],[-.28,.028],[windHead,.035],
    [.024,.040],[.165,.043],[.35,.0438],[.58,.050],[.86,.057]]);
  const glassBow=curve([[frontCab,0],[-.62,-.013],[-.27,-.031],[windHead,-.038],
    [.065,-.032],[.31,0],[.67,.040],[1.04,.060],[1.23,.048],[1.39,.028],[1.55,.011],[backCab,0]]);
  // The fixed quarter light stays nearly level along the belt, then turns
  // up in a short radius to meet the descending roof rail ahead of the axle.
  const sideGlassStart=-.633,sideGlassEnd=.969;
  const sillGlass=curve([[sideGlassStart,.833],[-.54,.829],[-.23,.838],[.13,.849],[.46,.864],
    [.65,.874],[.77,.881],[.836,.892],[.893,.913],[.936,.947],[.959,.975],[sideGlassEnd,1.001]]);
  const headGlass=curve([[sideGlassStart,.833],[-.54,.884],[-.34,1.018],[-.10,1.134],[.13,1.187],
    [.36,1.195],[.55,1.177],[.71,1.138],[.855,1.076],[.932,1.035],[.960,1.016],[sideGlassEnd,1.001]]);
  const archSpec=z=>({z,r:z<0?.357:.352,h:z<0?.352:.351,top:z<0?.098:.109,spread:.112});
  // A bolt-on overfender ends in a flat 20 mm mounting flange with a square edge.
  const flareRows=[0,.05,.12,.22,.34,.46,.58,.69,.77,.80,.825,.90,.968,.986,1];
  const arches=[archSpec(frontAxle),archSpec(rearAxle)];
  const floorY=.146;
  const pullCup=(z,y)=>.020*(1-smooth(0,1.27,((y-.693)/.044)**2+((z-.400)/.064)**2));
  const apronFloor=z=>floorY+.050*smooth(1.695,2.025,z)-.020*(1-smooth(-1.72,-1.675,z));
  const tailTuck=y=>.072*(1-smooth(.160,.354,y));
  const glassHeader=a=>.810+.049*a*a;
  // The mounted pane sweeps aft at the center. Its broad lower span meets
  // the deck at nearly one height before turning up into the short corners.
  const glassSill=a=>{
    const r=a*a,center=Math.max(0,1-r/.54);
    return 1.552-r*(.118+.026*r)+.024*center*center;
  };
  const glassRow=v=>.42*v+.58*v*v*(3-2*v);
  const glassRows=36;
  const glassStation=(a,t)=>mix(glassHeader(a),glassSill(a),t);
  const sailStations=[sideGlassEnd];
  for(let i=1;i<=glassRows;i++){
    const z=glassStation(1,glassRow(i/glassRows));
    if(z>sideGlassEnd)sailStations.push(z);
  }
  for(let i=1;i<=7;i++)sailStations.push(mix(glassSill(1),backCab,i/7));
  const sideCount=(from,to)=>from===sideGlassEnd&&to===backCab?sailStations.length-1:Math.max(3,Math.ceil((to-from)/.020));
  const sideStation=(from,to,u)=>{
    if(from===sideGlassEnd&&to===backCab)return sailStations[Math.round(u*(sailStations.length-1))];
    return mix(from,to,to===sideGlassEnd?1-(1-u)**1.36:u);
  };
  const bootCrown=curve([[.82,0],[1.08,.014],[1.29,.052],[1.405,.063],
    [1.49,.059],[1.60,.041],[1.71,.012],[1.78,0]]);
  const sailCrown=curve([[.83,0],[1.10,.015],[1.31,.067],[1.46,.105],
    [1.55,.129],[1.60,.132],[1.67,.122],[1.76,.084],[1.86,.025],[1.96,0]]);

  function cutHeight(z) {
    for (const arch of arches) {
      const d=Math.abs(z-arch.z),opening=arch.r+.016;
      // The white shell stops inside the black trim. This overlap keeps the
      // discretised sheet-metal cut from peeking out behind the curved lip.
      if(d<=opening) return radius+(arch.h+.018)*Math.sqrt(Math.max(0,1-(d/opening)**2));
      if(d<opening+.024) return mix(radius,apronFloor(z),(d-opening)/.024);
    }
    return apronFloor(z);
  }

  function coachwork(api) {
    const {profile}=api;
    const extent=(z,from,to,fade)=>smooth(from,from+fade,z)*(1-smooth(to-fade,to,z));
    const shoulderRound=z=>mix(.42,1,smooth(profile.frontZ,profile.frontZ+.205,z))*
      (1-smooth(profile.rearZ-.205,profile.rearZ,z));
    const rollWidth=z=>shoulderRound(z)*(.047+.012*bell((z-rearAxle)/.49));
    const rollHeight=z=>shoulderRound(z)*(.048+.012*bell((z-frontAxle)/.42));
    // A folded edge with a 16 mm crown and independent falloffs below and above.
    const crease=(d,lower,upper)=>Math.exp(-(Math.sqrt(d*d+.000256)-.016)/(d<0?lower:upper));
    const outerU=z=>1-rollWidth(z)/profile.halfWidth(z);
    function outer(s,z,y,offset=0) {
      const p=profile.sideAt(s,z,y,offset), shoulder=profile.shoulderY(z);
      p[2]-=tailTuck(y)*smooth(1.695,profile.rearZ,z);
      const taper=extent(z,profile.frontZ,profile.rearZ,.23)*smooth(.37,.48,y)*(1-smooth(shoulder-.050,shoulder,y));
      const door=extent(z,-.99,.93,.27);
      // Flatten the door stamping between the haunches. Its pull sits over
      // a shallow drawn cup, with a small flat at each mounting boss.
      const shoulderBlade=mix(.022,.009,door)*bell((y-(.666+.030*Math.sin((z+.38)*2)))/mix(.093,.114,door));
      const pinch=-.0065*door*bell((y-(.565+.040*z))/.11);
      const recess=door*pullCup(z,y);
      p[0]+=s*taper*(shoulderBlade+pinch-recess);
      // Two pressed lines give the GR86 flank its tension. The haunch edge
      // leaves the door behind the pull and climbs over the rear wheel to the
      // lamp. The sill kick starts at the wing outlet and rises towards the
      // rear arch, with the metal below it folded inwards.
      const haunchLine=.694+.072*smooth(.10,1.50,z),kickLine=.292+.118*smooth(-.78,.86,z);
      const haunchEdge=.0085*smooth(.06,.95,z)*(1-smooth(1.70,1.93,z))*(1-smooth(shoulder-.070,shoulder-.012,y));
      const kick=extent(z,-.90,.92,.22);
      p[0]+=s*(haunchEdge*crease(y-haunchLine,.044,.052)
        +kick*(.0075*crease(y-kickLine,.040,.075)-.011*(1-smooth(kickLine-.085,kickLine,y))));
      // The combination lamp wraps into a shallow seat behind the rear wheel.
      p[0]-=s*.010*smooth(1.845,1.910,z)*smooth(.626,.681,y)*(1-smooth(.820,.855,y));
      const ry=rollHeight(z);
      if(ry>.00001 && y>shoulder-ry){
        const h=clamp((y-shoulder+ry)/ry);
        p[0]-=s*rollWidth(z)*(1-Math.sqrt(Math.max(0,1-h*h)));
        p[1]+=(deck(z,s*outerU(z))[1]-shoulder)*h*h;
      }
      return p;
    }
    function deck(z,u) {
      const p=profile.deckAt(z,u),a=Math.abs(u);
      const f=extent(z,profile.frontZ,frontCab,.16),quarter=extent(z,.67,profile.rearZ,.24);
      const inner=mix(.61,.72,smooth(-1.88,-.85,z));
      const hoodCrest=.012*bell((a-inner)/.067)+.021*bell((a-.875)/.115)-.005*bell((a-.52)/.13);
      const haunch=.014*bell((a-.87)/.103);
      // The rear wing rolls up just outside the trunk shutline. A shallow
      // pressed channel separates its highlight from the flatter boot lid.
      const crest=mix(.800,.916,smooth(1.13,1.89,z));
      const stamp=extent(z,1.075,1.940,.20)*(.009*bell((a-crest)/.094)-.0016*bell((a-crest+.075)/.047));
      p[1]+=(hoodCrest*f+haunch*quarter+stamp)*(1-smooth(.925,1,a))+bootCrown(z)*(1-.42*a**4)
        +sailCrown(z)*(1-.92*smooth(.54,1.02,a));
      return p;
    }
    const footU=z=>.93-.018*bell((z+.45)/.42)-.012*bell((z-1.30)/.29);
    const foot=(s,z)=>deck(z,s*footU(z));
    const widthAt=z=>z<1.46?roofWidth(z):mix(roofWidth(z),profile.halfWidth(z)*footU(z),smooth(1.46,backCab,z));
    const roofAt=(z,a)=>{
      const rail=extent(z,windHead,.72,.158);
      // Soft gutters and twin shallow pressings on either side of the
      // flatter central strip. Keep the glass itself free of roof ribs.
      const crown=roofCrown(z)*(1-.76*a*a-.24*a**6);
      return roofSide(z)+crown+rail*(.0094*bell((a-.56)/.21)-.0062*bell(a/.27)
        -.0025*bell((a-.906)/.020));
    };
    const rearZ=(z,a)=>z+glassBow(z)*(1-a*a);
    const sillHeight=a=>1.039-.010*a*a-.035*smooth(.818,1,a);
    const sillSlope=a=>-.310+.028*a*a;
    const bladeHeight=.948,flatFrom=1.888,lidWidth=widthAt(backCab);
    const lidWeight=x=>1-smooth(.575,.791,Math.abs(x));
    // Integrating a smooth change of slope gives the stamping a tangent
    // at the glass, a straight middle section, and a soft landing on the lip.
    const ramp=(travel,length)=>{
      const t=clamp(travel/length);
      return length*t*t*t*(1-.5*t)+Math.max(0,travel-length);
    };
    function lidHeight(z,a){
      if(z>=flatFrom)return bladeHeight;
      const sill=rearZ(glassSill(a),a),height=sillHeight(a),slope=sillSlope(a);
      const enter=.046,land=.095,run=flatFrom-sill,d=z-sill;
      const grade=(bladeHeight-height-slope*enter*.5)/(run-(enter+land)*.5);
      return height+slope*d+(grade-slope)*ramp(d,enter)-grade*ramp(d-run+land,land);
    }
    const rearLid={flatFrom,weight:lidWeight,at:(x,z)=>lidHeight(z,clamp(Math.abs(x)/lidWidth))};
    const blendStart=.525;
    // The backlight meets the boot at the same height and rake all around
    // the lower bond. Outside the lid the painted sail rolls into the wing.
    const curves=new Map();
    const hermite=(t,y0,y1,m0,m1)=>{
      const t2=t*t,t3=t2*t;
      return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*m0+(-2*t3+3*t2)*y1+(t3-t2)*m1;
    };
    function backGlassHeight(z,a,x,physical) {
      let rail=curves.get(a);
      if(!rail){
        const start=rearZ(blendStart,a),cut=rearZ(glassSill(a),a),span=cut-start;
        const header=rearZ(glassHeader(a),a),headerT=(header-start)/span;
        const sill=sillHeight(a),slope=sillSlope(a);
        rail={start,span,header,headerCrown:(4*headerT*(1-headerT))**2,y0:roofAt(blendStart,a),y1:sill,
          m0:span*(roofAt(blendStart+.001,a)-roofAt(blendStart-.001,a))/
            (rearZ(blendStart+.001,a)-rearZ(blendStart-.001,a)),m1:span*slope};
        const tailX=a*widthAt(backCab),cap=at=>deck(at,tailX/profile.halfWidth(at))[1],reach=backCab-cut;
        rail.reveal={cut,reach,y0:sill,y1:cap(backCab),
          m0:slope*reach,m1:reach*(cap(backCab+.001)-cap(backCab-.001))/.002};
        curves.set(a,rail);
      }
      const r=rail.reveal;
      if(physical>=r.cut){
        const wing=z>=backCab?deck(physical,x/profile.halfWidth(physical))[1]:
          hermite(clamp((physical-r.cut)/r.reach),r.y0,r.y1,r.m0,r.m1);
        return mix(wing,lidHeight(physical,a),lidWeight(x));
      }
      // A broad transverse crown lets one reflection sweep across the pane.
      // Anchor the header to the existing roof and fade the correction down
      // the rake, keeping the low opening and the tangent into the deck.
      const t=clamp((physical-rail.start)/rail.span),v=clamp((physical-rail.header)/(r.cut-rail.header));
      const bend=4*t*(1-t),anchor=smooth(rail.start,rail.header,physical)*(1-smooth(0,1,v));
      const crown=.025*(1-1.70*a*a-.30*a**4)*(bend*bend-rail.headerCrown*anchor);
      return hermite(t,rail.y0,rail.y1,rail.m0,rail.m1)+crown;
    }
    function rawCanopy(z,u) {
      const a=Math.abs(u),frontBlend=smooth(frontCab,frontCab+.105,z),edge=deck(z,u*footU(z));
      const x=mix(edge[0],u*widthAt(z),frontBlend);
      const physical=rearZ(z,a);
      if(z>=blendStart)return [x,backGlassHeight(z,a,x,physical),physical];
      let y=roofAt(z,a);
      if(z<frontCab+.13){
        y+=(deck(frontCab,u*footU(frontCab))[1]-roofAt(frontCab,a))*(1-smooth(frontCab,frontCab+.13,z));
      }
      return [x,Math.max(edge[1],y),physical];
    }
    function sidePoint(s,z,v,base,rail){
      const arc=Math.sin(pi*v),height=rail[1]-base[1];
      const crown=(.012+.012*extent(z,.72,1.485,.19)*arc)*arc*smooth(0,.11,height);
      return [mix(base[0],rail[0],v)+s*crown,mix(base[1],rail[1],v),mix(base[2],rail[2],v)];
    }
    // Rolled edges on the front and rear posts share a tangent between
    // the roof skin and the side stamping. Both adjoining skins
    // sample the same quadratic section, including the tangent at its middle.
    const rollAt=z=>mix(.34+.20*smooth(windHead,.09,z),1,smooth(.39,.61,z))*
      smooth(frontCab,-.52,z)*(1-smooth(backCab-.22,backCab,z));
    function sail(s,z,t,roll,base,rail){
      const inner=rawCanopy(z,s*(1-.119*roll));
      const outer=sidePoint(s,z,1-.20*roll,base,rail),u=1-t;
      return inner.map((p,i)=>u*u*p+2*u*t*rail[i]+t*t*outer[i]);
    }
    function canopy(z,u){
      const a=Math.abs(u),roll=rollAt(z);
      if(!roll||a<=1-.119*roll)return rawCanopy(z,u);
      const s=Math.sign(u),t=.5*(1-(1-a)/(.119*roll));
      return sail(s,z,t,roll,foot(s,z),rawCanopy(z,s));
    }
    function cabinSide(s,z,v,recess=0) {
      const base=foot(s,z),rail=rawCanopy(z,s),roll=rollAt(z);
      const p=roll&&v>1-.20*roll?sail(s,z,.5+.5*(1-v)/(.20*roll),roll,base,rail)
        :sidePoint(s,z,v,base,rail);
      p[0]-=s*recess;
      return p;
    }
    return {outer,deck,outerU,rollHeight,foot,footU,widthAt,canopy,cabinSide,rearLid};
  }

  function sheetMetal(api,body) {
    const {b,profile,tube}=api,{outer,deck,outerU,footU}=body;
    const zBreaks=[profile.frontZ,frontCab,.32,.48,backCab,profile.rearZ],bonnetStations=[profile.frontZ];
    for (const a of arches){
      const cut=a.r+.016;
      zBreaks.push(a.z-cut-.024,a.z-cut,a.z,a.z+cut,a.z+cut+.024);
    }
    zBreaks.sort((a,c)=>a-c);
    const bands=[
      [floorY,.162,'trim',0x22252a],[.162,pandaTrim.valanceTop,'paint',pandaTrim.black],
      [pandaTrim.valanceTop,pandaTrim.beltBottom,'paint',white],
      [pandaTrim.beltBottom,pandaTrim.beltTop,'paint',pandaTrim.belt],
      [pandaTrim.beltTop,'lip','paint',white],['lip','deck','paint',white]
    ];
    for(const s of [-1,1]){
      for(let i=1;i<zBreaks.length;i++){
        const a=zBreaks[i-1],c=zBreaks[i],length=c-a;
        const grip=a===.32;
        const nu=grip?14:Math.max(2,Math.ceil(length/.029));
        if(s===-1&&c<=frontCab){
          for(let j=1;j<=nu;j++)bonnetStations.push(mix(a,c,j/nu));
        }
        for(const [lower,upper,baseFinish,baseColor] of bands){
          const frontApron=c<=frontAxle&&upper===pandaTrim.valanceTop;
          const finish=frontApron?'satin':baseFinish;
          const color=frontApron?0x24272a:baseColor;
          const boundary=(key,z)=>{
            if(key==='deck')return profile.shoulderY(z);
            if(key==='lip')return profile.shoulderY(z)-body.rollHeight(z);
            if(key<=.162)return apronFloor(z)+(key-floorY);
            return Math.min(profile.shoulderY(z),key);
          };
          // The narrow colour bands share their exact boundary rows.
          const rows=upper==='deck'?10:upper==='lip'?(grip?26:20):upper===pandaTrim.valanceTop?12:3;
          b.patch(finish,nu,rows,(u,v)=>{
            const z=mix(a,c,u),cut=cutHeight(z);
            const lo=Math.max(cut,boundary(lower,z)),hi=Math.max(lo,boundary(upper,z));
            return outer(s,z,mix(lo,hi,upper==='deck'?Math.sin(v*pi*.5):v));
          },[s,0,0],color);
        }
      }
      // Match the side shell at the door belt and along the entire C-pillar.
      for(const [from,to] of [[frontCab,sideGlassStart],[sideGlassStart,sideGlassEnd],[sideGlassEnd,backCab]]){
        b.patch('paint',sideCount(from,to),5,(u,v)=>{
          const z=sideStation(from,to,u);return deck(z,s*mix(footU(z),outerU(z),v));
        },up,white);
      }
    }
    // A folded weld flange lies just under the shoulder where the side pressing
    // meets the quarter top. It closes the seam between their two samplings.
    for(const s of [-1,1])b.patch('paint',150,2,(u,v)=>{
      const z=mix(frontCab,backCab,u),top=profile.shoulderY(z);
      if(v===1)return outer(s,z,top-.016,-.0012);
      const p=deck(z,s*(outerU(z)-(v?0:.016)));p[1]-=.0010;return p;
    },[s*.4,1,0],white);
    // Match the bonnet edge to the grille, each lamp bucket and both
    // rounded wings. Relax the column spacing behind the hinges.
    const headX=.636,headHalf=.121,inner=headX-headHalf,outerLamp=headX+headHalf;
    const tip=profile.halfWidth(profile.frontZ)*outerU(profile.frontZ);
    const halfGrille=14,pod=7,cheek=8,half=halfGrille+pod+cheek;
    b.patch('paint',2*half,bonnetStations.length-1,(u,v)=>{
      const z=bonnetStations[Math.round(v*(bonnetStations.length-1))],a=2*u-1,k=Math.abs(a)*half;
      const x=k<=halfGrille?inner*k/halfGrille:k<=halfGrille+pod?
        mix(inner,outerLamp,(k-halfGrille)/pod):mix(outerLamp,tip,(k-halfGrille-pod)/cheek);
      return deck(z,Math.sign(a)*mix(x/tip,Math.abs(a),smooth(profile.frontZ,-1.465,z))*outerU(z));
    },up,white);
    // The fascia continues this same deck from the backlight through the ducktail.
    api.rearDeck={start:backCab,deck,outer,footU,outerU,lid:body.rearLid,tailTuck};
    // The bonnet shutline ends against the inboard corner of each lid.
    const hingeZ=-1.775;
    api.frontDeck={deck,outer,tip,hingeZ,headX,headHalf,cheek,grille:2*halfGrille,
      lip:profile.shoulderY(profile.frontZ)-body.rollHeight(profile.frontZ)};
    const seam=(s,z)=>{
      const frac=mix(inner/profile.halfWidth(hingeZ),.758,smooth(hingeZ,frontCab,z));
      const p=deck(z,s*frac);p[1]+=.0014;return p;
    };
    for(const s of [-1,1]){
      const points=[];
      for(let i=0;i<=28;i++)points.push(seam(s,mix(hingeZ,frontCab+.002,i/28)));
      tube(b,'rubber',points,.0030,0x1c2022,6);
    }
    const aftEdge=[];
    for(let i=0;i<=32;i++){const p=deck(frontCab-.003,mix(-.758,.758,i/32));p[1]+=.001;aftEdge.push(p);}
    tube(b,'rubber',aftEdge,.0029,0x1c2022,6);
    // Pull the floor back to the inside of each front wheelhouse.
    b.patch('interior',2,20,(u,v)=>{
      const z=mix(profile.frontZ+.04,profile.rearZ-.10,v);
      const width=mix(.587,.66,smooth(.36,.55,Math.abs(z-frontAxle)));
      return [(2*u-1)*width,.153,z];
    },down,0x222522);
  }

  function wheelArch(api,body,s,arch) {
    const {b,profile}=api,{outer}=body;
    const arcPoint=(u,radial)=>{
      const angle=u*pi,cs=Math.cos(angle),sn=Math.sin(angle);
      const a=arch.r+radial*arch.spread,z=arch.z+a*cs;
      const crown=radius+sn*(arch.h+radial*arch.top),limit=profile.shoulderY(z)-.004;
      const y=Math.min(limit,crown)-Math.max(0,.019-Math.abs(crown-limit))**2/.076;
      const base=outer(s,z,y);
      // Rolled lip, near-vertical outer crown, then a shallow return against the wing.
      const bulge=(arch.z<0?.0767:.0874)*(1-smooth(0,.81,radial));
      const edge=.0006+.0054*(1-smooth(.968,1,radial))+.006*bell((radial-.10)/.20);
      return [base[0]+s*(bulge+edge),y,z];
    };
    const outward=u=>[s,.35*Math.sin(u*pi),.28*Math.cos(u*pi)];
    // Split at constant heights, so the panda keyline runs around the
    // curved ends of both overfenders all the way to the opening.
    const atHeight=(height,v)=>Math.asin((height-radius)/(arch.h+v*arch.top))/pi;
    const crest=v=>atHeight(pandaTrim.beltTop,v);
    const edgeHeights=[radius,pandaTrim.valanceTop,pandaTrim.beltBottom,pandaTrim.beltTop];
    const span=44,steps=4,legSteps=(edgeHeights.length-1)*steps,total=span+2*legSteps;
    const ply=flareRows.length-1,radialAt=v=>flareRows[Math.round(v*ply)];
    b.patch('flareGloss',span,ply,(u,t)=>{const v=radialAt(t);return arcPoint(mix(crest(v),1-crest(v),u),v);},
      u=>outward(mix(.15,.85,u)),flare);
    for(const end of [0,1]){
      for(let i=0;i<edgeHeights.length-1;i++){
        const stripe=i===1;
        b.patch(stripe?'paint':'flareGloss',steps,ply,(u,k)=>{
          const v=radialAt(k),t=atHeight(mix(edgeHeights[i],edgeHeights[i+1],u),v);
          return arcPoint(end?1-t:t,v);
        },outward(end),stripe?white:flare);
      }
    }
    // Use identical stations on the turned edge and the liner. Uniform
    // angles would leave fine cracks along the nonuniform colour breaks.
    const edgeAngle=u=>{
      const i=Math.min(u,1-u)*total;
      if(i>=legSteps)return mix(crest(0),1-crest(0),(total*u-legSteps)/span);
      const row=Math.floor(i/steps),t=atHeight(mix(edgeHeights[row],edgeHeights[row+1],i/steps-row),0);
      return u>.5?1-t:t;
    };
    function lip(u,v) {
      const t=edgeAngle(u),angle=t*pi,p=arcPoint(t,0);
      const inward=.011*v;p[0]-=s*inward;p[1]-=.0035*v*Math.sin(angle);p[2]-=.0035*v*Math.cos(angle);
      return p;
    }
    b.patch('flareGloss',total,1,lip,u=>[s*.3,-Math.sin(pi*u),-Math.cos(pi*u)],0x202225);
    // Stainless button heads on washers clamp the flange at an even pitch.
    for(let i=0;i<9;i++){
      const u=mix(.105,.895,i/8),p=arcPoint(u,.895);
      if(p[1]>pandaTrim.beltBottom-.012&&p[1]<pandaTrim.beltTop+.010)continue;
      const e=.004,du=arcPoint(u+e,.895).map((x,k)=>x-p[k]),dr=arcPoint(u,.93).map((x,k)=>x-arcPoint(u,.86)[k]);
      let n=[du[1]*dr[2]-du[2]*dr[1],du[2]*dr[0]-du[0]*dr[2],du[0]*dr[1]-du[1]*dr[0]];
      const len=Math.hypot(...n)*(n[0]*s<0?-1:1);n=n.map(x=>x/len);
      const at=d=>p.map((x,k)=>x+n[k]*d);
      api.rod(b,'satin',at(-.001),at(.0014),.0098,0x15171a,12);
      api.rod(b,'metal',at(.0012),at(.0050),.0068,0xb4b8ba,12,.0052);
      api.rod(b,'rubber',at(.0049),at(.0053),.0027,0x0e0f10,6);
    }
    const joint=[];
    for(let i=0;i<=13;i++){
      const t=i/13,u=arch.z<0?.775+.021*t:.246-.020*t;
      const p=arcPoint(u,t);p[0]+=s*.0008;joint.push(p);
    }
    api.tube(b,'rubber',joint,.0012,0x1b1d1c,6);
    // The front liner has a deeper inboard face and extra radial relief
    // for the swept tyre shoulder under combined lock, dive and roll.
    const inner=arch.z<0?.588:.670,relief=arch.z<0?.019:.011;
    b.patch('rubber',total,6,(u,v)=>{
      const angle=pi*edgeAngle(u),p=lip(u,1);p[0]=mix(p[0],s*inner,v);
      p[1]+=relief*Math.sin(pi*v)*Math.sin(angle);p[2]+=relief*Math.sin(pi*v)*Math.cos(angle);
      return p;
    },(u)=>[0,-Math.sin(pi*u),-Math.cos(pi*u)],0x26292b);
    b.patch('interior',total,1,(u,v)=>{
      const t=pi*edgeAngle(u);
      return [s*inner,mix(.139,radius+(arch.h-.0035)*Math.sin(t),v),arch.z+(arch.r-.0035)*Math.cos(t)];
    },[s,0,0],0x25282a);
    for(const end of [0,1]){
      const dir=end? -1:1;
      const bumperEnd=arch.z<0?dir<0:dir>0;
      const leg=(radial,height)=>{
        const top=arcPoint(end,radial),ease=smooth(0,.99,height);
        const z0=arch.z+dir*(arch.r+.025+(bumperEnd?.046:.086)*radial);
        const y0=bumperEnd?apronFloor(z0)+.001+.021*radial:.122+.032*radial;
        const z=mix(z0,top[2],height),y=mix(y0,radius,height);
        const base=outer(s,z,y),rise=s*(top[0]-outer(s,top[2],radius)[0]);
        // Front and tail ends feather into the bumper. The two inside ends
        // turn inward onto the skirt flange as the tyre opening reaches the sill.
        const toe=(bumperEnd?.042:.080)*(1-smooth(0,.81,radial))+.0006+.0054*(1-smooth(.968,1,radial));
        base[0]+=s*mix(toe,rise,ease);
        return base;
      };
      b.patch('flareGloss',ply,10,(u,v)=>leg(radialAt(u),v),[s,0,0],flare);
      b.patch('flareGloss',7,1,(u,v)=>{
        const p=leg(0,u);p[0]-=s*.011*u*v;p[2]-=dir*.0035*u*v;return p;
      },[s*.3,0,-dir],flare);
      b.patch('rubber',6,7,(u,v)=>{
        const p=leg(0,v);
        p[0]=mix(p[0]-s*.011*v,s*inner,u);
        p[2]+=dir*v*(relief*Math.sin(pi*u)-.0035);return p;
      },[0,0,-dir],0x222428);
      b.patch('flareGloss',ply,3,(u,v)=>{
        const p=leg(radialAt(u),0);p[0]-=s*.027*v;p[1]-=.003*Math.sin(pi*v);return p;
      },down,0x24292e);
    }
  }

  function sideFurniture(api,body) {
    const {b,tube,atlasUV,profile}=api,{outer,deck,outerU,footU,foot,cabinSide}=body;
    function stickerUV(value,u,v) {
      return [mix(mix(value[0][0],value[1][0],u),mix(value[3][0],value[2][0],u),v),
        mix(mix(value[0][1],value[1][1],u),mix(value[3][1],value[2][1],u),v)];
    }
    for(const s of [-1,1]){
      for(const arch of arches)wheelArch(api,body,s,arch);
      // The GR86 wing breathes through a black outlet behind the front tyre. It
      // sits wholly in the black lower panel, so the white keyline runs on unbroken.
      const front=arches[0],ventY=[.236,pandaTrim.valanceTop-.010];
      const ventEdge=y=>front.z+(front.r+front.spread)*Math.sqrt(Math.max(0,1-(Math.max(0,y-radius)/(front.h+front.top))**2));
      const vent=(u,v,d=0)=>outer(s,ventEdge(mix(...ventY,v))+.016+.020*(1-v)+mix(.076,.058,v)*u,mix(...ventY,v),d);
      b.patch('rubber',6,10,(u,v)=>vent(u,v,.0016),[s,0,0],0x060708);
      // A moulded surround with a proud rear jamb, and three turning vanes.
      const rib=(k,hi)=>k===1?hi:.0006;
      for(const [u0,u1,hi] of [[-.10,.06,.0045],[.88,1.06,.0095]])
        b.patch('satin',2,10,(u,v)=>vent(mix(u0,u1,u),v,rib(Math.round(2*u),hi)),[s,0,0],0x2b2f33);
      for(const [v0,v1] of [[-.06,.05],[.95,1.06]])
        b.patch('satin',6,2,(u,v)=>vent(mix(-.10,1.06,u),mix(v0,v1,v),rib(Math.round(2*v),mix(.0045,.0090,u))),[s,0,0],0x2b2f33);
      for(const k of [.24,.48,.72])b.patch('satin',5,2,(u,v)=>vent(mix(.04,.92,u),k+.05*v,rib(Math.round(2*v),.0035+.0045*u)),
        [s,.2,0],0x2b2f33);
      // The little chequered transfer follows the curve of the
      // white fender, tucked just aft of the amber side repeater.
      const pennant=atlasUV('wingBadge');
      b.patch('marks',10,7,(u,v)=>{
        const z=mix(-1.963,-1.846,s>0?1-u:u);
        return outer(s,z,mix(.500,.586,v),.0013);
      },[s,0,0],0xffffff,(u,v)=>stickerUV(pennant,u,v));
      const skirt=(z,k)=>{
        const ends=smooth(.42,.94,Math.abs(z)),sx=Math.abs(outer(s,z,.18)[0]);
        const ys=[.235+ends*.047,.195+ends*.018,.172+.006*ends,.150,.135,.129,.106,.104,.116];
        const mount=Math.abs(outer(s,z,ys[0])[0])+.0012,rise=ends*.029;
        const xs=[mount,sx+.012,sx+.015,sx+.027+rise*.25,sx+.054+rise,sx+.059+rise,
          sx+.057+rise,sx+.047+rise,sx-.031];
        return [s*xs[k],ys[k],z];
      };
      const from=frontAxle+arches[0].r+.023,to=rearAxle-arches[1].r-.023;
      for(let k=0;k<8;k++){
        b.patch(k<6?'flareGloss':'trim',32,1,(u,v)=>{
          const z=mix(from,to,u),a=skirt(z,k),c=skirt(z,k+1);
          return a.map((x,i)=>mix(x,c[i],v));
        },k>5?down:[s,k<5?.45:0,0],k>5?0x202328:0x191d20);
      }
      for(const z of [from,to]){
        const normal=z===from?forward:back;
        // Return the sill onto the lower arch at each end.
        for(let k=0;k<7;k++)b.face('flareGloss',[skirt(z,8),skirt(z,k),skirt(z,k+1)],normal,flare);
      }
      const rockerInk=atlasUV('rockerBadge');
      b.patch('marks',8,3,(u,v)=>{
        const z=mix(.536,.702,s>0?1-u:u),a=skirt(z,0),c=skirt(z,1);
        const p=a.map((x,i)=>mix(x,c[i],mix(.83,.17,v)));p[0]+=s*.0013;p[1]+=.0005;
        return p;
      },[s,.18,0],0xffffff,(u,v)=>stickerUV(rockerInk,u,v));
      // Follow the stamped skin at each height. A straight chord through a
      // concave panel would bury portions of the door shutline in the paint.
      const path=[];
      const ledge=(z,t)=>{const p=deck(z,s*mix(footU(z),outerU(z),t));p[1]+=.0011;return p;};
      for(let i=0;i<=7;i++)path.push(ledge(-.68,i/7));
      const outline=[[-.680,profile.shoulderY(-.68)],[-.691,.660],[-.689,.419],[-.673,.283],[-.648,.239],[-.618,.218],[-.56,.205],
        [.41,.205],[.465,.216],[.502,.245],[.540,.311],[.579,.437],[.598,.587],[.600,.720],[.590,profile.shoulderY(.590)]];
      for(let i=1;i<outline.length;i++){
        const [za,ya]=outline[i-1],[zb,yb]=outline[i],shoulder=i===1||i===outline.length-1;
        const n=shoulder?18:Math.max(2,Math.ceil(Math.hypot(zb-za,yb-ya)/.024));
        for(let j=1;j<=n;j++){
          const t=shoulder?(i===1?(j/n)**2:1-(1-j/n)**2):j/n;
          const p=outer(s,mix(za,zb,t),mix(ya,yb,t),.0010);
          if(shoulder)p[1]+=.0012*(i===1?1-t:t);
          path.push(p);
        }
      }
      for(let i=0;i<=7;i++)path.push(ledge(.590,1-i/7));
      // The back edge of the door crosses the painted belt up to the fixed glass.
      for(let i=1;i<=8;i++){
        const v=i/8,z=mix(.590,.560,v),base=foot(s,z)[1];
        const lane=.5*(sillGlass(z)-base)/(cabinSide(s,z,.5)[1]-base);
        const p=cabinSide(s,z,lane*v,-.0013);p[1]+=.0007;path.push(p);
      }
      tube(b,'rubber',path,.0026,0x1b1e1f,6);
      // The bridge spans a shallow cup stamped into the door. Leave the
      // middle free of the skin and split off the fixed rear lock cover.
      const handleZ=.405,hy=.697;
      const pull=(u,v)=>{
        const z=handleZ+(u-.5)*.214,cap=smooth(.0,.115,u)*(1-smooth(.89,1,u));
        const t=2*pi*v,y=hy+(.008+.009*cap)*Math.sin(t);
        const depth=-.003+.013*cap+.014*Math.sin(pi*u)+(.005+.006*cap)*Math.cos(t);
        const p=outer(s,z,y,depth);
        p[0]+=s*pullCup(z,y);
        return p;
      };
      const normal=(u,v)=>[s*Math.cos(v*2*pi),Math.sin(v*2*pi),0];
      b.patch('paint',22,12,pull,normal,white);
      b.patch('rubber',1,12,(u,v)=>{
        const p=pull(.772+.014*u,v);
        p[0]+=s*.0007*Math.cos(2*pi*v);p[1]+=.0007*Math.sin(2*pi*v);return p;
      },normal,0x5a5e5e);
      for(const end of [0,1]){
        const rim=[];for(let j=0;j<12;j++)rim.push(pull(end,j/12));
        b.face('paint',rim,[0,0,end?1:-1],white);
      }
      // Recessed lock barrel on the driver's fixed end only.
      if(s>0){
        const key=(d,h=0,z=0)=>{const p=pull(.856,0);p[0]+=d;p[1]+=h;p[2]+=z;return p;};
        api.rod(b,'rubber',key(-.003),key(.0007),.0084,0x353939,14);
        api.rod(b,'metal',key(.0006),key(.0011),.0066,0xa7a397,14);
        api.rod(b,'trim',key(.0013,-.003),key(.0013,.003),.0011,0x1b1f22,5);
      }
      // The bumper shutline meets the short wraparound NEO combination lamp.
      const joint=[];
      for(const [z,y] of [[1.589,.529],[1.642,.551],[1.695,.581],[1.750,.616],
        [1.804,.652],[1.858,.689],[1.907,.722],[1.944,.743]]){
        joint.push(outer(s,z,y,.0006));
      }
      tube(b,'rubber',joint,.0023,0x232627,6);
      if(s>0){
        const uv=atlasUV('door');
        b.patch('marks',24,3,(u,v)=>outer(s,mix(.375,-.586,u),mix(.232,.352,v),.0028),[s,0,0],
          0xffffff,(u,v)=>stickerUV(uv,u,v));
        const cap=[];
        // On the wide quarter the filler flap's lower edge clears the
        // overfender. Match its short tangent rather than hiding an arc.
        for(let i=0;i<=40;i++){
          const angle=2*pi*i/40,z=1.622+.074*Math.cos(angle),y=.748+.072*Math.sin(angle);
          const arch=arches[1],shoulder=radius+(arch.h+arch.top)*Math.sqrt(1-((z-rearAxle)/(arch.r+arch.spread))**2);
          cap.push(outer(s,z,Math.max(y,shoulder+.005),.0018));
        }
        tube(b,'rubber',cap,.0022,0x242827,6);
      }
    }
  }

  function rearWindow(api,body) {
    const {b,tube}=api,{canopy,widthAt}=body;
    // Flush bonded glass and its painted opening share one curved fastback.
    const start=.708, facing=[0,1,.46];
    const station=glassStation;
    const corner=(distance,length,width,cap=0)=>{
      const d=clamp(distance/length),rise=Math.sqrt(cap*cap+d*(2-d))-cap;
      return width*(1-rise/(Math.sqrt(1+cap*cap)-cap));
    };
    // Width is measured across the bonded glass, independent of the sail
    // panels. Keeping it in metres preserves the flared base as the roof widens.
    const edges=new Map();
    const half=t=>{
      if(edges.has(t))return edges.get(t);
      const span=mix(.543,.622,t)+.012*Math.sin(pi*t)
        -corner(t,.115,.052,.23)-corner(1-t,.117,.039);
      let a=.79;
      for(let i=0;i<3;i++)a=span/widthAt(station(a,t));
      edges.set(t,a);return a;
    };
    const row=glassRow;
    const point=(a,t)=>canopy(station(a,t),a);
    // Stations across the stamped opening, rubber bond and glass edge are
    // shared. The tempered pane sits just below the paint at the reveal.
    const paneInset=.0052,paneDrop=.0021;
    const atReveal=(q,t,inset,drop)=>{
      const margin=inset/(glassSill(0)-glassHeader(0));
      const v=mix(margin,1-margin,t),edge=half(v);
      const a=q*(edge-inset/widthAt(station(edge,v)));
      const p=point(a,v);
      p[1]-=drop;p[2]-=.26*drop;
      return p;
    };
    // Give the aperture, pillars and deck identical vertices on their shared
    // silhouette. In close views a mismatched tessellation leaves bright pinholes.
    for(const t of [0,1]){
      for(const side of [-1,0,1])b.patch('paint',side?6:56,7,(u,v)=>{
        const width=mix(56/68,half(t),t===0?v:1-v);
        const a=side===0?(2*u-1)*width:side*mix(width,1,u);
        return canopy(t===0?mix(start,station(a,t),v):mix(station(a,t),backCab,v),a);
      },facing,white);
    }
    for(const s of [-1,1]){
      const pillar=(u,v)=>{
        const t=row(v);return point(s*mix(half(t),1,u),t);
      };
      b.patch('paint',6,glassRows,pillar,facing,white);
      b.patch('interior',6,glassRows,(u,v)=>{
        const p=pillar(u,v);p[0]-=s*(.006+.016*u);p[1]-=.017;return p;
      },[-s*.28,-1,-.42],0x383d3c);
    }
    b.patch('hatchGlass',56,glassRows,(u,v)=>atReveal(2*u-1,row(v),paneInset,paneDrop),
      facing,0xffffff,(u,v)=>[u,1-row(v)]);
    const perimeter=[
      [56,u=>[2*u-1,0]],[glassRows,u=>[1,row(u)]],
      [56,u=>[1-2*u,1]],[glassRows,u=>[-1,row(1-u)]]
    ];
    for(const [segments,path] of perimeter){
      for(const [material,i0,d0,i1,d1,color] of [
        ['paint',0,0,.0012,.0011,white],
        ['rubber',.0012,.0011,.0039,.0039,weatherstrip],
        ['blackGlass',.0039,.0039,paneInset,paneDrop,0x26312f]
      ]){
        b.patch(material,segments,1,(u,v)=>{
          const [q,t]=path(u);
          return atReveal(q,t,mix(i0,i1,v),mix(d0,d1,v));
        },facing,color);
      }
    }

    // Trace the stamped corner in physical plan. Its z station and the canopy
    // parameter differ because the bonded glass bows aft across its width.
    const end=point(half(1),1),reach=backCab-end[2];
    api.rearDeck.shutline=(s,t)=>{
      const z=mix(end[2],backCab,t),travel=t*t*(3-2*t);
      const x=s*(mix(end[0],.604,travel)+reach*t*(1-t)*(.22*(1-t)-.18*t));
      let station=z,p;
      for(let i=0;i<5;i++){
        p=canopy(station,x/widthAt(station));
        station+=z-p[2];
      }
      return p;
    };
    for(const s of [-1,1]){
      const line=[];
      for(let i=0;i<=24;i++){
        const p=api.rearDeck.shutline(s,i/24);
        p[1]+=.0009;line.push(p);
      }
      tube(b,'rubber',line,.0025,0x1f2324,6);
    }
  }

  function roofAntenna(api,body) {
    const {b}=api,{canopy}=body;
    // A molded, body-color shark fin follows the changing roof crown. Its
    // upper ridge peaks behind the center of the teardrop-shaped gasket.
    const width=curve([[0,0],[.08,.012],[.29,.026],[.55,.037],[.78,.040],[.92,.031],[1,0]]);
    const height=curve([[0,0],[.12,.005],[.35,.018],[.61,.039],[.78,.0526],[.87,.047],[.96,.021],[1,0]]);
    const at=(t,x,lift)=>{
      const z=mix(.536,.705,t),p=canopy(z,x/roofWidth(z));p[1]+=lift;return p;
    };
    b.patch('paint',24,38,(u,t)=>{
      const a=2*u-1,r=(Math.sqrt(a*a+.0036)-.06)/(Math.sqrt(1.0036)-.06);
      return at(t,width(t)*a,.0025+height(t)*(1-r**1.12));
    },u=>[2*u-1,.52,0],white);
    for(const s of [-1,1])b.patch('rubber',38,3,(t,v)=>{
      const lip=.0012*Math.sin(pi*t)*(1-v);
      return at(t,s*(width(t)+lip),.0003+.0023*v);
    },[s,.15,0],weatherstrip);
  }

  function cabinShell(api,body) {
    const {b,tube}=api,{canopy,cabinSide,foot}=body;
    const topPanel=(finish,z0,z1,from,to,color,nv=16,nu=20)=>{
      const dir=(u,v)=>[0,1, mix(z0,z1,v)<0?-.6:.6];
      b.patch(finish,nu,nv,(u,v)=>{
        const z=mix(z0,z1,v),lo=typeof from==='function'?from(z):from,hi=typeof to==='function'?to(z):to;
        return canopy(z,mix(lo,hi,u));
      },dir,color);
    };
    // One boundary loop per layer keeps the compound corners concentric.
    // The painted return rolls into a rubber channel, then the ceramic frit.
    const across=48,along=22;
    const span=q=>q*(1.45-.45*q*q);
    function opening(width,base,head,rad,depth){
      return (q,t)=>{
        const a=Math.abs(q),r=clamp((a-.899)/.101);
        const ease=1-Math.sqrt(Math.max(0,1-r*r));
        const z=mix(windBase+base+rad*.37*ease,windHead-head-rad*ease,t);
        const u=q*(width-.011*t),p=canopy(z,u);
        p[1]+=depth;p[2]-=.6*depth;
        return p;
      };
    }
    const surround=(q,t)=>canopy(mix(windBase,windHead,t),q);
    const rim=opening(.952,.004,.004,.053,.0004);
    const bond=opening(.942,.015,.011,.050,-.0019);
    const clear=opening(.917,.061,.036,.042,-.0019);
    function ring(from,to,mat,color,bead,rows){
      for(let edge=0;edge<4;edge++){
        const at=(t,v)=>{
          const q=edge<2?span(2*t-1):edge===2?-1:1,station=edge<2?edge:t;
          const a=from(q,station),c=to(q,station),roll=bead*Math.sin(pi*v);
          return [mix(a[0],c[0],v),mix(a[1],c[1],v)+roll,mix(a[2],c[2],v)-.58*roll];
        };
        b.windowFrame(mat,edge<2?across:along,rows,at,[0,1,-.65],color);
      }
    }
    topPanel('paint',frontCab,windBase,-1,1,white,2,48);
    ring(surround,rim,'paint',white,.0014,4);
    ring(rim,bond,'rubber',0x181a1d,.0015,3);
    ring(bond,clear,'blackGlass',0x121719,0,2);
    b.patch('glass',across,along,(u,t)=>clear(span(2*u-1),t),[0,1,-.65],0xffffff,
      (u,t)=>[(span(2*u-1)+1)*.5,t]);
    // Tuck the reverse of the aperture behind the trim inside the cabin.
    for(const s of [-1,1])b.patch('interior',5,along,(u,v)=>{
      const z=mix(windBase,windHead,v),p=canopy(z,s*mix(.919,1,u));
      p[0]-=s*(.005+.015*u);p[1]-=.011+.008*u;p[2]+=.004;
      return p;
    },[-s*.3,-1,.5],0x393b3b);
    b.patch('interior',across,4,(u,v)=>{
      const q=span(2*u-1),p=clear(q,1),end=canopy(windHead+.036,q*.936);
      return [mix(p[0],end[0],v),mix(p[1]-.004,end[1]-.025,v),mix(p[2]+.004,end[2],v)];
    },down,0x292c2f);
    topPanel('paint',windHead,.708,-1,1,white,37,68);
    b.patch('interior',26,18,(u,v)=>{
      const a=u*2-1,p=canopy(mix(-.055,glassHeader(a)-.008,v),a);p[0]*=.972;p[1]-=.022;return p;
    },down,0x464a46);
    rearWindow(api,body);
    for(const s of [-1,1]){
      const limits=new Map();
      function paneFraction(z,edge) {
        if(edge===0||edge===5)return edge/5;
        if(!limits.has(z)){
          const low=foot(s,z)[1],h=Math.max(.010,cabinSide(s,z,.5)[1]-low)*2;
          const lo=clamp((sillGlass(z)-low)/h,.035,.90);
          const hi=clamp((headGlass(z)-low)/h,lo,.978);
          const inset=Math.min(.5*(hi-lo),.012/h);
          limits.set(z,[0,lo,lo+inset,hi-inset,hi,1]);
        }
        return limits.get(z)[edge];
      }
      const start=sideGlassStart,end=sideGlassEnd;
      const post=v=>mix(.559,.582,v);
      const postFront=v=>post(v)-.031,postRear=v=>post(v)+.025;
      const station=(edge,v)=>typeof edge==='function'?edge(v):edge;
      const sidePanel=(finish,z0,z1,e0,e1,color,dip=0)=>{
        const vertical=e0===0&&e1===5?21:e1-e0===1&&(e0===1||e0===3)?2:8;
        const count=sideCount(station(z0,.5),station(z1,.5));
        b.patch(finish,count,vertical,(u,v)=>{
          // More stations resolve the little radius at the quarter-light tip.
          const z=sideStation(station(z0,v),station(z1,v),u),lo=paneFraction(z,e0),hi=paneFraction(z,e1);
          return cabinSide(s,z,mix(lo,hi,v),dip*Math.sin(pi*v)*Math.sin(pi*u));
        },[s,.18,0],color);
      };
      sidePanel('paint',frontCab,start,0,5,white);sidePanel('paint',end,backCab,0,5,white);
      sidePanel('paint',start,end,0,1,white);sidePanel('paint',start,end,4,5,white);
      sidePanel('blackGlass',start,end,1,2,0x222728);sidePanel('blackGlass',start,end,3,4,0x222728);
      sidePanel('sideGlass',start,postFront,2,3,0xffffff,.005);
      sidePanel('blackGlass',postFront,postRear,2,3,0x1c2022);
      // Pressed weatherstrips follow the same stations as the adjacent
      // painted opening. Only the rounded outer half of each lip is exposed.
      for(const edge of [1,4]){
        b.patch('rubber',sideCount(start,end),4,(u,v)=>{
          const z=sideStation(start,end,u),h=2*(cabinSide(s,z,.5)[1]-foot(s,z)[1]);
          const r=edge===1?.0048:.0033;
          const y=paneFraction(z,edge)-r*Math.cos(pi*v)/Math.max(.055,h);
          return cabinSide(s,z,y,-.0008-r*Math.sin(pi*v));
        },[s,.12,0],0x24292c);
      }
      for(const edge of [postFront,postRear]){
        b.patch('rubber',12,4,(u,v)=>{
          const z=edge(u)-.004*Math.cos(pi*v);
          return cabinSide(s,z,mix(paneFraction(z,1),paneFraction(z,4),u),-.0007-.004*Math.sin(pi*v));
        },[s,.12,0],0x282b2d);
      }
      sidePanel('sideGlass',postRear,end,2,3,0xbbc9c5,.0035);
      const badge=api.atlasUV('quarterBadge');
      b.patch('marks',9,8,(u,v)=>{
        const z=mix(.595,.677,s>0?1-u:u),y=mix(.887,.971,v),base=foot(s,z)[1];
        const h=.5*(y-base)/(cabinSide(s,z,.5)[1]-base);
        const lo=paneFraction(z,2),hi=paneFraction(z,3);
        const vGlass=clamp((h-lo)/(hi-lo)),from=postRear(vGlass);
        const uGlass=1-(1-clamp((z-from)/(end-from)))**(1/1.36);
        const recess=.0035*Math.sin(pi*vGlass)*Math.sin(pi*uGlass);
        const p=cabinSide(s,z,h,recess);p[0]+=s*.0016;return p;
      },[s,.17,0],0xffffff,(u,v)=>[mix(badge[0][0],badge[1][0],u),mix(badge[0][1],badge[3][1],v)]);
      // Interior-facing pillar trims, door shoulders and parcel-shelf sides
      // give the windows a shaded room to look into in cross-light.
      const lining=(z0,z1,e0,e1,tint)=>{
        const count=Math.max(4,Math.ceil((station(z1,.5)-station(z0,.5))/.04));
        b.patch('interior',count,5,(u,v)=>{
          const z=mix(station(z0,v),station(z1,v),u),a=paneFraction(z,e0),c=paneFraction(z,e1);
          const p=cabinSide(s,z,mix(a,c,v),.026);p[1]-=.012;return p;
        },[-s,-.18,0],tint);
      };
      lining(frontCab,start,0,5,0x404442);lining(end,backCab,0,5,0x383e3e);
      lining(start,end,0,1,0x2c3233);lining(start,end,4,5,0x3b4040);
      lining(v=>postFront(v)-.004,v=>postRear(v)+.004,1,4,0x222729);
      b.patch('interior',40,6,(u,v)=>{
        const z=mix(-.71,1.265,u),p=foot(s,z),y=mix(.398,p[1]-.012,v);
        const tub=.024*smooth(.79,1.08,z)*(1-smooth(.701,.804,y));
        return [p[0]-s*(.036+.042*(1-v)+tub),y,z];
      },[-s,.06,0],0x2b3031);
      const roofGutter=[];
      // The ditch meets the upper glass corner, inside the rounded metal sail.
      const gutterAt=z=>mix(.906,.798,smooth(.24,.815,z));
      const capEnd=glassHeader(.798)-.012,capStart=capEnd-.080;
      for(let i=0;i<=32;i++){
        const z=mix(windHead-.008,capStart+.004,i/32),p=canopy(z,s*gutterAt(z));p[1]+=.0008;roofGutter.push(p);
      }
      tube(b,'rubber',roofGutter,.0045,0x1d2021,7);
      // Low black gutter caps bookend the painted roof above the glass.
      b.patch('rubber',6,15,(u,v)=>{
        const z=mix(capStart,capEnd,v),width=.013*(.74+.26*Math.sin(pi*v));
        const p=canopy(z,s*(gutterAt(z)+(2*u-1)*width));
        p[1]+=.0014+.0014*(1-(2*u-1)**2)*Math.sin(pi*v);return p;
      },[s*.15,1,.12],0x292d2e);
    }
    // A low cowl panel under the blades with a rolled lip against
    // the bonnet. Its end caps taper into the A-pillar weatherstrips.
    const cowl=(x,t,h=0)=>{
      const z=mix(windBase-.013,windBase+.044-.011*x*x,t)
        +.011*smooth(.919,1,Math.abs(x))*(1-t);
      const p=canopy(z,x*(.822+.071*t));
      p[1]+=.0014+.0028*Math.sin(t*pi)+h;return p;
    };
    b.patch('trim',46,7,(u,v)=>cowl(2*u-1,v),[0,1,-.55],0x292e31);
    tube(b,'rubber',Array.from({length:33},(_,i)=>cowl(i/16-1,.06,.0004)),.0025,0x161b1d,6);
    for(const s of [-1,1])for(let i=0;i<21;i++){
      const x=.186+.021*i;
      b.patch('rubber',1,2,(u,v)=>cowl(s*(x+.010*u+.012*v),.34+.40*v,.0006),
        [0,1,-.55],0x101315);
    }
    TougeCarGeometry.parkedWipers(b,(q,t)=>canopy(mix(windBase,windHead,t),q),
      [[.744,.034,.796,.073,.113],[-.034,-.772,-.053,.112,.080]],'satin',true);
    roofAntenna(api,body);
  }

  function mirrors(api,body) {
    const {b,rod}=api;
    for(const s of [-1,1]){
      // A folded triangular stalk carries the tapered shell above the
      // front quarter of the door. The glass tilts inward at the driver.
      const pad=body.cabinSide(s,-.511,.157);
      const stalk=(u,v)=>{
        const a=u*2*pi,cs=Math.cos(a),sn=Math.sin(a);
        const turn=Math.cos(v*pi*.5),bulge=.036-.009*Math.sin(v*pi);
        const x=mix(Math.abs(pad[0])-.019,.894,v)+.014*Math.sin(v*pi);
        const y=mix(pad[1],.881,v*v);
        return [s*(x+bulge*cs*(1-turn)),y-bulge*cs*turn,mix(-.511,-.466,v)+sn*(.056-.018*v)];
      };
      b.patch('satin',16,9,stalk,(u,v)=>[s*v*Math.cos(u*2*pi),(v-1)*Math.cos(u*2*pi),Math.sin(u*2*pi)],0x222628);
      const power=x=>Math.sign(x)*Math.abs(x)**.64;
      const lens=(u,r,d=0)=>{
        const c=power(Math.cos(u*2*pi)),sn=power(Math.sin(u*2*pi));
        return [s*(.938+.102*c*r),.914+(.058-.010*c)*sn*r+.003*c*r,
          -.398+.020*c*r-.005*r*r+d];
      };
      const shell=(u,v)=>{
        const q=lens(u,1),a=v*pi*.5,scale=Math.cos(a)**.72;
        return [mix(s*.927,q[0],scale),mix(.915,q[1],scale)+.007*Math.sin(2*a),
          mix(q[2]-.014,-.549,Math.sin(a))];
      };
      const dir=u=>[s*Math.cos(2*pi*u),Math.sin(2*pi*u),-.25];
      for(const [a,c,finish,col] of [[0,.5,'paint',white],[.5,1,'satin',0x25292c]]){
        b.patch(finish,18,10,(u,v)=>shell(mix(a,c,u),v),u=>dir(mix(a,c,u)),col);
      }
      b.patch('rubber',36,3,(u,v)=>lens(u,mix(.883,1,v),-.006+.009*Math.sin(pi*v*.5)),[0,0,1],0x171b1c);
      b.patch('satin',36,2,(u,v)=>lens(u,1+.012*Math.sin(pi*v),mix(.003,-.014,v)),dir,0x232527);
      b.patch('mirrors',36,4,(u,v)=>lens(u,v*.883,-.006),[0,.04,1],0xa2bcbe);
    }
    // Windscreen-mounted interior mirror. The molded shell faces the bonnet;
    // the bevel and silvered glass aim back toward the right-hand driver.
    const mount=body.canopy(windHead-.031,0);
    oval(b,'rubber',[0,mount[1]-.005,mount[2]+.003],[.023,.004,.030],0x252a2b,20,8,-.33);
    const joint=[0,1.171,-.108];
    rod(b,'trim',[0,mount[1]-.008,mount[2]+.004],joint,.008,0x33383a,12,.0068);
    oval(b,'trim',joint,[.011,.010,.010],0x303438,14,8);
    rod(b,'trim',joint,[0,1.145,-.130],.0068,0x303538,12,.0076);
    const mirror=(u,scale,depth)=>{
      const angle=u*2*pi,c=Math.cos(angle),s=Math.sin(angle);
      const x=.106*scale*Math.sign(c)*Math.abs(c)**.39;
      const y=.0295*scale*Math.sign(s)*Math.abs(s)**.43;
      return [x,1.143+y,-.117-.105*x+.065*y+depth];
    };
    b.patch('trim',48,6,(u,v)=>mirror(u,.77+.23*Math.sin(pi*.5*v),mix(-.026,.006,v)),
      u=>[Math.cos(2*pi*u),Math.sin(2*pi*u),-.25],0x34383a);
    b.patch('trim',48,4,(u,v)=>mirror(u,.77*v,-.026-.002*(1-v*v)),forward,0x34383a);
    b.patch('rubber',48,2,(u,v)=>mirror(u,mix(.92,1,v),.008-.002*v),back,0x202426);
    b.patch('mirrors',48,4,(u,v)=>mirror(u,.924*v,.009-.0008*v*v),back,0xa5b2ae);
  }

  function oval(b,finish,center,radii,color,nu=18,nv=12,pitch=0){
    const cp=Math.cos(pitch),sp=Math.sin(pitch);
    b.patch(finish,nu,nv,(u,v)=>{
      const t=u*pi*2,a=(v-.5)*pi,cv=Math.cos(a),x=radii[0]*cv*Math.cos(t),y=radii[1]*Math.sin(a),z=radii[2]*cv*Math.sin(t);
      return [center[0]+x,center[1]+y*cp-z*sp,center[2]+y*sp+z*cp];
    },(u,v)=>[Math.cos(u*2*pi)*Math.cos((v-.5)*pi),Math.sin((v-.5)*pi),Math.sin(u*2*pi)*Math.cos((v-.5)*pi)],color);
  }

  function cockpit(api,body) {
    const {b,box,rod,tube}=api;
    // A molded parcel shelf fits between the quarter trims below the bonded
    // rear glass. The short lip follows the backs of the two rear seats.
    const shelf=(a,v)=>{
      const tail=smooth(.65,1,v),z=mix(.932+.115*a*a,1.512-.056*a*a,v)+.018*tail;
      const crown=.006*(1-a*a)*Math.sin(pi*v);
      return [a*mix(.68,.765,v),.796+.033*v+.008*a**4-.004*Math.sin(pi*v)+crown+.045*tail,z];
    };
    b.patch('interior',36,14,(u,v)=>shelf(2*u-1,v),up,0x303534);
    b.patch('interior',36,2,(u,v)=>{
      const p=shelf(2*u-1,0);p[1]-=.032*(1-v);return p;
    },forward,0x262b2b);
    // Close the tray up under the bonded sill. The outer glass is transparent
    // and this is the inner trim seen behind its lower ceramic border.
    b.patch('interior',36,6,(u,v)=>{
      const a=2*u-1,tray=shelf(a,1),lip=body.canopy(glassSill(a),a);
      return [mix(tray[0],lip[0]*.985,v),mix(tray[1],lip[1]-.010,v*v),
        mix(tray[2],lip[2]+.014,v)];
    },[0,.50,-1],0x282d2e);
    for(const s of [-1,1]){
      const anchor=shelf(s*.455,.37);
      box(b,'trim',[anchor[0],anchor[1]+.003,anchor[2]],[.069,.006,.044],0x343938,-.05);
    }
    // The main hoop and its diagonal share a plane aft of both front headrests.
    const rail=[[.673,.376,.593],[.665,.563,.600],[.645,1.029,.618],
      [.581,1.160,.625],[.550,1.188,.627],[.474,1.201,.628]];
    const mirror=([x,y,z])=>[-x,y,z];
    const hoop=rail.map(mirror).concat(rail.slice().reverse());
    tube(b,'satin',hoop,.020,0x323638,14);
    const joint=(side,index,y)=>{
      const a=rail[index],c=rail[index+1],t=(y-a[1])/(c[1]-a[1]);
      return [side*mix(a[0],c[0],t),y,mix(a[2],c[2],t)];
    };
    rod(b,'satin',joint(1,2,1.110),joint(-1,1,.632),.016,0x292d2e,12);
    for(const side of [-1,1]){
      box(b,'trim',[side*rail[0][0],.374,rail[0][2]],[.084,.008,.090],0x292d2d);
      const shoulder=side>0?rail[4]:mirror(rail[4]);
      const [x,y,z]=shelf(side*.667,.64);
      box(b,'trim',[x,y+.004,z],[.073,.009,.092],0x292d2d,-.070);
      rod(b,'satin',shoulder,[x,y+.023,z],.021,0x303435,14);
    }
  }

  N.buildBody=N.staged(function* buildBody(api){
    const body=coachwork(api);
    sheetMetal(api,body);yield;
    sideFurniture(api,body);yield;
    cabinShell(api,body);yield;
    mirrors(api,body);yield;
    cockpit(api,body);yield;
    yield* N.buildCockpit.steps(api,body,{sillGlass,headGlass,glassStation});
  });
})();
