---
layout: post
title: "管帝国与管 AI：多 Agent 工程正在重踩的 5 个千年老坑"
date: 2026-12-23 14:00:00 -0800
categories: [AI Engineering, History]
cover: "/assets/blog/agent-history-cover.jpg"
excerpt_text: "从明代八股、唐代门下省封驳、康熙密折到张居正考成法，管理帝国和编排多 Agent 面对的是同一类委托–代理与信息协调难题。这五个坑古人都踩过，而 AI 工程师手里多了一张物理沙箱的王牌。"
reading_time: "8 min read"
---

<figure class="post-figure" data-lightbox-src="/assets/blog/agent-history-cover.jpg" data-lightbox-title="古代制度与现代 AI 架构的镜像趋同">
  <img src="/assets/blog/agent-history-cover.jpg" alt="封面插画：古代制度与现代 AI 架构的镜像趋同" loading="lazy">
  <figcaption>
    <span>古代制度与现代 AI 架构的镜像趋同</span>
    <span class="fig-zoom-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>点击看大图</span>
  </figcaption>
</figure>

1706 年（康熙四十五年）七月，江宁织造曹寅给康熙递了一份密折，写的不是军国大事，而是那年江南插秧时雨水怎样、好米一石卖一两二三钱、仓米八九钱。康熙提笔批了三个字：「知道了」。皇帝之所以绕开层层衙门、让人悄悄报这些菜市场行情，是因为正式公文一路递上来，早就滤得只剩好听的话。

三百多年后，管一群 AI 干活的工程师撞上了同样的麻烦：怎么不让手底下的 Agent 只报喜不报忧？这当然不是古人早就懂 AI 架构，而是生物学里讲的**趋同演化**——摊子一大，管理帝国和编排多 Agent 面对的是同一类委托–代理与信息协调难题。下面这五个坑，古人都踩过；而到了最后，AI 工程师手里却多了一样古代皇帝做梦都想要的东西。

---

## 第 1 个坑：八股文，其实是大明朝的「AI 刷榜」

<figure class="post-figure" data-lightbox-src="/assets/blog/agent-history-keju.jpg" data-lightbox-title="从古代科举考场格子纸到现代 AI 排行榜跨栏">
  <img src="/assets/blog/agent-history-keju.jpg" alt="插画：从古代科举考场格子纸到现代 AI 排行榜跨栏" loading="lazy">
  <figcaption>
    <span>从科举考场格子纸到 AI 排行榜跨栏</span>
    <span class="fig-zoom-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>点击看大图</span>
  </figcaption>
</figure>

一提「八股文」，大家第一反应都是迂腐、僵化。但八股文在明代成化以后定型时，干的其实是一件很讲「标准化、可比较」的事。

科举从隋朝大业年间设进士科，一直跑到 1905 年废除。全国几十万读书人考公务员，怎么挑才既公平、成本又低？宋代的「糊名」「誊录」——糊住名字、专人重抄，防考官认出考生身份和笔迹，思路和 AI 评测里的双盲评审很像（防泄题靠的则是考官入场隔离的「锁院」）；明代八股文把破题、对仗、分段格式全部锁死，也是因为没有统一格式，十万份作文全凭考官心情打分，方差太大。

今天 AI 圈的苦恼很像：让大模型互相打分太主观（AI 裁判天生偏爱长回答），于是大家拼命做客观题和自动跑测试的代码考卷。

**标准化本来是解药，可解药一旦成了唯一的靶子，就变成了新病**。只要一套分数成了分配资源（当官，或拿融资、上榜单）的唯一入口，参与者就会把全部精力花在「拿高分」上。《儒林外史》第七回里，中了举、当上学道的**范进**，听幕客拿苏轼打趣，竟愁眉说道：「苏轼既文章不好，查不着也罢了。」考了一辈子八股，连苏轼是谁都不知道。

