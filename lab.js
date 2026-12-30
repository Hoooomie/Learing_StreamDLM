'use strict';
function labPage(){
  return `<div class="wrap lab-page"><div class="page-intro"><div class="eyebrow">${icon('FlaskConical',20)}交互实验室</div><h1>从一帧画面，到第一句提醒</h1>
    <p>我们把整台机器放慢。先看它在山顶前等了多久，再追踪一块文字是怎么填出来的。</p></div>
    <section class="lab-console" id="run">
      <div class="console-top"><h2>${icon('MonitorPlay',22)}气球越过山顶时提醒我</h2><span class="sim-tag">教学模拟</span></div>
      <div class="console-main">
        <div class="console-movie">
          <div class="live-picture">${scene(6,{track:true,line:true})}<span class="time-chip"></span><span class="live-chip"></span></div>
          <div class="event-ticks"></div>
          <div class="actions console-actions"><button class="btn primary" data-auto>${icon('Play',17)}播放流程</button>
          <button class="btn soft" data-next>${icon('StepForward',17)}下一步</button>
          ${iconBtn('prev','StepBack','退回一步')}${iconBtn('restart','RotateCcw','从头开始')}</div>
        </div>
        <div class="console-state" aria-live="polite"></div>
      </div>
      <div class="lab-explanation"></div>
      <div class="lab-settings"><div><b>每隔多久检查能否开口？</b>${options([[1,'1 秒'],[2,'2 秒'],[3,'3 秒']],1,'检查间隔','interval')}</div>
      <div><b>首块的预测把握如何？</b>${options([['easy','高'],['standard','不一'],['hard','低']],'standard','首块置信度','confidence')}</div></div>
      <div class="lab-notes"><strong>模型时钟与教学时钟</strong><p>采样仍按每半秒一帧、每秒合并两帧。这里把每轮去噪人为放慢到 0.40 秒，干净提交设为 0.10 秒，便于看见新帧进入历史。模型分数、轨迹和台词均为教学设定。检查间隔 1 秒为论文主动任务的默认设置。</p></div>
    </section>
    <section class="latency-lab"><h2>如果希望再快一点，先改哪里？</h2><p>沿用上方的检查间隔和首块轮数，单独试算另一个越线时刻。滑杆只改变下图，上方演示仍在 7.25 秒越线。</p>
      <div class="event-config"><div class="range-label">假设越线发生在<output></output></div>${range('event','假设事件时刻',6.05,8.95,7.25,.05)}</div>
      <div class="lag-figure" aria-live="polite"></div>
      <p class="caption">试算中假设检查在整倍数秒发生，证据到齐就触发。忽略门控计算、排队和其他开销，处理视频与解码可重叠。实际硬件上的首批延迟见${ref('A4.SS3','附录 D.3')}。</p>
    </section>
    <section class="lab-test"><div class="eyebrow">${icon('ListChecks',21)}综合检验</div><h2>换个场景，还能判断吗？</h2>
      <div data-exam></div>
    </section>
    <div class="lab-end"><a class="btn soft" href="#course">${icon('BookOpen',18)}返回课程</a><button class="btn soft" data-plate="map">${icon('ZoomIn',17)}对照架构原图</button>${ext(projectPage,'看作者演示','inline-link')}</div>
  </div>`;
}

