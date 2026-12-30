'use strict';
const lineage = [
  ['2015.03','扩散生成','shared','1503.03585','怎样从简单噪声得到有结构的样本？','Sohl-Dickstein 等人给出一套生成思路。用一系列随机步骤逐步破坏数据里的结构，再学习相反方向的概率转移，让随机的起点逐渐成为合理样本。','许多原样本都能变成相似的噪声。反向过程要学的是哪种还原更可能。',3],
  ['2017.06','Transformer','shared','1706.03762','怎样让一个位置按需读取其他位置？','把序列中的位置表示成向量，用查询和键的相似程度分配权重，再混合各位置的值。后来只要改变哪些位置彼此可见，既能实现从左往右写，也能实现一块内部互相读。','先有了选择性读取的办法。下一步决定拿它做什么练习。',2],
  ['2018.10','BERT','text','1810.04805','左边和右边能一起当线索吗？','遮住句子中的一部分，让模型利用两侧的词恢复原词。双向填空已经能训练有用的表示。要从全空的状态写出整段文字，还需要定义噪声如何增加、如何一步步撤掉。','这是填空直觉的前驱。掩码扩散后来把不同遮盖程度连成了一条生成路径。',3],
  ['2020.06','DDPM','shared','2006.11239','怎么让图像的去噪过程可训练？','用高斯扰动逐步淹没图像信号。训练时可直接采一个噪声水平，拿一张加噪图让网络预测加入的噪声。生成时从高斯噪声逐步采样。','文字是离散选项。沿用连续噪声，还是改用离散的状态转移？两条路都有人走。',3],
  ['2021.07','D3PM','text','2107.03006','离散的词，怎样加噪？','图像里可以给连续数值加上随机扰动。词是离散选项，可以直接随机改变状态。例如让词以一定概率变成 [MASK]，被遮住的位置在继续加噪时保持空白。','这样就能在文字上定义逐步破坏和反向恢复的过程。',3],
  ['2022.05','Diffusion-LM','text','2205.14217','离散的词能不能走连续去噪？','把词放进连续的向量空间，再学习从一串高斯向量逐步得到词向量，最后映射回文字。连续的中间状态让研究者能在生成过程里加入控制信号。','另一条路线直接让词在已知和被遮住之间转移。StreamDLM 使用后者。',3],
  ['2024.06','MDLM','text','2406.07524','怎样训练多种难度的填空？','从不同遮盖程度取样，让模型学习恢复被遮掉的位置。简化后的训练目标可以写成一组带权重的掩码语言模型损失。','从只漏一个词到几乎全空的题，都能放进训练过程。',3],
  ['2024.06','VideoLLM-online','video','2406.11816','摄像机还在拍，什么时候答？','视频被拆成持续到达的帧。训练让模型在合适的时间给出文字，在其他时刻继续读取视频。这样一来，沉默也成为需要学会的动作。','后来的流式系统同时面对三个问题，保留什么、何时回答、如何及时生成。',1],
  ['2024.08','Transfusion','shared','2408.11039','共享一个模型，需要共享同一种生成规则吗？','在同一套 Transformer 里，文字用下一个 token 预测，图像在连续空间做扩散训练。同一模型可以同时处理两种生成目标。','还可以再往前一步，把两边都变成离散单元，同时学习补回两种模态的缺口。',2],
  ['2025.02','LLaDA','text','2502.09992','掩码扩散能做成大语言模型吗？','预训练时随机遮住文本，反向生成时反复恢复空位。作者把这条路线扩展到 8B 参数，并进行了指令微调，展示了遵循指令和对话的可能。','接下来还有两个难题，回答多长，以及何时给出第一段。',3],
  ['2025.03','Block Diffusion','text','2503.09573','能先交出一小段吗？','把整条序列切分成块，每块内部按扩散方式恢复，块间仍按顺序生成。前面完成的块可以成为后续上下文，整段话也可以逐块延长。','块与块之间出现了清晰的时间边界，恰好可以接收新的视频观察。',4],
  ['2025.03','UniDisc','shared','2503.20853','如果图和文都能被挖空呢？','用共同的离散扩散框架训练图像和文字。把图像的一部分和图注里的词同时挖掉，生成时可以利用剩下的图文证据共同恢复缺口。','这条相邻路线研究图文联合生成。StreamDLM 把已经采到的视频当证据，把回答里的文字当待恢复的对象。',2],
  ['2025.05','LLaDA-V','shared','2505.16933','怎样让掩码语言模型看图回答？','把视觉编码器和连接模块接到扩散语言模型上，再用视觉指令做训练。图像提供条件，文字回答可以在双向上下文中恢复。','扩散解码可以用于视觉问答。若画面永远在变，固定输入的假设还需要调整。',2],
  ['2025.05','Fast-dLLM','text','2505.22618','能把有把握的位置一起定下来吗？','预测所有空位后，挑选高置信度位置并行接受，降低同时猜出相互冲突内容的风险。研究也分析了 KV 复用和速度之间的关系。','并行预测是一件事，接受几个结果是另一件事。第 4 章可以操作 StreamDLM 自己的接受规则。',4],
  ['2025.10','StreamingVLM','video','2510.09608','视频越来越长，缓存够用吗？','持续生成会积累大量视觉状态。StreamingVLM 保留开头的部分关键位置、较短的视觉窗口和较长的近期文字历史，控制每一步的上下文大小。','记多少与记什么需要同时设计。StreamDLM 还会挑选和合并移出窗口的视觉状态。',7],
  ['2025.11','Qwen3-VL','weights','2511.21631','从哪里获得现成的视觉和语言能力？','一个能接收图文和视频的自回归视觉语言模型。它提供了 BARD-VL 所继承的起始能力，也给后续研究提供了自回归对照。','这是后面权重路线的起点。',2],
  ['2026.01','VidLaDA','shared','2601.17868','如果视频已经给齐，回答能并行生成吗？','面向给定的视频输入，用双向建模和扩散语言解码加速理解任务。生成时已拿到待分析的视频片段。','连续流多了一个难点。去噪写到一半时，上下文会发生变化。',6],
  ['2026.03','STRIDE','video','2603.27593','把去噪用在开口时机上会怎样？','在滑动窗口内对激活决策的序列做去噪，把得到的触发信号交给冻结的下游模型，让它生成回答。','定位去噪对象很重要。STRIDE 对触发决定去噪，StreamDLM 用一次门控选择动作，再对回答分块去噪。',5],
  ['2026.04','AURA','video','2604.04184','一个模型能持续看、及时答，还主动提醒吗？','把持续视频理解、实时问答和主动协助放在流式系统里。它采用自回归生成，也是 StreamDLM 主文比较开口时机与生成速度的对象。','同为 8B 时，AURA 固定复述每秒生成 86.4 个 token。换成分块解码，瓶颈会怎么变？',9],
  ['2026.04','BARD-VL','weights','2604.16514','已有的自回归模型怎样学会按块填空？','BARD 从 Qwen3-VL 出发，逐步合并小块、扩大块长，并用较小块的扩散模型给后续阶段提供训练信号。这把原有的图文理解能力转到分块扩散解码上。','StreamDLM 直接用对应规模的 BARD-VL 初始化。论文默认选择四个位置一块。',4],
  ['2026.11','StreamDLM','weights','2611.38688v4','持续到来的帧，怎样和多轮填空同时工作？','先用当前快照判断 WAIT 或 ANSWER。若要开口，一块之内冻结证据，提交后再接入新帧。训练时让不同决定共享历史 KV，给每个决定保留各自的可见范围。','从查到证据到交出首段文字，现在可以在一个模拟里逐步执行。首版发布于 11 月 28 日，本讲义按 12 月 9 日的 v4 编写。',6]
];
const lanes={text:'扩散语言',video:'流式视频',shared:'共同基础与图文',weights:'权重来源'};
function historyGraphic(){
  const paths=[
    [['D3PM','如何破坏离散的词？'],['LLaDA','从全空写出回答'],['Block Diffusion','块内并行，块间依次生成']],
    [['VideoLLM-online','画面还在变，何时答？'],['StreamingVLM','怎样限制缓存大小？'],['AURA','持续观察，主动响应']]
  ];
  function node([name,question]){
    const [date,,lane,slug]=lineage.find(e=>e[1]===name);
    return `<a href="#lineage/${lane}/${slug}" data-lane="${lane}"><span class="route-date">${date}</span><span><strong>${name}</strong>${question}</span>${icon('ChevronRight',16)}</a>`;
  }
  return `<div class="history-map">
    <div class="branches">${paths.map(p=>`<div>${p.map(node).join('')}</div>`).join('')}</div>
    <svg viewBox="0 0 1000 60" preserveAspectRatio="none" aria-hidden="true" class="branch-lines"><path d="M245 0 C245 50 500 17 500 60" stroke="#416de2"/><path d="M755 0 C755 50 500 17 500 60" stroke="#d36629"/></svg>
    <a href="#lineage/weights/2611.38688v4" class="junction">
      <strong>StreamDLM</strong><span>先决定要不要说，再固定一块的证据。<br>写完这一块，接入新画面。</span>${icon('ChevronRight',19)}
    </a>
    <p class="caption">点选节点可阅读对应论文的思路。连线表示研究问题的延续，参数继承另见<a href="#lineage/weights">权重来源</a>。</p>
  </div>`;
}
function lineagePage(){
  return `<div class="wrap research-page">
    <div class="page-intro"><div class="eyebrow">${icon('Waypoints',20)}技术脉络</div><h1>两条路线，一段正在发生的视频</h1>
      <p>一边在问，文字能不能同时写好几个位置？另一边在问，画面还在变，模型何时该开口？把两件事放到一起，才会碰到 StreamDLM 要解决的难题。</p></div>
    <div class="fork">
      <button data-track="text"><img src="${assetURL(`assets/chapter-3.webp`)}" alt="纸飞机从碎片中浮现"><span><strong>扩散语言</strong>从填一个词，到并行填一块</span></button>
      <button data-track="video"><img src="${assetURL(`assets/chapter-1.webp`)}" alt="摄像机正在拍摄"><span><strong>流式视频</strong>从观看片段，到边看边决定</span></button>
    </div>
    ${historyGraphic()}
    <div class="reading-map" id="papers">
      <h2>沿着问题读论文</h2><p>共 ${lineage.length} 篇，按 arXiv 首次提交月份排列。选择一项，查看当时解决了什么，又留下了什么问题。</p>
      ${options([['all','全部'],['text','扩散语言'],['video','流式视频'],['shared','图文与基础'],['weights','权重来源']],'all','研究方向')}
      <div class="map-layout"><nav class="source-rail" aria-label="论文时间轴"></nav><article class="paper-story" aria-live="polite"></article></div>
    </div>
    <div class="lineage-bottom"><h2>哪些模型真的传递了权重？</h2>
      <p>概念可以并行发展。顺着预训练参数往回追，主线更短。点选下方三个阶段可以回到原论文。</p>
      <div class="weight-chain">${lineage.map((row,k)=>row[2]==='weights'?k:-1).filter(k=>k>=0).map((k,i)=>`<button data-weight="${k}"><span>${['自回归视觉语言','转换为块扩散','适配持续视频'][i]}</span><strong>${lineage[k][1]}</strong></button>`).join('<i></i>')}</div>
      <p class="caption">BARD-VL 从 Qwen3-VL 迁移能力，StreamDLM 从相应规模的 BARD-VL 初始化。${ref('S4.SS1','训练设置')}</p>
      <h2>听见「扩散」，先找被去噪的东西</h2>
      <div class="compare-table" role="region" aria-label="扩散目标对照"><table><thead><tr><th>工作</th><th>输入条件</th><th>要恢复的东西</th></tr></thead><tbody>
        <tr><th>Transfusion</th><td>交错图文</td><td>连续图像表示，文字逐词预测</td></tr>
        <tr><th>UniDisc</th><td>可见图文</td><td>文字和图像中的缺口</td></tr>
        <tr><th>VidLaDA</th><td>给定的视频</td><td>文字回答</td></tr>
        <tr><th>STRIDE</th><td>滑动视频窗口</td><td>是否触发的决策序列</td></tr>
        <tr><th>StreamDLM</th><td>持续更新的历史快照</td><td>门控通过后的回答块</td></tr>
      </tbody></table></div>
      <div class="actions"><a href="#chapter/1" class="btn primary">${icon('BookOpen',19)}从第 1 章开始</a><a class="btn soft" href="#lab">${icon('FlaskConical',18)}运行完整流程</a><a class="inline-link" href="#modalities">${icon('Image',18)}动手比较图文噪声</a></div>
    </div></div>`;
}
function bindLineage(requested,articleId){
  const rail=$('.source-rail'),story=$('.paper-story'),selector=$('.reading-map .segments');
  let filter='all',showing=[],active=0;
  function display(n,rememberChoice=true){
    active=n;
    const [date,title,lane,slug,question,insight,next,chapter]=lineage[n];
    $$('button',rail).forEach(el=>el.setAttribute('aria-pressed',+el.dataset.paper===n));
    const index=showing.indexOf(n);
    if(rememberChoice)changeAnchor('#lineage/'+filter+'/'+slug);
    story.innerHTML=`<div class="story-head"><small>${date}　${lanes[lane]}</small><span>${index+1} / ${showing.length}</span></div>
      <h3>${title}</h3><h4>${question}</h4><p>${insight}</p><p class="bridge">${next}</p>
      <div class="links">${ext('https://arxiv.org/abs/'+slug,'原始论文')}<a href="#chapter/${chapter}">${icon('BookOpen',16)}第 ${chapter} 章 · ${chapters[chapter-1].short}</a></div>
      <div class="story-switch"><button data-shift="-1" class="btn quiet" ${index===0?'disabled':''}>上一篇</button><button data-shift="1" class="btn soft" ${index===showing.length-1?'disabled':''}>下一篇</button></div>`;
    const button=$('[aria-pressed=true]',rail);
    if(button){
      const box=button.getBoundingClientRect(),container=rail.getBoundingClientRect();
      if(box.bottom>container.bottom||box.top<container.top)rail.scrollTop+=box.top-container.top-40;
      if(box.right>container.right||box.left<container.left)rail.scrollLeft+=box.left-container.left-14;
      if(rememberChoice&&story.getBoundingClientRect().top<$('#topbar').offsetHeight-45)scrollToElement($('#papers'));
    }
  }
  function renderRail(key,selection,rememberChoice=true){
    filter=key;
    const inLane=(_,i)=>key==='all'||lineage[i][2]===key||lineage[i][1]==='StreamDLM';
    showing=lineage.map((_,i)=>i).filter(inLane);
    rail.innerHTML=showing.map(i=>{
      const [date,title,lane]=lineage[i];
      return `<button data-paper="${i}" data-lane="${lane}"><small>${date}</small><b>${title}</b></button>`;
    }).join('');
    selectOption(selector,key);
    display(showing.includes(selection)?selection:showing[0],rememberChoice);
  }
  listen(rail,'click',e=>{const btn=e.target.closest('button');if(btn)display(+btn.dataset.paper);});
  listen(story,'click',e=>{const btn=e.target.closest('[data-shift]');if(btn)display(showing[showing.indexOf(active)+Number(btn.dataset.shift)]);});
  bindOptions(selector,key=>renderRail(key));
  $$('.fork button').forEach(btn=>listen(btn,'click',()=>{
    renderRail(btn.dataset.track);scrollToElement($('#papers'));
  }));
  $$('[data-weight]').forEach(btn=>listen(btn,'click',()=>{
    renderRail('weights',+btn.dataset.weight);scrollToElement($('#papers'));
  }));
  renderRail(Object.keys(lanes).includes(requested)?requested:filter,lineage.findIndex(row=>row[3]===articleId),false);
}

