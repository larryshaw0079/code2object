// An illustrative, procedural aircraft for the introduction. Reported runs use
// the original Blender renders, never this model or measurements from it.
(() => {
  'use strict';
  const T = window.THREE;
  if (!T) return;
  const PI = Math.PI, tau = 2 * PI;
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));
  const paint = (color, roughness=.36, metalness=.16) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, side:T.DoubleSide });

  function buildAircraft() {
    const aircraft = new T.Group();
    const assemblies = [];
    const blue = paint(0x1474c3), navy = paint(0x093266), ice = paint(0xe4f4fc);
    const gold = paint(0xff911b,.29), turquoise = paint(0x08a5b4);
    const silver = paint(0xadc5d6,.26,.72), steel = paint(0x3d5367,.32,.67);
    const rubber = paint(0x152130,.68,.02), dark = paint(0x0c1d33,.32,.21);
    const glass = new T.MeshPhysicalMaterial({
      color:0x49adc5, metalness:.24, roughness:.13, clearcoat:.85, transparent:true, opacity:.66
    });

    function assembly(x,y,z) {
      const group = new T.Group();
      group.userData.offset = vec(x,y,z);
      aircraft.add(group);
      assemblies.push(group);
      return group;
    }
    function add(group,geometry,material,x=0,y=0,z=0) {
      const mesh = new T.Mesh(geometry,material);
      mesh.position.set(x,y,z);
      group.add(mesh);
      return mesh;
    }
    const sphere = new T.SphereGeometry(1,32,18);
    function oval(g,mat,x,y,z,sx,sy,sz) {
      const mesh = add(g,sphere,mat,x,y,z);
      mesh.scale.set(sx,sy,sz);
      return mesh;
    }
    function rod(g,mat,r,p,q,sides=16) {
      const start=vec(...p), end=vec(...q);
      const mesh=add(g,new T.CylinderGeometry(r,r,start.distanceTo(end),sides),mat);
      mesh.position.lerpVectors(start,end,.5);
      mesh.quaternion.setFromUnitVectors(vec(0,1,0),end.sub(start).normalize());
      return mesh;
    }
    function pipe(g,mat,r,points,closed=false) {
      const path = new T.CatmullRomCurve3(points.map(p=>vec(...p)),closed);
      add(g,new T.TubeGeometry(path,Math.max(16,points.length*2),r,8,closed),mat);
    }
    function ring(g,mat,x,y,z,r,tube,axis='x') {
      const mesh = add(g,new T.TorusGeometry(r,tube,10,48),mat,x,y,z);
      if(axis==='x') mesh.rotation.y = PI/2;
      if(axis==='y') mesh.rotation.x = PI/2;
      return mesh;
    }

    // Loft closed cross sections. Keep the original grid for the wire overlay.
    function loft(g, mat, rows, section, segments=36) {
      const coords=[], triangles=[], edges=[];
      rows.forEach((row,i)=>{
        for (let j=0;j<segments;j++) {
          const a=i*segments+j,b=i*segments+(j+1)%segments;
          coords.push(...section(row,j*tau/segments));
          edges.push(a,b);
          if(i) {
            const c=a-segments,d=b-segments;
            triangles.push(c,d,a,a,d,b);
            edges.push(c,a);
          }
        }
      });
      const geom=new T.BufferGeometry();
      geom.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      geom.setIndex(triangles);
      geom.computeVertexNormals();
      const mesh = add(g,geom,mat);
      mesh.userData.grid = edges;
      return mesh;
    }
    const fuselage=assembly(0,0,0);
    const section = ([x,r,y=0,k=1],a) => [x, y+Math.cos(a)*r, Math.sin(a)*r*k];
    const spin=(group,mat,profile)=>loft(group,mat,profile,section,48);
    spin(fuselage,blue,[
      [-1.79,.59],[-1.68,.65],[-1.35,.706],[-1.1,.72],[-.68,.737],[-.18,.72,.025],
      [.27,.678,.051],[.72,.596,.085],[1.12,.495,.114],[1.6,.39,.15],
      [2.1,.29,.187],[2.57,.207,.22],[2.8,.168,.242],[3,.11,.26],[3.115,.015,.26]
    ]);
    // Tail bands follow the taper of the fuselage.
    spin(fuselage,ice,[[1.45,.429,.14],[1.72,.379,.16],[1.84,.352,.17]]);
    spin(fuselage,turquoise,[[1.83,.355,.17],[1.935,.332,.176]]);
    for(const [x,r,y] of [[-1.31,.713,0],[-.83,.734,0],[.71,.6,.085],[2.1,.291,.187]])
      ring(fuselage,navy,x,y,0,r,.009);
    const engine=assembly(-.38,.005,0);
    spin(engine,navy,[[-2.14,.51],[-2.1,.642],[-2.03,.705],[-1.92,.735],[-1.44,.735],[-1.4,.717],[-1.39,.675]]);
    spin(engine,blue,[[-2.06,.698],[-2,.73],[-1.93,.746],[-1.55,.746]]);
    spin(engine,ice,[[-1.655,.751],[-1.535,.751]]);
    spin(engine,gold,[[-2.04,.55],[-2.16,.551],[-2.192,.586],[-2.182,.65],[-2.14,.7],[-2.075,.735],[-1.991,.733]]);
    rod(engine,dark,.57,[-2.14,0,0],[-1.95,0,0],48);
    for (let i=0;i<16;i++) {
      const c=Math.cos(tau*i/16),s=Math.sin(tau*i/16);
      rod(engine,steel,.062,[-2.151,.27*c,.27*s],[-2.151,.495*c,.495*s]);
      oval(engine,silver,-1.48,.735*c,.735*s,.016,.016,.016);
    }
    // Three scimitar blades share a single shaft.
    const propeller=assembly(-1.05,.025,0);
    const shaft=new T.Group();
    shaft.position.x=-2.32;
    propeller.add(shaft);
    rod(shaft,steel,.165,[-.13,0,0],[.31,0,0]);
    for(let i=0;i<3;i++) {
      const blade = new T.Group();
      shaft.add(blade);
      blade.rotation.x = .26+i*tau/3;
      const bladeCross=([r,w],a)=>[.05*Math.sin(a)+.008*Math.cos(a),r,w*Math.cos(a)+.053*r*r-.035];
      loft(blade,dark,[[.14,.045],[.35,.067],[.57,.13],[.87,.148],[1.18,.11],[1.32,.09]],bladeCross,20);
      loft(blade,gold,[[1.315,.091],[1.43,.065],[1.475,.025],[1.48,0]],bladeCross,20);
      loft(blade,ice,[[1.215,.114],[1.256,.106]],bladeCross,20);
    }
    spin(shaft,gold,[[-.55,.001],[-.517,.105],[-.448,.2],[-.36,.26],[-.25,.308],[-.115,.319],[-.09,.315],[-.09,0]]);
    ring(shaft,silver,-.103,0,0,.317,.017);

    // Raised canopy with a seat, three arches and two rails.
    const cabin=assembly(.05,.94,0);
    oval(cabin,navy,.085,.642,0,.928,.127,.456);
    oval(cabin,dark,.085,.715,0,.82,.08,.405);
    oval(cabin,steel,.385,.856,0,.18,.278,.265).rotation.z=.2;
    oval(cabin,rubber,.413,1,0,.115,.171,.18);
    oval(cabin,glass,.07,.664,0,.89,.621,.424);
    for (const v of [-.59,.12,.66]) {
      const factor=Math.sqrt(1-v*v);
      const points=Array.from({length:21},(_,i)=>{
        const phi=i*PI/20;
        return [.07+v*.889,.666+.622*factor*Math.sin(phi),.425*factor*Math.cos(phi)];
      });
      pipe(cabin,navy,.031,points);
    }
    pipe(cabin,blue,.026,Array.from({length:48},(_,i)=>[.07+.897*Math.cos(i*tau/48),.733,.425*Math.sin(i*tau/48)]),true);
    for (const s of [-1,1]) {
      for(let j=0;j<5;j++) {
        const x=-1.155+j*.122;
        oval(fuselage,navy,x,.178,s*.7,.047,.112,.033).rotation.z=-.38;
      }
      for(let j=0;j<7;j++) {
        const a=(j-3)*.17;
        oval(fuselage,silver,-.88,.734*Math.sin(a),s*.734*Math.cos(a),.013,.013,.013);
      }
    }

    // Tapered airfoils with inset aileron seams, racing stripes and roundels.
    let visibleWing;
    for(const s of [-1,1]) {
      const wing=assembly(-.06,-.23,s*1.04);
      if (s===1) visibleWing=wing;
      const foil=([span,width,thick],a)=>[
        -.326+.098*span+width*Math.cos(a),
        -.365+.075*span+thick*Math.sin(a)*(1-.3*Math.cos(a)),s*span
      ];
      const shapeAt = z=>[z,1.023-.119*z,.18-.026*z];
      const panel=(mat,...zs)=>loft(wing,mat,zs.map(shapeAt),foil,36);
      panel(blue,.21,.69,1.02,1.43,1.82,2.25,2.62,2.81);
      panel(ice,2.807,3.11);
      panel(blue,3.105,3.26,3.37);
      loft(wing,gold,[shapeAt(3.36),[3.49,.58,.08],[3.6,.47,.059],[3.67,.295,.042],[3.704,.14,.02],[3.713,0,0]],foil);
      for(const z of [1.38,2.615,3.36]) {
        pipe(wing,navy,.007,Array.from({length:32},(_,i)=>foil(shapeAt(z),tau*i/32)),true);
      }
      for(const h of [-1,1]) pipe(wing,navy,.008,[.79,1.5,2.28,3.365].map(z=>foil(shapeAt(z),h*.92)));
      for(const [radius,mat,height] of [[.412,ice,0],[.326,navy,.009],[.188,ice,.016],[.109,gold,.023]]) {
        const mark=add(wing,new T.CylinderGeometry(radius,radius,.013,48),mat,-.308,-.077+height,s*2.07);
        mark.rotation.x=-s*.046;
        mark.rotation.z=-.019;
      }
      oval(wing,s<0?turquoise:gold,-.29,-.08,s*3.658,.073,.041,.069);

      const fin=assembly(.48,.16,s*.61);
      const stabilizer=([z,w,t],a)=>[2.46+.24*z+w*Math.cos(a),.241+t*Math.sin(a),s*z];
      loft(fin,blue,[[0,.688,.102],[.62,.541,.071],[1.1,.43,.063],[1.24,.39,.049]],stabilizer);
      loft(fin,ice,[[1.237,.39,.049],[1.36,.328,.036]],stabilizer);
      loft(fin,gold,[[1.357,.33,.036],[1.45,.24,.029],[1.49,.11,.021],[1.514,0,.001]],stabilizer);

      const gear=assembly(-.12,-.78,s*.21);
      const wheelZ=s*1.02;
      rod(gear,silver,.063,[-.58,-.38,s*.715],[-.8,-1.15,wheelZ]);
      rod(gear,navy,.079,[-.58,-.38,s*.715],[-.72,-.84,s*.895]);
      rod(gear,steel,.035,[.16,-.44,s*.625],[-.8,-1.15,wheelZ]);
      ring(gear,rubber,-.8,-1.16,wheelZ,.256,.104,'z');
      rod(gear,silver,.178,[-.8,-1.16,wheelZ-.078],[-.8,-1.16,wheelZ+.078],32);
      rod(gear,navy,.129,[-.8,-1.16,wheelZ-.089],[-.8,-1.16,wheelZ+.089],32);
      oval(gear,gold,-.8,-1.16,wheelZ,.088,.088,.103);
    }
    const tail=assembly(.57,.61,0);
    const rudder=([y,center,width,t],a)=>[center+width*Math.cos(a),y,t*Math.sin(a)];
    loft(tail,blue,[[.26,2.414,.735,.153],[.58,2.55,.599,.118],[.923,2.68,.455,.083],[1.29,2.806,.31,.069]],rudder);
    loft(tail,gold,[[1.288,2.806,.31,.069],[1.384,2.817,.267,.056],[1.441,2.829,.177,.033],[1.46,2.84,.008,.003]],rudder);
    for(const s of [-1,1]) {
      oval(tail,ice,2.678,.923,s*.11,.222,.222,.036);
      oval(tail,turquoise,2.678,.923,s*.139,.148,.148,.018);
    }
    rod(fuselage,steel,.032,[2.41,.016,0],[2.515,-.238,0]);
    ring(fuselage,rubber,2.515,-.238,0,.108,.053,'z');

    const lines=new T.LineBasicMaterial({color:0x225c87,transparent:true,opacity:.68});
    const porcelain=paint(0xb8e2f5,.55,.01);
    const grids=[];
    aircraft.traverse(mesh=>{
      if(!mesh.userData.grid) return;
      const geometry=new T.BufferGeometry();
      geometry.setAttribute('position',mesh.geometry.attributes.position);
      geometry.setIndex(mesh.userData.grid);
      grids.push({mesh,paint:mesh.material,grid:new T.LineSegments(geometry,lines)});
    });
    grids.forEach(({mesh,grid})=>{grid.visible=false; mesh.add(grid)});
    function setWireframe(show) {
      for(const {mesh,paint,grid} of grids) {
        mesh.material=show?porcelain:paint;
        grid.visible=show;
      }
    }
    function separate(amount) {
      for(const group of assemblies) group.position.copy(group.userData.offset).multiplyScalar(amount);
    }
    return {aircraft,shaft,cabin,wing:visibleWing,separate,setWireframe};
  }

  // A soft studio reflection for the painted surfaces, without an HDR download.
  function studio(scene) {
    const sky=document.createElement('canvas');
    sky.width=512; sky.height=256;
    const ctx=sky.getContext('2d');
    const grad=ctx.createLinearGradient(0,0,0,256);
    ['#f7fbff','#9cb2c8','#3b516b','#333d50','#a4b3bd'].forEach((v,i)=>grad.addColorStop(i/4,v));
    ctx.fillStyle=grad;
    ctx.fillRect(0,0,512,256);
    ctx.fillStyle='white';
    for(const x of [32,170,310,375]) ctx.fillRect(x,45,40,61);
    scene.environment=new T.CanvasTexture(sky);
    scene.environment.mapping=T.EquirectangularReflectionMapping;
    scene.environment.colorSpace=T.SRGBColorSpace;
    scene.environmentIntensity=.74;
    scene.add(new T.HemisphereLight(0xfffaff,0xb3c4e4,.66));
    for(const [x,y,z,power,color] of [[-4,7,3,2.05,0xfff6ef],[2,3,-5,2.6,0xd1ecff],[3,1,4,.47,0xd0e9ff]]) {
      const light=new T.DirectionalLight(color,power);
      light.position.set(x,y,z);
      scene.add(light);
    }
  }

  function orbit(canvas,update) {
    let active=null, yaw=0, pitch=0;
    function move(x,y) {
      yaw+=x; pitch=clamp(pitch+y,-1.56,1.12);
      update(yaw,pitch);
    }
    function reset() { yaw=pitch=0; update(0,0) }
    canvas.onpointerdown=e=>{
      if(e.button!==0 || !e.isPrimary) return;
      active=e;
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove=e=>{
      if(active?.pointerId!==e.pointerId) return;
      const scale=5/canvas.clientWidth;
      move((e.clientX-active.clientX)*scale,(e.clientY-active.clientY)*scale);
      active=e;
    };
    canvas.onlostpointercapture=()=>{active=null};
    canvas.onkeydown=e=>{
      const delta={ArrowLeft:[-.16,0],ArrowRight:[.16,0],ArrowUp:[0,-.16],ArrowDown:[0,.16]}[e.key];
      if(delta) { e.preventDefault(); move(...delta) }
      if(e.key==='Home') { e.preventDefault(); reset() }
    };
    return reset;
  }

  // Renders of this same aircraft keep the three display modes available
  // on browsers without WebGL 2. No orbit or scroll animation in that case.
  function staticViews() {
    const intro=document.querySelector('.intro');
    const poster=intro.querySelector('#poster');
    const buttons=intro.querySelectorAll('[data-view]');
    intro.classList.remove('interactive');
    intro.querySelector('#plane').hidden=true;
    intro.querySelector('.leaders').style.display='none';
    intro.querySelector('.viewer-tools').hidden=false;
    intro.querySelector('#reset-view').hidden=true;
    intro.querySelector('.drag-hint').hidden=true;
    poster.hidden=false;
    buttons.forEach(button=>button.onclick=()=>{
      buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
      poster.src='assets/objects/aircraft-'+button.dataset.view+'.webp';
      poster.alt='Illustrative airplane, '+button.textContent.trim()+' view';
    });
    buttons[0].click();
  }

  function initHero() {
    const intro=document.querySelector('.intro'), hero=intro.querySelector('.hero');
    const canvas=document.querySelector('#plane');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!context) return staticViews();
    const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
    const camera=new T.OrthographicCamera(-4,4,3,-3,.1,50);
    camera.position.z=15;
    const scene=new T.Scene();
    studio(scene);
    const model=buildAircraft();
    scene.add(model.aircraft);
    const leaders=intro.querySelector('.leaders');
    const labels=[
      ['propeller',model.shaft,[-.46,0,0],.036,.838],
      ['canopy',model.cabin,[.04,1.26,.065],.67,.105],
      ['wing',model.wing,[-.36,-.09,2.48],.899,.834]
    ];
    leaders.innerHTML=labels.map(([part])=>'<g><path/><circle r="4"/><text>'+part+'</text></g>').join('');
    function annotate(w,h) {
      labels.forEach(([,group,point,u,v],i)=>{
        const [path,dot,text]=leaders.children[i].children;
        const anchor=group.localToWorld(vec(...point)).project(camera);
        const x=w*(1+anchor.x)/2,y=h*(1-anchor.y)/2;
        const dir=u<.5?-1:1, endX=w*u,endY=h*v;
        path.setAttribute('d','M'+x+','+y+' L'+(endX-dir*(i===0?70:42))+','+endY+' H'+endX);
        dot.setAttribute('cx',x); dot.setAttribute('cy',y);
        text.setAttribute('x',endX); text.setAttribute('y',endY+(i===0?17:-8));
        text.setAttribute('text-anchor',dir<0?'start':'end');
      });
    }

    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const bounds=new T.Box3();
    const buttons=intro.querySelectorAll('[data-view]');
    const copy=intro.querySelector('.intro-copy'), story=intro.querySelector('.story');
    const cue=intro.querySelector('.scroll-cue');
    const articles=[...story.querySelectorAll('article')];
    let yaw=0,pitch=0,selected='shaded',storyMode=false,progress=0;
    let isVisible=true,frameId=0,last=0,wire=false,spread=0,target=0;

    function setView(mode) {
      target=mode==='parts'?1:0;
      if(wire!==(mode==='wire')) {
        wire=mode==='wire';
        model.setWireframe(wire);
      }
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===mode)));
      requestFrame();
    }
    function requestFrame() {
      if(!frameId && isVisible && !document.hidden) frameId=requestAnimationFrame(draw);
    }
    function draw(time) {
      frameId=0;
      const dt=Math.min((time-last)/1000,.05);
      last=time;
      const {clientWidth:w,clientHeight:h}=canvas;
      if(!w || !h) return;
      const moving=!motion.matches;
      if(moving) {
        spread+=(target-spread)*(1-Math.exp(-dt*8));
        if(Math.abs(target-spread)<.002) spread=target;
      } else spread=target;
      model.separate(spread);
      const turn=storyMode ? .67*Math.sin((progress-.12)*5.9) : 0;
      model.aircraft.rotation.set(.47+pitch,.72+yaw+turn,.098);
      model.aircraft.position.set(-.15,-.07,0);
      // Fit the wing tips even when the model is exploded or viewed head-on.
      bounds.setFromObject(model.aircraft,true);
      const horizontal = Math.max(-bounds.min.x,bounds.max.x);
      const vertical = Math.max(-bounds.min.y,bounds.max.y);
      const width=Math.max(6.96*(1+.21*spread),5.21*w/h*(1+.21*spread),2.12*horizontal,2.12*vertical*w/h);
      camera.right=width/2; camera.left=-camera.right;
      camera.top=width*h/w/2; camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      const labelsVisible=Math.abs(yaw)+Math.abs(pitch)<.06 && !storyMode && spread<.02;
      leaders.style.opacity=labelsVisible?'1':'0';
      renderer.render(scene,camera);
      if(labelsVisible) annotate(w,h);
      if(target!==spread) requestFrame();
    }
    function resize(){
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      requestFrame();
    }
    const reset=orbit(canvas,(x,y)=>{ yaw=x; pitch=y; requestFrame() });
    document.querySelector('#reset-view').onclick=()=>{ reset(); selected='shaded'; setView(selected) };
    buttons.forEach(btn=>btn.onclick=()=>{selected=btn.dataset.view; setView(selected)});

    let stage=-1;
    function syncStory() {
      const distance=intro.offsetHeight-hero.offsetHeight;
      const hint=distance>0?'Scroll to build':'Explore the benchmark';
      if(cue.lastChild.textContent!==hint) cue.lastChild.textContent=hint;
      progress=distance>0 ? clamp(-intro.getBoundingClientRect().top/distance) : 0;
      const next=progress<.14?-1:progress<.40?0:progress<.71?1:2;
      if(next!==stage) {
        stage=next;
        storyMode=stage>=0;
        story.inert=!storyMode; copy.inert=storyMode; cue.inert=storyMode;
        articles.forEach((article,i)=>article.classList.toggle('visible',stage===i));
        if(storyMode) reset();
        setView(storyMode?['shaded','parts','wire'][stage]:selected);
      }
      const fade=clamp((progress-.06)/.09);
      copy.style.opacity=1-fade;
      copy.style.transform='translateY('+(-18*fade)+'px)';
      story.style.opacity=clamp((progress-.12)/.045);
      cue.style.opacity=1-fade;
      requestFrame();
    }
    canvas.hidden=false;
    intro.querySelector('#poster').hidden=true;
    intro.querySelector('.viewer-tools').hidden=false;
    intro.querySelector('.drag-hint').hidden=false;
    intro.classList.add('interactive');
    resize(); syncStory();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{
      isVisible=entry.isIntersecting;
      if(isVisible) requestFrame();
    }).observe(hero);
    document.addEventListener('visibilitychange',requestFrame);
    window.addEventListener('resize',syncStory);
    window.addEventListener('scroll',syncStory,{passive:true});
    motion.addEventListener('change',syncStory);
    canvas.addEventListener('webglcontextlost',()=>{
      staticViews();
      selected='shaded';
      syncStory();
    });
  }

  // Only request an exported GLB when a configured run is opened.
  const dialog=document.querySelector('#model');
  dialog.addEventListener('show-model',async event=>{
    const canvas=dialog.querySelector('canvas'), status=dialog.querySelector('p');
    const {url,name}=event.detail;
    dialog.querySelector('h3').textContent=name;
    status.textContent='Loading model…';
    dialog.showModal();
    const controller=new AbortController();
    let renderer,observer,scene;
    dialog.onclose=()=>{
      controller.abort();
      observer?.disconnect();
      scene?.traverse(node=>{
        node.geometry?.dispose();
        for(const mat of [node.material].flat()) {
          if(!mat) continue;
          Object.values(mat).forEach(value=>{ if(value?.isTexture) value.dispose() });
          mat.dispose();
        }
      });
      scene?.environment?.dispose();
      renderer?.dispose();
    };
    try {
      renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(2,devicePixelRatio));
      renderer.clear();
      const {scene:object}=await new T.GLTFLoader().loadAsync(url);
      if(controller.signal.aborted) return;
      scene=new T.Scene();
      studio(scene);
      const bounds=new T.Box3().setFromObject(object);
      object.position.sub(bounds.getCenter(vec()));
      const group=new T.Group(); group.add(object); scene.add(group);
      group.scale.setScalar(2/bounds.getSize(vec()).length());
      const camera=new T.OrthographicCamera(-1,1,1,-1,.01,10);
      camera.position.z=4;
      function render(){
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(!w||!h) return;
        camera.right=Math.max(1,w/h); camera.left=-camera.right;
        camera.top=Math.max(1,h/w); camera.bottom=-camera.top;
        camera.updateProjectionMatrix();
        renderer.setSize(w,h,false);
        renderer.render(scene,camera);
      }
      orbit(canvas,(x,y)=>{group.rotation.set(.2+y,.4+x,0);render()})();
      observer=new ResizeObserver(render);
      observer.observe(canvas);
      status.textContent='Drag or use the arrow keys to rotate. Press Home to reset.';
    } catch {
      if(!controller.signal.aborted) status.textContent='The 3D view is unavailable. Close this window to see the recorded renders.';
    }
  });

  initHero();
})();
