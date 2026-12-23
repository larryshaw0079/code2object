// Keep the reported means and paired changes separate. Rounding the means
// before subtraction would change some of the manuscript's paired results.
(() => {
  'use strict';

  // tables/task_results.tex, tables/native_3d_results.tex
  // Each task lists Overall, Fidelity, Mesh quality and Code quality.
  const agents = [
    ['Claude Fable 5.2','high',[64.86,75.85,60.61,58.11],[61.25,65.03,59.98,58.75],[65.58,75.07,61.07,60.60]],
    ['Claude Opus 5.5','high',[61.65,67.86,58.78,58.30],[58.51,58.71,58.64,58.18],[62.04,68.21,59.41,58.49]],
    ['GPT-6 Astra','high',[58.87,66.41,59.72,50.47],[56.97,59.65,60.32,50.93],[60.88,69.02,61.41,52.21]],
    ['GPT-6.1 Sol','xhigh',[59.51,67.64,59.59,51.29],[56.76,58.68,59.85,51.74],[60.70,67.62,61.12,53.35]],
    ['GPT-6.1 Terra','xhigh',[57.71,65.05,58.23,49.86],[55.16,56.84,58.37,50.27],[59.44,65.79,60.58,51.94]],
    ['Gemini 4 Argon','medium',[58.62,71.55,59.36,44.96],[55.36,61.15,58.84,46.08],[59.04,70.67,60.73,45.73]],
    ['DeepSeek-V4.1-Flash','high',[54.14,55.59,58.07,48.76],[52.99,52.31,58.15,48.50],[54.50,55.64,58.56,49.29]],
    ['Kimi K3.1 Pro','high',[52.46,53.51,56.68,47.20],null,null],
    ['hy4','high',[51.92,53.00,52.36,50.39],[51.15,50.02,53.84,49.60],[52.68,54.03,53.33,50.67]]
  ];
  const native = [
    ['TRELLIS.2','Native 3D',[57.63,62.48,52.78,null]],
    ['Hunyuan3D 2.1','Native 3D',[53.84,59.34,48.35,null]],
    ['SAM 3D','Native 3D',[52.17,54.68,49.67,null]]
  ];

  // tables/harness_comparison.tex. Cost in USD and tokens in millions.
  const harnesses = {
    sol: [
      ['Native (Codex)','',[57.44,56.88,58.00,.59,.86]],
      ['3DCodeVerse','',[54.99,58.20,51.77,1.88,3.08],[-2.45,1.33,-6.23]],
      ['Procedura','',[51.64,53.76,49.51,11.89,4.39],[-5.80,-3.11,-8.48]],
      ['Articraft','',[50.99,56.16,45.82,1.96,.65],[-6.44,-.71,-12.17]],
      ['Code2Object-Harness','S1',[60.94,59.74,62.14,1.66,.50],[3.51,2.87,4.15]]
    ],
    opus: [
      ['Native (Claude Code)','',[60.53,59.79,61.26,.92,.75]],
      ['3DCodeVerse','',[59.64,59.53,59.75,7.38,8.85],[-.89,-.26,-1.51]],
      ['Procedura','',[57.51,58.44,56.57,11.66,2.10],[-3.03,-1.36,-4.69]],
      ['Articraft','',[53.20,56.99,49.40,1.65,.28],[-7.33,-2.80,-11.86]],
      ['Code2Object-Harness','',[61.97,61.12,62.82,1.97,.27],[1.44,1.32,1.56]]
    ]
  };
  // tables/harness_ablation.tex. Paired changes on 12 validation assets.
  const ablations = [
    ['Camera calibration','',[1.22,.96,.19,.96]],
    ['Layered drafting','',[.12,-.41,-.43,.05]],
    ['Parameter fitting','',[.41,-.74,.91,-.07]],
    ['Polygon repair','',[-.06,.51,.05,1.37]],
    ['Skill memory (S1)','',[.58,-1.40,null,null]]
  ];

  const quality = [['Overall','overall'],['Fidelity','fid'],['Mesh','mesh'],['Code','code']];
  const coverage = 'The badges indicate reasoning effort. Overall averages fidelity, mesh quality, and code quality. Generation failures count as zero. Missing evaluations make some scores and rankings provisional.';
  const tasks = {
    mv: ['Multi-view RGB · 368 assets', 2],
    sv: ['Single-view RGB · 368 assets', 3],
    clay: ['Clay · 368 assets', 4],
    native: ['Single-view · Coding agents and native 3D', 3]
  };
  function dataFor(key, backbone) {
    if (key === 'harness') return {
      title: 'Six-view harness comparison', first:'Agent or harness', rows:harnesses[backbone],
      columns:[...quality.slice(0,3),['Cost','cost'],['Tokens','cost']],
      note:'Overall averages fidelity and mesh quality. Changes are paired against the same model’s native agent with a short brief. Cost and tokens are per asset. ' +
        (backbone === 'sol' ? 'The Sol harness uses S1 and has 366 finished assets. Procedura has 367 mesh scores.' : 'The Opus harness uses all 368 assets without S1.')
    };
    if (key === 'ablation') return {
      title:'Component effects · 12 validation assets', first:'Component', rows:ablations,
      columns:[['Sol ΔFidelity','fid'],['Sol ΔMesh','mesh'],['Opus ΔFidelity','fid'],['Opus ΔMesh','mesh']],
      note:'Paired point changes with each component versus without it. Only the positive Opus repair gain excludes zero at 95% confidence. Opus did not use S1.'
    };
    const [title, column] = tasks[key];
    const rows = agents.filter(agent => agent[column]).map(agent => [agent[0],agent[1],agent[column]]);
    if (key === 'native') rows.push(...native);
    return {
      title, first:'Model', rows, columns:quality,
      note:key === 'native'
        ? 'For coding agents, Overall includes code quality. Native generators have no code score, so their Overall averages fidelity and mesh quality only. Compare the shared metrics directly. Some means use partial coverage.'
        : coverage + (key === 'mv' ? '' : ' Kimi K3.1 Pro has no reported score for this task.')
    };
  }

  const $ = selector => document.querySelector(selector);
  const table = $('.leaderboard table');
  let active = 'mv', model = 'sol', sort = 0, direction = -1;
  const delta = v => '<span class="'+(v > 0 ? 'gain' : 'loss')+'">'+(v>0?'+':'−')+Math.abs(v).toFixed(2)+'</span>';
  function format(value, label, difference) {
    if (value == null) return '—';
    if (active === 'ablation') return delta(value);
    if (label === 'Tokens') return value.toFixed(2)+'M';
    if (label === 'Cost') return '$'+value.toFixed(2);
    if (active === 'harness') return value.toFixed(2) + (difference == null ? '' : '<small>'+delta(difference)+'</small>');
    return '<div class="value"><span class="track" aria-hidden="true"><i style="width:'+value+'%"></i></span>'+value.toFixed(2)+'</div>';
  }
  function render() {
    const {title,first,columns,rows,note} = dataFor(active,model);
    table.classList.toggle('scores', columns === quality);
    $('#table-title').textContent = title;
    $('#table-note').textContent = note;
    $('#backbones').hidden = active !== 'harness';
    $('#sort-hint').hidden = active === 'harness';
    const heads = [[first,''],...columns].map(([label,kind],i) => {
      const selected = i-1 === sort;
      const state = selected ? ' aria-sort="'+(direction < 0 ? 'descending' : 'ascending')+'"' : '';
      return '<th scope="col" class="'+kind+'"'+state+'><button data-sort="'+(i-1)+'">'+label+'</button></th>';
    });
    table.tHead.innerHTML = '<tr>'+heads.join('')+'</tr>';
    const best = columns.map(([,kind],i) => {
      const values = rows.map(row => row[2][i]).filter(v => v != null);
      return kind === 'cost' ? Math.min(...values) : Math.max(...values);
    });
    const sorted = rows.slice();
    if (sort !== null) sorted.sort((a,b) => {
      if (sort === -1) return a[0].localeCompare(b[0])*direction;
      const x=a[2][sort], y=b[2][sort];
      if (x == null || y == null) return Number(x==null) - Number(y==null);
      return (x-y)*direction;
    });
    table.tBodies[0].innerHTML = sorted.map(([name,badge,scores,differences]) => {
      const cells = scores.map((v,i) => {
        const [label,kind] = columns[i];
        const leader = v === best[i] && active !== 'ablation';
        return '<td class="'+kind+(leader ? ' best' : '')+'">'+format(v,label,differences?.[i])+'</td>';
      });
      return '<tr><th scope="row">'+name+(badge?'<span>'+badge+'</span>':'')+'</th>'+cells.join('')+'</tr>';
    }).join('');
  }
  table.tHead.addEventListener('click', event => {
    const btn = event.target.closest('[data-sort]');
    if (!btn) return;
    const next = Number(btn.dataset.sort);
    const ascending = next === -1 || btn.parentElement.classList.contains('cost');
    direction = next === sort ? -direction : (ascending ? 1 : -1);
    sort = next;
    render();
    table.tHead.querySelectorAll('button')[sort+1].focus({preventScroll:true});
  });
  $('.results-toolbar').addEventListener('click', event => {
    const btn = event.target.closest('[data-table]');
    if (!btn) return;
    active = btn.dataset.table;
    document.querySelectorAll('[data-table]').forEach(b => b.setAttribute('aria-pressed', b === btn));
    sort = active === 'ablation' ? null : active === 'native' ? 1 : 0;
    direction = -1;
    $('.table-scroll').scrollLeft = 0;
    render();
  });
  $('#backbones').addEventListener('click', event => {
    const btn = event.target.closest('[data-backbone]');
    if (!btn) return;
    model = btn.dataset.backbone;
    document.querySelectorAll('[data-backbone]').forEach(b => b.setAttribute('aria-pressed', b === btn));
    render();
  });
  function showAblations() {
    $('[data-table=ablation]').click();
  }
  $('a[href="#ablations"]').addEventListener('click', showAblations);
  window.addEventListener('hashchange', () => {
    if (location.hash === '#ablations' && active !== 'ablation') showAblations();
  });
  if (location.hash === '#ablations') showAblations();
  else render();
})();
