// The introduction uses the airplane exported by Code2Object-Harness.
(() => {
  'use strict';
  const T = window.THREE;
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const clamp = (x,a=0,b=1) => Math.min(b,Math.max(a,x));

  async function loadAircraft() {
    const loader=new T.GLTFLoader();
    if(location.protocol!=='file:') return loader.loadAsync('assets/models/aircraft.glb');

    // Browsers block fetch() between local files. A classic script can supply
    // the same GLB bytes to the loader without a local server.
    const local=document.createElement('script');
    local.src='assets/models/aircraft.local.js';
    try {
      await new Promise((resolve,reject)=>{
        local.onload=resolve;
        local.onerror=reject;
        document.head.append(local);
      });
      const packed=Uint8Array.from(atob(local.gzip),c=>c.charCodeAt(0));
      const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'));
      return loader.parseAsync(await new Response(stream).arrayBuffer(),'');
    } finally {
      local.remove();
    }
  }

  function buildAircraft(object) {
    const aircraft = new T.Group();
    object.position.sub(new T.Box3().setFromObject(object).getCenter(vec()));
    aircraft.add(object);

    // Move the exported links in parent space. The blades follow the spinner
    // and the landing gear and guns travel with their respective wings.
    const offsets = {
      spinner: [0,0,1.1],
      canopy: [0,1.05,0],
      cockpit_seat: [0,.38,0],
      gun_sight: [0,.25,.22],
      vertical_fin: [0,.58,-.42],
      tail_wheel_strut: [0,-.48,-.32],
      belly_bomb: [0,-.72,0]
    };
    for(const [side,sign] of [['left',1],['right',-1]]) {
      offsets[side+'_wing'] = [sign*1.08,-.12,0];
      offsets[side+'_main_gear_strut'] = [0,-.58,0];
      offsets[side+'_horizontal_stabilizer'] = [sign*.68,.12,-.3];
      offsets[side+'_exhaust_stacks'] = [sign*.34,.12,0];
    }
    const assemblies = Object.entries(offsets).map(([name,offset])=>{
      const part=object.getObjectByName(name);
      return {part,origin:part.position.clone(),offset:vec(...offset)};
    });
    function separate(amount) {
      for(const {part,origin,offset} of assemblies) {
        part.position.copy(origin).addScaledVector(offset,amount);
      }
    }
    return {aircraft,object,separate};
  }

  // A soft studio reflection for the painted surfaces, without an HDR download.
  function studio(scene,brightness=1) {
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
    scene.environmentIntensity=.74*brightness;
    scene.add(new T.HemisphereLight(0xfffaff,0xb3c4e4,.66*brightness));
    for(const [x,y,z,power,color] of [[-4,7,3,2.05,0xfff6ef],[2,3,-5,2.6,0xd1ecff],[3,1,4,.47,0xd0e9ff]]) {
      const light=new T.DirectionalLight(color,power*brightness);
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

  async function initHero() {
    const intro=document.querySelector('.intro'), hero=intro.querySelector('.hero');
    const canvas=intro.querySelector('#plane');
    const poster=intro.querySelector('#poster');
    const buttons=intro.querySelectorAll('[data-view]');
    const resetButton=intro.querySelector('#reset-view');
    const dragHint=intro.querySelector('.drag-hint');
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let model,selected='shaded',view=selected,spread=0;
    let yaw=0,pitch=0,storyMode=false,progress=0;
    let isVisible=true,frameId=0,last=0;

    // The same controls switch between stills while the GLB loads or if
    // WebGL is unavailable. Keep the selected view when the model arrives.
    function setView(mode) {
      view=mode;
      buttons.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===mode)));
      if(model) return requestFrame();
      spread=mode==='parts'?1:0;
      poster.src='assets/objects/aircraft-'+mode+'.webp';
      poster.alt='Olive-green propeller airplane, '+(mode==='wire'?'wireframe':mode)+' view';
    }
    buttons.forEach(btn=>btn.onclick=()=>{selected=btn.dataset.view; setView(selected)});
    intro.querySelector('.viewer-tools').hidden=false;
    resetButton.hidden=true;

    function requestFrame() {
      if(model && !frameId && isVisible && !document.hidden) frameId=requestAnimationFrame(draw);
    }
    const reset=orbit(canvas,(x,y)=>{ yaw=x; pitch=y; requestFrame() });
    resetButton.onclick=()=>{ reset(); selected='shaded'; setView(selected) };

    // Keep the scroll sequence active during loading and in the stills fallback.
    const copy=intro.querySelector('.intro-copy'), story=intro.querySelector('.story');
    const cue=intro.querySelector('.scroll-cue');
    const articles=[...story.querySelectorAll('article')];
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
    intro.classList.add('interactive');
    syncStory();
    window.addEventListener('resize',syncStory);
    window.addEventListener('scroll',syncStory,{passive:true});
    motion.addEventListener('change',syncStory);

    const context=T && canvas.getContext('webgl2',{alpha:true,antialias:true});
    if(!context) return;
    const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});
    renderer.autoClear=false;
    const camera=new T.OrthographicCamera(-4,4,3,-3,.1,50);
    camera.position.z=15;
    const scene=new T.Scene();
    studio(scene,1.75);
    const fill=new T.DirectionalLight(0xfff9ee,4.4);
    const rim=new T.DirectionalLight(0xfff9ee,6);
    fill.position.set(4,2,3);
    rim.position.set(-4,3,-5);
    scene.add(fill,rim);
    const surface=new T.MeshStandardMaterial({
      color:0x6888a1,roughness:.55,side:T.DoubleSide,
      polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1
    });
    const edges=new T.MeshBasicMaterial({
      color:0x225c87,wireframe:true,transparent:true,opacity:.45,depthWrite:false
    });
    const leaders=intro.querySelector('.leaders');
    // Anchors in the export's Y-up coordinate system.
    const labels=[
      ['propeller',[.08,1.89,2.47],.036,.84],
      ['canopy',[0,3.29,-.3],.65,.093],
      ['wing',[2.48,1.34,.68],.924,.87]
    ];
    function annotate(w,h) {
      labels.forEach(([,point,u,v],i)=>{
        const [path,dot,text]=leaders.children[i].children;
        const anchor=model.object.localToWorld(vec(...point)).project(camera);
        const x=w*(1+anchor.x)/2,y=h*(1-anchor.y)/2;
        const dir=u<.5?-1:1, endX=w*u,endY=h*v;
        path.setAttribute('d','M'+x+','+y+' L'+(endX-dir*(i===0?70:42))+','+endY+' H'+endX);
        dot.setAttribute('cx',x); dot.setAttribute('cy',y);
        text.setAttribute('x',endX); text.setAttribute('y',endY+(i===0?17:-8));
        text.setAttribute('text-anchor',dir<0?'start':'end');
      });
    }

    const bounds=new T.Box3();

    function draw(time) {
      frameId=0;
      const dt=Math.min((time-last)/1000,.05);
      last=time;
      const {clientWidth:w,clientHeight:h}=canvas;
      if(!w || !h) return;
      const target=view==='parts'?1:0, wire=view==='wire';
      const moving=!motion.matches;
      if(moving) {
        spread+=(target-spread)*(1-Math.exp(-dt*8));
        if(Math.abs(target-spread)<.002) spread=target;
      } else spread=target;
      model.separate(spread);
      const turn=storyMode ? .67*Math.sin((progress-.12)*5.9) : 0;
      model.aircraft.rotation.set(.42+pitch,-.86+yaw+turn,.08);
      model.aircraft.position.set(.25,.14,0);
      // Use the exported mesh bounds instead of scanning every vertex per frame.
      bounds.setFromObject(model.aircraft);
      const horizontal = Math.max(-bounds.min.x,bounds.max.x);
      const vertical = Math.max(-bounds.min.y,bounds.max.y);
      const width=Math.max(5.65*(1+.29*spread),4.5*w/h*(1+.29*spread),2.12*horizontal,2.12*vertical*w/h);
      camera.right=width/2; camera.left=-camera.right;
      camera.top=width*h/w/2; camera.bottom=-camera.top;
      camera.updateProjectionMatrix();
      const labelsVisible=Math.abs(yaw)+Math.abs(pitch)<.06 && !storyMode && spread<.02;
      leaders.style.opacity=labelsVisible?'1':'0';
      // Draw the GLB's triangle edges over an opaque depth pass so hidden
      // faces stay hidden. Both passes use the original mesh transforms.
      renderer.clear();
      scene.overrideMaterial=wire?surface:null;
      renderer.render(scene,camera);
      if(wire) {
        scene.overrideMaterial=edges;
        renderer.render(scene,camera);
      }
      if(labelsVisible) annotate(w,h);
      if(target!==spread) requestFrame();
    }
    function resize(){
      renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
      renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      requestFrame();
    }
    function useStills() {
      cancelAnimationFrame(frameId);
      model=null;
      canvas.hidden=resetButton.hidden=dragHint.hidden=true;
      leaders.style.opacity='0';
      poster.hidden=false;
      setView(view);
    }
    try {
      const {scene:object}=await loadAircraft();
      if(context.isContextLost()) return useStills();
      model=buildAircraft(object);
    } catch {
      return useStills();
    }
    scene.add(model.aircraft);
    leaders.innerHTML=labels.map(([part])=>'<g><path/><circle r="4"/><text>'+part+'</text></g>').join('');
    canvas.hidden=resetButton.hidden=dragHint.hidden=false;
    poster.hidden=true;
    resize();
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry])=>{
      isVisible=entry.isIntersecting;
      if(isVisible) requestFrame();
    }).observe(hero);
    document.addEventListener('visibilitychange',requestFrame);
    canvas.addEventListener('webglcontextlost',useStills);
  }

  // Walkthrough GLBs are requested only when a configured run is opened.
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
