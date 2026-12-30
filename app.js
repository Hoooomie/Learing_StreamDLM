'use strict';
const app = $('#content');
const header = $('#topbar');
const footer = $('#footer');
const brand = `<a class="brand" href="#home" aria-label="StreamDLM 课程首页"><img src="${assetURL(`assets/mark.svg`)}" width="42" height="38" alt="">StreamDLM</a>`;
const nav = [
  ['home','课程首页','BookOpen'],
  ['lineage','技术脉络','Waypoints'],
  ['modalities','图文边界','Image'],
  ['lab','交互实验室','FlaskConical'],
  ['glossary','术语表','BookMarked']
];

function topBar(route) {
  const current = ['chapter','course'].includes(route)?'home':route;
  const items = nav.map(([key,title])=>`<a href="#${key}" ${current===key?'aria-current="page"':''}>${title}</a>`).join('');
  header.innerHTML = `<div class="nav-inner wrap">${brand}<nav class="main-links" aria-label="主导航">${items}</nav>
    <div class="nav-tools">${ext(paperUrl,icon('FileText',17)+'论文原文','paper-pill')}${iconBtn('menu','Menu','打开导航','mobile-toggle')}</div></div>`;
  listen($('.mobile-toggle',header),'click',()=>{
    showDialog('浏览课程',`<nav class="mobile-links">${nav.map(([key,title,name])=>`<a href="#${key}">${icon(name)}${title}</a>`).join('')}<a href="#course">${icon('List')}全部章节</a>${ext(paperUrl,'论文原文')}</nav>`,'compact-dialog');
  });
}
function bottomBar() {
  footer.innerHTML = `<div class="wrap"><div class="footer-top">${brand}<nav>${ext(paperRoot,'阅读论文')}${ext(projectPage,'项目主页')}<button data-about>关于课程</button></nav></div>
    <div class="footer-caption"><span>依据 Wang 等人的 StreamDLM（arXiv:2611.38688v4）编写</span><span>交互图为教学模拟，实测数据来自论文。</span></div></div>`;
}
function about() {
  showDialog('关于这套讲义',`<p>我们围绕一段虚构的热气球视频，从采样、读图和填词讲起，再按论文的执行顺序走到门控、分块生成和训练。</p><p>热气球与解码动画采用预设的轨迹和候选分数。第三章现场统计词频，「图文边界」实验会更新一个微型模型的参数。这里没有加载 StreamDLM 权重。标有「论文实测」的数字来自 v4 的对应表格，原图均可在 arXiv 查阅。</p><p>答对每章末尾的检验题即可记录进度。${persistable?'进度只保存在当前设备的浏览器。':'浏览器限制了本地存储，本次进度仅在页面打开期间有效。'}</p><p>讲解采用从最小例子逐步推导的方法。以上为基于公开材料的模拟讲解，非 Andrej Karpathy 本人原话。</p><p>山景与章节插画由 ImageGen 生成。界面图标使用 Lucide。</p><div class="links">${ext(paperUrl,'arXiv v4')}${ext(projectPage,'项目主页')}<button class="inline-link" data-licenses>字体与图标许可</button></div>`);
}
function home() {
  const started = progress.visited.length>0;
  const allDone = progress.solved.length===chapters.length;
  return `<section id="hero">
    ${player(3,true)}
    <div class="hero-content wrap"><div class="hero-copy">
      <div class="eyebrow"><span class="audio-mark">${icon('AudioLines',23)}</span>流式视频理解交互课</div>
      <h1>让模型边看边说</h1>
      <p>视频还没结束，模型该在什么时候开口？<br>从一帧画面出发，亲手拆解 StreamDLM。</p>
      <div class="cta-row"><a class="btn primary hero-cta" href="${allDone?'#lab':'#chapter/'+resumeChapter()}">${icon(allDone?'FlaskConical':'BookOpen',20)}${allDone?'进入实验室':started?'继续学习':'开始学习'}</a>
        <a class="btn hero-secondary" href="#course">${icon('List',21)}章节目录</a></div>
    </div></div>
  </section>
  <section class="wrap course" id="course"><div class="section-heading"><div><h2>课程章节</h2><span class="count">${chapters.length} 章</span></div>${progressBar()}</div>
    <div class="course-grid">${chapters.map((c,i)=>`<a href="#chapter/${i+1}" class="course-card ${progress.solved.includes(i+1)?'done':''}" data-completed="${i+1}">
      <div class="art-cover"><img src="${assetURL(`assets/chapter-${i+1}.webp`)}" width="1024" height="504" alt="${c.alt}" loading="${i<3?'eager':'lazy'}">
      <span class="chapter-index">第 ${pad(i+1)} 章</span><span class="check-cover">${icon('CircleCheck',18)}已完成</span></div>
      <h3>${c.name}</h3><p>${c.preview}</p>
    </a>`).join('')}</div>
    <div class="capstone"><div><span>${icon('FlaskConical',24)}综合实验</span><h2>如果由你来决定开口时机？</h2><p>把采样、门控、填词和提交放回同一条时间轴，试着找出提醒慢在哪一步。</p></div><a class="btn primary" href="#lab">进入实验室</a></div>
  </section>`;
}
function syllabus(active) {
  return `<div class="syllabus"><div class="syllabus-top"><a href="#course">${icon('List',18)}课程目录</a>${progressBar()}</div>
    <nav aria-label="章节导航">${chapters.map((c,i)=>`<a href="#chapter/${i+1}" data-completed="${i+1}" ${active===i+1?'aria-current="page"':''} class="${progress.solved.includes(i+1)?'done':''}"><span class="chapter-number">${progress.solved.includes(i+1)?icon('Check',16):pad(i+1)}</span>${c.short}</a>`).join('')}</nav>
    <div class="side-extra"><a href="#lineage">${icon('Waypoints',18)}技术脉络</a><button data-glossary>${icon('BookMarked',18)}查阅术语</button></div></div>`;
}
function testMarkup(n) {
  const q = chapters[n-1].quiz;
  const solved = progress.solved.includes(n);
  return `<section class="check" id="check"><div class="check-heading">${icon('CircleHelp',20)}检验一下</div>
    <h3>${q[0]}</h3><div class="quiz-choices">${q[1].map(([answer],i)=>`<button class="choice" data-pick="${i}"><span>${String.fromCharCode(65+i)}</span>${answer}</button>`).join('')}</div>
    <div class="response" role="status">${solved?'这章你已经答对过，可以再试一次。':''}</div>
    <p class="check-hint">${solved?'':persistable?'答对后自动记录本章进度。':'答对后记录本次浏览进度。'}</p></section>`;
}
function bindTest(n) {
  const el = $('#check'), q=chapters[n-1].quiz;
  listen(el,'click',e=>{
    const option=e.target.closest('[data-pick]');
    if(!option) return;
    const i=+option.dataset.pick;
    const correct = i===q[2];
    progress.tried[n]=i;
    $$('.choice',el).forEach(item=>{
      item.classList.remove('right','wrong');
      item.setAttribute('aria-pressed',String(item===option));
    });
    option.classList.add(correct?'right':'wrong');
    const message=$('.response',el);
    message.className='response '+(correct?'right':'wrong');
    message.innerHTML=`${icon(correct?'CircleCheck':'Lightbulb',21)}<div><strong>${correct?'答对了':'再想一步'}</strong><p>${q[1][i][1]}</p></div>`;
    if(correct){
      if(!progress.solved.includes(n)) progress.solved.push(n);
      $('.check-hint',el).textContent=progress.solved.length===chapters.length?'九章都通过了，可以到交互实验室串起整个流程。':'本章已完成。';
      refreshProgress();
    }
    remember();
  });
}
function lesson(n) {
  const c=chapters[n-1];
  progress.last=n;
  if(!progress.visited.includes(n)) progress.visited.push(n);
  remember();
  return `<div class="reading-progress"></div><div class="reading wrap">
    <aside class="chapter-sidebar">${syllabus(n)}</aside>
    <article class="lesson"><div class="lesson-nav"><button data-index>${icon('List',19)}章节目录</button><span>第 ${pad(n)} 章 / ${pad(chapters.length)}</span><button data-glossary>${icon('BookMarked',18)}术语</button></div>
      <div class="chapter-top"><div class="chapter-meta">第 ${pad(n)} 章<span></span>${c.topic}</div><h1>${c.name}</h1>
      <p class="intro">${c.opening}</p></div>
      <figure class="chapter-front"><img src="${assetURL(`assets/chapter-${n}.webp`)}" alt="${c.alt}" width="1024" height="504"><figcaption>${c.caption}</figcaption></figure>
      <div class="prose">${c.body()}</div>
      ${testMarkup(n)}
      <div class="sources"><strong>${icon('FileText',17)}回到原文</strong><div>${c.refs}</div></div>
      <nav class="next-chapter" aria-label="切换章节"><a href="${n===1?'#course':'#chapter/'+(n-1)}"><small>${n===1?'返回':'上一章'}</small>${n===1?'课程目录':chapters[n-2].short}</a><a href="${n===chapters.length?'#lab':'#chapter/'+(n+1)}"><small>${n===chapters.length?'综合练习':'下一章'}</small>${n===chapters.length?'交互实验室':chapters[n].short}</a></nav>
    </article>
  </div>`;
}
function bindLesson(n) {
  bindTest(n);
  listen($('[data-index]'),'click',()=>showDialog('选择章节',syllabus(n),'compact-dialog'));
  const reading = $('.reading-progress');
  function updateBar(){
    const space = $('.reading').getBoundingClientRect();
    reading.style.width = `${100*Math.min(1,Math.max(0,(80-space.top)/Math.max(space.height-innerHeight+80,1)))}%`;
  }
  listen(window,'scroll',updateBar,{passive:true});
  listen(window,'resize',updateBar);
  updateBar();
  chapterActivities[n-1]();
}
function pageRoute() {
  const [type,part,focus]=location.hash.replace(/^#/,'').split('/');
  if(type==='chapter'&&chapters[Number(part)-1]) return ['chapter',+part,focus];
  if(['course','lineage','lab','glossary','modalities'].includes(type)) return [type,part,focus];
  return ['home'];
}
let mounted = '';
function render(){
  const [type,n,focus]=pageRoute();
  const homePage=type==='home'||type==='course';
  if(mounted==='home'&&homePage){
    if(type==='course') scrollToElement($('#course'));
    else window.scrollTo({top:0,behavior:'instant'});
    return;
  }
  pageController.abort();
  pageController=new AbortController();
  if(modal.open) modal.close();
  topBar(type);
  bottomBar();
  document.body.dataset.page=type;
  mounted=homePage?'home':type;
  if(homePage){
    app.innerHTML=home();
    setupPlayer($('.hero-player'));
    document.title='StreamDLM · 让模型边看边说';
  } else if(type==='chapter') {
    app.innerHTML=lesson(n);
    bindLesson(n);
    document.title=`${chapters[n-1].name} · StreamDLM`;
  } else if(type==='lineage'){
    app.innerHTML=lineagePage();
    bindLineage(n,focus);
    document.title='技术脉络 · StreamDLM';
  } else if(type==='modalities'){
    app.innerHTML=modalitiesPage();
    bindModalities();
    document.title='图文边界 · StreamDLM';
  } else if(type==='glossary') {
    app.innerHTML=glossaryPage();
    bindGlossary(app,n);
    document.title='术语表 · StreamDLM';
  } else if(type==='lab'){
    app.innerHTML=labPage();
    bindLab();
    document.title='交互实验室 · StreamDLM';
  }
  app.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
  if(type==='course') scrollToElement($('#course'),false);
  if(type==='lineage'&&n)scrollToElement($('#papers'),false);
  if(type==='modalities'&&n)scrollToElement(document.getElementById(n),false);
  if(type==='chapter'&&focus)scrollToElement(document.getElementById(focus),false);
}
document.addEventListener('click',e=>{
  const entry=e.target.closest('[data-term]');
  if(entry) return showTerm(entry.dataset.term);
  const figure=e.target.closest('[data-plate]');
  if(figure) return showPlate(figure.dataset.plate);
  if(e.target.closest('[data-about]')) return about();
  if(e.target.closest('[data-licenses]')){
    const licenses=['lucide-license.txt','NotoSansSC-OFL.txt','BricolageGrotesque-OFL.txt','GeistMono-OFL.txt'];
    return showDialog('字体与图标许可',licenses.map((file,i)=>{
      const name=['Lucide','Noto Sans SC','Bricolage Grotesque','Geist Mono'][i];
      return typeof embeddedLicenses==='undefined'?'<p>'+ext('assets/'+file,name,'inline-link')+'</p>':'<details class="explain"><summary>'+name+icon('ChevronDown',17)+'</summary><pre class="license">'+escapeText(embeddedLicenses[file])+'</pre></details>';
    }).join(''));
  }
  if(e.target.closest('[data-glossary]')) return showGlossary();
  const link = e.target.closest('a[href^="#"]');
  if(link?.hash==='#content'){e.preventDefault();app.focus();return;}
  if(link && link.hash===location.hash) {
    e.preventDefault();
    if(link.hash==='#course')scrollToElement($('#course'));
    else if(link.hash.startsWith('#lineage/'))scrollToElement($('#papers'));
    else if(link.hash.split('/')[2]) scrollToElement(document.getElementById(link.hash.split('/')[2]));
    else window.scrollTo({top:0,behavior:'instant'});
  }
});
window.addEventListener('hashchange',render);
if('scrollRestoration' in history) history.scrollRestoration='manual';
render();
