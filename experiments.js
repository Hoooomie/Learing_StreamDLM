'use strict';
const chapterActivities = [
  () => { bindSampling();bindCausal();bindTasks(); },
  () => { bindPatches();bindAttention(); },
  () => { bindCounts();bindNoise();bindCoupling(); },
  () => { bindDecode();bindBlockSize(); },
  () => { bindGate();bindLeak();bindBalance(); },
  () => { bindSnapshot();bindClean(); },
  () => { bindMemory();bindOutlier();bindWindow(); },
  () => { bindPack();bindLoss(); },
  () => { bindLatency();bindBench();bindScoring(); }
];

function activitySampling(){
  return experiment('sampling','你会在哪一秒提醒我？','播放或拖动下面的时间轴。你觉得越线了，就按「现在提醒」。',`
    ${player(3)}
    <div class="time-readouts">
      <span>当前画面<b data-time="now"></b></span><span>最近采样<b data-time="sample"></b></span><span>上次检查<b data-time="gate"></b></span>
    </div>
    <div class="actions"><button class="btn primary" data-remind>${icon('Flag',18)}现在提醒</button><button class="btn quiet" data-before>回到越线前</button></div>
    <div class="feedback" role="status">你可以先猜。系统每半秒取一帧，每整秒读取这一对画面。</div>`);
}
function bindSampling(){
  const root=$('#sampling'), feedback=$('.feedback',root);
  let t=3;
  const model=setupPlayer($('.player',root),time=>{
    t=time;
    for(const [key,value] of Object.entries({now:time,sample:Math.floor(time*2)/2,gate:Math.floor(time)})){
      $(`[data-time=${key}]`,root).textContent=value===0&&key!=='now'?'尚未到达':value.toFixed(2)+' s';
    }
    if(feedback.dataset.chosen && Math.abs(+feedback.dataset.chosen-t)>.005){
      feedback.textContent='再次按「现在提醒」，检查你新的判断。';
      delete feedback.dataset.chosen;
    }
  });
  listen($('[data-before]',root),'click',()=>model.seek(7));
  listen($('[data-remind]',root),'click',()=>{
    model.pause();
    feedback.dataset.chosen=t;
    const text=t<crossing?'还早了一点。吊篮中心还在竖线左边。':t<7.5?'你的眼睛已经看到了。下一个采样点是 7.50 秒。':t<8?'采样已经抓到越线，模型还在等这对帧凑齐。':t<8.51?'这时门控已经拿到了足够的证据。':'这次稍晚。门控在第 8 秒就有足够的证据。';
    feedback.innerHTML=`<strong>你选了 ${t.toFixed(2)} 秒。</strong>${text} 在这段模拟里，气球在 7.25 秒越线，最早的整秒判断是 8.00 秒。`;
  });
}
function activityCausal(){
  return experiment('causal','0.50 秒，能用哪张照片？','假设相机只送来了下面这些带时间戳的照片。点选时间不超过 0.50 秒的最新一张。',`
    <div class="frame-choices">${[.38,.46,.51].map((t,i)=>`<button data-pick="${i}">${frame(t)}<b>${t.toFixed(2)} s</b></button>`).join('')}</div>
    <div class="feedback" role="status">判断时只看时钟。离得最近的那张，可能还没到。</div>`);
}
function bindCausal(){
  const root=$('#causal');
  listen(root,'click',e=>{
    const el=e.target.closest('[data-pick]');
    if(!el)return;
    const i=+el.dataset.pick;
    $$('button',root).forEach(b=>{b.className='';b.setAttribute('aria-pressed',b===el);});
    el.className=i===1?'sel-good':'sel-retry';
    $('.feedback',root).textContent=['0.38 秒这张可以用，但 0.46 秒还来了一张更新的。','对。0.46 秒是截止时刻之前的最后一帧。0.51 秒虽然只差 0.01 秒，在 0.50 秒还属于未来。','0.51 秒距离最近，却还要再过 0.01 秒才会出现。请只从已经到达的帧中选。'][i];
  });
}
function activityTasks(){
  return experiment('tasks','同一台相机，换个问题','切换问题，看它需要哪些证据。',`
    ${options([['now','实时问答'],['past','历史追溯'],['alert','主动提醒']],'now','任务类型')}
    <div data-view></div>`,'看图理解');
}
function bindTasks(){
  const root=$('#tasks');
  const tasks={
    now:['现在气球在峰顶哪一侧？',[10],'第 10 秒，吊篮中心在山顶右侧。问题给出了回答时刻，重点是读对眼前的位置。'],
    past:['它一开始在哪一侧？',[1,10],'要从早先的画面找出「左侧」。只保留第 10 秒就失去了直接证据。'],
    alert:['飞过最高峰的时候提醒我。',[6,7,8],'之前连续等待，第一次检查到越线才开口。这里连什么时候回答，也要由系统决定。']
  };
  function draw(key){
    const [q,times,text]=tasks[key];
    $('[data-view]',root).innerHTML=`<h4>${q}</h4><div class="frame-list" style="--frames:${times.length}">${times.map(t=>frame(t,t+' s',true)).join('')}</div><p class="feedback">${text}</p>`;
  }
  bindOptions($('.segments',root),draw);draw('now');
}
function activityPatches(){
  return experiment('patches','从像素到一个视觉位置','点画面中的小格，看看不同区域的平均颜色。色卡上的三个数是所选区域的像素均值，用它们练习读向量。',`
    <div class="patch-grid"><div class="patch-art"><img src="${assetURL(`assets/chapter-2.webp`)}" width="1024" height="504" alt="山间橙色木屋与湖水">
      <div class="hit-grid">${Array.from({length:32},(_,i)=>`<button data-patch="${i}" aria-label="第 ${Math.floor(i/8)+1} 行，第 ${i%8+1} 列"></button>`).join('')}</div></div>
      <div class="patch-detail" aria-live="polite"></div></div>
    <p class="caption">教学简化 · 这里每格用 RGB 均值表示。实际视觉编码器学到的是高维特征，网格大小和三个颜色通道都只是为了看清步骤。</p>`);
}
function bindPatches(){
  const root=$('#patches');
  const picture=$('img',root);
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  let active=22;
  function draw(i){
    active=i;
    $$('[data-patch]',root).forEach((el,k)=>el.setAttribute('aria-pressed',k===i));
    const row=Math.floor(i/8),col=i%8;
    if(!picture.naturalWidth) return;
    const w=picture.naturalWidth/8,h=picture.naturalHeight/4;
    canvas.width=w;canvas.height=h;
    ctx.drawImage(picture,col*w,row*h,w,h,0,0,w,h);
    // File URLs can isolate local images. The precomputed values come from this same WebP.
    let rgb;
    try {
      const data=ctx.getImageData(0,0,w,h).data;
      rgb=[0,1,2].map(k=>{
        let sum=0;
        for(let j=k;j<data.length;j+=4)sum+=data[j];
        return Math.round(sum/(w*h));
      });
    } catch { rgb=patchValues[i]; }
    $('.patch-detail',root).innerHTML=`<div class="patch-selected"><i style="background:rgb(${rgb.join(',')})"></i>第 ${row+1} 行 · 第 ${col+1} 列</div>
      <div class="rgb">[${rgb.join(', ')}]</div>${rgb.map((v,k)=>`<span class="rgb-row">${['R','G','B'][k]}<i style="width:${v/255*84}%;background:${['#d95c46','#218c7e','#2971d2'][k]}"></i></span>`).join('')}`;
  }
  listen(root,'click',e=>{const el=e.target.closest('[data-patch]');if(el)draw(+el.dataset.patch);});
  if(!picture.complete)listen(picture,'load',()=>draw(active),{once:true});
  draw(active);
}
function activityAttention(){
  return experiment('attention','同一组缓存，换一次提问','选择问题，再改变一处匹配分数。观察所有位置的权重如何重新分配。',`
    ${options([['roof','木屋是什么颜色？'],['snow','山顶有雪吗？'],['water','湖面在哪里？']],'roof','提问')}
    <div class="attention-picture"><img src="${assetURL(`assets/chapter-2.webp`)}" width="1024" height="504" alt="房屋、山峰和湖面"><span class="attention-pin p0">屋顶</span><span class="attention-pin p1">山峰</span><span class="attention-pin p2">湖面</span></div>
    <div data-weights></div>
    <label class="range-label">屋顶匹配分数 <output></output></label>${range('key','屋顶匹配分数',-2,5,3,.1)}
    <div class="readout-weights" aria-live="polite"></div>
    <p class="caption">三组示意分数经过真实的 softmax 计算。它们用来说明注意力机制，并非模型内部实测的注意力图。</p>`);
}
function softmax(scores){
  const largest=Math.max(...scores);
  const values=scores.map(x=>Math.exp(x-largest));
  const total=values.reduce((a,b)=>a+b,0);
  return values.map(v=>v/total);
}
function bindAttention(){
  const root=$('#attention'), input=$('input',root);
  let scores;
  function draw(){
    const weights=softmax(scores);
    $('output',root).textContent=scores[0].toFixed(1);
    $('[data-weights]',root).innerHTML=chartBars(weights.map((v,i)=>[['屋顶','山峰','湖面'][i]+` · ${scores[i].toFixed(1)}`,v*100,v===Math.max(...weights)]),100,'%',1);
    const features=[2,9,4];
    const mixed=features.reduce((sum,v,i)=>sum+v*weights[i],0);
    const max=weights.indexOf(Math.max(...weights));
    const expanded=$('.readout-weights details',root)?.open;
    $('.readout-weights',root).innerHTML=`<div class="feedback">这次读取中，<b>${['屋顶','山峰','湖面'][max]}占 ${(weights[max]*100).toFixed(1)}%</b>。它表示从哪里取信息。仅凭这个权重，还不知道山顶有没有雪。<details class="calc" ${expanded?'open':''}><summary>看看取回的数值</summary><p>假设屋顶、山峰和湖面的 Value 分别简化成 2、9、4。把它们乘上对应权重再相加，得到这次读取的一个数。</p><p class="weighted-sum">${features.map((v,i)=>weights[i].toFixed(3)+' × '+v).join(' + ')} ≈ ${mixed.toFixed(2)}</p></details></div>`;
    $$('.attention-pin',root).forEach((el,i)=>el.style.boxShadow=`0 0 0 ${Math.round(weights[i]*21)}px #ffcf5fa8`);
  }
  function set(key){
    scores={roof:[3,1,.4],snow:[0,3.2,1],water:[-.7,1.1,3.4]}[key];
    syncRange(input,scores[0]);draw();
  }
  bindOptions($('.segments',root),set);
  slider(input,v=>{scores[0]=v;draw();});set('roof');
}
function activityCounts(){
  return experiment('counts','六条记录，数一数方向','预测空格「气球在 ___ 」。逐步加入线索，浅色的行会被排除。',`
    ${options([['none','只看前缀'],['red','再看颜色'],['both','再看后面的词']],'none','条件')}
    <div class="count-view"></div><div class="feedback" role="status"></div>`);
}
function bindCounts(){
  const root=$('#counts');
  const rows=[['红','左侧','上升'],['红','左侧','上升'],['红','右侧','下降'],['蓝','右侧','上升'],['蓝','左侧','下降'],['蓝','右侧','下降']];
  function draw(key){
    const match=([color,,action])=>(key==='none'||color==='红')&&(key!=='both'||action==='上升');
    const data=rows.filter(match);
    const num=data.filter(r=>r[1]==='左侧').length;
    $('.count-view',root).innerHTML=`<p class="count-question">${key==='none'?'': '红色'}气球在 <b>空格</b> ${key==='both'?'上升':''}</p><div class="sentence-set">${rows.map(([c,d,a],i)=>`<span class="${match(rows[i])?'':'excluded'}"><i>${i+1}</i>${c}色气球在<b>${d}</b>${a}</span>`).join('')}</div>${chartBars([['左侧',num*100/data.length,true],['右侧',(data.length-num)*100/data.length]],100,'%',1)}`;
    $('.feedback',root).textContent=`还剩 ${data.length} 条，其中 ${num} 条是「左侧」。这张表给出的概率是 ${num}/${data.length}。${key==='both'?'右边的「上升」改变了答案。这里只是六条记录中的规律，换一张表，结果会变。':'换一条可用线索再算一次。'}`;
  }
  bindOptions($('.segments',root),draw);draw('none');
}
function activityNoise(){
  return experiment('noise','答案全空，第一轮从哪里来？','先把句子全部遮住，保留图片和问题。试着换一帧，再看小模型会先填什么。',`
    ${options([['left','第 3 秒'],['right','第 10 秒']],'left','画面条件')}
    <div class="noise-scene"><div data-condition></div><div><strong>气球在山顶哪一侧？</strong><p>训练表里符合线索的记录</p><b data-size></b></div></div>
    <div data-noise></div><div class="range-label">这次实际遮住的格数<output></output></div>${range('noise','遮住的格数',0,8,4)}
    <div class="actions"><button class="btn primary" data-reveal>${icon('StepForward',17)}去噪一轮</button><button class="btn soft" data-mask>全部遮住</button><button class="btn quiet" data-shuffle>${icon('RefreshCw',16)}随机遮 4 格</button></div>
    <p class="feedback" role="status"></p>
    <details class="calc"><summary>逐条查阅小模型的训练表</summary><div data-bank></div></details>
    <p class="caption">浏览器现场计数。用事先标好的左右位置代替视觉编码，八格代表八个词组，每轮取把握最大的两格。这里的填词规则为方便手算而设，第 4 章再切换成论文的规则。</p>`,'计数实验');
}
function noiseRecords(side){
  const base=['橙色','气球','在','山顶',side==='left'?'左侧':'右侧','缓缓','向右','飘动'];
  const variations=[{}, {0:'橘红色'}, {2:'于',3:'山峰'}, {3:'山峰',5:'慢慢'}, {5:'慢慢',6:'往右'}, {6:'往右',7:'飞行'}];
  return variations.map(changes=>base.map((word,index)=>changes[index]||word));
}
function bindNoise(){
  const root=$('#noise'),input=$('input',root);
  const bank=['left','right'].flatMap(side=>noiseRecords(side).map(words=>({side,words})));
  let side='left',order=[3,5,0,7,2,6,1,4],tokens=[];
  const agrees=row=>row.side===side && tokens.every((w,i)=>w===null||row.words[i]===w);
  function predict(){
    const available=bank.filter(agrees);
    const ranked=[4,1,6,0,2,3,5,7].filter(i=>tokens[i]===null).map(i=>{
      const counter=new Map();
      for(const row of available)counter.set(row.words[i],(counter.get(row.words[i])||0)+1);
      const [word,count]=Array.from(counter.entries()).sort((a,b)=>b[1]-a[1])[0];
      return {i,word,count,total:available.length};
    }).sort((a,b)=>b.count-a.count);
    return {available,ranked};
  }
  function draw(last=[]){
    const {available,ranked}=predict(),n=ranked.length;
    syncRange(input,n);
    $('[data-condition]',root).innerHTML=frame(side==='left'?3:10,side==='left'?'3 s':'10 s',true);
    $('[data-size]',root).textContent=`${available.length} / ${bank.length} 条`;
    $('[data-noise]',root).innerHTML=blockTokens(tokens,ranked.map(item=>item.i),'eight');
    $('output',root).textContent=`${n} / 8`;
    $('[data-reveal]',root).disabled=n===0;
    const report=last.length?`<b>刚填入${last.map(v=>`「${v.word}」`).join('和')}。</b> `:'';
    const next=ranked[0];
    $('.feedback',root).innerHTML=report+(next?`${n===8?'答案虽然全空，画面仍给了方向。':''}第 ${next.i+1} 格，有 ${next.count} 条写「${next.word}」，共 ${next.total} 条。按频数估计，概率为 <b>${(next.count/next.total*100).toFixed(1)}%</b>。${n>1?'下一轮同时填两格。':'还差最后一格。'}`:'八个位置都确定了。换一张图从全空开始，检查哪些词跟着变了。');
    $('[data-bank]',root).innerHTML=`<p class="caption">每帧各配六句。先筛选画面，再排除与已填词冲突的行。在剩下的行里，每一列单独数票。遇到同票按固定顺序选择。</p><div class="mini-corpus">${bank.map(row=>`<div class="${agrees(row)?'included':''}"><small>${row.side==='left'?'3 秒':'10 秒'}</small><span>${row.words.join('')}</span></div>`).join('')}</div>`;
  }
  function mask(n){
    const obscured=order.slice(0,n);
    tokens=noiseRecords(side)[0].map((w,i)=>obscured.includes(i)?null:w);
    draw();
  }
  bindOptions($('.segments',root),key=>{side=key;mask(8);});
  slider(input,mask);
  listen($('[data-mask]',root),'click',()=>mask(8));
  listen($('[data-reveal]',root),'click',()=>{
    const chosen=predict().ranked.slice(0,2);
    chosen.forEach(({i,word})=>{tokens[i]=word;});
    draw(chosen);
  });
  listen($('[data-shuffle]',root),'click',()=>{
    const prev=order.slice(0,4);
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];
    }
    if(prev.every(i=>order.slice(0,4).includes(i)))order.unshift(order.pop());
    mask(4);
  });
  mask(4);
}
function activityCoupling(){
  return experiment('coupling','四种组合里，哪两种见过？','试着先确定一个颜色，再看方向的可能性。',`
    ${options([['independent','各猜各的'],['red','先确定红球'],['blue','先确定蓝球']],'independent','填空条件')}
    <div class="joint-grid"></div><div class="feedback"></div>`);
}
function bindCoupling(){
  const root=$('#coupling');
  function draw(key){
    const values={independent:[25,25,25,25],red:[100,0,0,0],blue:[0,0,0,100]}[key];
    $('.joint-grid',root).innerHTML=values.map((v,i)=>`<div class="${!v?'absent':i===0||i===3?'valid':'invalid'}"><i class="dot-${i<2?'red':'blue'}"></i>${i<2?'红':'蓝'}球向${i%2?'右':'左'}<b>${v}%</b><small>${i===0||i===3?'见过':'没见过'}</small></div>`).join('');
    $('.feedback',root).textContent=key==='independent'?'两次独立猜测各有一半机会。四个组合各占 25%，加起来有 50% 的概率拼出没见过的组合。':'一旦颜色确定，这份两句语料里的方向就唯一了。分轮预测让后一次猜测可以利用先前的选择。';
  }
  bindOptions($('.segments',root),draw);draw('independent');
}

