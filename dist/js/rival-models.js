/* Coachwork stations, glazing and road equipment for the four Akina rivals.
   Metres, positive X to the driver's right, nose towards negative Z. */
(() => {
  'use strict';
  const {GeometryBatch,box,rod,tube,texture,laminatedGlass,staged,heatedHatch,sealedBeam,reflectorGlass,combinationLens,buildDriver,tireCompound,turnedSection}=TougeCarGeometry;
  const T=THREE, tau=2*Math.PI, white=0xffffff, up=[0,1,0], black=0x1c2023, seal=0x23272a;
  const mix=T.MathUtils.lerp, clamp=T.MathUtils.clamp;
  const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
  const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
  // Each longitudinal cut gives position in half-lengths, half-breadth in
  // half-widths, wing crown and centre-deck height. The outer skin is lofted.
  const shapes={
    fd3s:{
      // The rotary sits behind the axle. The center of the hood can drop
      // between the wheelhouses and the rear haunches rise above the belt.
      cuts:[[-1,.851,.477,.503],[-.960,.912,.555,.560],[-.866,.961,.667,.606],
        [-.728,.995,.742,.651],[-.601,.99905,.760,.682],[-.440,.962,.772,.714],
        [-.28,.936,.775,.742],[0,.931,.778,.766],[.217,.949,.802,.783],
        [.394,.984,.837,.812],[.542,.99905,.861,.825],[.680,.987,.855,.822],
        [.792,.965,.838,.813],[.891,.953,.814,.802],[1,.914,.795,.789]],
      cabin:[-.770,-.115,.737,1.710],rail:[.988,.719,.697,.950],roofDrop:.043,noseRound:.265,tailRound:.258,soft:.062,sill:.141,
      nose:[[.100,.059],[.128,.046],[.146,.047],[.161,.055],[.202,.047],[.324,.013],
        [.389,.004],[.434,.013],[.487,.065],[.534,.138],[.63,.207]],
      chin:[.043,.046,.93],plate:[0,.338,.0046],archLip:.0014,
      post:[1.693,1.684],wing:[.890,1.139,.712,.170,.779],tip:.565
    },
    fc3s:{
      // S5 Savanna. Square upper corners on the box flares, a straight
      // waist and a high glass shoulder lead back to the low rear spoiler.
      cuts:[[-1,.932,.558,.558],[-.953,.972,.628,.599],[-.842,.985,.696,.646],[-.68,.998,.759,.702],
        [-.548,1,.795,.749],[-.403,.963,.817,.790],[-.284,.951,.833,.816],[-.100,.947,.841,.828],
        [.130,.945,.851,.840],[.313,.954,.866,.850],[.461,.991,.873,.855],[.560,1,.876,.859],
        [.682,.993,.873,.860],[.80,.975,.868,.857],[.913,.969,.851,.837],[1,.951,.811,.810]],
      cabin:[-.718,.024,.917,1.890],rail:[.960,.718,.710,.966],roofDrop:.022,noseRound:.185,tailRound:.160,soft:.035,sill:.154,
      nose:[[.134,.047],[.155,.043],[.191,.052],[.205,.058],[.220,.060],[.236,.054],[.320,.024],
        [.351,.019],[.362,.023],[.366,.014],[.376,.008],[.411,.006],[.430,.009],[.436,.017],
        [.443,.019],[.453,.014],[.463,.017],[.482,.033],[.529,.074],[.569,.118],[.615,.161]],
      tail:[[.173,.079],[.201,.070],[.222,.086],[.246,.094],[.275,.058],[.310,.033],[.330,.026],
        [.339,.029],[.346,.023],[.353,.026],[.368,.017],[.393,.012],[.399,.015],[.415,.010],[.442,.009],
        [.457,.014],[.484,.084],[.511,.085],[.658,.097],[.708,.099],[.766,.103],[.846,.123]],
      chin:[.058,.051,.978],plate:[-.288,.296,-.002],archLip:.00745,
      post:[1.788,1.689],postWidth:[.654,.311],wing:[.912,.906,.792,.178,.694],tip:-.559
    },
    gc8:{
      // Version V two-door, std. narrow body. Stations follow the cowl,
      // wheel crowns, belt crease and boot lid of the late Type R.
      cuts:[[-1,.898,.640,.639],[-.947,.953,.689,.703],[-.837,.982,.731,.748],[-.686,.995,.783,.792],[-.567,1,.807,.816],[-.420,.981,.856,.849],[-.248,.969,.878,.875],[.014,.968,.890,.893],[.258,.977,.900,.910],[.492,.995,.909,.920],[.590,1,.917,.926],[.732,.991,.936,.936],[.846,.976,.932,.932],[.934,.954,.902,.919],[1,.928,.833,.887]],
      cabin:[-.969,-.218,.936,1.635],rail:[.991,.737,.728,.987],roofDrop:.036,noseRound:.183,tailRound:.164,soft:.051,sill:.156,
      nose:[[.134,.055],[.161,.042],[.204,.033],[.251,.027],[.321,.033],[.392,.024],[.427,.016],[.449,.005],[.469,.003],[.487,.007],[.501,.019],[.514,.054],[.555,.058],[.627,.081],[.669,.105],[.720,.134]],
      tail:[[.158,.092],[.232,.080],[.278,.083],[.338,.051],[.403,.019],[.451,.013],[.469,.017],[.475,.021],[.483,.009],[.503,.005],[.531,.004],[.549,.006],[.566,.011],[.581,.038],[.588,.061],[.688,.060],[.791,.061],[.876,.085],[.939,.107]],
      chin:[.068,.032,.76],plate:[0,.322,.003],archLip:.0082,
      post:[1.692,1.593],postWidth:[.018,.017],quarter:[2.598,1.927],wing:[.925,1.243,.584,.198,.608],tip:-.394
    },
    bnr32:{
      // The BNR32 has a pronounced knuckle above each wheel and a long,
      // nearly straight bonnet. The door skin sits inboard of both arches.
      cuts:[[-1,.897,.660,.662],[-.962,.939,.699,.699],[-.895,.959,.734,.727],
        [-.782,.981,.765,.757],[-.637,.997,.798,.786],[-.579,1,.809,.795],
        [-.499,.986,.829,.817],[-.397,.952,.852,.845],[-.295,.946,.872,.870],
        [.102,.953,.893,.892],[.230,.963,.902,.900],[.333,.977,.915,.909],
        [.466,.994,.931,.918],[.565,1,.938,.926],[.676,.995,.940,.933],
        [.786,.980,.931,.931],[.908,.968,.919,.918],[.969,.953,.895,.902],[1,.933,.851,.868]],
      cabin:[-.867,-.180,.869,1.539],rail:[.964,.743,.737,.921],roofDrop:.029,
      noseRound:.149,tailRound:.138,soft:.030,sill:.175,
      nose:[[.141,.069],[.169,.043],[.191,.044],[.202,.033],[.232,.026],[.254,.030],
        [.359,.012],[.421,.009],[.467,.008],[.487,.015],[.495,.032],[.499,.040],
        [.510,.044],[.593,.070],[.632,.079],[.640,.085],[.695,.112],[.765,.159]],
      tail:[[.219,.049],[.231,.047],[.242,.025],[.257,.018],[.277,.017],[.289,.026],[.297,.034],
        [.33,.026],[.386,.015],[.465,.0075],[.496,.009],[.508,.014],[.52,.024],[.529,.056],
        [.542,.068],[.565,.068],[.690,.080],[.760,.089],[.800,.104],[.826,.115],[.889,.155]],
      chin:[.071,.0324,.972],plate:[0,.343,-.00051],archLip:.0041,
      post:[1.685,1.497],postWidth:[.054,.054],quarter:[2.392,1.844],wing:[.913,1.078,.756,.196,.704],tip:-.541
    }
  };
  function interpolate(rows,x,col){
    let i=1;while(i<rows.length-1&&x>rows[i][0])i++;
    const a=rows[i-1],b=rows[i],t=clamp((x-a[0])/(b[0]-a[0]),0,1);
    const slope=(p,q)=>(q[col]-p[col])/(q[0]-p[0]);
    const chord=slope(a,b), tangent=k=>k*chord<=0?0:2*k*chord/(k+chord);
    const start=i>1?tangent(slope(rows[i-2],a)):chord,end=i+1<rows.length?tangent(slope(b,rows[i+1])):chord;
    return mix(a[col],b[col],t*t*(3-2*t))+(b[0]-a[0])*t*(1-t)*(start*(1-t)-end*t);
  }
  // Longitudinal motion of the front/rear corner makes the fascia wrap into
  // the fenders. The same function locates its apertures, lenses and badges.
  function coach(id,s){
    const h=shapes[id], L=s.length/2,W=s.width/2;
    const section=(z,c)=>interpolate(h.cuts,z/L,c);
    const width=z=>W*section(z,1);
    const front=s.frontZ,rear=front+s.wheelbase;
    // The Impreza's and GT-R's wings roll over in one generous, unbroken radius.
    const cornerHeight=z=>h.soft*({gc8:1.48,bnr32:1.45}[id]||1)*(1.75-.33*Math.exp(-((Math.abs(z)-1.20)**2)/.09));
    const cornerWidth=z=>h.soft*(1.94-.42*Math.exp(-((Math.abs(z)-1.20)**2)/.09));
    const sillAt=z=>h.sill+(id==='gc8'?.134:id==='fc3s'?.045:.062)*T.MathUtils.smoothstep(z,s.frontZ+s.wheelbase+.25,L)
      +.015*T.MathUtils.smoothstep(-z,-s.frontZ+.30,L);
    const endBlend=z=>T.MathUtils.smoothstep(Math.abs(z)/L,.59,1);
    const returnDepth=dir=>dir<0?(id==='fd3s'?.042:id==='fc3s'?.031:.021):.038;
    function bumperInset(dir,y){
      // Distance back from the front datum at each height. Includes the
      // bumper rail, lamp shelf and lower valance, independent of deck rake.
      if(dir<0)return interpolate(h.nose,y,1);
      if(h.tail)return interpolate(h.tail,y,1);
      if(id==='fd3s'){
        // The bumper is fullest just under its own shelf, close below the
        // lamps, then rolls away towards the black valance.
        return interpolate([[.155,.110],[.196,.076],[.277,.033],[.372,.008],[.437,.002],[.486,.008],
          [.520,.025],[.547,.056],[.566,.077],[.598,.088],[.668,.096],[.742,.115],[.813,.147]],y,1);
      }
    }
    function endZ(z,q){
      const n=clamp(Math.abs(q),0,1);
      if(id==='fc3s'){
        // A shallow bow across the car, then a true quarter-round corner.
        // One flat ellipse would crowd the whole turn into a 2 cm edge.
        const span=z<0?.155:.140,bow=z<0?.43:.36,t=Math.max(0,(n-1+span)/span);
        const turn=bow*n*n+(1-bow)*(1-Math.sqrt(Math.max(0,1-t*t)));
        return z-Math.sign(z)*endBlend(z)*turn*(z<0?h.noseRound:h.tailRound);
      }
      // Round the end in plan all the way into the longitudinal side skin.
      const r=id==='bnr32'?1.0002:z<0?1.007:1.04;
      const curve=(r-Math.sqrt(r*r-n**(z<0?2.75:3)))/(r-Math.sqrt(r*r-1));
      return z-Math.sign(z)*endBlend(z)*curve*(z<0?h.noseRound:h.tailRound);
    }
    // Round the GC8 plan tangentially where the corner hands over to
    // the side. The fore/aft overhang remains on the existing datum.
    function fullCorner(z,q){
      if(id!=='gc8'||Math.abs(q)<=.81)return q;
      const t=(Math.abs(q)-.81)/.19;
      return q+Math.sign(q)*endBlend(z)*.19*t**3*(1-t);
    }
    function fdCorner(q,z){
      // Ease the bumper into the flank. Keep a positive cross-car slope on
      // the nose so the last few centimetres of the hood never fold back.
      const a=Math.abs(q),weight=T.MathUtils.smoothstep(a,.864,1)*(z<0?.32:1);
      return q+Math.sign(q)*(1-a)*weight*endBlend(z);
    }
    function top(z,q,lift=0){
      const n=Math.abs(q),station=endZ(z,q),edge=section(station,2),center=section(station,3);
      if(id==='fd3s'){
        const bonnet=T.MathUtils.smoothstep(-station,.57,1.12);
        const peak=.789-.126*bonnet*T.MathUtils.smoothstep(station,-1.86,-1.04);
        const crease=.013*Math.exp(-(((n-peak)/.150)**2))*bonnet*(1-n**8);
        const r=n*n*(3-2*n), channel=T.MathUtils.smoothstep(n,.20,.868);
        const y=mix(center,edge,mix(r,channel,.46*bonnet))+.013*(1-r)+crease;
        return [fdCorner(q,z)*(width(station)-cornerWidth(station)),y+lift,
          station-Math.sign(z)*(returnDepth(Math.sign(z))+bumperInset(Math.sign(z),y))*endBlend(z)];
      }
      const f=n**2.45;
      const ridge=mix(.012,.008,T.MathUtils.smoothstep(-station,1.00,1.24));
      const crease=ridge*Math.exp(-((n-.77)**2)/.013)*T.MathUtils.smoothstep(-station,.63,1.16)*(1-n**5);
      const crown=h.soft*.65*(1-n*n);
      let y=mix(center,edge,f)+crown+crease;
      if(id==='fc3s'){
        const bulge=T.MathUtils.smoothstep(-station,.706,.983)*(1-T.MathUtils.smoothstep(-station,1.77,2.147));
        const line=mix(.554,.774,clamp((station+1.76)/1.11,0,1));
        const fender=T.MathUtils.smoothstep(n,line-.101,line+.135);
        const rib=.008*Math.exp(-(((n-line+.074)/.070)**2));
        y+=bulge*(.020*fender-rib-.005)*(1-n**9);
      }
      if(id==='bnr32'){
        // The aluminium bonnet has a raised centre. Its two edges converge
        // from the cowl towards the grille and fade just behind the moulding.
        const hood=T.MathUtils.smoothstep(-station,.92,1.16)*(1-T.MathUtils.smoothstep(-station,1.94,2.20));
        const edgeAt=mix(.45,.63,clamp((station+2.15)/1.15,0,1));
        y+=.0075*hood*(1-T.MathUtils.smoothstep(n,edgeAt-.045,edgeAt+.065));
      }
      if(id==='gc8'){
        // Two shallow swages run forward from the scuttle. The centre of
        // the bonnet descends to a low leading edge above the grille.
        const hood=T.MathUtils.smoothstep(-station,.83,1.02);
        const rib=.53+.16*clamp((station+2.15)/1.22,0,1);
        const sweep=T.MathUtils.smoothstep(-station,1.12,2.15);
        y=mix(center,edge,f)+(.021-.008*sweep)*(1-n*n)
          +hood*(.010*Math.exp(-(((n-rib)/(n<rib?.085:.050))**2))-.004*Math.exp(-(((n-.22)/.29)**2)))*(1-n**6);
      }
      return [fullCorner(z,q)*(width(station)-cornerWidth(station)),y+lift,
        station-Math.sign(z)*(returnDepth(Math.sign(z))+bumperInset(Math.sign(z),y))*endBlend(z)];
    }
    function breadth(z,y){
      const topY=section(z,2),t=clamp((y-h.sill)/(topY-h.sill),0,1);
      const overWheel=Math.min(Math.abs(z-front),Math.abs(z-rear));
      const arch=1-T.MathUtils.smoothstep(overWheel,.15,.69);
      const shoulder=cornerHeight(z), edge=clamp(1-(topY-y)/shoulder,0,1);
      const fillet=1-Math.sqrt(Math.max(0,1-edge*edge));
      // The FD is full through the shoulders but hollow below the doors.
      // The FC carries a much straighter flank, with the widest part at the
      // wheel openings. Keep the crease in the Skyline's rear quarter local.
      const hollow=(center,spread)=>Math.exp(-(((t-center)/spread)**2));
      let tuck;
      if(id==='fd3s'){
        // Air leaves the wheelhouse through a slatted vent. The panel is
        // hollowed behind it and comes back to full width along the door.
        const depth=.024*T.MathUtils.smoothstep(z,-.945,-.80)*(1-T.MathUtils.smoothstep(z,-.79,-.50));
        const inlet=T.MathUtils.smoothstep(y,.165,.290)*(1-T.MathUtils.smoothstep(y,.360,.535));
        tuck=(.094-.064*arch)*(1-t)**2+(.022-.019*arch)*hollow(.26,.19)+depth*inlet;
        // The fender's low crown sits only a few centimetres above the
        // tread. Retain the rolled edge above both wheel wells.
        tuck-=.0006*arch*hollow(.656,.153);
      }
      else if(id==='fc3s'){
        // A relatively flat door meets two angular box flares. Pull in the
        // panel above each flare, leaving a straight break in the sky reflection.
        const swell=T.MathUtils.smoothstep(z,-2,-1.58)*(1-T.MathUtils.smoothstep(z,-1.08,-.55))
          +T.MathUtils.smoothstep(z,.44,.95)*(1-T.MathUtils.smoothstep(z,1.51,2.03));
        const fold=.679+.018*z-.050*T.MathUtils.smoothstep(-z,1.36,1.95);
        const above=T.MathUtils.smoothstep(y,fold-.021,fold+.054);
        const foldBack=1-T.MathUtils.smoothstep(t,.87,1);
        const waist=T.MathUtils.smoothstep(y,fold-.021,fold+.023);
        tuck=.043*(1-t)**2+.012*hollow(.34,.30)+.005*hollow(.63,.16)+.0038*waist*foldBack
          +swell*(.013*(1-T.MathUtils.smoothstep(y,.236,.47))+.017*above*foldBack);
      }
      else if(id==='gc8'){
        const mid=T.MathUtils.smoothstep(z,-1.45,-.91)*(1-T.MathUtils.smoothstep(z,.97,1.43));
        const wing=1-T.MathUtils.smoothstep(overWheel,.23,.62);
        const fender=Math.hypot(overWheel,y-s.wheel[0]);
        const bead=Math.exp(-(((fender-.363)/.058)**2));
        const overhang=T.MathUtils.smoothstep(-z,1.54,1.95)+T.MathUtils.smoothstep(z,1.55,1.98);
        const lip=T.MathUtils.smoothstep(y,.545,.737);
        tuck=(.069-.040*wing)*(1-t)**2+.015*mid*hollow(.264,.148)
          +.009*mid*hollow(.628,.176)+.005*hollow(.84,.20)+.007*(1-bead)*wing
          +.012*overhang*hollow(.23,.168)+.018*overhang*lip;
      }
      else{
        // Delta from the GT-R's widest section. Roll the upper door inward
        // above the belt and let the two distinct flares fade into it.
        const frontWing=1-T.MathUtils.smoothstep(Math.abs(z-front),.14,.58);
        const rearWing=1-T.MathUtils.smoothstep(Math.abs(z-rear),.22,.89);
        const pressing=Math.max(frontWing,rearWing);
        const line=topY-mix(.117,.076,T.MathUtils.smoothstep(-z,.50,1.36));
        const waist=.026*(1-t)**2+.012*hollow(.30,.28)+.003*hollow(.59,.16);
        const stand=.007+.031*rearWing+.016*frontWing;
        const upper=T.MathUtils.smoothstep(y,line-.032,line+.073);
        // A narrow pressed shoulder disappears into the rear haunch.
        const beltPress=.008*rearWing*Math.exp(-(((y-line-.031)/.031)**2));
        const contour=.012*Math.exp(-(((y-(line-.093))/.115)**2));
        tuck=waist+.021*(1-pressing)*hollow(.53,.26)+stand*upper+beltPress+
          pressing*(.013*(1-T.MathUtils.smoothstep(y,.25,.50))+contour*(1-upper)-.00685);
      }
      return width(z)-tuck*T.MathUtils.smoothstep(1-t,0,{gc8:.24,bnr32:.20}[id]||.085)-cornerWidth(z)*fillet;
    }
    function side(k,z,y,lift=0){
      const station=endZ(z,1),edge=clamp(1-(section(station,2)-y)/cornerHeight(station),0,1);
      const fillet=1-Math.sqrt(Math.max(0,1-edge*edge));
      return [k*(breadth(station,y)+lift),y,
        station-Math.sign(z)*(returnDepth(Math.sign(z))*fillet+bumperInset(Math.sign(z),y))*endBlend(z)];
    }
    // Wheel openings are circles in axle coordinates, including the part
    // that crosses the curved bumper return. Locate those points on the loft.
    function sideStation(target,y){
      if(Math.abs(target)<=.59*L)return target;
      let lo=target<0?-L:target,hi=target<0?target:L;
      for(let i=0;i<13;i++){
        const mid=(lo+hi)/2;
        if(side(1,mid,y)[2]<target)lo=mid;else hi=mid;
      }
      return (lo+hi)/2;
    }
    function face(dir,q,y,depth=0){
      const z=dir*L,station=endZ(z,q),yy=top(z,q)[1],u=clamp((yy-y)/(yy-h.sill),0,1);
      const edge=clamp(1-(yy-y)/cornerHeight(station),0,1), fillet=1-Math.sqrt(Math.max(0,1-edge*edge));
      // Use the physical section at each point of the rounded end. Lofting
      // against the nominal end station folds the FD's narrowing bonnet.
      const x=breadth(station,mix(section(station,2),h.sill,u));
      const across=id==='fd3s'?fdCorner(q,z):fullCorner(z,q);
      return [across*x,y,station-dir*(depth+bumperInset(dir,y)+returnDepth(dir)*fillet)];
    }
    // A compound backlight meets the deck on an arc. In profile the station
    // at either lower corner is closer to the axle than its centre.
    const shifts=[.120,.038,-.043,-.134];
    function roof(p,q){
      p=clamp(p,0,3);
      const j=Math.min(2,Math.floor(p)),t=p-j,n=Math.abs(q),n2=n*n;
      const zz=h.cabin.map((z,i)=>z+shifts[i]*n2);
      const front=top(zz[0],q*h.rail[0]),rear=top(zz[3],q*h.rail[3]);
      const stations=[front[2],zz[1],zz[2],rear[2]];
      const z=mix(stations[j],stations[j+1],t);
      const x0=top(zz[0],h.rail[0])[0],x3=top(zz[3],h.rail[3])[0];
      const widths=[x0,W*h.rail[1],W*h.rail[2],x3];
      if(id==='gc8'||id==='bnr32'){
        // Both headers use the same physical slope on adjoining panels.
        // The Impreza has a fuller crown. The Skyline carries the level
        // section further and turns more abruptly at the two screen rails.
        const sub=id==='gc8',run=stations[j+1]-stations[j];
        const peak=s.height-h.roofDrop*n2-(sub?.037:.034)*n**9;
        const brow=peak-(sub?.054+.003*n2:.036-.006*n2);
        const heel=peak-(sub?.058-.005*n2:.042-.006*n2);
        const entry=sub?.28:.275,exit=sub?.267:.25,apex=sub?.49:.45;
        const arc=(t,a,b,d0,d1)=>mix(a,b,t*t*(3-2*t))+t*(1-t)*(d0*(1-t)-d1*t);
        // Keep a near-straight chord through the glass (8–10 mm bow).
        // Turn towards the cap only in the pressing beyond the rubber.
        const pane=(t,a,b,sag,blend,slope)=>{
          const turn=blend*(b-a-4*sag-run*slope)/(2-blend);
          const ease=Math.max(0,(t+blend-1)/blend);
          return mix(a,b,t)+4*sag*t*(1-t)+turn*(t-ease*ease);
        };
        let y;
        if(j===0)y=pane(t,front[1],brow,sub?.0143:.0119,.057,entry);
        else if(j===2)y=pane(1-t,rear[1],heel,sub?.0126:.0101,sub?.032:.043,exit);
        else{
          const forward=t<apex,drop=peak-(forward?brow:heel);
          const u=forward?1-t/apex:(t-apex)/(1-apex);
          y=peak-drop*u**(run*(forward?entry*apex:exit*(1-apex))/drop);
        }
        // Continue the taper in plan as well. A straight taper reset at
        // each station makes a sharp step in the reflected highlights.
        const slopes=sub?[-.117,-.069,.041,.239]:[-.114,-.048,.038,.210];
        const width=arc(t,widths[j],widths[j+1],slopes[j]*run,slopes[j+1]*run);
        return [q*width,y,z];
      }
      if(id==='fc3s'){
        // Straight glass in profile. Bow the clear screen by about 7 mm
        // and put the sharper turn above the seal, in the painted header.
        // Both glass tangents carry through to the central roof plateau.
        const peak=s.height-h.roofDrop*n2-.009*n**8;
        const header=peak-.035+.007*n2,rail=peak-.024+.003*n2;
        const screen=.037-.006*n2,hatch=.023-.004*n2;
        let y;
        if(j===0)y=mix(front[1],header,t)+screen*t*(1-t);
        if(j===1){
          const leading=t<=.5,run=.5*(stations[2]-stations[1]);
          const rise=leading?peak-header:peak-rail;
          const slope=leading?(header-front[1]-screen)/(stations[1]-stations[0]):
            (rail-rear[1]-hatch)/(stations[3]-stations[2]);
          // Blend two powers so the derivative is slope * run at
          // each rail and zero at the shared high point.
          const x=Math.abs(t*2-1);
          y=peak-rise*mix(x*x,x**12,(slope*run/rise-2)/10);
        }
        if(j===2)y=mix(rail,rear[1],t)+hatch*t*(1-t);
        const width=mix(widths[j],widths[j+1],t)+[.006,.003,.010][j]*Math.sin(Math.PI*t);
        return [q*width,y,z];
      }
      // FD3S. Carry the turn of the windshield into a short oval roof,
      // then flatten out across the rear header before the hatch rolls down.
      const cap=s.height-h.roofDrop*n2-.043*n**12;
      const brow=cap-.028-.012*n2,hinge=cap-.044-.009*n2;
      const cross=q*(1+.036*(1-n**9));
      const run=stations[j+1]-stations[j];
      const crown=.446;
      const entry=.211+.052*n2,exit=-.211-.035*n2;
      const arc=(u,a,b,da,db)=>mix(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*da-u*db);
      if(j===0){
        // Most of the screen is nearly straight in side view. Only the
        // final handspan turns sharply into the header.
        const drop=brow-front[1],rake=.686-.104*n2-.055*n**9;
        const y=mix(front[1],brow,t)+t*(1-t)*((run*rake-drop)*(1-t)+(drop-run*entry)*t**4);
        return [arc(t,front[0],cross*widths[1],-.086*q,-.037*q),y,z];
      }
      if(j===1){
        // Shallow double bubble, a hollow between the two headrests.
        const bubble=Math.sin(Math.PI*t)**2*(.0075*Math.exp(-(((n-.44)/.23)**2))-.0062*Math.exp(-((n/.25)**2)));
        const y=bubble+(t<crown?arc(t/crown,brow,cap,entry*run*crown,0):
          arc((t-crown)/(1-crown),cap,hinge,0,exit*run*(1-crown)));
        return [arc(t,cross*widths[1],cross*widths[2],-.040*q,.024*q),y,z];
      }
      return [arc(t,cross*widths[2],rear[0],.029*q,.066*q),
        arc(t,hinge,rear[1],run*exit,run*(-.411+.17*n2)),z];
    }
    function belt(z){
      const a=h.cabin[0]+.12,b=h.cabin[3]-.134;
      return mix(h.rail[0],h.rail[3],clamp((z-a)/(b-a),0,1));
    }
    function sidePane(k,p,t){
      const j=Math.min(2,Math.floor(p));
      let z=mix(h.cabin[j]+shifts[j],h.cabin[j+1]+shifts[j+1],p-j);
      // The FD's hatch hinge turns the corner at the top of the door,
      // meets the sill behind the seat, then runs along the rear haunch.
      const fd=id==='fd3s',pillar=fd?Math.max(0,1-Math.abs(p-2)):0;
      if(fd)z+=.408*pillar-.106*pillar**7;
      const a=roof(p,k),b=top(z,k*belt(z));
      const v=between(b,a,t),height=a[1]-b[1];
      const bow=id==='gc8'?.092*height**2:id==='bnr32'?.070*height**2:
        fd?.015*T.MathUtils.smoothstep(height,0,.20):.012*T.MathUtils.smoothstep(height,0,.15);
      v[0]+=k*bow*Math.sin(Math.PI*t);
      if(fd)v[2]-=.291*pillar**3*t**4*(1-t);
      return v;
    }
    // The FD's low fender leaves about a hand's width of panel over the
    // tire. Hold the upper rows level with the crown so they never fan
    // out around the wheel cut, and take up the arch in the rows below.
    const rows=id==='fd3s'?20:sideRows;
    function row(floor,edge,v){
      if(id!=='fd3s')return mix(floor,edge,1-(1-v)**1.82);
      const level=Math.max(edge-.091,floor+.003),split=.45;
      return v<split?mix(floor,level,v/split):mix(level,edge,1-(1-(v-split)/(1-split))**1.5);
    }
    return {id,s,h,L,W,width,top,side,sideStation,face,roof,belt,sidePane,sillAt,rows,row};
  }

  const labels={plate:[0,0,332,165],team:[343,0,398,95],name:[350,103,460,55],grade:[0,177,475,62],
    grille:[510,174,220,78],gauges:[0,258,452,142],sponsor:[752,0,255,98],make:[768,175,242,62],
    vspec:[634,281,268,61],fogText:[639,284,361,68],typeR:[642,387,240,59],wheelCap:[493,282,110,108]};
  function labelUV(id){
    const [x,y,w,h]=labels[id];return [[0,0],[1,0],[1,1],[0,1]].map(([u,v])=>[(x+u*w)/1024,1-(y+(1-v)*h)/512]);
  }
  function markings(id,s){
    return texture(1024,512,c=>{
      c.textBaseline='middle';c.textAlign='center';
      c.fillStyle='#e5e7db';c.fillRect(3,3,325,159);c.strokeStyle='#a1a995';c.lineWidth=3;c.strokeRect(7,7,317,151);
      c.fillStyle='#244137';c.font='bold 37px sans-serif';c.fillText('群馬  '+s.district,166,39);
      c.font='bold 72px Helvetica,Arial,sans-serif';c.fillText(s.plate,189,114,242);c.font='bold 29px sans-serif';c.fillText(s.kana,41,116);
      for(const x of [32,298]){c.fillStyle='#727b75';c.beginPath();c.arc(x,20,5,0,tau);c.fill();}
      if(s.team){c.fillStyle=id==='bnr32'?'#eee9d7':'#bc251b';c.font='italic 900 74px Georgia,serif';
        c.fillText(s.team,541,55,390);c.font='bold 15px Helvetica,sans-serif';c.fillText(id==='bnr32'?'MYOGI     RACING TEAM':'AKAGI     ROTARY   SPECIALISTS',542,14,350);}
      const lettering=(word,x,y,width)=>{
        c.save();c.translate(x,y);c.scale(width/Math.max(1,c.measureText(word).width),1);c.fillText(word,0,0);c.restore();
      };
      c.fillStyle=id==='gc8'?'#b3d7c8':id==='bnr32'?'#929393':'#c2c5c2';
      c.font=id==='gc8'?'italic 900 39px Arial':'bold 44px Helvetica,sans-serif';
      if(id==='bnr32'){
        c.font='bold italic 44px Helvetica,sans-serif';
        c.fillStyle='#dddeda';lettering('V·specII',768,315,233);
        c.font='bold 37px Helvetica,sans-serif';
        for(const [y,color] of [[132,'#74787d'],[125,'#101113'],[128,'#2b2d32']]){
          c.fillStyle=color;lettering('S K Y L I N E',580,y,420);
        }
      }else lettering(s.badge,580,id==='gc8'?124:130,id==='gc8'?389:420);
      if(id==='gc8'){c.fillStyle='#dee0d5';c.font='italic bold 9px Arial';lettering('SUBARU  TECNICA  INTERNATIONAL',578,147,269);}
      const grade={fd3s:'RX-7     Type R',fc3s:'∞ III     RX-7',gc8:'WRX   STi',bnr32:'GT–R'}[id];
      const gtr=(x,y)=>{
        c.strokeStyle='#ffffff';c.lineWidth=3;c.fillStyle='#fafbf8';c.font='italic 900 25px Arial';c.fillText('GT',x-2,y-16);
        c.fillStyle='#e82032';c.font='italic 900 48px Georgia';c.strokeText('R',x+6,y+8);c.fillText('R',x+6,y+8);
      };
      if(id==='bnr32'){
        for(const [x,y,stretch] of [[236,207,9.85],[618,211,4.69]]){
          c.save();c.translate(x,y);c.scale(stretch,1);gtr(0,0);c.restore();
        }
      }
      else{
        c.fillStyle=id==='gc8'?'#bf424e':'#d1d1c8';c.font='italic bold 52px Helvetica,sans-serif';c.fillText(grade,236,209,460);
        c.fillStyle='#c3c8cd';c.font='italic 900 58px Arial';
        if(id==='gc8'){
          c.beginPath();c.ellipse(620,213,91,29,0,0,tau);c.fill();
          c.fillStyle='#b83f64';c.beginPath();c.ellipse(620,212,82,24,0,0,tau);c.fill();
          c.strokeStyle='#f4d3df';c.lineWidth=5;c.beginPath();c.moveTo(581,226);
          c.bezierCurveTo(624,212,590,202,645,193);c.stroke();
        }else c.fillText(id==='fd3s'?'∞':'MAZDA',620,210,200);
      }
      c.fillStyle='#252729';c.font='italic 900 25px Arial';c.fillText('H/P Stage',877,15,228);c.font='bold 18px Arial';c.fillText('FASTEST LAP',877,42);
      c.fillRect(793,54,168,19);c.fillStyle='#ebe9e1';c.font='bold 15px Arial';c.fillText('S.S Style',877,64);
      c.fillStyle='#242428';c.font='bold 22px Arial';c.fillText('Garage R',877,88);
      c.fillStyle=id==='gc8'?'#edf1ed':'#ced2d0';c.font='bold italic 43px Arial';
      if(id==='gc8'){
        // The white slanted STi transfer follows the crown of the cover.
        c.save();c.translate(804,184);c.transform(1,0,-.26,1,0,0);
        c.beginPath();c.moveTo(0,38);c.lineTo(52,38);c.quadraticCurveTo(59,37,53,32);
        c.lineTo(14,26);c.bezierCurveTo(-7,23,1,4,20,4);c.lineTo(134,4);
        c.quadraticCurveTo(153,4,170,-10);c.quadraticCurveTo(165,14,132,15);
        c.lineTo(113,15);c.lineTo(113,48);c.lineTo(94,48);c.lineTo(94,15);
        c.lineTo(22,15);c.quadraticCurveTo(15,17,23,19);c.lineTo(62,25);
        c.bezierCurveTo(83,29,74,48,58,48);c.lineTo(0,48);c.fill();
        c.fillRect(127,20,16,28);c.restore();
      }else lettering({fd3s:'RX-7',fc3s:'mazda',bnr32:'NISSAN'}[id],889,205,204);
      c.fillStyle=id==='gc8'?'#d2b467':'#292c2e';c.beginPath();c.arc(548,336,45,0,tau);c.fill();c.strokeStyle='#969996';c.lineWidth=3;c.stroke();
      c.fillStyle=id==='gc8'?'#a33053':'#e6e5d7';c.font='italic bold 25px Arial';if(id==='fc3s'){
        c.fillStyle='#b03029';c.beginPath();c.arc(548,336,37,0,tau);c.fill();
        c.fillStyle='#dfc69b';
        for(let j=0;j<3;j++){c.beginPath();c.arc(548+Math.sin(j*tau/3)*13,336-Math.cos(j*tau/3)*13,7,0,tau);c.fill();}
      }else c.fillText({fd3s:'R',gc8:'STi',bnr32:'W'}[id],548,336);
      if(id==='gc8'){
        c.fillStyle='#f1f1ec';c.font='italic 900 29px Helvetica, sans-serif';
        lettering('SUBARU  TECNICA',818,300,323);
        lettering('INTERNATIONAL',818,331,312);
        c.font='italic bold 40px Arial';lettering('TYPE   R',762,418,220);
      }
      if(id==='fd3s'){
        c.clearRect(493,282,110,108);
        c.fillStyle='#525b61';c.font='italic 900 25px Arial';c.fillText('RAYS',548,337,83);
        c.font='italic 700 31px Helvetica,Arial';c.lineWidth=2.8;
        for(const [dy,ink] of [[2,'#eaedf2'],[0,'#777e83']]){
          c.fillStyle=ink;lettering('MAZDASPEED',512,456+dy,284);
          c.strokeStyle=ink;c.font='italic 900 44px Arial';
          c.strokeText('MS-02',204,456+dy,272);c.strokeText('MS-02',820,456+dy,272);
          c.font='italic 700 31px Helvetica,Arial';
        }
      }
      c.fillStyle='#161b1e';c.fillRect(0,258,452,142);
      for(const [i,x] of [86,220,358].entries()){
        c.lineWidth=2;for(let j=0;j<=32;j++){const a=(.74+j*.048)*Math.PI, r=i===1?62:53;
          c.strokeStyle=j>26&&i===1?'#ed7855':'#e7decc';c.beginPath();c.moveTo(x+Math.cos(a)*r,327+Math.sin(a)*r);
          c.lineTo(x+Math.cos(a)*(r-(j%4?5:10)),327+Math.sin(a)*(r-(j%4?5:10)));c.stroke();}
        c.strokeStyle='#f08e58';c.lineWidth=3;c.beginPath();c.moveTo(x,327);c.lineTo(x-34,347);c.stroke();
      }
    });
  }
  let optics;
  function sportTire(s){
    const [radius,width,inches]=s.wheel;
    const aspect=Math.round((radius-inches*.0127)*20/width)*5;
    return tireCompound(Math.round(width*1000)+'/'+aspect+' R'+inches,inches===17?64:60);
  }
  // Prism facets inside the round S5 and R32 lamps. The concentric lens
  // and the reflector pattern sit under the outer glass, so a moving sky
  // highlight remains continuous over the stepped optics.
  function roundLampOptics(ring,lit){
    return texture(384,384,(ctx,w)=>{
      const r=w/2;ctx.translate(r,r);
      const grad=ctx.createRadialGradient(0,0,0,0,0,r);
      const tones=lit?(ring?[[0,10],[.33,32],[.41,101],[.52,205],[.76,222],[.9,180],[1,57]]:
        [[0,245],[.26,218],[.62,181],[.89,126],[1,54]]):
        [[0,59],[.14,125],[.31,86],[.40,47],[.46,182],[.52,115],[.72,166],[.84,132],[.92,73],[.98,127],[1,26]];
      for(const [p,c] of tones)grad.addColorStop(p,'rgb('+c+','+c+','+c+')');
      ctx.fillStyle=grad;ctx.fillRect(-r,-r,w,w);
      ctx.save();
      for(let i=0;i<68;i++){
        const a=i*tau/68;ctx.rotate(tau/68);
        const light=Math.cos(a*3+.53)*.36+Math.sin(15*a)*.27+Math.cos(7*a)*.21;
        ctx.fillStyle=(light>0?'rgba(255,255,255,':'rgba(0,0,0,')+Math.abs(light)*(lit?.17:.38)+')';
        ctx.beginPath();ctx.arc(0,0,r*.935,0,.092);ctx.arc(0,0,r*.425,.092,0,true);ctx.fill();
      }
      ctx.restore();
      for(let i=5;i<=31;i++){
        ctx.beginPath();ctx.arc(0,0,r*i/32,0,tau);ctx.strokeStyle='rgba(18,12,7,.37)';ctx.lineWidth=1.3;ctx.stroke();
        ctx.beginPath();ctx.arc(0,0,r*i/32+1.7,0,tau);ctx.strokeStyle='rgba(255,245,236,.22)';ctx.lineWidth=1;ctx.stroke();
      }
      if(!lit){
        const stripe=ctx.createLinearGradient(0,-r,0,r);
        for(const [h,c] of [[0,'#170a0744'],[.105,'#f9fafa5a'],[.21,'#74727110'],[.44,'#110c102e'],
          [.52,'#110c1066'],[.54,'#ffeeed12'],[.84,'#fceada40'],[1,'#16040455']])stripe.addColorStop(h,c);
        ctx.fillStyle=stripe;ctx.fillRect(-r,-r,w,w);
      }
    });
  }

  // The Series 5 tail uses a single, nearly full-width smoked assembly.
  // Its four stop lamps, two reverse lights and reflectors sit at different
  // depths inside the housing. The plate is recessed in the black centre.
  function savannaGarnish(b,c,at,mark){
    const out=[0,0,1];
    for(const k of [-1,1]){
      function band(mat,a,z,lo,hi,d,col,nu=20,nv=3){
        b.patch(mat,nu,nv,(u,v)=>at(k*mix(a,z,u),mix(lo,hi,v),d),out,col);
      }
      band('satin',.219,.939,.489,.688,.008,0x241d22);
      band('satin',.237,.827,.528,.682,.0066,0x581524);
      band('satin',.24,.828,.660,.681,.0055,0x36111b);
      band('satin',.222,.946,.492,.529,.005,0x16171d);
      // Horizontal retroreflectors belong to the passive lower stripe.
      band('markerLens',.476,.798,.498,.518,.003,0xff5057);
      band('satin',.481,.794,.502,.511,.0023,0xd32936);
      band('satin',.378,.466,.532,.678,.005,0x1f1920);
      band('reverseLens',.386,.458,.541,.670,.002,0xd0d5d1);
      band('metal',.391,.453,.596,.602,.001,0x757074);
      for(const x of [.554,.713]){
        const lamp=(u,r,d)=>at(k*x+.076*r*Math.cos(u*tau),.599+.059*r*Math.sin(u*tau),d);
        b.patch('satin',32,1,(u,v)=>lamp(u,1.045-.061*v,.004-.002*v),out,0x431720);
        b.patch('tail',36,5,(u,v)=>lamp(u,v,.002-.0045*(1-v*v)),out,0xffc4c4,
          (u,v)=>[.5+.498*v*Math.cos(u*tau),.5+.498*v*Math.sin(u*tau)]);
      }
      // The indicator follows the round corner inside the same dark panel.
      const corner=(u,v,layer)=>{
        const q=mix(.811,.9945,1-(1-u)**1.9),side=clamp((q-.86)/.14,0,1)**2;
        const bend=Math.sqrt(Math.max(0,1-clamp((q-.890)/.107,0,1)**(2/.34)));
        const p=at(k*q,mix(Math.max(.530,.588-.103*bend**.30),.584+.104*bend**.46,v),-layer*(1-side));
        p[0]+=k*layer*side;return p;
      };
      const outward=u=>[k*u,0,1-u];
      b.patch('satin',36,6,(u,v)=>corner(u,v,.0010),outward,0x211b1c);
      // The outer cell is smoked brown. Only its round bulb chamber glows
      // amber, matched in size to the two stop lamps beside it.
      b.patch('satin',36,6,(u,v)=>corner(.012+.90*u,.035+.930*v,.0018),outward,0x54281b);
      const optic=(u,r,d)=>corner(1-(1-(.43+.345*r*Math.cos(tau*u))*.992)**(1/1.9),
        .471+.357*r*Math.sin(tau*u),d);
      b.patch('satin',32,2,(u,v)=>optic(u,1.07-.17*v,.0033+.0006*v),out,0x33150d);
      b.patch('amber',32,5,(u,v)=>optic(u,.94*v,.0054-.0014*v*v),out,0xffcf86,
        (u,v)=>[.5+.495*v*Math.cos(tau*u),.5+.495*v*Math.sin(tau*u)]);
      for(const y of [.550,.584,.614,.624,.648,.666]){
        band('satin',.238,.380,y,y+.0023,.001,0x280e16,5,1);
        band('satin',.465,.832,y,y+.0023,-.0028,0x501725,10,1);
      }
      band('metal',.243,.817,.608,.6095,-.003,0xb2a5a1,11,1);
      // The end of the black reveal wraps just past the end of the lamp.
      for(const v of [0,1])tube(b,'satin',seq(22,u=>corner(u,v,.003)),.0026,0x271f21,5);
      const surround=[[.220,.489],[.221,.686],[.911,.686],[.975,.662],[.989,.549],[.983,.506],[.947,.490]];
      panel(b,'lampCover',surround,(x,y)=>at(k*x,y,-.0055-.005*Math.sin(Math.PI*(y-.489)/.197)),out,0x37212b);
      band('satin',.209,.234,.491,.689,-.001,0x191b1e,4,3);
      band('satin',.212,.215,.499,.682,-.0046,0x595657,2,2);
    }
    b.patch('satin',14,4,(u,v)=>at((u-.5)*.435,.493+.192*v,.007),out,0x191d21);
    mark('plate',0,.587,.405,.162,.001);
    for(const k of [-1,1]){
      const p=at(k*.165,.645,-.001);
      rod(b,'metal',p,[p[0],p[1],p[2]+.003],.0068,0xa4a39a,10);
    }
  }

  function savannaDeck(b,c){
    const {s,top,h}=c;
    const out=[0,.18,1], blackSeal=0x211e20;
    const third=(u,v,size,d)=>{
      const [x,y]=softRect(u,v,.54);
      return c.face(1,(x-.5)*.230*size,.775+(y-.5)*.035*size,-d);
    };
    b.patch('satin',16,6,(u,v)=>third(u,v,1.025,.003),out,blackSeal);
    b.patch('tail',16,6,(u,v)=>third(u,v,.908,.005),out,0xdc858e);
    const key=c.face(1,0,.724,-.003);
    rod(b,'satin',key,[key[0],key[1],key[2]+.005],.018,blackSeal,20);
    rod(b,'metal',[key[0],key[1],key[2]+.005],[key[0],key[1],key[2]+.007],.009,0x999993,16);
    box(b,'trim',[key[0],key[1],key[2]+.008],[.002,.011,.002],blackSeal);
    // A narrow painted waist moulding with a shadow underneath follows
    // the rear fascia and wraps onto both sides of the bumper.
    for(const [y,r,col] of [[.349,.0015,0x55575a],[.396,.0015,0x55575a],[.459,.0017,0x37393d]]){
      const reach=t=>Math.sin((t-.5)*Math.PI);
      tube(b,'trim',seq(62,t=>{
        const q=reach(t),p=c.face(1,q,y,-.002*(1-q**8));p[0]+=.0022*q**9;return p;
      }),r,col,5);
    }
    for(const k of [-1,1]){
      const corner=top(h.cabin[3]-.134,k*h.rail[3]);
      const cut=seq(20,t=>{
        const q=k*mix(h.rail[3],.92,t);
        return top(mix(h.cabin[3]-.134,c.L,t),q,.0012);
      });
      cut[0]=corner;
      cut.push(...seq(9,t=>c.face(1,k*mix(.92,.941,t),mix(cut[20][1],.683,t),-.0018)).slice(1));
      tube(b,'trim',cut,.00165,0x444244,5);
    }
  }


  function finishes(id,s){
    optics||={head:sealedBeam(),signal:combinationLens(),lit:combinationLens(true),heat:heatedHatch()};
    const rotary=id==='fd3s'||id==='fc3s';
    const lensMap=rotary?(optics.sealed||=reflectorGlass(true)):(optics.prism||=reflectorGlass(false));
    const std=(roughness,metalness,extra={})=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,...extra});
    const coated=(roughness,metalness,extra={})=>new T.MeshPhysicalMaterial({vertexColors:true,roughness,metalness,clearcoat:1,clearcoatRoughness:.068,...extra});
    const lens=(color,emission)=>coated(.16,.14,{color,map:optics.signal,emissive:emission,emissiveMap:optics.lit,emissiveIntensity:.055});
    const m={paint:coated(.235,id==='bnr32'?.34:id==='gc8'?.29:.075,{envMapIntensity:1.08}),trim:std(.68,.035),satin:coated(.27,.16),cloth:std(.94,.01),
      metal:std(.29,.73),rim:std(.30,.65),tire:sportTire(s),glass:laminatedGlass(0x425258,.28),
      sideGlass:laminatedGlass(0x27323a,.48),hatchGlass:laminatedGlass(0x222c32,.60,optics.heat),
      tail:lens(0xe52632,0xff3029),reverseLens:lens(0xf1f4f1,0xffe6c7),markerLens:lens(0xf0f1f0,0xffc891),amber:lens(0xfda038,0xff8c29),
      head:coated(.15,.26,{map:lensMap,emissiveMap:optics.head,emissive:0xffebc7,emissiveIntensity:.07}),
      lampCover:new T.MeshPhysicalMaterial({vertexColors:true,transparent:true,opacity:.17,depthWrite:false,
        roughness:.105,metalness:.04,clearcoat:1,clearcoatRoughness:.045,envMapIntensity:.86}),
      marks:std(.48,.11,{map:markings(id,s),alphaTest:.3,alphaToCoverage:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})};
    // A bright silvered reflector and shadowed bulb cap behind the
    // prismatic glass give the raised sealed beams depth when unlit.
    if(rotary){
      m.head.color.setRGB(1.66,1.71,1.74);
      Object.assign(m.head,{metalness:.49,roughness:.135,envMapIntensity:1.85});
    }
    m.lampCover.envMapIntensity=1.44;
    m.tail.envMapIntensity=1.22;
    if(id==='fd3s'){
      m.stopLamp=m.tail.clone();m.stopLamp.emissiveIntensity=0;
      m.paint.color.setHex(0xfff291);
      m.tail.color.setHex(0xa3121a);m.stopLamp.color.setHex(0xa3121a); // smoked outer cover
      // The gloss belongs to the cover. The fluted cells behind it stay dull,
      // or their ribs comb the sky reflection into white streaks.
      for(const cell of [m.tail,m.stopLamp,m.amber])Object.assign(cell,{roughness:.46,clearcoat:0,envMapIntensity:.42});
      m.hatchGlass.color.setHex(0x22303a);m.sideGlass.opacity=.58;
    }
    if(!rotary){
      m.glass.map=optics.windshield||=TougeCarGeometry.windshieldPrint();
      m.glass.color.setHex(id==='gc8'?0x273637:0x253031);
    }
    if(id==='bnr32'){
      m.paint.color.setHex(0x84858f);
      Object.assign(m.paint,{roughness:.245,metalness:.22,clearcoat:1,clearcoatRoughness:.075,envMapIntensity:1.15});
      m.rim.roughness=.235;
      // Sprayed silver spokes are smooth, without exposed casting grain.
      m.rim.userData.tougeSurface='enamel';
      m.amber.color.setRGB(2.15,.50,.030);
      m.hatchGlass.color.setHex(0x34424a);m.hatchGlass.opacity=.42;
      m.sideGlass.color.setHex(0x283236);m.sideGlass.opacity=.40;
    }
    m.mirrors=TougeCarGeometry.mirrorGlass();
    for(const k of ['paint','satin','metal','rim','glass','sideGlass','hatchGlass','tail','reverseLens','head','lampCover'])m[k].userData.routeReflections=true;
    if(id==='fc3s'||id==='bnr32'){
      m.tail.map=optics.reflector||=roundLampOptics(false,false);
      m.tail.emissiveMap=optics[id]||=roundLampOptics(id==='bnr32',true);
      m.tail.metalness=.22;m.tail.roughness=.125;
    }
    if(id==='fc3s'){
      m.hatchGlass.opacity=.67;m.hatchGlass.color.setHex(0x23333a);
      m.sideGlass.opacity=.47;m.glass.opacity=.335;m.paint.clearcoatRoughness=.079;
      m.rim.color.setRGB(.58,.62,.68);m.rim.roughness=.32;
      m.amber.color.setRGB(3.65,.912,.074);
      m.markerLens.color.setRGB(3.25,3.10,2.85);
      m.markerLens.roughness=.12;
      m.tail.color.setRGB(2.28,.074,.089);m.tail.roughness=.118;
      m.reverseLens.color.setRGB(2.94,2.99,2.85);m.reverseLens.roughness=.128;
    }
    if(id==='gc8'){
      // Sonic Blue Mica, neutral lacquer over the metallic base coat.
      m.paint.color.setRGB(.14,1.02,1.20);
      Object.assign(m.paint,{metalness:.32,roughness:.223,clearcoatRoughness:.091});
      m.rim.color.setRGB(1.48,1.45,1.37);
      m.rim.roughness=.235;
      m.hatchGlass.opacity=.67;
      m.sideGlass.opacity=.44;
      m.glass.opacity=.385;
      m.tail.color.setRGB(2.50,.018,.093);
      m.tail.emissive.setHex(0xff1426);
      m.tail.roughness=.137;
      m.stopLamp=m.tail.clone();m.stopLamp.emissiveIntensity=.022;
      m.reverseLens.color.setRGB(3.9,4.13,4.26);
      m.reverseLens.roughness=.122;
      // Clear multi-reflector lamps. The silvered bowl carries the look,
      // so the cover stays transparent and the optics take dark reflections.
      m.markerLens.color.setRGB(1.22,1.27,1.32);
      m.markerLens.metalness=.58;
      m.head.color.setRGB(.86,.90,.94);
      m.head.metalness=.82;
      m.head.map=null;m.markerLens.map=null;
      // Smooth chrome keeps its own glow, so carry the lamp gain here.
      m.head.userData.tougeSurface='silvered';m.head.emissive.multiplyScalar(1.72);
      // The gold is a smooth sprayed enamel, without exposed casting grain.
      m.rim.userData.tougeSurface='enamel';
      m.head.roughness=.112;
      m.amber.color.setRGB(2.63,.739,.036);
      m.marks.color.setRGB(1.30,1.28,1.27);
    }
    Object.assign(m,TougeRivalCabins[id].finishes(std));
    m.paint.userData.lacquer=true;return m;
  }
  const sideRows=15,flangeRows=3,archGap=.033,treadFraction=.67;
  // Heights of the Impreza's flank samples. Fixed rows sit on the folds of
  // the bumper section, where it meets the wing, between even ones above.
  const impFolds=[.232,.278,.338,.403,.445,.475,.498,.517,.535,.551,.566,.577,.588,.602,.622];
  function impLevels(c,z){
    const low=c.sillAt(z),high=c.top(z,1)[1];
    return [...impFolds,...seq(14,v=>mix(low,high,1-(1-v)**1.82))].sort((a,b)=>a-b);
  }
  // The GT-R's shoulder press has a 30 mm radius. Keep its rows level below
  // the wing crown, also over the arches, and spread the rest to the sill.
  const skylineRows=(floor,edge)=>[...seq(9,u=>mix(floor,edge-.102,1-(1-u)**1.25)),
    ...seq(15,u=>edge-.102*(1-u)**1.5).slice(1)];
  // The FC's box flare likewise wants level rows, which the arch interrupts.
  const savannaLevel=u=>.62*u+.38*(1-(1-u)**2.6);
  // Heights of one flank column, from its floor to the wing crown. The bumper
  // corners use the same rows, so the two skins meet vertex to vertex.
  function flankRows(c,z,low,high,sill=low){
    if(c.id==='gc8')return impLevels(c,z);
    if(c.id==='bnr32')return skylineRows(low,high);
    if(c.id==='fc3s')return seq(30,u=>u?mix(sill,high,savannaLevel(u)):low);
    return seq(c.rows,u=>c.row(low,high,u));
  }
  // Bonnet columns: finer for the pressed lids, and bunched towards the FC's
  // rounded outer corners.
  const even=u=>2*u-1,bunched=u=>{const x=2*u-1;return mix(x,Math.sin(x*Math.PI/2),.72);};
  const hoodColumns=(id,dir)=>id==='fc3s'?[44,bunched]:[dir<0?{gc8:68,bnr32:64}[id]||34:34,even];
  function shell(b,c){
    const {s,h,L,top,side,belt}=c;
    const f=h.cabin[0],r=h.cabin[3], axles=[s.frontZ,s.frontZ+s.wheelbase],radius=s.wheel[0],arch=radius+archGap;
    // Sweep over the tire, then continue both jambs down to the rocker.
    // Every face, lip and liner uses the same curve in axle coordinates.
    const steps=42,jamb=3,segments=steps+2*jamb;
    function opening(a,i,offset=0){
      const u=clamp((i-jamb)/steps,0,1),angle=Math.PI*u;
      const drop=Math.max(jamb-i,i-jamb-steps,0)/jamb;
      const z=a-(arch+offset+.013*drop)*Math.cos(angle);
      const y=mix(radius+(arch+offset)*Math.sin(angle),c.sillAt(z),drop);
      return [c.sideStation(z,y),y];
    }
    const cutout=axles.map(a=>seq(segments,t=>opening(a,Math.round(t*segments))));
    function bottom(z){
      for(const arc of cutout){
        if(z<arc[0][0]||z>arc.at(-1)[0])continue;
        for(let i=1;i<arc.length;i++)if(z<=arc[i][0]){
          const [a,ha]=arc[i-1],[e,he]=arc[i];return mix(ha,he,(z-a)/(e-a));
        }
      }
      return c.sillAt(z);
    }
    // The open wheel wells have both a rolled lip and a dark return behind it.
    for(const k of [-1,1]){
      const outward=[k,0,0], points=[-L,L,...cutout.flatMap(arc=>arc.map(p=>p[0]))];
      for(const [axle,a] of axles.entries()){
        const inside=k*(s.track[axle]/2-s.wheel[1]/2-.052);
        const lining=u=>side(k,...cutout[axle][Math.round(segments*u)]);
        const inward=u=>[0,-Math.sin(Math.PI*u),Math.cos(Math.PI*u)];
        b.patch('trim',segments,1,(u,v)=>{
          const p=lining(u);p[0]=mix(p[0],inside,v);return p;
        },inward,0x202328);
        b.patch('trim',segments,1,(u,v)=>{
          const p=lining(u);return [inside,mix(c.sillAt(a),p[1],v),mix(a,p[2],v)];
        },outward,0x202328);
        const roll=c.id==='fd3s'?.017:c.id==='gc8'?.026:.022;
        b.patch('paint',segments,3,(u,v)=>{
          const i=Math.round(u*segments),[z,y]=opening(a,i,roll*v);
          return side(k,z,y,.001+(h.archLip-.001)*Math.sin(Math.PI*v));
        },outward,s.paint);
      }
      for(let i=0;i<=76;i++)points.push(mix(-L,L,i/76));
      // The FD's nose tapers so quickly in plan that stations along the front
      // of its arch double back on themselves. One panel laid in rows from the
      // bumper joint to the arch covers that area in place of upright columns.
      const split=c.id==='fd3s'?18:0,nose=split?[cutout[0][0][0]-.004,cutout[0][split][0]]:[0,0];
      const spanned=z=>z>nose[0]&&z<nose[1];
      if(split){
        points.splice(0,points.length,...points.filter(z=>!spanned(z)),...seq(14,u=>mix(...nose,u)));
        points.push(...seq(10,u=>mix(-.94,-.78,u)));
      }
      // Follow the narrow rolled bead around both Subaru wheel openings.
      if(c.id==='gc8')for(const a of axles)for(let i=-22;i<=22;i++)points.push(clamp(a+.029*i,-L,L));
      const cuts=[...new Set(points)].sort((a,b)=>a-b);
      const nu=cuts.length-1,station=u=>cuts[Math.round(u*nu)];
      const floor=cuts.map(bottom),edge=cuts.map(z=>top(z,1)[1]);
      const gtr=c.id==='bnr32',paint=b.buffer('paint');
      // Level rows keep neighbouring samples at one height beside an arch.
      // Rows that start at each column's own floor shear and ripple there.
      const levels=cuts.map((z,i)=>flankRows(c,z,floor[i],edge[i],c.sillAt(z)).map(y=>Math.max(floor[i],y)));
      const nv=levels[0].length-1;
      const flank=(from,to,rows,at)=>{
      const count=to-from,first=paint.p.length;
      b.patch('paint',count,rows,(u,v)=>side(k,...at(from+Math.round(u*count),Math.round(v*rows))),
        (u,v)=>[k,2*T.MathUtils.smoothstep(v,.66,1),Math.sign(cuts[from+Math.round(u*count)])*.22],s.paint);
      // Sampling tangents on the full stamping keeps the shoulder highlight
      // level across each wheel cut, even at the near-vertical ends.
      const along=new T.Vector3(),rise=new T.Vector3(),n=new T.Vector3();
      for(let i=0;i<=count;i++)for(let j=0;j<=rows;j++){
          const z=at(from+i,j)[0],lo=Math.max(-L,z-.002),hi=Math.min(L,z+.002),rim=top(z,1)[1];
          const before=top(lo,1)[1]-rim,after=top(hi,1)[1]-rim;
          const p=first+(i+j*(count+1))*3,y=paint.p[p+1];
          along.fromArray(side(k,hi,y+after)).sub(n.fromArray(side(k,lo,y+before)));
          rise.fromArray(side(k,z,Math.min(rim,y+.0008))).sub(n.fromArray(side(k,z,y-.0008)));
          n.crossVectors(rise,along).normalize().multiplyScalar(k).toArray(paint.n,p);
      }
      };
      const column=(i,j)=>[cuts[i],levels[i][j]];
      if(split){
        const a=cuts.indexOf(nose[0]),e=cuts.indexOf(nose[1]),arc=cutout[0];
        const right=[...arc.slice(0,split),...seq(nv,v=>[nose[1],c.row(floor[e],edge[e],v)])];
        const last=right.length-1,base=right[0][1],rise=edge[e]-base;
        flank(0,a,nv,column);flank(e,nu,nv,column);
        flank(a,e,last,(i,j)=>{
          const t=(i-a)/(e-a),[z,y]=right[j],foot=c.sillAt(nose[0]),w=(y-base)/rise;
          const level=mix(mix(foot,edge[a],w),y,t);
          // Lap the neighbours slightly, since their rows differ.
          const lap=i===a?-.003:i===e&&j>split?.003:0;
          return [mix(nose[0],z,t)+lap,j===last?top(cuts[i]+lap,1)[1]:level];
        });
      }else flank(0,nu,nv,column);
      b.patch('paint',nu,flangeRows,(u,v)=>{
        const z=station(u);return top(z,k*mix(belt(z),1,v));
      },up,s.paint);
      // The wing flange and the lids use different stations. A lap beneath
      // the joint keeps daylight out of it.
      if(gtr)b.patch('paint',nu,1,(u,v)=>{
        const z=station(u);return top(z,k*(belt(z)+.012*(2*v-1)),-.0012);
      },up,s.paint);
      // The lower pressed flange is tucked on the Mazdas. Both AWD cars
      // have a pronounced molded step between the lower wheel returns.
      const start=axles[0]+arch+.013,end=axles[1]-arch-.013;
      const profile={
        fd3s:[[.098,0],[.082,.0015],[.066,.0065],[.049,.016],[.034,.028],[.022,.0365],[.012,.040],[.002,.039],[-.004,.030]],
        fc3s:[[.090,0],[.074,.005],[.042,.024],[.032,.029],[.008,.029],[0,.018]],
        gc8:[[.121,0],[.102,.005],[.072,.026],[.055,.046],[.042,.055],[.023,.060],[.010,.058],[.002,.049],[-.003,.039]],
        bnr32:[[.090,0],[.085,.010],[.074,.019],[.040,.026],[.012,.029],[0,.021]]
      }[c.id];
      const rocker=(u,v)=>{
        const [y,x]=profile[Math.round(v*(profile.length-1))];
        const z=mix(start,end,u),flare=Math.min(1,Math.abs(u-.5)*2)**6;
        if(c.id==='fd3s'){
          const rise=.062*T.MathUtils.smoothstep(u,.48,1)+.016*(1-T.MathUtils.smoothstep(u,0,.145));
          return side(k,z,h.sill+y+rise*Math.max(0,y/.098)**1.36,.001+x*(1+.21*flare*(1-1.9*T.MathUtils.smoothstep(u,.72,1))));
        }
        return side(k,z,h.sill+y,.001+x*(1+.25*flare));
      };
      b.patch('paint',34,profile.length-1,rocker,outward,s.paint);
      if(c.id==='gc8'){
        b.patch('satin',26,1,(u,v)=>{
          const p=rocker(u,.125);p[0]+=k*.001;p[1]+=.002*v;return p;
        },outward,0x293f5d);
      }
      for(const u of [0,1])b.patch('paint',profile.length-1,1,(v,t)=>{
        const p=rocker(u,v);p[0]-=k*t*.085;return p;
      },[0,0,2*u-1],s.paint);
      b.patch('trim',34,1,(u,v)=>{
        const p=rocker(u,1);p[0]-=k*.21*v;return p;
      },[0,-1,0],black);
    }
    for(const [dir,cabinZ] of [[-1,f],[1,r]]){
      const [columns,across]=hoodColumns(c.id,dir);
      b.patch('paint',columns,dir<0?28:26,(u,v)=>{
        const q=across(u), seamZ=cabinZ+(dir<0?.120:-.134)*q*q,z=mix(dir*L,seamZ,v);
        // Lap the FC's bonnet a few millimetres under the wing flange. Their
        // rows differ, and an exact butt joint sparkles along the seam.
        return top(z,q*belt(z)*(c.id==='fc3s'&&v>0&&Math.abs(q)===1?1.008:1));
      },up,s.paint);
    }
    // Preserve the original underside height, clear of the fitted footwells.
    box(b,'trim',[0,.195,0],[s.width*.67,.020,s.length*.74],0x232529);
    for(const a of axles)box(b,'trim',[0,radius,a],[s.width*.67,.25,.52],0x27292a);
  }
  function fdWindscreen(b,c){
    const {roof,s}=c,front=[0,1,-1];
    // Round the bonding flange and taper the black frit along each side.
    // The greater depth at the heel conceals the lower wiper pivots.
    const borders=[[1,0,1],[.956,0,.995],[.925,.061,.952]];
    function surface(u,v,edge){
      const n=-Math.cos(Math.PI*u),x=Math.abs(n),[width,sill,brow]=borders[edge];
      const corner=Math.max(0,(x-.87)/.13),round=1-Math.sqrt(1-corner**2);
      const from=sill+edge*.018*round,to=brow-(edge?.071:0)*round;
      return roof(mix(from,to,v),width*n);
    }
    b.patch('glass',42,19,(u,v)=>surface(u,v,2),front,white);
    for(const [n,edge] of [[42,t=>[t,0]],[19,t=>[1,t]],[42,t=>[1-t,1]],[19,t=>[0,1-t]]]){
      for(const j of [0,1]){
        b.windowFrame(j?'satin':'paint',n,2,(t,v)=>{
          const [u,w]=edge(t);return between(surface(u,w,j),surface(u,w,j+1),v);
        },front,j?0x191d20:s.paint);
      }
    }
    // The articulated arms park below the swept area of the glass.
    const lift=(p,q,d)=>{
      const a=roof(p,q);a[1]+=.87*d;a[2]-=.48*d;return a;
    };
    for(const [start,end,pivot,rise] of [[.816,-.007,.781,.010],[-.033,-.849,-.056,0]]){
      const at=(t,h)=>{
        const q=mix(start,end,t);
        return lift(.067+.037*t-.016*q*q+rise,q,h);
      };
      const foot=d=>lift(.028,pivot,d);
      rod(b,'satin',foot(.001),foot(.017),.013,black,10);
      rod(b,'metal',foot(.017),foot(.020),.007,0x606368,8);
      tube(b,'trim',seq(14,u=>at(u,.0036)),.0043,0x1b1d1d,5);
      tube(b,'satin',seq(10,u=>at(.085+.830*u,.009+.006*Math.sin(u*Math.PI))),.0038,0x282a2b,5);
      for(const t of [.196,.400,.605,.798])rod(b,'satin',at(t,.005),at(t,.013),.0034,black,5);
      tube(b,'satin',[foot(.015),lift(.048,mix(pivot,end,.220),.020),at(.463,.023),at(.540,.016)],.0057,0x26292a,6);
      rod(b,'satin',at(.444,.016),at(.548,.016),.009,0x25292a,7);
    }
    for(const k of [-1,1]){
      const a=c.top(-.913,k*.381,-.002);
      rod(b,'satin',a,[a[0],a[1]+.009,a[2]],.010,0x28292a,8,.007);
    }
  }

  function fdDoorGlass(b,c,k){
    const {sidePane,s}=c,out=[k,0,0];
    // Parametrise the whole hardtop opening, including the curved trim
    // that carries the concealed pull. Each layer reuses the same rim.
    function contour(u,v,inner){
      const a=.303+.011*(1-v)**2+.077*v**3+.030*inner;
      const crescent=.116*(1-T.MathUtils.smoothstep(v,0,.652));
      const b=1.592+.289*Math.sqrt(v*(1-v))+.103*v+.101*v*v*(1-v)-inner*(.017+crescent);
      const p=mix(a,b,u);
      const low=.011+.030*inner;
      const high=.963-.056*inner-(.094+.041*inner)*Math.max(0,1-p)**2;
      return [p,mix(low,high,v)];
    }
    const onDoor=(p,v,h)=>{
      const point=sidePane(k,p,v);point[0]+=h*k;return point;
    };
    const curve=v=>.5-.5*Math.cos(v*Math.PI);
    const rim=(u,v,j)=>onDoor(...contour(u,curve(v),[0,0,.127,1][j]),[0,.0008,.0024,-.0016][j]);
    b.patch('sideGlass',36,18,(u,v)=>rim(u,v,3),out,white);
    for(const [n,m,edge] of [[36,2,t=>[t,0]],[18,8,t=>[1,t]],[36,2,t=>[1-t,1]],[18,5,t=>[0,1-t]]]){
      // Interpolate on the door skin to keep both end pillars convex.
      b.windowFrame('paint',n,m,(u,w)=>{
        const [a,v]=edge(u),t=curve(v),p=between([2*a,t],contour(a,t,0),w);
        return onDoor(...p,.0008*w);
      },out,s.paint);
      b.windowFrame('trim',n,1,(u,w)=>rim(...edge(u),1+w),out,0x191c1f);
      b.windowFrame('satin',n,2,(u,w)=>{
        const [a,v]=edge(u),t=curve(v);
        return onDoor(...contour(a,t,mix(.127,1,w)),mix(.0024,-.0016,w));
      },out,0x24272a);
    }
    // Recessed finger bowl, hinged lever and cylindrical door lock.
    const pull=(a,t,h)=>{
      const [p,v]=between(contour(1,t,1),contour(1,t,.13),a);
      return onDoor(p,v,h);
    };
    const cover=(u,v,lift)=>{
      const [a,t]=softRect(u,v,.89);
      return pull(.118+.771*a,.061+.167*t,lift);
    };
    b.patch('trim',12,6,(u,v)=>cover(u,v,.0035),out,0x111316);
    b.patch('satin',12,5,(u,v)=>cover(.081+.833*u,.19+.62*v,.004+.006*Math.sin(v*Math.PI)),out,0x35373a);
    const lock=pull(.578,.327,.003);
    rod(b,'trim',lock,[lock[0]+.003*k,lock[1],lock[2]],.012,0x17191c,12);
    rod(b,'metal',[lock[0]+.003*k,lock[1],lock[2]],[lock[0]+.004*k,lock[1],lock[2]],.0088,0x9a9a91,12);
    const z=sidePane(k,c.h.post[0],0),a=rim(1,.200,1);
    tube(b,'trim',[z,between(z,a,.40),a],.0023,0x393831,6);
  }

  function fdLiftback(b,c){
    // The launch brochure's rear studio photograph shows one tempered pane
    // wrapping to the belt behind both doors. Its sides are part of the hatch.
    const {roof,sidePane,top,h,s}=c,edge=.78;
    function surface(q,t){
      const k=Math.sign(q)||1,n=Math.abs(q),p=2+t;
      // Close out the side return progressively towards the deck. The
      // bottom row is a full-width arc rather than a pair of pinched fans.
      const fold=T.MathUtils.smoothstep(t,.669,1);
      const turn=mix(edge,1,fold),roll=T.MathUtils.smoothstep(t,0,.074)*(1-fold);
      const from=turn-.17*roll,to=turn+.15*roll;
      const upper=a=>roof(p,k*a/turn),flank=a=>sidePane(k,p,(1-a)/(1-turn));
      if(n<=from)return upper(n);
      if(n>=to)return flank(n);
      // Match the tangents of the crown and the turned-down side so an
      // environment reflection can travel across either side of the glass.
      const step=Math.min(.001,(1-to)*.25);
      const a=upper(from),b=flank(to),da=upper(from-step),db=flank(to+step);
      const v=(n-from)/(to-from),span=(to-from)/step;
      return a.map((x,i)=>mix(x,b[i],v*v*(3-2*v))+
        span*v*(1-v)*((x-da[i])*(1-v)-(db[i]-b[i])*v));
    }
    // One UV field carries the heater lines across the return. The ceramic
    // border rounds the four corners inside a narrow painted bonding flange.
    const body=[1,0,1,0],bond=[.980,.024,.983,1],clear=[.955,.057,.939,1.08];
    function opening([width,header,sill,radius],u,v){
      const s=-Math.cos(Math.PI*u),n=Math.abs(s);
      // The outer seal shares every sample along both mating edges. A
      // uniform hatch grid would bridge the bend at the end of the roof
      // instead of following it, leaving daylight above each C pillar.
      if(width===1&&v===0){
        // Each half has 16 roof segments (bisect the six outermost)
        // and 18 cosine-spaced samples matching the back of fdDoorGlass.
        const i=Math.abs(80*u-40);
        const cap=i<=10?i:10+(i-10)*.5;
        const flank=.5-.5*Math.cos(Math.PI*(i-22)/18);
        return [Math.sign(s)*(i<=22?edge*cap/16:mix(edge,1,flank)),0];
      }
      const q=s*width,corner=clamp((n-.76)/.24,0,1),arc=1-Math.sqrt(1-corner*corner);
      const hingeTurn=.046*Math.exp(-(((n-.765)/.161)**2));
      const from=header+radius*(.018*n*n+hingeTurn+.177*arc);
      const to=sill-radius*(.009*n*n+.051*arc);
      return [q,mix(from,to,v)];
    }
    b.patch('hatchGlass',80,24,(u,v)=>surface(...opening(clear,u,v)),
      u=>[(-Math.cos(Math.PI*u))**5,1,.55],white,(u,v)=>[(1-Math.cos(Math.PI*u))*.5,v]);
    for(const [outside,inside,material,color] of [[body,bond,'paint',s.paint],[bond,clear,'satin',0x25292a]]){
      for(const [steps,edgeUV] of [[80,t=>[t,0]],[24,t=>[1,t]],[80,t=>[1-t,1]],[24,t=>[0,1-t]]]){
        b.windowFrame(material,steps,3,(u,v)=>{
          const uv=edgeUV(u);
          return surface(...between(opening(outside,...uv),opening(inside,...uv),v));
        },u=>[(-Math.cos(Math.PI*edgeUV(u)[0]))**5,1,.55],color);
      }
    }
    // Body joint inset from the outer perimeter to round both hinge turns.
    // Pick up the same gap on the curved deck and lose it in the tail lens.
    const gap=[.996,.006,.990,.89];
    for(const k of [-1,1]){
      const upEdge=seq(48,u=>surface(...opening(gap,.5+.5*k*u,0)));
      const downEdge=seq(18,t=>surface(...opening(gap,k>0?1:0,t)));
      const points=upEdge.concat(downEdge.slice(1));
      const start=h.cabin[3]-.134;
      for(let i=1;i<=20;i++){
        const v=i/20,z=mix(start,c.L,v);
        points.push(top(z,k*mix(c.belt(start),.936,v*v*(3-2*v))));
      }
      // Drop straight over the rolled edge into the top of the lens frame.
      const edge=points.at(-1),lens=c.face(1,k*.920,.777);
      points.push(...seq(6,t=>{const p=between(edge,lens,t);p[1]+=.004*Math.sin(Math.PI*t);return p;}).slice(1));
      for(const p of points)p[1]+=.0012;
      tube(b,'trim',points,.0017,0x3f3e34,6);
    }
    // Stamped folding arm with a sprung bridge following the compound bow.
    const foot=d=>top(h.cabin[3]+.020,-.326,d);
    const blade=(v,h)=>{
      const a=roof(2.890-.543*v,(-.350-.246*v)/edge);
      a[0]-=.26*h;a[1]+=.86*h;a[2]+=.41*h;return a;
    };
    rod(b,'satin',foot(.0006),foot(.010),.021,0x212323,12,.017);
    rod(b,'satin',foot(.009),foot(.028),.0135,black,12,.010);
    tube(b,'satin',[foot(.020),blade(.018,.031),blade(.275,.026),blade(.52,.020)],.007,0x34383a,7);
    tube(b,'trim',seq(18,v=>blade(v,.004)),.005,0x1b1e1f,6);
    tube(b,'satin',seq(14,v=>blade(.084+.832*v,.008+.008*Math.sin(Math.PI*v))),.004,0x2f3233,6);
    rod(b,'satin',blade(.452,.016),blade(.558,.016),.009,black,7);
    // Washer in the header, and the collapsed aerial on the right quarter.
    const jet=roof(1.973,0),base=top(2.038,.989,-.002);
    rod(b,'trim',jet,[0,jet[1]+.011,jet[2]],.0115,black,10,.007);
    const mast=h=>[base[0],base[1]+h,base[2]];
    rod(b,'trim',mast(0),mast(.012),.020,black,12,.014);
    rod(b,'metal',mast(.012),mast(.016),.013,0x888783,12);
    rod(b,'trim',mast(.016),mast(.024),.007,black,10);

  }
  // The top of the pillar and the hatch must end at the same roof station.
  function fcJamb(h,v){
    // A near-straight diagonal rising out of the hatch rail, with just
    // a short return radius at the lower corner of the wrapped glass.
    const end=h.post[0]+h.postWidth[0];
    const reach=end-2;
    // The available height under the hatch shortens as the edge runs
    // rearward. Compensate for it to keep the pillar nearly straight.
    return 2+reach*(1-v)/(1-reach*v)+.026*(1-v)**7-.011*v*(1-v);
  }
  // The FC's entire liftback is one piece of bent glass. Its wings reach
  // the beltline behind the painted pillars and carry the same heater grid.
  function fcLiftback(b,c) {
    const {h,s,roof,sidePane}=c,turn=.72;
    function flank(k,n,t) {
      if(n<=turn)return roof(2+t,k*n/turn);
      const v=(1-n)/(1-turn);
      const jamb=fcJamb(h,v);
      return sidePane(k,mix(jamb,3,t),v);
    }
    function pane(q,t) {
      const n=Math.abs(q),k=q<0?-1:1;
      const roll=.20*T.MathUtils.smoothstep(t,0,.18)*(1-T.MathUtils.smoothstep(t,.90,1));
      if(Math.abs(n-turn)>=roll)return flank(k,n,t);
      // A tangent-matched bend joins the broad backlight to its turned-down
      // side. The front frame and the lower bonded edge keep their hard points.
      const lo=turn-roll,hi=turn+roll,u=(n-lo)/(hi-lo),delta=.001;
      const a=flank(k,lo,t),ap=flank(k,lo-delta,t),z=flank(k,hi,t),zp=flank(k,hi+delta,t);
      return a.map((v,i)=>mix(v,z[i],u*u*(3-2*u))
        +2*roll/delta*u*(1-u)*((v-ap[i])*(1-u)-(zp[i]-z[i])*u));
    }
    // Away from both hard ends the pane is one blown sheet. A single sweep
    // from the flat backlight to the pillar edge keeps its reflection whole.
    function sheet(q,t){
      const raw=pane(q,t),n=Math.abs(q),from=.46;
      const hold=.8*T.MathUtils.smoothstep(t,.02,.36)*(1-T.MathUtils.smoothstep(t,.42,.92));
      if(n<=from||!hold)return raw;
      const k=q<0?-1:1,u=(n-from)/(1-from),a=flank(k,from,t),z=flank(k,1,t);
      const a1=flank(k,from-.01,t),z1=flank(k,.86,t),far=Math.hypot(...a.map((v,i)=>z[i]-v));
      const la=Math.hypot(...a.map((v,i)=>v-a1[i])),lz=Math.hypot(...z.map((v,i)=>v-z1[i]));
      const arc=a.map((v,i)=>mix(v,z[i],u*u*(3-2*u))
        +far*u*(1-u)*((v-a1[i])/la*(1-u)-(z[i]-z1[i])/lz*u));
      return between(raw,arc,hold);
    }
    function bonded(q,t,inset) {
      // The clear pane has a hand-sized radius at each corner, leaving a
      // broad painted hatch frame between the glass and the rear pillar.
      const [a,w]=paneRadius((q+1)/2,t,(t>.5?.23:.075)*inset,(t>.5?.40:.36)*inset);
      const p=sheet((2*a-1)*(1-.082*inset),mix(inset*(.030+.048*Math.exp(-(((Math.abs(q)-.72)/.085)**2))),1-inset*.040,w));
      p[1]-=.0015*inset;p[0]-=.0008*q*inset;
      return p;
    }
    // Match the front boundary of the bonded flange to the four
    // bands on the side post. Keep the clear glass uniformly sampled.
    const across=96,along=26;
    function frontEdge(x){
      const i=Math.abs(x)*across/2;
      if(i<=32)return x*turn*across/64;
      const j=i-32,levels=[1,.963,.925,.045,0],band=Math.min(3,Math.floor(j/4));
      const v=mix(levels[band],levels[band+1],j/4-band);
      return Math.sign(x)*(1-v*(1-turn));
    }
    const outward=u=>[2*u-1,1,.55];
    b.patch('hatchGlass',across,along,(u,v)=>bonded(2*u-1,v,1),outward,white,
      (u,v)=>[u,1-v]);
    const perimeter=[[across,u=>[2*u-1,0]],[along,u=>[1,u]],
      [across,u=>[1-2*u,1]],[along,u=>[-1,1-u]]];
    for(const [count,path] of perimeter) {
      for(const [from,to,finish,color] of [[0,.62,'paint',s.paint],[.62,1,'trim',seal]]){
        b.windowFrame(finish,count,3,(u,v)=>{
          const [x,t]=path(u),inset=mix(from,to,v);
          const q=t===0?mix(frontEdge(x),x,inset):x;
          return bonded(q,t,inset);
        },u=>[path(u)[0],1,.55],color);
      }
    }
    // The opening line of the hatch runs over the roof and down both pillars.
    const gap=(q,t)=>{const p=bonded(q,t,.10);p[1]+=.0012;p[0]+=.0010*q;return p;};
    tube(b,'trim',[...seq(22,u=>gap(-1,1-u)),...seq(48,u=>gap(2*u-1,0)).slice(1),
      ...seq(22,u=>gap(1,u)).slice(1)],.0023,0x3a3c40,5);
  }
  // The two Japanese coupes use separate moving and fixed side lights.
  // Form each aperture from the same perimeter at the bare stamping, the
  // outer moulding and the inset glass. Concentrate samples in the bends.
  const paneEdge=t=>t-.126*Math.sin(t*tau);
  function framedPane(b,mat,face,nu,nv,point,profiles){
    const ease=paneEdge;
    b.patch(mat,nu,nv,(u,v)=>point(ease(u),ease(v),1,0),face,white,
      (u,v)=>[ease(u),ease(v)]);
    for(const [i,edge] of [u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]].entries()){
      for(const [from,to,finish,col,depth] of profiles(i)){
        b.windowFrame(finish,i%2?nv:nu,depth?3:mat==='sideGlass'?1:3,(t,v)=>{
          const [x,y]=edge(ease(t));
          return point(x,y,mix(from,to,v),depth*Math.sin(Math.PI*v),finish);
        },face,col);
      }
    }
  }
  function paneRadius(u,v,rx,ry){
    const x=u<.5?u:1-u,y=v<.5?v:1-v;
    if(x>=rx||y>=ry)return [u,v];
    const a=1-x/rx,b=1-y/ry,f=Math.max(a,b)/Math.hypot(a,b);
    return [u+(u<.5?1:-1)*rx*a*(1-f),v+(v<.5?1:-1)*ry*b*(1-f)];
  }
  function touringRoof(b,c){
    const {roof,s,h,top}=c,sub=c.id==='gc8';
    const paint=b.buffer('paint'),first=paint.n.length,n=[];
    const along=new T.Vector3(),across=new T.Vector3(),p0=new T.Vector3();
    const skin=(p,q,lip,mat)=>{
      const a=roof(p,q);
      if(mat==='paint'){
        // A screen and a roof skin have very different tessellation.
        // Sample the continuous stamping across each painted join to
        // keep the long reflected highlights moving over it as one.
        along.fromArray(roof(p+.001,q)).sub(p0.fromArray(roof(p-.001,q)));
        across.fromArray(roof(p,q+.001)).sub(p0.fromArray(roof(p,q-.001)));
        along.cross(across).normalize();
        n.push(along.x,along.y,along.z);
      }
      a[1]+=lip;a[2]+=p<1?-.64*lip:.58*lip;return a;
    };
    const front=(u,v,r,lip,mat)=>{
      const [a,t]=paneRadius(u,v,r*(v>.5?.048:.035),r*(v>.5?.079:.053));
      const q=(2*a-1)*(1-r*((sub?.099:.093)-.012*t));
      return skin(mix(.053*r,1-.057*r,t),q,lip-.002*r,mat);
    };
    const back=(u,v,r,lip,mat)=>{
      const [a,t]=paneRadius(u,v,.052*r,r*(v>.5?.059:.074));
      const q=(2*a-1)*(1-r*(sub?.063+.005*t:.068-.014*t));
      return skin(2+mix(r*(sub?.032:.043),1-.036*r,t),q,lip-.0023*r,mat);
    };
    framedPane(b,'glass',[0,1,-1],38,17,front,()=>[
      [0,.64,'paint',s.paint,0],
      [.64,1,'satin',0x1c2023,.0029]
    ]);
    framedPane(b,'hatchGlass',[0,1,1],38,17,back,()=>[
      [0,.64,'paint',s.paint,0],[.64,1,'satin',seal,.0025]
    ]);
    b.patch('paint',38,18,(u,v)=>skin(1+v,paneEdge(u)*2-1,0,'paint'),up,s.paint);
    for(let i=0;i<n.length;i++)paint.n[first+i]=n[i];
    // The blade pivots sit on the lower rubber, above a recessed cowl
    // grille following the back edge of the bonnet.
    const sill=(q,t,rise=0)=>top(h.cabin[0]+.120*q*q-.049*t,h.rail[0]*q,rise);
    // Turn the scuttle up to the glass. Stop short of both pillars to
    // leave a body-colour landing at the ends of the bonnet shut line.
    b.patch('trim',38,5,(u,v)=>{
      const q=(2*paneEdge(u)-1)*.908;
      const end=1-.93*q**16;
      if(v<.4){
        const p=roof(.036*(1-v/.4)*end,q);
        p[1]+=.0018;return p;
      }
      return sill(q,(v-.4)/.6*end,.0018+.001*Math.sin(Math.PI*v));
    },up,0x24272b);
    for(const k of [-1,1]){
      tube(b,'satin',seq(26,t=>{
        const p=roof(.968+1.064*t,k*(sub?.919:.934));
        p[1]+=.0003-.0046*(2*t-1)**20;return p;
      }),sub?.0055:.0046,0x222429,6);
      for(let i=0;i<19;i++){
        const x=k*(.165+i*.022);
        b.patch('trim',1,1,(u,v)=>sill(x+.012*u,.22+.55*v,.0032),up,0x0f1215);
      }
    }
  }
  function touringWindows(b,c,k){
    const {sidePane,h,s}=c,sub=c.id==='gc8',out=[k,0,0];
    const front=t=>.139+.020*(1-t);
    const post=t=>mix(...h.post,t),end=t=>post(t)+mix(...h.postWidth,t);
    // The GC8 glass stands upright at the foot of the rear pillar.
    // On the Skyline the rear edge is a much straighter diagonal.
    const lower=c.roof(h.quarter[0],1)[2],upper=c.roof(h.quarter[1],1)[2];
    const a=c.roof(1,1)[2],m=c.roof(2,1)[2],d=c.roof(3,1)[2];
    const quarter=t=>{
      const f=sub?interpolate([[0,.018],[.135,0],[.397,.031],[.612,.132],
        [.787,.340],[.91,.573],[.974,.794],[1,1]],t,1):t*.575/(1-.425*t);
      const z=mix(lower,upper,f);
      return z<m?1+(z-a)/(m-a):2+(z-m)/(d-m);
    };
    // Roll the padded header around the inside of the door aperture.
    // Close the join between the roof pressing and the side rail on
    // the way down to the parcel shelf.
    b.patch('cloth',45,2,(u,v)=>{
      const p=.083+2.917*u;
      const a=c.roof(p,k*.961),d=sidePane(k,p,.931);
      const t=between(a,d,v);
      t[0]-=k*.006;t[1]-=.008;return t;
    },[-k,-1,-.35],sub?0x50545a:0x42464a);
    for(const [start,finish,mat,n] of [[()=>0,front,'paint',4],[post,end,'satin',3],[quarter,()=>3,'paint',11]]){
      const pillar=(u,t)=>{const v=paneEdge(t);return sidePane(k,mix(start(v),finish(v),u),v);};
      if(mat==='paint')b.windowFrame(mat,n,14,pillar,out,s.paint);
      else{
        const band=(start,rows,mat,col)=>b.windowFrame(mat,n,rows,(u,v)=>pillar(u,(start+rows*v)/14),out,col);
        band(0,12,'satin',0x202327);
        band(12,2,'paint',s.paint);
      }
      if(mat==='satin')tube(b,'trim',seq(16,v=>{
        const p=pillar(.37,11.8*v/14);p[0]+=k*.0013;return p;
      }),.0018,0x111315,5);
    }
    for(const [rear,start,finish] of [[false,front,post],[true,end,quarter]]){
      const window=(u,v,r,lip)=>{
        const turn=rear&&u>.50&&sub;
        const [a,t]=paneRadius(u,v,r*(turn?.125:rear?.064:.028),r*(turn?.168:.077));
        const p=mix(start(t),finish(t),a);
        const base=sidePane(k,p,0),cap=c.roof(p,k);
        const gap=Math.max(.10,cap[1]-base[1]);
        const height=mix(.016*r/gap,1-(sub?.030:.039)*r/gap,t);
        const dh=r*(rear?.014:.012);
        const endV=rear?mix(height,t,sub?.69:.40):height;
        const q=mix(start(height)+dh,finish(endV)-dh,a);
        const pos=sidePane(k,q,height);
        pos[0]+=k*(lip-.0018*r);return pos;
      };
      framedPane(b,'sideGlass',out,rear?22:31,14,window,i=>{
        const crown=i===2,post=rear?i===3:i===1;
        const metal=crown||(!post&&i!==0);
        return [[0,.47,metal?'paint':'satin',metal?s.paint:0x222529,0],
          [.47,1,'satin',sub?0x22262b:0x1e2329,.0036]];
      });
      // Bright upper edge of the polished moulding and the black sweep
      // against the bottom of the glass are separate from the painted rail.
      for(const v of [0,1])tube(b,'satin',seq(rear?22:31,u=>window(u,v,.56,.0027)),
        v?.0017:.0031,v?(sub?0x383c40:0x64696c):0x212326,6);
    }
  }
  // The door shut line is interrupted by the body-colour rubbing strip.
  // Sample both sides of that joint from the same moulding dimensions.
  const mouldings={
    fc3s:[[.363,.001],[.369,.009],[.377,.013],[.421,.013],[.430,.011],[.437,.002]],
    gc8:seq(4,v=>[.521+.023*v,.0018+.007*Math.sin(Math.PI*v)]),
    bnr32:seq(4,v=>[.444+.023*v,.0018+.007*Math.sin(Math.PI*v)])
  };
  function doorSeam(c,k,points){
    const profile=mouldings[c.id];
    const fit=p=>c.side(k,p.x,Math.min(p.y,c.top(p.x,1)[1]),profile?.0015:.0028);
    if(!profile)return points.map(fit);
    const bottom=profile[0][0],top=profile.at(-1)[0],seam=[];
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[i+1];
      if(p.y<bottom-.001 || p.y>top+.001)seam.push(fit(p));
      if(!q || Math.min(p.y,q.y)>top || Math.max(p.y,q.y)<bottom)continue;
      // The joins cross the moulding in opposite directions.
      for(const [y,lift] of p.y>q.y?[...profile].reverse():profile){
        const t=(y-p.y)/(q.y-p.y);
        if(t>=0&&t<1)seam.push(c.side(k,mix(p.x,q.x,t),y,lift+.0014));
      }
    }
    return seam;
  }
  function glazing(b,c){
    const {s,h,roof,sidePane,top,side}=c;
    const rotary=c.id==='fc3s'||c.id==='fd3s';
    // A padded inner sill drops behind the door cards, scuttle and rear
    // parcel shelf. All four edges turn inwards from the bonded glass.
    function ledge(point,facing){
      b.patch('cloth',60,4,(u,v)=>{
        const [x,y,z]=point(u);
        const inset=[0,.007,.012,.016,.022][Math.round(v*4)];
        return [x*(1-inset),y+.001*(1-v)-.13*v*v*v,z*(1-inset)];
      },facing,0x282931);
    }
    for(const k of [-1,1]){
      ledge(u=>sidePane(k,3*u,0),[-k,.22,0]);
      ledge(u=>roof(k<0?0:3,2*u-1),[0,.22,-k]);
    }
    if(!rotary)touringRoof(b,c);
    else if(c.id==='fd3s')fdWindscreen(b,c);
    else{
      const width=.928,flange=.962,normal=[0,1,-1];
      for(const [x0,x1,base] of [[-1,-flange,'paint'],[-flange,-width,'satin'],[-width,width,'glass'],[width,flange,'satin'],[flange,1,'paint']]){
        const point=(u,v,band)=>{
          const q=mix(x0,x1,u),edge=T.MathUtils.smoothstep(Math.abs(q)/width,.78,1)**2;
          const levels=[0,.030+.080*edge,1-.041-.079*edge,1];
          return roof(mix(levels[band],levels[band+1],v),q);
        };
        for(let band=0;band<3;band++){
          const finish=base==='glass'&&band!==1?'satin':base;
          b.windowFrame(finish,base==='glass'?36:3,band===1?16:3,(u,v)=>point(u,v,band),normal,
            finish==='paint'?s.paint:finish==='satin'?0x202225:white);
        }
      }
    }
    if(rotary){
      if(c.id==='fd3s')fdLiftback(b,c);
      else fcLiftback(b,c);
      b.patch('paint',32,19,(u,v)=>roof(1+v,u*2-1),up,s.paint);
    }
    if(!rotary){
      const skyline=c.id==='bnr32';
      b.patch('cloth',skyline?22:24,skyline?10:12,(u,v)=>{
        const p=roof(1+v,2*u-1);p[1]-=skyline?.012:.009;return p;
      },[0,-1,0],skyline?0x4a4b4c:0x64676a);
    }
    for(const k of [-1,1]){
      const out=[k,0,0],post=h.post[0];
      if(!rotary)touringWindows(b,c,k);
      const windowEdges=c.id==='fc3s'?savannaDoorGlass(b,c,k):null;
      // Door perimeter follows the crown, then turns into the rocker.
      const fd=c.id==='fd3s',fc=c.id==='fc3s',skyline=c.id==='bnr32';
      const zA=sidePane(k,fd?.251:fc?.080:.115,0)[2],zB=sidePane(k,post,0)[2]+(fc?.085:0),bottom=h.sill+(fd?.081:.105);
      const door=fc?[]:fd?[[zA,top(zA,1)[1]],[zA-.060,.686],[zA-.087,.530],
        [zA-.080,.317],[zA-.065,bottom+.031],[zA-.029,bottom],[zA+.114,bottom-.002]]:
        [[zA,top(zA,1)[1]],[zA-.036,.643],[zA-.034,.460],
        [zA-.019,bottom+.047],[zA+.013,bottom],[zA+.114,bottom-.004]];
      if(fc)door.push([zA,top(zA,1)[1]],[zA-.017,.689],[zA-.015,.459],
        [zA+.010,bottom+.039],[zA+.024,bottom+.009],[zA+.047,bottom],[zA+.107,bottom-.001],
        [zB-.253,bottom-.002],[zB-.174,bottom],[zB-.149,bottom+.011],[zB-.127,bottom+.042],
        [zB-.037,.502],[zB+.003,.688]);
      else if(fd)door.push([-.120,bottom+.004],[.161,bottom+.025],[.349,bottom+.063],
        [.518,.372],[.635,.511],[zB-.015,.657],[zB+.005,.746]);
      else door.push([zB-.235,bottom-.005],[zB-.110,bottom-.004],[zB-.045,bottom+.019],
        [zB+.020,bottom+.106],[zB+.032,.506],[zB+.018,.666]);
      door.push([zB,top(zB,1)[1]]);
      const doorCurve=new T.CatmullRomCurve3(door.map(([z,y])=>new T.Vector3(z,y,0)));
      const seams=doorCurve.getSpacedPoints(64);
      // The top roll is almost horizontal. Concentrate points at both
      // tangencies so the panel gap follows the roll all the way across.
      {
        const subdivide=(a,z,reverse)=>seq(9,u=>a.clone().lerp(z,reverse?1-(1-u)**2:u*u)).slice(1,-1);
        seams.splice(1,0,...subdivide(seams[0],seams[1],false));
        seams.splice(-1,0,...subdivide(seams.at(-2),seams.at(-1),true));
      }
      tube(b,'trim',doorSeam(c,k,seams),skyline?.0030:c.id==='gc8'?.0029:.0024,skyline?0x0d0e10:c.id==='gc8'?0x1a1e23:0x383c40,6);
      for(const end of [zA,zB])tube(b,'trim',seq(9,t=>top(end,k*mix(1,c.belt(end),t),.0013)),.0024,0x474843,6);
      if(fc){
        savannaDoor(b,c,k,zA,zB,windowEdges);
        continue;
      }
      const handleZ=zB-(c.id==='gc8'?.16:.116),handleY=top(handleZ,1)[1]-(c.id==='gc8'?.121:.085);
      const P=(z,y,extra)=>c.side(k,z,y,extra);
      if(!fd){
        const handleHalf=c.id==='gc8'?.083:.071;
        const handle=(u,v,d)=>{
          const [a,t]=softRect(u,v,.72);
          return P(handleZ+(2*a-1)*handleHalf,handleY+(c.id==='gc8'?.034:.025)*(2*t-1),d);
        };
        b.patch('satin',12,6,(u,v)=>handle(u,v,.0027),out,0x222528);
        b.patch('paint',12,5,(u,v)=>handle(.032+.936*u,.315+.610*v,.004+.009*Math.sin(Math.PI*v)),out,s.paint);
        const lock=P(handleZ+handleHalf+.018,handleY,.003);
        rod(b,'metal',lock,[lock[0]+.002*k,lock[1],lock[2]],.0078,0xb2b6bb,10);
      }else{
        fdDoorGlass(b,c,k);
      }
      // Convex painted mirror shell tapering to the mounting foot.
      const z=roof(fd?.597:c.id==='gc8'?.245:.330,k)[2],p=sidePane(k,c.id==='gc8'?.245:.333,.17);
      const center=[k*(c.W+(fd?.027:c.id==='gc8'?.011:.030)),top(z,1)[1]+(c.id==='gc8'?.082:.088),z+.024];
      if(!fd)b.patch('satin',8,6,(u,v)=>{
        const a=sidePane(k,mix(.110,.460,u),.013+.840*v*(1-u**1.2));
        a[0]+=k*.004;return a;
      },out,0x22262c);
      const mount=fd?top(z,k*.991,-.014):p;
      if(!rotary){mount[0]+=k*.006;mount[1]+=.019;}
      b.patch(fd||c.id==='gc8'?'paint':'satin',16,9,(u,v)=>{
        // Anchor the arm under the leading half of the shell. The
        // flare must end ahead of the inset rear-facing glass.
        const section=between(mount,[center[0]-k*.060,center[1]-(fd?.031:.027),center[2]-.037],v);
        const radius=(fd?.023:.021)+.011*(1-v)**2;
        section[0]+=k*(fd?-.51:.08)*radius*Math.sin(u*tau);
        section[1]+=radius*Math.sin(u*tau)*(fd?.77:1)-.017*Math.sin(v*Math.PI);
        section[2]+=radius*(1.57-.39*v)*Math.cos(u*tau);return section;
      },u=>[fd?-k*Math.sin(u*tau):0,Math.sin(u*tau),Math.cos(u*tau)],fd||c.id==='gc8'?s.paint:black);
      const ellipse=n=>Math.sign(n)*Math.abs(n)**(fd?.77:c.id==='gc8'?.48:.60);
      const mirror=(u,v)=>{
        const a=u*tau,t=v*Math.PI,r=c.id==='gc8'?Math.sin(t)**.749:Math.sin(t);
        const x=r*ellipse(Math.cos(a));
        return [center[0]+k*(c.id==='gc8'?.093:.100)*x,
          center[1]+(fd?.056:.055)*r*ellipse(Math.sin(a))+(fd?.017:c.id==='gc8'?.004:0)*x,
          center[2]-.085*Math.cos(t)+(fd?.041:.018)*x];
      };
      b.patch('paint',24,9,(u,v)=>mirror(u,v*.61),
        (u,v)=>v===0&&c.id==='gc8'?[0,0,-1]:[k*Math.cos(u*tau),Math.sin(u*tau),-Math.cos(v*1.9)],s.paint);
      const rim=seq(24,u=>mirror(u,.61));tube(b,'satin',rim,.005,black,6);
      const pole=[center[0],center[1],center[2]-.085*Math.cos(.61*Math.PI)];
      b.patch('mirrors',24,4,(u,v)=>{
        const p=between(pole,mirror(u,.61),v);p[2]+=.0028*(1-v*v);return p;
      },[0,0,1],0xaabdc1);
    }
    if(c.id==='fc3s'){
      savannaWipers(b,c);
      return;
    }
    if(!rotary){
      const sub=c.id==='gc8',sweep=TougeCarGeometry.parkedWipers;
      // Positive X is the driver's side. Stagger the two spindles on
      // the JDM scuttle so the longer driver's arm parks toward the left.
      sweep(b,(q,t)=>roof(t,q),sub?
        [[.654,.632,-.198,.067,.090],[-.165,-.258,-.857,.067,.085]]:
        [[.791,.731,-.057,.055,.077],[-.056,-.094,-.838,.063,.087]]);
      sweep(b,(q,t)=>roof(3-t,q),sub?[[.215,.088,-.548,.084,.105]]:[[-.036,.038,.653,.069,.092]]);
    }
  }

  function savannaDoorGlass(b,c,k){
    const {sidePane,h,s}=c;
    function windowEdges(v){
      const postAt=mix(h.post[0],h.post[1],v);
      const bend=.024*Math.exp(-v/.071)+.036*Math.exp(-(1-v)/.084);
      const radius=.012*(1-v)**8+.055*v**10;
      return [0,.138+bend,postAt-radius+.015*Math.sin(v*Math.PI),fcJamb(h,v)];
    }
    const finishes=['paint','sideGlass','paint'];
    for(let cell=0;cell<finishes.length;cell++){
      const mat=finishes[cell],glass=mat==='sideGlass';
      for(const [v0,v1,finish] of [[0,.045,glass?'satin':mat],[.045,.925,mat],
        [.925,.963,glass?'satin':mat],[.963,1,'paint']]){
        b.windowFrame(finish,glass?29:8,glass&&finish===mat?10:4,(u,v)=>{
          const t=mix(v0,v1,v),edges=windowEdges(t);
          return sidePane(k,mix(edges[cell],edges[cell+1],u),t);
        },[k,0,0],finish==='paint'?s.paint:finish==='satin'?black:white);
      }
    }
    for(let edge=1;edge<finishes.length;edge++)tube(b,'satin',seq(20,t=>{
      const v=mix(.021,.955,t);
      return sidePane(k,windowEdges(v)[edge],v);
    }),.004,seal,6);
    return windowEdges;
  }

  // The two door mouldings continue under the triangular mirror foot.
  // The outer pressing runs into the roof rail behind the frameless glass.
  function savannaDoor(b,c,k,zA,zB,aperture){
    const {s,side,sidePane,roof,h}=c,out=[k,0,0];
    const over=(p,d)=>[p[0]+d*k,p[1],p[2]];
    const line=(u,v)=>{
      const edge=aperture(v);
      return sidePane(k,mix(edge[1],edge[2],u),v);
    };
    const back=1+(zB-sidePane(k,1,0)[2])/(sidePane(k,2,0)[2]-sidePane(k,1,0)[2]);
    tube(b,'trim',seq(20,v=>over(sidePane(k,mix(back,h.post[1]+.074,v**1.54),v),.0014)),.0019,0x404145,5);
    tube(b,'trim',seq(6,v=>over(sidePane(k,.080,v),.0012)),.0017,0x565654,5);
    // Rain channel laps over the A-pillar and ends at the hatch hinge.
    b.patch('satin',36,2,(u,v)=>{
      const p=roof(.019+1.980*u,k*(.982+.012*v));
      p[1]+=.0016;return p;
    },[k,1,0],0x393836);
    b.patch('satin',30,2,(u,v)=>over(line(u,.043*v),.0027+.003*Math.sin(Math.PI*v)),out,0x222428);
    b.patch('satin',28,2,(u,v)=>over(line(u,.926+.036*v),.0018),out,0x272930);
    // A flush, boxed-in lift handle. The lock cylinder sits inside the bezel.
    const z=zB-.174,y=c.top(z,1)[1]-.086;
    const recess=(u,v,w,d,offset,lift)=>{
      const [a,t]=softRect(u,v,.36);
      return side(k,z+(a-.5)*w,y+offset+(t-.5)*d,lift);
    };
    b.patch('satin',12,8,(u,v)=>recess(u,v,.175,.081,0,.0027),out,0x474648);
    b.patch('paint',12,6,(u,v)=>recess(u,v,.167,.075,0,.0037+.002*Math.sin(Math.PI*u)),out,s.paint);
    b.patch('trim',12,4,(u,v)=>recess(u,v,.099,.036,.009,.0064),out,0x17191b);
    b.patch('paint',12,4,(u,v)=>recess(u,v,.135,.021,-.010,.007+.009*Math.sin(v*Math.PI)),out,s.paint);
    const key=side(k,z+.056,y-.024,.006);
    rod(b,'satin',key,over(key,.002),.009,0x313235,10);
    rod(b,'metal',over(key,.002),over(key,.003),.0063,0xb2b6bb,10);
    rod(b,'trim',over(key,.003),over(key,.004),.0027,0x292a2b,7);

    // Short painted aero mirror with a flat base, a rising upper lip and
    // an inset rear-facing reflector. Locate the foot on the glass return.
    const sail=(u,v,d)=>over(sidePane(k,.133+.223*u,.004+.949*v*(1-u*u)),d);
    b.patch('satin',8,5,(u,v)=>sail(u,v,.0035),out,0x222629);
    b.patch('cloth',8,5,(u,v)=>sail(u,v,-.006),[-k,0,0],0x171a1f);
    b.patch('trim',8,1,(u,v)=>sail(u,1,mix(-.006,.0035,v)),[0,1,1],0x25272b);
    const z0=zA+.051,y0=c.top(zA,1)[1]+.024;
    const oval=n=>Math.sign(n)*Math.abs(n)**.714;
    function rim(u){
      const a=tau*u,x=oval(Math.cos(a)),t=oval(Math.sin(a));
      return [k*(.862+.087*x),y0+.036+.008*x+.057*t*(1-.11*x),z0+.113+.018*x];
    }
    const shell=(u,t)=>{
      const a=tau*u,ct=Math.cos(a),st=Math.sin(a);
      const mount=over(sidePane(k,.216-.066*ct,.324+.31*st),.0034);
      const nose=[k*(.756+.037*ct),y0-.006+.022*st,z0-.044-.038*ct];
      const crown=[k*(.847+.119*ct),y0+.034+.069*st,z0-.018+.006*ct];
      const mid=between(nose,crown,t);
      return between(between(between(mount,nose,t),mid,t),between(mid,between(crown,rim(u),t),t),t);
    };
    b.patch('paint',20,10,shell,(u,v)=>[k*Math.cos(u*tau),Math.sin(u*tau),-(1-v)],s.paint);
    tube(b,'satin',seq(20,rim),.0046,black,6);
    const mid=[k*.862,y0+.036,z0+.113];
    b.patch('mirrors',20,3,(u,v)=>{
      const p=between(mid,rim(u),v);p[2]+=.0018*(1-v*v);return p;
    },[0,0,1],0x96aaaf);
  }

  function savannaWipers(b,c){
    const {roof}=c;
    const at=(p,q,r)=>{
      const v=roof(p,q);v[1]+=r;v[2]+=r*(p<1?-.55:.48);return v;
    };
    // Two unequal blades park parallel to the curved scuttle. Each has
    // a pivot, cranked arm and separate sprung blade carrier.
    b.patch('satin',34,2,(u,v)=>at(.003+.032*v,1.824*u-.912,.0015),[0,1,-.4],0x28292b);
    TougeCarGeometry.parkedWipers(b,(q,t)=>roof(t,q),
      [[.796,.844,.024,.056,.079],[.004,-.032,-.835,.059,.073]]);
    // The washer jet stands in the rear edge of the roof.
    const jet=roof(1.962,0);jet[1]-=.002;
    rod(b,'trim',jet,[0,jet[1]+.012,jet[2]+.003],.0095,black,10,.006);
    // The single rear blade rests on the left shoulder of the hatch.
    const blade=(t,d)=>at(mix(2.814,2.347,t),mix(-.577,-.755,t),d);
    rod(b,'satin',at(2.939,-.514,.001),at(2.939,-.514,.018),.016,black,12);
    tube(b,'satin',[at(2.939,-.514,.018),at(2.821,-.575,.026),blade(.493,.019)],.0073,black,6);
    tube(b,'trim',seq(13,t=>blade(t,.008)),.0055,0x171819,5);
    tube(b,'satin',seq(8,t=>blade(.153+.694*t,.009+.008*Math.sin(Math.PI*t))),.0045,0x3b3c3e,5);
  }
  function rounded(poly,f=.16){
    const result=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[(i+poly.length-1)%poly.length],p=poly[i],z=poly[(i+1)%poly.length];
      const b=between(p,a,f),e=between(p,z,f);
      for(const t of [0,.25,.5,.75,1])result.push(between(between(b,p,t),between(p,e,t),t));
    }
    return result;
  }
  const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
  function hole(poly,kind,options={}){
    return {poly:options.radius===0?poly:rounded(poly,options.radius??.19),kind,...options};
  }
  const fdShut=.553; // Hatch and bumper meet in the crease over the shelf.
  // Each sample carries the lower and upper edges of the same garnish. Its
  // smoked top is the trailing edge of the deck, with no paint above it.
  // The lamps turn around the flanks but only the narrow stop strip
  // crosses the painted tailgate on the launch-series car.
  const fdStrip=[
    [0,.724,.792],[.240,.721,.792],[.425,.712,.791],[.480,.706,.791],
    [.504,.696,.791],[.519,.681,.791],[.548,.643,.791],[.565,.632,.791],
    [.586,.626,.791],[.621,.623,.791],[.729,.622,.790],[.812,.622,.788],
    [.885,.623,.782],[.951,.626,.772],[.983,.631,.763],[.997,.635,.758]
  ];
  function fdGarnish(b,c){
    const rear=[0,0,1];
    const at=(q,y,lift=0)=>{
      const p=c.face(1,q,y);
      p[0]+=q**7*lift;p[2]+=lift*(1-.68*Math.abs(q)**5);
      return p;
    };
    // Sample both contours at identical stations for a continuous highlight.
    const spans=3*(fdStrip.length-1);
    const strip=(k,u,v,d)=>{
      const i=Math.round(spans*u),a=fdStrip[Math.floor(i/3)],e=fdStrip[Math.ceil(i/3)];
      const [n,lo,hi]=a.map((x,j)=>mix(x,e[j],i%3/3));
      return at(k*n,mix(lo,hi,v),d);
    };
    for(const k of [-1,1]){
      const outward=u=>[k*u**4,0,1];
      b.patch('satin',spans,6,(u,v)=>strip(k,u,v,-.009),outward,0x201b20);
      b.patch('lampCover',spans,8,(u,v)=>strip(k,u,v,.002+.004*Math.sin(Math.PI*v)),outward,0x33202c);
      for(const v of [0,1]){
        b.patch('satin',spans,1,(u,t)=>strip(k,u,v,mix(-.010,.002,t)),[0,1-2*v,1],0x252328);
        tube(b,'satin',seq(spans,u=>strip(k,u,v,.002)),.0023,0x262125,5);
      }
      const tile=(mat,start,end,y0,y1,lift,color,r=.42)=>{
        b.patch(mat,14,7,(u,v)=>{
          const [a,t]=softRect(u,v,r),n=mix(start,end,a);
          return at(k*n,mix(y0,y1,t)-.014*a,lift+.0017*Math.sin(Math.PI*u)*Math.sin(Math.PI*v));
        },rear,color,(u,v)=>[.08+.84*u,.20+.46*v]);
      };
      // One fluted red lens over the twin reflector cells. The amber turn
      // lamp is visible through the outboard end of the tinted cover.
      tile('tail',.540,.844,.641,.768,-.005,0x38100f,.50);
      for(const n of [.625,.765]){
        const disc=(u,v,lift)=>at(k*(n+.067*v*Math.cos(tau*u)),
          (n<.7?.701:.696)+.049*v*Math.sin(tau*u),lift);
        b.patch('tail',24,4,(u,v)=>disc(u,v,-.002+.003*(1-v*v)),rear,0x53191d,
          (u,v)=>[.5+.49*v*Math.cos(tau*u),.5+.49*v*Math.sin(tau*u)]);
        b.patch('satin',24,1,(u,v)=>disc(u,.88+.035*v,-.0002),rear,0x642c33);
      }
      tile('amber',.853,.949,.647,.757,-.003,0x2f1e14,.38);
      for(const x of [.846])tube(b,'satin',seq(8,t=>at(k*x,mix(.630,.772,t),.001)),.0019,0x2a2022,5);
      const seam=seq(12,t=>at(k*mix(.488,.459,t),mix(.702,.789,t),.006));
      tube(b,'satin',seam,.0024,0x211f24,5);
      // The curved lens ends in a rounded teardrop just behind the aerial.
      const turn=(u,v,d)=>{
        const half=.0635*Math.sqrt(1-u**3.2),y=.6965+.006*u+(2*v-1)*half;
        if(u<=.08)return at(k*(.984+.016*u/.08),y,d+.001);
        return c.side(k,c.L-.255*(u-.08)/.92,y,d);
      };
      b.patch('satin',25,6,(u,v)=>turn(u,v,.002),[k,0,.5],0x2f252a);
      b.patch('amber',8,4,(u,v)=>turn(.08+.35*u,.23+.54*v,.004),[k,0,.5],0x1e1512);
      b.patch('lampCover',25,6,(u,v)=>turn(u,v,.006),[k,0,.5],0x2c2226);
      // Lock, raised ɛ̃fini and RX-7 emblems sit on the paint below the arc.
      const [lx,ly,lw,lh]=labels[k<0?'make':'name'];
      b.patch('marks',8,2,(u,v)=>at(k*.369+(u-.5)*.146,.648+(v-.5)*.034,.003),rear,0x67696a,
        (u,v)=>[(lx+lw*u)/1024,1-(ly+lh*(1-v))/512]);
      b.patch('satin',18,1,(u,v)=>at(k*.162*u,.744+.025*v-.003*u*u,-.004),rear,0x7e242d);
      b.patch('stopLamp',18,2,(u,v)=>at(k*.157*u,.748+.017*v-.003*u*u,-.002),rear,0x883436);
    }
    const badge=[[0,.654],[-.033,.681],[-.041,.670],[-.027,.653],[0,.635],[.027,.653],[.041,.670],[.033,.681],[0,.654]];
    b.face('satin',badge.slice(1,-1).map(([x,y])=>at(x,y,.004)),rear,0x20272c);
    tube(b,'metal',badge.map(([x,y])=>at(x,y,.007)),.0025,0xd2d4d5,7);
    rod(b,'metal',at(0,.598,.001),at(0,.598,.005),.014,0x80858a,14);
    rod(b,'satin',at(0,.598,.005),at(0,.598,.008),.011,0x1e2122,14);
    tube(b,'trim',seq(64,u=>at(2*u-1,fdShut,.0022)),.0019,0x48433c,5);
  }
  function fdReverse(b,c,sign){
    const inset=(mat,u0,u1,v0,v1,lift,color)=>{
      b.patch(mat,16,6,(u,v)=>{
        const [a,t]=softRect(u,v,.81),q=mix(u0,u1,a),h=mix(v0,v1,t);
        return c.face(1,sign*q,h+.013*a,-lift-.0017*Math.sin(Math.PI*v));
      },[sign*.5,0,1],color);
    };
    inset('satin',.598,.892,.346,.402,.002,0x272329);
    inset('satin',.605,.888,.350,.398,.004,0x8b2530);
    inset('reverseLens',.615,.701,.356,.392,.007,0xe2e1d9);
    inset('lampCover',.605,.888,.350,.398,.009,0xb09c94);
  }
  function fdLowerEdge(q){
    // The rear apron rises above the muffler and rolls under at the plate.
    const x=Math.abs(q);
    return .194+.033*Math.exp(-(((x-.700)/.170)**4))+.009*T.MathUtils.smoothstep(x,.862,1);
  }

  function endParts(id,dir){
    const holes=[],isFront=dir<0;
    const add=(poly,kind,opts)=>holes.push(hole(poly,kind,opts));
    const pair=(poly,kind,opts)=>{for(const k of [-1,1])add(poly.map(([x,y])=>[k*x,y]),kind,opts);};
    if(isFront){
      if(id==='fd3s'){
        add([[-.612,.182],[-.345,.175],[-.071,.176],[0,.176],[.071,.176],[.345,.175],[.612,.182],
          [.569,.302],[.478,.327],[0,.327],[-.478,.327],[-.569,.302]],'radiator',{radius:.38});
        pair([[.583,.372],[.804,.384],[.913,.424],[.907,.465],[.765,.464],[.631,.435]],'indicator',{radius:.41});
        pair([[.662,.242],[.879,.251],[.928,.313],[.687,.325]],'duct',{radius:.31});
        pair([[.686,.167],[.874,.175],[.926,.215],[.653,.209]],'duct',{radius:.24});
      }else if(id==='fc3s'){
        add([[-.483,.205],[.483,.205],[.510,.337],[-.510,.337]],'radiator',{radius:.117});
        pair([[.579,.232],[.852,.237],[.869,.326],[.596,.326]],'fog',{radius:.192});
        pair(rect(.548,.375,.786,.425),'amber',{radius:.128});
        pair([[.545,.474],[.777,.475],[.814,.527],[.559,.527]],'indicator',{radius:.108});
      }else if(id==='gc8'){
        add([[-.490,.201],[.490,.201],[.463,.402],[.421,.424],[-.421,.424],[-.463,.402]],'radiator',{radius:.145});
        add([[-.366,.536],[.366,.536],[.398,.553],[.424,.622],[.262,.635],[-.262,.635],[-.424,.622],[-.398,.553]],'grille',{radius:.30});
        pair([[.422,.512],[.858,.514],[.862,.646],[.710,.642],[.478,.625]],'projector',{radius:.12});
        pair([[.791,.354],[.961,.359],[.974,.423],[.793,.422]],'amber',{radius:.225});
        pair([[.790,.252],[.904,.270],[.961,.339],[.792,.339]],'duct',{radius:.24});
        pair([[.518,.206],[.758,.212],[.770,.300],[.770,.416],[.545,.420],[.520,.330]],'pod',{radius:.40});
      }else{
        // Leave a continuous painted bridge under both Nismo cooling ducts.
        add([[-.505,.208],[.505,.208],[.528,.338],[.512,.354],[-.512,.354],[-.528,.338]],'radiator',{radius:.16});
        pair([[.622,.222],[.878,.226],[.926,.352],[.648,.349]],'duct',{radius:.26});
        pair([[.262,.388],[.560,.388],[.572,.458],[.262,.458]],'intake',{radius:.20});
        add([[-.390,.514],[.390,.514],[.452,.627],[-.452,.627]],'grille',{radius:.09});
        pair([[.404,.514],[.862,.517],[.998,.521],[.994,.601],[.862,.631],[.466,.627]],'projector',{radius:.101});
      }
    }else{
      if(id==='fd3s'){
        const rows=fdStrip.slice(1).reverse().map(([n,y,h])=>[-n,y,h]).concat(fdStrip);
        add(rows.map(([n,y])=>[n,y]).concat(rows.reverse().map(([n,,y])=>[n,y])),'fd-tail',{radius:0});
        add([[-.278,.200],[.278,.200],[.298,.405],[-.298,.405]],'plate',{radius:.106});
      }else if(id==='fc3s'){
        const half=seq(18,u=>{
          const a=(u-.5)*Math.PI,low=u<.5;
          return [.890+.107*Math.cos(a)**.34,.586+(low?-.103:.104)*Math.abs(Math.sin(a))**(low?.30:.46)];
        });
        add([...half,...half.slice().reverse().map(([x,y])=>[-x,y])],'fc-tail',{radius:0});
      }else if(id==='gc8'){
        add([[-.289,.282],[.289,.282],[.362,.474],[-.362,.474]],'plate',{radius:.164});
      }else{
        pair([[.480,.543],[.984,.543],[.993,.575],[.991,.695],[.972,.734],[.925,.748],[.500,.748],[.446,.726],[.420,.692],[.419,.612],[.436,.568]],'r32-tail',{radius:.36});
        add([[-.280,.293],[.280,.293],[.315,.411],[.320,.467],[-.320,.467],[-.315,.411]],'plate',{radius:.23});
      }
    }
    return holes;
  }
  function bounds(poly){
    const xs=poly.map(p=>p[0]),ys=poly.map(p=>p[1]);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
  // A long lens is curved in both directions. Sweep its actual outline so
  // the backing, reflectors and clear skin stay in order around the corner.
  function panel(b,mat,poly,at,out,col,stations,flatY=false){
    const [x0,y0,x1,y1]=bounds(poly),w=x1-x0,h=y1-y0;
    const cuts=stations||[...new Set([...poly.map(p=>p[0]),...seq(Math.ceil(w/.065),u=>mix(x0,x1,u))])].sort((a,z)=>a-z);
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],z=cuts[i],mid=(a+z)/2;if(z-a<.00001)continue;
      const edges=[];
      for(let j=0;j<poly.length;j++){
        const p=poly[j],q=poly[(j+1)%poly.length];
        if((p[0]<mid)===(q[0]<mid))continue;
        edges.push(x=>mix(p[1],q[1],(x-p[0])/(q[0]-p[0])));
      }
      edges.sort((f,g)=>f(mid)-g(mid));
      for(let j=0;j+1<edges.length;j+=2){
        const xy=(u,v)=>{const x=mix(a,z,u);return [x,mix(edges[j](x),edges[j+1](x),v)];};
        b.patch(mat,1,flatY?1:Math.max(2,Math.ceil(h/.033)),(u,v)=>at(...xy(u,v)),out,col,(u,v)=>{
          const [x,y]=xy(u,v);return [(x-x0)/w,(y-y0)/h];
        });
      }
    }
  }
  // Follow the overhang into the wheel opening. The rolled nose of the lip
  // projects forward in the middle, turning outwards around each corner.
  function chin(b,c,low){
    const {id,s,h,L}=c,[height,depth,flare]=h.chin;
    const dark=id==='bnr32',round=id==='fd3s',mat=dark?'satin':'paint',color=dark?0x1b1d21:s.paint;
    const section=round?[[0,.15],[.09,.88],[.23,1],[.43,.87],[.62,.25],[1,-.06]]:
      [[0,.10],[.08,.79],[.26,1],[.63,.97],[.89,.65],[1,0]];
    function contour(q,v){
      const n=Math.abs(q),outside=T.MathUtils.smoothstep(n,.5,1);
      const [rise,reach]=section[Math.round(v*(section.length-1))];
      const y=low(q)+rise*height*(1-(round?.31:id==='fc3s'?.035:.14)*outside);
      const p=c.face(-1,q,y),amount=reach*depth*(flare+(1-flare)*outside);
      if(round){
        // Stand the lip square to the curve of the nose all the way round.
        const a=c.face(-1,clamp(q-.012,-1,1),y),e=c.face(-1,clamp(q+.012,-1,1),y),x=e[0]-a[0],z=e[2]-a[2],l=Math.hypot(x,z);
        p[0]+=amount*z/l*(1-.3*n**8);p[2]-=amount*x/l*(1-n**12);return p;
      }
      if(id==='fc3s'){
        // Carry the lip square to the quarter-round corner of the apron.
        const turn=Math.max(0,(n-.845)/.155);
        p[2]-=amount*Math.sqrt(Math.max(0,1-turn*turn));p[0]+=Math.sign(q)*amount*turn*.8;return p;
      }
      p[2]-=amount*(1-n**6);p[0]+=amount*q**7*.55;return p;
    }
    const across=u=>id==='fc3s'?Math.sin((u-.5)*Math.PI):2*u-1;
    b.patch(mat,id==='fc3s'?72:50,section.length-1,(u,v)=>contour(across(u),v),
      (u,v)=>[across(u)**5,v<.2?-1:v>.68?1:0,-1],color);
    for(const k of [-1,1]){
      const end=s.frontZ-s.wheel[0]-.049;
      b.patch(mat,14,section.length-1,(u,v)=>{
        const p=contour(k,v),z=mix(p[2],end,u);
        const y=mix(p[1],c.sillAt(end)+height*section[Math.round(v*(section.length-1))][0]*.80,u);
        const station=c.sideStation(z,y),shift=p[0]*k-c.side(k,round?c.sideStation(p[2],p[1]):-L,p[1])[0]*k;
        return c.side(k,station,y,shift*(1-.62*u)+.0006*u);
      },(u,v)=>[k,v<.2?-1:v>.68?1:0,dark?-Math.max(0,1-4*u):0],color);
      if(id==='fc3s'){
        // The early Akina lip has two slim intakes below the yellow lamps.
        // Follow the low edge locally so these remain inset on both corners.
        const slot=(u,v,a,d)=>{
          const [x,y]=softRect(u,v,.24),q=k*(.678+(x-.5)*.163*a);
          const p=between(contour(q,.4),contour(q,.6),.53+(y-.5)*a*.905);
          p[2]-=d;return p;
        };
        b.patch('satin',10,4,(u,v)=>slot(u,v,1,.0021),[k*.15,0,-1],0x404348);
        b.patch('trim',10,4,(u,v)=>slot(u,v,.85,.0030),[k*.15,0,-1],0x121419);
      }
      if(id==='gc8')b.patch('satin',20,3,(u,v)=>{
        const q=k*mix(.651,.898,u),p=contour(q,.408);
        p[1]+=(v-.5)*.024*(.31+.69*Math.sin(Math.PI*u)**.44)+.009*u;
        p[2]-=.0034;return p;
      },[k*.30,0,-1],0x131921);
    }
  }
  // Sweep the bumper around open lamp buckets and grille cut-outs. Subdivide
  // even the uninterrupted bands so their reflections follow the rounded nose.
  function bumper(b,c,dir){
    const holes=endParts(c.id,dir),{s,L}=c, out=[0,0,dir];
    const fcRear=dir===1&&c.id==='fc3s';
    const z=dir*L,topY=x=>c.top(z,x)[1];
    const low=c.id==='fd3s'&&dir>0?fdLowerEdge:x=>{
      const apron=mix(c.sillAt(z)-.017,c.sillAt(z),x*x);
      if(!fcRear)return apron;
      // The single-exit valance follows the factory curve on the left.
      const d=Math.abs(x+.703);
      return apron+.073*(1-T.MathUtils.smoothstep(d,.041,.115));
    };
    const [lidColumns,spread]=hoodColumns(c.id,dir),rim=c.belt(z),bonnet=seq(lidColumns,u=>spread(u)*rim);
    for(const k of [-1,1])for(let i=1;i<=flangeRows;i++)bonnet.push(k*mix(rim,1,i/flangeRows));
    bonnet.sort((a,b)=>a-b);
    const deckRim=bonnet.map(x=>c.top(z,x));
    const cuts=Array.from(new Set([...bonnet,...holes.flatMap(p=>p.poly.map(v=>v[0]))])).sort((a,z)=>a-z);
    function spans(x){
      const active=[];
      for(const {poly} of holes){
        const seg=[];
        for(let i=0;i<poly.length;i++){const a=poly[i],e=poly[(i+1)%poly.length];
          if((a[0]<x)===(e[0]<x))continue;
          seg.push(q=>mix(a[1],e[1],(q-a[0])/(e[0]-a[0])));
        }
        seg.sort((a,b)=>a(x)-b(x));for(let i=0;i+1<seg.length;i+=2)active.push([seg[i],seg[i+1]]);
      }
      active.sort((a,b)=>a[0](x)-b[0](x));return active;
    }
    if(c.id==='gc8'){
      for(const q of [.925,.945,.960,.972,.982,.9865,.995,.998])cuts.push(q,-q);
      cuts.sort((a,z)=>a-z);
    }
    if(c.id==='bnr32'||c.id==='fc3s'){
      // Follow the second half of each bumper radius with finer spacing.
      for(const q of [.959,.974,.986,.994,.998,.9996])cuts.push(q,-q);
      cuts.sort((a,z)=>a-z);
    }
    if(fcRear){
      for(let i=0;i<=14;i++)cuts.push(-.581-.0175*i);
      cuts.sort((a,z)=>a-z);
    }
    const bands=[],columns=cuts.map(x=>{
      // Use the side stamping's exact edge at the corner. Unequal samples on
      // the two sides of the fillet leave a vertical sliver of daylight.
      const corner=Math.abs(x)===1;
      // Use corresponding absolute sample heights across a pressed apron.
      // Displacing a whole vertical strip for an exhaust scallop would bend
      // the reflections above the cut and kink the horizontal mouldings.
      const levels=fcRear&&!corner?[low(x),topY(x),...seq(28,u=>.180+u*.660)
        .filter(y=>y>low(x)&&y<topY(x))]:
        corner?flankRows(c,z,low(x),topY(x)):seq(dir<0?13:23,u=>mix(low(x),topY(x),1-(1-u)**1.66));
      if(c.id==='fd3s'&&dir>0)levels.push(fdShut);
      const sections=dir<0?c.h.nose:c.h.tail;
      if(!corner&&sections)for(const [y] of sections)if(y>low(x)&&y<topY(x))levels.push(y);
      return new Set(levels);
    });
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1],z=cuts[i],rows=[];
      let floor=low;
      for(const [ceiling,next] of [...spans((a+z)/2),[topY,null]]){
        rows.push([floor,ceiling]);
        for(const [x,col] of [[a,i-1],[z,i]]){
          columns[col].add(floor(x));columns[col].add(ceiling(x));
        }
        floor=next;
      }
      bands.push(rows);
    }
    const paint=b.buffer('paint'),color=b.color(s.paint);
    const verts=columns.map((values,i)=>{
      const x=cuts[i],cap=topY(x),left=clamp(x-.0003,-1,1),right=clamp(x+.0003,-1,1);
      // Match the polyline of the actual hood perimeter at T junctions
      // introduced by the openings. Roll the nose normal onto the hood.
      const edge=Math.max(1,bonnet.findIndex(q=>q>=x));
      const hood=between(deckRim[edge-1],deckRim[edge],(x-bonnet[edge-1])/(bonnet[edge]-bonnet[edge-1]));
      let hoodNormal;
      if(dir<0){
        const across=new T.Vector3(...c.top(z,right)).sub(new T.Vector3(...c.top(z,left)));
        const rearward=new T.Vector3(...c.top(z+.003,x)).sub(new T.Vector3(...c.top(z,x)));
        hoodNormal=rearward.cross(across).normalize();
      }
      return [...values].sort((a,b)=>a-b).filter((y,j,arr)=>!j||y-arr[j-1]>1e-7).map(y=>{
        const a=c.face(dir,left,y),z=c.face(dir,right,y),
          h0=c.face(dir,x,y-.0001),h1=c.face(dir,x,y+.0001);
        const dx=new T.Vector3(...z).sub(new T.Vector3(...a)),dy=new T.Vector3(...h1).sub(new T.Vector3(...h0));
        const n=dx.cross(dy).normalize().multiplyScalar(dir);
        if(c.id==='bnr32'&&Math.abs(x)>.955){
          // Hand the corner over to the flank on the flank's own normal.
          const k=Math.sign(x),end=dir*L,yy=Math.min(y,topY(k)),grow=c.top(end-dir*.002,k)[1]-topY(k);
          const aft=new T.Vector3(...c.side(k,end-dir*.002,yy+grow)).sub(new T.Vector3(...c.side(k,end,yy)));
          const up=new T.Vector3(...c.side(k,end,yy)).sub(new T.Vector3(...c.side(k,end,yy-.0008)));
          const wing=up.cross(aft).multiplyScalar(-dir*k).normalize();if(wing.x*k<0)wing.negate();
          n.lerp(wing,T.MathUtils.smoothstep(Math.abs(x),.955,1)).normalize();
        }
        if(dir<0)n.lerp(hoodNormal,T.MathUtils.smoothstep(y,cap-.026,cap)*(c.id==='bnr32'?1-T.MathUtils.smoothstep(Math.abs(x),.93,1):1)).normalize();
        if(c.id==='gc8'&&Math.abs(x)>.90){
          // Hand over to the tangents of the wing pressing itself, so the
          // reflection crosses the vertical joint without a step.
          const k=Math.sign(x),end=dir*L,inner=end-dir*.002,rim=c.top(end,1)[1],yy=Math.min(y,rim);
          const fall=c.top(inner,1)[1]-rim;
          const along=new T.Vector3(...c.side(k,inner,yy+fall)).sub(new T.Vector3(...c.side(k,end,yy))).multiplyScalar(-dir);
          const rise=new T.Vector3(...c.side(k,end,Math.min(rim,yy+.0008))).sub(new T.Vector3(...c.side(k,end,yy-.0008)));
          n.lerp(rise.cross(along).normalize().multiplyScalar(k),T.MathUtils.smoothstep(Math.abs(x),.90,1)).normalize();
        }
        return {y,p:Math.abs(y-cap)<1e-7?hood:c.face(dir,x,y),n:n.toArray(),index:-1};
      });
    });
    // These points already have normals from the continuous bumper. Index
    // them across both adjoining columns, including the short opening edges.
    function index(v){
      if(v.index<0)v.index=b.vertex(paint,v.p,v.n,[0,0],color);
      return v.index;
    }
    function triangle(a,b1,c1){
      if(dir>0)paint.idx.push(index(a),index(b1),index(c1));
      else paint.idx.push(index(a),index(c1),index(b1));
    }
    for(let i=0;i<bands.length;i++)for(const [floor,ceiling] of bands[i]){
      const edges=[i,i+1].map(col=>verts[col].filter(v=>v.y>=floor(cuts[col])-1e-7&&v.y<=ceiling(cuts[col])+1e-7));
      const [left,right]=edges;if(!left.length||!right.length)continue;
      let l=0,r=0;
      while(l+1<left.length||r+1<right.length){
        if(r+1===right.length || (l+1<left.length&&left[l+1].y<right[r+1].y))triangle(left[l],right[r],left[++l]);
        else triangle(left[l],right[r],right[++r]);
      }
    }
    if(dir<0)chin(b,c,low);
    else if(c.id==='gc8')imprezaValance(b,c,low);
    else if(c.id==='fd3s'){
      // Unpainted valance hung behind the rolled skirt. It stands full
      // depth between the silencers and tucks up over the tailpipe.
      const pan=[[.014,-.014],[-.014,-.022],[-.040,-.038],[-.053,-.072],[-.043,-.220]];
      b.patch('satin',42,pan.length-1,(u,v)=>{
        const q=(2*u-1)*.92,p=c.face(1,q,low(q)+.012),[y,z]=pan[Math.round(v*(pan.length-1))];
        const hang=1-.86*T.MathUtils.smoothstep(Math.abs(q),.43,.57);
        p[1]+=y<0?y*hang:0;p[2]+=z;return p;
      },[0,-.35,1],0x23262a);
    }
    b.patch('trim',fcRear?104:34,2,(u,v)=>{
      const x=u*2-1,p=c.face(dir,x,low(x));p[2]-=dir*v*.18;return p;
    },[0,-1,0],0x222528);
    // A narrow hem under the hood edge. The openings add vertices to the
    // bumper side of this joint only, which lets pinpricks of ground through.
    if(c.id==='fd3s'&&dir<0)b.patch('paint',bonnet.length-1,2,(u,v)=>{
      const i=Math.round(u*(bonnet.length-1)),x=bonnet[i];
      const p=v===.5?deckRim[i].slice():v<.5?c.face(-1,x,topY(x)-.009):c.top(z+.014,x);
      p[1]-=.0009;p[2]+=.0006;return p;
    },[0,1,-1],s.paint);
    // The revealed walls of each cutout need the same boundary as the
    // bumper skin. This matters most on a tapered hole crossing a crease.
    const edgeStops=(a,z)=>{
      const axis=Math.abs(z[0]-a[0])>1e-8?0:1;
      const values=axis?columns[cuts.indexOf(a[0])]:cuts;
      const ts=new Set([0,1]);
      for(const x of values){
        const t=(x-a[axis])/(z[axis]-a[axis]);
        if(t>1e-7&&t<1-1e-7)ts.add(t);
      }
      return [...ts].sort((x,y)=>x-y);
    };
    for(const opening of holes)trimOpening(b,c,dir,opening,edgeStops,cuts);
  }
  function cooling(b,c,kind,bounds,at,mark){
    const [x0,y0,x1,y1]=bounds,dx=x1-x0,dy=y1-y0,cx=(x0+x1)/2,cy=(y0+y1)/2;
    const front=[0,0,-1],{id,s}=c;
    const bar=(a,z,y,h,d,material,color)=>{
      b.patch(material,Math.max(3,Math.ceil((z-a)*14)),3,(u,v)=>{
        const p=at(mix(a,z,u),y+h*(v-.5),d+.004*(2*v-1)**2);
        return p;
      },front,color);
    };
    if(kind==='grille'){
      if(id==='bnr32'){
        // Two slim full-width blades rise slightly towards the headlamps.
        for(const y of [.554,.590]){
          const w=.386+(y-.514)*.54;
          const profile=[[-.011,.028],[-.008,-.006],[-.003,-.011],[.002,-.009],[.010,.007]];
          b.patch('satin',26,profile.length-1,(u,v)=>{
            const x=(2*u-1)*w,[rise,d]=profile[Math.round(v*(profile.length-1))];
            return at(x,y+rise+.006*x*x,d+.014*(2*u-1)**6);
          },front,0x2a2d32);
        }
        mark('grille',.266,.571,.105,.064,-.015);
      }else{
        // A shallow hexagonal insert behind the oval badge.
        const pitch=.047,r=.01365,depth=.030;
        for(let j=0;j<5;j++){
          const y=.5415+1.5*r*j,count=14+(j%2)+2*(j>2);
          for(let i=0;i<count;i++){
            const x=(i-(count-1)*.5)*pitch;
            const corners=seq(6,u=>[x+pitch/Math.sqrt(3)*Math.cos(tau*u+Math.PI/6),y+r*Math.sin(tau*u+Math.PI/6)]);
            b.patch('satin',6,1,(a,t)=>{
              const [q,h]=corners[Math.round(a*6)],p=1-.135*t;
              return at(mix(x,q,p),mix(y,h,p),depth+.001*t);
            },front,0x24272a);
          }
        }
        mark('grille',0,.579,.119,.058,.013);
      }
      return;
    }
    if(kind==='radiator'){
      if(id==='bnr32'){
        // The intercooler's straight extruded tubes sit behind the mouth,
        // with a recessed matrix and two darker end tanks.
        for(let j=0;j<8;j++)bar(-.440,.440,.227+j*.0162,.0070,.052,'metal',0x8d9397);
        for(const k of [-1,1])b.patch('metal',4,3,(u,v)=>at(k*(.432+.050*u),.216+.130*v,.045+.012*u*u),front,0x6a7075);
        return;
      }
      if(id==='gc8'){
        // The floor of the mouth ramps up from the lip in body colour,
        // with one dark crossbar ahead of the intercooler fins.
        b.patch('paint',24,4,(u,v)=>at(mix(-.474,.474,u)*(1-.05*v),y0+.006+.052*v**1.3,.004+.058*v),[0,.7,-1],s.paint);
        bar(-.444,.444,.342,.013,.036,'satin',0x1c1f22);
      }
      for(let j=0;j<9;j++)bar(-dx*.427,dx*.427,y0+dy*(.17+.08*j),.0035,.061,'metal',id==='gc8'?0x2b2f33:0x545b60);
      for(let j=-6;j<=6;j++)b.patch('trim',1,2,(u,v)=>at(dx*j*.064+.004*u,cy+dy*.66*(v-.5),.059),front,0x383b3d);
      if(id==='fd3s'){
        // The early air dam has two small round driving lights inside the
        // main inlet, distinct from the two brake ducts on each corner.
        for(const k of [-1,1]){
          const centre=at(k*.423,.255,.034);
          const point=(u,r,d)=>[centre[0]+r*Math.cos(u*tau),centre[1]+r*Math.sin(u*tau),centre[2]-d];
          b.patch('satin',24,2,(u,v)=>point(u,mix(.044,.042,v),mix(-.040,.005,v)),
            u=>[Math.cos(u*tau),Math.sin(u*tau),0],black);
          b.patch('metal',24,2,(u,v)=>point(u,mix(.042,.034,v),.005+.003*v),front,0xc1c6c8);
          b.patch('head',24,4,(u,v)=>point(u,.034*v,.008+.006*(1-v*v)),front,white,
            (u,v)=>[.5+.48*v*Math.cos(u*tau),.5+.48*v*Math.sin(u*tau)]);
        }
      }else if(id==='fc3s'){
        // The Akina air dam replaces the wide stock egg crate with a
        // finer black frame. Keep the cooler recessed behind the ribs.
        bar(-.464,.464,.265,.010,.017,'trim',0x191c20);
        b.patch('trim',16,1,(u,v)=>at((u-.5)*.925,.270,.017+.037*v),up,0x121415);
        for(let i=-4;i<=4;i++){
          const rib=(a,t,d)=>at(.101*i+.010*(a-.5),.216+.109*t,.018+d-.004*t);
          b.patch('trim',1,2,(u,v)=>rib(u,v,0),front,0x23262a);
          b.patch('trim',1,2,(u,v)=>rib(i<0?1:0,v,.023*u),[i<0?1:-1,0,0],0x181a1c);
        }
      }
      return;
    }
    if(id==='gc8'&&kind==='duct'){
      const k=Math.sign(cx);
      for(let j=0;j<3;j++)bar(k*.799,k*(.899+.017*j),.278+.021*j,.012,.012,'amber',0xc46a3c);
    }
    if(id==='bnr32'&&kind==='duct')bar(x0+.004,x1-.004,cy,.013,.021,'satin',0x1d1f23);
    if(id==='bnr32'&&kind==='intake'){
      // Plain open slots, with one thin moulded vane set well back.
      bar(x0+.016,x1-.016,cy,.006,.034,'satin',0x24272c);
    }
  }

  function skylineHeadlight(b,c,k,at){
    // A smoked bucket set back under the bonnet edge. The fluted high beam
    // sits beside the grille and the deep projector outboard of it. The
    // narrow amber corner belongs to the wing, across the bonnet seam.
    const out=[0,0,-1];
    const zone=(u,v,depth)=>{
      const lo=.518+.002*u,hi=.621+.006*u;
      return at(k*mix(.411+.056*v,.852,u),mix(lo,hi,v),depth);
    };
    b.patch('satin',20,5,(u,v)=>zone(u,v,.057),out,0x15181c);
    for(const edge of [u=>[u,0],v=>[1,v],u=>[1-u,1],v=>[0,1-v]]){
      b.patch('satin',10,2,(u,v)=>{
        const [x,y]=edge(u),f=.995-.055*v;
        return zone(.5+(x-.5)*f,.5+(y-.5)*f,.004+.040*v);
      },out,0x2b2f34);
      tube(b,'satin',seq(12,u=>zone(...edge(u),.001)),.0027,0x14171a,5);
    }
    const chute=(u,v,d)=>{
      const [x,y]=softRect(u,v,.20);return zone(.035+.420*x,.075+.850*y,d);
    };
    for(const [outer,inner,a,z,mat,col] of [[1.03,.965,.022,.018,'satin',0x30343a],[.965,.915,.018,.022,'metal',0xc3cacd]]){
      for(const edge of [u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]])b.patch(mat,10,1,(u,v)=>{
        const [x,y]=edge(u),f=mix(outer,inner,v);
        return chute(.5+(x-.5)*f,.5+(y-.5)*f,mix(a,z,v));
      },out,col);
    }
    b.patch('head',24,8,(u,v)=>{
      const inset=.030*(1-(u*2-1)**2)*(1-(v*2-1)**2);
      return chute(.045+.910*u,.045+.910*v,.020+inset+.002*Math.cos(u*12*tau));
    },out,0xaab2b6);
    for(let i=0;i<9;i++){
      b.patch('metal',1,4,(u,v)=>chute(.100+.096*i+.006*u,.075+.850*v,.012+.001*v),out,i%2?0x959b9f:0x53595f);
    }
    // Flange, reflector cone, black aperture and a convex glass focuser.
    // The projected centre stays dark in daylight, even beside bright chrome.
    const axis=.727,ring=(u,r,d)=>at(k*(axis+.066*r*Math.cos(u*tau)),.5715+.0495*r*Math.sin(u*tau),d);
    const uv=(u,v)=>[.5+.49*v*Math.cos(tau*u),.5+.49*v*Math.sin(tau*u)];
    for(const [outer,inner,a,z,mat,col] of [
      [1.34,1.02,.050,.030,'satin',0x22262b],[1.02,.955,.030,.008,'satin',0x3a3f45],
      [.955,.905,.008,.006,'metal',0xe4e8e5],[.905,.820,.006,.018,'metal',0x9aa2a8],
      [.820,.740,.018,.016,'satin',0x14171b],[.740,.690,.016,.013,'metal',0xb9c0c4],
      [.690,.650,.013,.018,'satin',0x15181c]
    ])b.patch(mat,32,1,(u,v)=>ring(u,mix(outer,inner,v),mix(a,z,v)),out,col);
    b.patch('head',32,5,(u,v)=>ring(u,.655*v,.019-.016*(1-v*v)),out,0x1f2c38,uv);
    b.patch('lampCover',32,5,(u,v)=>ring(u,.690*v,.017-.021*(1-v*v)),out,0x7792a0);
    const corner=(u,v,d)=>{
      const a=Math.min(1,u/.47),t=Math.max(0,(u-.47)/.53);
      const lo=.519+.003*a+.006*t,hi=.629-.029*a-.046*t;
      const y=mix(lo,hi,v),x=k*mix(.866,1,a);
      if(t>0)return c.side(k,-c.L+.168*t,y,d);
      const p=at(x,y,-d),lip=c.face(-1,x,y,-d);lip[0]+=k*d*a**4;
      return between(p,lip,a**3);
    };
    const outward=u=>[k*u,0,u-1];
    b.patch('satin',24,6,(u,v)=>corner(u,v,.0017),outward,0x17191c);
    b.patch('amber',24,7,(u,v)=>corner(.035+.94*u,.055+.89*v,.004+.002*Math.sin(v*Math.PI)),outward,0xfaa665);
    for(const v of [.20,.36,.52,.68,.84])b.patch('amber',24,1,(u,t)=>corner(.045+u*.91,v+.018*t,.0068),outward,0xffd0a0);
    b.patch('lampCover',24,5,(u,v)=>corner(u,v,.0098+.002*Math.sin(Math.PI*v)),outward,0xff9a3e);
  }


  function imprezaValance(b,c,low){
    // The retained bumper ends at the top of the molded corner extension.
    // Each extension wraps to the wheel return, staying clear of the plate.
    const {s,L}=c,end=s.frontZ+s.wheelbase+s.wheel[0]+.046;
    const section=[[.012,0],[.010,.013],[.003,.025],[-.014,.037],[-.030,.042],[-.037,.030],[-.038,-.005]];
    for(const k of [-1,1]){
      const path=(u,v)=>{
        const [dy,d]=section[Math.round(v*(section.length-1))];
        const rear=u<.5,t=rear?u*2:2*u-1;
        const fall=rear?T.MathUtils.smoothstep(t,0,.166):1;
        if(rear){
          const q=mix(.524,1,t),p=c.face(1,k*q,low(q));
          p[1]+=dy*fall;p[2]+=d*(1-t**4)*fall;p[0]+=k*t**5*d;
          return p;
        }
        const z=mix(L,c.sideStation(end,c.h.sill),t),y=c.sillAt(z);
        const p=c.side(k,z,y,d*(1-.592*t));
        p[1]+=dy*T.MathUtils.lerp(1,.59,t);
        return p;
      };
      b.patch('paint',26,section.length-1,path,(u,v)=>[k*T.MathUtils.smoothstep(u,.23,.55),
        v>.85?-1:v<.28?1:0,1-T.MathUtils.smoothstep(u,.35,.66)],s.paint);
      b.patch('trim',27,1,(u,v)=>{
        const p=path(u,1);p[0]-=k*v*.091;p[2]-=v*.094*(1-u);return p;
      },[0,-1,0],0x222529);
      b.patch('paint',6,1,(u,v)=>{
        const p=path(1,u);p[0]-=k*.056*v;return p;
      },[0,0,-1],s.paint);
      // At road level the rear suspension links and muffler are visible.
      rod(b,'trim',[k*.16,.228,1.309],[k*.709,.248,1.368],.026,0x272c30,7);
      rod(b,'satin',[k*.117,.192,1.51],[k*.693,.214,1.369],.018,0x3b3e42,7);
      box(b,'trim',[k*.701,.254,end+.001],[.209,.177,.023],0x25282b,-.21);
    }
    rod(b,'trim',[-.159,.237,1.408],[.159,.237,1.408],.089,0x34393d,12);
    // The polished oval silencer sits across the car under the tail.
    b.patch('metal',20,4,(u,v)=>{
      const a=tau*u,g=.85+.15*Math.sin(v*Math.PI)**.5;
      return [-.378+.137*g*Math.cos(a),.22+.063*g*Math.sin(a),1.757+.251*v];
    },u=>[Math.cos(tau*u),Math.sin(tau*u),0],0x84817c);
    b.face('metal',seq(26,t=>[-.378+.116*Math.cos(t*tau),.22+.054*Math.sin(t*tau),2.008]),
      [0,0,1],0x6f706b);
  }

  function imprezaLamps(b,c,k,at){
    const front=[0,0,-1],normal=u=>[k*u,0,u-1];
    // The Type R has a broad single reflector, a strip of flutes along
    // its edge and a separate, deep corner lamp wrapping the fender.
    function light(u,v,d){
      const [a,t]=softRect(u,v,.19),q=mix(mix(.440,.490,t),.851,a);
      return at(k*q,mix(.517+.003*a,.620+.021*a**.63,t),d);
    }
    const perimeter=[u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]];
    for(const edge of perimeter)for(const [a,z,da,dz,color] of [
      [1,.955,.005,.001,0x9c9fa1],[.955,.858,.001,.016,0xf5f6f7]
    ])b.patch('metal',8,1,(u,v)=>{
      const [x,y]=edge(u),size=mix(a,z,v);
      return light(.5+(x-.5)*size,.5+(y-.5)*size,mix(da,dz,v));
    },front,color);
    // Free-form reflector behind a clear cover. Broad vertical facets step
    // around a deep central bowl, and a divider closes the parking lamp.
    b.patch('satin',10,4,(u,v)=>light(.04+.92*u,.04+.92*v,.061),front,0x2b2e31);
    const split=.245,hub=.615;
    const dish=(u,v)=>.056-.038*clamp(((u-hub)/.37)**2+((v-.5)/.70)**2,0,1.2);
    const facets=[.262,.335,.405,.475,.755,.825,.895,.962];
    for(let i=1;i<facets.length;i++){
      const a=facets[i-1],z=facets[i],wide=i===4;
      for(let j=0;j<(wide?1:3);j++){
        const lo=wide?.06:.06+.295*j,hi=wide?.94:lo+.288;
        b.patch('head',wide?14:3,wide?10:3,(u,v)=>{
          const x=mix(a,z,u),y=mix(lo,hi,v);
          return light(x,y,dish(x,y)+(wide?0:.0045*(4*u*(1-u))+.0035*(4*v*(1-v))-.003));
        },front,wide?0xd9dfe2:[0xd6dbde,0x8d9498,0xb9c0c4,0x747b80][(i*3+j)%4]);
      }
    }
    for(let j=0;j<3;j++)b.patch('head',4,3,(u,v)=>
      light(mix(.055,split-.016,u),mix(.07+.29*j,.35+.29*j,v),.030+.007*Math.sin(Math.PI*u)+.005*Math.sin(Math.PI*v)),front,0xc9cfd2);
    b.patch('metal',1,4,(u,v)=>light(split-.010+.020*u,.05+.90*v,.016),front,0xc3c9cc);
    for(const side of [0,1])b.patch('satin',1,4,(u,v)=>light(split-.010+.020*side,.05+.90*v,.016+.028*u),[side?k:-k,0,-.3],0x565b5f);
    const focus=light(hub,.5,.054);
    rod(b,'metal',focus,[focus[0],focus[1],focus[2]-.028],.0135,0xd9dcdd,14,.0125);
    rod(b,'satin',[focus[0],focus[1],focus[2]-.027],[focus[0],focus[1],focus[2]-.0295],.0118,0x3a3d40,14,.0095);
    function corner(u,v,lift){
      const a=Math.min(1,u*1.5),t=Math.max(0,u*3-2);
      const y=mix(.514+.005*a+.010*t,.644-.009*a-.027*t**1.42,v);
      let p;
      if(t>0){
        const length=.072*(.77+.23*Math.sin(v*Math.PI))-.019*(1-v);
        p=c.side(k,-c.L+t*length,y,lift);
      }else{
        p=c.face(-1,k*mix(.856,1,a),y,-lift*(1-a**5));
        p[0]+=k*lift*a**4;
      }
      return p;
    }
    b.patch('satin',36,8,(u,v)=>corner(u,v,.0020),normal,0x414345);
    // Three concave reflector cells follow the corner round to the wing.
    for(const [a,z,tone] of [[.028,.335,0xa9afb3],[.348,.655,0xe3e7e9],[.668,.973,0xb4babe]])
      b.patch('markerLens',18,8,(u,v)=>corner(mix(a,z,u),mix(.045,.949,v),
        .0074-.0036*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)**.5),normal,tone);
    for(const x of [.336,.656])b.patch('metal',1,4,(u,v)=>corner(x+u*.011,.050+.895*v,.0078),normal,0xd5d9db);
    b.patch('lampCover',18,5,(u,v)=>corner(.005+.985*u,v,.010+.003*Math.sin(Math.PI*v)),normal,0x9ba3aa);
  }

  function trimOpening(b,c,dir,o,edgeStops,cuts){
    if(o.kind==='fd-tail')return fdGarnish(b,c);
    if(c.id==='fd3s'&&o.kind==='plate'){
      // The number plate is bolted to a straight bracket. Only the sides
      // of the recess follow the rolled-under lower face.
      const back=([q,y],d)=>[q*.657,y,c.L-.070+.112*(y-.29)+d];
      const poly=o.poly;
      for(let i=0;i<poly.length;i++){
        const a=poly[i],z=poly[(i+1)%poly.length];
        const stops=edgeStops(a,z),steps=stops.length-1;
        b.patch('paint',steps,2,(u,v)=>{
          const p=between(a,z,stops[Math.round(u*steps)]);
          return between(c.face(1,...p),back(p,0),v);
        },[-a[0],.29-a[1],.03],c.s.paint);
      }
      b.face('trim',poly.map(p=>back(p,-.001)),[0,0,1],0x292a2d);
      b.face('marks',rect(-.251,.217,.251,.382).map(p=>back(p,.014)),[0,0,1],white,labelUV('plate'));
      return;
    }
    const {poly,kind}=o,out=[0,0,dir];
    const [x0,y0,x1,y1]=bounds(poly),cx=(x0+x1)/2,cy=(y0+y1)/2,dx=x1-x0,dy=y1-y0;
    const duct=['radiator','duct','grille','intake'].includes(kind),complex=kind.endsWith('-tail')||kind==='projector';
    const depth=duct?(kind==='grille'?.039:kind==='duct'?.046:.067):kind==='plate'?.034:kind==='cover'?.002:kind==='pod'?.040:kind==='fog'?.040:.014;
    // An independent lens mould bridges the crease in the bumper beneath.
    const at=(x,y,d)=>{
      const t=clamp((y-y0)/dy,0,1),a=c.face(dir,x,y0),z=c.face(dir,x,y1);
      return [mix(a[0],z[0],t),y,mix(a[2],z[2],t)-dir*d];
    };
    const scale=duct?.951:kind==='fc-tail'?.995:.972;
    const inner=poly.map(([x,y])=>[mix(cx,x,scale),mix(cy,y,duct?.864:kind==='fc-tail'?.981:.925)]);
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      const painted=(duct&&kind!=='intake')||kind==='plate'||kind==='r32-tail'||kind==='fog'||kind==='pod';
      const stops=edgeStops(poly[i],poly[j]),steps=stops.length-1;
      const lip=duct&&kind!=='grille'?.49:kind==='grille'&&c.id==='gc8'?.22:1;
      const returnAt=(u,v)=>{
        const t=stops[Math.round(u*steps)];
        const p=between(poly[i],poly[j],t),q=between(inner[i],inner[j],t);
        return between(c.face(dir,...p),at(...q,depth),v);
      };
      const normal=[cx-poly[i][0],cy-poly[i][1],dir*.16];
      b.patch(painted?'paint':c.id==='bnr32'&&duct?'trim':'satin',steps,1,(u,v)=>returnAt(u,v*lip),normal,painted?c.s.paint:c.id==='bnr32'&&duct?0x0b0c0e:black);
      if(lip<1)b.patch('trim',steps,1,(u,v)=>returnAt(u,mix(lip,1,v)),normal,c.id==='bnr32'?0x0e1012:0x262a2d);
      if(kind==='projector')b.patch('satin',steps,1,(u,v)=>at(...between(inner[i],inner[j],stops[Math.round(u*steps)]),depth+.050*v),normal,0x353940);
    }
    const fcFog=c.id==='fc3s'&&kind==='fog',unlit=c.id==='bnr32'&&duct;
    const mat=unlit?'trim':kind==='plate'&&c.id==='gc8'?'paint':fcFog?'satin':{amber:'amber',reflector:'tail',fog:'head',indicator:'markerLens',cover:'paint',pod:'paint',plate:'trim','r32-tail':'paint'}[kind]||'satin';
    const col=unlit?0x08090a:mat==='paint'?c.s.paint:duct||complex||fcFog||kind==='plate'?0x24282a:
      c.id==='fc3s'&&kind==='amber'?0xffe0bd:c.id==='fd3s'&&kind==='indicator'?0x858b90:white;
    panel(b,mat,inner,(x,y)=>{
      const dome=kind==='cover'?.014*Math.max(0,1-((x-cx)/(.5*dx))**2-((y-cy)/(.5*dy))**2):0;
      return at(x,y,depth+(kind==='projector'?.050:0)-dome);
    },out,col,cuts.filter(x=>x>=x0&&x<=x1).map(x=>mix(cx,x,scale)),kind!=='cover');
    function tile(f,x,y,w,h,d,color=white){
      // Small optical elements are inset into the lamp housing. Clamp pieces
      // by their own moulded shapes, retaining the reveal around the cover.
      b.patch(f,8,3,(u,v)=>at(x+(u-.5)*w,y+(v-.5)*h,d),out,color);
    }
    const mark=(name,x,y,w,h,d)=>{
      const [lx,ly,lw,lh]=labels[name];
      b.patch('marks',10,3,(u,v)=>at(x+(u-.5)*w,y+(v-.5)*h,d),out,white,
        (u,v)=>[(lx+lw*(dir>0?u:1-u))/1024,1-(ly+lh*(1-v))/512]);
    };
    if(fcFog){
      const lens=(u,v,d,shrink=1)=>{
        const [a,t]=softRect(u,v,.30);
        return at(cx+.014*Math.sign(cx)+(a-.5)*.183*shrink,cy+(t-.5)*.068*shrink,d);
      };
      b.patch('satin',12,5,(u,v)=>lens(u,v,.026),out,0x101317);
      b.patch('metal',12,4,(u,v)=>lens(u,v,.024,.948),out,0x959791);
      b.patch('head',12,6,(u,v)=>lens(u,v,.022-.005*Math.sin(Math.PI*u),.906),out,0xffcc4c);
      for(let i=1;i<17;i++)b.patch('metal',1,2,(u,v)=>{
        const t=i/17+.008*(u-.5);
        return lens(t,.12+.76*v,.021-.005*Math.sin(Math.PI*t),.906);
      },out,0xa68037);
      b.patch('lampCover',12,4,(u,v)=>lens(u,v,.015-.006*Math.sin(Math.PI*u),.926),out,0xf6cf5d);
    }else if(c.id==='fc3s'&&dir<0&&['amber','indicator'].includes(kind)){
      // Two separate seals and a fine fluted lens on each side of the
      // shallow rail. The upper running light follows the hood's rake.
      const amber=kind==='amber';
      panel(b,'lampCover',inner,(x,y)=>at(x,y,-.002-.004*Math.sin(Math.PI*(x-x0)/dx)),out,
        amber?0xfceabf:0xeaf0f5);
      for(let i=0;i<25;i++){
        const u=(i+.5)/25;
        const x=x0+dx*(.08+.84*u);
        if(!amber&&Math.abs(x)>.817)continue;
        tile('metal',x,cy,.0016,dy*.772,.009,i%2?0x626467:0xb1a188);
      }
      if(amber)for(const k of [-1,1]){
        const p=at(cx+k*dx*.447,cy,.008);
        rod(b,'satin',p,[p[0],p[1],p[2]-.006],.0046,black,9);
        rod(b,'metal',[p[0],p[1],p[2]-.006],[p[0],p[1],p[2]-.009],.0031,0xb3b0a7,6);
      }
    }else if(duct){
      cooling(b,c,kind,[x0,y0,x1,y1],at,mark);
    }else if(kind==='plate'){
      if(c.id==='gc8'){
        // Follow the angle of the bumper recess. The registration plate
        // and bonded backing sit inside the return at both short edges.
        const theta=Math.atan2(at(0,cy+.08,0)[2]-at(0,cy-.08,0)[2],.16);
        const bracket=at(0,cy,.026);
        box(b,'satin',bracket,[.339,.174,.011],0x282c30,theta);
        const corners=rect(-.165,-.0825,.165,.0825).map(([x,y])=>
          [x,cy+y*Math.cos(theta),bracket[2]+.006+y*Math.sin(theta)]);
        b.face('marks',corners,out,white,labelUV('plate'));
        for(const k of [-1,1])tile('satin',k*.123,.463,.108,.010,.020,0x343940);
        return;
      }
      mark('plate',cx,cy,Math.min(.330/c.width(dir*c.L),dx*.89),Math.min(.165,dy*.91),depth-.009);
      if(c.id==='bnr32')for(const k of [-1,1]){
        tile('satin',k*.255,cy+.014,.091,.118,depth-.004,0x313333);
        tile('reverseLens',k*.255,cy+.015,.075,.093,depth-.006,0xe1dcd4);
        tile('metal',k*.131,y1-.007,.071,.009,.012,0x838380);
      }
    }else if(kind==='r32-tail'){
      skylineLamps(b,c,Math.sign(cx),at,cy,poly);
    }else if(kind==='fc-tail'){
      savannaGarnish(b,c,at,mark);
      return;
    }else if(kind==='indicator'&&c.id==='fd3s'){
      const k=Math.sign(cx);
      // Pressed chrome reflector, two bulbs and a ribbed clear outer lens.
      const optic=(q,y,w,h,material,tint)=>{
        b.patch(material,12,6,(u,v)=>{
          const [i,j]=softRect(u,v,.89),n=q+(i-.5)*w;
          return at(k*n,y+(j-.5)*h+.082*(n-q),.007-.004*Math.sin(v*Math.PI));
        },out,tint);
      };
      optic(.684,.410,.068,.038,'markerLens',0xfaf6ea);
      optic(.796,.419,.103,.052,'amber',0xe7bda6);
      for(let i=0;i<10;i++){
        const q=.643+i*.026,half=.016+.009*Math.sin(Math.PI*i/9);
        b.patch('metal',1,3,(u,v)=>at(k*(q+.0015*u),.403+.097*(q-.635)+(2*v-1)*half,.0005),out,0x85898b);
      }
      panel(b,'lampCover',inner,(x,y)=>at(x,y,-.003),out,0xcdd2d3);
    }else if(kind==='projector'){
      if(c.id==='gc8')imprezaLamps(b,c,Math.sign(cx),at);
      else skylineHeadlight(b,c,Math.sign(cx),at);
    }else if(kind==='pod'){
      // A round painted cap closes the big fog lamp aperture on the Type R.
      // It stands clear of the pocket, with the lamp bezel dark behind it.
      const q=Math.sign(cx)*.647,cap=at(q,.313,0),rim=.088,slope=at(q,.373,0)[2]-at(q,.253,0)[2];
      const disc=(u,v,d)=>{
        const a=tau*u,x=Math.cos(a)*v*rim,y=Math.sin(a)*v*rim;
        return [cap[0]+x,cap[1]+y,cap[2]+y/.12*slope*.55+Math.abs(x)*.05+x*Math.sign(cx)*.27-d];
      };
      const turned=u=>[Math.cos(tau*u),Math.sin(tau*u),-.3];
      b.patch('trim',36,1,(u,v)=>disc(u,1.075,-.034+.028*v),turned,0x14171b);
      b.patch('trim',36,1,(u,v)=>disc(u,1.075-.17*v,-.006),out,0x14171b);
      const turn=[[1,-.010],[1.005,.002],[.985,.0065],[.93,.0085],[.885,.0072],[.84,.0070],[.60,.0105],[.30,.0125],[0,.0130]];
      b.patch('paint',36,turn.length-1,(u,v)=>disc(u,...turn[Math.round(v*(turn.length-1))]),
        (u,v)=>v<.1?turned(u):out,c.s.paint);
      const decal=(name,y,w,h)=>{
        const [lx,ly,lw,lh]=labels[name];
        b.patch('marks',10,3,(u,v)=>{
          const x=(u-.5)*w,yy=y+(v-.5)*h,rr=Math.hypot(x,yy)/rim;
          return disc(Math.atan2(yy,x)/tau,rr,.0147-.0060*rr*rr);
        },out,white,(u,v)=>[(lx+lw*(1-u))/1024,1-(ly+lh*(1-v))/512]);
      };
      decal('make',.014,.136,.047);decal('fogText',-.036,.104,.021);
    }else if(c.id==='gc8'&&kind==='amber'){
      const k=Math.sign(cx);
      for(const x of [.811,.945]){
        const p=at(k*x,.389,.012);
        rod(b,'metal',p,[p[0],p[1],p[2]-.003],.004,0xb5965e,7);
      }
      b.patch('lampCover',12,3,(u,v)=>{
        const [a,t]=softRect(u,v,.31);
        return at(k*mix(.802,.956,a),mix(.36,.419,t),-.006*Math.sin(Math.PI*v));
      },out,0xf09032);
    }
    // The GT-R's clear cover stops at the amber corner, which has its own.
    const cover=c.id==='bnr32'&&kind==='projector'?inner.filter(([x])=>Math.abs(x)<.89):inner;
    if(complex && kind!=='r32-tail')panel(b,'lampCover',cover,(x,y)=>{
      const dome=(1-((x-cx)/(dx*.51))**2)*(1-((y-cy)/(dy*.51))**2);
      return at(x,y,-.004-.010*Math.max(0,dome));
    },out,c.id==='gc8'?0x8e979f:0xe6e5dc);
  }

  function imprezaRearLamps(b,c,k){
    // The red stop lens and the clear lower section share a continuous
    // front-to-side curve. Keep the colour break level around the corner.
    const face=u=>[k*u,0,1-u];
    function lens(u,v,d){
      const a=Math.min(u*1.25,1),t=Math.max(0,(u-.8)*5);
      const ease=t**2, cut=Math.max(0,(a-.75)*4);
      const x=mix(.437+.021*v+.021*v**7,1,a);
      const y0=.634+.002*a+.003*ease;
      const y1=.796-.044*(1-a)**12-.014*cut**2-.052*ease;
      const y=mix(y0,y1,v);
      const rise=d+.004*Math.sin(Math.PI*v);
      if(t>0)return c.side(k,c.L-(.171+.036*Math.sin(Math.PI*v)-.066*v**3)*t,y,rise);
      const p=c.face(1,k*x,y,-rise*(1-a**9));p[0]+=k*rise*a**6;
      return p;
    }
    const shell=(mat,u0,u1,v0,v1,d,col,nu=25,nv=5)=>b.patch(mat,nu,nv,
      (u,v)=>lens(mix(u0,u1,u),mix(v0,v1,v),d),u=>face(mix(u0,u1,u)),col);
    shell('satin',0,1,0,1,.002,0x252428,30,6);
    shell('tail',.009,.990,.028,.975,.005,0xffb3bf,30,6);
    const clear=(u,v,d)=>{
      const width=.797+.047*(1-v)**.75;
      return lens(.010+u*width,.039+.363*v,d);
    };
    b.patch('markerLens',132,4,(u,v)=>clear(u,v,.0080+.0016*Math.abs(Math.sin(Math.PI*22*u))),face,0xdde2e4);
    for(const u of [.44,.66])b.patch('metal',1,4,(t,v)=>clear(u+.010*t,v,.0100),face,0x8f9599);
    shell('reverseLens',.019,.216,.053,.375,.009,white,9);
    // A continuous strip of high gloss over stepped internal reflectors.
    for(const [a,z] of [[.041,.269],[.273,.530],[.534,.751]]){
      b.patch('tail',8,4,(u,v)=>lens(mix(a,z,u),.424+.519*v,
        .0067+.0024*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)),face,0xffced5);
    }
    for(const u of [.219,.228])shell('metal',u,u+.006,.049,.383,.009,0xaaa698,2);
    for(const v of [.12,.22,.39,.59,.77,.87])b.patch('metal',17,1,(u,t)=>clear(u,v+.026*t,.0099),face,0xb9bfc2);
    for(const v of [.459,.872,.925]){
      shell('tail',.019,.681,v,v+.021,.009,0xff8e8d,20,1);
    }
    shell('lampCover',.006,.996,.017,.988,.012,0x947889,30,6);
    for(const v of [0,1])tube(b,'satin',seq(24,t=>lens(t,v,.0025)),.0021,0x2a2526,4);
  }

  function imprezaWing(b,c){
    const {s,h,L,top}=c;
    const [station,height,span,chord,mount]=h.wing,center=station*L;
    // Version V moulded frame. The feet sit on the lid, roll out at
    // the shoulder, then sweep inwards and aft into the upper blade.
    function blade(q,v,lower=false){
      const n=Math.abs(q),round=n**6;
      const z=center-.018*round+(v-.5)*(chord+.015*round);
      const camber=.008*Math.sin(Math.PI*v)+.006*v-.015*round;
      const half=.005+.016*Math.sin(Math.PI*v)**.62*(1.18-.40*v);
      return [q*span,height+camber+(lower?-half:half),z];
    }
    for(const under of [false,true])b.patch('paint',22,8,(u,v)=>blade(2*u-1,v,under),
      [0,under?-1:1,0],s.paint);
    for(const v of [0,1])b.patch('paint',22,1,(u,t)=>between(blade(2*u-1,v,true),blade(2*u-1,v),t),
      [0,0,v?1:-1],s.paint);
    for(const k of [-1,1])b.patch('paint',8,1,(v,t)=>between(blade(k,v,true),blade(k,v),t),[k,0,0],s.paint);

    // A crowned plinth spans the trunk and contains the high stop light.
    function base(q,v,under=false){
      const x=q*mount,n2=q*q,z=mix(L-.341,L-.012,v);
      let u=x/top(z,1)[0];
      for(let i=0;i<2;i++)u*=x?x/top(z,u)[0]:1;
      const p=top(z,u);
      const bump=.013*Math.exp(-((q/.274)**8))*v;
      const y=.948-.011*n2+.014*Math.sin(Math.PI*v)+bump;
      p[1]=under?p[1]-.003:mix(p[1]+.002,y,T.MathUtils.smoothstep(v,0,.55));
      p[2]+=v*(.016+.013*n2);
      return p;
    }
    for(const under of [false,true])b.patch('paint',24,6,(u,v)=>base(2*u-1,v,under),[0,under?-1:1,0],s.paint);
    for(const v of [0,1])b.patch('paint',24,4,(u,t)=>{
      const p=between(base(2*u-1,v,true),base(2*u-1,v),t);
      p[2]+=.0024*Math.sin(t*Math.PI);return p;
    },[0,0,v?1:-1],s.paint);
    b.patch('satin',12,2,(u,v)=>{
      const p=base((2*u-1)*.158/mount,1);
      p[1]=.938+.021*v;p[2]+=.002;return p;
    },[0,0,1],0x282c34);
    b.patch('stopLamp',12,2,(u,v)=>{
      const p=base((2*u-1)*.149/mount,1);
      p[1]=.941+.014*v;p[2]+=.004;return p;
    },[0,0,1],0xc19584);

    // Row height, lateral centre, half breadth, nose and trailing edge.
    const rows=[[.889,.591,.018,1.765,1.980],[.936,.603,.036,1.681,2.007],
      [.954,.624,.041,1.677,2.009],[.979,.641,.035,1.676,2.015],
      [1.024,.652,.026,1.682,2.025],[1.064,.656,.022,1.696,2.032],
      [1.080,.655,.020,1.704,2.034],[1.166,.612,.019,1.798,2.058],
      [1.233,.572,.019,1.867,2.087],[1.249,.564,.020,1.887,2.094]];
    for(const k of [-1,1]){
      const wall=(u,v)=>{
        const a=u*tau,n=(1-Math.cos(a))*.5,round=Math.sin(a);
        const y=mix(rows[0][0],rows.at(-1)[0],v),datum=i=>interpolate(rows,y,i);
        const width=datum(2),x=datum(1)+Math.sign(round)*Math.abs(round)**.44*width;
        const p=[k*x,y-.024*T.MathUtils.smoothstep(y,.98,1.249),mix(datum(3),datum(4),n)];
        const q=T.MathUtils.smoothstep(y,1.221,1.249);
        if(!q)return p;
        const cap=blade(k*Math.min(.999,x/span),n,true);
        return between(p,[cap[0],cap[1]+.009,cap[2]],q);
      };
      for(const [y0,y1,count] of [[.889,1.069,9],[1.069,1.249,9]]){
        b.patch('paint',22,count,(u,v)=>wall(u,(mix(y0,y1,v)-.889)/.360),
          u=>[k*Math.sin(tau*u),0,-Math.cos(tau*u)],s.paint);
      }
      tube(b,'satin',seq(22,u=>wall(u,.5)),.0015,0x23385a,4);
    }
  }

  // The R32 lamps are four round bowls let into two body-coloured castings.
  // A bright flat central reflector appears inside each darker annular lens.
  function skylineLamps(b,c,k,at,cy,outline){
    // Photographed from behind, the lamp centres stand 1.6 diameters apart.
    const out=[0,0,1],axis=cy+.001;
    for(const x of [.543,.853]){
      const outer=x>.67,rx=outer?.0925:.090;
      const lens=(u,r,d)=>at(k*(x+rx*r*Math.cos(u*tau)),axis+.0725*r*Math.sin(u*tau),d);
      const uv=(u,r)=>[.5+.487*r*Math.cos(u*tau),.5+.487*r*Math.sin(u*tau)];
      for(const [r1,r2,d1,d2,mat,col] of [
        [1.087,1.032,.0145,.005,'paint',c.s.paint],
        [1.032,.959,.005,.004,'satin',0x24191b],
        [.959,.904,.004,.001,'satin',0x5b111e],
        [.499,.452,-.0030,-.0045,'satin',0x590d17],
        [.452,.435,-.0045,-.0039,'satin',0x922a32]
      ])b.patch(mat,36,1,(u,v)=>lens(u,mix(r1,r2,v),mix(d1,d2,v)),out,col);
      b.patch('tail',36,5,(u,v)=>{
        const r=mix(.473,.937,v);
        return lens(u,r,.0011-.0061*(1-r*r));
      },out,0x6e3c3a,(u,v)=>uv(u,mix(.46,.96,v)));
      // A red passive reflector stays visible between bright brake rings.
      b.patch('satin',36,3,(u,v)=>lens(u,.442*v,-.0058+.0019*v*v),out,0xc53b45);
      b.patch('lampCover',36,5,(u,v)=>lens(u,.968*v,-.009+.010*v*v),out,0x992432);
    }
    // The small amber indicator is heavily smoked even under direct sun.
    const rectAt=(u,v,w,h,d)=>{
      const [x,t]=softRect(u,v,.17);
      return at(k*(.699+(x-.5)*w),axis+(t-.5)*h,d);
    };
    b.patch('satin',8,6,(u,v)=>rectAt(u,v,.077,.087,.008),out,0x1c1816);
    b.patch('amber',8,6,(u,v)=>rectAt(u,v,.058,.070,.006),out,0x4a3a34);
    b.patch('lampCover',8,4,(u,v)=>rectAt(u,v,.065,.074,.004-.002*Math.sin(v*Math.PI)),out,0x804a33);
    // Sample the reveal on the crown of the actual stamping.
    const rim=[];
    for(let i=0;i<outline.length;i++){
      const a=outline[i],z=outline[(i+1)%outline.length],n=Math.ceil(Math.hypot(z[0]-a[0],z[1]-a[1])/.03);
      for(let j=0;j<n;j++)rim.push(c.face(1,mix(a[0],z[0],j/n),mix(a[1],z[1],j/n),-.0017));
    }
    tube(b,'trim',[...rim,rim[0]],.0027,0x171b1c,6);
  }

  function skylineRearPanel(b,c){
    const out=[0,0,1],point=(x,y,d)=>c.face(1,x,y,-d);
    function applique(label,x,y,w,h,d){
      const [lx,ly,lw,lh]=labels[label];
      b.patch('marks',16,5,(u,v)=>point(x+(u-.5)*w,y+(v-.5)*h,d),out,white,
        (u,v)=>[(lx+lw*u)/1024,1-(ly+lh*(1-v))/512]);
    }
    applique('make',-.747,.779,.182,.036,.0036);
    applique('vspec',.746,.782,.179,.037,.0036);
    applique('grade',.330,.706,.118,.070,.0047);
    // Dark horizontal shut line and bevel either side of the pressed letters.
    const bead=[[.540,.001],[.546,.0035],[.562,.006],[.627,.0058],
      [.644,.004],[.647,.001],[.651,.001],[.655,.005],[.672,.001]];
    b.patch('paint',34,bead.length-1,(u,v)=>{
      const [y,d]=bead[Math.round(v*(bead.length-1))];
      return point((u*2-1)*(.420+.079*((y-.66)/.133)**2),y,d);
    },out,c.s.paint);
    tube(b,'trim',seq(24,u=>point((2*u-1)*.422,.649,.0025)),.0026,0x131619,6);
    applique('name',0,.596,.789,.057,.0070);
    const key=point(0,.735,.001);
    for(const [r,d,l,col] of [[.019,0,.004,0x2a2e32],[.0155,.004,.006,0xaeb5b5],[.011,.006,.007,0x242627]]){
      rod(b,'metal',[key[0],key[1],key[2]+d],[key[0],key[1],key[2]+l],r,col,20);
    }
    // The lower lip follows the panel around both corners and dips below the
    // two vertical inserts. The end radii taper it back into the return.
    const lip=[[.228,-.004],[.232,.005],[.239,.009],[.257,.008],[.268,.007],[.285,-.004]];
    b.patch('paint',60,lip.length-1,(u,v)=>{
      const q=u*2-1,t=Math.abs(q),[y,d]=lip[Math.round(v*(lip.length-1))];
      return point(q*.918,y+.014*t**5,mix(d,-.004,t**12));
    },out,c.s.paint);
    for(const k of [-1,1]){
      const insert=(u,v,rx,ry,d)=>{
        const [x,t]=softRect(u,v,.89);return point(k*(.631+rx*(x-.5)),.298+ry*(t-.5),d);
      };
      b.patch('satin',8,6,(u,v)=>insert(u,v,.069,.094,.003),out,0x24292c);
      b.patch('trim',8,6,(u,v)=>insert(u,v,.055,.078,.0042),out,0x0f1216);
      b.patch('metal',7,4,(u,v)=>insert(u,v,.026,.040,.005+.002*Math.sin(Math.PI*u)),out,0x36383b);
    }
  }


  function skylineSpoiler(b,c){
    const [station,height,span,chord,mount]=c.h.wing,zWing=station*c.L;
    // Each station is a section through the moulded bridge: outer skin,
    // inner skin, their heights, both chord limits and deck contact.
    const rails=[
      [0,0,0,.008,-.042,-chord*.50,chord*.50,0],
      [.38,.50,.50,.007,-.042,-.105,.088,0],
      [.56,.654,.646,.003,-.048,-.124,.078,0],
      [.65,.704,.678,-.001,-.054,-.136,.068,0],
      [.72,.732,.692,-.012,-.070,-.146,.060,0],
      [.79,.747,.697,-.033,-.084,-.157,.052,0],
      [.88,.753,.694,-.054,-.104,-.177,.042,.19],
      [1,span+.002,mount-.041,-.090,-.109,-.189,.022,1]
    ];
    // A second, low rubber dam bridges the boot lid below the raised
    // aerofoil. It seats inside the two feet, with a narrow flat cap.
    const dam=[[.147,-.003],[.119,.006],[.080,.034],[.053,.048],
      [.037,.047],[.031,.043],[.027,.031],[.021,.004],[.024,-.003]];
    const damAt=(u,v)=>{
      const q=u*2-1,[setback,y]=dam[Math.round(v*(dam.length-1))];
      const ease=1-T.MathUtils.smoothstep(Math.abs(q),.91,1);
      return c.top(c.L-setback,q*.837,y*(.34+.66*ease));
    };
    b.patch('paint',42,dam.length-1,damAt,(u,v)=>[0,.3,v<.38?-1:1],c.s.paint);
    for(const u of [0,1])b.patch('paint',dam.length-1,1,(v,t)=>{
      const p=damAt(u,v);p[1]-=.022*t;return p;
    },[2*u-1,0,0],c.s.paint);
    const section=(u,i)=>interpolate(rails,u,i);
    function footprint(x,v,lift=0){
      // The stamped lid retreats at the outer corners. Sample its own
      // longitudinal stations for both mounting pads and their cast feet.
      const station=mix(zWing-.201,c.L-.012,v);
      let q=x/c.top(station,1)[0];
      for(let i=0;i<4;i++)q=clamp(q+(x-c.top(station,q)[0])/c.W,-1,1);
      return c.top(station,q,lift);
    }
    function skin(k,u,v,inner){
      const x=k*section(u,inner?2:1),contact=section(u,7);
      // The blade sweeps forward at its ends, following the lid in plan.
      const z=zWing+mix(section(u,5),section(u,6),v)-.052*(x/span)**4;
      const y=height+section(u,inner?4:3)+.010*(v-.5)+.005*Math.sin(Math.PI*v);
      const p=[x,y,z];return contact?between(p,footprint(x,v,-.0035),contact):p;
    }
    for(const k of [-1,1]){
      const samples=38,turn=u=>T.MathUtils.smoothstep(u,.64,.85);
      for(const inner of [false,true])b.patch('paint',samples,8,(u,v)=>skin(k,u,v,inner),
        u=>{const side=turn(u),sign=inner?-1:1;return [k*side*sign,(1-side)*sign,0];},c.s.paint);
      for(const end of [0,1])b.patch('paint',samples,6,(u,v)=>{
        const p=between(skin(k,u,end,true),skin(k,u,end,false),.5-.5*Math.cos(Math.PI*v));
        if(u===1)return footprint(p[0],end,-.0035);
        p[2]+=(end?.006:-.011)*Math.sin(Math.PI*v)*(1-T.MathUtils.smoothstep(u,.90,1));
        return p;
      },[0,0,end?1:-1],c.s.paint);
      // A thin compressible pad follows the four edges of the casting.
      for(const [steps,edge] of [[12,t=>[span+.002,t]],[12,t=>[mount-.041,1-t]],
        [6,t=>[mix(mount-.041,span+.002,t),0]],[6,t=>[mix(span+.002,mount-.041,t),1]]]){
        b.patch('satin',steps,2,(u,v)=>{
          const [x,t]=edge(u);
          return footprint(k*(mount+(x-mount)*(1.032-.020*v)),.5+(t-.5)*(1.021-.016*v),-.0030+.0036*v);
        },up,0x25262a);
      }
    }
  }

  // The volume-one car carries a single high blade between tall side fins.
  // The later A-spec spoiler has a second low bridge across the hatch.
  function fdWing(b,c){
    const {h,s,L,top}=c,[station,height,span,chord,mount]=h.wing;
    const centre=L*station;
    // One broad blade between two fins. The section is a real aerofoil,
    // about 27 mm at its thickest, arched up towards a folded rear lip.
    const rake=.226;
    const foil=(u,v)=>{
      const q=2*u-1,a=tau*v,t=.5+.5*Math.cos(a),upper=Math.sin(a)>=0;
      const half=.81*chord*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1015*t**4)+.0012*t;
      const lip=.011*T.MathUtils.smoothstep(t,.80,.97);
      const y=height-.008+.031*t**1.6+(upper?half+lip:-half)+.003*q*q;
      return [(span+rake*(y-height)-.002)*q,y,centre+.006*q*q+(t-.5)*chord];
    };
    b.patch('paint',20,32,foil,(_,v)=>[0,Math.sin(tau*v)+.2*Math.cos(tau*v),Math.cos(tau*v)],s.paint);
    // Square rear face under the lip, the edge that shows from behind.
    b.patch('paint',20,1,(u,v)=>between(foil(u,0),foil(u,1),v),[0,0,1],s.paint);
    for(const k of [-1,1]){
      // The long fixing shoe follows the curved liftback stamping. The black
      // gasket, cast foot and root of the fin are located on that same pad.
      const shoe=(u,v,lift)=>{
        const z=1.872+.275*u;
        return top(z,k*(mount+.034*u+.129*(v-.5)),lift);
      };
      const edges=[t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]];
      const out=[[-k,0,0],[0,0,1],[k,0,0],[0,0,-1]];
      function pad(u,v,w){
        const [x,t]=softRect(u,v,.55),lip=[0,0,.014,.034][w];
        return shoe(mix(lip,1-lip,x),mix(lip,1-lip,t),[-.002,.003,.011,.014][w]);
      }
      b.patch('paint',8,6,(u,v)=>pad(u,v,3),up,s.paint);
      edges.forEach((edge,j)=>{
        const n=j%2?6:8;
        b.patch('satin',n,1,(u,v)=>pad(...edge(u),v),out[j],black);
        b.patch('paint',n,2,(u,v)=>pad(...edge(u),1+Math.round(2*v)),out[j],s.paint);
      });

      // The foot grows out of the shoe in a fillet and leans into a long,
      // swept fin. One closed, rounded plan section runs all the way up it.
      const rows=[0,.003,.008,.016,.027,.040,.054,.069,.085,.104,.135,.190,.250,.310,.348,.366,.376,.381];
      const around=28;
      function fin(u,v){
        const rise=rows[Math.round(v*(rows.length-1))],a=tau*u;
        const away=T.MathUtils.smoothstep(rise,0,.118),root=(1-Math.min(1,rise/.034))**2;
        const crown=Math.max(0,(rise-.366)/.015),close=Math.sqrt(1-crown*crown*.72);
        const t=.5+.5*Math.cos(a),x=Math.sin(a);
        const toe=shoe(.06+.88*t,.690,.012),y=mix(toe[1],.823,away)+rise;
        const center=span+rake*(y-height)+.006;
        const thick=(.0095+.0035*(1-away)+.020*root)*Math.sign(x)*Math.abs(x)**.62*close;
        const length=chord+.036+.014*(1-v)-.050*T.MathUtils.smoothstep(rise,.300,.381)*(1-t);
        const z=centre+.004+(y-height)*.303+(t-.5)*length;
        return [k*(mix(k*toe[0],center,away)+thick),y,mix(toe[2],z,away)];
      }
      b.patch('paint',around,rows.length-1,fin,u=>[k*Math.sin(tau*u),0,Math.cos(tau*u)],s.paint);
      b.face('paint',seq(around,u=>fin(u,1)).slice(0,-1),up,s.paint);
      // Flush mounting screws are drilled perpendicular to the outer cheek.
      for(const dz of [-.042,.040]){
        const y=height+.004+.071*dz;
        const axis=d=>[k*(span+rake*(y-height)+.006+d),y-rake*d,centre+dz];
        rod(b,'satin',axis(.006),axis(.0105),.0062,0x825d27,10);
        rod(b,'metal',axis(.0105),axis(.0115),.0043,0xd8c69c,8);
      }
    }
  }


  function savannaWing(b,c){
    const {s,h,L,top}=c;
    const [station,wingY,span,chord]=h.wing,zWing=station*L;
    // Locate a point of the deck from its plan position.
    const deckAt=(x,z,lift=0)=>{
      let row=z,q=x/c.W;
      for(let i=0;i<5;i++){
        const p=top(row,q);row=clamp(row+z-p[2],-L,L);q=clamp(q+(x-p[0])/c.W,-1,1);
      }
      return top(row,q,lift);
    };
    // A deep, flat-topped blade with a blunt trailing edge. Both ends sweep
    // forward along the quarters, taper and come down onto the paint.
    const section=[[0,.42],[.018,.78],[.07,.97],[.20,1.03],[.48,1.04],[.80,1.03],[.965,1],[1,.86],
      [1,.34],[.965,.17],[.80,.10],[.48,0],[.20,.04],[.06,.17],[.012,.30],[0,.42]];
    const aero=(q,i)=>{
      const n=Math.abs(q),turn=T.MathUtils.smoothstep(n,.70,1),[v,t]=section[i];
      const x=q*span,length=chord*(1-.58*turn**1.5);
      const tail=zWing+.5*chord-.030*n*n-.115*turn;
      const z=tail-length*(1-v)-.055*turn**2;
      const settle=T.MathUtils.smoothstep(n,.79,.985);
      const base=mix(wingY-.021,deckAt(x,z)[1]-.003,settle);
      // Round the last few centimetres off instead of a sawn end.
      const close=Math.sqrt(Math.max(0,1-clamp((n-.90)/.10,0,1)**2)),mid=tail-.055*turn**2-.5*length;
      return [x,base+mix(.046,.019,turn)*t*mix(.12,1,close)+.010*v*(1-settle),mix(mid,z,mix(.35,1,close))];
    };
    const rows=section.length-1;
    b.patch('paint',60,rows,(u,v)=>aero(Math.sin((u-.5)*Math.PI),Math.round(v*rows)),
      (u,v)=>{const a=Math.round(v*rows)/rows*tau;return [0,Math.sin(a),-Math.cos(a)];},s.paint);
    for(const k of [-1,1]){
      b.face('paint',section.slice(0,-1).map((_,i)=>aero(k,i)),[k,0,0],s.paint);
      // Slim cast feet under the middle of the span.
      for(const x0 of [.300,.560]){
        const ring=(u,v)=>{
          const a=tau*u,x=k*(x0+.011*Math.sin(a)*(1+.5*(1-v)**3));
          const z=zWing-.045*(x0/span)**2+.006+.036*Math.cos(a)*(1+.22*(1-v)**3);
          const foot=deckAt(x,z,-.002);return [x,mix(foot[1],wingY-.016,v),z];
        };
        b.patch('paint',20,4,ring,u=>[k*Math.sin(tau*u),0,Math.cos(tau*u)],s.paint);
      }
    }
    savannaDeck(b,c);
  }

  // Remap the corners of a square grid to a rounded moulding. All four
  // edges share their exact endpoints with the adjacent side walls.
  function softRect(u,v,r){
    const x=2*u-1,y=2*v-1;
    const corner=n=>Math.sign(n)*Math.max(0,1-(1-Math.abs(n))/r);
    const a=corner(x),z=corner(y);
    return [u-r*a*.5*(1-Math.sqrt(1-z*z*.5)),v-r*z*.5*(1-Math.sqrt(1-a*a*.5))];
  }
  function popUp(b,raised,closed,c,k){
    const {id,s,h,L,top}=c,fd=id==='fd3s',forward=[0,0,-1];
    const lead=fd?.107:.110,hinge=fd?.541:.416;
    const inner=fd?.595:.561,outer=fd?.929:.906;
    function door(u,v,lift=.0034){
      const [a,t]=softRect(u,v,fd?.382:.16);
      const start=lead-(fd?.093:.062)*a*a;
      const end=hinge-(fd?.071:.022)*a*a;
      const q=mix(mix(inner,fd?.578:.546,t),mix(outer,fd?.912:.867,t),a);
      return top(-L+mix(start,end,t),k*q,lift);
    }
    const edges=[u=>[u,0],v=>[1,v],u=>[1-u,1],v=>[0,1-v]];
    const outline=edges.flatMap(edge=>seq(12,t=>door(...edge(t))).slice(0,-1));
    tube(b,'trim',[...outline,outline[0]],.0026,0x313236,5);
    closed.patch('paint',12,12,(u,v)=>door(u,v,.0036),up,s.paint);
    raised.patch('satin',12,6,door,up,0x17191b);
    // The front hem meets the lamp opening.
    const cutStart=-L+lead+(fd?.032:.008);
    const hem=seq(18,t=>top(cutStart+(fd?.018:-.023)*(1-t*t),k*(inner+.004)*t,.0012));
    hem[18]=door(0,fd?.083:.041);tube(b,'trim',hem,.0021,0x444547,5);
    const endZ=h.cabin[0]+.082;
    const joint=seq(30,t=>top(mix(-L+hinge-(fd?.057:.007),endZ,t),k*mix(fd?.822:.549,.819,t),.0013));
    if(fd)joint[0]=door(.730,1);
    else joint[0]=door(0,.987);
    tube(b,'trim',joint,.0022,0x36393b,6);
    // The FD's raised lids taper and have painted cheeks. An FC carries
    // a more upright sealed beam in a nearly square black lifting bucket.
    const mid=door(.5,0),sill=mid[1],height=fd?.168:.183;
    const visor=u=>[k*mix(fd?.406:.410,fd?.663:.675,u),
      sill+height+(fd?.001-.011*u**2:.003-.008*u*u)-.005*(2*u-1)**18,
      mid[2]+(fd?.032:.021)+.018*(u-.5)+.011*(2*u-1)**2];
    const lid=(u,v)=>{
      const p=between(visor(u),door(u,1),v);
      p[1]+=(fd?.018:.011)*Math.sin(Math.PI*v)*(1-.42*(2*u-1)**2);return p;
    };
    const bucket=(u,t)=>between(door(u,0),visor(u),t);
    raised.patch('satin',12,4,bucket,forward,0x202326);
    raised.patch('paint',12,10,lid,up,s.paint);
    for(const u of [0,1])raised.patch(fd?'paint':'satin',10,3,(v,t)=>{
      const p=between(door(u,v),lid(u,v),t);
      p[0]+=k*(2*u-1)*.006*Math.sin(Math.PI*v)*Math.sin(Math.PI*t);return p;
    },[k*(2*u-1),0,0],fd?s.paint:0x24272a);
    if(!fd){
      // Small countersunk screws in the square lift bucket, just under
      // its folded brim. Keep them with the moving lamp, off the shut lid.
      for(const x of [.065,.935]){
        const p=bucket(x,.82);
        rod(raised,'metal',p,[p[0],p[1],p[2]-.0028],.0046,0x8e8b83,8);
      }
      for(const u of [0,1])tube(raised,'trim',seq(8,v=>{
        const p=between(door(u,v),lid(u,v),.923);
        p[0]+=k*(2*u-1)*.0015;return p;
      }),.0023,0x101315,5);
    }
    // A narrow rolled leading lip casts a shadow across the reflector.
    raised.patch('paint',18,5,(u,v)=>{
      const p=visor(u),a=Math.PI*v;
      p[2]-=.0075*Math.sin(a);p[1]-=.005*(1-Math.cos(a));return p;
    },(u,v)=>[0,Math.cos(Math.PI*v),-Math.sin(Math.PI*v)],s.paint);
    raised.patch('trim',18,1,(u,v)=>{
      const p=visor(u);p[2]-=.0027;p[1]-=.010+.003*v;return p;
    },forward,0x202022);
    const optic=(u,v,d=0,scale=1)=>{
      const [a,t]=softRect(u,v,fd?.36:.28);
      const x=.5+(a-.5)*scale,y=.5+(t-.5)*scale;
      const p=bucket(.098+.804*x,.087+.780*y);
      // The glass is rectangular even where the shoe follows the crown.
      p[0]=k*((fd?.535:.543)+.196*(x-.5));
      p[1]=sill+(fd?.017+.119*y:.018+.129*y)+(fd?.011:.003)*(.5-x);
      p[2]-=d+.002;return p;
    };
    for(const [a,z,from,to,mat,col] of [
      [1.10,1.015,.001,.011,'satin',0x111417],
      [1.015,.969,.011,.014,'metal',0xb8bbb8],
      [.969,.932,.014,.010,'metal',0xe4e5e1]
    ])for(const edge of edges)raised.patch(mat,10,1,(u,v)=>{
      const [x,y]=edge(u),scale=mix(a,z,v);
      return optic(x,y,mix(from,to,v),scale);
    },forward,col);
    const dome=(u,v)=>.012*(1-(u*2-1)**2)*(1-(v*2-1)**2);
    raised.patch('head',12,8,(u,v)=>optic(u,v,.010+dome(u,v),.936),forward);
    raised.patch('lampCover',12,8,(u,v)=>optic(u,v,.015+dome(u,v)),forward);
    return optic(.5,.5,.026);
  }

  function imprezaBonnet(b,c){
    const {s,top,L}=c;
    const front=[0,0,-1],paint=s.paint;
    // The intercooler scoop is a raised pressing with a pill-shaped mouth.
    // A rolled lip runs right round it, below the opening as well, and the
    // flanks spread into the bonnet on their way back to the scuttle.
    const high=.060,base=.264,lead=n=>-1.296+.040*n*n;
    const swell=n=>1-T.MathUtils.smoothstep(n,.70,1)**1.4;
    const onHood=(x,z,rise)=>top(z,x/top(z,1)[0],rise);
    const crown=(q,v)=>{
      const n=Math.abs(q);
      const spread=1+.20*T.MathUtils.smoothstep(v,0,.55)-.14*v*v;
      return onHood(base*q*spread,mix(lead(n),-1.000,v),high*swell(n)*(1-v)**1.35+.0012);
    };
    b.patch('paint',40,12,(u,v)=>crown(2*u-1,v),up,paint);
    const pill=(u,d=0)=>{
      const a=tau*u,x=.232*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.52;
      const rise=.0315+.0195*Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.80;
      return onHood(x,lead(Math.abs(x)/base)+.010+d,rise*(1-3.2*d));
    };
    const outer=u=>{
      const a=tau*u,q=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.72;
      if(Math.sin(a)>=0)return crown(q,0);
      const n=Math.abs(q);
      return onHood(base*q,lead(n)-.017*(1-n**4),.0012);
    };
    b.patch('paint',56,5,(u,v)=>{
      const p=between(outer(u),pill(u),v),roll=Math.sin(Math.PI*v);
      p[2]-=.007*roll*(.35+.65*Math.max(0,Math.sin(tau*u)));p[1]+=.0025*roll;return p;
    },(u,v)=>[0,.4,-1],paint);
    b.patch('cloth',56,2,(u,v)=>pill(u,.046*v),u=>[-Math.cos(tau*u),-Math.sin(tau*u),-.2],0x11161e);
    b.face('cloth',seq(56,u=>pill(u,.045)).slice(0,-1),front,0x080a0c);
    const column=(x,v,d)=>between(pill(.75+Math.asin(clamp(Math.sign(x)*(Math.abs(x)/.232)**(1/.52),-1,1))/tau,d),
      pill(.25-Math.asin(clamp(Math.sign(x)*(Math.abs(x)/.232)**(1/.52),-1,1))/tau,d),v);
    for(const x of [-.158,-.053,.053,.158]){
      b.patch('satin',2,3,(u,v)=>{const p=column(x,v,.010);p[0]+=.0022*(2*u-1);return p;},front,0x3a4656);
    }
    for(const k of [-1,1]){
      // The outboard vents have mesh below a rolled lip. Their trailing
      // edges follow the swage running into the headlamp shut line.
      for(const offset of [0,.103]){
        const vent=(u,v,rise)=>{
          const [a,t]=softRect(u,v,.46),z=-1.537+.220*t+.019*a;
          return top(z,k*(.338+offset+.081*a+.031*t)/top(z,1)[0],rise);
        };
        b.patch('trim',7,5,(u,v)=>vent(u,v,.0034),up,0x191d22);
        for(let i=0;i<10;i++)b.patch('satin',8,1,(u,v)=>vent(.047+.907*u,(i+.5+.20*v)/10+.021*Math.cos(tau*4*u),.0047),
          up,0x2b2e31);
        for(const edge of [u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]])b.patch('paint',6,3,(u,v)=>{
          const [a,t]=edge(u);return vent(mix(a,.5,.19*v-.105),mix(t,.5,.12*v-.087),.001+.006*Math.sin(Math.PI*v));
        },up,paint);
      }
      // Wash jets above the inner cam cover vents.
      const foot=top(-1.031,.486*k,.003);
      rod(b,'satin',foot,[foot[0],foot[1]+.008,foot[2]],.010,0x262b30,9,.007);
      // The trim follows the entire leading edge continuously.
      tube(b,'satin',seq(18,t=>{
        const x=.825*t,y=interpolate([[0,.637],[.314,.636],[.447,.624],[.681,.645],[.825,.649]],x,1);
        return c.face(-1,k*x,y,-.002);
      }),.0022,0x22272f,5);
      tube(b,'trim',seq(20,t=>c.face(-1,k*(.37+.630*t),.510+.003*t,-.002)),.0019,0x202832,5);
    }
  }

  // Trace the panel gap at a prescribed plan-view width. A fixed
  // proportion of the skin would kick sideways as it rolls onto the lid.
  function imprezaShut(c,k,dir,q0,q1,y0){
    const z=dir*c.L,gap=c.top(z,q0)[1]-y0;
    const x0=c.face(dir,q0,y0)[0],x1=c.top(z,q1)[0];
    return seq(11,t=>{
      const height=q=>c.top(z,q)[1]-gap*(1-t)**2;
      const target=mix(x0,x1,1-(1-t)**1.32);
      let lo=q0-.042,hi=q1+.028;
      for(let j=0;j<12;j++){
        const q=(lo+hi)*.5;
        if(c.face(dir,q,height(q))[0]<target)lo=q;else hi=q;
      }
      const p=c.face(dir,k*hi,height(hi),-.0016*(1-t));
      p[1]+=.0014*t;return p;
    });
  }

  // The bumper rub rail continues around each corner and dies into
  // the rolled arch. Its upper edge lies just below the wing joint.
  function imprezaReturn(b,c,k,dir,y,jamb){
    const front=dir<0,axle=c.s.frontZ+(front?0:c.s.wheelbase);
    const section=[[-.113,0],[-.094,.004],[-.084,.006],[-.071,.014],[-.048,.019],[-.030,.018],[-.018,.013],[-.009,.005],[-.005,0]];
    b.patch('paint',44,section.length-1,(u,v)=>{
      const [dy,lift]=section[Math.round(v*(section.length-1))];
      // Both edges and the leading end start just under the bumper skin.
      const h=y+dy*(front?.606:1),depth=lift?lift*(front?.59:.70):-.0075;
      if(u<.315){
        const q=mix(front?.80:.74,1,u/.315),p=c.face(dir,k*q,h);
        const blend=T.MathUtils.smoothstep(u,.022,.315);
        p[0]+=k*depth*blend;
        p[2]+=dir*(.008*blend*(1-blend)-.0022*(1-blend));
        return p;
      }
      const z=mix(dir*c.L,jamb(axle,dir,h,.012),(u-.315)/.685);
      return c.side(k,z,h,depth*(1-T.MathUtils.smoothstep(u,.72,1)));
    },u=>[k,0,dir*Math.max(0,.33-u)],c.s.paint);
  }

  // Straight-through single outlet. The rolled lip curls into a separate
  // inward-facing bore so the road cannot show through it from the side.
  function fdExhaust(b,tip,r){
    const at=(y,z)=>[tip[0],tip[1]+y,tip[2]+z];
    rod(b,'satin',at(.069,-.542),at(.025,-.297),.039,0x353636,16);
    rod(b,'metal',at(.025,-.321),at(.011,-.127),r*1.39,0x52504a,24);
    rod(b,'metal',at(.012,-.141),at(.010,-.118),r*1.43,0x817d74,24,r*1.22);
    const profile=[[-.148,1],[-.011,1],[-.003,1.02],[0,.99],[.001,.949],[0,.907],[-.005,.887],[-.027,.88],[-.092,.845]];
    const pipe=(u,i)=>{
      const [z,w]=profile[i];return [tip[0]+r*w*Math.cos(tau*u),tip[1]+r*w*Math.sin(tau*u),tip[2]+z];
    };
    for(const [start,end,mat,col] of [[0,1,'metal',0x928e84],[1,5,'metal',0xd5d1c2],[5,7,'satin',0x454240],[7,8,'trim',0x18191a]]){
      const sign=start>=5?-1:1;
      b.patch(mat,32,end-start,(u,v)=>pipe(u,Math.round(mix(start,end,v))),
        u=>[sign*Math.cos(tau*u),sign*Math.sin(tau*u),1],col);
    }
    b.face('trim',seq(32,u=>pipe(u,8)).slice(0,-1),[0,0,1],0x080909);
  }

  function equipment(b,raised,closed,c){
    const {id,s,h,L,top,side}=c;
    const path=(material,pts,r,color)=>tube(b,material,pts,r,color,5);
    const pop=id==='fd3s'||id==='fc3s';
    if(id==='fd3s'){
      // The same folded ɛ̃fini shield as the tailgate, set on the nose.
      const badge=[[0,0],[-.033,.027],[-.041,.016],[-.027,-.001],[0,-.019],[.027,-.001],[.041,.016],[.033,.027],[0,0]]
        .map(([q,y])=>[q*.93,.474+y*.86]);
      b.face('satin',badge.slice(1,-1).map(([q,y])=>c.face(-1,q,y,-.003)),[0,.4,-1],0x20272c);
      path('metal',badge.map(([q,y])=>c.face(-1,q,y,-.005)),.0024,0xdbdddf);
    }else if(id==='fc3s'){
      for(const [y,r,col] of [[.363,.0017,0x666766],[.441,.0017,0x45484c]]){
        path('trim',seq(68,u=>{
          const q=Math.sin((u-.5)*Math.PI),p=c.face(-1,q,y,-.0018*(1-q**8));p[0]+=.0021*q**9;return p;
        }),r,col);
      }
      b.patch('marks',9,4,(u,v)=>c.face(-1,-.388+.083*(1-2*u),.467+(v-.5)*.023,-.0023),[0,1,-1],white,
        (u,v)=>[(510+220*u)/1024,1-(174+78*(1-v))/512]);
    }else if(id==='bnr32'){
      // Painted washer jets, ahead of the narrow slotted scuttle.
      for(const k of [-1,1]){
        const p=top(h.cabin[0]-.140,k*.418,-.002);
        const jet=[p[0],p[1]+.009,p[2]];
        rod(b,'paint',p,jet,.012,s.paint,9,.008);
        rod(b,'trim',jet,[p[0],jet[1]-.002,p[2]+.008],.003,black,6);
      }
      // The slim hood-top moulding overhangs the grille and both lamps, so
      // the whole face sits in its shadow. A shut line parts it from the lid.
      const hem=[[-.004,-.004],[-.003,.006],[.001,.014],[.007,.0175],[.014,.0165],[.022,.010],[.029,.0015],[.032,-.001]];
      const brow=n=>interpolate([[0,.627],[.452,.627],[.60,.6285],[.862,.631]],n,1);
      b.patch('paint',56,hem.length-1,(u,v)=>{
        const q=.866*(2*u-1),[rise,reach]=hem[Math.round(v*(hem.length-1))];
        return c.face(-1,q,brow(Math.abs(q))+rise,-reach*(1-(2*u-1)**14));
      },(u,v)=>[0,v>.5?1:v<.2?-1:.2,-1],s.paint);
      path('trim',seq(44,u=>c.face(-1,.862*(2*u-1),brow(.862*Math.abs(2*u-1))+.033,-.0012)),.0022,0x14161a);
      // Fold the enamelled S badge over the actual leading-edge radius.
      const crest=(x,t,lift)=>{
        const q=-x*.028;
        const p=t<0?c.face(-1,q,.6815+.020*t):top(-L+.022*t,q);
        p[1]+=lift*(.72+.17*t);p[2]-=lift*(.72-.22*t);
        return p;
      };
      for(const [size,depth,mat,col] of [[1,.0024,'metal',0xdde1e3],[.824,.0034,'satin',0x982438]]){
        b.patch(mat,4,12,(u,v)=>{
          const t=2*v-1;
          return crest((2*u-1)*(1-Math.abs(t))*size,t*size,depth);
        },[0,1,-1],col);
      }
      const ribbon=[[.37,.22],[.06,.60],[-.54,.038],[.54,-.038],[-.06,-.60],[-.37,-.22]];
      tube(b,'metal',ribbon.map(([x,y])=>crest(x,y,.0045)),.0019,0xecf0ed,7);
    }
    // Pressed hood hems and the deck shut line follow the inner wing crowns.
    for(const k of [-1,1]){
      if(!pop){
        const sub=id==='gc8',q=sub?.893:.900,lip=top(-L,q)[1];
        const seam=sub?imprezaShut(c,k,-1,.825,q,.643):
          seq(7,t=>c.face(-1,k*mix(.862,q,t),mix(.632,lip,1-(1-t)**1.9),-.0017));
        seam.push(...seq(29,t=>top(mix(-L,h.cabin[0]+.083,t),k*mix(q,.838,t),.0014)).slice(1));
        path('trim',seam,sub?.0027:.0026,sub?0x16191d:0x0f1012);
      }
      if(id==='gc8'){
        // The lid cut runs outside the spoiler feet and meets the glass flange.
        const corner=.95,start=h.cabin[3]-.134*corner*corner;
        path('trim',seq(28,t=>{
          const q=mix(corner*h.rail[3],.947,T.MathUtils.smoothstep(t,0,.55))-.015*T.MathUtils.smoothstep(t,.62,1);
          return top(mix(start,L,t),k*q,.0011);
        }),.0028,0x1b2331);
      }else if(id==='bnr32'){
        const nose=h.cabin[3]-.134*.985**2,end=.879;
        const seam=seq(31,t=>top(mix(nose,L,t),k*mix(.899,end,t),.0013));
        const lip=top(L,k*end);
        seam.push(...seq(10,t=>c.face(1,k*mix(end,.861,t),mix(lip[1],.748,t),-.0013)).slice(1));
        path('trim',seam,.0026,0x252629);
      }
    }
    let headlamp=c.face(-1,id==='gc8'?.650:.702,id==='gc8'?.572:.568,-.011);
    if(pop)for(const k of [-1,1])headlamp=popUp(b,raised,closed,c,k);
    if(id==='gc8')imprezaBonnet(b,c);
    if(id==='fc3s'){
      const z0=-1.571,z1=-1.140,hw=.248,off=-.050;
      const onHood=(x,z,lift=0)=>top(z,x/top(z,1)[0],lift);
      // A rounded front lip, black throat set back from it and flared skirts
      // make the pressed bonnet inlet legible even with the headlamps off.
      function scoop(q,v){
        const n=Math.abs(q),z=mix(z0,z1,v)+.007*n*n*(1-v);
        const x=off+q*hw*(1+.037*Math.sin(Math.PI*v)-.114*v);
        const lift=.051*(1-v**1.14)**1.46*(1-.06*n*n-.77*n**14);
        return onHood(x,z,lift+.0015);
      }
      b.patch('paint',24,12,(u,v)=>scoop(2*u-1,v),up,s.paint);
      const mouth=(q,t,recess)=>{
        const roof=scoop(q,0),base=onHood(roof[0],z0+.007*q*q+recess,t*.001);
        return [base[0],mix(base[1]+.002,roof[1]-.003,t),base[2]];
      };
      b.patch('trim',22,4,(u,v)=>mouth(1.88*u-.94,v,.029),[0,0,-1],0x161a1e);
      for(const q of [-.94,.94])b.patch('satin',3,3,(u,v)=>mouth(q,v,.029*u),[-q,0,0],0x252628);
      for(const q of [-.57,0,.57])b.patch('trim',1,2,(u,v)=>mouth(q+.007*(u-.5),v,.021),[0,0,-1],0x393b3d);
      b.patch('paint',24,4,(u,v)=>{
        const q=2*u-1,p=scoop(q,0);
        p[1]-=.010*(1-v);p[2]-=.0045*Math.sin(v*Math.PI);return p;
      },[0,0,-1],s.paint);
      for(const v of [0,1])b.patch(v?'paint':'satin',22,3,(u,t)=>mouth(1.88*u-.94,v,.029*t),
        v?[0,-1,0]:up,v?s.paint:0x262a2c);
      for(const q of [-1,1]){
        b.patch('paint',12,4,(u,t)=>{
          const p=scoop(q,u),foot=onHood(p[0]+q*.027*(1-u),mix(z0+.007,z1,u),.001);
          return between(foot,p,t);
        },[q,1,0],s.paint);
        b.patch('paint',4,2,(u,t)=>{
          const top=scoop(q*(.94+.06*u),0);
          const bottom=onHood(top[0]+q*.027*u,z0+.007,.001);
          return between(bottom,top,t);
        },[q*.4,0,-1],s.paint);
      }
    }
    if(id==='fd3s'||id==='fc3s'){
      for(const k of [-1,1]){
        for(const [label,z,y,w,d] of [['team',id==='fd3s'?1.130:1.19,id==='fd3s'?.753:.754,id==='fd3s'?.361:.385,id==='fd3s'?.074:.095],['sponsor',id==='fd3s'?-.451:-.406,.566,.142,.138]]){
          if(id==='fc3s'&&label==='sponsor')continue;
          const [x0,y0,ww,hh]=labels[label];
          b.patch('marks',12,4,(u,v)=>side(k,z+k*(.5-u)*w,y+(v-.5)*d,.0024),[k,0,0],white,
            (u,v)=>[(x0+ww*u)/1024,1-(y0+(1-v)*hh)/512]);
        }
        if(id==='fd3s'){
          // Black slatted outlet just ahead of the door. Its front edge
          // stands beside the wheel arch, the rear edge rakes forward.
          const vent=(u,v,lift)=>{
            const [a,t]=softRect(u,v,.24),y=.268+.184*t;
            return side(k,mix(mix(-.916,-.906,t),mix(-.776,-.820,t),a),y,lift);
          };
          const ring=(u,v,w)=>vent(mix(.055*w,1-.055*w,u),mix(.045*w,1-.045*w,v),[.0008,.0052,.0034][w]);
          b.patch('satin',10,18,(u,v)=>ring(u,v,2),[k,0,0],0x0d0f11);
          for(const edge of [t=>[t,0],t=>[1,t],t=>[1-t,1],t=>[0,1-t]])
            b.patch('satin',16,2,(u,v)=>ring(...edge(u),Math.round(2*v)),[k,0,0],0x202427);
          for(let i=0;i<7;i++)b.patch('satin',8,2,(u,v)=>
            vent(.085+.83*u,.080+.124*i+.072*v,.0038+.0060*v*v),[k,-.7,0],0x34393d);
        }
      }
    }else if(id==='bnr32'){
      for(const k of [-1,1]){
        const [x,y,w,h]=labels.team;
        b.patch('marks',12,5,(u,v)=>{
          const p=c.sidePane(k,1.815+.274*(k>0?1-u:u),.155+.198*v);p[0]+=.0026*k;return p;
        },[k,0,0],white,(u,v)=>[(x+w*u)/1024,1-(y+h*(1-v))/512]);
      }
    }
    const [plateX,plateY,plateInset]=h.plate;
    // A flat bracket bridges the crown of the bumper and the recessed grille.
    const plateZ=-L+plateInset;
    for(const k of [-1,1])box(b,'trim',[plateX+.089*k,plateY+.050,plateZ+.045],[.027,.066,.083],0x292c30);
    box(b,'satin',[plateX,plateY,plateZ],[.341,.172,.012],0x343839);
    const platePts=[[.165,-.082],[-.165,-.082],[-.165,.082],[.165,.082]].map(([x,y])=>[plateX+x,plateY+y,plateZ-.007]);
    b.face('marks',platePts,[0,0,-1],white,labelUV('plate'));
    // Lamp returns and painted bumper joints continue into the rear quarters.
    for(const k of [-1,1]){
      const outward=[k,0,0];
      const arch=s.wheel[0]+archGap;
      const jamb=(axle,dir,y,pad=.005)=>{
        const dz=Math.sqrt(Math.max(0,arch*arch-Math.max(0,y-s.wheel[0])**2));
        return c.sideStation(axle+dir*(dz+pad),y);
      };
      for(const dir of [-1,1]){
        const y=dir<0?(id==='fd3s'?.429:id==='fc3s'?.443:.498):(id==='fd3s'?fdShut:id==='fc3s'?.459:id==='gc8'?.587:.519);
        const end=dir<0&&pop?-L+(id==='fd3s'?.012:.056):dir*L;
        const start=jamb(s.frontZ+(dir>0?s.wheelbase:0),dir,y,id==='fd3s'?.0008:.005);
        if(dir<0&&id==='fd3s'){
          // From the front wheel return up to the outboard lamp corner.
          const a=side(k,start,y),corner=top(end,k);
          const seam=seq(24,u=>{
            const t=1-(1-u)**2,row=mix(y,corner[1],t);
            const z=mix(a[2],corner[2],t)-.057*Math.sin(Math.PI*t)*(1-.55*t);
            const station=mix(c.sideStation(z,row),end,T.MathUtils.smoothstep(t,.88,1));
            return side(k,station,row,.0017);
          });
          seam.push(...seq(8,t=>top(mix(end,-L+.065,t),k*mix(1,.926,t),.0019)).slice(1));
          path('trim',seam,.0016,0x59534a);continue;
        }
        path('trim',seq(16,u=>side(k,mix(start,end,u),y-.003*Math.sin(Math.PI*u),.0025)),.0019,0x393c40);
        if(id==='gc8')imprezaReturn(b,c,k,dir,y,jamb);
        if(dir<0&&id==='fc3s'){
          const corner=top(end,1)[1];
          const join=seq(15,u=>side(k,end,mix(y,corner,1-(1-u)**2),.0018));
          join.push(...seq(7,t=>top(end,k*mix(1,.899,t),.0015)).slice(1));
          path('trim',join,.0021,0x494844);
        }
      }
      if(id!=='fd3s'){
        const profile=mouldings[id],fc=id==='fc3s',mid=fc?.401:profile[2][0];
        const front=s.frontZ,rear=front+s.wheelbase;
        const segments=[[jamb(front,1,mid,.015),jamb(rear,-1,mid,.015)]];
        if(id!=='gc8')segments.push([jamb(rear,1,mid,.012),fc?L:L-.038]);
        if(fc)segments.push([-L,jamb(front,-1,mid,.012)]);
        for(const [n,[a,z]] of segments.entries()){
          // The twin grooves of the FC's rear bumper run on to the wheel.
          const tail=fc&&n===1,rows=tail?[[.347,.001],[.354,.007],[.391,.007],[.398,.001]]:profile;
          b.patch('paint',fc?30:18,rows.length-1,(u,v)=>{
            const [y,depth]=rows[Math.round(v*(rows.length-1))],taper=fc?12:28;
            const base=fc?0:.0018;
            return side(k,mix(a,z,u),y,base+(depth-base)*Math.min(1,taper*u,taper*(1-u)));
          },outward,s.paint);
          if(fc)for(const [y,r,col] of tail?[[.349,.0016,0x55575a],[.396,.0016,0x55575a]]:[[.362,.0018,0x4f5252],[.439,.0013,0x828484]]){
            path('trim',seq(28,u=>side(k,mix(a,z,.5-.5*Math.cos(Math.PI*u)),y,.0021)),r,col);
          }
        }
      }
      // Quarter-panel fuel flap with a stamped seam. Only the filler side has this panel.
      if(k===(id==='fd3s'?-1:1)){
        const z=s.frontZ+s.wheelbase+(id==='fd3s'?.372:id==='bnr32'?.485:id==='gc8'?.211:.487), y=id==='fd3s'?.616:id==='fc3s'?.632:c.top(z,1)[1]-(id==='bnr32'?.163:.140);
        const a=id==='fd3s'?.079:id==='fc3s'?.071:.091,height=id==='fc3s'?.076:id==='fd3s'?.079:.067;
        const curve=n=>Math.sign(n)*Math.abs(n)**(id==='fd3s'?.92:id==='fc3s'?.28:.43);
        path('trim',seq(36,u=>{
          const row=y+height*curve(Math.sin(tau*u)),along=z+a*curve(Math.cos(tau*u));
          return side(k,id==='fd3s'||id==='fc3s'?c.sideStation(along,row):along,row,.0018);
        }),.0021,0x434541);
      }
      const marker=(z,y,w,d,mat,color,round=.83)=>{
        const shape=(u,v,inset,lift)=>{
          const [x,t]=softRect(u,v,round);
          return side(k,z+(x-.5)*w*inset,y+(t-.5)*d*inset,lift+(id==='fc3s'?.012:0));
        };
        b.patch('satin',8,4,(u,v)=>shape(u,v,1,.0019),outward,0x34383b);
        b.patch(mat,8,5,(u,v)=>shape(u,v,.89,.0034+.004*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)),outward,color);
      };
      if(id==='fd3s'){
        marker(-L+.113,.383,.164,.037,'amber',white,.86);
        marker(-.787,.553,.075,.035,'amber',white);
      }else if(id==='fc3s'){
        marker(-L+.241,.401,.150,.037,'amber',0xffd9ab,.18);
      }else if(id==='gc8'){
        marker(s.frontZ+.320,.714,.091,.043,'amber',0xffce85,.603);
        marker(s.frontZ+.364,.455,.054,.036,'satin',0x982c3e,.486);
        marker(s.frontZ+.364,.455,.039,.007,'metal',0xe6caae);
      }else{
        // A small enamel GT shield occupies the wing behind the wheel.
        const z=s.frontZ+.458;
        const shield=(q,y,lift)=>side(k,z+.024*q,.579+.027*y,lift);
        b.face('metal',[[-1,1],[1,1],[.89,-.42],[0,-1],[-.89,-.42]].map(p=>shield(...p,.003)),outward,0xd5d6d3);
        b.face('satin',[[-.85,.84],[.85,.84],[.74,.09],[-.74,.09]].map(p=>shield(...p,.004)),outward,0x293646);
        b.face('satin',[[-.81,0],[.81,0],[.75,-.35],[0,-.85],[-.75,-.35]].map(p=>shield(...p,.004)),outward,0xb62a2b);
      }
      if(id==='fd3s'){
        fdReverse(b,c,k);
        b.patch('satin',10,6,(u,v)=>{
          const [a,t]=softRect(u,v,.80),y=.408+.040*t;
          return side(k,c.sideStation(1.534+.158*a,y),y,.003);
        },outward,0xb51b21);
      }
    }
    if(id==='gc8'){
      for(const k of [-1,1])imprezaRearLamps(b,c,k);
      imprezaWing(b,c);
    }
    else if(id==='bnr32')skylineSpoiler(b,c);
    else if(id==='fd3s')fdWing(b,c);
    else savannaWing(b,c);
    const dir=1,out=[0,0,1], badge=(label,x,y,w,d)=>{
      b.face('marks',rect(x-w/2,y-d/2,x+w/2,y+d/2).map(([xx,yy])=>c.face(dir,xx,yy,-.003)),out,white,labelUV(label));
    };
    if(id==='gc8'){
      // The GC8 bootlid carries a horizontal crease just above the WRX
      // insignia. Its vertical gaps meet the inboard ends of both lenses.
      const sign=(name,cx,y,width,height)=>{
        const [x0,y0,w,d]=labels[name];
        b.patch('marks',18,4,(u,v)=>c.face(1,cx+width*(u-.5),y+height*(v-.5),-.003),out,white,
          (u,v)=>[(x0+u*w)/1024,1-(y0+(1-v)*d)/512]);
      };
      sign('name',0,.692,.471,.080);
      sign('typeR',.582,.606,.103,.028);
      for(const k of [-1,1]){
        path('trim',seq(21,t=>c.face(1,k*(.462-.027*t),.783-.197*t,-.0015)),.0024,0x252e39);
        path('trim',imprezaShut(c,k,1,.847,.932,.790),.0020,0x25384c);
      }
      path('trim',seq(30,u=>c.face(1,(u-.5)*.872,.586-.004*Math.cos((u-.5)*Math.PI),-.0024)),.0021,0x232c3d);
      b.patch('paint',24,3,(u,v)=>c.face(1,(u-.5)*.930,.782+.013*v,-.001-.004*Math.sin(v*Math.PI)),out,s.paint);
      const key=c.face(1,.322,.687,-.004);
      rod(b,'metal',key,[key[0],key[1],key[2]+.006],.014,0xe0e1d5,14,.011);
      rod(b,'satin',key,[key[0],key[1],key[2]+.007],.006,0x233039,12);
    }
    if(id==='fc3s'){
      // The limited edition wears a single grey infinity sign on the left.
      const loop=seq(56,u=>{
        const a=u*tau,f=1/(1+Math.sin(a)**2);
        return [-.600+.112*Math.cos(a)*f,.742+.084*Math.sin(a)*Math.cos(a)*f];
      });
      b.patch('satin',56,2,(u,v)=>{
        const i=Math.round(u*56),[x,y]=loop[i],[x0,y0]=loop[(i+55)%56],[x1,y1]=loop[(i+1)%56];
        const l=Math.hypot(x1-x0,y1-y0),w=(v-.5)*.0090;
        return c.face(1,x-w*(y1-y0)/l,y+w*(x1-x0)/l,-.0016);
      },out,0xcdd0d2);
      badge('make',.586,.739,.155,.033);}
    if(id==='bnr32')skylineRearPanel(b,c);
    // A rolled stainless lip, recessed black bore and separate rear canister.
    const tipZ=id==='gc8'?2.166:c.face(1,h.tip/c.face(1,1,.32)[0],.32)[2]+.026;
    const tip=[h.tip,id==='fd3s'?.164:id==='gc8'?.218:id==='fc3s'?.155:id==='bnr32'?.158:c.sillAt(L)*.70+.046,tipZ],r=id==='fd3s'?.052:id==='gc8'?.051:id==='fc3s'?.064:.056;
    if(id==='fd3s'){
      fdExhaust(b,tip,r);
      return {tip,headlamp};
    }
    rod(b,'metal',[tip[0],tip[1]+.022,tip[2]-.31],[tip[0],tip[1]+.012,tip[2]-.12],r*1.45,0x5a5751,20);
    function pipe(t,rad,z){return [tip[0]+rad*Math.cos(t*tau),tip[1]+rad*Math.sin(t*tau),tip[2]+z];}
    for(const [r0,z0,r1,z1,mat,col] of [[r,-.17,r,0,'metal',0x90918c],[r,0,r*.84,.002,'metal',0xd4d1bf],[r*.84,.002,r*.80,-.042,'satin',0x242422]])
      b.patch(mat,32,2,(u,v)=>pipe(u,mix(r0,r1,v),mix(z0,z1,v)),(u)=>[Math.cos(u*tau),Math.sin(u*tau),1],col);
    b.face('trim',seq(28,t=>pipe(t,r*.81,-.042)).slice(0,-1),out,id==='gc8'?0x010102:0x151616);
    if(id==='fc3s'){
      const step=(z,y)=>[tip[0],tip[1]+y,tip[2]+z];
      rod(b,'metal',step(-.390,.032),step(-.306,.022),.035,0x545456,16,.037);
      for(const z of [-.295,-.137]){
        const y=.012+(-z-.120)*.053;
        rod(b,'metal',step(z-.005,y),step(z+.005,y),r*1.479,0x777470,20);
      }
      b.patch('metal',32,2,(u,v)=>pipe(u,r+.0012*Math.sin(v*Math.PI),-.012+.010*v),
        u=>[Math.cos(u*tau),Math.sin(u*tau),.1],0xc8c8c6);
      b.patch('cloth',26,1,(u,v)=>pipe(u,r*(.786+.072*v),-.051+.05*v),
        u=>[-Math.cos(u*tau),-Math.sin(u*tau),0],0x101113);
      b.face('cloth',seq(26,t=>pipe(t,r*.809,-.041)).slice(0,-1),out,0x050608);
    }
    if(id==='gc8'){
      b.patch('cloth',26,1,(u,v)=>pipe(u,r*(.803+.046*v),-.053+.051*v),
        u=>[-Math.cos(u*tau),-Math.sin(u*tau),.175],0x101013);
      b.face('cloth',seq(26,t=>pipe(t,r*.815,-.039)).slice(0,-1),out,0x050608);
    }
    return {tip,headlamp};
  }
  // Both use a 114.3 mm five-stud hub, but the cast magnesium FC wheel and
  // the pressed, bolted barrel on the Skyline have quite different sections.
  // The rolled tire shoulder and hub origins stay at their measured positions.
  function periodWheel(b,brakes,c,ring,radial){
    const {id,s}=c,[,width,inches,count,alloy]=s.wheel;
    const metal=id==='bnr32'?0xcaccd0:alloy;
    const cast=id==='fc3s',lip=width*.5,rim=.0127*inches;
    const join=rim-(cast?.013:.015),disc=cast?.141:.162;
    const polished=cast?0xb6b7b1:0xe7e8e4;
    const out=[1,0,0];
    const band=(a,b,r,col)=>ring([[a,r],[b,r]],'metal',col,56);
    // Tire bead, turned outer flange, inner step and shaded inner barrel.
    // A 17-inch J flange stands 17 mm proud of the bead seat.
    ring(cast?[[lip*.844,rim+.013],[lip*.928,rim+.010],[lip*.952,rim+.007],[lip*.953,rim+.003],
      [lip*.928,rim+.001],[lip*.771,join+.007],[lip*.721,join+.004]]:
      [[lip*.890,rim+.010],[lip*.962,rim+.0175],[lip*.985,rim+.0165],[lip*.992,rim+.0125],[lip*.982,rim+.007],
        [lip*.940,rim+.002],[lip*.771,join+.009],[lip*.721,join+.005]],'rim',polished);
    ring([[lip*.760,join+.004],[lip*.730,join],[lip*.663,join-.003],
      [-lip*.55,join-.001],[-lip*.796,join+.006]],'rim',cast?0x575856:0x57585c);
    band(lip*.88,lip*.921,rim+.001,0xd8dcdf);
    if(!cast){
      ring([[lip*.793,rim-.007],[lip*.781,rim-.008],[lip*.74,rim-.009],[lip*.744,join-.002]],'rim',0x999da1,64);
      for(let i=0;i<35;i++){
        const p=radial(lip*.763,join+.006,tau*(i+.5)/35);
        rod(b,'metal',p,[p[0]+.004,p[1],p[2]],.0037,0x444349,6,.0033);
      }
    }
    ring([[lip*.152,disc-.001],[lip*.221,disc],[lip*.222,disc*.49],[lip*.30,disc*.44]],'metal',0x95948f);
    for(const track of [.56,.63,.712,.78,.845,.934,.980]){
      ring([[lip*.229,disc*track],[lip*.229,disc*track-.0011]],'metal',0x686863,40);
    }
    // Broad shoulder radii and narrow waists give each spoke a continuous
    // highlight from its root to the barrel. Side walls face into the vents.
    const run=cast?[[.066,.024,.58,.012],[.081,.025,.68,.018],[.095,.020,.773,.019],
      [.123,.018,.780,.019],[.154,.019,.756,.018],[join-.010,.021,.707,.018],[join+.004,.029,.661,.021]]:
      [[.063,.034,.58,.019],[.080,.034,.62,.019],[.096,.0315,.65,.020],
        [.123,.031,.685,.020],[.165,.0335,.70,.020],[join-.010,.038,.69,.020],[join+.004,.045,.66,.021]];
    const shape=x=>Math.sign(x)*Math.abs(x)**(cast?.80:.42);
    for(let i=0;i<count;i++){
      const a=tau*(i+.253)/count,dy=Math.cos(a),dz=Math.sin(a);
      const point=(u,v)=>{
        const theta=tau*u,[r,w,d,h]=run[Math.round(v*(run.length-1))];
        const t=w*shape(Math.sin(theta)),x=lip*d+h*shape(Math.cos(theta));
        return [x,r*dy-t*dz,r*dz+t*dy];
      };
      b.patch('rim',14,run.length-1,point,u=>[Math.cos(tau*u),-dz*Math.sin(tau*u),dy*Math.sin(tau*u)],metal);
    }
    ring([[lip*.33,.060],[lip*.37,.074],[lip*.54,.081],[lip*.61,.079],[lip*.631,.073],[lip*.631,.038],
      [lip*.662,.034],[lip*.695,.029],[lip*.695,.001]],'rim',metal,40);
    for(let i=0;i<5;i++){
      const a=tau*(i+.741)/5,py=Math.cos(a)*.05715,pz=Math.sin(a)*.05715;
      const stem=t=>[lip*t,py,pz];
      rod(b,'rim',stem(.627),stem(.655),.0155,metal,12,.0145);
      rod(b,'satin',stem(.654),stem(.666),.0138,0x212125,10,.0127);
      rod(b,'metal',stem(.664),stem(.779),.0087,0xb4ae9f,6,.0076);
      rod(b,'satin',stem(.78),stem(.785),.0046,0x403a37,8);
    }
    const hub=lip*(cast?.83:.733),capR=cast?.025:.028;
    rod(b,'satin',[lip*.67,0,0],[hub,0,0],capR+.006,0x262427,24,capR);
    ring([[hub-.002,capR+.002],[hub+.001,capR+.001],[hub+.001,capR-.001]],'metal',polished,28);
    b.face('marks',[[hub+.001,-capR,capR],[hub+.001,-capR,-capR],[hub+.001,capR,-capR],[hub+.001,capR,capR]],out,white,labelUV('wheelCap'));
    rod(b,'satin',[lip*.68,-.021,-join],[lip*.921,-.023,.88*-join],.0049,0x181a1c,8,.0036);
    // Fixed caliper body lies entirely behind the swept spoke roots.
    const color=cast?0x595959:0x8e7657;
    const brake=(u,v)=>{
      const a=(u-.5)*.89,r=disc*(.726+v*.307);
      return [lip*(.323+.040*Math.sin(u*Math.PI)),r*Math.sin(a),-r*Math.cos(a)];
    };
    brakes.patch('rim',12,2,brake,out,color);
    for(const v of [0,1])brakes.patch('rim',12,1,(u,t)=>{
      const p=brake(u,v);p[0]-=.052*t;return p;
    },[0,0,1-v*2],0x3e3c3e);
    for(const a of [.175,.275,.725,.825]){
      const p=brake(a,.78);
      rod(brakes,'metal',p,[p[0]+.002,p[1],p[2]],.005,0x908d80,6);
    }
  }


  // Cast five-spoke 16x7. A shallow lug dish and nearly planar spokes
  // distinguish this wheel from flared multi-piece or deep-dish rims.
  function imprezaWheel(b,brakes,radial,ring,alloy,rotor){
    const lip=0xe3c777,champagne=0xd7b664,bronze=0x876839;
    ring([[.082,.188],[.084,.189],[.094,.190],[.096,.193]],'rim',champagne,44);
    ring([[.038,.074],[.062,.073],[.073,.067],[.076,.063],[.076,.030],[.081,.027]],'rim',alloy,36);
    // Radius, half-width, face depth in millimetres. A single smooth
    // sweep rolls each face over the edges, out to the cast rim seat.
    const stations=[[50,31,76],[60,30,79],[74,28.5,84],[92,27,89],[112,26,92.5],
      [134,25.5,94.5],[154,26,95.5],[169,28,95.5],[180,32,95],[188,39,93.5],[193,47,91]];
    const section=[[-1,-24],[-1,-6],[-.95,-2.9],[-.81,-.7],[-.58,0],[0,.55],
      [.58,0],[.81,-.7],[.95,-2.9],[1,-6],[1,-24]];
    for(let i=0;i<5;i++){
      const angle=tau*i/5,cs=Math.cos(angle),sn=Math.sin(angle);
      b.patch('rim',section.length-1,stations.length-1,(u,v)=>{
        const [r,w,d]=stations[Math.round(v*(stations.length-1))];
        const [t,s]=section[Math.round(u*(section.length-1))];
        return [(d+s)*.001,(cs*r-sn*w*t)*.001,(sn*r+cs*w*t)*.001];
      },u=>[1,-sn*(2*u-1),cs*(2*u-1)],champagne);
      // Recessed M12 hardware on a 100 mm bolt circle.
      const lug=x=>radial(x,.050,angle+Math.PI/5);
      rod(b,'rim',lug(.075),lug(.078),.014,bronze,10,.012);
      rod(b,'satin',lug(.077),lug(.079),.011,0x38302c,10);
      rod(b,'metal',lug(.078),lug(.088),.0086,0xd4d5d3,6,.0079);
      rod(b,'metal',lug(.0878),lug(.0896),.0076,0xd3d5d6,6,.005);
    }
    rod(b,'rim',[.073,0,0],[.081,0,0],.031,lip,28,.028);
    rod(b,'satin',[.080,0,0],[.082,0,0],.026,0x241f1d,24);
    b.face('marks',[[.083,-.029,.029],[.083,-.029,-.029],[.083,.029,-.029],[.083,.029,.029]],
      [1,0,0],white,labelUV('wheelCap'));
    const valve=(x,r)=>radial(x,r,Math.PI/5);
    rod(b,'trim',valve(.083,.189),valve(.099,.173),.004,black,7);
    rod(b,'metal',valve(.095,.177),valve(.101,.171),.0043,0xd7d6cc,7);
    // Fixed four-pot caliper. Leave enough depth for a rotating spoke
    // even at the narrowest part of the hub.
    const point=(a,r,x)=>[x,r*Math.sin(a),-r*Math.cos(a)];
    const casting=[[.86,.007],[1.065,.007],[1.094,.039],[1.062,.051],[.868,.055],[.733,.049],[.715,.042],[.727,.030]];
    brakes.patch('rim',12,casting.length-1,(u,v)=>{
      const [r,x]=casting[Math.round(v*(casting.length-1))];
      return point(mix(-.5,.45,u),rotor*(.912+(r-.912)*(.86+.14*Math.sin(Math.PI*u))),x);
    },(u,v)=>[Math.sin(Math.PI*v),Math.cos(Math.PI*v)*Math.sin(u-.5),-Math.cos(Math.PI*v)],0xb52b26);
    for(const t of [-.25,.19]){
      const p=point(t,rotor*.89,.05);
      rod(brakes,'rim',p,[.057,p[1],p[2]],.018,0xc63530,10,.016);
    }
    box(brakes,'rim',[.058,0,-rotor*.899],[.004,.071,.010],0xd5ccb7);
  }

  function fdWheel(b,brakes,radial,ring,rim,half){
    // Keisuke's first car wears a built-up five-spoke. Broad cast spokes
    // overlap a bolted flange inside a stepped, polished outer barrel.
    const cast=0xaab0b6,bright=0xeceeef,step=tau/5,front=[1,0,0];
    ring([[half*.89,rim+.004],[half*.97,rim+.002],[half*.99,rim-.002],[half*.982,rim-.006],[half*.93,rim-.009],
      [.083,.2035],[.081,.2005],[.080,.1965],[.068,.1950],[.0655,.1930]],'metal',bright,60);
    ring([[.0655,.1930],[.0655,.1745],[.0630,.1715],[.046,.1710]],'rim',cast,60);
    ring([[.046,.1710],[.040,.1930],[-half*.84,.202]],'rim',0x6b7074,48);
    // Ventilated disc and hat, clear behind the open spokes.
    ring([[-.004,.147],[.012,.147],[.012,.086],[.030,.083],[.030,.045]],'metal',0x84827c,44);
    for(const r of [.101,.116,.131])ring([[.0126,r+.0022],[.0126,r]],'trim',0x4b4a47,40);
    // Each spoke is waisted in front view, slightly dished in section and
    // fillets into both the hub and the flange.
    const wide=r=>.0198+.0125*(1-T.MathUtils.smoothstep(r,.050,.094))+.0125*T.MathUtils.smoothstep(r,.136,.186);
    const face=r=>.0640+.0075*((r-.108)/.078)**2;
    const section=[[-1,-.025],[-1.02,-.0075],[-.94,-.0018],[-.78,0],[0,.0006],[.78,0],[.94,-.0018],[1.02,-.0075],[1,-.025]];
    for(let i=0;i<5;i++){
      const a=i*step,at=(x,r,w)=>[x,r*Math.cos(a)-w*Math.sin(a),r*Math.sin(a)+w*Math.cos(a)];
      b.patch('rim',section.length-1,12,(u,v)=>{
        const [w,d]=section[Math.round(u*(section.length-1))],r=mix(.044,.1865,v);
        return at(face(r)+d,Math.sqrt(Math.max(0,r*r-(w*wide(r))**2)),w*wide(r));
      },u=>{
        const w=(2*u-1)**5;return [1-Math.abs(w)*.8,-w*Math.sin(a),w*Math.cos(a)];
      },cast);
      // Rounded foot of the spoke, sitting proud of the flange.
      b.patch('rim',8,2,(u,v)=>{
        const w=(2*u-1)*.94*wide(.1865);
        return at(face(.1865)-.0012-.011*v,Math.sqrt(.1865**2-w*w)+.0012*v,w);
      },[.2,Math.cos(a),Math.sin(a)],cast);
      const lug=a+step*.5,p=radial(0,.05715,lug),pin=x=>[x,p[1],p[2]];
      rod(b,'trim',pin(.050),pin(.0545),.0155,0x3a3d40,12,.0125);
      rod(b,'metal',pin(.050),pin(.066),.0092,0x9aa0a5,6,.0084);
      // Small piercing bolts hold the flange to the barrel, four between spokes.
      for(let j=0;j<4;j++){
        const t=lug+(j-1.5)*.166,q=radial(0,.1838,t),stud=x=>[x,q[1],q[2]];
        rod(b,'metal',stud(.0650),stud(.0692),.0040,0x8f979e,6,.0036);
      }
    }
    ring([[.044,.0745],[.050,.0735],[.0535,.0690],[.0545,.0400]],'rim',0xb4b9bd,45);
    ring([[.0545,.0370],[.0770,.0345],[.0805,.0315],[.0815,.0270],[.0820,.0010]],'rim',bright,28);
    b.face('marks',[[.083,-.019,.019],[.083,-.019,-.019],[.083,.019,-.019],[.083,.019,.019]],
      front,white,labelUV('wheelCap'));
    rod(b,'trim',[.066,0,.190],[.094,0,.186],.0036,black,7);
    // Four-piston aluminium caliper. It stays put while the spokes pass.
    const shoe=[[.006,.166],[.026,.168],[.034,.161],[.0355,.148],[.0355,.124],[.033,.110],[.014,.104]];
    brakes.patch('rim',12,shoe.length-1,(u,v)=>radial(...shoe[Math.round(v*(shoe.length-1))],-Math.PI*.5+(u-.5)*.98),
      (u,v)=>[1,0,-(1-2*v)],0xa5a8aa);
    for(const k of [-1,1])brakes.patch('rim',1,shoe.length-1,(u,v)=>{
      const [x,r]=shoe[Math.round(v*(shoe.length-1))];return radial(x*(1-u),r,-Math.PI*.5+k*.49);
    },[0,-k,0],0x8b8f92);
    for(const k of [-1,1]){
      const p=radial(0,.136,-Math.PI*.5+k*.235);
      rod(brakes,'rim',[.034,p[1],p[2]],[.0385,p[1],p[2]],.019,0xb3b6b8,16,.017);
    }
  }

  function wheelAssembly(b,brakes,c){
    const {id,s}=c,[radius,width,inches,spokes,alloy]=s.wheel,half=width/2,rim=inches*.0127;
    const radial=(x,r,a)=>[x,r*Math.cos(a),r*Math.sin(a)];
    function ring(section,mat,color,segments=64,outward=1){
      for(let i=1;i<section.length;i++){
        const [xa,ra]=section[i-1],[xb,rb]=section[i];
        b.patch(mat,segments,1,(u,v)=>radial(mix(xa,xb,v),mix(ra,rb,v),tau*u),
          (u)=>[outward*(ra-rb),outward*(xb-xa)*Math.cos(tau*u),outward*(xb-xa)*Math.sin(tau*u)],color);
      }
    }
    // One moulded sidewall and tread, with the same outer rolling radius
    // and section width as the physics model. Grooves are cut into the
    // profile so they catch grazing light at full steering lock.
    const depth=radius-rim;
    const wall=[[-half*.83,rim-.005,0],[-half*.934,rim+.011,.025],
      [-half*.977,rim+.018,.044],[-half*.990,rim+.020,.051],
      [-half,rim+depth*.49,.105],[-half*.968,radius-.023,.153],
      [-half*.887,radius-.009,.182],[-half*.790,radius-.002,.218],
      [-half*treadFraction,radius,.238]];
    const casing=wall.slice();
    for(const a of [-.48,-.16,.16,.48]){
      const x=a*half,t=.5+.39*a;
      casing.push([x-.004,radius,t-.013],[x-.0026,radius-.005,t-.008],
        [x+.0026,radius-.005,t+.008],[x+.004,radius,t+.013]);
    }
    for(const [x,r,t] of wall.reverse())casing.push([-x,r,1-t]);
    turnedSection(b,'tire',casing,white,56);
    if(id==='fc3s'||id==='bnr32')return periodWheel(b,brakes,c,ring,radial);
    if(id==='fd3s')return fdWheel(b,brakes,radial,ring,rim,half);
    // One-piece cast rim on the Type R.
    const lipMetal=0xc8a960,shoulder=rim-.012;
    ring([[half*.90,rim+.004],[half*.965,rim+.002],[half*.989,rim-.003],[half*.960,rim-.006],
      [half*.92,shoulder],[half*.80,shoulder-.003]],'rim',lipMetal);
    ring([[half*.80,shoulder-.003],[half*.58,shoulder-.004],[-half*.78,shoulder-.003]],'rim',0x7d6632);
    ring([[-half*.64,rim-.022],[half*.41,rim-.020]],'rim',0x46484c);
    const rotor=.147,rotorSteps=40;
    ring([[half*.25,rotor],[half*.31,rotor],[half*.31,rotor*.54],[half*.38,rotor*.48]],'metal',0x77766f,rotorSteps);
    for(const track of [.65,.79,.92])ring([[half*.322,rotor*track],[half*.322,rotor*(track-.010)]],'metal',0x5d5c57,rotorSteps);
    imprezaWheel(b,brakes,radial,ring,alloy,rotor);
  }

  function cockpit(b,person,c){
    const cabin=TougeRivalCabins[c.id];
    const cup=cabin.build(b,c);
    // All four cars use the same seated driver datum (1.34 m body height).
    // In that space the right glove touches the upper right arc of the rim.
    const grip=cabin.grip;
    const [paint,stripe]={
      fd3s:[0xefcd46,0x33302c],fc3s:[0xebebea,0xac2531],
      gc8:[0x365799,0xf0b746],bnr32:[0x444852,0xd9d8cd]
    }[c.id];
    return {cup,...buildDriver(person,{grip,paint,stripe,helmetZ:0})};
  }

  const create=staged(function* createRival(id){
    const s=TougeRivals.cars[id],c=coach(id,s),m=finishes(id,s),b=new GeometryBatch(m);
    yield;
    shell(b,c);yield;
    glazing(b,c);yield;
    bumper(b,c,-1);yield;
    bumper(b,c,1);yield;
    const upBatch=new GeometryBatch(m),downBatch=new GeometryBatch(m);
    const {tip,headlamp}=equipment(b,upBatch,downBatch,c);
    const {cup,driver,steerDriver}=cockpit(b,new GeometryBatch(m),c);yield;
    const group=new T.Group(),suspension=new T.Group(),body=b.build(s.trim+' coachwork');
    const controls=TougeRivalCabins[id].controls(m,body,c);
    const rollCenter=.36;
    group.name=s.name+' · '+s.trim;suspension.rotation.order='ZXY';suspension.position.y=rollCenter;body.position.y=-rollCenter;
    group.add(suspension);suspension.add(body);
    const raised=upBatch.build('Raised headlamps'),closed=downBatch.build('Flush headlamp doors');
    body.add(raised,closed);
    driver.position.y=s.height-1.34;body.add(driver);
    const rotating=new GeometryBatch(m),fixed=new GeometryBatch(m);wheelAssembly(rotating,fixed,c);
    const wheel=rotating.build(s.trim+' wheel'),caliper=fixed.build('Brake caliper');
    const wheels=[],front=s.frontZ,rear=front+s.wheelbase,radius=s.wheel[0],[frontTrack,rearTrack]=s.track.map(x=>x/2);
    for(const [i,axle] of [front,rear].entries())for(const side of [-1,1]){
      const hub=new T.Group(),mirror=new T.Group(),spin=wheel.clone();
      hub.position.set(side*s.track[i]/2,radius,axle);hub.name=i?'Rear hub':'Front knuckle';
      const brake=caliper.clone();
      if((id==='gc8'||id==='fd3s')&&side<0)brake.rotation.x=Math.PI;
      mirror.rotation.y=side<0?Math.PI:0;mirror.add(spin,brake);hub.add(mirror);group.add(hub);
      wheels.push({hub,spin,side,steers:!i});
    }
    let night=false,parked=false;
    function positionHeadlamps(){raised.visible=night||parked;closed.visible=!raised.visible;}
    const setNight=value=>{
      controls.night(value);
      night=!!value;positionHeadlamps();m.head.emissiveIntensity=night?1.12:.050;
      m.tail.emissiveIntensity=night?.48:id==='gc8'?.115:.06;
      if(m.stopLamp)m.stopLamp.emissiveIntensity=id==='gc8'?.022:0;
    };
    // The tread shoulder sweeps a larger radius at lock. Reserve that
    // difference at the front, plus 4 mm for the tilted arch and liner.
    const turnAllowance=Math.hypot(radius,s.wheel[1]*.5*treadFraction)-radius;
    const travel=archGap-.004,cushion=.004;
    function setMotion({speed=0,rpm=850,wheelAngle=0,rearWheelAngle=wheelAngle,steer=0,rearSteer=0,brake=0,bodyRoll=0,bodyPitch=0,suspensionOffsets,reversing=false}={}){
      controls.motion(steer,speed,rpm);
      steerDriver(controls.wheel);
      const frontTravel=travel-turnAllowance*T.MathUtils.smoothstep(Math.abs(steer),0,.36);
      let rise=0,scale=1,peak=0;
      if(suspensionOffsets)for(let i=0;i<wheels.length;i++){
        rise=Math.max(rise,(suspensionOffsets[i]||0)-(wheels[i].steers?frontTravel:travel));
      }
      for(let i=0;i<wheels.length;i++){
        const w=wheels[i],offset=suspensionOffsets?.[i]||0;
        const closing=bodyPitch*w.hub.position.z-bodyRoll*w.hub.position.x;
        const excess=closing+offset-rise-(w.steers?frontTravel:travel)+cushion;
        if(closing>0&&excess>0){
          // The rubber stop progressively takes load in the final 4 mm.
          const stopped=excess*excess/(excess+cushion);
          scale=Math.min(scale,Math.max(0,1-stopped/closing));
        }
        peak=Math.max(peak,closing);
        w.hub.position.y=radius+offset;w.spin.rotation.x=-w.side*(w.steers?wheelAngle:rearWheelAngle);
        w.hub.rotation.y=w.steers?steer:rearSteer;
      }
      // Half of the lost rotation is recovered as opposite-spring extension.
      // Only the sprung body moves. All four hubs keep their road contacts.
      const extension=(1-scale)*.5;
      suspension.position.y=rollCenter+rise+peak*extension;
      suspension.rotation.x=bodyPitch*(scale+extension);suspension.rotation.z=bodyRoll*(scale+extension);
      const brakePower=clamp(brake,0,1)*2.0;
      m.tail.emissiveIntensity=(night?.48:id==='gc8'?.115:.06)+brakePower;
      if(m.stopLamp)m.stopLamp.emissiveIntensity=id==='fd3s'?brakePower*.85:.022+brakePower;
      m.reverseLens.emissiveIntensity=reversing?1.25:.025;
    }
    setNight(false);
    return {group,body,driver,suspension,wheels,headlampPoses:[raised,closed],setNight,setMotion,setDisplayMode:value=>{parked=!!value;driver.visible=!parked;positionHeadlamps();},
      axles:{front,rear,frontTrack,rearTrack,halfTrack:(frontTrack+rearTrack)/2,radius},
      mounts:{cabin:controls.view,headlamp,
        tailLamp:[c.W*.69,c.L+.12],bonnetEye:[.14,c.top(c.h.cabin[0],0)[1]+.25,c.h.cabin[0]],bonnetLook:[.14,.57,-30],shadowSize:[s.width+.59,s.length+.44],cup},
      exhaustOutlets:[{position:tip,direction:[0,0,1]}]};
  });
  window.TougeRivalModels={create,shapes};
})();
