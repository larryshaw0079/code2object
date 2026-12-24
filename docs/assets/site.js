// Fill these slots at release. Model paths are relative to docs/index.html.
// Use self-contained .glb exports, e.g. "assets/models/stage.glb".
const releases = {
  code: 'https://github.com/larryshaw0079/code2object',
  dataset: '',
  models: { raygun: '', stage: '' }
};

(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  function controls(key, initial, update) {
    const buttons = $$('button[data-' + key + ']');
    function select(value) {
      buttons.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset[key] === value));
      update(value);
    }
    buttons.forEach(btn => btn.addEventListener('click', () => select(btn.dataset[key])));
    select(initial);
    return select;
  }

  controls('mode', document.documentElement.dataset.mode, mode => {
    applyTheme(mode);
    try {
      if (mode === 'auto') localStorage.removeItem('c2o-theme');
      else localStorage.setItem('c2o-theme', mode);
    } catch {}
  });

  for (const link of $$('[data-release]')) {
    const url = releases[link.dataset.release];
    if (!url) continue;
    link.href = url;
    link.removeAttribute('aria-disabled');
    link.target = '_blank';
    link.rel = 'noopener';
    link.querySelector('small').textContent = '↗';
  }

  const bar = $('.topbar'), menu = $('#menu'), nav = $('#navigation');
  const links = [...nav.querySelectorAll('a')];
  const sections = links.map(a => $(a.hash));
  function setMenu(open) {
    bar.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
  }
  menu.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  function updateNav() {
    bar.classList.toggle('scrolled', scrollY > 20);
    let current = sections.findLastIndex(section => section.getBoundingClientRect().top <= innerHeight * .34);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = links.length - 1;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', updateNav, { passive:true });
  window.addEventListener('resize', updateNav);
  updateNav();

  // The viewer loads full-size images from assets/img/ on demand.
  const figures = {
    teaser: ['Project overview', 'The three tasks, evaluation suite, and Blender workflow in the report.'],
    benchmark_gallery: ['Assets by category', 'The stage shows examples from all 11 categories. Each label gives the number of assets in that category out of 368.'],
    final_400_stage: ['Shape and surface detail', 'Rendering each object in a single color makes its silhouette and surface details easier to compare.'],
    benchmark_metadata: ['Difficulty, sources, and style', 'The 368 objects include 118 easy, 162 medium, and 88 hard examples. Follow the bands from difficulty to source and modeling style.'],
    mesh_metrics: ['Mesh quality checks', 'The evaluators examine edge flow, structural defects, and surface normals that point inward.'],
    framework: ['Code2Object-Harness', 'The design agent plans parts and assigns materials. The coding agent writes and repairs builders. The host runs Blender and performs the geometric checks.'],
    walkthrough_raygun_steps: ['Ray gun · Ten states', 'Claude Opus 5.5 builds 17 parts in five layers, then assigns materials, fits dimensions, and repairs two parts before export.'],
    walkthrough_raygun_repairs: ['Ray gun · Mesh repairs', 'Both patches improve local polygon quality. The first reduces the whole-object mesh score by 1.83 points, and the second raises it by 2.72.'],
    walkthrough_stage_steps: ['Concert stage · Twelve states', 'GPT-6.1 Sol with skill memory S1 constructs 28 parts over six layers, including ten mirrored parts.'],
    walkthrough_stage_repairs: ['Concert stage · Truss repairs', 'Three repairs raise mesh quality from 47.91 to 61.12. The share of quads in the front overhead truss rises from 33.33% to 100%.'],
    native_3d_comparison: ['Code and native 3D', 'Inspect the loops on the mecha and plate rack. This visual comparison uses six views for the harness and one for TRELLIS.2 and SAM 3D.'],
    cost_efficiency: ['Cost and quality', 'The horizontal axis shows mean cost per asset on a logarithmic scale. Sol and Opus appear on the Pareto frontier for all three tasks.'],
    task_qualitative: ['Across three tasks', 'Compare how eight coding agents handle proportions, repeated structures, and part placement.'],
    mv_overview: ['Multi-view RGB', 'Six images give nine coding agents a view around the object. They receive no object description.'],
    sv_overview: ['Single-view RGB', 'One front view leaves the back unseen. Compare eight coding agents with three native 3D generators.'],
    clay_overview: ['Clay views', 'With textures removed, compare the shapes agents infer from silhouettes, shading, and a short description.'],
    object_comparisons: ['Normals and wireframes', 'Four angles reveal details in the surface, orientation of the faces, and mesh connectivity.'],
    harness_gallery: ['Harness by category', 'Each row shows four Opus reconstructions on the left and four Sol reconstructions with S1 on the right.'],
    harness_vis: ['Different harnesses', 'Compare the same model, GPT-6.1 Sol, across our harness, Codex, 3DCodeVerse, Procedura, and Articraft.'],
    inward_normals: ['Inverted faces', 'On the multi-view task, 3.64% of the visible surface points inward on average for Gemini 4 Argon. On the helmet, that rises to 72.2%.'],
    texture_as_geometry: ['Paint becomes relief', 'GPT-6 Astra turns painted patterns into raised pieces. Removing the texture cues reduces its component-count error by 31.8%.'],
    over_coarse: ['Missing details', 'Claude Opus 5.5 simplifies the courtyard steps, electronics, and pistons even when the outer silhouette looks convincing.']
  };
  const pngs = new Set(['teaser', 'final_400_stage', 'benchmark_metadata', 'framework', 'cost_efficiency']);
  const figureURL = id => 'assets/img/' + id + (pngs.has(id) ? '.png' : '.jpg');
  const dialog = $('#figure'), body = $('.figure-body'), image = $('.figure-body img');
  function zoom(on) {
    body.classList.toggle('zoom', on);
    $('#enlarge span').textContent = on ? 'Zoom out' : 'Zoom in';
    $('#enlarge').setAttribute('aria-label', on ? 'Zoom out' : 'Zoom in');
    body.scrollTo(0, 0);
  }
  document.addEventListener('click', event => {
    const btn = event.target.closest('[data-figure]');
    if (!btn) return;
    const id = btn.dataset.figure;
    const [title, caption] = figures[id];
    $('#figure-title').textContent = image.alt = title;
    $('#caption').textContent = caption;
    image.src = figureURL(id);
    zoom(false);
    dialog.showModal();
  });
  $('#enlarge').onclick = () => zoom(!body.classList.contains('zoom'));
  image.onclick = event => {
    const x = event.offsetX / image.width, y = event.offsetY / image.height;
    const enlarge = !body.classList.contains('zoom');
    zoom(enlarge);
    if (enlarge) body.scrollTo(x*image.width - body.clientWidth/2, y*image.height - body.clientHeight/2);
  };
  for (const modal of $$('dialog')) {
    modal.querySelector('[data-close]').onclick = () => modal.close();
    modal.addEventListener('click', event => {
      const r = modal.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
        if (event.target === modal) modal.close();
      }
    });
  }

  const collections = {
    highlights: ['task_qualitative', 'object_comparisons', 'native_3d_comparison'],
    tasks: ['mv_overview', 'sv_overview', 'clay_overview'],
    harness: ['harness_gallery', 'harness_vis', 'framework'],
    errors: ['inward_normals', 'texture_as_geometry', 'over_coarse']
  };
  const selectCollection = controls('collection', location.hash === '#f2' ? 'errors' : 'highlights', name => {
    $('.gallery-grid').innerHTML = collections[name].map(id => {
      const [title, description] = figures[id];
      return '<button class="panel" data-figure="'+id+'"><span class="thumbnail"><img loading="lazy" src="'+
        figureURL(id)+'" alt=""><svg><use href="#expand"/></svg></span><h3>'+title+'</h3><p>'+description+'</p></button>';
    }).join('');
  });
  window.addEventListener('hashchange', () => {
    if (location.hash === '#f2') selectCollection('errors');
  });

  function references(clay, count) {
    return Array.from({length:count}, (_,i) => '<img width="320" height="320" loading="lazy" alt="Airplane '+
      (clay ? 'clay' : 'RGB')+' view '+(i+1)+'" src="assets/objects/'+(clay?'clay':'view')+(i+1)+'.webp">').join('');
  }
  $('.references').innerHTML = references(false, 6);
  const tasks = {
    multi: 'Six RGB views, with no object description. The agent must reconcile all six silhouettes without camera parameters.',
    single: 'One front view and a short description. The evaluation includes the back and every surface hidden from the camera.',
    clay: 'Six views with a uniform clay material and a short description. Curvature and creases remain visible while texture cues disappear.'
  };
  controls('task','multi', key => {
    $('.task-images').innerHTML = references(key === 'clay', key === 'single' ? 1 : 6);
    $('#task-text').textContent = tasks[key];
  });

  const stages = {
    plan: ['Design agent + host', 'Recover the cameras',
      'The agent identifies parts and estimates each viewing angle. The host projects a visual hull back into the six images until the silhouettes agree.',
      ['Input','6 RGB views','Consistency','≥ 0.95','Output','Rig + part tree']],
    parts: ['Coding agent', 'Draft in layers',
      'The model writes a builder for each named part. Blender checks its size, contact, and collisions. Accepted parts stay in place while the agent retries any that fail.',
      ['Batch size','Up to 6 parts','Attempts','Up to 3','Mirrors','Host-generated']],
    fit: ['Host · Blender', 'Fit the dimensions',
      'The host varies one dimension at a time. It keeps a change only when the mean silhouette overlap increases under the fixed cameras.',
      ['Step sizes','20%, 10%, 5%','Trials','Up to 400','Model calls','0']],
    repair: ['Coding agent + host', 'Repair the mesh',
      'A polygon validator flags irregular parts. The agent rewrites the relevant code. The host keeps the patch only if the part improves and the build and silhouette checks pass.',
      ['Polygon gain','≥ 0.02','Mean IoU loss','≤ 0.01','Cycles','Up to 3']],
    output: ['Host · Blender', 'Export the object',
      'A final rebuild checks the scene. The standalone Blender program retains the parameters and part relationships so the artist can keep editing.',
      ['Source','Python','Geometry','GLB + Blender','Report','JSON']]
  };
  controls('stage','plan', key => {
    const [role,title,description,facts] = stages[key];
    $('#stage-role').textContent = role;
    $('#stage-title').textContent = title;
    $('#stage-description').textContent = description;
    $('#stage-image').src = 'assets/objects/' + key + '.webp';
    $('#stage-image').alt = title + ' · airplane example';
    $('#stage-facts').innerHTML = facts.map((fact,i) => {
      const tag = i%2 ? 'dd' : 'dt';
      return '<'+tag+'>'+fact+'</'+tag+'>';
    }).join('');
  });

  $('#copy-bib').onclick = async () => {
    const label = $('#copy-bib span'), bib = $('#bibtex');
    try {
      await navigator.clipboard.writeText(bib.textContent);
      label.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(bib);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      label.textContent = 'Selected for copying';
    }
    setTimeout(() => { label.textContent = 'Copy' }, 2400);
  };

  // Each entry matches one committed step in figures/harness_walkthrough/.
  // The two scores are from step_*.json, not the internal fitting objective.
  const runs = {
    raygun: {
      name: 'Ray gun', model: 'Claude Opus 5.5 · 17 parts',
      steps: [
        ['Draft 1', 'Receiver block', 'The receiver anchors the part tree. The host estimates a camera rig with 0.9979 silhouette consistency.', 17.75,46.82],
        ['Draft 2', 'Frame and emitter', 'Three new parts attach to the receiver, including the side frame plate and emitter yoke.', 23.74,51.27],
        ['Draft 3', 'Grip and energy orb', 'The grip, orb, power canister, and three other parts define the profile of the ray gun.', 41.03,56.27],
        ['Draft 4', 'Cage and hose', 'The agent adds six parts, including two cage rings that surround the orb and the hose behind the grip.', 54.50,60.46],
        ['Draft 5', 'Front hose', 'A front hose completes the 17-part draft. The geometry is ready for material assignment.', 56.89,60.58],
        ['Materials', 'Assign materials', 'The design agent assigns materials. The fidelity score rises even though the geometry stays fixed.', 61.32,60.58],
        ['Fit', 'Adjust 37 dimensions', 'The host accepts 14 changes in 220 trials. Six-view silhouette overlap rises from 0.6832 to 0.7442.', 61.94,61.62],
        ['Repair 1', 'Side frame plate', 'Quad coverage on the plate rises from 59.85% to 100%, yet the mesh score for the whole object falls.', 61.80,59.79],
        ['Repair 2', 'Grip', 'Rebuilding the grip raises its quad share from 57.63% to 100%. The whole-object mesh score recovers.', 61.90,62.50],
        ['Export', 'Final ray gun', 'The host snaps seven floating groups into contact and reparents 63 objects. The exported mesh has 17,422 faces.', 61.92,62.93]
      ]
    },
    stage: {
      name: 'Concert stage', model: 'GPT-6.1 Sol + S1 · 28 parts',
      steps: [
        ['Draft 1', 'Stage platform', 'The platform anchors the scene. The host estimates the six input cameras with 0.9924 silhouette consistency.', 21.69,45.75],
        ['Draft 2', 'Towers and access ramp', 'The second layer adds eleven parts. Five are mirrored copies of geometry the agent has already built.', 29.81,44.24],
        ['Draft 3', 'Overhead truss', 'The front truss, lighting batten, rear towers, and deck lights give the stage depth.', 44.43,45.00],
        ['Draft 4', 'Rear truss and banners', 'Five new parts span the back of the stage and frame the banners.', 45.67,46.87],
        ['Draft 5', 'Header and screen', 'The header and rear screen fill large gaps in the silhouette, improving fidelity by more than 17 points.', 63.28,46.25],
        ['Draft 6', 'Central emblem', 'The final emblem completes the 28-part draft. Ten of these parts came from mirroring.', 64.08,46.13],
        ['Materials', 'Assign materials', 'The design agent assigns materials to the stage. The mesh still contains 84,204 faces.', 65.36,46.13],
        ['Fit', 'Adjust 47 dimensions', 'Eleven accepted moves raise silhouette overlap from 0.6440 to 0.7209. Benchmark fidelity falls to 57.37.', 57.37,47.91],
        ['Repair 1', 'Lighting batten', 'Rewriting the overhead lighting batten raises its quad share from 68.92% to 97.75%.', 57.33,48.14],
        ['Repair 2', 'Front truss', 'The share of quads in the front overhead truss rises from 33.33% to 100% with almost no change in fidelity.', 57.34,54.32],
        ['Repair 3', 'Truss tower', 'The agent rebuilds the left front tower. The local polygon score rises from 0.552 to 0.915.', 57.31,61.12],
        ['Export', 'Final concert stage', 'The host snaps ten floating groups into place and reparents 215 objects. The exported mesh has 173,252 faces.', 57.13,61.13]
      ]
    }
  };

  const timeline = $('#timeline'), player = $('#replay');
  let currentRun, timer;
  const currentStep = () => Number(timeline.value) - 1;
  function plot(steps, index) {
    const x = i => 34 + 441*i/(steps.length-1);
    const y = score => 138 - 1.32*score;
    let svg = [0,25,50,75,100].map(n =>
      '<path class="guides" d="M34 '+y(n)+'h441"/><text x="24" y="'+(y(n)+4)+'" text-anchor="end">'+n+'</text>'
    ).join('');
    svg += '<path class="cursor" d="M'+x(index)+' 6v132"/>';
    svg += steps.map((_,i) => '<text x="'+x(i)+'" y="158" text-anchor="middle">'+(i+1)+'</text>').join('');
    for (const [series, column] of [['mesh',4],['fid',3]]) {
      const points = steps.map((step,i) => x(i)+','+y(step[column]));
      svg += '<g class="'+series+'"><polyline points="'+points.join(' ')+'"/>';
      svg += steps.map((step,i) => '<circle cx="'+x(i)+'" cy="'+y(step[column])+
        '" r="'+(i===index?5.5:3.1)+'"><title>'+step[0]+' · '+step[column].toFixed(2)+'</title></circle>').join('')+'</g>';
    }
    $('#score-plot').innerHTML = svg;
  }

  function displayStep(index) {
    const { steps, name } = runs[currentRun];
    timeline.value = index + 1;
    const [phase,title,description,fidelity,mesh] = steps[index];
    timeline.setAttribute('aria-valuetext', phase + ' · ' + title);
    $('#progress').value = (index+1) + ' / ' + steps.length;
    $('#run-step').textContent = name + ' · ' + phase;
    $('#frame').src = 'assets/runs/' + currentRun + '-' + (index+1) + '.webp';
    $('#frame').alt = name + ', ' + phase;
    $('#fid-score').textContent = fidelity.toFixed(2);
    $('#mesh-score').textContent = mesh.toFixed(2);
    $('#step-title').textContent = title;
    $('#step-description').textContent = description;
    $('#previous').disabled = index === 0;
    $('#forward').disabled = index === steps.length - 1;
    plot(steps, index);
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    player.querySelector('use').setAttribute('href', '#play');
    player.setAttribute('aria-label', currentStep() + 1 === Number(timeline.max) ? 'Replay run' : 'Play run');
  }
  function seek(i) {
    displayStep(i);
    pause();
  }
  controls('run', 'raygun', key => {
    currentRun = key;
    const run = runs[key];
    $('#run-model').textContent = run.model;
    $('#steps-sheet').dataset.figure = 'walkthrough_'+key+'_steps';
    $('#repair-sheet').dataset.figure = 'walkthrough_'+key+'_repairs';
    $('#open-model').hidden = !releases.models[key];
    $('#pending-model').hidden = !!releases.models[key];
    timeline.max = run.steps.length;
    seek(run.steps.length - 1);
  });
  $('#open-model').onclick = () => {
    pause();
    $('#model').dispatchEvent(new CustomEvent('show-model', {
      detail: { name:runs[currentRun].name, url:releases.models[currentRun] }
    }));
  };
  player.onclick = () => {
    if (timer) return pause();
    const last = runs[currentRun].steps.length - 1;
    if (currentStep() === last) displayStep(0);
    player.querySelector('use').setAttribute('href', '#pause');
    player.setAttribute('aria-label', 'Pause run');
    timer = setInterval(() => {
      displayStep(currentStep() + 1);
      if (currentStep() === last) pause();
    }, 1600);
  };
  $('a[href="#build"]').onclick = () => {
    seek(0);
    player.click();
  };
  timeline.oninput = () => seek(currentStep());
  $('#previous').onclick = () => seek(currentStep() - 1);
  $('#forward').onclick = () => seek(currentStep() + 1);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause() });
  dialog.addEventListener('beforetoggle', () => pause());
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) pause() }).observe($('.run-grid'));
})();