const patchValues = [[85,119,123],[142,190,189],[113,187,198],[101,181,197],[94,176,197],[120,182,195],[117,183,197],[153,168,155],[118,131,101],[121,150,142],[161,185,172],[134,182,194],[124,178,194],[74,126,140],[134,118,94],[81,89,75],[126,124,95],[61,127,126],[86,154,158],[62,144,151],[91,136,123],[127,123,69],[179,154,79],[162,151,72],[127,144,107],[103,181,168],[62,146,145],[100,140,98],[150,146,80],[155,147,73],[147,130,59],[121,108,54]];

function choosePositions(scores, threshold=.5){
  const pending=scores.map((score,i)=>({i,score})).filter(({score})=>score!==null);
  if(!pending.length)return [];
  const above=pending.filter(({score})=>score>threshold);
  if(above.length)return above.map(el=>el.i);
  return [pending.reduce((best,el)=>el.score>best.score?el:best).i];
}
const tokenPlan={
  standard:{words:['气球','已经','越过','山顶'],scores:[[.92,.50,.47,.72],[null,.46,.43,null],[null,null,.86,null]]},
  easy:{words:['气球','已经','越过','山顶'],scores:[[.95,.93,.91,.84]]},
  hard:{words:['气球','已经','越过','山顶'],scores:[[.41,.22,.35,.31],[null,.33,.45,.42],[null,.37,null,.39],[null,.44,null,null]]}
};
function activityDecode(){
  return experiment('decoder','这一轮先填哪几格？','同时点选所有该确定的位置，再按「确认选择」。注意恰好 0.50 的那一格。',`
    ${options([['standard','有高有低'],['easy','都很确定'],['hard','都没过线']],'standard','示意分数')}
    <div class="decode-info"></div><div class="decode-input"></div><div class="decode-cells"></div>
    <div class="actions"><button class="btn primary" data-confirm>确认选择</button><button class="btn soft" data-auto>演示这一轮</button><button class="btn quiet" data-rerun>${icon('RotateCcw',16)}从头开始</button></div>
    <div class="feedback" role="status"></div><div class="decode-history"></div>
    <p class="caption">教学模拟 · 词组和每轮分数为预设数据，采用附录式 S1 的实际接受规则。蓝底表示已确定。</p>`);
}
function bindDecode(){
  const root=$('#decoder');
  const feedback=$('.feedback',root),confirm=$('[data-confirm]',root);
  let mode='standard',step=0,picks=[],history=[];
  function draw(message='请挑选目前概率超过 0.50 的位置。'){
    const plan=tokenPlan[mode],scores=plan.scores[step];
    $('.decode-info',root).innerHTML=`<b>${scores?`第 ${step+1} 轮`:'整块已填好'}</b><span>已确定 ${scores?scores.filter(s=>s===null).length:4} / 4</span>`;
    $('.decode-input',root).innerHTML=scores?`<div class="caption">本轮输入 · [M] 是模型还不知道的词</div>${blockTokens(plan.words,scores.map((s,i)=>s===null?-1:i))}<div class="decode-arrow">${icon('ArrowDownToLine',16)} 所有空位并行打分，下面是候选词</div>`:'';
    $('.decode-cells',root).innerHTML=plan.words.map((word,i)=>{
      const fixed=!scores||scores[i]===null;
      return `<button ${fixed?'disabled':''} data-position="${i}" aria-pressed="${picks.includes(i)}" class="${fixed?'fixed':''}"><small>位置 ${i+1}</small><b>${word}</b><span>${fixed?'已确定':scores[i].toFixed(2)}</span></button>`;
    }).join('');
    confirm.disabled=!scores;
    $('[data-auto]',root).disabled=!scores;
    feedback.innerHTML=message;
    $('.decode-history',root).innerHTML=history.length?`<p class="caption">回看每一轮 · 只有确定的词会留在下一轮</p>${history.map((mask,i)=>{
      const values=plan.scores[i],accepted=choosePositions(values);
      const why=values.some(v=>v>.5)?'超过 0.50':'保底取最高';
      return `<div><small>第 ${i+1} 轮</small>${blockTokens(plan.words,mask)}<small class="reason">${why} · ${accepted.map(j=>plan.words[j]+' '+values[j].toFixed(2)).join('，')}</small></div>`;
    }).join('')}` : '';

  }
  function reset(key){mode=key;step=0;picks=[];history=[];draw(mode==='hard'?'没有位置超过 0.50。试试保底规则。':undefined);}
  function advance(auto){
    const scores=tokenPlan[mode].scores[step];
    if(!scores)return;
    const accepted=choosePositions(scores);
    const fallback=!scores.some(s=>s>.5);
    if(!auto&&(picks.length!==accepted.length||picks.some(i=>!accepted.includes(i)))){
      feedback.textContent=fallback?'这轮没有格子超过 0.50。只选剩下的格子中概率最高的那一个。':picks.some(i=>scores[i]===.5)?'0.50 恰好等于阈值。这里有其他格子超过阈值，因此先让这一格保持空白。':'把所有严格大于 0.50 的位置都选上。一起预测的格子不必同时确定。';
      return;
    }
    const remain=scores.map((s,i)=>s===null||accepted.includes(i)?-1:i).filter(i=>i>=0);
    history.push(remain);
    const cause=fallback?'没有位置超过阈值，按保底规则选了最高的一格。':'通过阈值的位置同时确定。';
    step++;picks=[];
    draw(`${auto?'本轮':'选对了，'}确定位置 ${accepted.map(i=>i+1).join('、')}。${cause} ${remain.length?'看看新线索怎样影响剩余空位的分数。':`一共去噪 ${step} 轮，再做一次干净前向才能提交。`}`);
  }
  bindOptions($('.segments',root),reset);
  listen($('.decode-cells',root),'click',e=>{
    const button=e.target.closest('button');
    if(!button||button.disabled)return;
    const i=+button.dataset.position;
    if(picks.includes(i))picks=picks.filter(j=>j!==i);else picks.push(i);
    button.setAttribute('aria-pressed',String(picks.includes(i)));
    feedback.textContent=picks.length?`已选位置 ${picks.map(i=>i+1).sort().join('、')}。可以再选，或点已选项取消。`:'请选择本轮需要确定的位置。';
  });
  listen(confirm,'click',()=>advance(false));
  listen($('[data-auto]',root),'click',()=>advance(true));
  listen($('[data-rerun]',root),'click',()=>reset(mode));draw();
}
function activityBlockSize(){
  return experiment('block-size','同样写 32 个位置','换一个块长，数一数能在中途换几次上下文。下方同时给出该块长在表 3 的实验分数。',`
    ${options([4,8,16,32].map(n=>[n,'B = '+n]),4,'块长度')}
    <div data-view></div><p class="caption">上方分组以固定 32 个有效位置、无提前结束为例。下方分数来自 StreamDLM-4B 训练 4,000 步后的块长消融。RT 与 PO 分别衡量实时问答和主动输出。</p>`,'对照实验');
}
function bindBlockSize(){
  const root=$('#block-size');
  const numbers={4:[73.84,31.20,57.16],8:[68.88,52,55.90],16:[72.28,35.2,56.95],32:[67.64,55.6,53.35]};
  function draw(n){
    const blocks=32/n;
    $('[data-view]',root).innerHTML=`<div class="chunking">${Array.from({length:blocks},()=>`<div>${'<i></i>'.repeat(n)}</div>`).join('')}</div>
      <p class="feedback">一共 <b>${blocks} 块</b>，中途有 <b>${blocks-1} 次</b>刷新机会。${blocks===1?'直到整块写完，新帧都要等。':'块内可以并行处理 '+n+' 个位置。'}</p>
      ${chartBars(numbers[n].map((v,i)=>[['实时 RT','主动 PO','OVBench'][i],v,v===Math.max(...Object.values(numbers).map(a=>a[i]))]),100,'%')}
      <p class="caption">蓝色标出在四种块长中得分最高的项。这里 B = 4 在 RT 和 OVBench 较高，B = 32 在 PO 较高。</p>`;
  }
  bindOptions($('.segments',root),draw);draw(4);
}

