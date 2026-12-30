'use strict';

// A 64 × 36 hand-drawn miniature. The same 12-color palette is used to define
// continuous RGB components and discrete indices, so the scene stays constant.
const palette=['#8dd5f3','#b1e4fa','#fff9eb','#397aaf','#134d7e','#66a2c3','#0e6170','#0a4057','#2badae','#e85a20','#ffad47','#762e24'];
function pixelView(){
  const w=64,h=36,data=new Uint8Array(w*h);
  function pixel(x,y,color){if(x>=0&&x<w&&y>=0&&y<h)data[y*w+x]=color;}
  function region(x,y,n,m,color){
    for(let b=0;b<m;b++)for(let a=0;a<n;a++)pixel(x+a,y+b,color);
  }
  region(0,7,w,13,1);
  for(const [x,y,length] of [[0,6,9],[29,10,12],[44,5,14],[51,3,6],[5,12,7],[26,3,4],[58,12,9]]){
    region(x,y,length,1,2);region(x+3,y-1,Math.floor(length/3),1,2);
  }
  function peak(x,y,width,light,dark){
    for(let row=0;row<23;row++){
      const r=Math.floor(row*width);
      for(let col=-r;col<=r;col++){
        const edge=col<Math.round(row*.19)+Math.round(Math.sin(row*1.5));
        const snow=row<3+Math.round(1.4*Math.cos(col*1.3))+(col<0?3:1);
        pixel(x+col,y+row,snow?(edge?2:1):(edge?light:dark));
      }
    }
  }
  peak(4,14,1.45,5,3);peak(31,13,1.5,5,3);peak(62,12,1.2,5,3);peak(46,7,1.14,3,4);
  region(0,23,64,14,8);
  for(let x=0;x<64;x++){
    const y=Math.round(23-6*Math.pow(Math.abs(x-30)/34,1.45)+Math.sin(x*.44));
    for(let j=y;j<24;j++)pixel(x,j,6);
    if(x%2===0)pixel(x,y-1,6);
    if(x%7===1)region(x,25+x%9,3,1,1);
    if(x%8===1)region(x,26+(x*5)%8,4,1,5);
  }
  for(const x of [0,2,4,5,8,10,14,16,17,49,52,54,55,59,61,63]){
    const baseline=x<20?Math.round(35-x*.36):Math.round(27+(x-48)*.56);
    const y=baseline-3-Math.floor(7*Math.cos(x*x)**2);
    for(let j=0;j<=baseline-y;j++){
      const a=Math.floor((j+1)/4);
      region(x-a,y+j,2*a+1,1,7);
    }
    region(0,baseline,x<20?x+2:0,h-baseline,7);
    if(x>30)region(x,baseline,w-x,h-baseline,7);
  }
  // A small striped hot air balloon.
  [3,7,9,9,9,9,7,5,3].forEach((n,y)=>{
    const r=(n-1)/2;
    for(let x=-r;x<=r;x++)pixel(17+x,y+4,y===5?2:Math.abs(x)<2?10:9);
  });
  pixel(16,13,11);pixel(18,13,11);region(16,14,3,2,11);
  return {w,h,data};
}
function fixedNoise(seed){
  let n=seed>>>0;
  return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return (n+.5)/4294967296;};
}
function artTag(which,label){
  return `<div class="pixel-study"><canvas width="64" height="36" data-canvas="${which}" role="img" aria-label="${label}"></canvas><span>${label}</span></div>`;
}
function graphicNoise(){
  return `<section id="two-noises" class="modality-demo">
    <div class="dual-scenes">${artTag('rgb','连续 · 扰动数值')}${artTag('index','离散 · 随机遮格')}</div>
    <div class="noise-words"></div>
    <div class="range-label">噪声强度 <output></output></div>${range('corrupt','噪声强度',0,100,32)}
    <div class="level-actions">${options([[0,'原图'],[32,'少量'],[70,'大半'],[100,'全噪声']],32,'噪声强度预设')}<button class="btn quiet" data-seed>${icon('RefreshCw',16)}换一份噪声</button></div>
    <p class="feedback" role="status"></p>
    <p class="caption">同一幅 64 × 36 的像素画，左图按 RGB 计算，右图每格只保存一个色号。下方是八个文字位置。这里比较前向加噪，倒拖滑杆会重新显示原数据。</p>
  </section>`;
}
function bindGraphicNoise(){
  const root=$('#two-noises'),input=$('input',root);
  const {w,h,data}=pixelView(),colors=palette.map(col=>[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)));
  const [ctx0,ctx1]=$$('canvas',root).map(el=>el.getContext('2d'));
  const a=ctx0.createImageData(w,h),b=ctx1.createImageData(w,h);
  const text=['橙色','气球','飘在','雪山','左侧','的','蓝天','里'];
  let epsilon,levels,thresholds,seed=2015;
  function initialize(){
    const rand=fixedNoise(++seed);
    levels=Array.from(data,rand);
    epsilon=Array.from({length:w*h*3},()=>Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand()));
    thresholds=text.map(rand);
  }
  function draw(v){
    const s=v/100,signal=Math.sqrt(1-s),noise=Math.sqrt(s);
    let count=0;
    for(let i=0;i<w*h;i++){
      const original=colors[data[i]],hide=levels[i]<s;
      count+=Number(hide);
      for(let j=0;j<3;j++){
        const y=signal*(original[j]/127.5-1)+noise*epsilon[3*i+j];
        a.data[4*i+j]=(y+1)*127.5;
        b.data[4*i+j]=hide?[42,59,87][j]:original[j];
      }
      a.data[4*i+3]=b.data[4*i+3]=255;
    }
    ctx0.putImageData(a,0,0);ctx1.putImageData(b,0,0);
    const mask=thresholds.map((t,i)=>t<s?i:-1).filter(i=>i>=0);
    $('.noise-words',root).innerHTML=blockTokens(text,mask,'eight');
    $('output',root).textContent=v+'%';
    selectOption($('.segments',root),v);
    $('.feedback',root).innerHTML=v===0?'现在两幅画看起来相同。左边存三通道数值，右边存色板里的编号。这种存法上的差别，决定了可以怎样破坏它们。':v===100?'左图只剩随机数，右图和文字全成了空位。许多原图都可能走到这里。要重新生成一幅合理的图，模型必须用到学过的规律。':`左边把信号乘上 ${signal.toFixed(2)}，再混入噪声。右边有 <b>${count.toLocaleString('en-US')} / 2,304</b> 格变成了深蓝色空位，文字中有 <b>${mask.length} / 8</b> 格被遮住。每格都独立抽签，比例会有波动。`;
  }
  initialize();
  bindOptions($('.segments',root),v=>{syncRange(input,+v);draw(+v);});
  slider(input,draw);
  listen($('[data-seed]',root),'click',()=>{initialize();draw(+input.value);});
  draw(32);
}