// This trace replays a causal schedule; the scores are intentionally hand-authored.
function buildTrace(interval,mode){
  const decision=Math.ceil(Math.ceil(crossing)/interval)*interval;
  const events=[];
  const add=(time,phase,details,extra={})=>events.push({
    time,phase,details,latest:Math.floor(time+1e-7),snapshot:null,words:[],answer:'',...extra
  });
  add(6,'观察','第 6 秒，第一次查看这一段演示。两帧一组的视觉特征已经存进观察历史。门控给出 WAIT，继续观察。',{decision:'WAIT',snapshot:6});
  add(7,'继续观察',7%interval===0?'检查时气球还在山顶左侧，保持等待。':'一对新帧已经写入观察历史。还没到下一次门控检查。',{decision:7%interval===0?'WAIT':'未检查',snapshot:7%interval===0?7:null});
  add(crossing,'事件发生','吊篮中心刚到达竖线。这里画的是外部世界。模型此刻还在使用第 7 秒那一组画面。');
  add(7.5,'采到新帧','相机已经采到越线后的帧。再等半秒，与第 8 秒的帧一起送入视觉编码器。');
  if(decision>8)add(8,'更新观察','第 8 秒的帧组已可用。你把检查间隔设为 3 秒，下一次判断要等到第 9 秒。');
  add(decision,'回答前门控','根据此刻的观察与问题选择 ANSWER。丢弃临时门控块，第一块继承同一份快照。',{decision:'ANSWER',snapshot:decision,words:Array(4).fill(null)});
  const plan=tokenPlan[mode],words=Array(4).fill(null);
  let t=decision;
  for(let r=0;r<plan.scores.length;r++){
    const scores=plan.scores[r];
    const accepted=choosePositions(scores);
    accepted.forEach(i=>{words[i]=plan.words[i];});
    t=Number((t+.4).toFixed(2));
    const message=Math.floor(t)>decision?'新帧已经写进观察历史，当前块继续使用旧快照。':'所有剩余位置一起猜，已确定的词保留。';
    add(t,`第 ${r+1} 轮去噪`,`本轮确定「${accepted.map(i=>words[i]).join('」「')}」。${message}`,{snapshot:decision,words:[...words],scores});
  }
  t=Number((t+.1).toFixed(2));
  add(t,'提交第一块','用完整的四个词组再计算一次 KV，写入回答历史并发出首段文字。观察历史仍然可以往前走。',{snapshot:decision,words:[...words],answer:words.join('')});
  const next=Math.floor(t);
  add(t,'刷新快照',next>decision?'这次读到较新的观察，同时读到刚刚说过的第一块。':'刚才这块写得很快，还没等到下一组帧，但快照里已经有第一块文字。',{snapshot:next,previous:1,words:Array(4).fill(null),answer:words.join('')});
  add(t+.4,'第二块去噪','四个位置一起确定。找到第一个结束符 [EOS]，把后面的「它」「向」划掉。只用句号和结束符重新计算干净的 KV。',{snapshot:next,previous:1,truncate:true,words:['。','[EOS]','它','向'],answer:words.join('')});
  add(t+.5,'结束本次发言','用第二块的快照重算并提交句号与结束符。历史中现在有两块回答。之后遇到新事件，还能再次判断是否发言。',{snapshot:next,previous:1,words:['。','[EOS]'],answer:words.join('')+'。',decision:'回到观察'});
  return events;
}