function activityGate(){
  return experiment('gate','试着推开这道门','先切换越线前后的观察，再拖动 ANSWER 分数。相同的网络只在两个候选动作中选一个。',`
    ${options([['before','第 7 秒'],['after','第 8 秒']],'before','检查时间')}
    <div class="gate-scene"><div data-picture></div><div class="gate-tokens"><div class="pseudo-code">&lt;wait&gt;　&lt;answer&gt;　[M]</div><div data-prob></div></div></div>
    <div class="range-label">ANSWER 原始分数<output></output></div>${range('answer','ANSWER 分数',-3,3,-1.3,.1)}
    <p class="feedback" role="status"></p><p class="caption">教学模拟 · 固定 WAIT 分数为 0.25。模型真实使用时由当前快照计算分数。这里用滑杆把内部变量露出来。</p>`);
}
function bindGate(){
  const root=$('#gate'),input=$('input',root);
  let after=false;
  function draw(v){
    $('output',root).textContent=v.toFixed(2);
    const p=softmax([.25,v]);
    $('[data-prob]',root).innerHTML=chartBars([['WAIT',p[0]*100,p[0]>p[1]],['ANSWER',p[1]*100,p[1]>p[0]]],100,'%',1);
    const speak=v>.25;
    $('.feedback',root).innerHTML=`<b>${speak?'ANSWER · 生成第一块':'WAIT · 继续观察'}</b>　${speak===after?speak?'新帧已包含越线证据，沿用这份快照开始填空。':'还在左侧，等下一次检查。':speak?'模型提前开口了。把一个动作的分数调高，并不能创造缺失的画面证据。':'已经越线却仍然等待，出现了漏报。'}`;
  }
  function change(key){
    after=key==='after';
    $('[data-picture]',root).innerHTML=frame(after?8:7,after?'8.0 s':'7.0 s',true);
    syncRange(input,after?2.1:-1.3);draw(+input.value);
  }
  bindOptions($('.segments',root),change);slider(input,draw);change('before');
}
function activityLeak(){
  return experiment('leak','门控能不能读到参考词？','对比前两种方案，它们只有可见性设置不同。再试试让门控单独先做决定。',`
    ${options([['read','同算 · 能看'],['block','同算 · 遮住'],['gate','先做门控']],'read','门控的可见性')}
    <div data-view></div>
    <p class="caption">表 S8 · StreamDLM-8B，训练 4,000 步，StreamingBench-PO 准确率。主实验训练至 18,700 步，最终的 65.60% 属于另一训练阶段。</p>`,'论文实测');
}
function bindLeak(){
  const root=$('#leak');
  function draw(key){
    const read=key==='read',alone=key==='gate';
    const txt={read:'门控能直接读到「越过」，这条捷径只在训练时存在。',block:'仍然同时计算两项，但门控被禁止读取参考答案。只改这处可见性，PO 从 17.60% 升到 38.40%。',gate:'只运行临时门控块。答案还没开始生成，训练和使用时看到的线索一致。'}[key];
    $('[data-view]',root).innerHTML=`<div class="leak-row"><span>门控</span><strong class="${read?'leaky':''}">${icon(read?'Eye':'EyeOff',19)}${read?'可见':alone?'尚未生成':'隔离'}</strong><div class="${read?'':'occluded'}">${alone?'当前回答':blockTokens(['气球','已经','越过','山顶'],[0,1,3])}</div></div>
      <p class="feedback">${txt}</p>${chartBars([['同算 · 能看',17.6,read],['同算 · 遮住',38.4,key==='block'],['先做门控',48.4,alone]],55,'%')}`;
  }
  bindOptions($('.segments',root),draw);draw('read');
}
function activityBalance(){
  return experiment('balance','一次 ANSWER 值多少？','保留 1 次 ANSWER，改变 WAIT 次数。比较每条决定一样重和每个类别一样重的结果。',`
    <div class="range-label">WAIT 次数<output></output></div>${range('wait','WAIT 次数',1,49,9)}
    <div data-view></div><p class="caption">这里的百分比表示控制损失中的权重。来自表 S8 的 8B 消融显示，训练 4,000 步时保留类别平衡的 PO 为 48.40%，取消后为 0.40%。</p>`);
}
function bindBalance(){
  const root=$('#balance');
  function draw(n){
    const split=(w,label)=>`<div class="weight-split"><div><b>${label}</b><span>ANSWER 占 ${(100*w).toFixed(1)}%</span></div><div><i style="width:${100*(1-w)}%"></i><i style="width:${100*w}%"></i></div></div>`;
    $('output',root).textContent=n;
    $('[data-view]',root).innerHTML=split(1/(n+1),'按次数')+split(.5,'按类别')+`<p class="feedback">蓝色是 WAIT，橙色是 ANSWER。类别平衡后，每次 WAIT 的权重为 1/${2*n}，唯一的 ANSWER 权重为 1/2。如果整场只有一个类别，就由该类拿到全部控制权重。</p>`;
  }
  slider($('input',root),draw);draw(9);
}