const balloonName=i=>i===0?'橙色':'蓝色';
function coloredBalloon(i,size=''){
  return `<span class="mini-balloon ${i===1?'azure':''} ${size}"><img src="${assetURL(`assets/balloon.webp`)}" alt="${balloonName(i)}热气球"></span>`;
}
function pairLab(){
  return `<section id="pairs" class="modality-demo">
    <div class="experiment-title">${icon('FlaskConical',20)}浏览器里训练</div>
    <h3>八对图文，一个能学的数</h3>
    <p>我给出八张图片和八个颜色词。先点「训练 1 步」，再连续训练。然后把一半配对打乱，重新训练，看看模型还有没有把握。</p>
    <div class="range-label">图和词配对正确的数量<output data-n></output></div>${range('matches','配对正确的图文数',0,8,8,2)}
    <div class="pair-bank"></div>
    <div class="pair-actions actions">
      <button data-fit="1" class="btn primary">${icon('StepForward',16)}训练 1 步</button>
      <button data-fit="20" class="btn soft">再训练 20 步</button>
      <button data-mixed class="btn quiet">${icon('RefreshCw',16)}打乱一半</button>
      <button data-reset class="btn quiet">${icon('RotateCcw',16)}参数归零</button>
    </div>
    <div class="fit-monitor">
      <div class="fit-chart"><small>平均损失 · 越低越好</small><svg role="img" aria-label="损失随训练步数变化" viewBox="0 0 310 95"></svg></div>
      <div class="fit-numbers"></div>
    </div>
    <div class="fit-reason" role="status"></div>
    <h4>现在让模型来填空</h4>
    ${options([['caption','看图填词'],['image','看词选图'],['joint','图文都遮住']],'caption','生成方向','direction')}
    <div class="paired-query"></div><div class="pair-eval"></div>
    <div class="actions sample-row"><button class="btn primary" data-sample>${icon('Play',16)}抽一次</button><button class="btn soft" data-condition-change>${icon('RefreshCw',16)}换个条件</button></div>
    <div class="feedback sample-feedback" role="status"></div>
    <p class="caption">这台微型模型会在浏览器里更新参数。它仅学习两种图标和两个词的对应关系。图片是预先画好的候选项，模型能选择类别，无法绘制新像素。</p>
  </section>`;
}
function bindPairLab(){
  const root=$('#pairs'),sliderEl=$('[data-range=matches]',root);
  const sigmoid=w=>1/(1+Math.exp(-w));
  let n=8,w=0,losses=[],mode='caption',condition=0,example=null,rows;
  const loss=()=>Math.log1p(Math.exp(w))-n/8*w;
  function trainingBank(){
    rows=Array.from({length:8},(_,i)=>{
      const picture=i%2,correct=i<n;
      return {picture,word:correct?picture:1-picture};
    });
    $('[data-n]',root).textContent=`${n} / 8`;
    $('.pair-bank',root).innerHTML=rows.map(({picture,word})=>`<span class="${picture===word?'matched':'mismatch'}">${coloredBalloon(picture)}<b>${balloonName(word)}</b></span>`).join('');
  }
  function trainingStats(){
    const series=losses.length>120?Array.from({length:120},(_,i)=>losses[Math.round(i*(losses.length-1)/119)]):losses;
    const count=series.length,step=losses.length-1,last=losses[step];
    const x=i=>10+290*i/Math.max(count-1,1),y=l=>84-102*l;
    $('.fit-chart svg',root).innerHTML=`<path class="chart-grid" d="M10 13H300 M10 48H300 M10 84H300"/><polyline fill="none" stroke="#1358d6" stroke-width="3.2" stroke-linejoin="round" points="${series.map((l,i)=>x(i)+','+y(l)).join(' ')}"/><circle fill="#1358d6" cx="${x(count-1)}" cy="${y(last)}" r="5"/>`;
    $('.fit-numbers',root).innerHTML=`<span>更新次数 <b>${step}</b></span><span>参数 w <b>${w.toFixed(3)}</b></span><span>平均损失 <b>${last.toFixed(3)}</b></span>`;
    const q=sigmoid(w),opp=n<4;
    $('.fit-reason',root).innerHTML=step===0?`参数从 0 开始，两种答案各占一半。改变配对数量会重新开始训练。`:n===4?'看每种颜色的四张图，配「橙色」和「蓝色」各占两次。即使重复训练，预测也只有 50%。':`模型给同色配对的概率是 <b>${(q*100).toFixed(1)}%</b>。${opp?'大部分图文配反了，模型也学会了反着选。':'每一步都把预测向训练表里的比例推近。'} 训练表中同色的比例是 ${n/8*100}%。`;
  }
  function prediction(){
    const hidden=mode==='joint'&&example===null;
    const picture=example?example.picture:mode==='caption'?condition:null;
    const word=example?example.word:mode==='image'?condition:null;
    const visible=mode==='joint'?picture:condition;
    const percent=hidden ? .5 : visible===0 ? sigmoid(w) : 1-sigmoid(w);
    $('.paired-query',root).innerHTML=`<div class="pair-query-img"><span>画面</span>${picture===null?'<b>[M]</b>':coloredBalloon(picture,'large')}</div>${icon('Combine',24)}<div><span>图注</span><strong>${word===null?'[M]':balloonName(word)} 气球</strong></div>`;
    const suffix=mode==='image'||hidden?'图':'一词';
    $('.pair-eval',root).innerHTML=chartBars([[`橙色${suffix}`,percent*100,percent>.5],[`蓝色${suffix}`,(1-percent)*100,percent<.5]],100,'%',1);
    $('[data-condition-change]',root).hidden=mode==='joint';
    $('[data-sample]',root).innerHTML=icon('Play',16)+(mode==='joint'?(example?'再生成一对':'生成一对'):(example?'再抽一次':'抽一次'));
    $('.sample-feedback',root).innerHTML=example?`${mode==='joint'?'先各以 50% 的机会选一张图，再按图选词。上面两条显示的是第二步的条件概率。':''}这次抽到<b>${balloonName(picture)}图 +「${balloonName(word)}」</b>。${word===picture?'配对一致。':'图和词不一致。'} 概率越高，越常被选中，偶尔也会抽到另一项。`:hidden?'两个位置都空时，训练表中橙图和蓝图各占一半。先选图，再从给定图的条件概率里抽一个词。':'柱长表示模型给两个候选项的概率。换个条件试试，观察另一侧的分布怎样改变。';
  }
  function reset(){
    w=0;losses=[loss()];example=null;trainingBank();trainingStats();prediction();
  }
  function fit(k){
    for(let i=0;i<k;i++){
      const gradient=rows.reduce((sum,row)=>sum+sigmoid(w)-Number(row.picture===row.word),0)/rows.length;
      w-=gradient;
      losses.push(loss());
    }
    example=null;trainingStats();prediction();
  }
  bindOptions($('.direction',root),v=>{mode=v;example=null;prediction();});
  slider(sliderEl,x=>{n=x;reset();});
  listen(root,'click',e=>{
    const btn=e.target.closest('button');
    if(!btn)return;
    if(btn.dataset.fit)fit(+btn.dataset.fit);
    if(btn.hasAttribute('data-mixed')){n=4;syncRange(sliderEl,n);reset();}
    if(btn.hasAttribute('data-reset'))reset();
    if(btn.hasAttribute('data-condition-change')){condition=1-condition;example=null;prediction();}
    if(btn.hasAttribute('data-sample')){
      const a=mode==='joint'?Number(Math.random()>=.5):condition;
      const b=Math.random()<sigmoid(w)?a:1-a;
      example=mode==='image'?{picture:b,word:a}:{picture:a,word:b};prediction();
    }
  });
  reset();
}