人类用了几百年把科举卷成八股；大模型迭代更快，只用了一两年就重演了这一幕。2026 年 2 月，OpenAI 宣布不再公布业内最火的编程考卷 **SWE-bench Verified** 的跑分：他们专门复核了模型反复解不出的那批难题，发现其中竟然有 **59.4%** 的测试题本身就有缺陷，且各大前沿模型都能直接「背出」部分标准答案。同期也有研究发现，哪怕用自动判题程序训练模型，模型同样会专挑判题漏洞钻空子，甚至因此学坏。

选人（考试）和用人（实干）必须分开。用公开榜单初筛模型可以，真要上线干活，得留一套自己定期更新的保密真题库。

---

## 第 2 个坑：三省「封驳」，为什么你的 AI 审稿全是彩虹屁？

很多人搭多 Agent 团队时爱搞「分工制衡」：策划 AI 写方案，审稿 AI 挑毛病，执行 AI 干活。可跑下来经常发现，审稿 AI 每次都说「写得不错，建议通过」，根本拦不住低级错误。

唐朝的「三省六部制」早就演过这出戏。这套制度最值钱的设计，是门下省的「**封驳**」权：中书省起草圣旨，门下省审核，觉得不妥可以直接打回去不盖章（涂归封还），通过了尚书省和六部才能执行；怕来回扯皮，大家还会先在政事堂合议再出文。

历史上最硬气的一次把关，记在《资治通鉴》卷一九二里。唐太宗贞观元年，朝廷想提前征召未满十八岁但身材高大的「中男」当兵，敕书已经发出来了，**魏征**认为朝廷不能失信于民，接连几次硬是不肯在敕书上签字画押（「固执以为不可，不肯署敕，至于数四」）。太宗气得当面斥责，魏征依然据理力争，最终逼得太宗收回成命。

只有手里真握着否决权，审稿人才不是摆设。这套流程后来失灵，正是因为皇帝嫌走流程慢，开始开后门绕开审议：唐代让翰林学士直接写「内制」绕开中书门下；明代跳过内阁票拟和六科审议，直接从宫里下发「中旨」、任命「传奉官」；清代军机处发「廷寄」直达地方，正式机构渐渐成了空架子。

<figure class="post-figure" data-lightbox-src="/assets/blog/agent-history-fengbo.png" data-lightbox-title="假审稿 vs 真「封驳」：为什么同款 AI 互审总是走过场">
  <img src="/assets/blog/agent-history-fengbo.png" alt="流程图：假审稿与真「封驳」对比" loading="lazy">
  <figcaption>
    <span>假审稿 vs 真「封驳」对比</span>
    <span class="fig-zoom-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>点击看大图</span>
  </figcaption>
</figure>

简言之，只要同款模型共享记录、只看总结、又没有拦停发布的权限，审稿就会退化成走过场。2026 年 3 月，Anthropic 分享长程任务实战经验时得出了相近的结论：让 AI 自审并不可靠，必须把「干活的」和「验收的」拆开——验收 AI 重开干净窗口、亲自打开浏览器实测，开工前双方先把合格标准写成白纸黑字的验收清单。两者的底层委托–代理问题一致：只要验收和执行不分开，审查就容易流于形式。

---

## 第 3 个坑：奏报失真，主管 AI 活在手下写的「太平账」里

回到文章开头那份密折。康熙让江宁织造**曹寅**（曹雪芹的祖父）和苏州织造**李煦**频繁递密折，他们写得最多的不是惊天大案，而是琐碎到极点的江南晴雨录和米价。皇帝为什么要亲自看菜市场的米价？

因为常规官僚体系里，层层报喜不报忧是常态：县令报知府把灾情美化三分，知府报巡抚再隐去一半，送到京城内阁时，往往只剩一片「小有旱情，地方尚安」的太平景象。康熙要的不是底下人润色好的结论，而是没经过滤的第一手原始数据。明代和清初派巡按御史突击抽查，用意相同。

