/* Coachwork stations, glazing and road equipment for the four Akina rivals.
   Metres, positive X to the driver's right, nose towards negative Z. */
(() => {
  'use strict';
  const {GeometryBatch,box,rod,tube,texture,laminatedGlass,staged,heatedHatch,sealedBeam,combinationLens,buildDriver,tireCompound,turnedSection}=TougeCarGeometry;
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
      cabin:[-.813,-.099,.617,1.710],rail:[.988,.767,.741,.950],roofDrop:.050,noseRound:.265,tailRound:.258,soft:.062,sill:.141,
      nose:[[.100,.059],[.128,.046],[.146,.047],[.161,.055],[.202,.047],[.324,.013],
        [.389,.004],[.434,.013],[.487,.065],[.534,.138],[.63,.207]],
      chin:[.043,.046,.93],plate:[0,.338,.0046],archLip:.0014,
      post:[1.741,1.689],postWidth:[.161,.104],quarter:[2.92,2.54],wing:[.933,1.032,.729,.226,.601],tip:.565
    },
    fc3s:{
      // S5. A high, nearly level scuttle and a short roof sit above a low
      // square lamp panel. The fender peaks are separate from the bonnet.
      cuts:[[-1,.932,.565,.563],[-.942,.969,.628,.613],[-.824,.984,.708,.660],[-.68,.996,.758,.706],
        [-.555,1,.781,.736],[-.407,.967,.796,.770],[-.272,.953,.808,.787],[-.12,.946,.815,.795],
        [.13,.944,.826,.806],[.33,.958,.835,.824],[.46,.989,.843,.835],[.57,1,.847,.841],
        [.682,.991,.844,.842],[.80,.972,.834,.838],[.913,.966,.818,.822],[1,.943,.774,.791]],
      cabin:[-.738,.017,.827,1.793],rail:[.957,.762,.739,.932],roofDrop:.046,noseRound:.150,tailRound:.128,soft:.042,sill:.154,
      nose:[[.134,.047],[.159,.038],[.201,.056],[.230,.053],[.320,.036],[.354,.019],[.360,.016],[.365,.019],[.374,.009],[.408,.003],[.431,.005],[.442,.013],[.449,.016],[.460,.013],[.485,.019],[.548,.061],[.615,.104]],
      tail:[[.173,.079],[.201,.070],[.222,.086],[.246,.094],[.275,.058],[.310,.033],[.330,.026],
        [.339,.029],[.346,.023],[.353,.026],[.368,.017],[.393,.012],[.399,.015],[.415,.010],[.442,.009],
        [.457,.014],[.484,.084],[.511,.085],[.658,.097],[.708,.099],[.766,.103],[.846,.123]],
      chin:[.068,.045,.97],plate:[.310,.279,-.002],archLip:.00638,
      post:[1.789,1.734],postWidth:[.41,.227],wing:[.897,.884,.712,.173,.665],tip:-.559
    },
    gc8:{
      // Version V two-door, std. narrow body. Stations follow the cowl,
      // wheel crowns, belt crease and boot lid of the late Type R.
      cuts:[[-1,.898,.640,.639],[-.947,.953,.689,.703],[-.837,.982,.731,.748],[-.686,.995,.783,.792],[-.567,1,.807,.816],[-.420,.981,.849,.849],[-.248,.969,.869,.875],[.014,.968,.886,.893],[.258,.977,.901,.910],[.492,.995,.923,.924],[.590,1,.929,.928],[.732,.991,.936,.936],[.846,.976,.932,.932],[.934,.954,.902,.919],[1,.928,.833,.887]],
      cabin:[-.969,-.189,1.011,1.635],rail:[.991,.766,.731,.987],roofDrop:.053,noseRound:.183,tailRound:.164,soft:.051,sill:.156,
      nose:[[.134,.055],[.161,.042],[.204,.033],[.251,.027],[.321,.033],[.392,.024],[.427,.016],[.449,.005],[.469,.003],[.487,.007],[.501,.019],[.514,.054],[.555,.058],[.627,.081],[.669,.105],[.720,.134]],
      tail:[[.158,.092],[.232,.080],[.278,.083],[.338,.051],[.403,.019],[.451,.013],[.469,.017],[.475,.021],[.483,.009],[.503,.005],[.531,.004],[.549,.006],[.566,.011],[.581,.038],[.588,.061],[.688,.060],[.791,.061],[.876,.085],[.939,.107]],
      chin:[.068,.032,.76],plate:[0,.322,.003],archLip:.0082,
      post:[1.583,1.529],postWidth:[.032,.036],quarter:[2.500,1.969],wing:[.925,1.243,.584,.198,.608],tip:-.394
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
      cabin:[-.867,-.135,.844,1.539],rail:[.964,.781,.773,.921],roofDrop:.033,
      noseRound:.149,tailRound:.138,soft:.030,sill:.175,
      nose:[[.141,.069],[.169,.043],[.191,.044],[.202,.033],[.232,.026],[.254,.030],
        [.359,.012],[.421,.009],[.467,.008],[.487,.015],[.495,.032],[.499,.040],
        [.510,.044],[.593,.070],[.632,.079],[.640,.085],[.695,.112],[.765,.159]],
      tail:[[.219,.049],[.231,.047],[.242,.025],[.257,.018],[.277,.017],[.289,.026],[.297,.034],
        [.33,.026],[.386,.015],[.465,.0075],[.496,.009],[.508,.014],[.52,.024],[.529,.056],
        [.542,.068],[.565,.068],[.690,.080],[.760,.089],[.800,.104],[.826,.115],[.889,.155]],
      chin:[.071,.0324,.972],plate:[0,.343,-.00051],archLip:.0041,
      post:[1.714,1.59],postWidth:[.071,.067],quarter:[2.383,1.918],wing:[.913,1.094,.756,.196,.704],tip:-.541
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
    const cornerHeight=z=>h.soft*(1.75-.33*Math.exp(-((Math.abs(z)-1.20)**2)/.09));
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
        // Bumper waist, shallow shelf and near-vertical back panel.
        return interpolate([[.155,.093],[.196,.058],[.277,.021],[.391,.002],[.444,.012],
          [.476,.028],[.506,.066],[.527,.078],[.563,.083],[.656,.091],[.742,.115],[.813,.147]],y,1);
      }
    }
    function endZ(z,q){
      const n=clamp(Math.abs(q),0,1);
      // Round the end in plan all the way into the longitudinal side skin.
      const r=id==='bnr32'?1.0002:id==='fc3s'&&z>0?1.0006:z<0?1.007:1.04;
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
      if(id==='gc8'){
        // Two shallow swages run forward from the scuttle. The centre of
        // the bonnet descends to a low leading edge above the grille.
        const hood=T.MathUtils.smoothstep(-station,.83,1.02);
        const rib=.53+.16*clamp((station+2.15)/1.22,0,1);
        const sweep=T.MathUtils.smoothstep(-station,1.12,2.15);
        y=mix(center,edge,f)+(.021-.008*sweep)*(1-n*n)
          +hood*(.011*Math.exp(-(((n-rib)/.074)**2))-.006*Math.exp(-(((n-.22)/.29)**2)))*(1-n**6);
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
        const depth=.040*T.MathUtils.smoothstep(z,-.928,-.864)*(1-T.MathUtils.smoothstep(z,-.824,-.573));
        const inlet=T.MathUtils.smoothstep(y,.190,.292)*(1-T.MathUtils.smoothstep(y,.397,.493));
        tuck=(.094-.064*arch)*(1-t)**2+(.022-.019*arch)*hollow(.26,.19)+depth*inlet;
        // The fender's low crown sits only a few centimetres above the
        // tread. Retain the rolled edge above both wheel wells.
        tuck-=.0006*arch*hollow(.656,.153);
      }
      else if(id==='fc3s'){
        // A relatively flat door meets two angular box flares. Pull in the
        // panel above each flare, leaving a straight break in the sky reflection.
        const swell=T.MathUtils.smoothstep(z,-1.96,-1.48)*(1-T.MathUtils.smoothstep(z,-1.04,-.67))
          +T.MathUtils.smoothstep(z,.44,.95)*(1-T.MathUtils.smoothstep(z,1.51,2.03));
        const fold=z<0?.663+.045*(z+1.20):.704+.023*(z-1.17);
        const above=T.MathUtils.smoothstep(y,fold-.042,fold+.073);
        tuck=.044*(1-t)**2+.005*hollow(.31,.30)+.006*hollow(.61,.13)
          +swell*(.014*(1-T.MathUtils.smoothstep(y,.236,.47))+.019*above*(1-T.MathUtils.smoothstep(t,.827,1)));
      }
      else if(id==='gc8'){
        const mid=T.MathUtils.smoothstep(z,-1.45,-.91)*(1-T.MathUtils.smoothstep(z,.97,1.43));
        const wing=1-T.MathUtils.smoothstep(overWheel,.23,.62);
        const fender=Math.hypot(overWheel,y-s.wheel[0]);
        const bead=Math.exp(-(((fender-.363)/.044)**2));
        const overhang=T.MathUtils.smoothstep(-z,1.54,1.95)+T.MathUtils.smoothstep(z,1.55,1.98);
        const lip=T.MathUtils.smoothstep(y,.545,.737);
        tuck=(.069-.040*wing)*(1-t)**2+.015*mid*hollow(.264,.148)
          +.009*mid*hollow(.628,.176)+.020*hollow(.91,.179)+.007*(1-bead)*wing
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
        const stand=.006+.020*rearWing+.010*frontWing;
        const upper=T.MathUtils.smoothstep(y,line-.032,line+.073);
        // A narrow pressed shoulder disappears into the rear haunch.
        const beltPress=.0062*rearWing*hollow(line+.043,.032);
        const contour=.012*Math.exp(-(((y-(line-.093))/.115)**2));
        tuck=waist+.013*(1-pressing)*hollow(.47,.24)+stand*upper+beltPress+
          pressing*(.013*(1-T.MathUtils.smoothstep(y,.25,.50))+contour*(1-upper)-.00685);
      }
      return width(z)-tuck*T.MathUtils.smoothstep(1-t,0,.085)-cornerWidth(z)*fillet;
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
      const glassHeight=[front[1],s.height-.027-h.roofDrop*n2,s.height-.035-h.roofDrop*n2,rear[1]];
      if(id==='gc8'){
        // The rake of the screen relaxes into the long curved header.
        // The C-pillar rolls under and narrows behind the rear seats.
        const arc=(u,a,b,ma,mb)=>mix(a,b,u*u*(3-2*u))+u*(1-u)*((1-u)*ma-u*mb);
        const shoulder=.036*n**9,peak=s.height-h.roofDrop*n2-shoulder;
        const header=peak-.057-.002*n2,run=stations[j+1]-stations[j];
        const brow=peak-.062-.008*n2;
        let y;
        if(j===0)y=arc(t,front[1],brow,.754*run,.385*run);
        if(j===1){
          const crown=.475;
          // Endpoint tangents stay within three times the rise so the
          // roof peaks at the homologated height without overshoot.
          y=t<=crown?arc(t/crown,brow,peak,.289*run*crown,0):
            arc((t-crown)/(1-crown),peak,header,0,-.241*run*(1-crown));
        }
        if(j===2)y=arc(t,header,rear[1],(-.523+.028*n2)*run,(-.675-.056*n2)*run);
        const width=mix(widths[j],widths[j+1],t)+[.012,.008,.016][j]*Math.sin(Math.PI*t);
        return [q*width,y,z];
      }
      if(id==='fc3s'){
        // Keep the angular A-post, flatten the centre of the roof, and
        // blend its back into the tilted sides of the one-piece liftback.
        const peak=s.height-h.roofDrop*n2-.019*n**9;
        const peakDrop=.040*n**7;
        const header=peak-.034-peakDrop,rail=peak-.032-peakDrop;
        const arc=(a,b,m0,m1)=>mix(a,b,t*t*(3-2*t))+t*(1-t)*(m0*(1-t)-m1*t);
        const span=stations[j+1]-stations[j];
        const y=j===0?arc(front[1],header,.656*span,.277*span):
          j===1?arc(header,rail,.140,-.125):arc(rail,rear[1],-.301*span,-.446*span)-.066*n**7*Math.sin(Math.PI*t);
        const swell=j===2?.017:.011;
        return [q*(mix(widths[j],widths[j+1],t)+swell*Math.sin(Math.PI*t)),y,z];
      }
      if(id==='bnr32'){
        // Round into both headers over the last handspan of the glass.
        // Preserve a long, shallow cap. The upper rail rolls under at the
        // very outside of the roof, away from the sightline through the door.
        const cap=(y,drop)=>s.height-y-h.roofDrop*n2-drop*n**10;
        const header=cap(.030,.022),rail=cap(.040,.024);
        const entry=.131-.022*n2,exit=-.147+.023*n2;
        const arc=(a,b,m0,m1)=>mix(a,b,t)+t*(1-t)*((m0-b+a)*(1-t)-(m1-b+a)*t);
        const y=j===0?arc(front[1],header,.472,.330)-.050*(t**9-t**4):
          j===1?arc(header,rail,entry,exit):
          arc(rail,rear[1],-.320,-.421)+.045*((1-t)**4-(1-t)**9);
        return [q*(mix(widths[j],widths[j+1],t)+.009*Math.sin(Math.PI*t)),y,z];
      }
      const bow=(j===1?.031:j===0?.030:.045)*Math.sin(Math.PI*t)*(1-.37*n2);
      const roll=j===0?.075*(t**4-t**9):0;
      const radius=.060;
      const crownTurn=radius*n**9*(j===1?1:j===0?t:1-t);
      if(j===2){
        // The FD's bubble starts falling at the painted roof header. Carry
        // the roof tangent into the glass, then run out above the tail panel.
        const header=glassHeight[2]-radius*n**9,sill=glassHeight[3],drop=sill-header;
        const run=stations[3]-stations[2],roofRun=stations[2]-stations[1];
        const entry=run*(-.008-.031*Math.PI*(1-.37*n2))/roofRun,exit=run*(-.435+.115*n2);
        const y=mix(header,sill,t)+t*(1-t)*((entry-drop)*(1-t)-(exit-drop)*t);
        return [q*(mix(widths[2],widths[3],t)+.010*Math.sin(Math.PI*t)),y,z];
      }
      return [q*(mix(widths[j],widths[j+1],t)+.010*Math.sin(Math.PI*t)),mix(glassHeight[j],glassHeight[j+1],t)+bow+roll-crownTurn,z];
    }
    function belt(z){
      const a=h.cabin[0]+.12,b=h.cabin[3]-.134;
      return mix(h.rail[0],h.rail[3],clamp((z-a)/(b-a),0,1));
    }
    function sidePane(k,p,t){
      const j=Math.min(2,Math.floor(p));
      let z=mix(h.cabin[j]+shifts[j],h.cabin[j+1]+shifts[j+1],p-j);
      // Painted C pillar rolls rearward from the roof into the haunch.
      // Carry the same diagonal into the side return of the rear glass.
      if(id==='fd3s')z+=.338*Math.max(0,1-Math.abs(p-2));
      const a=roof(p,k),b=top(z,k*belt(z));
      const v=between(b,a,t),height=a[1]-b[1];
      const bow=id==='gc8'?.027*T.MathUtils.smoothstep(height,0,.28):
        id==='bnr32'?.018*T.MathUtils.smoothstep(height,0,.25):.021;
      const turn=id==='fd3s'?T.MathUtils.smoothstep(height,0,.14):1;
      v[0]+=k*bow*Math.sin(Math.PI*t)*turn;return v;
    }
    return {id,s,h,L,W,width,top,side,sideStation,face,roof,belt,sidePane,sillAt};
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
        for(const [y,color] of [[132,'#a6aaab'],[125,'#252728'],[128,'#53595b']]){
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
  // Silvered bowl seen through pressed glass. Broad facets pick up the
  // darker horizon, with much finer vertical prisms in front. The separate
  // sealed-beam map still drives the warm filament when the lights are on.
  function reflectorGlass(sealed){
    return texture(384,224,(ctx,w,h)=>{
      const gradient=(x0,y0,x1,y1,stops)=>{
        const g=ctx.createLinearGradient(x0,y0,x1,y1);
        for(const [t,color] of stops)g.addColorStop(t,color);
        return g;
      };
      ctx.fillStyle='#d1d8db';ctx.fillRect(0,0,w,h);
      const segments=sealed?12:17;
      for(let i=0;i<segments;i++){
        const x=i*w/segments,step=w/segments,lean=(i+.5)/segments-.5;
        const horizon=.45+.087*Math.cos(6*lean)+.045*Math.sin(i*4.3);
        ctx.fillStyle=gradient(x,0,x+step*lean*.64,h,[
          [0,'#454f58'],[.07,'#dfe7eb'],[.17,'#fffefa'],[.26,'#b4c2cb'],
          [horizon-.095,i%3?'#e7eeee':'#a0a8aa'],[horizon-.04,'#68747b'],
          [horizon,'#45484b'],[horizon+.035,'#a6b6bf'],[horizon+.10,'#fcfefb'],
          [.738,'#c5cdd5'],[.85,'#fffefa'],[1,'#797f82']
        ]);
        ctx.fillRect(x,0,step+1,h);
        ctx.fillStyle='rgba(251,253,255,.54)';ctx.fillRect(x+step*.14,0,2,h);
        ctx.fillStyle='rgba(48,60,65,.34)';ctx.fillRect(x+step*.92,0,2,h);
      }
      ctx.save();ctx.translate(w*.5,h*.52);
      const r=sealed?35:24,cap=ctx.createRadialGradient(-r*.28,-r*.29,1,0,0,r);
      for(const [p,col] of [[0,'#fffdf2'],[.27,'#dcddda'],[.6,'#9ba2a7'],[.84,'#555c62'],[.91,'#e5ebee'],[1,'#707678']])cap.addColorStop(p,col);
      ctx.fillStyle=cap;ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.fill();
      ctx.strokeStyle='rgba(232,239,239,.48)';ctx.lineWidth=3;
      for(let i=0;i<4;i++){
        ctx.beginPath();ctx.ellipse(0,0,48+i*21,39+i*14,0,0,tau);ctx.stroke();
      }
      ctx.restore();
      if(sealed){
        ctx.save();ctx.translate(w*.5,h*.52);
        for(let i=0;i<32;i++){
          ctx.rotate(tau/32);
          const b=.22+.12*Math.cos(i*4.4);
          ctx.fillStyle=(i%2?'rgba(8,14,23,':'rgba(247,252,255,')+b+')';
          ctx.beginPath();ctx.moveTo(34,0);ctx.lineTo(171,0);ctx.lineTo(176,20);ctx.lineTo(37,4);ctx.fill();
        }
        ctx.restore();
        for(const y of [0,.24,.5,.76]){
          ctx.fillStyle=gradient(0,y*h,0,(y+.24)*h,[[0,'#2537479c'],[.15,'#ffffff43'],[.89,'#ffffff05'],[1,'#12182098']]);
          ctx.fillRect(0,y*h,w,.24*h);
        }
      }
      const pitch=sealed?9:13;
      for(let x=0;x<w;x+=pitch){
        ctx.fillStyle=gradient(x,0,x+pitch,0,[[0,'rgba(45,56,66,.61)'],[.31,'rgba(115,137,147,.10)'],
          [.56,'rgba(253,254,255,.22)'],[.81,'rgba(255,255,255,.63)'],[1,'rgba(37,48,57,.43)']]);
        ctx.fillRect(x,0,pitch,h);
      }
      for(let y=0;y<h;y+=sealed?10:21){
        ctx.fillStyle='rgba(23,35,39,.20)';ctx.fillRect(0,y,w,1.5);
        ctx.fillStyle='rgba(252,254,254,.41)';ctx.fillRect(0,y+2,w,1);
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
      // The indicator bends from the garnish around to the quarter.
      const corner=(u,v,layer)=>{
        const t=Math.max(0,(u-.65)/.35),z=c.L-.054*t;
        const end=1-.56*T.MathUtils.smoothstep(t,.42,1),y=.597+(v-.5)*.139*end;
        if(u<=.65)return at(k*mix(.811,1,u/.65),y,-layer);
        return c.side(k,z,y,layer+.002);
      };
      const outward=u=>[k*u,0,1-u];
      b.patch('satin',24,6,(u,v)=>corner(u,1.075*v-.035,.0010),outward,0x211b1c);
      b.patch('amber',24,6,(u,v)=>corner(.024+.954*u,.049+.902*v,.0018),outward,0xd48d59);
      // The round amber cell sits under the continuous ribbed corner lens.
      const optic=(u,r,d)=>corner(.232+.151*r*Math.cos(tau*u),
        .495+.312*r*Math.sin(tau*u),d);
      b.patch('satin',24,2,(u,v)=>optic(u,1.08-.19*v,.0033+.0006*v),out,0x6a3419);
      b.patch('amber',24,4,(u,v)=>optic(u,.90*v,.0054-.0014*v*v),out,0xffe5a8,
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
      return c.face(1,(x-.5)*.220*size,.778+(y-.5)*.039*size,-d);
    };
    b.patch('satin',16,6,(u,v)=>third(u,v,1.025,.003),out,blackSeal);
    b.patch('tail',16,6,(u,v)=>third(u,v,.908,.005),out,0xdc858e);
    const key=c.face(1,0,.724,-.003);
    rod(b,'satin',key,[key[0],key[1],key[2]+.005],.018,blackSeal,20);
    rod(b,'metal',[key[0],key[1],key[2]+.005],[key[0],key[1],key[2]+.007],.009,0x999993,16);
    box(b,'trim',[key[0],key[1],key[2]+.008],[.002,.011,.002],blackSeal);
    // A narrow painted waist moulding with a shadow underneath follows
    // the rear fascia and wraps onto both sides of the bumper.
    for(const [y,r,col] of [[.339,.0011,0xafaeaa],[.399,.0011,0x949595]]){
      tube(b,'trim',seq(64,t=>c.face(1,2*t-1,y,-.002)),r,col,5);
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
      m.hatchGlass.color.setHex(0x22303a);m.sideGlass.opacity=.58;
    }
    if(id==='bnr32'){
      Object.assign(m.paint,{roughness:.26,metalness:.22,clearcoat:1,clearcoatRoughness:.075,envMapIntensity:1.15});
      m.hatchGlass.color.setHex(0x34424a);m.hatchGlass.opacity=.42;
      m.sideGlass.color.setHex(0x34414a);m.sideGlass.opacity=.35;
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
      m.sideGlass.opacity=.39;m.paint.clearcoatRoughness=.082;
    }
    if(id==='gc8'){
      // Sonic Blue Mica, neutral lacquer over the metallic base coat.
      m.paint.color.setRGB(.94,1.74,2.13);
      Object.assign(m.paint,{metalness:.32,roughness:.223,clearcoatRoughness:.091});
      m.rim.color.setRGB(1.48,1.45,1.37);
      m.rim.roughness=.235;
      m.hatchGlass.opacity=.67;
      m.sideGlass.opacity=.55;
      m.glass.opacity=.385;
      m.tail.color.setRGB(2.50,.018,.093);
      m.tail.emissive.setHex(0xff1426);
      m.tail.roughness=.137;
      m.stopLamp=m.tail.clone();m.stopLamp.emissiveIntensity=.022;
      m.reverseLens.color.setRGB(3.9,4.13,4.26);
      m.reverseLens.roughness=.122;
      m.markerLens.color.setRGB(3.77,3.94,4.13);
      m.head.color.setRGB(1.39,1.46,1.55);
      m.head.metalness=.36;
      m.head.roughness=.112;
      m.amber.color.setRGB(2.63,.739,.036);
      m.marks.color.setRGB(1.30,1.28,1.27);
    }
    Object.assign(m,TougeRivalCabins[id].finishes(std));
    m.paint.userData.lacquer=true;return m;
  }
  const sideRows=15,flangeRows=3,archGap=.033,treadFraction=.67;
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
      if(c.id==='fd3s')points.push(...seq(10,u=>mix(-.94,-.78,u)));
      const cuts=[...new Set(points)].sort((a,b)=>a-b);
      const nu=cuts.length-1,station=u=>cuts[Math.round(u*nu)];
      const floor=cuts.map(bottom),edge=cuts.map(z=>top(z,1)[1]);
      const paint=b.buffer('paint'),first=paint.p.length,nv=sideRows;
      b.patch('paint',nu,nv,(u,v)=>{
        const i=Math.round(u*nu);
        return side(k,cuts[i],mix(floor[i],edge[i],1-(1-v)**1.82));
      },(u,v)=>[k,2*T.MathUtils.smoothstep(v,.66,1),Math.sign(station(u))*.22],s.paint);
      // Sampling tangents on the full stamping keeps the shoulder highlight
      // level across each wheel cut, even at the near-vertical ends.
      const along=new T.Vector3(),rise=new T.Vector3(),n=new T.Vector3();
      for(let i=0;i<=nu;i++){
        const z=cuts[i],lo=Math.max(-L,z-.002),hi=Math.min(L,z+.002);
        const before=top(lo,1)[1]-edge[i],after=top(hi,1)[1]-edge[i];
        for(let j=0;j<=nv;j++){
          const p=first+(i+j*(nu+1))*3,y=paint.p[p+1];
          along.fromArray(side(k,hi,y+after)).sub(n.fromArray(side(k,lo,y+before)));
          rise.fromArray(side(k,z,Math.min(edge[i],y+.0008))).sub(n.fromArray(side(k,z,y-.0008)));
          n.crossVectors(rise,along).normalize().multiplyScalar(k).toArray(paint.n,p);
        }
      }
      b.patch('paint',nu,flangeRows,(u,v)=>{
        const z=station(u);return top(z,k*mix(belt(z),1,v));
      },up,s.paint);
      // The lower pressed flange is tucked on the Mazdas. Both AWD cars
      // have a pronounced molded step between the lower wheel returns.
      const start=axles[0]+arch+.013,end=axles[1]-arch-.013;
      const profile={
        fd3s:[[.079,0],[.047,.015],[.027,.037],[.017,.042],[.002,.040],[-.004,.030]],
        fc3s:[[.090,0],[.066,.008],[.037,.023],[.022,.024],[.008,.022],[0,.015]],
        gc8:[[.121,0],[.102,.005],[.072,.026],[.055,.046],[.042,.055],[.023,.060],[.010,.058],[.002,.049],[-.003,.039]],
        bnr32:[[.083,0],[.065,.013],[.033,.034],[.017,.035],[.006,.032],[0,.022]]
      }[c.id];
      const rocker=(u,v)=>{
        const [y,x]=profile[Math.round(v*(profile.length-1))];
        const z=mix(start,end,u),flare=Math.min(1,Math.abs(u-.5)*2)**6;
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
      b.patch('paint',34,dir<0?28:26,(u,v)=>{
        const q=2*u-1, seamZ=cabinZ+(dir<0?.120:-.134)*q*q,z=mix(dir*L,seamZ,v);
        return top(z,q*belt(z));
      },up,s.paint);
    }
    // Preserve the original underside height, clear of the fitted footwells.
    box(b,'trim',[0,.195,0],[s.width*.67,.020,s.length*.74],0x232529);
    for(const a of axles)box(b,'trim',[0,radius,a],[s.width*.67,.25,.52],0x27292a);
  }
  function fdLiftback(b,c){
    // The launch brochure's rear studio photograph shows one tempered pane
    // wrapping to the belt behind both doors. Its sides are part of the hatch.
    const {roof,sidePane,top,h,s}=c,edge=.78;
    function surface(q,t){
      const k=Math.sign(q)||1,n=Math.abs(q),p=2+t;
      const roll=T.MathUtils.smoothstep(t,0,.17)*(1-T.MathUtils.smoothstep(t,.87,1));
      const from=edge-.17*roll,to=edge+.15*roll;
      const upper=a=>roof(p,k*a/edge),flank=a=>sidePane(k,p,(1-a)/(1-edge));
      if(n<=from)return upper(n);
      if(n>=to)return flank(n);
      // Match the tangents of the crown and the turned-down side so an
      // environment reflection can travel across either side of the glass.
      const a=upper(from),b=flank(to),da=upper(from-.001),db=flank(to+.001);
      const v=(n-from)/(to-from),span=(to-from)/.001;
      return a.map((x,i)=>mix(x,b[i],v*v*(3-2*v))+
        span*v*(1-v)*((x-da[i])*(1-v)-(db[i]-b[i])*v));
    }
    // One UV field carries the heater lines across the return. The ceramic
    // border rounds the four corners inside a narrow painted bonding flange.
    const body=[1,0,1,0],bond=[.985,.016,.987,1],clear=[.962,.044,.957,1.03];
    function opening([width,header,sill,radius],u,v){
      const s=-Math.cos(Math.PI*u),n=Math.abs(s),q=s*width;
      const corner=clamp((n-.76)/.24,0,1),arc=1-Math.sqrt(1-corner*corner);
      const from=header+radius*(.023*n*n+.090*arc),to=sill-radius*(.034*n*n+.059*arc);
      return [q,mix(from,to,v)];
    }
    b.patch('hatchGlass',70,24,(u,v)=>surface(...opening(clear,u,v)),
      u=>[(-Math.cos(Math.PI*u))**5,1,.55],white,(u,v)=>[(1-Math.cos(Math.PI*u))*.5,v]);
    for(const [outside,inside,material,color] of [[body,bond,'paint',s.paint],[bond,clear,'satin',0x25292a]]){
      for(const [steps,edgeUV] of [[70,t=>[t,0]],[24,t=>[1,t]],[70,t=>[1-t,1]],[24,t=>[0,1-t]]]){
        b.windowFrame(material,steps,3,(u,v)=>{
          const uv=edgeUV(u);
          return surface(...between(opening(outside,...uv),opening(inside,...uv),v));
        },u=>[(-Math.cos(Math.PI*edgeUV(u)[0]))**5,1,.55],color);
      }
    }
    // The hinge line turns around the door pillar into the hatch-to-quarter
    // gap. Continue the same gap onto the short painted portion of the lid.
    for(const k of [-1,1]){
      const points=seq(32,u=>surface(k*u,0)).concat(seq(36,t=>surface(k,t)).slice(1));
      const start=h.cabin[3]-.134;
      for(let i=1;i<=20;i++){
        const v=i/20,z=mix(start,c.L-.017,v);
        points.push(top(z,k*mix(c.belt(start),.715,v*v*(3-2*v))));
      }
      for(const p of points){p[1]+=.0012;}
      tube(b,'trim',points,.0018,0x48463b,6);
    }
    const glass=(t,q,rise)=>{
      const a=surface(q,t);a[1]+=rise;a[2]+=.39*rise;return a;
    };
    const boss=top(h.cabin[3]+.015,-.346,.004),pivot=[boss[0],boss[1]+.021,boss[2]];
    rod(b,'satin',boss,pivot,.015,black,12);
    tube(b,'satin',[pivot,glass(.91,-.32,.024),glass(.68,-.49,.020),glass(.62,-.53,.015)],.007,0x3a3c3a,8);
    tube(b,'trim',seq(18,v=>glass(mix(.81,.397,v),mix(-.397,-.68,v),.009)),.0065,0x212425,7);
  }
  // The top of the pillar and the hatch must end at the same roof station.
  function fcJamb(h,v){
    const curve=.024*Math.exp(-v/.071)+.036*Math.exp(-(1-v)/.084);
    const post=mix(h.post[0]+h.postWidth[0],h.post[1]+h.postWidth[1],v)+curve;
    return mix(post,2,Math.max(0,(v-.816)/.184)**3.6);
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
      const roll=.105*T.MathUtils.smoothstep(t,0,.18)*(1-T.MathUtils.smoothstep(t,.83,1));
      if(Math.abs(n-turn)>=roll)return flank(k,n,t);
      // A tangent-matched bend joins the broad backlight to its turned-down
      // side. The front frame and the lower bonded edge keep their hard points.
      const lo=turn-roll,hi=turn+roll,u=(n-lo)/(hi-lo),delta=.001;
      const a=flank(k,lo,t),ap=flank(k,lo-delta,t),z=flank(k,hi,t),zp=flank(k,hi+delta,t);
      return a.map((v,i)=>mix(v,z[i],u*u*(3-2*u))
        +2*roll/delta*u*(1-u)*((v-ap[i])*(1-u)-(zp[i]-z[i])*u));
    }
    function bonded(q,t,inset) {
      const end=T.MathUtils.smoothstep(Math.abs(q),.81,1)**2;
      const p=pane(q*(1-.066*inset),mix(inset*(.020+.071*end),1-inset*(.021+.127*end),t));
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
      for(const [from,to,finish,color] of [[0,.64,'paint',s.paint],[.64,1,'satin',seal]]){
        b.windowFrame(finish,count,2,(u,v)=>{
          const [x,t]=path(u),inset=mix(from,to,v);
          const q=t===0?mix(frontEdge(x),x,inset):x;
          return bonded(q,t,inset);
        },u=>[path(u)[0],1,.55],color);
      }
    }
  }
  function imprezaBacklight(b,c){
    // The fixed pane has four small-radius corners. Follow the same outline
    // with the glass, its molded rubber lip and the painted metal surround.
    function outline(x,v,seal){
      const half=mix(.947,.937,v)+.017*seal,cap=.026-.014*seal,foot=.970+.015*seal;
      const rx=.075+.013*seal,ry=.067+.012*seal;
      let q=x*half,t=mix(cap,foot,v);
      const cx=half-rx,cy=v<.5?cap+ry:foot-ry;
      const dx=Math.max(0,(Math.abs(q)-cx)/rx),dy=Math.max(0,(v<.5?cy-t:t-cy)/ry);
      const distance=Math.hypot(dx,dy);
      if(distance>1){
        q=Math.sign(q)*(cx+rx*dx/distance);
        t=cy+Math.sign(t-cy)*ry*dy/distance;
      }
      return [q,t];
    }
    const at=([q,v])=>c.roof(2+v,q);
    const corners=[outline(-1,0,0),outline(1,0,0),outline(-1,1,0),outline(1,1,0)];
    const face=[0,1,1],across=36,down=16;
    b.patch('hatchGlass',across,down,(u,v)=>{
      const x=2*u-1,cap=between(outline(x,0,0),outline(x,1,0),v);
      const sides=between(outline(-1,v,0),outline(1,v,0),u);
      const rectangle=between(between(corners[0],corners[1],u),between(corners[2],corners[3],u),v);
      return at([cap[0]+sides[0]-rectangle[0],cap[1]+sides[1]-rectangle[1]]);
    },face,white);
    for(const [steps,edge] of [[across,u=>[2*u-1,0]],[across,u=>[2*u-1,1]],
      [down,u=>[-1,u]],[down,u=>[1,u]]]){
      for(const mat of ['satin','paint'])b.windowFrame(mat,steps,3,(u,v)=>{
        const [x,t]=edge(u),rim=outline(x,t,1),rubber=mat==='satin';
        const p=at(rubber?between(outline(x,t,0),rim,v):between(rim,[x,t],v));
        if(rubber){const bead=.0016*Math.sin(Math.PI*v);p[1]+=bead;p[2]+=.55*bead;}
        return p;
      },face,mat==='satin'?0x25272a:c.s.paint);
    }
  }
  function skylineBacklight(b,c){
    // The fixed rear window sits in a painted presswork flange. Only the
    // short bends at its four corners turn away from the main flat pane.
    const across=44,down=20,normal=[0,1,1];
    const acrossAt=u=>-Math.cos(Math.PI*u),downAt=v=>.5-.5*Math.cos(Math.PI*v);
    function surface(x,v,inset,bead=0){
      const width=1-inset*(.066-.022*v),head=.043*inset,heel=1-.030*inset;
      let q=x*width,t=mix(head,heel,v);
      const rx=.091*inset,ry=(v<.5?.068:.057)*inset,side=v<.5?-1:1;
      const centerT=side<0?head+ry:heel-ry;
      const dx=Math.abs(q)-(width-rx),dy=side*(t-centerT);
      if(dx>0&&dy>0){
        const nx=dx/rx,ny=dy/ry,f=Math.max(nx,ny)/Math.hypot(nx,ny);
        q=Math.sign(x)*(width-rx+f*dx);t=centerT+side*f*dy;
      }
      const p=c.roof(2+t,q);
      const depth=.0028*inset-bead;p[1]-=depth;p[2]-=.52*depth;
      return p;
    }
    b.patch('hatchGlass',across,down,(u,v)=>surface(acrossAt(u),downAt(v),1),normal,white,
      (u,v)=>[.5+.5*acrossAt(u),downAt(v)]);
    for(const [steps,edge] of [[across,u=>[acrossAt(u),0]],[across,u=>[acrossAt(u),1]],
      [down,u=>[-1,downAt(u)]],[down,u=>[1,downAt(u)]]]){
      for(const [a,z,mat,color] of [[0,.66,'paint',c.s.paint],[.66,1,'satin',seal]]){
        b.windowFrame(mat,steps,4,(u,v)=>surface(...edge(u),mix(a,z,v),mat==='satin'?.0017*Math.sin(Math.PI*v):0),
          normal,color);
      }
    }
  }
  // The door shut line is interrupted by the body-colour rubbing strip.
  // Sample both sides of that joint from the same moulding dimensions.
  const mouldings={
    fc3s:[[.363,.001],[.372,.009],[.383,.013],[.415,.013],[.433,.008],[.440,.001]],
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
    const width=.914,flange=.951,normal=[0,1,-1];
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
    if(c.id==='fd3s')fdLiftback(b,c);
    else if(c.id==='fc3s')fcLiftback(b,c);
    else if(c.id==='gc8')imprezaBacklight(b,c);
    else skylineBacklight(b,c);
    b.patch('paint',32,19,(u,v)=>roof(1+v,u*2-1),up,s.paint);
    if(!rotary){
      const skyline=c.id==='bnr32';
      b.patch('cloth',skyline?22:24,skyline?10:12,(u,v)=>{
        const p=roof(1+v,2*u-1);p[1]-=skyline?.012:.009;return p;
      },[0,-1,0],skyline?0x4a4b4c:0x64676a);
    }
    for(const k of [-1,1]){
      const out=[k,0,0],post=h.post[0];
      const jamb=v=>mix(h.post[0],h.post[1],v);
      const corner=v=>.024*Math.exp(-v/.071)+.036*Math.exp(-(1-v)/.084);
      function windowEdges(v){
        const postAt=jamb(v),bend=corner(v);
        if(c.id==='fd3s'){
          const round=.159*(1-v)**2+.014*Math.exp(-v/.034)+.096*Math.exp(-(1-v)/.036);
          return [0,.115+bend+.043*Math.exp(-(1-v)/.135),postAt-round,2];
        }
        const postEnd=postAt+mix(...h.postWidth,v);
        if(c.id==='fc3s')return [0,.081+bend,postAt-bend+.039*Math.sin(v*Math.PI),fcJamb(h,v)];
        if(c.id==='gc8'){
          // Give the fixed pane its own upright rear edge. The projection
          // of its corners is steeper than the back glass behind it.
          const foot=h.quarter[0],top=h.quarter[1];
          const rear=interpolate([[0,foot-.245],[.056,foot-.13],[.177,foot-.058],
            [.385,foot-.04],[.54,foot-.071],[.711,2.376],[.823,2.291],
            [.916,2.175],[.963,top+.075],[1,top]],v,1);
          return [0,.081+bend,postAt,postEnd+.25*bend,rear,3];
        }
        const skyline=c.id==='bnr32',rear=mix(h.quarter[0],h.quarter[1],v**(skyline?1.34:1.46));
        return [0,(skyline?.108:.113)+bend,postAt,postEnd,rear-bend,3];
      }
      const finishes=rotary?['paint','sideGlass','paint']:['paint','sideGlass','satin','sideGlass','paint'];
      for(let cell=0;cell<finishes.length;cell++){
        const mat=finishes[cell],glass=mat==='sideGlass';
        if(c.id==='fd3s'&&!glass){
          b.patch('cloth',10,7,(u,v)=>{
            const edges=windowEdges(v),p=sidePane(k,mix(edges[cell],edges[cell+1],u),v);
            p[0]-=k*.008;return p;
          },[-k,0,0],0x343639);
        }
        if(!rotary&&!glass){
          const skyline=c.id==='bnr32';
          const lining=cell===2?(skyline?0x292c30:0x303338):(skyline?0x42464a:0x50545a);
          b.patch('cloth',skyline?14:12,8,(u,v)=>{
            const edges=windowEdges(v),p=sidePane(k,mix(edges[cell],edges[cell+1],u),v);
            p[0]-=k*(skyline?.008:.006);return p;
          },[-k,0,0],lining);
        }
        for(const [v0,v1,finish] of [[0,.045,glass?'satin':mat],[.045,.925,mat],
          [.925,.963,glass?'satin':mat],[.963,1,'paint']]){
          b.windowFrame(finish,[8,29,8,23,16][cell],glass&&finish===mat?10:4,(u,v)=>{
            const t=mix(v0,v1,v),edges=windowEdges(t);return sidePane(k,mix(edges[cell],edges[cell+1],u),t);
          },out,finish==='paint'?s.paint:finish==='satin'?black:white);
        }
      }
      for(let edge=1;edge<finishes.length;edge++)tube(b,'satin',seq(20,t=>{
        const v=c.id==='gc8'?mix(.024,.944,t):rotary&&c.id==='fc3s'?t:mix(.038,.934,t);
        return sidePane(k,windowEdges(v)[edge],v);
      }),c.id==='bnr32'?.0025:.004,seal,6);
      if(c.id==='gc8'){
        // Opaque moulding behind the flush front door and quarter glass.
        b.patch('satin',2,10,(u,v)=>{
          const edges=windowEdges(v),p=sidePane(k,mix(edges[2]-.005,edges[3]+.005,u),v);
          p[0]+=k*.004;return p;
        },out,0x15191f);
        b.patch('satin',28,2,(u,v)=>{
          const p=roof(.868+1.195*u,k*(.913+.026*v));p[1]+=.0015;return p;
        },[k,1,0],0x252931);
        const hem=(u,v)=>{
          const edges=windowEdges(.041);
          const p=sidePane(k,mix(edges[1],edges[4],u),.043*v);
          p[0]+=k*(.003+.002*Math.sin(v*Math.PI));return p;
        };
        b.patch('satin',30,2,hem,out,0x27292e);
      }
      if(c.id==='bnr32')b.patch('satin',54,2,(u,v)=>{
        const p=roof(.18+1.85*u,k*(.979+.009*v));p[1]+=.001;return p;
      },[k,1,0],0x2a2c30);
      // Door perimeter follows the crown, then turns into the rocker.
      const fd=c.id==='fd3s',fc=c.id==='fc3s',skyline=c.id==='bnr32';
      const zA=sidePane(k,.115,0)[2],zB=sidePane(k,post,0)[2]+(fc?.084:0),bottom=h.sill+(fd?.081:.105);
      const door=[[zA,top(zA,1)[1]],[zA-(fd?.012:.036),.643],[zA-.034,.460],
        [zA-.019,bottom+.047],[zA+.013,bottom],[zA+.114,bottom-.004]];
      if(fd)door.push([-.126,bottom-.003],[.161,bottom+.008],[.366,bottom+.057],[.539,.369],[.654,.498],[zB-.015,.657]);
      else door.push([zB-.235,bottom-.005],[zB-.110,bottom-.004],[zB-.045,bottom+.019],
        [zB+.020,bottom+.106],[zB+.032,.506],[zB+.018,.666]);
      door.push([zB,top(zB,1)[1]]);
      const doorCurve=new T.CatmullRomCurve3(door.map(([z,y])=>new T.Vector3(z,y,0)));
      const seams=doorCurve.getSpacedPoints(64);
      // The top roll is almost horizontal. Concentrate points at both
      // tangencies so the panel gap follows the roll all the way across.
      if(fd){
        const subdivide=(a,z,reverse)=>seq(9,u=>a.clone().lerp(z,reverse?1-(1-u)**2:u*u)).slice(1,-1);
        seams.splice(1,0,...subdivide(seams[0],seams[1],false));
        seams.splice(-1,0,...subdivide(seams.at(-2),seams.at(-1),true));
      }
      tube(b,'trim',doorSeam(c,k,seams),.0024,skyline?0x1d2025:0x383c40,6);
      for(const end of [zA,zB])tube(b,'trim',seq(9,t=>top(end,k*mix(1,c.belt(end),t),.0013)),.0024,0x474843,6);
      if(fc){
        // On an FC the frameless door actually ends part way across the
        // broad painted pillar, in line with the hatch hinge.
        tube(b,'trim',seq(24,v=>{
          const p=sidePane(k,mix(post+.106,h.post[1]+.132,v),v);
          p[0]+=.0015*k;return p;
        }),.0018,0x565659,6);
      }
      const handleZ=zB-(c.id==='gc8'?.16:fc?.157:.116),handleY=top(handleZ,1)[1]-(c.id==='gc8'?.121:fc?.097:.085);
      const P=(z,y,extra)=>c.side(k,z,y,extra);
      if(c.id!=='fd3s'){
        const handleHalf=c.id==='gc8'?.083:fc?.077:.071;
        const handle=(u,v,d)=>{
          const [a,t]=softRect(u,v,fc?.34:.72);
          return P(handleZ+(2*a-1)*handleHalf,handleY+(c.id==='gc8'?.034:.025)*(2*t-1),d);
        };
        b.patch('satin',12,6,(u,v)=>handle(u,v,.0027),out,0x222528);
        b.patch('paint',12,5,(u,v)=>handle(.032+.936*u,.315+.610*v,.004+.009*Math.sin(Math.PI*v)),out,s.paint);
        const lock=P(handleZ+handleHalf+.018,handleY,.003);
        rod(b,'metal',lock,[lock[0]+.002*k,lock[1],lock[2]],.0078,0xb2b6bb,10);
      }else{
        // The handle is part of a dark triangular pocket in the aft edge
        // of the frameless glass. The pocket sits flush with the B-pillar.
        const pull=(u,v,lift=.003)=>{
          const [a,w]=softRect(u,v,.54),t=.038+w*.862;
          const left=windowEdges(t)[2];
          const p=sidePane(k,mix(left-.014,jamb(t)+.006*(1-t)**2,a),t);
          p[0]+=lift*k;return p;
        };
        b.patch('satin',12,14,(u,v)=>pull(u,v),out,0x232428);
        b.patch('trim',10,8,(u,v)=>pull(.11+.65*u,.069+.38*v,.005),out,0x111318);
        b.patch('satin',10,8,(u,v)=>pull(.21+.53*u,.182+.33*v,.006+.007*Math.sin(v*Math.PI)),out,0x343638);
        const hub=pull(.468,.112,.012);
        rod(b,'metal',hub,[hub[0]+.003*k,hub[1],hub[2]],.009,0x989997,10);
        tube(b,'trim',seq(23,t=>sidePane(k,jamb(t)+.004*(1-t),t*.912)),.0022,0x363531,5);
      }
      // Convex painted mirror shell tapering to the mounting foot.
      const z=roof(fd?.261:c.id==='gc8'?.245:.330,k)[2],p=sidePane(k,c.id==='gc8'?.245:.333,.17);
      const center=[k*(c.W+(fd?.027:c.id==='gc8'?.011:.030)),top(z,1)[1]+(fd?.106:c.id==='gc8'?.082:.088),z+.024];
      if(!fd)b.patch('satin',8,6,(u,v)=>{
        const a=sidePane(k,mix(.110,.460,u),.013+.840*v*(1-u**1.2));
        a[0]+=k*.004;return a;
      },out,0x22262c);
      const mount=fd?top(z,k*.991,-.014):p;
      b.patch(fd?'paint':'satin',16,9,(u,v)=>{
        // Anchor the arm under the leading half of the shell. The
        // flare must end ahead of the inset rear-facing glass.
        const section=between(mount,[center[0]-k*.060,center[1]-(fd?.031:.027),center[2]-.037],v);
        const radius=(fd?.031:.021)+.011*(1-v)**2;
        section[0]+=k*(fd?-.51:.08)*radius*Math.sin(u*tau);
        section[1]+=radius*Math.sin(u*tau)*(fd?.77:1)-.017*Math.sin(v*Math.PI);
        section[2]+=radius*(1.57-.39*v)*Math.cos(u*tau);return section;
      },u=>[fd?-k*Math.sin(u*tau):0,Math.sin(u*tau),Math.cos(u*tau)],fd?s.paint:black);
      const ellipse=n=>Math.sign(n)*Math.abs(n)**(fd?.77:c.id==='gc8'?.48:.60);
      const mirror=(u,v)=>{
        const a=u*tau,t=v*Math.PI,r=c.id==='gc8'?Math.sin(t)**.749:Math.sin(t);
        const x=r*ellipse(Math.cos(a));
        return [center[0]+k*(c.id==='gc8'?.093:.100)*x,
          center[1]+(fd?.061:.055)*r*ellipse(Math.sin(a))+(fd?.017:c.id==='gc8'?.004:0)*x,
          center[2]-.085*Math.cos(t)+.018*x];
      };
      b.patch('paint',24,9,(u,v)=>mirror(u,v*.61),
        (u,v)=>v===0&&c.id==='gc8'?[0,0,-1]:[k*Math.cos(u*tau),Math.sin(u*tau),-Math.cos(v*1.9)],s.paint);
      const rim=seq(24,u=>mirror(u,.61));tube(b,'satin',rim,.005,black,6);
      const pole=[center[0],center[1],center[2]-.085*Math.cos(.61*Math.PI)];
      b.patch('mirrors',24,4,(u,v)=>{
        const p=between(pole,mirror(u,.61),v);p[2]+=.0028*(1-v*v);return p;
      },[0,0,1],0xaabdc1);
    }
    if(c.id==='gc8'){
      for(const [near,far,pivot] of [[-.74,.05,-.875],[.068,.825,-.028]]){
        const point=(p,q,r)=>{
          const v=roof(p,q);v[1]+=.008+r;v[2]-=r;return v;
        };
        const blade=t=>point(.040+.058*t-.003*Math.sin(Math.PI*t),mix(near,far,t),.001);
        rod(b,'satin',point(.015,pivot,0),point(.015,pivot,.019),.012,0x292c2e,9);
        tube(b,'trim',seq(16,blade),.0053,0x202225,6);
        tube(b,'satin',[point(.015,pivot,.019),point(.024,mix(pivot,far,.27),.016),
          point(.069,mix(near,far,.49),.010),blade(.49)],.006,0x282b2e,6);
      }
    }else for(const [near,far] of [[-.86,-.12],[.02,.80]])tube(b,'trim',seq(8,t=>{
      const p=roof(.053+.064*t,mix(near,far,t));p[1]+=.005;return p;
    }),.008,0x292c30,6);
    if(c.id==='fd3s')return;
    const wiper=(p,q,lift)=>{
      const a=roof(p,q);a[1]+=lift;a[2]+=lift*.52;return a;
    };
    if(c.id==='gc8'){
      const boss=wiper(2.967,.22,.003),hinge=wiper(2.967,.22,.023);
      rod(b,'satin',boss,hinge,.017,black,12);
      tube(b,'satin',[hinge,wiper(2.916,.12,.031),wiper(2.887,-.18,.024)],.009,black,7);
      tube(b,'trim',seq(18,t=>wiper(2.914-.052*Math.sin(Math.PI*t)-.026*t,mix(.088,-.52,t),.010)),
        .007,0x24272a,7);
      return;
    }
    if(c.id==='bnr32'){
      rod(b,'satin',wiper(2.974,-.035,0),wiper(2.974,-.035,.015),.015,black,12);
      tube(b,'satin',[wiper(2.974,-.035,.015),wiper(2.932,.056,.018),wiper(2.921,.33,.012)],.006,0x36383b,7);
      tube(b,'satin',[wiper(2.934,.08,.007),wiper(2.918,.31,.015),wiper(2.91,.575,.007)],.0043,0x383a3c,6);
      tube(b,'trim',seq(14,t=>wiper(mix(2.936,2.903,t),mix(.04,.64,t),.004)),.004,0x202326,6);
      return;
    }
    rod(b,'satin',wiper(2.94,-.51,.001),wiper(2.94,-.51,.017),.016,black,12);
    tube(b,'satin',[wiper(2.94,-.51,.017),wiper(2.81,-.60,.018),wiper(2.62,-.66,.015)],.008,0x35393c,7);
    tube(b,'trim',seq(14,t=>wiper(mix(2.81,2.37,t),mix(-.59,-.75,t),.009)),.007,0x222629,7);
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
  // Each sample carries the lower and upper edges of the same garnish.
  // The lamps turn around the flanks but only the narrow stop strip
  // crosses the painted tailgate on the launch-series car.
  const fdStrip=[
    [0,.695,.767],[.240,.692,.760],[.425,.683,.752],[.480,.678,.749],
    [.504,.669,.747],[.519,.653,.746],[.548,.591,.744],[.565,.572,.743],
    [.586,.564,.742],[.621,.562,.739],[.729,.560,.734],[.812,.560,.730],
    [.885,.561,.724],[.951,.565,.714],[.983,.572,.706],[.997,.578,.699]
  ];
  function fdGarnish(b,c){
    const rear=[0,0,1];
    const at=(q,y,lift=0)=>{
      const p=c.face(1,q,y);
      p[0]+=q**7*lift;p[2]+=lift*(1-.68*Math.abs(q)**5);
      return p;
    };
    // Sample both contours at identical stations for a continuous highlight.
    const spans=fdStrip.length-1;
    const strip=(k,u,v,d)=>{
      const [n,lo,hi]=fdStrip[Math.round(spans*u)];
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
        },rear,color);
      };
      // One fluted red lens over the twin reflector cells. The amber turn
      // lamp is visible through the outboard end of the tinted cover.
      tile('tail',.534,.844,.586,.716,-.005,0x893538,.50);
      for(const n of [.625,.765]){
        const disc=(u,v,lift)=>at(k*(n+.067*v*Math.cos(tau*u)),
          (n<.7?.647:.641)+.052*v*Math.sin(tau*u),lift);
        b.patch('tail',24,4,(u,v)=>disc(u,v,-.002+.003*(1-v*v)),rear,0xb16f72,
          (u,v)=>[.5+.49*v*Math.cos(tau*u),.5+.49*v*Math.sin(tau*u)]);
        b.patch('satin',24,1,(u,v)=>disc(u,.88+.035*v,-.0002),rear,0x642c33);
      }
      tile('amber',.853,.949,.591,.705,-.003,0xa38b77,.38);
      for(const x of [.846,.952])tube(b,'satin',seq(8,t=>at(k*x,mix(.574,.710,t),.001)),.0019,0x2a2022,5);
      const seam=seq(12,t=>at(k*mix(.488,.459,t),mix(.676,.751,t),.006));
      tube(b,'satin',seam,.0024,0x211f24,5);
      // The curved lens ends in a rounded teardrop just behind the aerial.
      const turn=(u,v,d)=>{
        const half=.0605*Math.sqrt(1-u**3),y=.6385+.010*u+(2*v-1)*half;
        if(u<=.08)return at(k*(.994+.006*u/.08),y,d);
        return c.side(k,c.L-.267*(u-.08)/.92,y,d);
      };
      b.patch('satin',18,6,(u,v)=>turn(u,v,.002),[k,0,.5],0x2f252a);
      b.patch('amber',8,4,(u,v)=>turn(.08+.35*u,.23+.54*v,.004),[k,0,.5],0x6e5540);
      b.patch('lampCover',18,6,(u,v)=>turn(u,v,.006),[k,0,.5],0x49383d);
      // Lock, raised ɛ̃fini and RX-7 emblems sit on the paint below the arc.
      const [lx,ly,lw,lh]=labels[k<0?'make':'name'];
      b.patch('marks',8,2,(u,v)=>at(k*.369+(u-.5)*.146,.609+(v-.5)*.034,.003),rear,0x67696a,
        (u,v)=>[(lx+lw*u)/1024,1-(ly+lh*(1-v))/512]);
      b.patch('satin',18,1,(u,v)=>at(k*.162*u,.716+.025*v-.003*u*u,-.004),rear,0x7e242d);
      b.patch('stopLamp',18,2,(u,v)=>at(k*.157*u,.720+.017*v-.003*u*u,-.002),rear,0x883436);
    }
    const badge=[[0,.614],[-.033,.641],[-.041,.630],[-.027,.613],[0,.595],[.027,.613],[.041,.630],[.033,.641],[0,.614]];
    b.face('satin',badge.slice(1,-1).map(([x,y])=>at(x,y,.004)),rear,0x20272c);
    tube(b,'metal',badge.map(([x,y])=>at(x,y,.007)),.0025,0xd2d4d5,7);
    rod(b,'metal',at(0,.551,.001),at(0,.551,.005),.014,0x80858a,14);
    rod(b,'satin',at(0,.551,.005),at(0,.551,.008),.011,0x1e2122,14);
    tube(b,'trim',seq(64,u=>at(2*u-1,.511,.0022)),.0019,0x48433c,5);
  }
  function fdReverse(b,c,sign){
    const inset=(mat,u0,u1,v0,v1,lift,color)=>{
      b.patch(mat,16,6,(u,v)=>{
        const [a,t]=softRect(u,v,.81),q=mix(u0,u1,a),h=mix(v0,v1,t);
        return c.face(1,sign*q,h+.013*a,-lift-.0017*Math.sin(Math.PI*v));
      },[sign*.5,0,1],color);
    };
    inset('satin',.598,.884,.320,.385,.002,0x272329);
    inset('satin',.605,.880,.325,.380,.004,0x8b2530);
    inset('reverseLens',.615,.701,.333,.372,.007,0xe2e1d9);
    inset('lampCover',.605,.880,.325,.380,.009,0xb09c94);
  }
  function fdLowerEdge(q){
    // The rear apron rises above the muffler and rolls under at the plate.
    const x=Math.abs(q);
    return .165+.024*T.MathUtils.smoothstep(x,.32,.53)+
      .044*Math.exp(-(((x-.716)/.161)**4))+.014*T.MathUtils.smoothstep(x,.862,1);
  }

  function endParts(id,dir){
    const holes=[],isFront=dir<0;
    const add=(poly,kind,opts)=>holes.push(hole(poly,kind,opts));
    const pair=(poly,kind,opts)=>{for(const k of [-1,1])add(poly.map(([x,y])=>[k*x,y]),kind,opts);};
    if(isFront){
      if(id==='fd3s'){
        add([[-.612,.182],[-.345,.175],[-.071,.176],[0,.191],[.071,.176],[.345,.175],[.612,.182],
          [.569,.302],[.478,.327],[0,.327],[-.478,.327],[-.569,.302]],'radiator',{radius:.38});
        pair([[.583,.372],[.804,.384],[.913,.424],[.907,.465],[.765,.464],[.631,.435]],'indicator',{radius:.41});
        pair([[.662,.242],[.879,.251],[.928,.313],[.687,.325]],'duct',{radius:.31});
        pair([[.686,.167],[.874,.175],[.926,.215],[.653,.209]],'duct',{radius:.24});
      }else if(id==='fc3s'){
        add([[-.514,.211],[.514,.211],[.511,.257],[.487,.324],[.443,.348],[-.443,.348],[-.487,.324],[-.511,.257]],'radiator',{radius:.25});
        pair([[.553,.233],[.840,.246],[.886,.294],[.877,.330],[.561,.335]],'fog',{radius:.34});
        pair(rect(.554,.379,.828,.431),'amber',{radius:.103});
        pair([[.545,.478],[.820,.480],[.862,.549],[.548,.543]],'indicator',{radius:.13});
      }else if(id==='gc8'){
        add([[-.490,.201],[.490,.201],[.463,.402],[.421,.424],[-.421,.424],[-.463,.402]],'radiator',{radius:.145});
        add([[-.356,.524],[.356,.524],[.470,.628],[.266,.637],[-.266,.637],[-.470,.628]],'grille',{radius:.29});
        pair([[.422,.512],[.820,.514],[.825,.646],[.690,.642],[.478,.625]],'projector',{radius:.12});
        pair([[.791,.354],[.961,.359],[.974,.423],[.793,.422]],'amber',{radius:.225});
        pair([[.790,.252],[.904,.270],[.961,.339],[.792,.339]],'duct',{radius:.24});
        pair([[.526,.224],[.766,.235],[.781,.408],[.704,.421],[.551,.420]],'cover',{radius:.257});
      }else{
        // Leave a continuous painted bridge under both Nismo cooling ducts.
        add([[-.415,.210],[.415,.210],[.423,.354],[.341,.359],[.214,.361],[.198,.390],
          [-.198,.390],[-.214,.361],[-.341,.359],[-.423,.354]],'radiator',{radius:.115});
        pair([[.617,.240],[.883,.243],[.921,.360],[.658,.354]],'duct',{radius:.24});
        pair(rect(.254,.374,.503,.462),'intake',{radius:.152});
        add([[-.388,.498],[.388,.498],[.459,.629],[-.459,.629]],'grille',{radius:.09});
        pair([[.400,.500],[.814,.504],[.998,.510],[.994,.610],[.816,.638],[.471,.629]],'projector',{radius:.101});
      }
    }else{
      if(id==='fd3s'){
        const rows=fdStrip.slice(1).reverse().map(([n,y,h])=>[-n,y,h]).concat(fdStrip);
        add(rows.map(([n,y])=>[n,y]).concat(rows.reverse().map(([n,,y])=>[n,y])),'fd-tail',{radius:0});
        add([[-.278,.170],[.278,.170],[.298,.377],[-.298,.377]],'plate',{radius:.106});
      }else if(id==='fc3s'){
        const half=[[.93,.483],[.975,.489],[.992,.510],[.997,.554],[.996,.639],[.976,.670],[.942,.687],[.876,.690]];
        add([...half,...half.slice().reverse().map(([x,y])=>[-x,y])],'fc-tail',{radius:0});
      }else if(id==='gc8'){
        add([[-.289,.282],[.289,.282],[.362,.474],[-.362,.474]],'plate',{radius:.164});
      }else{
        pair([[.500,.540],[.982,.540],[.992,.580],[.990,.701],[.970,.747],[.912,.764],[.531,.764],[.470,.737],[.440,.697],[.439,.622],[.458,.576]],'r32-tail',{radius:.36});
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
    const dark=id==='bnr32',round=id==='fd3s',mat=dark?'satin':'paint',color=dark?0x323539:s.paint;
    const section=round?[[0,.15],[.09,.88],[.23,1],[.43,.87],[.62,.25],[1,0]]:
      [[0,.10],[.08,.79],[.26,1],[.63,.97],[.89,.65],[1,0]];
    function contour(q,v){
      const n=Math.abs(q),outside=T.MathUtils.smoothstep(n,.5,1);
      const [rise,reach]=section[Math.round(v*(section.length-1))];
      const y=low(q)+rise*height*(1-(round?.31:.14)*outside);
      const p=c.face(-1,q,y),amount=reach*depth*(flare+(1-flare)*outside);
      p[2]-=amount*(1-n**6);p[0]+=amount*q**7*.55;return p;
    }
    b.patch(mat,50,section.length-1,(u,v)=>contour(2*u-1,v),
      (u,v)=>[(2*u-1)**5,v<.2?-1:v>.68?1:0,-1],color);
    for(const k of [-1,1]){
      const end=s.frontZ-s.wheel[0]-.049;
      b.patch(mat,14,section.length-1,(u,v)=>{
        const p=contour(k,v),z=mix(p[2],end,u);
        const y=mix(p[1],c.sillAt(end)+height*section[Math.round(v*(section.length-1))][0]*.80,u);
        const station=c.sideStation(z,y),shift=p[0]*k-c.side(k,-L,p[1])[0]*k;
        return c.side(k,station,y,shift*(1-.62*u)+.0006*u);
      },(u,v)=>[k,v<.2?-1:v>.68?1:0,0],color);
      if(id==='gc8')b.patch('satin',20,3,(u,v)=>{
        const q=k*mix(.651,.898,u),p=contour(q,.408);
        p[1]+=(v-.5)*.024*(.31+.69*Math.sin(Math.PI*u)**.44)+.009*u;
        p[2]-=.0034;return p;
      },[k*.30,0,-1],0x131921);
      if(dark)b.patch('trim',12,3,(u,v)=>{
        const q=k*mix(dark?.562:.618,dark?.837:.780,u),p=contour(q,.4);
        p[1]+=(v-.5)*(dark?.027:.018)*(.58+.42*Math.sin(Math.PI*u)**.4);
        p[2]-=.0028;return p;
      },[0,0,-1],0x181b20);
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
    const rim=c.belt(z),bonnet=seq(34,u=>(2*u-1)*rim);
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
    if(c.id==='bnr32'||fcRear){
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
        seq(corner?sideRows:dir<0?13:23,u=>mix(low(x),topY(x),1-(1-u)**(corner?1.82:1.66)));
      if(c.id==='fd3s'&&dir>0)levels.push(.511);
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
        if(c.id==='gc8'&&Math.abs(x)>.944){
          const v=T.MathUtils.smoothstep(Math.abs(x),.944,1);
          n.lerp(new T.Vector3(Math.sign(x),n.y,0).normalize(),.50*v).normalize();
        }
        if(dir<0)n.lerp(hoodNormal,T.MathUtils.smoothstep(y,cap-.026,cap)).normalize();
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
      b.patch('satin',42,3,(u,v)=>{
        const q=(2*u-1)*.92,p=c.face(1,q,low(q)+.012);
        p[2]-=.060+.163*v;p[1]-=.059*Math.sin(v*Math.PI*.57);return p;
      },[0,-.55,1],0x23262a);
    }
    b.patch('trim',fcRear?104:34,2,(u,v)=>{
      const x=u*2-1,p=c.face(dir,x,low(x));p[2]-=dir*v*.18;return p;
    },[0,-1,0],0x222528);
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
        // The two full-width blades rise slightly towards the headlamps.
        for(const y of [.541,.584,.623]){
          const w=.389+(y-.498)*.555;
          const profile=[[-.011,.028],[-.008,-.006],[-.003,-.011],[.002,-.009],[.010,.007]];
          b.patch('satin',26,profile.length-1,(u,v)=>{
            const x=(2*u-1)*w,[rise,d]=profile[Math.round(v*(profile.length-1))];
            return at(x,y+rise+.006*x*x,d+.014*(2*u-1)**6);
          },front,0x33373c);
        }
        mark('grille',.266,.563,.097,.062,-.015);
      }else{
        // A shallow hexagonal insert behind the oval badge.
        const pitch=.062,r=.018,depth=.030;
        for(let j=0;j<3;j++){
          const y=.549+1.5*r*j,count=10+j;
          for(let i=0;i<count;i++){
            const x=(i-(count-1)*.5)*pitch;
            const corners=seq(6,u=>[x+pitch/Math.sqrt(3)*Math.cos(tau*u+Math.PI/6),y+r*Math.sin(tau*u+Math.PI/6)]);
            b.patch('satin',6,1,(a,t)=>{
              const [q,h]=corners[Math.round(a*6)],p=1-.135*t;
              return at(mix(x,q,p),mix(y,h,p),depth+.001*t);
            },front,0x505355);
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
        for(let j=0;j<10;j++){
          const y=.225+j*.0131;
          bar(-.377,.377,y,.005,.052,'metal',0xb0b6b8);
          bar(-.378,.378,y-.0025,.002,.054,'satin',0x48545a);
        }
        for(const k of [-1,1])b.patch('metal',4,3,(u,v)=>at(k*(.371+.030*u),.222+.130*v,.051+.012*u*u),front,0x595e63);
        return;
      }
      for(let j=0;j<9;j++)bar(-dx*.427,dx*.427,y0+dy*(.17+.08*j),.0035,.061,'metal',0x545b60);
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
        // Body-colour egg crate recessed into a duct with a painted floor.
        for(const side of [-1,1])b.patch('paint',14,1,(u,v)=>at((u-.5)*.967,.280+.008*side,.012+.041*v),
          [0,side,0],s.paint);
        bar(-.484,.484,.280,.017,.012,'paint',s.paint);
        for(const q of [-.226,0,.226]){
          const rib=(a,t,d)=>at(q+.013*(a-.5),.213+.132*t,.016+d-.009*t);
          b.patch('paint',3,3,(u,v)=>rib(u,v,0),front,s.paint);
          for(const k of [0,1])b.patch('paint',1,2,(u,v)=>rib(k,v,.038*u),[k*2-1,0,0],s.paint);
        }
      }
      return;
    }
    if(id==='gc8'&&kind==='duct'){
      const k=Math.sign(cx);
      for(let j=0;j<3;j++)bar(k*.799,k*(.899+.017*j),.278+.021*j,.010,.012,'satin',0x783b1e);
    }
    if(id==='bnr32'&&kind==='duct')bar(x0+.004,x1-.004,cy,.013,.021,'satin',0x383a40);
    if(id==='bnr32'&&kind==='intake'){
      for(const y of [.397,.416,.435])bar(x0+.020,x1-.020,y,.005,.047,'metal',0x858889);
      const k=Math.sign(cx);
      b.patch('satin',2,3,(u,v)=>at(k*(.396+.009*u),.383+.069*v,.034),front,0x181c23);
    }
  }

  function skylineHeadlight(b,c,k,at){
    // Separate the fluted rectangular high beam, deep projector and
    // amber wraparound unit. Only the latter sits outside the bonnet seam.
    const out=[0,0,-1];
    const zone=(u,v,depth)=>{
      const lo=.505+.005*u,hi=.623+.009*u;
      return at(k*mix(.407+.066*v,.814,u),mix(lo,hi,v),depth);
    };
    b.patch('satin',20,5,(u,v)=>zone(u,v,.057),out,0x282d32);
    // Bright rolled case with a black gasket just inside the lens.
    for(const edge of [u=>[u,0],v=>[1,v],u=>[1-u,1],v=>[0,1-v]]){
      b.patch('metal',10,2,(u,v)=>{
        const [x,y]=edge(u),f=.987-.066*v;
        return zone(.5+(x-.5)*f,.5+(y-.5)*f,.005+.030*v);
      },out,0xc1c8c8);
      tube(b,'satin',seq(12,u=>zone(...edge(u),.001)),.0027,0x1d2125,5);
    }
    const chute=(u,v,d)=>{
      const [x,y]=softRect(u,v,.245);return zone(.018+.472*x,.044+.911*y,d);
    };
    for(const [outer,inner,a,z,col] of [[1,.922,.012,.006,0x959c9e],[.922,.835,.006,.015,0xd9e1e4]]){
      for(const edge of [u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]])b.patch('metal',10,1,(u,v)=>{
        const [x,y]=edge(u),f=mix(outer,inner,v);
        return chute(.5+(x-.5)*f,.5+(y-.5)*f,mix(a,z,v));
      },out,col);
    }
    b.patch('head',24,8,(u,v)=>{
      const inset=.031*(1-(u*2-1)**2)*(1-(v*2-1)**2);
      return chute(.079+.842*u,.083+.834*v,.015+inset+.003*Math.cos(u*12*tau));
    },out,0xd7dcdd);
    for(let i=0;i<11;i++){
      b.patch('metal',1,4,(u,v)=>chute(.109+.076*i+.008*u,.097+.811*v,.005+.001*v),out,i%2?0xb9bec1:0x686f76);
    }
    // Flange, reflector cone, black aperture and a convex glass focuser.
    // The projected centre stays dark in daylight, even beside bright chrome.
    const axis=.698,ring=(u,r,d)=>at(k*(axis+.068*r*Math.cos(u*tau)),.568+.054*r*Math.sin(u*tau),d);
    const uv=(u,v)=>[.5+.49*v*Math.cos(tau*u),.5+.49*v*Math.sin(tau*u)];
    for(const [outer,inner,a,z,mat,col] of [
      [1.16,1.065,.054,.011,'metal',0x8e9497],[1.065,.963,.011,.005,'metal',0xe4e8e5],
      [.963,.878,.005,.009,'satin',0x383d41],[.878,.789,.009,.022,'metal',0xa9b1b7],
      [.789,.701,.022,.016,'metal',0xe2e4e2],[.701,.615,.016,.023,'satin',0x161a1f],
      [.615,.528,.023,.020,'metal',0x677278]
    ])b.patch(mat,32,2,(u,v)=>ring(u,mix(outer,inner,v),mix(a,z,v)),out,col);
    b.patch('head',32,5,(u,v)=>ring(u,.528*v,.020-.014*(1-v*v)),out,0x273644,uv);
    b.patch('lampCover',32,5,(u,v)=>ring(u,.578*v,.018-.019*(1-v*v)),out,0x7792a0);
    // A shallow stamped chrome shelf on the outer edge of the projector.
    b.patch('metal',6,5,(u,v)=>zone(.853+.129*u,.059+.874*v,.025+.004*Math.cos(3*tau*u)),out,0xc1c3bf);
    for(const y of [.089,.921]){
      b.patch('metal',16,1,(u,v)=>zone(.020+.956*u,y+v*.013,.0017),out,0xb4b9ba);
    }
    const corner=(u,v,d)=>{
      const a=Math.min(1,u/.623),t=Math.max(0,(u-.623)/.377);
      const lo=.506+.004*a+.005*t,hi=.633-.030*a-.061*t;
      const y=mix(lo,hi,v),x=k*mix(.813,1,a);
      if(t>0)return c.side(k,-c.L+.152*t,y,d);
      const p=at(x,y,-d),lip=c.face(-1,x,y,-d);lip[0]+=k*d*a**4;
      return between(p,lip,a**3);
    };
    const outward=u=>[k*u,0,u-1];
    b.patch('satin',24,6,(u,v)=>corner(u,v,.0017),outward,0x23272b);
    b.patch('amber',24,7,(u,v)=>corner(.015+.97*u,.038+.925*v,.004+.002*Math.sin(v*Math.PI)),outward,0xfaa665);
    for(const v of [.129,.231,.324,.79])b.patch('amber',24,1,(u,t)=>corner(.029+u*.922,v+.024*t,.0068),outward,0xffebbc);
    b.patch('lampCover',24,5,(u,v)=>corner(u,v,.007+.002*Math.sin(Math.PI*v)),outward,0xff9a3e);
    // The thick black surround ends in a tiny chrome strip below the glass.
    tube(b,'metal',seq(23,u=>corner(u,.046,.0055)),.0023,0x9a9893,5);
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
      const [a,t]=softRect(u,v,.19),q=mix(mix(.440,.490,t),.814,a);
      return at(k*q,mix(.517+.003*a,.620+.021*a**.63,t),d);
    }
    const perimeter=[u=>[u,0],v=>[1,v],u=>[u,1],v=>[0,v]];
    for(const edge of perimeter)for(const [a,z,da,dz,color] of [
      [1,.955,.005,.001,0x9c9fa1],[.955,.858,.001,.016,0xf5f6f7]
    ])b.patch('metal',8,1,(u,v)=>{
      const [x,y]=edge(u),size=mix(a,z,v);
      return light(.5+(x-.5)*size,.5+(y-.5)*size,mix(da,dz,v));
    },front,color);
    b.patch('head',24,7,(u,v)=>{
      const dish=(1-(2*u-1)**2)*(1-(2*v-1)**2);
      return light(.068+.864*u,.068+.864*v,.016+.029*dish+.0043*Math.cos(tau*u*8));
    },front);
    for(const i of [2,3,7,8,13,14,15]){
      b.patch('metal',1,4,(u,v)=>light(.071+.857*(i+u*.096)/16,.107+.789*v,.013),front,0xdadede);
    }
    for(const y of [.148,.195,.255,.731,.769,.831]){
      b.patch('metal',12,1,(u,v)=>light(.076+.848*u,y+.016*v,.013),front,0xebf1f5);
    }
    const focus=light(.5,.512,.019);
    rod(b,'metal',focus,[focus[0],focus[1],focus[2]-.007],.013,0xd9dcdd,12,.009);
    b.patch('metal',4,1,(u,v)=>light(.491+.016*v,.225+.292*u,.013),front,0xb1bfcc);
    function corner(u,v,lift){
      const a=Math.min(1,u*1.5),t=Math.max(0,u*3-2);
      const y=mix(.514+.005*a+.010*t,.644-.009*a-.027*t**1.42,v);
      let p;
      if(t>0){
        const length=.072*(.77+.23*Math.sin(v*Math.PI))-.019*(1-v);
        p=c.side(k,-c.L+t*length,y,lift);
      }else{
        p=c.face(-1,k*mix(.818,1,a),y,-lift*(1-a**5));
        p[0]+=k*lift*a**4;
      }
      return p;
    }
    b.patch('satin',15,5,(u,v)=>corner(u,v,.0028),normal,0x414345);
    b.patch('markerLens',24,6,(u,v)=>corner(.028+.945*u,.045+.904*v,.005+.002*Math.sin(tau*10*u)),normal,0xaeafae);
    for(const x of [.34,.366,.664])b.patch('metal',1,4,(u,v)=>corner(x+u*.014,.068+.865*v,.008),normal,0xe2e2d8);
    for(const y of [.101,.164,.693,.878])b.patch('metal',18,1,(u,v)=>corner(.024+.946*u,y+.021*v,.008),normal,0xededef);
    b.patch('lampCover',18,5,(u,v)=>corner(.005+.985*u,v,.010+.003*Math.sin(Math.PI*v)),normal,white);
  }

  function trimOpening(b,c,dir,o,edgeStops,cuts){
    if(o.kind==='fd-tail')return fdGarnish(b,c);
    if(c.id==='fd3s'&&o.kind==='plate'){
      // The number plate is bolted to a straight bracket. Only the sides
      // of the recess follow the rolled-under lower face.
      const back=([q,y],d)=>[q*.657,y,c.L-.066+.092*(y-.26)+d];
      const poly=o.poly;
      for(let i=0;i<poly.length;i++){
        const a=poly[i],z=poly[(i+1)%poly.length];
        const stops=edgeStops(a,z),steps=stops.length-1;
        b.patch('paint',steps,2,(u,v)=>{
          const p=between(a,z,stops[Math.round(u*steps)]);
          return between(c.face(1,...p),back(p,0),v);
        },[-a[0],.26-a[1],.03],c.s.paint);
      }
      b.face('trim',poly.map(p=>back(p,-.001)),[0,0,1],0x292a2d);
      b.face('marks',rect(-.251,.186,.251,.351).map(p=>back(p,.014)),[0,0,1],white,labelUV('plate'));
      return;
    }
    const {poly,kind}=o,out=[0,0,dir];
    const [x0,y0,x1,y1]=bounds(poly),cx=(x0+x1)/2,cy=(y0+y1)/2,dx=x1-x0,dy=y1-y0;
    const duct=['radiator','duct','grille','intake'].includes(kind),complex=kind.endsWith('-tail')||kind==='projector';
    const depth=duct?(kind==='grille'?.039:kind==='duct'?.046:.067):kind==='plate'?.034:kind==='cover'?.002:kind==='fog'?.040:.014;
    // An independent lens mould bridges the crease in the bumper beneath.
    const at=(x,y,d)=>{
      const t=clamp((y-y0)/dy,0,1),a=c.face(dir,x,y0),z=c.face(dir,x,y1);
      return [mix(a[0],z[0],t),y,mix(a[2],z[2],t)-dir*d];
    };
    const scale=duct?.951:kind==='fc-tail'?.995:.972;
    const inner=poly.map(([x,y])=>[mix(cx,x,scale),mix(cy,y,duct?.864:kind==='fc-tail'?.981:.925)]);
    for(let i=0;i<poly.length;i++){
      const j=(i+1)%poly.length;
      const painted=(duct&&kind!=='intake')||kind==='plate'||kind==='r32-tail'||kind==='fog';
      const stops=edgeStops(poly[i],poly[j]),steps=stops.length-1;
      const lip=duct&&kind!=='grille'?.49:1;
      const returnAt=(u,v)=>{
        const t=stops[Math.round(u*steps)];
        const p=between(poly[i],poly[j],t),q=between(inner[i],inner[j],t);
        return between(c.face(dir,...p),at(...q,depth),v);
      };
      const normal=[cx-poly[i][0],cy-poly[i][1],dir*.16];
      b.patch(painted?'paint':'satin',steps,1,(u,v)=>returnAt(u,v*lip),normal,painted?c.s.paint:black);
      if(lip<1)b.patch('trim',steps,1,(u,v)=>returnAt(u,mix(lip,1,v)),normal,0x262a2d);
      if(kind==='projector')b.patch('satin',steps,1,(u,v)=>at(...between(inner[i],inner[j],stops[Math.round(u*steps)]),depth+.050*v),normal,0x353940);
    }
    const fcFog=c.id==='fc3s'&&kind==='fog';
    const mat=kind==='plate'&&c.id==='gc8'?'paint':fcFog?'satin':{amber:'amber',reflector:'tail',fog:'head',indicator:'markerLens',cover:'paint',plate:'trim','r32-tail':'paint'}[kind]||'satin';
    const col=mat==='paint'?c.s.paint:duct||complex||fcFog||kind==='plate'?0x24282a:
      c.id==='fc3s'&&kind==='amber'?0xb49a86:white;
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
        const [a,t]=softRect(u,v,.34);
        return at(cx+.011*Math.sign(cx)+(a-.5)*.221*shrink,cy+(t-.5)*.075*shrink,d);
      };
      b.patch('satin',12,5,(u,v)=>lens(u,v,.026),out,0x101317);
      b.patch('metal',12,4,(u,v)=>lens(u,v,.024,.948),out,0x959791);
      b.patch('head',12,6,(u,v)=>lens(u,v,.022-.005*Math.sin(Math.PI*u),.906),out,0xc4c1ab);
      b.patch('lampCover',12,4,(u,v)=>lens(u,v,.015-.006*Math.sin(Math.PI*u),.926),out,0xb4b4af);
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
      for(let i=0;i<20;i++){
        const q=.635+i*.013,half=.016+.009*Math.sin(Math.PI*i/19);
        b.patch('metal',1,3,(u,v)=>at(k*(q+.0015*u),.403+.097*(q-.635)+(2*v-1)*half,.0005),out,0xbbbcbc);
      }
      panel(b,'lampCover',inner,(x,y)=>at(x,y,-.003),out,0xcdd2d3);
    }else if(kind==='projector'){
      if(c.id==='gc8')imprezaLamps(b,c,Math.sign(cx),at);
      else skylineHeadlight(b,c,Math.sign(cx),at);
    }else if(kind==='cover'){
      // The late car has a pair of painted rectangular STi covers. Their
      // central ridge aligns with the bumper return beside each indicator.
      const k=Math.sign(cx);
      b.patch('paint',14,4,(u,v)=>at(k*mix(.537,.773,u),.339+.015*v,-.009-.008*Math.sin(Math.PI*v)),out,c.s.paint);
      mark('make',cx,.381,dx*.76,.047,-.020);
      mark('fogText',cx,.286,dx*.82,.034,-.020);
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
    if(complex && kind!=='r32-tail')panel(b,'lampCover',inner,(x,y)=>{
      const dome=(1-((x-cx)/(dx*.51))**2)*(1-((y-cy)/(dy*.51))**2);
      return at(x,y,-.004-.010*Math.max(0,dome));
    },out,0xe6e5dc);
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
    b.patch('markerLens',24,4,(u,v)=>clear(u,v,.0075),face,white);
    shell('reverseLens',.019,.216,.053,.375,.009,white,9);
    // A continuous strip of high gloss over stepped internal reflectors.
    for(const [a,z] of [[.041,.269],[.273,.530],[.534,.751]]){
      b.patch('tail',8,4,(u,v)=>lens(mix(a,z,u),.424+.519*v,
        .0067+.0024*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)),face,0xffced5);
    }
    for(const u of [.219,.228])shell('metal',u,u+.006,.049,.383,.009,0xaaa698,2);
    for(const v of [.12,.22,.39,.59,.77,.87])b.patch('metal',17,1,(u,t)=>clear(u,v+.038*t,.009),face,0xfafaf9);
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
    const out=[0,0,1],axis=cy+.001;
    for(const x of [.570,.865]){
      const outer=x>.67,rx=outer?.107:.104;
      const lens=(u,r,d)=>at(k*(x+rx*r*Math.cos(u*tau)),axis+.085*r*Math.sin(u*tau),d);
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
      },out,0x966560,(u,v)=>uv(u,mix(.46,.96,v)));
      // A red passive reflector stays visible between bright brake rings.
      b.patch('satin',36,3,(u,v)=>lens(u,.442*v,-.0058+.0019*v*v),out,0xc53b45);
      b.patch('lampCover',36,5,(u,v)=>lens(u,.968*v,-.009+.010*v*v),out,0x992432);
    }
    // The small amber indicator is heavily smoked even under direct sun.
    const rectAt=(u,v,w,h,d)=>{
      const [x,t]=softRect(u,v,.17);
      return at(k*(.718+(x-.5)*w),axis+(t-.5)*h,d);
    };
    b.patch('satin',8,6,(u,v)=>rectAt(u,v,.077,.087,.008),out,0x1c1816);
    b.patch('amber',8,6,(u,v)=>rectAt(u,v,.060,.072,.006),out,0x786059);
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
    applique('make',-.747,.788,.182,.036,.0036);
    applique('vspec',.746,.793,.179,.037,.0036);
    applique('grade',.352,.706,.118,.070,.0047);
    // Dark horizontal shut line and bevel either side of the pressed letters.
    const bead=[[.540,.001],[.546,.0035],[.562,.006],[.627,.0058],
      [.644,.004],[.647,.001],[.651,.001],[.655,.005],[.672,.001]];
    b.patch('paint',34,bead.length-1,(u,v)=>{
      const [y,d]=bead[Math.round(v*(bead.length-1))];
      return point((u*2-1)*(.443+.079*((y-.66)/.133)**2),y,d);
    },out,c.s.paint);
    tube(b,'trim',seq(24,u=>point((2*u-1)*.451,.649,.0025)),.0026,0x131619,6);
    applique('name',0,.596,.789,.057,.0070);
    const key=point(0,.735,.001);
    for(const [r,d,l,col] of [[.019,0,.004,0x2a2e32],[.0155,.004,.006,0xaeb5b5],[.011,.006,.007,0x242627]]){
      rod(b,'metal',[key[0],key[1],key[2]+d],[key[0],key[1],key[2]+l],r,col,20);
    }
    // The lower lip follows the panel around both corners and dips below the
    // two vertical inserts. The end radii taper it back into the return.
    const lip=[[.228,-.004],[.232,.005],[.239,.009],[.257,.008],[.268,.007],[.285,-.001]];
    b.patch('paint',60,lip.length-1,(u,v)=>{
      const q=u*2-1,t=Math.abs(q),[y,d]=lip[Math.round(v*(lip.length-1))];
      return point(q*.918,y+.014*t**5,d*(1-t**12));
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
      [0,0,0,.008,-.031,-chord*.50,chord*.50,0],
      [.38,.50,.50,.007,-.032,-.105,.084,0],
      [.56,.662,.654,.004,-.040,-.127,.069,0],
      [.65,.714,.686,.003,-.044,-.140,.055,0],
      [.72,span-.012,.702,-.004,-.062,-.145,.043,0],
      [.79,span-.004,.698,-.024,-.075,-.154,.035,0],
      [.88,span-.003,.692,-.043,-.097,-.177,.029,.19],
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
    b.patch('satin',42,dam.length-1,damAt,(u,v)=>[0,.3,v<.38?-1:1],0x37383b);
    for(const u of [0,1])b.patch('satin',dam.length-1,1,(v,t)=>{
      const p=damAt(u,v);p[1]-=.022*t;return p;
    },[2*u-1,0,0],0x25282e);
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
      const z=zWing+mix(section(u,5),section(u,6),v);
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

  // Tall early A-Spec-style spoiler. The upper foil leans back from
  // molded pedestals, joined at the deck by a second arched blade.
  function fdWing(b,c){
    const {s,h,L}=c,[station,height,span,chord,mount]=h.wing;
    const section=(q,v)=>{
      const n=Math.abs(q),a=v*tau,t=.5+.5*Math.cos(a);
      const y=height+.010*n*n+.015*t+.007*Math.sin(t*Math.PI);
      const z=L*station-.054*n*n+chord*(t-.5)*(1-.12*n**4);
      return [span*q,y+Math.sin(a)*(.020-.011*t),z];
    };
    const foilOut=(u,v)=>[0,Math.sin(tau*v),Math.cos(tau*v)];
    b.patch('paint',24,16,(u,v)=>section(2*u-1,v),foilOut,s.paint);
    const base=(q,v)=>{
      const n=Math.abs(q),root=T.MathUtils.smoothstep(n,.64,.97),a=v*tau,t=.5+.5*Math.cos(a);
      const x=(mount-.003)*q,z=1.764-.039*n*n+.158*t;
      const y=.908-.034*n*n-.023*root+.010*t+.010*Math.sin(Math.PI*t);
      return [x,y+Math.sin(a)*(.018+.018*root)*(1.05-.23*t),z];
    };
    b.patch('paint',32,12,(u,v)=>base(2*u-1,v),foilOut,s.paint);
    for(const k of [-1,1]){
      const out=[k,0,0];
      for(const [profile,count] of [[base,12],[section,16]]){
        const points=seq(count,t=>profile(k,t)).slice(0,-1);
        b.face('paint',points,out,s.paint);
      }
      // Loft each pillar around its perimeter, widening the two roots
      // so the lower blade blends into the actual deck instead of floating.
      const wall=(u,v)=>{
        const a=u*tau,t=.5+.5*Math.cos(a),sine=Math.sin(a);
        const w=.023+.038*(1-v)**5;
        const x=mix(mount-.022,span-.029,v)+sine*w-.018*Math.sin(v*Math.PI);
        const z=1.625+.242*t+(1-t)*.016*(1-v);
        const blade=section(k*(span-.029)/span,u);
        return [k*x,mix(.789-.049*t,blade[1]-.001,v),
          mix(z,blade[2],v)+.024*Math.sin(v*Math.PI)];
      };
      b.patch('paint',24,9,wall,u=>[k*Math.sin(tau*u),0,Math.cos(tau*u)],s.paint);
      // Recessed adjustment plate and two socket bolts at the wingtip.
      const plate=u=>{
        const a=tau*u,t=.5+.5*Math.cos(a);
        return [k*(span+.0012),height+.014+.016*t+.006*Math.sin(a),L*station-.054+.118*(t-.5)];
      };
      tube(b,'satin',seq(24,plate),.00085,0xa08950,5);
      for(const t of [.21,.79]){
        const p=[k*(span+.0013),height+.014+.016*t,L*station-.054+.118*(t-.5)];
        rod(b,'metal',p,[p[0]+k*.0014,p[1],p[2]],.0037,0xa9a8a1,8);
      }
    }
  }

  function savannaWing(b,c){
    const {s,h,L,top}=c;
    const [station,wingY,span,chord,mount]=h.wing,zWing=station*L;
    const aero=(q,v,lower=false)=>{
      const n=Math.abs(q),tip=T.MathUtils.smoothstep(n,.76,1);
      const z=zWing-.058*n*n+(v-.5)*chord*(1-.33*tip);
      const arch=Math.sin(Math.PI*v)**.64;
      const y=wingY-.006*tip+.012*v+.010*arch;
      return [q*span*(1-.018*(2*v-1)**6),y-(lower?(.014+.022*arch)*(1-.17*tip):0),z];
    };
    b.patch('paint',26,7,(u,v)=>aero(2*u-1,v),up,s.paint);
    b.patch('paint',26,7,(u,v)=>aero(2*u-1,v,true),[0,-1,0],s.paint);
    for(const v of [0,1])b.patch('paint',26,2,(u,t)=>between(aero(2*u-1,v,true),aero(2*u-1,v),t),[0,0,v?1:-1],s.paint);
    for(const k of [-1,1]){
      // Four cast pedestals, each seated on the physical quarter or deck.
      // Sample the blade underside at the same coordinates as its mount.
      for(const [baseX,topX,halfWidth] of [[mount,.681,.033],[.342,.344,.0135]]){
        const rings=seq(24,u=>{
          const angle=tau*u,t=.5+.5*Math.cos(angle),side=Math.sin(angle);
          const under=aero(k*(topX+halfWidth*.70*side)/span,.21+.54*t,true);
          const x=k*(baseX+halfWidth*side),z=under[2]-.015-(1-t)*.032;
          let station=z,fract=x/c.W;
          for(let i=0;i<4;i++){
            const deck=top(station,fract);
            station=clamp(station+z-deck[2],-L,L);fract+=(x-deck[0])/c.W;
          }
          const base=top(station,fract);base[1]-=.002;under[1]+=.001;
          return [base,under];
        });
        b.patch('paint',24,3,(u,v)=>between(...rings[Math.round(24*u)],v),
          u=>[k*Math.sin(tau*u),0,Math.cos(tau*u)],s.paint);
      }
      b.patch('paint',7,2,(u,v)=>between(aero(k,u,true),aero(k,u),v),[k,0,0],s.paint);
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
    // The front return is rolled around the open T-shaped scoop.
    // Work in bonnet station coordinates so the flanges stay flush.
    const crown=(q,v)=>{
      const n=Math.abs(q),z=-1.285+.286*v+.045*n*n*(1-v);
      const width=.292*(1+.071*Math.sin(Math.PI*v)-.210*v);
      const lift=.067*(1-v)**1.31*(1-.095*n*n-.90*n**10);
      return top(z,width*q/top(z,1)[0],lift+.0017);
    };
    const lip=(q,v,d=0)=>{
      const p=crown(q,0),bend=Math.sin(v*Math.PI);
      p[2]+=.018*v-.007*bend+d;
      p[1]-=.011*v-.003*bend;
      return p;
    };
    b.patch('paint',26,8,(u,v)=>crown(2*u-1,v),up,paint);
    b.patch('paint',26,4,(u,v)=>lip(2*u-1,v),(u,v)=>[0,1-2*v,-1],paint);
    const mouth=(q,v,d=0)=>{
      const p=lip(q,1,d),floor=crown(q,0);
      const y=top(-1.255+d,floor[0]/top(-1.255+d,1)[0],.002)[1];
      p[1]=mix(y,Math.max(p[1],y),v);return p;
    };
    b.patch('trim',26,3,(u,v)=>mouth((2*u-1)*.985,v,.032),front,0x0f1318);
    b.patch('satin',26,3,(u,v)=>mouth((2*u-1)*.981,1,.033*v),[0,-1,0],0x15233b);
    for(const q of [-.709,-.242,.242,.709]){
      b.patch('satin',3,3,(u,v)=>mouth(q+.011*(2*u-1),v,.004+.009*Math.abs(2*u-1)),front,0x39465b);
    }
    for(const k of [-1,1]){
      b.patch('paint',14,4,(u,v)=>{
        const p=crown(k,u),edge=top(-1.240+.241*u,k*(.342-.108*u)/top(-1.240+.241*u,1)[0],.0009);
        return between(p,edge,v);
      },[k,1,0],paint);
      // The outboard vents have mesh below a rolled lip. Their trailing
      // edges follow the swage running into the headlamp shut line.
      for(const offset of [0,.103]){
        const vent=(u,v,rise)=>{
          const [a,t]=softRect(u,v,.46),z=-1.537+.220*t+.019*a;
          return top(z,k*(.338+offset+.081*a+.031*t)/top(z,1)[0],rise);
        };
        b.patch('trim',7,5,(u,v)=>vent(u,v,.0034),up,0x191d22);
        for(let i=0;i<10;i++)b.patch('satin',8,1,(u,v)=>vent(.047+.907*u,(i+.5+.20*v)/10+.021*Math.cos(tau*4*u),.0047),
          up,0x454749);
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
    b.patch('paint',19,section.length-1,(u,v)=>{
      const [dy,lift]=section[Math.round(v*(section.length-1))];
      const h=y+dy*(front?.606:1),depth=lift*(front?.59:.70);
      if(u<.315){
        const q=mix(front?.921:.831,1,u/.315),p=c.face(dir,k*q,h);
        const blend=T.MathUtils.smoothstep(u,.022,.315);
        p[0]+=k*depth*blend;
        p[2]+=dir*.008*blend*(1-blend);
        return p;
      }
      const z=mix(dir*c.L,jamb(axle,dir,h,.012),(u-.315)/.685);
      return c.side(k,z,h,depth*(1-T.MathUtils.smoothstep(u,.72,1)));
    },u=>[k,0,dir*Math.max(0,.33-u)],c.s.paint);
  }

  function equipment(b,raised,closed,c){
    const {id,s,h,L,top,side}=c;
    const path=(material,pts,r,color)=>tube(b,material,pts,r,color,5);
    const pop=id==='fd3s'||id==='fc3s';
    if(id==='fd3s'){
      const badge=[[0,.478],[.031,.458],[.040,.465],[.027,.486],[0,.497],[-.027,.486],[-.040,.465],[-.031,.458],[0,.478],[.029,.486]];
      path('metal',badge.map(([q,y])=>c.face(-1,q,y,-.004)),.0028,0xdbdddf);
      path('metal',[c.face(-1,0,.478,-.004),c.face(-1,-.029,.486,-.004)],.0026,0xdbdddf);
    }else if(id==='fc3s'){
      b.patch('marks',9,4,(u,v)=>c.face(-1,-.388+.083*(1-2*u),.470+(v-.5)*.023,-.002),[0,1,-1],white,
        (u,v)=>[(510+220*u)/1024,1-(174+78*(1-v))/512]);
    }else if(id==='bnr32'){
      // Small overhanging edge above the Nismo grille.
      const hem=[[.623,.001],[.628,.009],[.633,.015],[.638,.016],[.646,.013],[.654,.004],[.659,-.001]];
      b.patch('paint',28,hem.length-1,(u,v)=>{
        const q=2*u-1,[y,reach]=hem[Math.round(v*(hem.length-1))];
        return c.face(-1,.456*q,y,-reach*(1-q**8));
      },[0,.3,-1],s.paint);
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
          seq(7,t=>c.face(-1,k*mix(.808,q,t),mix(.634,lip,1-(1-t)**1.9),-.0017));
        seam.push(...seq(29,t=>top(mix(-L,h.cabin[0]+.083,t),k*mix(q,.838,t),.0014)).slice(1));
        path('trim',seam,.0019,0x24272b);
      }
      if(id==='gc8'){
        // The lid cut runs outside the spoiler feet and meets the glass flange.
        const corner=.95,start=h.cabin[3]-.134*corner*corner;
        path('trim',seq(28,t=>{
          const q=mix(corner*h.rail[3],.947,T.MathUtils.smoothstep(t,0,.55))-.015*T.MathUtils.smoothstep(t,.62,1);
          return top(mix(start,L,t),k*q,.0011);
        }),.0024,0x29354b);
      }else if(id==='bnr32'){
        const nose=h.cabin[3]-.134*.985**2,end=.879;
        const seam=seq(31,t=>top(mix(nose,L,t),k*mix(.899,end,t),.0013));
        const lip=top(L,k*end);
        seam.push(...seq(10,t=>c.face(1,k*mix(end,.861,t),mix(lip[1],.764,t),-.0013)).slice(1));
        path('trim',seam,.0020,0x252629);
      }
    }
    let headlamp=c.face(-1,id==='gc8'?.650:.702,id==='gc8'?.572:.568,-.011);
    if(pop)for(const k of [-1,1])headlamp=popUp(b,raised,closed,c,k);
    if(id==='gc8')imprezaBonnet(b,c);
    if(id==='fc3s'){
      const z0=-1.454,z1=-1.091,hw=.222,off=-.055;
      const onHood=(x,z,lift=0)=>top(z,x/top(z,1)[0],lift);
      // A rounded front lip, black throat set back from it and flared skirts
      // make the pressed bonnet inlet legible even with the headlamps off.
      function scoop(q,v){
        const n=Math.abs(q),z=mix(z0,z1,v)+.043*n*n*(1-v);
        const x=off+q*hw*(1+.10*Math.sin(Math.PI*v)-.28*v);
        const lift=.047*(1-v)**.83*(1-.05*n*n-.90*n**10);
        return onHood(x,z,lift+.0015);
      }
      b.patch('paint',24,12,(u,v)=>scoop(2*u-1,v),up,s.paint);
      const mouth=(q,t,recess)=>{
        const roof=scoop(q,0),base=onHood(roof[0],roof[2]+recess,t*.001);
        return [base[0],mix(base[1]+.002,roof[1]-.003,t),base[2]];
      };
      b.patch('satin',22,4,(u,v)=>mouth(1.88*u-.94,v,.029),[0,0,-1],0x191d20);
      b.patch('paint',24,4,(u,v)=>{
        const q=2*u-1,p=scoop(q,0);
        p[1]-=.010*(1-v);p[2]-=.0045*Math.sin(v*Math.PI);return p;
      },[0,0,-1],s.paint);
      for(const v of [0,1])b.patch(v?'paint':'satin',22,3,(u,t)=>mouth(1.88*u-.94,v,.029*t),
        v?[0,-1,0]:up,v?s.paint:0x262a2c);
      for(const q of [-1,1])b.patch('paint',12,4,(u,t)=>{
        const p=scoop(q,u),foot=onHood(p[0]+q*.043*(1-u),p[2],.001);
        return between(foot,p,t);
      },[q,1,0],s.paint);
    }
    if(id==='fd3s'||id==='fc3s'){
      for(const k of [-1,1]){
        for(const [label,z,y,w,d] of [['team',id==='fd3s'?1.130:1.19,id==='fd3s'?.753:.731,id==='fd3s'?.361:.329,.074],['sponsor',id==='fd3s'?-.451:-.406,.566,.142,.138]]){
          const [x0,y0,ww,hh]=labels[label];
          b.patch('marks',12,4,(u,v)=>side(k,z+k*(.5-u)*w,y+(v-.5)*d,.0024),[k,0,0],white,
            (u,v)=>[(x0+ww*u)/1024,1-(y0+(1-v)*hh)/512]);
        }
        if(id==='fd3s'){
          // A pressed, forward-opening scallop wraps around the cooler
          // outlet. The dark core sits in the shallow part of the recess.
          const slot=(u,v,lift)=>{
            const [a,t]=softRect(u,v,.78);
            return side(k,-.909+.046*(1-t)+.208*a,.236+.187*t+.007*a,lift);
          };
          b.patch('satin',12,12,(u,v)=>slot(u,v,.007),[k,0,0],0x171b1d);
          b.patch('paint',10,12,(u,v)=>slot(.20+.80*u,v,.008+.014*(1-u)**2*Math.sin(Math.PI*v)),[k,0,0],s.paint);
          b.patch('trim',2,12,(u,v)=>slot(.20,v,.007+.015*u*Math.sin(Math.PI*v)),[-k,0,-1],0x242426);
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
        const y=dir<0?(id==='fd3s'?.429:id==='fc3s'?.443:.498):(id==='fd3s'?.511:id==='fc3s'?.472:id==='gc8'?.587:.519);
        const end=dir<0&&pop?-L+(id==='fd3s'?.012:.106):dir*L;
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
          join.push(...seq(7,t=>top(end,k*mix(1,.908,t),.0015)).slice(1));
          path('trim',join,.0021,0x494844);
        }
      }
      if(id!=='fd3s'){
        const profile=mouldings[id],fc=id==='fc3s',mid=fc?.401:profile[2][0];
        const front=s.frontZ,rear=front+s.wheelbase;
        const segments=[[jamb(front,1,mid,.015),jamb(rear,-1,mid,.015)]];
        if(id!=='gc8')segments.push([jamb(rear,1,mid,.012),fc?L:L-.038]);
        if(fc)segments.push([-L,jamb(front,-1,mid,.012)]);
        for(const [a,z] of segments){
          b.patch('paint',fc?30:18,profile.length-1,(u,v)=>{
            const [y,depth]=profile[Math.round(v*(profile.length-1))],taper=fc?12:28;
            const base=fc?0:.0018;
            return side(k,mix(a,z,u),y,base+(depth-base)*Math.min(1,taper*u,taper*(1-u)));
          },outward,s.paint);
          if(fc)path('trim',seq(24,u=>side(k,mix(a,z,u),.36,.0015)),.00125,0x918f8c);
        }
      }
      // Quarter-panel fuel flap with a stamped seam. Only the filler side has this panel.
      if(k===(id==='gc8'||id==='bnr32'?1:-1)){
        const z=s.frontZ+s.wheelbase+(id==='fd3s'?.372:id==='bnr32'?.485:id==='gc8'?.211:.328), y=id==='fd3s'?.616:c.top(z,1)[1]-(id==='bnr32'?.163:id==='gc8'?.140:.092);
        const a=id==='fd3s'?.079:.091,height=id==='fc3s'?.056:id==='fd3s'?.079:.067;
        const curve=n=>Math.sign(n)*Math.abs(n)**(id==='fd3s'?.92:.43);
        path('trim',seq(36,u=>{
          const row=y+height*curve(Math.sin(tau*u)),along=z+a*curve(Math.cos(tau*u));
          return side(k,id==='fd3s'?c.sideStation(along,row):along,row,.0018);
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
        marker(-L+.241,.406,.145,.031,'amber',0xdfac86,.21);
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
          const [a,t]=softRect(u,v,.734),y=.40+.042*t;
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
    if(id==='fc3s'){badge('grade',-.595,.739,.182,.029);badge('make',.586,.739,.155,.033);}
    if(id==='bnr32')skylineRearPanel(b,c);
    // A rolled stainless lip, recessed black bore and separate rear canister.
    const tipZ=id==='gc8'?2.166:c.face(1,h.tip/c.face(1,1,.32)[0],.32)[2]+.026;
    const tip=[h.tip,id==='fd3s'?.164:id==='gc8'?.218:id==='fc3s'?.155:id==='bnr32'?.158:c.sillAt(L)*.70+.046,tipZ],r=id==='fd3s'?.052:id==='gc8'?.051:id==='fc3s'?.064:.056;
    rod(b,'metal',[tip[0],tip[1]+.022,tip[2]-.31],[tip[0],tip[1]+.012,tip[2]-.12],r*1.45,0x5a5751,20);
    function pipe(t,rad,z){return [tip[0]+rad*Math.cos(t*tau),tip[1]+rad*Math.sin(t*tau),tip[2]+z];}
    for(const [r0,z0,r1,z1,mat,col] of [[r,-.17,r,0,'metal',0x90918c],[r,0,r*.84,.002,'metal',0xd4d1bf],[r*.84,.002,r*.80,-.042,'satin',0x242422]])
      b.patch(mat,32,2,(u,v)=>pipe(u,mix(r0,r1,v),mix(z0,z1,v)),(u)=>[Math.cos(u*tau),Math.sin(u*tau),1],col);
    b.face('trim',seq(28,t=>pipe(t,r*.81,-.042)).slice(0,-1),out,id==='gc8'?0x010102:0x151616);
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
    const {id,s}=c,[,width,inches,count,metal]=s.wheel;
    const cast=id==='fc3s',lip=width*.5,rim=.0127*inches;
    const join=rim-(cast?.013:.022),disc=cast?.141:.162;
    const polished=cast?0xb6b7b1:0xe7e8e4;
    const out=[1,0,0];
    const band=(a,b,r,col)=>ring([[a,r],[b,r]],'metal',col,56);
    // Tire bead, turned outer flange, inner step and shaded inner barrel.
    ring([[lip*.844,rim+.013],[lip*.928,rim+.010],[lip*.952,rim+.007],[lip*.953,rim+.003],
      [lip*.928,rim+.001],[lip*.771,join+.007],[lip*.721,join+.004]],'rim',polished);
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
      [[.063,.029,.58,.018],[.080,.030,.62,.019],[.096,.024,.65,.020],
        [.123,.022,.675,.020],[.165,.023,.68,.020],[join-.010,.028,.67,.020],[join+.003,.038,.64,.021]];
    const shape=x=>Math.sign(x)*Math.abs(x)**(cast?.80:.34);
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
    const stations=[[53,23,75],[62,32,78],[74,32,85],[89,26,91],
      [111,28,94],[153,24,96],[172,25,96],[187,32,94],[193,38,91]];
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
    // MS-02. Five deep apertures index to the bolt circle, while seven
    // smaller vents break up the outer band under the machined lip.
    const cast=0xc9cdd0,silver=0xe4e6e7,front=[1,0,0],step=tau/5;
    const shell=.195,outer=.121,hub=.040;
    ring([[half*.89,rim+.004],[half*.97,rim+.002],[half*.99,rim-.002],
      [half*.982,rim-.006],[half*.92,rim-.010],[half*.797,rim-.012]],'rim',silver,56);
    ring([[half*.797,rim-.012],[.050,.202],[-half*.84,.202]],'rim',0x767d82,49);
    ring([[.046,shell],[.035,shell],[.031,.160],[.035,.157],[.035,.085],[.043,.081]],'metal',0x797878,32);
    ring([[.047,.077],[.078,.043],[.079,.026],[.082,.022],[.082,.0001]],'rim',0x90969a,26);
    for(let i=0;i<5;i++){
      const a=i*step;
      // A ring of quads joins the bore to the exact angular boundaries
      // shared with its neighbours. The dark rotor shows through each hole.
      const sector=[
        ...seq(12,t=>[outer,(t-.5)*step]).slice(0,-1),
        ...seq(4,t=>[mix(outer,hub,t),step*.5]).slice(0,-1),
        ...seq(8,t=>[hub,(.5-t)*step]).slice(0,-1),
        ...seq(4,t=>[mix(hub,outer,t),-step*.5])
      ];
      const aperture=(u,v)=>{
        const [r,w]=sector[Math.round(u*(sector.length-1))];
        const p=radial(.078+.011*(r-hub)/(outer-hub),r,a+w);
        const d=Math.atan2(Math.sin(w)*r,Math.cos(w)*r-.081);
        const [x,rad]=[[.049,.028],[.079,.029],[.083,.031],[.084,.034]][Math.min(3,v)];
        const start=radial(x,.081,a);
        start[1]+=rad*Math.cos(d+a);start[2]+=rad*Math.sin(d+a);
        return v===4?p:start;
      };
      b.patch('rim',sector.length-1,4,(u,v)=>aperture(u,Math.round(v*4)),u=>{
        const p=aperture(u,1);return [.024,.081*Math.cos(a)-p[1],.081*Math.sin(a)-p[2]];
      },cast);
      const line=a+step*.5;
      b.patch('rim',4,4,(u,v)=>radial(.082+.007*v+.0038*Math.sin(u*Math.PI),
        .069+.051*v,line+(u-.5)*.116),front,0xbec4c9);
      const p=radial(.080,.05715,line),pin=t=>[t,p[1],p[2]];
      rod(b,'rim',pin(.079),pin(.085),.016,0x999da2,12,.013);
      rod(b,'satin',pin(.085),pin(.086),.012,0x212326,12);
      rod(b,'metal',pin(.086),pin(.095),.008,0x959ca4,6);
    }
    ring([[.089,outer-.002],[.093,.122],[.094,.143],[.092,.155],[.089,.166],[.083,.172]],'rim',cast,60,-1);
    // Cast-in model and maker indices wrap around the recessed wheel dish.
    for(const k of [0,1])b.patch('marks',34,1,(u,v)=>radial(.0946,.128+.020*v,(u+k-.5)*Math.PI),
      front,white,(u,v)=>[1-u,1-(422+65*(1-v))/512]);
    for(let j=0;j<7;j++){
      const arc=tau/7,start=j*arc;
      b.patch('rim',6,3,(u,v)=>{
        const a=start+arc*(.244+.512*u);
        return radial(.083-.018*v+.002*Math.sin(v*Math.PI),mix(.171,.202,v),a);
      },front,cast);
      for(const k of [-1,1])b.patch('rim',1,3,(u,v)=>{
        const a=start+arc*k*(.244-.022*Math.sin(v*Math.PI))-.016*k*u;
        return radial(.083-.018*v-.012*u,mix(.171,.202,v),a);
      },[1,k*Math.sin(start),-k*Math.cos(start)],0x75797c);
    }
    ring([[.075,.039],[.084,.036],[.093,.033],[.094,.029],[.095,.002]],'metal',silver,28);
    b.face('marks',[[.096,-.023,.023],[.096,-.023,-.023],[.096,.023,-.023],[.096,.023,.023]],
      front,white,labelUV('wheelCap'));
    rod(b,'trim',[.066,0,.195],[.110,0,.190],.0042,black,7);
    rod(b,'metal',[.095,0,.192],[.112,0,.190],.0036,0xbbbbbb,7);
    // The fixed opposing caliper peeks through the five holes as they turn.
    brakes.patch('rim',10,2,(u,v)=>radial(.042,.124+.035*v,-Math.PI*.5+(u-.5)*.92),front,0x323332);
    brakes.patch('rim',10,3,(u,v)=>radial(.046+.010*Math.sin(v*Math.PI),
      .113+.052*v,-Math.PI*.5+(u-.5)*.885),front,0x3c3f42);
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
    ring([[half*.80,shoulder-.003],[half*.58,shoulder-.004],[-half*.78,shoulder-.003]],'rim',alloy);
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
      if(id==='gc8'&&side<0)brake.rotation.x=Math.PI;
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