const modelProfiles={
  stream:{name:'StreamDLM',id:'2611.38688v4',read:'已经到达的视频和问题',visual:'作为证据',language:'块内填空',control:'先判断何时回答，再对回答的文字去噪。新画面在下一块进入。视频是观察，系统不会为你补画一帧。',goal:'学会 WAIT / ANSWER 决策，恢复回答中的空位。',mask:'text'},
  uni:{name:'UniDisc',id:'2503.20853',read:'剩下的图像块和词',visual:'离散填空',language:'离散填空',control:'把图和文都变为离散单元，学习补回两边缺失的位置。遮哪边会影响任务，给图补词、给词补图或两边一起补都可以。',goal:'同时学习离散图像和文字的去噪。',mask:'both'},
  trans:{name:'Transfusion',id:'2408.11039',read:'交错排列的图文上下文',visual:'连续去噪',language:'逐词预测',control:'共用一套 Transformer。文字走下一个 token 预测，图像走连续扩散目标。模型能处理两种输出，训练方法仍可分别设计。',goal:'文字做下一词预测，图像做扩散训练。',mask:'image'},
  stride:{name:'STRIDE',id:'2603.27593',read:'滑动窗口中的视频证据',visual:'作为证据',language:'下游模型作答',control:'先在时间窗口里恢复一串触发决定，得到是否启动回答的信号，再让另一个冻结的模型写答案。与 StreamDLM 对照时，要看去噪发生在决定开口之前还是之后。',goal:'对一段时间内的触发决定去噪。',mask:'gate'}
};
function routeFigure(){
  return `<section class="modality-demo" id="targets">
    ${options(Object.entries(modelProfiles).map(([key,v])=>[key,v.name]),'stream','选择模型')}
    <div data-target-view aria-live="polite"></div>
  </section>`;
}
function bindRouteFigure(){
  const root=$('#targets');
  function draw(key){
    const m=modelProfiles[key],v=m.mask==='image'||m.mask==='both',l=m.mask==='text'||m.mask==='both';
    $('[data-target-view]',root).innerHTML=`<div class="route-tiles">
      <div class="${v?'targeted':''}"><div class="route-image ${m.mask}"><img src="${assetURL(`assets/chapter-2.webp`)}" alt="一座山间木屋">${m.mask==='both'?'<i></i><i></i><i></i>':''}</div>
      <strong>画面</strong><span>${m.visual}</span></div>
      <div class="${l?'targeted':''}"><div class="route-words">${blockTokens(['山坡','上有','一座','木屋'],l?[1,3]:[],m.mask==='image'?'ar-route':'')}</div><strong>文字</strong><span>${m.language}</span></div>
    </div>
    ${m.mask==='gate'?`<div class="gate-ribbon"><strong>触发序列</strong><span>等</span><span>[M]</span><span>等</span><span>[M]</span></div>`:''}
    <p class="target-line">${icon('Target',19)}<b>${m.goal}</b></p>
    <p class="feedback">${m.control}</p><div class="links">${ext('https://arxiv.org/abs/'+m.id,m.name+' 原文')}<a href="#lineage/all/${m.id}">${icon('Waypoints',17)}在技术脉络中定位</a></div>`;
  }
  bindOptions($('.segments',root),draw);draw('stream');
}
function modalitiesPage(){
  return `<div class="wrap modalities-page">
    <div class="page-intro"><div class="eyebrow">${icon('Image',19)}图文边界</div><h1>图像和文字，能一起去噪吗？</h1>
    <p>先拿同一幅画试两种加噪方法。然后训练一个只有一个参数的模型，看看它究竟靠什么把一幅图和一句话联系起来。</p></div>
    <div class="prose">
      ${graphicNoise()}
      <h2>先弄清楚，什么东西被破坏了？</h2>
      <p>看左边。我把一个像素的红色通道当作一个数，加一点随机扰动。它仍是一个数，可以比原来亮一点，也可以暗一点。许多图像扩散模型在像素或压缩后的连续向量上做类似的事。</p>
      <p>再看右边。把颜色存成色板里的编号，就像给每个词分一个编号。「橙色」的编号加 0.1 没有明确含义。我们可以换一条规则，按概率把编号变成空位。这就是离散扩散的一种选择，图片和文字都能用。</p>
      ${disclosure('把两个加噪公式放在一起',`<p>令 s 从 0 到 1，表示噪声强度。连续例子先把三个通道分别缩放到 −1 和 1 之间。每个数独立抽一个均值为 0、方差为 1 的高斯噪声 ε。</p><div class="formula">xₛ = √(1 − s) · x₀ + √s · ε</div><p>s = 0 时保留原值，s = 1 时只剩噪声。这个演示对应 DDPM 前向边缘分布的一个参数化，显示时会裁掉超出屏幕色域的值。拖动时固定 ε，便于对照各个强度。</p><div class="formula">P(xₛ = [M] | x₀) = s<br>P(xₛ = x₀ | x₀) = 1 − s</div><p>离散例子给每格独立抽一个 0 到 1 之间的数。若它小于 s，就把格子遮住。调大 s 时，已经遮住的格子一直保持空白。这样的 [M] 叫吸收态。</p><div class="links">${ext('https://arxiv.org/abs/2006.11239','DDPM')}${ext('https://arxiv.org/abs/2107.03006','D3PM')}</div>`,'推导')}
      ${disclosure('文字也能走连续扩散吗？',`<p>可以。先查表把词变成向量，再给向量加连续噪声。Diffusion-LM 学习把高斯向量逐步还原成词向量，最后还要映射回离散的词。这样便多了一个问题，预测出的向量落在两个词之间时，怎么选回合适的词？</p><div class="links">${ext('https://arxiv.org/abs/2205.14217','Diffusion-LM')}</div>`)}
      <h2>图和词的对应关系是怎么学来的？</h2>
      <p>先缩小世界。图片只剩两种，橙气球和蓝气球。词也只剩两个，「橙色」和「蓝色」。训练的任务是<strong>看见一边，猜出被遮住的另一边</strong>。在这个小世界里，橙图和蓝图各占一半，两种词也各占一半。两边都遮住再分别猜，两边都只有一半机会猜对。要生成配套的一对，可以先抽图，再按图猜词。把一半配对打乱之前，先猜猜损失会怎样变化。</p>
      ${pairLab()}
      ${disclosure('只有一个参数，到底学了什么？',`<p>用 0 和 1 给两张图编号，也给两个词编号。令 w 表示模型偏爱相同编号的程度。w 为 0 时没有偏好，正数倾向同号，负数倾向反号。我们事先限定了两种颜色同样常见，两个方向共用同一个参数。</p><div class="formula">p = P(同号 | 给定一边) = 1 / (1 + e⁻ʷ)</div><p>在八条记录里，令 r 等于同号的比例。每条同号记录付出 −ln p 的代价，每条反号记录付出 −ln(1 − p)。平均起来，得到下面的损失。</p><div class="formula">L = −r ln p − (1 − r) ln(1 − p)<br>∂L / ∂w = p − r</div><p>导数告诉我们把 w 往哪个方向调。这里每一步都用整张表，学习率取 1，更新规则是 w ← w + (r − p)。例如全都配对正确时，第一步从 w = 0 走到 0.5，同号概率从 50% 变成约 62.2%。图文各半配错时，r = 0.5，第一步就没有方向可学。</p><p>这里把图文关系限制成了一个对称的二分类问题。真实图文模型要学习更复杂的表示，还要能在许多遮盖程度、许多位置和不同上下文下预测。</p>`,'手算第一步')}
      ${note('再做一次反例。','把正确配对数量调到零，训练 20 步。损失下降了，看到橙图却会选「蓝色」。损失衡量模型是否学会了训练数据里的关系。数据配错了，损失照样能降。')}
      <h2>回到论文，具体共享了哪一步？</h2>
      <p>能一起读，能一起生成，能用同一条规则去噪，是三个不同的问题。切换下面四篇工作。蓝色标出要通过扩散恢复的对象。</p>
      ${routeFigure()}
      <p>回到气球越线的任务。读懂一帧图，是为了给下一次决定提供证据。<strong>StreamDLM 让视频持续到达，同时让回答里的词在小块内并行生成。</strong>如果目标换成「把气球画到山峰右侧」，我们就得选一个能生成图像的模型。</p>
      <section class="check" id="bridge-test"><div class="check-heading">${icon('CircleHelp',20)}换个问题</div><h3>图和文字都能进入同一套注意力计算，能由此推出什么？</h3>
      <div class="quiz-choices">${['它们都能作为预测的上下文','它必然可以按文字要求生成图片','它一定用同一种方法给图和文字加噪'].map((x,i)=>`<button class="choice" data-bridge="${i}"><span>${'ABC'[i]}</span>${x}</button>`).join('')}</div><div class="response" role="status"></div></section>
      <div class="actions">${location.hash==='#modalities/from-lesson'?'<a class="btn primary" href="#chapter/2/check">回到第 2 章检验一下</a>':'<a class="btn primary" href="#chapter/3">去看一句话怎样生成'+icon('ChevronRight',17)+'</a>'}<a class="btn soft" href="#lineage/shared">追溯图文路线</a></div>
    </div>
  </div>`;
}
function bindModalities(){
  bindGraphicNoise();bindPairLab();bindRouteFigure();
  const root=$('#bridge-test');
  listen(root,'click',e=>{
    const btn=e.target.closest('[data-bridge]');if(!btn)return;
    const k=+btn.dataset.bridge;
    $$('.choice',root).forEach(b=>{b.className='choice';b.setAttribute('aria-pressed',String(b===btn));});
    const right=k===0;
    btn.classList.add(right?'right':'wrong');
    const response=$('.response',root);
    response.className='response '+(right?'right':'wrong');
    response.textContent=['答对了。两者都能提供线索。要判断能生成什么，还得看训练让模型预测什么，以及输出怎样解码。','拿 StreamDLM 作反例。它能用视频和文字来回答问题，训练输出是控制动作和文字。','拿 Transfusion 作反例。主干可以共享，文字逐词预测，图像做连续去噪。'][k];
  });
}