const glossary=[
  ['Network','神经网络','把多层可调整的计算连接起来，让输入逐步变成有用的表示或预测。','一个计算可以做左右亮度差。许多这样的计算接起来，就能表示更复杂的边缘和物体。可调整的数叫参数。',2,'patches','参数 权重 模型 neural network'],
  ['Training','训练','给出带有目标的示例，让模型做预测，用错误的大小调整参数，让下一次更可能猜中。','把「山顶」遮住。真实的词已知，可以比较预测和答案。只有正确词的概率变大，这一项损失才会降低。',3,'noise','学习 training 监督 数据'],
  ['Inference','推理','在使用阶段，让已经学好的模型根据当前输入做预测。','不知道原句，仍能看图、读问题，算出「左侧」「右侧」的候选概率。正常推理不更新训练好的参数。',3,'noise','生成 使用 预测 inference'],
  ['Query','查询向量','表示这一次要找什么，用它和各位置的 Key 比较。','问「山顶有雪吗」，当前查询需要山顶的线索。换成「窗户在哪里」，查询会变。',2,'attention','Q 查询向量 注意力'],
  ['Key','键向量','某个位置用来和 Query 匹配的特征。匹配分越高，分到的读取权重通常越大。','问「山顶有雪吗」，山峰区域的 Key 可以与当前查询高度匹配。缓存允许在下一问继续使用这些键。',2,'attention','K 匹配 注意力'],
  ['Value','值向量','从某位置取回的内容，最后要根据权重与其余位置的内容相加。','问「山顶有雪吗」，山峰位置的 Value 可能包含明亮区域的信息。权重描述从哪里取，内容描述取回了什么。',2,'attention','V 内容 注意力'],
  ['Causality','因果性','在时刻 t 做决定，只能使用已经到达的证据。','即使 0.51 秒比 0.46 秒更靠近 0.50 秒，后者才是 0.50 秒时能选的画面。',1,'causal','未来 可见'],
  ['FPS','视频采样率','每秒取多少帧画面。','默认 2 FPS 每隔半秒取一帧，两帧一起处理。主动任务每秒检查一次开口时机。',1,'sampling','时钟 采样 帧率 视频'],
  ['Token','词元与视觉单元','模型处理的一小份输入或输出。文字单元能是一个字、词或词的一部分，视觉单元可以对应一片画面的特征。','演示用四个词组做四个格子。实际分词器可能把同一句话切成其他长度。',2,'patches','分词 词元'],
  ['Vector','向量','把多个数按固定顺序排成一列，每个位置都对应一种可比较的信息。','一块颜色可以用三个通道描述。视觉模型则学出更高维的表示，承载更复杂的特征。',2,'patches','特征 编码器 嵌入 embedding'],
  ['VLM','视觉语言模型','能把视觉和文字信息放在一起处理的模型。','StreamDLM 的视觉编码器和合并器把帧变成特征，语言主干依据这些特征生成回答。',2,'patches','多模态 图文 视觉语言模型'],
  ['Attention','注意力','当前查询与各处 Key 做匹配，按相关权重汇总各处的 Value。','问山顶时，和积雪有关的位置可以获得更多权重。权重来自当前输入和学习到的参数。',2,'attention','query key value QKV Transformer'],
  ['KV','键值缓存','把已算过的 Key 与 Value 存起来，供后续位置读取。','观察历史存帧和问题的 KV，回答历史存已提交答案的 KV。两份缓存可以独立更新。',6,'snapshot','cache 缓存 key value 键值'],
  ['Softmax','分数转概率','给每项分数取指数，再除以这些指数的总和。','两个分数是 0 和 ln 3 时，得到 1/4 和 3/4。门控就是比较两个动作的概率。',5,'gate','logits 打分 概率'],
  ['Probability','条件概率','给定某些已知线索后，某个结果出现的可能性。','用六条记录去数符合条件的行，就能亲手计算一个小型条件概率表。',3,'counts','概率 条件 分布'],
  ['AR','自回归','根据已经给出的上下文和已生成内容，预测下一个位置。','分块扩散在不同块之间也有先后关系。每个块内部再用并行填空。',3,'counts','autoregressive'],
  ['DLM','扩散语言模型','通过多轮去噪生成语言的模型。掩码扩散是其中一种。','从一排空位出发，确定一部分 token，再用新线索预测剩余位置。',3,'noise','diffusion dlm dllm 掩码 加噪 去噪'],
  ['MASK','掩码','[MASK] 代表暂时看不见的词。注意力掩码则是一张决定哪些位置能互相读取的表。','门控块里最后一格是 [MASK]。在训练矩阵里，禁止偷看另一块需要用注意力掩码。',8,'packing','遮盖 空白 遮蔽'],
  ['Block','块','按组生成的一段连续 token。块内可以互相读取，后一块要等前一块提交。','B = 4 表示每一块先准备四个空位，和一次读取多少帧视频是不同参数。',4,'block-size','块长 分块 BDLM block diffusion'],
  ['Confidence','置信度','一个位置上，候选 token 被模型分配到的最高概率。','默认接受严格超过 0.5 的位置。若没有任何位置过线，则确定最高的一格。高置信度也可能猜错。',4,'decoder','阈值 确定 接受'],
  ['Gate','回答前门控','在填回答之前，先用当前快照和临时控制块选 WAIT 或 ANSWER。','选 WAIT 继续看。选 ANSWER 时，首个回答块复用刚才的快照。',5,'gate','等待 开口 pre-answer gating'],
  ['Leakage','信息泄漏','训练时给了模型真实使用时无法得到的线索。','门控一旦能看见本次未遮住的参考词，就可能从答案反推「该说话了」。',5,'leak','泄露 答案 捷径'],
  ['Snapshot','上下文快照','开始一个回答块时，固定它可访问的观察历史与回答历史。','新帧继续写进观察历史，当前块看不到它。下一块开始时刷新。',6,'snapshot','冻结 context Cb 上下文'],
  ['EOS','结束符','End of sequence，表示当前输出到这里结束的特殊 token。','一块填完后只保留到第一个结束符。持续提醒中，之后仍能为同一个问题再发言。',6,'clean','停止 终止'],
  ['Clean KV','干净提交','把确定的 token 在原快照上再算一遍，得到可供后续读取的块状态。','最后一次猜词的输入还含有空位，直接拿那次 KV 会保留与最终文字不符的状态。',6,'clean','clean forward commit 干净前向 写入'],
  ['Compression','视觉压缩','从旧片段挑选较少的位置，尽量在固定容量内保留视觉证据。','先按时间抽样，再在每个空间区间保留离局部均值最远的位置。长期区超限时再合并相似的相邻片段。',7,'outlier','预算 记忆 淘汰 合并'],
  ['Packing','共享上下文打包','把重复的历史只存一次，再用可见性规则让不同训练请求读取各自需要的部分。','后一轮能看到新帧，前一轮即使同时计算也看不到。',8,'packing','pack 共享 训练 前缀'],
  ['Loss','损失函数','衡量一次预测有多差的量。训练通过调整参数降低它。','正确 token 得到概率 p 时，交叉熵为 −ln p。控制损失和去噪损失分别归一化。',8,'loss','交叉熵 rho 梯度 归一化'],
  ['LoRA','低秩适配','微调时，让较小的可训练矩阵学习怎样调整原始权重。','8B 语言主干采用秩为 128 的适配器。4B 语言主干做全参数微调。',8,'loss','适配器 微调'],
  ['Ablation','消融实验','把系统里一个机制移除或改掉，再比较其余条件尽量一致的实验。','比较表 S8 的同算可见和同算屏蔽，可单独观察门控阅读答案的影响。',5,'leak','对照'],
  ['TTFT','首次输出延迟','提交请求到第一个非空输出的时间。','分块模型可以一次返回几个 token。这个数与事件出现到提醒送达的整段时间不同。',9,'latency','首字 首词 时延'],
  ['TPS','生成吞吐','在本文协议中，首批之后的实际输出 token 数除以首末输出之间的秒数。','首批之后 0.8 秒输出 80 个，速度是 100 token/s。',9,'compare','速度 tps 吞吐量'],
  ['PO','主动输出','StreamingBench 的一项任务。先看第一次非空输出是否在参考时刻的 ±2 秒内，再看是否包含目标文字。','正确提醒后又报了一次，PO 仍可能命中。对全部输出计分的时机指标会惩罚多报。',9,'scoring','计分 评测 基准'],
  ['F1','精确率和召回率的调和平均','可写成 2 × 命中 ÷（2 × 命中 + 多报 + 漏报）。','一个事件报两次，命中一次，多报一次，单例 F1 为 2/3。OVO-Timing 在三个任务上分别计算再平均。',9,'scoring','ovotiming ovo-timing 时机'],
  ['BARD-VL','预训练来源','把自回归视觉语言模型转换为块扩散模型的 BARD 工作产生的视觉语言主干。','StreamDLM-4B 和 8B 分别从对应规模的 BARD-VL 权重出发。',4,'block-size','qwen3-vl 初始化']
];
function definition(row,open=false){
  const [id,title,meaning,example,chapter,anchor]=row;
  return `<details class="definition" data-key="${id}" ${open?'open':''}><summary><b>${id}</b><span>${title}</span>${icon('ChevronDown',18)}</summary><div><p>${meaning}</p><p>${example}</p><a class="inline-link" href="#chapter/${chapter}/${anchor}">${icon('BookOpen',16)}到第 ${chapter} 章动手试</a></div></details>`;
}
function glossaryContents(){
  return `<div class="search-wrap">${icon('Search',21)}<input type="search" placeholder="搜索术语，例如「快照」或 KV" autocomplete="off" aria-label="搜索术语"></div><div class="term-total" role="status"></div><div class="term-list"></div>`;
}
function glossaryPage(){
  return `<div class="wrap glossary-page"><div class="page-intro"><div class="eyebrow">${icon('BookMarked',20)}随读随查</div><h1>术语表</h1><p>每个术语配一个小例子。点击条目，可以回到使用它的那一步。</p></div>${glossaryContents()}</div>`;
}
function bindGlossary(root,query=''){
  const input=$('input[type=search]',root);
  const list=$('.term-list',root);
  const clean=s=>s.toLowerCase().replace(/[\s-]+/g,'');
  function draw(){
    const key=clean(input.value);
    const rank=row=>{
      if(!key)return 0;
      const titles=row.slice(0,2).map(clean);
      if(titles.includes(key))return 0;
      if(row[6].split(/\s+/).map(clean).includes(key))return 1;
      if(titles.some(t=>t.includes(key)))return 2;
      if(clean(row[6]).includes(key))return 3;
      return clean(row[2]+' '+row[3]).includes(key)?4:5;
    };
    const found=glossary.filter(row=>rank(row)<5).sort((a,b)=>rank(a)-rank(b));
    $('.term-total',root).textContent=`${found.length} 个术语`;
    list.innerHTML=found.length?found.map((row,i)=>definition(row,!!key&&i===0)).join(''):`<div class="empty"><b>没有匹配的词条</b><p>换个更短的关键词，或试试「门控」「KV」「速度」。</p><button class="btn soft" data-clear>查看全部术语</button></div>`;
  }
  input.oninput=draw;
  list.onclick=e=>{if(e.target.closest('[data-clear]')){input.value='';draw();input.focus();}};
  try{input.value=decodeURIComponent(query||'');}catch{input.value='';}
  draw();
}
function showGlossary(){
  showDialog('查阅术语',glossaryContents(),'gloss-modal');bindGlossary(modal);$('input',modal).focus();
}
function showTerm(id){
  const entry=glossary.find(row=>row[0]===id);
  if(!entry){showGlossary();return;}
  showDialog(`${entry[0]} · ${entry[1]}`,`<p>${entry[2]}</p><p>${entry[3]}</p><div class="actions"><button class="btn primary" data-action="close">继续阅读</button><button class="btn soft" data-glossary>更多术语</button></div>`,'term-modal');
}