function bindLab(){
  const root=$('#run');
  let interval=1,mode='standard',index=0,events=buildTrace(1,'standard'),timer=null;
  const auto=$('[data-auto]',root),next=$('[data-next]',root),back=$('[data-action=prev]',root);
  function pause(){
    clearInterval(timer);timer=null;
    auto.innerHTML=icon(index===events.length-1?'RotateCcw':'Play',17)+(index===events.length-1?'重新播放':'播放流程');
  }
  function draw(i){
    index=Math.max(0,Math.min(i,events.length-1));
    const e=events[index],last=index===events.length-1;
    if(timer && document.hidden){pause();return;}
    const phase=e.decision || e.phase;
    moveBalloon($('.landscape',root),e.time);
    $('.time-chip',root).textContent=e.time.toFixed(2)+' s';
    $('.live-chip',root).textContent=phase;
    $('.console-state',root).innerHTML=`
      <div class="state-title"><b>${e.phase}</b><span>${index+1} / ${events.length}</span></div>
      <div class="state-pairs"><div><span>观察更新到</span><b>${e.latest}.00 s</b></div><div><span>本步读的快照</span><b>${e.snapshot===null?'—':e.snapshot+'.00 s'}</b></div></div>
      <span class="snapshot-history">${e.snapshot===null?'当前没有读取快照':`快照中已提交的回答 · ${e.previous||0} 块`}</span>
      <span class="state-label">当前回答块</span>
      ${e.words.length?blockTokens(e.words.map(w=>w===null?'':w),e.words.map((w,k)=>w===null?k:-1),e.truncate?'trim-eos':''):'<p class="waiting">等待门控放行</p>'}
      ${e.scores?`<div class="score-row">${e.scores.map(v=>`<span>${v===null?'已定':v.toFixed(2)}</span>`).join('')}</div>`:''}
      <span class="state-label">用户已经收到</span><p class="spoken ${e.answer?'sent':''}">${e.answer||'尚未输出'}</p>`;
    $('.lab-explanation',root).innerHTML=`${icon('Lightbulb',21)}<p>${e.details}</p>`;
    $$('.event-ticks button',root).forEach((btn,j)=>{
      btn.className=j===index?'here':j<index?'past':'';
      btn.setAttribute('aria-pressed',j===index);
    });
    next.disabled=last;back.disabled=index===0;
    if(last||!timer)pause();
  }
  function restart(){
    pause();events=buildTrace(interval,mode);
    $('.event-ticks',root).innerHTML=events.map((e,i)=>`<button data-event="${i}" aria-label="第 ${i+1} 步，${e.phase}" title="${e.phase}"><i></i></button>`).join('');
    draw(0);updateLag();
  }
  function keepVisible(){
    const main=$('.console-main',root), details=$('.lab-explanation',root);
    const top=$('#topbar').offsetHeight;
    if(details.getBoundingClientRect().bottom<=innerHeight-12&&main.getBoundingClientRect().top>=top)return;
    const first=main.getBoundingClientRect().top, bottom=details.getBoundingClientRect().bottom;
    const destination=Math.max(first-top-15,Math.min(bottom-innerHeight+14,$('.event-ticks',root).getBoundingClientRect().top-top-12));
    if(Math.abs(destination)>18)window.scrollBy({top:destination,behavior:'instant'});
  }
  listen(auto,'click',()=>{
    if(timer){pause();return;}
    if(index===events.length-1)draw(0);
    keepVisible();timer=setInterval(()=>draw(index+1),4200);
    auto.innerHTML=icon('Pause',17)+'暂停流程';
  });
  listen(next,'click',()=>{pause();draw(index+1);if(index===1)keepVisible();});
  listen(back,'click',()=>{pause();draw(index-1);});
  listen($('[data-action=restart]',root),'click',restart);
  listen($('.event-ticks',root),'click',e=>{
    const b=e.target.closest('button');if(b){pause();draw(+b.dataset.event);}
  });
  listen(document,'visibilitychange',()=>{if(document.hidden)pause();});
  onExit(pause);
  bindOptions($('.interval',root),v=>{interval=+v;restart();});
  bindOptions($('.confidence',root),v=>{mode=v;restart();});
  const input=$('[data-range=event]');
  function updateLag(){
    const time=Number(input.value);
    const seen=Math.ceil(time*2)/2,ready=Math.ceil(seen),gate=Math.ceil(ready/interval)*interval;
    const rounds=tokenPlan[mode].scores.length;
    const data=[['等采样',seen-time],['等帧组',ready-seen],['等检查',gate-ready],['去噪与提交',rounds*.4+.1]];
    const total=data.reduce((sum,item)=>sum+item[1],0);
    $('.event-config output').textContent=time.toFixed(2)+' 秒';
    $('.lag-figure').innerHTML=`
      <div class="lag-bar">${data.map(([,v],i)=>`<i class="color-${i}" style="width:${v/total*100}%"></i>`).join('')}</div>
      <div class="lag-items">${data.map(([name,v],i)=>`<span><i class="color-${i}"></i>${name}<strong>${v.toFixed(2)} s</strong></span>`).join('')}</div>
      <p class="feedback">第 ${time.toFixed(2)} 秒越线，${seen.toFixed(2)} 秒采到，${ready.toFixed(2)} 秒成组，${gate.toFixed(2)} 秒检查。加上 ${rounds} 轮去噪与提交，<b>第 ${(time+total).toFixed(2)} 秒</b>送出第一块，合计等了 <b>${total.toFixed(2)} 秒</b>。</p>`;
  }
  slider(input,updateLag);
  restart();bindExam();
}
const exam=[
  ['你要在进球时提醒用户。球在 14.2 秒入网，半秒取帧、整秒成组和检查。最早何时能看到足够的证据并作决定？',['14.2 秒','14.5 秒','15.0 秒'],2,'14.5 秒采到，15.0 秒成组并检查。只算检查时刻，还没有加上生成用时。',1],
  ['一轮有四个空位，置信度为 0.50、0.51、0.46、0.90。这一轮确定哪些位置？',['2 和 4','1、2 和 4','只有 4'],0,'超过 0.50 的位置一起确定。0.50 恰好等于门槛，留到下一轮。',4],
  ['你在块内第二轮去噪时收到「把回答改成英文」。新提问最早何时进入正在生成的后续内容？',['立即替换当前块的快照','进入观察历史，下一块再读','一直等到整个会话结束'],1,'新问题与帧都可以先进入观察历史。若继续生成，下一块快照才接入它。能读取提问也不保证模型一定遵循。',6],
  ['训练时将两个决定打包。稍后出现的画面也放在共享前缀中。怎样阻止较早的决定偷看？',['让所有请求读取整个前缀','将每一帧的颜色变浅','依据决定当时的快照限制可见位置'],2,'共享的是存储，不同请求各自按保存的历史子集读取。',8],
  ['测试中模型在第 3 秒误报，第 8 秒又正确提醒。参考时刻是 8 秒。首次输出 PO 和单事件 F1 各是多少？',['PO 命中，F1 为 1','PO 未命中，F1 约 0.667','PO 未命中，F1 为 0'],1,'PO 只看第一次，3 秒太早。全部提醒中有一次命中和一次多报，F1 为 2/3。',9]
];
function bindExam(){
  const root=$('[data-exam]');
  let chosen=progress.lab.slice(0,exam.length);
  let page=chosen.length;
  function draw(){
    const total=exam.length;
    if(page===total){
      const wrong=exam.filter((q,i)=>q[2]!==chosen[i]);
      root.innerHTML=`<div class="check exam-result"><h3>答对 ${total-wrong.length} / ${total} 题</h3>
      <p>${wrong.length?'下面是值得再试一次的步骤。':'你已经能在新的例子中判断时间、可见性和评分。'}</p>
      ${wrong.map(q=>`<a class="review-entry" href="#chapter/${q[4]}"><b>第 ${q[4]} 章 · ${chapters[q[4]-1].short}</b>${q[3]}</a>`).join('')}
      <div class="actions"><button class="btn soft" data-redo>${icon('RotateCcw',16)}重新练习</button></div></div>`;
      return;
    }
    const [question,choices,correct,why]=exam[page];
    const done=chosen[page]!==undefined;
    root.innerHTML=`<div class="check"><span class="caption">第 ${page+1} / ${total} 题</span><h3>${question}</h3><div class="quiz-choices">
      ${choices.map((choice,i)=>`<button class="choice ${done?(i===correct?'right':i===chosen[page]?'wrong':''):''}" data-pick="${i}" ${done?'disabled':''}><span>${String.fromCharCode(65+i)}</span>${choice}</button>`).join('')}</div>
      ${done?`<div role="status" class="response ${chosen[page]===correct?'right':'wrong'}"><div><b>${chosen[page]===correct?'答对了':'正确选项是 '+String.fromCharCode(65+correct)}</b><p>${why}</p></div></div><button data-follow class="btn primary">${page===total-1?'查看结果':'下一题'}</button>`:''}</div>`;
  }
  listen(root,'click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    if(btn.hasAttribute('data-redo')){page=0;chosen=[];}
    else if(btn.hasAttribute('data-follow'))page++;
    else if(btn.hasAttribute('data-pick'))chosen[page]=+btn.dataset.pick;
    progress.lab=[...chosen];remember();draw();
    if(btn.hasAttribute('data-follow')||btn.hasAttribute('data-redo'))scrollToElement(root,false);
  });
  draw();
}