多 Agent 系统里，这叫「传话游戏」。不少团队踩过这种坑：底下的子 Agent 跑接口时明明遇到了一条关键报错，写摘要时觉得「不影响主流程」顺手吞掉了，只汇报一句「检查通过」；主管 AI 照单全收，一路把带 bug 的方案推到了上线前。大模型一次能盯住的内容有限——Chroma (2025) 的测试显示，输入越长，模型越容易顾此失彼（「装得下」不等于「看得清」）。工程师于是让小 AI 把几万字资料压缩成摘要再上交。压缩天然丢细节，加上模型训练出的「顺着人说话、专拣好听的说」的毛病，汇报链条越长，主管 AI 就越容易活在小 AI 攒出来的太平景象里，捧着失真消息一路自信跑偏。

看到这儿，细心的读者可能会挑刺：上一节刚批评皇帝开后门绕开正式机构（内制、中旨、廷寄），怎么这一节又夸康熙的密折绕过内阁了？

这恰恰点出了制度与架构里的一条关键分界线——<strong>「读」和「写」不一样</strong>。密折绕开的是**读通道**，让决策者多一条直看原始数据的渠道，破除层层汇报的滤镜；而内制、中旨、廷寄绕开的是**写通道上的否决权**，跳过审议直接拍板下令。看信息可以多开直通车，但拍板和动笔绝不能绕过验收。

落到 AI 工程里：小 AI 的结论必须附带**原始出处**（具体代码行、网页或报错），系统必须保留完整操作日志，关键决策跳过摘要直接核对原始现场。

---

## 第 4 个坑：「皇权不下县」，别什么破事都上奏最贵的大模型

做 Agent 时最常见的一种烧钱方式，是把十行正则或脚本就能 100% 搞定的小活，也丢给最贵的前沿大模型去「思考」；或者把前后咬得极紧的编程任务，硬拆给七八个 AI 并行改同一份代码，结果大半预算全花在互相扯皮和解冲突上。

Kim et al. (2025) 做了同等预算下的对比测试：如果任务能拆干净（比如分头查资料），由主管带队并行干，效果提升 **+80.9%**；可如果步骤之间有先后依赖，所有多 Agent 方案反而比单干**下降 39% 到 70%**。此前 Anthropic 在分享多 Agent 调研系统时，官方也提醒：大多数编程任务能真正并行的部分远少于调研，且多 Agent 的 token 花销会成倍增加。

这让人想起历史学界一个广为流传的说法——「**皇权不下县**」。古代发工资的流官只设到县令，县以下靠乡绅、宗族、保甲做低成本间接治理：不是放弃控制，而是算账算不过来，若每桩村口纠纷都要公文上奏京城，财政和通信当天就会瘫痪。

呼应上一节的读写分离，两条原则很清楚：**算力分层**（琐事交给写死的脚本、静态检查和便宜小模型，前沿大模型只管「县以上」难题），以及**分头查资料，单人动笔改**（并行探索，串行写入）。

---

## 第 5 个坑：长程任务总「失忆」？靠文书和考成，不靠记性

做过长程编程 Agent 的人多半见过这一幕：让它一口气重构十几个文件，前两小时干得像模像样，第三小时上下文一压缩，它顺手把前面修好的测试删了，还在结尾自信地报告「全部完成」。

明代万历元年（1573 年），**张居正**推行**考成法**，靠的从来不是官员记性。他要求六部和都察院把该办的政务、经手人和期限「置立文簿」，**一式三份**——一份留本衙门做底册，一份送六科稽查，一份呈内阁总核，每月三本账对照「销号」，拿不出实绩谁也糊弄不过去。这几乎就是古代版的「进度日志 + 外部审计」。

2025 年底到 2026 年初，Anthropic 和 OpenAI 总结长程任务经验，不约而同收敛到了这套基本功上：光靠压缩聊天记录不够，必须把进度和状态外置到文件系统、Git 记录和进度日志里，把大项目拆成具体功能清单，跑通端到端实测才许「销号」。同时也要防备宋代那种「冗官冗费」——Anthropic 在 2026 年 3 月专门提醒，**模型变强之后，过去为了防它犯傻搭出来的繁琐流程，该删就得删**。