function activitySnapshot(){
  return experiment('snapshot','新帧何时进入回答？','用户在第 7 秒问气球在哪边。第一轮写完，画面更新到第 8 秒。切换刷新方式，看第二轮会读到哪一帧。',`
    ${options([['block','按块刷新'],['step','每轮刷新'],['utterance','整次冻结']],'block','刷新方案')}
    <div class="snapshot-pair"></div><div class="phase-track"></div>
    <div class="feedback" role="status"></div>${stepper('继续计算')}
    <p class="caption">把一次计算拉长到跨过一次画面更新，仅用于比较可见性。图中时钟是视频时间，计算步骤没有按真实耗时播放。</p>`);
}
function bindSnapshot(){
  const root=$('#snapshot');
  let mode='block',current=0;
  const phases=['取快照','去噪 1','去噪 2','提交','下一块'];
  function draw(step){
    current=step;
    const fresh=step>=2;
    const readNew=mode==='step'?fresh:mode==='block'&&step===4;
    $('.snapshot-pair',root).innerHTML=`<div><h4>观察历史 Hₒ</h4>${frame(fresh?8:7,fresh?'最新 · 8 s':'最新 · 7 s',true)}</div>
      <div><h4>${step===4?'第二块':'第一块'}可见的画面</h4>${frame(readNew?8:7,readNew?'读到 8 s':'读到 7 s',true)}</div>`;
    $('.phase-track',root).innerHTML=phases.map((name,i)=>`<button class="${i===step?'active':''}" data-phase="${i}" aria-pressed="${i===step}">${name}</button>`).join('');
    const messages=[
      '第一块开始。取出当前观察和此前已提交回答的快照。',
      '第一轮预测读的是 7 秒画面。部分词已经确定。',
      mode==='step'?'第二轮改读 8 秒画面。同一块里，先确定的词和后确定的词可能依据了不同的状态。':'新画面进了观察历史。当前块依然按 7 秒时的证据填空。',
      mode==='step'?'第一块在变化的条件下生成完毕。这个对照允许每轮更新，下面看看下一块。':'第一块完成。沿用 7 秒时的快照，重算并提交干净 KV。此刻可把这块发给用户。',
      mode==='utterance'?'第二块能读到第一块的文字，但画面仍停在 7 秒。要等这次发言结束后才更新。':'第二块读到 8 秒画面，也能读到第一块已经提交的文字。'
    ];
    $('.feedback',root).textContent=messages[step];
  }
  const update=bindSteps(root,4,draw,2,['第一轮去噪','让新帧到达','提交第一块','开始第二块']);
  bindOptions($('.segments',root),key=>{mode=key;draw(current);});
  listen($('.phase-track',root),'click',e=>{
    const button=e.target.closest('button');if(button)update(+button.dataset.phase);
  });
}
function activityClean(){
  return experiment('clean','最后一轮还缺什么？','比较最后一次预测和干净提交的输入。点按「再算一次」，看哪些状态可以写入回答历史。',`
    <div data-view></div>${stepper('再算一次')}`);
}
function bindClean(){
  const root=$('#clean');
  bindSteps(root,1,step=>{
    const words=['气球','正在','向右','飞'];
    $('[data-view]',root).innerHTML=`<div class="clean-input"><h4>${step?'干净前向':'末轮去噪'}的输入</h4>${blockTokens(words,step?[]:[2])}
      <svg class="kv-links ${step?'committed':''}" viewBox="0 0 400 32" role="img" aria-label="第三个输入可以影响全部位置的深层状态"><path d="M250 0 50 30 M250 0 150 30 M250 0 250 30 M250 0 350 30"/><circle cx="250" cy="3" r="3"/></svg>
      ${blockTokens(['KV₁','KV₂','KV₃','KV₄'].map(v=>v+(step?' ✓':' *')),[],step?'ready':'stale')}
      <h4>${step?'✓ 干净状态，可以写入历史':'* 受空格影响的状态，暂不写入'}</h4></div>
      <p class="feedback">${step?'第 3 格这次真的读到了「向右」。用原快照和填好的词再算一遍，无需重新选词。把这四个位置的干净 KV 一起写进 Hₐ，再把文字交给用户。':'模型预测第 3 格是「向右」，但用来算 KV 的输入还是 [M]。沿着线看，其他三个位置在更深一层也可能读过它。只换第 3 格的 KV，仍会留下空位的影响。'}</p>`;
  });
}

