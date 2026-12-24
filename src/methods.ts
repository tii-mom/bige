import { classify, type Lang, type Profile } from './model.ts'

type BilingualMethod = readonly [string, string, string, string, string, string]
type ThreeMethods = readonly [BilingualMethod, BilingualMethod, BilingualMethod]
export type MethodCard = {
  id: string
  title: string
  description: string
  prompt: string
}
export type MethodResult = {
  mode: 'typed' | 'mixed' | 'limited'
  cards: MethodCard[]
}

// Fixed, locally authored practice templates. They do not contain any user
// text, scores, notes, link, identity, or AI-provided result commentary.
const content: Record<string, ThreeMethods> = {
  SEDA: [
    [
      '来源地图',
      '把好奇心变成可复核的证据链。',
      '我提供一个想弄懂的问题，请列出3个可核验的核心命题、最可靠的来源类型和查证顺序；区分已知和待核实，不要编造来源。',
      'Source map',
      'Turn curiosity into a checkable trail.',
      'For a question I provide, list three testable claims, reliable source types and a verification order. Separate known facts from things to check; do not invent sources.',
    ],
    [
      '限时考古',
      '给深入探索设一个退出条件。',
      '把我想研究的问题拆成30分钟探索、10分钟整合，给出停止条件。最后产出一段可向外行解释的结论和下一步。',
      'Time-boxed dig',
      'Give deep research an exit rule.',
      'Turn my research question into 30 minutes of exploration and 10 minutes of synthesis. Set a stop rule and a conclusion I can explain to a beginner.',
    ],
    [
      '反例笔记',
      '避免只收集支持原看法的信息。',
      '在我提出的观点中找最脆弱的假设，设计一个可能推翻它的反例；说明什么证据会改变判断，不生造结论。',
      'Counterexample notebook',
      'Check for evidence that cuts against a view.',
      'Find the weakest assumption in the idea I provide and design a counterexample that could overturn it. State what evidence would change the conclusion.',
    ],
  ],
  SEDC: [
    [
      '共同求证',
      '让争论回到可验证事实。',
      '把我给出的争议分成双方最强论点、共同事实、待证据问题和三条可共同验证的检查；不要替任何一方选立场。',
      'Joint verification',
      'Bring disagreements back to checkable facts.',
      "Split the disagreement I provide into each side's strongest argument, shared facts, unanswered claims and three checks both sides could accept.",
    ],
    [
      '反方最佳版',
      '先理解有价值的反对意见。',
      '对我提出的主张写一个善意且最强的反方，再找双方同意的判断标准，列出两条能区分观点的可观察证据。',
      'Strongest other side',
      'Understand a good objection first.',
      'Steelman the objection to my claim, then find a shared decision criterion and two observable pieces of evidence that could distinguish the views.',
    ],
    [
      '共识备忘',
      '把讨论变成可交接的记录。',
      '将我给出的讨论摘要整理成已达成共识、尚未解决、下一步负责人待确认三栏；不把沉默当作同意。',
      'Consensus note',
      'Make a discussion useful for handoff.',
      'Turn the discussion summary I supply into agreed points, unresolved points and next steps with owners to confirm. Do not treat silence as agreement.',
    ],
  ],
  SEIA: [
    [
      '单变量实验',
      '少改一件事，快知道原因。',
      '为我提供的假设设计一个10分钟单变量实验，写明控制变量、预期信号和停止条件；不要假装已执行。',
      'One-variable trial',
      'Change one thing to learn faster.',
      'Design a ten-minute one-variable test for my hypothesis, with controls, expected signal and a stop rule. Do not claim it was run.',
    ],
    [
      '失败假设',
      '先想怎样证明自己错了。',
      '针对我提供的尝试，列出三个可能失败的原因和最便宜的验证办法，按信息价值排序。',
      'Failure hypotheses',
      'Test what could make an idea wrong.',
      'List three ways the attempt I describe could fail and the cheapest check for each, ordered by information value.',
    ],
    [
      '决策小门槛',
      '用提前约定的信号替代冲动。',
      '针对我正在比较的两个方案，先定一个最低通过标准，再给一个可逆小试验和何时放弃的条件。',
      'Small decision gate',
      'Use an agreed signal instead of impulse.',
      'For two options I describe, set a minimum pass criterion, a reversible small test and a rule for when to stop.',
    ],
  ],
  SEIC: [
    [
      '信号筛选',
      '团队只看真正能改变选择的信息。',
      '帮我将提供的讨论分为有证据、待验证、仅猜测三组；挑出最值得团队下一步复核的两条，不自行编数据。',
      'Signal triage',
      'Focus a group on information that changes choices.',
      'Sort the discussion I share into evidence, claims to test and guesses; select the two most useful checks for the group without inventing data.',
    ],
    [
      '共享实验单',
      '把快速试错变成共同可执行步骤。',
      '为我描述的团队想法拟一个小实验：目标、谁需要自愿同意、任务、预期结果、失败后的回退，不替成员作决定。',
      'Shared experiment card',
      'Turn rapid trials into an actionable group test.',
      'Draft a small test for a team idea I describe: goal, consent needed, tasks, expected outcome and rollback. Do not decide for team members.',
    ],
    [
      '停更复盘',
      '减少无止境迭代的沟通成本。',
      '帮我设计一次五分钟复盘，只问结果改变了什么、下一步最小行动和停止条件，不要求所有人赞同。',
      'Five-minute debrief',
      'Reduce the communication cost of endless iteration.',
      'Design a five-minute debrief: what changed, the smallest next action and a stop condition. Do not demand unanimous agreement.',
    ],
  ],
  SVDA: [
    [
      '价值罗盘',
      '厘清目标背后真正重要的东西。',
      '我给你一个两难选择，请帮我区分事实、我明确表达的价值和未知信息，列出三种取舍而不替我决定。',
      'Values compass',
      'Clarify what matters behind a decision.',
      'For a dilemma I share, separate facts, values I explicitly stated and unknowns. Offer three tradeoffs without deciding for me.',
    ],
    [
      '深度随记',
      '让想法沉淀成可行动的文字。',
      '把我提供的一段零散想法整理为一个主题、两句自我提问和一项明天可做的小行动，不分析我的人格。',
      'Reflection notes',
      'Turn thoughts into actionable writing.',
      'Organize a thought I supply into one theme, two reflection questions and one tiny action for tomorrow. Do not analyze my personality.',
    ],
    [
      '选择留白',
      '为价值冲突留下低成本试错空间。',
      '针对我描述的选择，给一个不伤害他人、可撤销且成本低的试行方案，再列出我应该自行判断的信号。',
      'Room to choose',
      'Leave space for low-cost trials in value conflicts.',
      'For a choice I describe, propose a low-cost reversible trial that does not harm others, and signals I can assess myself.',
    ],
  ],
  SVDC: [
    [
      '视角拼图',
      '听见不同立场而不代替他们说话。',
      '将我提供的各方公开意见整理为共同目标、价值差异和待确认的问题。对没有明确表达的感受保持未知。',
      'Perspective collage',
      'Hear different views without speaking for people.',
      'Organize the stated views I provide into shared goals, value differences and questions to confirm. Keep unexpressed feelings unknown.',
    ],
    [
      '对话翻译',
      '把抽象价值转成清楚的沟通请求。',
      '把我的想法改成一段尊重对方选择的说明：我的观察、我重视什么、我想请求什么，不猜测对方动机。',
      'Conversation translator',
      'Turn abstract values into a clear request.',
      "Rewrite my idea as a respectful explanation: what I observe, what matters to me and what I request. Do not guess the other person's motives.",
    ],
    [
      '共创草图',
      '把多元想法整理成可试行方案。',
      '根据我提供的建议列两个共同可尝试版本，标出差异、谁需确认和一次小试的验收标准。',
      'Co-creation sketch',
      'Make diverse ideas usable in a small trial.',
      'For suggestions I share, draft two trial versions with differences, people to consult and a clear test criterion.',
    ],
  ],
  SVIA: [
    [
      '灵感分拣',
      '把新点子变成可验证的小清单。',
      '对我提供的点子按好奇、当下有用、可以马上试分组。挑出一个最小试验，剩下的放入待办而非继续扩张。',
      'Idea sorter',
      'Turn sparks into a short test list.',
      'Group my ideas into curiosity, present usefulness and immediate tests. Pick one tiny experiment and park the rest.',
    ],
    [
      '原型一小时',
      '先用廉价原型确认价值。',
      '把我描述的创意改成一小时内能做的纸面或文本原型，说明需要什么反馈，不声称已得到用户验证。',
      'One-hour prototype',
      'Check value with a cheap prototype.',
      'Turn my concept into a paper or text prototype I can make in one hour. Specify feedback to seek without claiming validation.',
    ],
    [
      '创意护栏',
      '给发散探索设资源边界。',
      '请为我提供的创意设定时间、成本和退出条件，每个只给一个建议。保留可逆性，不新增无关功能。',
      'Creative guardrails',
      'Set limits on divergent exploration.',
      'For the concept I share, propose one time limit, budget limit and exit rule. Keep it reversible and avoid adding unrelated features.',
    ],
  ],
  SVIC: [
    [
      '沟通温度计',
      '把感受和推测分开。',
      '我描述一段互动后，帮我区分可观察事实、我表达的感受和未经确认的推测，再给一句可礼貌核实的提问。',
      'Conversation thermometer',
      'Separate feelings from guesses.',
      'For an interaction I describe, separate observable facts, feelings I expressed and unconfirmed assumptions. Suggest one respectful clarifying question.',
    ],
    [
      '共情行动单',
      '让支持具体且可选择。',
      '根据我说明的帮助场景，给三个低负担、允许拒绝的支持方式；不要推测别人真实需求，先问对方。',
      'Empathy action list',
      'Make support concrete and optional.',
      "For the situation I share, propose three low-pressure ways to help that allow refusal. Do not assume the other person's needs.",
    ],
    [
      '集体小尝试',
      '用轻量合作看见真实反馈。',
      '为我提出的一项活动写一个自愿参与的小试：目的、参与门槛、反馈方式和可退出选项，不制造强制转发。',
      'Group micro-trial',
      'Learn from real, voluntary collaboration.',
      'Draft a voluntary small trial for the activity I describe: purpose, entry requirements, feedback and an opt-out. No forced sharing.',
    ],
  ],
  BEDA: [
    [
      '交付路线图',
      '把复杂目标拆成可交付小步。',
      '根据我给的目标和已知约束，拆出三项最小交付、依赖和验收标准。未知标未知，避免假定现成权限。',
      'Delivery roadmap',
      'Break a complex goal into useful deliverables.',
      'From a goal and constraints I provide, identify three smallest deliverables, dependencies and acceptance tests. Mark unknowns, not assumed access.',
    ],
    [
      '自做还是复用',
      '避免为证明能力重复造轮子。',
      '对我描述的任务比较自做、复用和暂缓三个方案，只按时间、风险、可维护性与已知资源作取舍。',
      'Build or reuse',
      'Avoid rebuilding just to prove effort.',
      'Compare building, reusing and deferring a task I describe using time, risk, maintenance and known resources.',
    ],
    [
      '完成定义',
      '提前划定可停手的界线。',
      '为我提供的任务写一份最多五条的完成定义，分必须和可选；把无法验证的效果留为未知而非完成。',
      'Definition of done',
      'Set a clear point to stop.',
      'Write at most five completion criteria for my task, split into required and optional. Mark unverified outcomes unknown.',
    ],
  ],
  BEDC: [
    [
      '规则简化器',
      '把流程变成真正可执行的少数规则。',
      '我提供一套流程，请压缩成三条必要规则和一个例外处理方式，说明哪些可删且不降低已知安全要求。',
      'Rule simplifier',
      'Make a process easier to follow.',
      'Reduce a process I supply into three necessary rules and one exception path. Identify deletions that do not weaken known safety requirements.',
    ],
    [
      '分工确认单',
      '区分建议职责与已获授权。',
      '将我描述的团队任务拆成执行、复核、确认三个角色，明确哪些需要负责人同意，不擅自分派真实人。',
      'Role confirmation',
      'Separate suggested duties from granted authority.',
      'Break the team task I describe into execution, review and approval roles. Mark where consent is required without assigning real people.',
    ],
    [
      '反馈去重',
      '让团队只处理能改变结果的问题。',
      '把我提供的反馈按重复项、可验证缺陷、偏好意见分组，选出优先检查的三项并写验收标准。',
      'Feedback dedupe',
      'Focus a team on issues that change outcomes.',
      'Group feedback into duplicates, verifiable defects and preferences. Select the three highest-value checks and their acceptance criteria.',
    ],
  ],
  BEIA: [
    [
      '最小版本',
      '先验证能否解决真实问题。',
      '将我给出的功能想法压缩成一个用户流程、一个可逆原型和三条成功标准，不给未测试效果做承诺。',
      'Minimum version',
      'First test whether a real problem is solved.',
      'Shrink my feature idea into one user flow, one reversible prototype and three success criteria. Make no promises about untested outcomes.',
    ],
    [
      '缺陷单点定位',
      '一次只修复一个可复现问题。',
      '针对我描述的故障，输出最小复现、可能原因及一项低风险排查；不假称已看到日志或修复。',
      'Single defect focus',
      'Fix one reproducible problem at a time.',
      'For a fault I describe, produce a minimal reproduction, plausible causes and one low-risk check. Do not claim to have inspected logs or fixed it.',
    ],
    [
      '回退门槛',
      '大胆尝试前先知道怎么安全停下。',
      '为我即将尝试的变更写一个前置检查、可回退条件和停止门槛；涉及权限或生产操作必须由本人确认。',
      'Rollback gate',
      'Know how to stop safely before trialing.',
      'For a change I plan, draft a precheck, rollback conditions and stop rule. Permissions or production actions require my approval.',
    ],
  ],
  BEIC: [
    [
      '目标优先队列',
      '避免让所有目标同时变成紧急。',
      '将我给出的任务按影响、紧迫性、依赖分层；挑一个最关键任务和两个可延后的，不制造虚假时间压力。',
      'Priority queue',
      'Avoid making every goal urgent.',
      'Sort my tasks by impact, urgency and dependency. Pick one critical item and two that can wait; do not invent urgency.',
    ],
    [
      '团队节奏表',
      '让迭代速度与人的负担匹配。',
      '根据我的真实约束，拟一份可调整的短周期节奏，只含交付、复核和休息空间。标明需各参与者确认的安排。',
      'Team pace plan',
      'Match iteration speed to human workload.',
      "From constraints I give, draft an adjustable short cycle with delivery, review and room to rest. Mark arrangements that need participants' confirmation.",
    ],
    [
      '上线预演',
      '让团队提前发现最危险的失败。',
      '对我描述的发布计划做失败预演，列出三种可观察的风险、独立验证和回退门禁，不替我执行上线。',
      'Launch rehearsal',
      'Expose major failures before release.',
      'Run a premortem on the release I describe: three observable risks, independent checks and rollback gates. Do not perform the release.',
    ],
  ],
  BVDA: [
    [
      '质量红线',
      '把审美追求变成明确的标准。',
      '针对我提供的作品，先列三条必须达成的体验标准，再列两条可延后美化；没有作品依据就不要评价。',
      'Quality floor',
      'Make craft expectations explicit.',
      'For work I provide, list three essential experience criteria and two polish items that can wait. Do not critique unseen work.',
    ],
    [
      '时间与品质',
      '避免无限打磨吞掉真正反馈。',
      '我给你当前版本与期限后，请分出阻碍使用的问题和审美偏好。给一个安全可交付的停止条件。',
      'Time versus polish',
      'Keep refinement from delaying useful feedback.',
      'Given a version and deadline I share, separate usability blockers from taste and propose a safe completion criterion.',
    ],
    [
      '真实反馈问题',
      '用具体体验校验设计取舍。',
      '为我提供的方案设计三个开放式反馈问题，避免诱导好评，不承诺某种设计必然受欢迎。',
      'Honest feedback questions',
      'Check design decisions through actual experience.',
      'Draft three open feedback questions for my proposal. Avoid steering toward praise or promising popularity.',
    ],
  ],
  BVDC: [
    [
      '边界约定',
      '让帮助他人不等于无限承担。',
      '根据我提供的合作任务，写一段明确的能力范围和可接受的请求方式，留出拒绝和调整的空间。',
      'Boundary agreement',
      'Make helping sustainable rather than unlimited.',
      'For a collaborative task I describe, draft a clear scope of help and request process that allows refusal or changes.',
    ],
    [
      '共同品控',
      '把价值标准转成可协商验收。',
      '将我给出的质量或价值诉求拆成三项可共同确认的验收标准，区分必要与偏好，不替其他成员同意。',
      'Shared quality criteria',
      'Make value standards discussable.',
      'Turn quality goals I supply into three jointly confirmable acceptance criteria. Separate essentials from preferences, without consenting for others.',
    ],
    [
      '可持续复盘',
      '检查产出、负担和支持是否平衡。',
      '基于我给出的项目节奏设计三问复盘：完成什么、有何不必要负担、下次愿意试哪项调整。不推断健康状态。',
      'Sustainable debrief',
      'Review results alongside workload and support.',
      'For a project pace I describe, create three review questions: what got done, avoidable burdens and one voluntary change to try. Do not infer health.',
    ],
  ],
  BVIA: [
    [
      '反常规原型',
      '用最小样品检验不寻常想法。',
      '将我提供的创意做成一个反常规但可逆的小原型，写目标、最小素材和一条真实反馈问题，不新增高风险环节。',
      'Unusual prototype',
      'Test a novel idea with a small sample.',
      'Turn my concept into an unconventional but reversible prototype, with goal, minimal materials and one real feedback question. Do not add high-risk steps.',
    ],
    [
      '新奇过滤器',
      '区分有用创新和纯粹新鲜感。',
      '比较我提供的新旧方案，列出解决的实际问题、成本、未知、最便宜的检验。不要因新颖就认定更优。',
      'Novelty filter',
      'Separate useful innovation from novelty.',
      'Compare old and new options I provide: problem solved, cost, unknowns and cheapest test. Do not equate novelty with improvement.',
    ],
    [
      '修补而非重做',
      '保留有价值的旧成果。',
      '针对我描述的已有版本，提出保留、修补、重做三个范围的选择，先找最小不破坏方案和独立验收。',
      'Repair before rebuild',
      'Preserve what already works.',
      'For an existing version I describe, compare keeping, patching and rebuilding. Prefer the smallest non-destructive option with an independent check.',
    ],
  ],
  BVIC: [
    [
      '一句价值主张',
      '把兴奋感变成可验证的吸引力。',
      '根据我提供的产品写一句真实用户价值和一个验证问题；不得编造销量、合作、收益或社交证明。',
      'One-sentence value',
      'Turn excitement into checkable value.',
      'For a product I describe, write one genuine user benefit and a verification question. Do not invent sales, partnerships, returns or social proof.',
    ],
    [
      '轻量共创邀请',
      '让别人可以随时选择是否参加。',
      '为我提出的活动写一个简短邀请，说明价值、时间成本和自愿退出；不使用焦虑、强制分享或虚假稀缺。',
      'Low-pressure invitation',
      'Let people opt into collaboration.',
      'Draft a brief invitation for my activity, including benefit, time cost and voluntary exit. No pressure, forced sharing or false scarcity.',
    ],
    [
      '创意试水',
      '用低成本共享反馈决定下一步。',
      '给我描述的创意设计一个小规模自愿试验，确定反馈问题和停止条件。不把点击或点赞当作真实转化。',
      'Creative pilot',
      'Use low-cost shared feedback for the next step.',
      'Design a small voluntary pilot for my idea, with feedback questions and a stop rule. Do not equate clicks or likes with conversion.',
    ],
  ],
  MIX: [
    [
      '情境切换',
      '允许不同场景做出不同选择。',
      '帮我比较同一任务中两种做法：何时各自更有用、成本是什么、如何用一个可逆小试验证。不要人为给我定型。',
      'Context switch',
      'Allow different approaches in different situations.',
      'Compare two ways to approach a task I describe: where each helps, costs and one reversible test. Do not assign me a type.',
    ],
    [
      '两端并存',
      '不必把平衡倾向看作矛盾。',
      '我给你两个不同情境，请按实际行为分别总结选择依据，标注未知，不把它们合成稳定人格。',
      'Both sides',
      'Treat balance as a contextual possibility.',
      'For two contexts I share, summarize observed decision reasons separately, mark unknowns and avoid turning them into a stable trait.',
    ],
    [
      '混合小练习',
      '在一个现实任务里尝试组合策略。',
      '针对一个当前问题，设计先探索后行动或先独立后讨论的两种顺序，写选择条件，不宣称知道哪种适合我。',
      'Mixed strategy trial',
      'Try a combined approach on an actual task.',
      'For a current issue, design two possible sequences, such as explore before acting or solo before discussing. State selection criteria without assuming which suits me.',
    ],
  ],
  OPEN: [
    [
      '从一个真实场景开始',
      '信息不足时只观察当前行为。',
      '只根据我主动提供的一个具体场景（或当前对话可见内容）总结一项观察、一项未知和一个小建议。若没有信息，问一个可选的具体问题，不给人格类型。',
      'Start with one real situation',
      'Observe only a concrete current behavior when evidence is limited.',
      'Using one situation I supply or visible context here, give one observation, one unknown and one small suggestion. If needed, ask one optional concrete question; assign no type.',
    ],
    [
      '事实与猜测分栏',
      '把不确定性清楚放在桌面上。',
      '请将我提供的信息分为事实、行为观察、推测、未知四类，不填空、不要求私人资料；给一个从未知走向可核实的办法。',
      'Facts and guesses',
      'Keep uncertainty visible.',
      'Sort information I supply into facts, observed behaviors, guesses and unknowns. Do not fill gaps or ask for private records; give one way to check an unknown.',
    ],
    [
      '一次小练习',
      '没有画像也能直接解决当下问题。',
      '我提供一个当前想解决的问题后，请设计一个十分钟可完成的小练习、一个验收标准和可随时停止的条件。不需要分析人格。',
      'One small practice',
      'Solve a current problem without a profile.',
      'For a current problem I share, design a ten-minute practice, one acceptance criterion and a condition for stopping. No personality analysis is needed.',
    ],
  ],
}

// Only selects a fixed template set by the existing deterministic classifier.
// No external calls, persistence, telemetry, user text interpolation, or
// inferred profile data are included in the clipboard prompt.
export function methodsFor(p: Profile, lang: Lang = p.lang): MethodResult {
  const classification = classify(p)
  const mode =
    classification === 'OPEN'
      ? 'limited'
      : classification === 'MIX'
        ? 'mixed'
        : 'typed'
  const methods = content[classification] ?? content.OPEN
  const offset = lang === 'en' ? 3 : 0
  const prefix =
    lang === 'en'
      ? 'Use only this conversation and information I choose to provide and you are permitted to use. Keep unknowns explicit. This is a practical exercise, not a personality diagnosis. '
      : '只使用本次对话和我主动提供且你获准使用的信息，明确未知。这是可选的小练习，不是人格诊断。'
  return {
    mode,
    cards: methods.map((m, i) => ({
      id: classification.toLowerCase() + '-' + (i + 1),
      title: m[offset],
      description: m[offset + 1],
      prompt: prefix + m[offset + 2],
    })),
  }
}