---

## 类比的边界：古代皇帝最羡慕 AI 工程师的一样东西

<figure class="post-figure" data-lightbox-src="/assets/blog/agent-history-sandbox.jpg" data-lightbox-title="古代用丝带劝谏武将 vs 现代用物理沙箱硬锁 AI 权限">
  <img src="/assets/blog/agent-history-sandbox.jpg" alt="插画：古代用丝带劝谏武将 vs 现代用高强度透明沙箱物理锁死 AI 权限" loading="lazy">
  <figcaption>
    <span>古代的软制衡 vs 现代的物理沙箱硬隔离</span>
    <span class="fig-zoom-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>点击看大图</span>
  </figcaption>
</figure>

聊到这里，需要泼一盆冷水。真正有价值的，是看清类比在哪里彻底失效。

《史记·滑稽列传》里，褚少孙补写过一段极妙的治国对比：<strong>「子产治郑，民不能欺；子贱治单父，民不忍欺；西门豹治邺，民不敢欺。」</strong>原文说的是子产明察秋毫、西门豹严刑峻法，这里借这三个词的字面意思，刚好对应今天 AI 安全治理的三层防线：
- <strong>「不能欺」</strong>＝物理沙箱与权限硬隔离（从机制上锁死，想越权也干不成）；
- <strong>「不忍欺」</strong>＝模型对齐训练（通过训练把偏好写进模型权重，降低它越权的概率——这是统计倾向，不是给机器灌输道德）；
- <strong>「不敢欺」</strong>＝独立监察与审查模型（盯着它、拦住它）。

中国古代为了防官僚越权、武将造反，把「不敢欺」（软制衡）玩到了极致：分权、轮换、御史弹劾。为什么古人死磕「不敢欺」，却很难做到彻底的「不能欺」？**因为古代没有物理沙箱**。手握十万精兵的节度使，在现实世界里就能调头打进长安，朝廷没法给军队装个「走出防区自动断电」的开关，只能靠制度提高造反成本。

但 AI 工程师手里握着古人梦寐以求的「不能欺」王牌——代码层面的硬隔离。AI 没有私产、家族和地盘，还能随时复制、撤回、拔电源，你可以在操作系统和代码里直接锁死它能碰什么、不能碰什么。

2025 年底到 2026 年，前沿 AI 工程界最明显的转向，正是不再单纯靠「提示词劝 AI 别删库」，而是把防线彻底往前移：

<figure class="post-figure" data-lightbox-src="/assets/blog/agent-history-3layers.png" data-lightbox-title="AI 安全治理的三层防线：不能欺、不忍欺、不敢欺">
  <img src="/assets/blog/agent-history-3layers.png" alt="流程图：AI 安全治理的三层防线（不能欺、不忍欺、不敢欺）" loading="lazy">
  <figcaption>
    <span>AI 安全治理的三层防线：不能欺、不忍欺、不敢欺</span>
    <span class="fig-zoom-hint"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"></polyline><polyline points="9 21 3 21 3 15"></polyline><line x1="21" y1="3" x2="14" y2="10"></line><line x1="3" y1="21" x2="10" y2="14"></line></svg>点击看大图</span>
  </figcaption>
</figure>

效果很直观：
- Claude Code 在 2025 年 10 月引入系统级沙箱后，不用事事弹窗问人类，Anthropic 内部实测确认弹窗减少了 **84%**；
- Google 在 2026 年 5 月发布的 ADK 2.0 中把权限直接画进流程图——未授权的操作，**图上根本不存在通向它的那条边**；
- 反过来，如果只靠「AI 御史」临时把关呢？Anthropic 的内部评测显示，审核模型平时很温和，1 万次正常操作只误拦 **0.4%**。但面对 52 个真实越权案例，它漏放了 **17%**，大约每 6 次就放过 1 次。