function activityMemory(){
  return experiment('memory','让视频多播几分钟','拖动播放时长。看前 80 秒的画面何时离开近期窗口，长期区何时需要压缩。',`
    <div class="range-label">已观看<output></output></div>${range('duration','已观看秒数',10,420,190,5)}
    <div data-view></div><p class="caption">预算取自表 S2。为便于手算，假定每秒新增 150 个视觉位置，旧片段按秒转移。实际数量与图像尺寸、合并和分段有关。图里显示的是容量需求示意。</p>`);
}
function bindMemory(){
  const root=$('#memory');
  function draw(t){
    const recent=Math.min(t,80),old=t-recent,amount=old*150,kept=Math.min(amount,12288);
    $('output',root).textContent=t+' 秒';
    const cap=(title,used)=>`<div class="memory-meter"><div>${title}<b>${used.toLocaleString('en-US')} / 12,288</b></div><div><i style="width:${100*used/12288}%"></i></div></div>`;
    $('[data-view]',root).innerHTML=`<div class="memory-film">${Array.from({length:8},(_,i)=>{
      const stamp=Math.round((i+1)*t/8);
      return `<div class="${stamp<=old?'archived':''}">${frame((i*3+1)%12)}<small>${stamp}s</small></div>`;
    }).join('')}</div>
    ${cap('近期 · '+recent+' 秒',recent*150)}${cap('长期 · '+old+' 秒',kept)}
    <p class="feedback">${old===0?'所有画面还在近期窗口中。再把视频拉长一点。':amount<=12288?`前 ${old} 秒离开了窗口。长期区能完整放下这 ${amount} 个位置。`:`前 ${old} 秒原需 ${amount.toLocaleString('en-US')} 个位置。现在至少要省下 ${(amount-kept).toLocaleString('en-US')} 个，才能装入长期区。`}</p>`;
  }
  slider($('input',root),draw);draw(190);
}

