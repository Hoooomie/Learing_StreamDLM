'use strict';

const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => Array.from(parent.querySelectorAll(selector));
const pad = value => String(value).padStart(2, '0');
const assetURL=path=>typeof embeddedAssets==='undefined'?path:embeddedAssets[path];
const paperRoot = 'https://arxiv.org/html/2611.38688v4';
const projectPage = 'https://streamdlm.github.io/';
const paperUrl = 'https://arxiv.org/abs/2611.38688v4';
const escapeText = value => String(value).replace(/[&<>"']/g, key => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[key]);
const icon = (name, size = 20, extra = '') =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" class="icon ${extra}" aria-hidden="true">${iconPaths[name] || ''}</svg>`;
const iconBtn = (action, name, label, extra = '') =>
  `<button type="button" class="iconBtn ${extra}" data-action="${action}" title="${label}" aria-label="${label}">${icon(name)}</button>`;
const ext = (href, label, cls = '') => `<a class="${cls}" href="${href}" rel="noopener noreferrer" target="_blank">${label}${icon('ExternalLink', 15)}</a>`;
const ref = (id, title) => ext(`${paperRoot}#${id}`, title, 'ref');
const term = (id, title = id) => `<button class="term" data-term="${id}" type="button">${title}</button>`;
const answerKey = 'streamdlm-learning-v1';
const progress = { solved: [], last: 1, tried: {}, lab: [], visited: [] };
let persistable = true;
try {
  const saved = JSON.parse(localStorage.getItem(answerKey));
  if (saved && Array.isArray(saved.solved)) Object.assign(progress, saved);
} catch { persistable = false; }

function remember() {
  try { localStorage.setItem(answerKey, JSON.stringify(progress)); }
  catch { persistable = false; }
}
function progressBar() {
  const count = progress.solved.length;
  return `<span class="course-progress"><span>已完成 <b>${count}</b> / ${chapters.length} 章</span><span class="progress-track" role="progressbar" aria-label="课程进度" aria-valuemin="0" aria-valuemax="${chapters.length}" aria-valuenow="${count}"><i style="width:${100*count/chapters.length}%"></i></span></span>`;
}
function resumeChapter() {
  if (!progress.solved.includes(progress.last)) return progress.last;
  return chapters.findIndex((_, index) => !progress.solved.includes(index+1))+1 || 1;
}
function refreshProgress() {
  $$('.course-progress').forEach(el => { el.outerHTML = progressBar(); });
  $$('[data-completed]').forEach(el => {
    const n = +el.dataset.completed;
    el.classList.toggle('done', progress.solved.includes(n));
    const number = $('.chapter-number', el);
    if (number) number.innerHTML = progress.solved.includes(n) ? icon('Check',16) : pad(n);
  });
}
let pageController = new AbortController();
function listen(target, type, fn, options = {}) {
  if (target) target.addEventListener(type, fn, { ...options, signal: pageController.signal });
}
function onExit(fn) {
  pageController.signal.addEventListener('abort',fn,{once:true});
}
function selectOption(el, value) {
  $$('[data-option]',el).forEach(button => {
    const active = button.dataset.option === String(value);
    button.setAttribute('aria-pressed',active);
    button.classList.toggle('selected', active);
  });
}
function options(items, selected, label = '选择模式', cls = '') {
  return `<div class="segments ${cls}" role="group" aria-label="${label}">${items.map(([id, name]) =>
    `<button data-option="${id}" aria-pressed="${id == selected}" class="${id == selected ? 'selected' : ''}">${name}</button>`).join('')}</div>`;
}
function bindOptions(el, fn) {
  listen(el,'click',e=>{
    const button = e.target.closest('[data-option]');
    if (!button) return;
    selectOption(el,button.dataset.option);
    fn(button.dataset.option);
  });
}
function range(name, label, min, max, value, step = 1) {
  return `<input data-range="${name}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${label}" style="--pct:${100*(value-min)/(max-min)}%">`;
}
function syncRange(input, value) {
  input.value = value;
  input.style.setProperty('--pct',`${100*(input.value-input.min)/(input.max-input.min)}%`);
}
function slider(el, fn) {
  listen(el,'input',()=>{
    syncRange(el,+el.value);
    fn(+el.value);
  });
}
const stepper = (label = '下一步') => `<div class="steps"><button class="btn primary" data-step="next">${icon('StepForward',17)}<span>${label}</span></button><button class="btn quiet" data-step="back" disabled>${icon('StepBack',17)}上一步</button><button class="btn quiet reset" data-step="reset">${icon('RotateCcw',16)}重置</button></div>`;
function bindSteps(root, max, draw, initial = 0, labels = []) {
  let step = initial;
  const back = $('[data-step=back]',root);
  const next = $('[data-step=next]',root);
  const original = $('span',next).textContent;
  const update = value => {
    step = Math.min(max,Math.max(0,value));
    draw(step);
    back.disabled = step === 0;
    $('span',next).textContent = step === max ? '重看一遍' : labels[step] || original;
    $('.icon',next).outerHTML = icon(step === max ? 'RotateCcw' : 'StepForward',17);
  };
  listen(next,'click',()=>update(step === max ? 0 : step+1));
  listen(back,'click',()=>update(step-1));
  listen($('[data-step=reset]',root),'click',()=>update(0));
  update(step);
  return update;
}
function chartBars(rows, max, unit = '', digits = 2) {
  return `<div class="bars">${rows.map(([label,value,highlight])=>`<div class="bar-line ${highlight?'hi':''}"><span>${label}</span><span class="rail"><i style="width:${Math.min(100,value/max*100)}%"></i></span><strong>${value.toFixed(digits)}${unit}</strong></div>`).join('')}</div>`;
}
function disclosure(label, body, name = '多想一步') {
  return `<details class="explain"><summary>${icon('BookOpen',18)}<span><small>${name}</small>${label}</span>${icon('ChevronDown',18)}</summary><div class="detail-text">${body}</div></details>`;
}
function note(title, body) {
  return `<aside class="concept">${icon('Lightbulb',22)}<div><strong>${title}</strong><p>${body}</p></div></aside>`;
}
function experiment(id, heading, lead, body, type = '动手试试') {
  return `<section class="experiment" id="${id}"><div class="experiment-title">${icon(type==='论文实测'?'ChartColumnIncreasing':'SlidersHorizontal',19)}<span>${type}</span></div><h3>${heading}</h3><p class="instructions">${lead}</p><div class="experiment-body">${body}</div></section>`;
}
const plateInfo = {
  RT:['图 S1 · 实时理解','观察房间变化、赛马颜色、走廊排列和自行车维修动作。','A6.F1'],
  PO:['图 S2 · 主动响应','比较记分牌、出牌、犯规和台球碰撞的参考时刻与实际输出。','A6.F2'],
  BT:['图 S3 · 历史追溯','跟着几段第一视角视频，回忆早先发生的动作和物品位置。','A6.F3'],
  map:['图 2 · StreamDLM 全流程','左侧是门控和生成，右上是按块更新历史，右下是训练时的共享打包。','S2.F2']
};
function platePath(id) {return assetURL(`assets/${id==='map'?'pipeline-v1':'Qualitative_'+id}.webp`);}
function figureButton(id, text) {
  return `<button class="inline-figure" data-plate="${id}">${icon('ZoomIn',17)}${text || '查看论文原图'}</button>`;
}
const modal = $('#overlay');
function showDialog(title, body, cls = '') {
  modal.className = cls;
  modal.innerHTML = `<div class="dialog-top"><h2 id="dialogTitle">${title}</h2>${iconBtn('close','X','关闭')}</div><div class="dialog-scroll">${body}</div>`;
  if (!modal.open) modal.showModal();
  document.body.classList.add('locked');
  $('.dialog-scroll',modal).scrollTop = 0;
}
function showPlate(id) {
  const [name,caption,anchor] = plateInfo[id];
  showDialog(name,`<div class="plate-meta"><p>${caption}</p>${ref(anchor,'原文')}</div><div class="plate-zoom"><button data-action="zoom" aria-label="切换原图大小"><img src="${platePath(id)}" alt="${caption}"></button></div><p class="caption">点按图片可切换大小，放大后可左右滑动。图源为 StreamDLM v4。</p>`,'plate-modal');
}
modal.addEventListener('close',()=>document.body.classList.remove('locked'));
modal.addEventListener('click',e=>{
  if(e.target===modal || e.target.closest('[data-action=close],a[href^="#"]')) modal.close();
  const zoom = e.target.closest('[data-action=zoom]');
  if(zoom) zoom.classList.toggle('original');
});
function scrollToElement(el, smooth = true) {
  if (!el) return;
  el.scrollIntoView({behavior:smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant',block:'start'});
}
function blockTokens(words, masked = [], extra = '') {
  return `<div class="word-row ${extra}">${words.map((w,i)=>`<span class="word ${masked.includes(i)?'mask':''}">${masked.includes(i)?'[M]':escapeText(w)}</span>`).join('')}</div>`;
}

// A fixed projection makes the summit and the crossing identical in every viewport.
const crossing = 7.25;
const summit = 76.55;
function balloonPose(time) {
  return {x:summit + (time-crossing)*3.18, y:35 - 14.4*Math.sin(Math.PI*time/13) + 1.7*Math.sin(time*.92), width:11.6-time*.25};
}
function scene(time, opts = {}) {
  const {x,y,width} = balloonPose(time);
  const position = `--bx:${x}%;--by:${y}%;--bw:${width}%`;
  return `<div class="landscape ${opts.hero?'hero-art':''}" aria-hidden="true" style="${position}">
    <img class="mountains" src="${assetURL(`assets/alps.webp`)}" alt="" draggable="false" ${opts.hero?'fetchpriority="high"':''}>
    ${opts.line?'<span class="peak-guide"></span>':''}
    <div class="aerostat"><img src="${assetURL(`assets/balloon.webp`)}" alt="" draggable="false">${opts.track?'<i class="tracker" aria-hidden="true"><b></b><b></b><b></b><b></b></i>':''}</div>
  </div>`;
}
function moveBalloon(el, time) {
  const {x,y,width} = balloonPose(time);
  el.style.setProperty('--bx',x+'%');
  el.style.setProperty('--by',y+'%');
  el.style.setProperty('--bw',width+'%');
}
function frame(time,label='',line=false) {
  return `<div class="frame" role="img" aria-label="${time} 秒，气球在山顶${time<crossing?'左侧':time===crossing?'正上方':'右侧'}">${scene(time,{line})}${label?`<span class="frame-stamp">${label}</span>`:''}</div>`;
}
function player(time, hero = false) {
  return `<div class="player ${hero?'hero-player':'small-player'}" data-start="${time}">
    ${scene(time,{hero,track:true,line:true})}
    <div class="video-fade"></div>
    <div class="transport ${hero?'wrap':''}">
      <div class="video-caption"><span class="prompt">${icon('MessageSquare',17)}气球越过山顶时提醒我</span>
        <span class="video-answer" aria-live="polite"></span></div>
      <div class="playback">
        ${iconBtn('play','Play','播放演示','play-control')}
        <span class="timer"><span class="current-time"></span><span class="time-end"> <span class="separator">/</span> 12.00 s</span></span>
        <div class="scrubber">${range('time','演示时间（秒）',0,12,time,.01)}</div>
        ${iconBtn('prev','StepBack','后退半秒')}${iconBtn('next','StepForward','前进半秒')}
        ${iconBtn('reset','RotateCcw','回到开头')}
        <span class="sim-label">教学模拟</span>
      </div>
    </div>
  </div>`;
}
function setupPlayer(root, onTime = () => {}) {
  let time = +root.dataset.start;
  let playing = false, last = 0, raf = 0;
  const play = $('[data-action=play]',root);
  const bar = $('input',root), mountain = $('.landscape',root);
  const status = $('.video-answer',root);
  function draw(t) {
    time = Math.max(0,Math.min(t,12));
    moveBalloon(mountain,time);
    syncRange(bar,time);
    bar.setAttribute('aria-valuetext',time.toFixed(2)+' 秒');
    $('.current-time',root).textContent = time.toFixed(2).padStart(5,'0');
    mountain.classList.toggle('near-peak',time>=5.5&&time<=9.5);
    const phase = time<crossing ? 'wait' : time<8 ? 'pending' : 'answer';
    if(status.dataset.phase !== phase) {
      status.dataset.phase = phase;
      status.innerHTML = `<i></i>${phase==='wait'?'等待中':phase==='pending'?'等 8 秒检查':'已越过山顶'}`;
    }
    onTime(time);
  }
  function pause() {
    playing=false;
    cancelAnimationFrame(raf);
    const replay = time >= 12;
    play.innerHTML=icon(replay?'RotateCcw':'Play',21);
    play.title = replay?'重新播放':'播放演示';
    play.setAttribute('aria-label',play.title);
  }
  function tick(now) {
    if (!playing) return;
    draw(time+Math.min(100,now-last)/1000);
    last=now;
    if(time>=12) pause();
    else raf=requestAnimationFrame(tick);
  }
  function toggle() {
    if(playing) { pause();return; }
    if(time>=12) draw(0);
    playing=true;
    last=performance.now();
    play.innerHTML=icon('Pause',21);
    play.title='暂停演示';
    play.setAttribute('aria-label',play.title);
    raf=requestAnimationFrame(tick);
  }
  function seek(t) { draw(t);pause(); }
  listen(play,'click',toggle);
  listen($('[data-action=reset]',root),'click',()=>seek(0));
  listen($('[data-action=prev]',root),'click',()=>seek((Math.ceil(time*2)-1)/2));
  listen($('[data-action=next]',root),'click',()=>seek((Math.floor(time*2)+1)/2));
  listen(bar,'input',()=>seek(+bar.value));
  listen(bar,'keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();seek(time+(e.key==='ArrowLeft'?-.5:.5));
    }
  });
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  onExit(pause);
  draw(time);
  return {seek, pause, toggle};
}

function changeAnchor(hash){
  if(location.hash===hash)return;
  try { history.replaceState(null,'',hash); }catch { /* Sandboxed readers can disallow history mutations. */ }
}