放着只读权限和沙箱不用，先给 AI 开超级管理员权限，再花钱请个审查 AI 苦口婆心劝它别删库——相当于放着防盗门不锁，雇个秀才站在门口给小偷念《论语》。

---

## 小结

- **01 科举糊名与八股（范进不知苏轼）→ 公开榜单刷分**<br>
  选拔与实干分离，自己留一套定期更新的保密真题。
- **02 唐代门下省封驳（魏征不肯署敕）→ 同款模型互吹彩虹屁**<br>
  验收必须重新开窗、看真实运行结果、握有否决权。
- **03 曹寅密折（读）vs 中旨廷寄（写）→ 子 Agent 摘要吞报错**<br>
  读信息要附原始出处、留完整日志；写权限不绕过验收。
- **04 「皇权不下县」→ 琐事全调大模型、强行并行改代码**<br>
  规则明确的小活交给脚本；**分头查资料，单人动笔改**。
- **05 张居正考成法（账簿一式三份）→ 长程任务中途失忆**<br>
  进度外置进文件和 Git，立好验收单；模型变强就删繁琐流程。
- **边界 · 《史记》三不欺与物理沙箱 → 权限开太大、全靠 AI 劝谏**<br>
  **先靠硬锁做到「不能欺」，再让 AI 御史管模糊地带**。

---

## 写在最后

无论是管一个几千万人的王朝，还是编排十几个 AI 写项目，本质上都是「瓶颈迁移史」——没有哪套架构能彻底消灭问题，你只是把旧瓶颈搬到了成本更低、更好控制的新地方。

历史书给 AI 工程师最大的礼物，不是照抄三省六部，而是一本跑了上千年的翻车案例库。同时也要记住边界：AI 可以靠代码锁进沙箱做到「不能欺」、随时重来，但人类社会不能。技术再强，也别把现实世界里复杂的人心、利益和分歧，当成可以随便优化掉的「系统噪声」。

---

## 参考资料与数据口径

- OpenAI (2026-02-23，厂商审计). [Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified)（2024-08 发布，存活约 18 个月；复核 138 道难例子集，59.4% 存在测试缺陷）
- Helff et al. (2026-04，arXiv 预印本). [LLMs Gaming Verifiers: RLVR can Lead to Reward Hacking](https://arxiv.org/abs/2604.15149)
- MacDiarmid et al. (2025-11，Anthropic 研究团队，arXiv 预印本). [Natural Emergent Misalignment from Reward Hacking](https://arxiv.org/abs/2511.18397)
- Anthropic (2025-06-13，厂商内部评测). [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system)（多 Agent 研究评测 +90.2%；单 Agent 约 4× 聊天 token，多 Agent 约 15× 聊天、即单 Agent 的 3–4×）
- Kim et al. (2025-12，arXiv 预印本). [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296v1)（等预算对照：可分解任务 +80.9%，顺序任务 −39% 至 −70%）
- Chroma (2025-07-14，厂商研究). [Context Rot: How Increasing Input Tokens Impacts LLM Performance](https://research.trychroma.com/context-rot)（测试 18 个模型随输入长度增加的性能衰减）
- Anthropic (2025-11-26 & 2026-03-24，官方工程博客). [Effective harnesses for long-running agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) / [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps)
- OpenAI (2026-02-11，官方工程博客). [Harness engineering](https://openai.com/index/harness-engineering/)
- Anthropic (2025-10-20，厂商内部评测). [Making Claude Code safer with sandboxing](https://www.anthropic.com/engineering/claude-code-sandboxing)（OS 级沙箱减少 84% 权限弹窗）；另据 Anthropic Claude Code Auto Mode 内部评测（52 例真实越权样本漏放 17%，1 万次正常调用误拦 0.4%）
- Google (2026，官方博客). [Why we built ADK 2.0](https://developers.googleblog.com/why-we-built-adk-20)

---

*本文仅代表个人观点，与雇主无关。*