function activityOutlier(){
  return experiment('outlier','猜猜会留下哪个位置','把四个位置的特征简化成二维单位向量。点一个位置来保留它，检查到均值的平方距离。',`
    <div class="outlier-grid"></div><div class="feedback" role="status"></div>
    <div class="actions"><button class="btn quiet" data-swap>${icon('RefreshCw',16)}换一组向量</button></div>
    <p class="caption">二维输入是教学数据。每个小圆里的线段表示向量方向，橙色点表示四个向量的均值。平方距离为两个坐标差的平方之和。</p>`);
}
function bindOutlier(){
  const root=$('#outlier');
  let group=0;
  const all=[[[1,0],[.96,.28],[0,1],[.96,-.28]],[[.6,.8],[-.8,-.6],[.28,.96],[.8,.6]],[[0,1],[.28,.96],[-.28,.96],[.8,-.6]]];
  function draw(pick=-1){
    const data=all[group];
    const mean=[0,1].map(k=>data.reduce((sum,p)=>sum+p[k],0)/data.length);
    const distances=data.map(([x,y])=>(x-mean[0])**2+(y-mean[1])**2);
    const max=distances.indexOf(Math.max(...distances));
    $('.outlier-grid',root).innerHTML=data.map(([x,y],i)=>`<button data-vector="${i}" aria-pressed="${i===pick}" class="${pick!==-1&&i===max?'sel-good':pick===i?'sel-retry':''}">
      <b>位置 ${i+1}</b><svg viewBox="0 0 96 96" role="img" aria-label="向量 ${x}, ${y}">
      <circle cx="48" cy="48" r="39" stroke="#b8cadd" fill="#fff"/><path d="M9 48H87 M48 9V87" stroke="#dbe4ef"/>
      <line x1="48" y1="48" x2="${48+39*x}" y2="${48-39*y}" stroke="#205ec3" stroke-width="3"/>
      <circle cx="${48+39*x}" cy="${48-39*y}" r="4" fill="#1454d1"/>
      <line x1="${48+39*mean[0]}" y1="${48-39*mean[1]}" x2="${48+39*x}" y2="${48-39*y}" stroke="#b6532a" stroke-width="1.8" stroke-dasharray="3 2"/>
      <circle cx="${48+39*mean[0]}" cy="${48-39*mean[1]}" r="4" fill="#e06328"/></svg>
      <small>(${x}, ${y})</small>${pick>=0?`<strong>${distances[i].toFixed(3)}</strong>`:''}</button>`).join('');
    $('.feedback',root).innerHTML=`均值为 (${mean.map(v=>Number(v.toFixed(3))).join(', ')})。${pick<0?'猜猜哪条虚线最长？':(max===pick?'你选对了。':'再看看虚线的长度。')+`位置 ${max+1} 离均值最远，平方距离为 ${distances[max].toFixed(3)}。这一位置对应的各层 KV 会一起留下。`}`;
  }
  listen($('.outlier-grid',root),'click',e=>{
    const btn=e.target.closest('button');if(btn)draw(+btn.dataset.vector);
  });
  listen($('[data-swap]',root),'click',()=>{group=(group+1)%all.length;draw();});draw();
}
function activityWindow(){
  return experiment('window','留得更久，哪些题更容易？','切换任务。比较只用最近几秒与同时保留压缩历史的结果。',`
    ${options([['now','看清现在'],['past','回忆过去'],['future','主动响应 FAR'],['po','主动提醒 PO']],'past','评测任务')}
    <div data-view></div><p class="caption">表 2 · StreamDLM-8B。「现在」与 FAR 取自 OVO-Bench，「过去」用 OVBench 的 PM 类别内逐题统计，PO 来自 StreamingBench。各窗口仅保留指定时间内的画面。</p>`,'论文实测');
}
function bindWindow(){
  const root=$('#window');
  const values={now:[75,72.31,70.08,71.10],past:[62.58,64.16,68.42,69.06],future:[47.7,53.85,59.23,60.71],po:[58.4,65.2,65.6,65.6]};
  function draw(key){
    const nums=values[key];
    $('[data-view]',root).innerHTML=chartBars(nums.map((v,i)=>[['只留 4 秒','只留 16 秒','只留 80 秒','完整策略'][i],v,v===Math.max(...nums)]),100,'%')+
      `<p class="feedback">${{now:'只看近期的 4 秒窗口在当前感知上高出完整策略 3.90 个百分点。',past:'完整策略在回忆过去的题上比 4 秒窗口高 6.48 个百分点。69.06% 只算 PM 这类题。第 9 章的 65.99% 对 16 个子任务等权平均，涵盖整套 OVBench。',future:'主动响应 FAR 需要知道早先发生过什么。完整策略比 4 秒窗口高 13.01 个百分点。',po:'80 秒窗口和完整策略都得到 65.60%。即使加上了长期记忆，并非每项任务都会涨分。'}[key]}</p>`;
  }
  bindOptions($('.segments',root),draw);draw('past');
}

const packedColumns=['提问','帧 1','帧 2','答 1','门 1','门 2','噪 1','噪 2'];
const packedRows=[
  ['门 1',[0,1,4],'第 1 次检查时，只有问题和第 1 帧。门控读自己的临时输入。'],
  ['门 2',[0,1,2,5],'第 2 帧刚刚到达，第二次门控可以读它。第 1 次门控已经丢弃。'],
  ['噪 1',[0,1,2,6],'第一块沿用第二次门控的快照。自己能看见的是带空位的输入。'],
  ['噪 2',[0,1,2,3,7],'第一块干净参考已经写入。第二块能读它，还能读自己的带噪输入。']
];
function activityPack(){
  return experiment('packing','一份共享历史，四个读取请求','先检查第 1 次门控能否读到第 2 帧。点击任意格子，看看允许或禁止的原因。',`
    <div class="pack-key"><span><i></i>允许读取</span><span><i></i>不可见</span><span><i></i>读取自己</span></div>
    <div class="matrix"><span></span><strong>共享前缀 P</strong><strong>并排计算的请求</strong>
    <span>读者</span>${packedColumns.map(v=>`<span>${v}</span>`).join('')}
    ${packedRows.map(([title,allowed],i)=>`<b>${title}</b>${packedColumns.map((col,j)=>`<button data-cell="${i}-${j}" aria-label="${title} 读取 ${col}" class="${allowed.includes(j)?(j===i+4?'self':'yes'):'no'}">${icon(allowed.includes(j)?'Check':'X',16)}</button>`).join('')}`).join('')}</div>
    <div class="feedback" role="status"></div>
    <p class="caption">答 1 是第一个完整参考块的 KV，噪 1、噪 2 是两个带空位的训练输入。矩阵每格代表一组位置。一个检查时刻用一帧图标简写。</p>
    <details class="calc"><summary>一共省下多少份重复历史？</summary><p>按图中的组来数，四个查询分别需要 2、3、3、4 组历史。分别复制需要 12 组，去重后只要 4 组。这样节省了前缀存储和重复处理的开销。每个查询仍要读取自己的那部分。这个比例只属于小例子。</p></details>`);
}
function bindPack(){
  const root=$('#packing');
  function draw(i,j){
    const [who,allowed,description]=packedRows[i];
    const legal=allowed.includes(j);
    $$('.matrix button',root).forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.cell===i+'-'+j)));
    let reason=description;
    if(!legal){
      if(j===2)reason='第 2 帧尚未到达。虽然它后来也被放进共享前缀，第一次检查仍只能看到第 1 帧。';
      else if(j===3)reason=i===2?'这就是正在学习补全的答案。先存快照，再提交干净答案，才能避免抄到自己的目标。':'这次门控发生在第一块答案写入以前。没有任何当前参考词可供门控读取。';
      else reason='不同训练请求不能互相读。前面的门控查询不会留下 KV，后面的噪声块也不能把参考词送回去。';
    }
    $('.feedback',root).innerHTML=`<strong>${who} 读${packedColumns[j]} · ${legal?'可见':'禁止'}</strong><p>${reason}</p>`;
  }
  listen($('.matrix',root),'click',e=>{
    const btn=e.target.closest('[data-cell]');if(btn)draw(...btn.dataset.cell.split('-').map(Number));
  });
  draw(0,2);
}

function activityLoss(){
  return experiment('loss','手算一次训练损失','一条回答有四个有效位置，含结束符。遮盖率设为 0.5，这次正好遮住两个。拖动模型给正确词的概率。',`
    ${options([['both','门控和内容都有标注'],['text','只有内容标注']],'both','训练监督类型')}
    <div class="loss-words">${blockTokens(['气球','越过','山顶','EOS'],[1,2])}</div>
    <div class="range-label">正确词「越过」的概率<output></output></div>${range('prob','正确词越过的概率',.01,.99,.8,.01)}
    <div data-view></div>
    <p class="caption">固定另一个被遮词「山顶」的正确概率为 0.60，有门控标注时，控制损失设为 0.40。这里只示意一场会话和一条回答。实际计算跳过填充位置，按有效长度归一，再对各条答案取平均。</p>`);
}
function bindLoss(){
  const root=$('#loss');
  let both=true;
  function draw(p){
    const ce=-Math.log(p),other=-Math.log(.6),loss=(ce+other)/.5/4;
    $('output',root).textContent=p.toFixed(2);
    $('[data-view]',root).innerHTML=`<div class="eq-list">
      <p>两个空位的损失 <b>${ce.toFixed(3)} + ${other.toFixed(3)}</b></p>
      <p>除以遮盖率，再除以 4 <b>${loss.toFixed(3)}</b></p>
      <p>${both?'与控制损失等权平均':'只保留内容损失'} <b>${(both?(loss+.4)/2:loss).toFixed(3)}</b></p>
    </div><p class="feedback">${both?'两种标注都在，结果是（内容损失 + 0.40）÷ 2。':'训练会话里约 63.34% 只有内容标注。这里只有一项损失，无需再除以 2。'}模型越确信正确的词，−ln p 就越小。乘上 1/ρ 是为了补偿每个位置只有概率 ρ 被遮住、从而进入损失的事实。</p>`;
  }
  bindOptions($('.segments',root),key=>{both=key==='both';draw(+$('input',root).value);});
  slider($('input',root),draw);draw(.8);
}

function activityLatency(){
  return experiment('latency','8B 的 12 次请求，平均等多久？','切换提交请求前已经看过的视频长度。下方另外显示四种时长合并后的平均分解。',`
    ${options(['32','64','128','256'].map(n=>[n,n+' 秒']),'64','视频前缀时长')}
    <div data-view></div><div class="latency-chart"><i style="flex:.15"></i><i style="flex:67.79"></i><i style="flex:32.95"></i></div>
    <div class="small-legend"><span>排队 <b>0.15</b></span><span>处理输入 <b>67.79</b></span><span>到首段输出 <b>32.95 ms</b></span></div>
    <p class="caption">附录表 S6 · StreamDLM-8B，单张 A100-SXM4-80GB，2 FPS。固定复述同一段 115 个英文词，四种前缀时长各测三次。色条为全局均值，极短的排队阶段仅作标记。</p>`,'论文实测');
}
function bindLatency(){
  const root=$('#latency'),data={32:[72.51,26.42],64:[85.31,30.55],128:[115.95,28.65],256:[129.78,29.75]};
  function draw(n){
    const [ttft,delta]=data[n];
    $('[data-view]',root).innerHTML=`<div class="time-readouts two"><span>${n} 秒前缀 · 首次输出<b>${ttft.toFixed(2)} ms</b></span><span>此后平均块间隔<b>${delta.toFixed(2)} ms</b></span></div><h4>四种时长平均 · 100.89 ms</h4>`;
  }
  bindOptions($('.segments',root),draw);draw(64);
}
const benchmarks={
  strict:{
    title:'控制训练数据和缓存策略',
    names:['Qwen3-VL* 8B','StreamDLM 8B'],
    values:[[250.22,100.89],[50,139.11],[60.40,65.60],[36.10,36.14]],
    desc:'表 S5。两者使用相同流式训练数据池、相近门控和记忆策略。带星版本做过流式微调，解码经过优化。表 4 的原生 Qwen3-VL 8B 是 292.2 ms 和 13.3 tok/s。这里用带星版本的 50.00 tok/s 作分母。'
  },
  aura:{
    title:'比较两个已发表的 8B 系统',
    names:['AURA 8B','StreamDLM 8B'],
    values:[[141.9,100.9],[86.4,139.1],[36.4,65.6],[11.1,36.14]],
    desc:'表 1、4。各自采用原生实现。AURA 在表 4 的自回归基线中吞吐最高。'
  },
  scale:{
    title:'换一个 StreamDLM 模型大小',
    names:['StreamDLM 4B','StreamDLM 8B'],
    values:[[97.5,100.9],[194.4,139.1],[56.8,65.6],[35.35,36.14]],
    desc:'表 1、4。这里还改变了模型规模和微调方法。4B 的固定复述更快，8B 的两项主动响应分数更高。'
  }
};
function activityBench(){
  return experiment('compare','同一项结果，三种对照','切换比较对象。请留意正式训练过的 Qwen3-VL* 和原生 Qwen3-VL 的区别。',`
    ${options([['strict','匹配训练'],['aura','AURA 对照'],['scale','4B 与 8B']],'strict','对照组')}
    <div data-view></div>
    <p class="caption">时间与速度使用固定英文复述。PO 和 OVO-Timing 来自各自的主动响应评测。两组指标不能合成一个速度分数。</p>`,'论文实测');
}
function bindBench(){
  const root=$('#compare');
  function draw(key){
    const {title,names,values,desc}=benchmarks[key];
    const specs=[['首次输出 · 越短越好',' ms'],['生成吞吐 · 越高越好',' tok/s'],['StreamingBench-PO','%'],['OVO-Timing · 平均 F1','']];
    const [ttft,tps,po,timing]=values;
    const faster=tps[1]>tps[0];
    const speed=faster?tps[1]/tps[0]:tps[0]/tps[1];
    const delta=(ttft[1]/ttft[0]-1)*100;
    $('[data-view]',root).innerHTML=`<h4>${title}</h4><div class="bench-grid">${specs.map(([name,unit],i)=>`<section><h4>${name}</h4>${chartBars(values[i].map((v,j)=>[names[j],v,j===1]),Math.max(...values[i])*1.05,unit,i<2&&key!=='strict'?1:2)}</section>`).join('')}</div>
      <p class="feedback">${faster?names[1]+' 的生成吞吐是 '+names[0]+' 的':'StreamDLM 4B 的生成吞吐是 8B 的'} <b>${speed.toFixed(2)} 倍</b>。StreamDLM-8B 首次输出时间比${faster?'对照':' 4B '} ${delta<0?'少':'多'} ${Math.abs(delta).toFixed(1)}%，PO 高 ${(po[1]-po[0]).toFixed(2)} 个百分点，时机平均 F1 高 ${(timing[1]-timing[0]).toFixed(2)} 分。</p><p class="caption">${desc}</p>`;
  }
  const group=$('.segments',root);
  const key=location.hash.split('/')[3];
  const initial=Object.hasOwn(benchmarks,key)?key:'strict';
  bindOptions(group,choice=>{changeAnchor('#chapter/9/compare/'+choice);draw(choice);});
  selectOption(group,initial);draw(initial);
}
function activityScoring(){
  return experiment('scoring','同一个事件，自己打分','事件参考时刻为第 8 秒。点击秒数添加或取消提醒。假设每次都说出了目标文字。',`
    <div class="score-line">${Array.from({length:11},(_,i)=>`<button data-stamp="${i+2}" class="${i+2>=6&&i+2<=10?'within':''}" aria-label="第 ${i+2} 秒提醒">${i+2}</button>`).join('')}</div>
    <p class="caption">浅蓝为允许的 ±2 秒区间，深蓝为你的提醒。这里用单事件简化两种评分，真实 OVO-Timing 还要对三个任务的 F1 取均值。</p>
    <div data-view></div><div class="actions"><button class="btn quiet" data-clear>取消全部提醒</button><button class="btn soft" data-double>试试重复提醒</button></div>`);
}
function scoreAlerts(times,target){
  const sorted=[...times].sort((a,b)=>a-b);
  const within=t=>Math.abs(t-target)<=2;
  const tp=Number(sorted.some(within));
  const fp=sorted.length-tp,fn=1-tp;
  return {po:sorted.length>0&&within(sorted[0]),tp,fp,fn,f1:2*tp/(2*tp+fp+fn)};
}
function bindScoring(){
  const root=$('#scoring');
  let times=new Set([8,9]);
  function draw(){
    $$('[data-stamp]',root).forEach(btn=>btn.setAttribute('aria-pressed',times.has(+btn.dataset.stamp)));
    const {po,tp,fp,fn,f1}=scoreAlerts(times,8);
    $('[data-view]',root).innerHTML=`<div class="time-readouts two"><span>首次提醒 · PO 示例<b>${po?'命中':'未命中'}</b></span><span>全部提醒 · 单例 F1<b>${f1.toFixed(3)}</b></span></div>
      <div class="feedback">首次输出${times.size?`在第 ${Math.min(...times)} 秒`:'还没有出现'}。一个事件最多匹配一次。本例命中 ${tp} 次，多报 ${fp} 次，漏报 ${fn} 次。F1 = 2 × 命中 ÷（2 × 命中 + 多报 + 漏报）。</div>`;
  }
  listen(root,'click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-clear'))times.clear();
    if(b.hasAttribute('data-double'))times=new Set([8,9]);
    if(b.dataset.stamp){
      const t=+b.dataset.stamp;
      if(times.has(t))times.delete(t);else times.add(t);
    }
    draw();
  });
  draw();
}
