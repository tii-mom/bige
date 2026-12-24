import type {ObservationLang,ObservationReport} from './observation.ts'
import {observers,type ObserverId} from './observers.ts'
const zh:ObservationReport={
 version:'bige-observation-v1',lang:'zh',status:'full',
 truth:{quote:'你很会把问题拆小，却常把开始行动也拆成下一道待解决的问题。',basis:'合成示例：经常先要求列出更多方案，再回头比较选择。',evidence:'inferred'},
 patterns:[{text:'习惯先把想法拆成可比较的条件，再决定下一步。',basis:'合成示例：多次选择要求为每个方案列出优劣。',evidence:'observed'}],
 strengths:[{text:'善于把模糊目标解释成可执行的小任务。',basis:'合成示例：将开放式问题改写成明确步骤并逐项验证。',evidence:'observed'}],
 blindSpots:[{text:'补充信息可能取代了真正的小规模试错。',basis:'合成示例：在已有可行方案后，仍反复请求新的备选。',evidence:'inferred'}],
 work:[{role:'尝试产品研究或流程优化类任务',environment:'允许独立探索，但每周需要交付一项可见结果的小团队。',reason:'拆解与比较能力可能有用，是否适应实际协作仍未知。',experiment:'用一周整理一个真实流程，邀请一位使用者试用并记录反馈。',evidence:'inferred'}],
 actions:['为下一件低风险决定设定20分钟截止时间，然后执行一个可回退的小步骤。'],
 aiTips:['让 AI 先列出支持与反对的观察依据，再给一个本周可验证的建议；主动指出它是否误读你。']
}
const en:ObservationReport={
 version:'bige-observation-v1',lang:'en',status:'full',
 truth:{quote:'You are good at breaking down a problem, but sometimes turn taking the first step into yet another problem to solve.',basis:'Synthetic example: repeatedly requesting more alternatives before returning to compare the original choices.',evidence:'inferred'},
 patterns:[{text:'You tend to define comparable criteria before deciding what to do next.',basis:'Synthetic example: asking for the tradeoffs of each option on several occasions.',evidence:'observed'}],
 strengths:[{text:'You translate vague goals into concrete, testable steps.',basis:'Synthetic example: turning open questions into a sequence of specific checks.',evidence:'observed'}],
 blindSpots:[{text:'Collecting more information can replace a small real-world experiment.',basis:'Synthetic example: requesting additional alternatives even when a workable option is ready.',evidence:'inferred'}],
 work:[{role:'Explore product research or process-improvement tasks',environment:'A small team that values independent inquiry and one visible weekly deliverable.',reason:'Breaking down and comparing options may help; actual teamwork fit remains unknown.',experiment:'Spend one week improving a real process and ask one user for feedback.',evidence:'inferred'}],
 actions:['Set a twenty-minute limit for your next low-risk decision, then take one reversible step.'],
 aiTips:['Ask your AI for evidence for and against its observation, then test one suggestion this week and correct misunderstandings.']
}
export const observationExamples={zh,en} as const
const shape={version:'bige-observation-v1',lang:'zh',status:'limited',truth:{quote:'证据不足，我还不能诚实回答这个问题。',basis:'目前只有有限对话。',evidence:'unknown'},patterns:[],strengths:[],blindSpots:[],work:[],actions:[],aiTips:[]}
// The observer registry is the only source of the sixteen names/questions.
// These are editorial lenses for the user's own AI, not independent agents,
// personality identifiers, or extra report fields.
export function primaryObservationUrl(lang:ObservationLang):string{
 return 'https://bige.life/ai/roast-me'+(lang==='en'?'-en':'')
}
export function observationAngleGroups(lang:ObservationLang){
 const groups=new Map<string,typeof observers[number][]>()
 for(const o of observers){const theme=o.theme[lang];const entries=groups.get(theme)||[];entries.push(o);groups.set(theme,entries)}
 return [...groups.entries()].map(([theme,entries])=>({theme,entries}))
}
// Internal implementation shares actual operating instructions between the
// single complete report and the chosen follow-up. These are not presented
// as a separate evaluation method, rank, personality system, or score.
function observerGroupGuidance(lang:ObservationLang,index:number):string{
 const zh=[
  '从有依据的行为矛盾、反例或没解决的问题中选一句有用的真话。检查反证、具体情境和另一种合理解释；没有依据就留白。不要读取内心、诊断、把困境归咎于当事人或把一个场景写成固定性格。',
  '优先看跨时间或情境反复出现的真实互动行为，找出与原印象不符的反例。孤立行为只能暂述；用户自述的线下行为不是已经实证的事实，考虑其环境、限制和替代解释。',
  '区分确实展现的独立做事或验证能力、AI辅助、工具和信息优势、可见的时间与资源、他人协助。既不要把 AI 生成的漂亮产物直接算成个人独立能力，也不要抹去用户实际展现的判断、复核或协作。缺少独立完成、处理错误或其他证据就写未知；给盲区留出反例和情境。',
  '把愿望、计划、用户自述的行动、实际可见交付、已证实的真实结果分开。项目上线、测试通过或模拟样本不等于真实用户、收入、成效或个人能力。根据已知职业、任务、环境、技能和可用资源提出可验证的工作探索，不默认 AI 创业。AI 可能加速哪些具体工作、带来哪些依赖/错误/隐私风险只是条件假设，不是预测。选一个低成本可逆实验、明确如何判断结果；必要时给一项应开始、暂停或继续的做法，以及怎样更有效使用和核验 AI。若对本人有帮助，才附一条可选长期习惯或策略，不堆砌。'
 ] as const
 const en=[
  'Choose one useful candid sentence about a grounded behavioral contradiction, counterexample or unresolved problem. Check disconfirming evidence, context and a plausible alternative explanation; leave it unknown when unsupported. Do not read minds, diagnose, blame people for harm they experienced, or turn one setting into a fixed character trait.',
  'Prefer real interactions that recur across time or contexts; look for counterexamples to the initial impression. An isolated action is tentative; self-reported offline behavior is not independently demonstrated fact. Account for the person’s circumstances, constraints and other plausible explanations.',
  'Distinguish demonstrated independent performance or verification from AI-assisted work, tools, informational advantages, visible time/resources and help from others. Do not attribute polished AI-produced artifacts directly to independent ability; do acknowledge demonstrated judgment, checking or collaboration. Without evidence of independent performance or handling errors, mark it unknown; qualify blind spots with context and counterexamples.',
  'Distinguish wishes, plans, self-reported action, actually visible deliverables, and corroborated real outcomes. A launch, passing tests or simulated samples do not establish real users, revenue, impact or individual ability. Explore realistic work tasks and environments given the known occupation, skills and resources; do not assume AI entrepreneurship. Possible AI acceleration, dependence, error and privacy risks are conditional hypotheses, not predictions. Pick one low-cost, reversible experiment with an observable result criterion; suggest one useful thing to start, stop or continue and a way to use and verify AI more effectively. Offer a longer-term habit or strategy only when useful, not a barrage.'
 ] as const
 return (lang==='zh'?zh:en)[index]||''
}
function evidenceQualityGuidance(lang:ObservationLang):string{
 return lang==='zh'
  ?'证据使用：区分你实际看见的对话行为/交付材料，用户讲述但未独立核实的经历，以及据此推测的可能性。用户自述只证明他这样讲过，不证明事件本身；如需引用它，明确“用户自述，未独立核验”。看到文件或测试记录也只证明材料中所见，不推断真实业务结果或作者的独立能力。优先重复行为、可信的反例和替代解释；少量史料只能作局限明确的观察，仅问候或发链接不是了解用户的证据。没有证据时不硬填优势、盲区或职业方向，不编造资源或影响。工作、AI增强与未来机会均是待验证的假设；不要排序、估算人群比例、打分或设置等级。建议贴合真实资源与可逆的小步验证，不承担用户无法控制的结果。'
  :'Evidence use: distinguish conversational behavior or deliverables you actually saw, the person’s self-reported but unverified experiences, and possible inferences. A self-report shows what the person said, not that the event occurred; if used, state “self-reported, not independently verified.” A visible file or test record establishes only what is visible in that material, not real business outcomes or independent authorship. Prefer repeated behavior, credible counterexamples and alternative explanations; sparse history permits only clearly qualified observations, and a greeting or link is not evidence about the person. Do not force strengths, blind spots or work directions when unsupported, or invent resources or impact. Work, AI augmentation and future opportunities are hypotheses to test; no ranking, population percentages, scores or levels. Recommend small reversible steps suited to actual resources, without holding someone responsible for outcomes beyond their control.'
}
function observationAngles(lang:ObservationLang):string{
 const en=lang==='en'
 const fields=en?['truth','patterns','strengths and blindSpots','work, actions and aiTips']:['truth','patterns','strengths 与 blindSpots','work、actions 与 aiTips']
 const groups=observationAngleGroups(lang)
 const intro=en
  ?'The BIGE Insight Crew — use the four groups and all sixteen named questions as possible lenses in ONE analysis by you, the same AI. Where evidence is unavailable, skip the unsupported angle. They are prompts, not separate agents; do not assign a role, rank or sticker to me. Synthesize across the relevant lenses into the existing fields below, without sixteen separate outputs or hidden reasoning. Give only concise observations and paraphrased evidence.'
  :'BIGE 真话观察团：以下四组、16 个具名问题是由你这一个 AI 在同一次分析中参考的观察角度。有证据才采用，无法支持的角度可跳过。它们不是独立智能体，不给我分配角色、排名或贴纸。将相关角度的结论综合到下面已有字段，只返回一份简明观察；不要输出16份报告，也不要求展示隐藏推理。只提供要点与概括后的依据。'
 return intro+'\n'+groups.map((g,i)=>g.theme+' → '+fields[i]+'\n'+observerGroupGuidance(lang,i)+'\n'+g.entries.map(o=>'• '+o.name[lang]+'：'+o.description[lang]).join('\n')).join('\n\n')
}
export function observerFollowUpPrompt(id:ObserverId,lang:ObservationLang):string{
 const o=observers.find(entry=>entry.id===id)
 if(!o)throw Error('Unknown observation angle')
 const group=observationAngleGroups(lang).findIndex(g=>g.entries.some(entry=>entry.id===id))
 const guidance=observerGroupGuidance(lang,group)
 return lang==='en'
  ?'BIGE Insight Crew · '+o.theme.en+' / '+o.name.en+'\nQuestion: '+o.description.en+'\nPlease continue with this one observation angle using only my authorized, actually accessible interactions in our conversation. Do not require me to paste the report or my chat history, do not guess unavailable memory, and do not claim a separate agent is involved. Give a concise answer: one direct observation or inference, a brief paraphrased behavioral basis with uncertainty, and one useful question or reversible next step. If evidence is insufficient, say what you cannot know and skip unsupported claims. Do not disclose personal identifiers, sensitive traits, raw chats or hidden reasoning, and do not classify me, assign a sticker, guarantee any job or publish anything. This is an optional conversational follow-up, not a replacement for my existing report.\nUse these checks only where relevant: '+guidance+'\nTreat self-reported experiences as unverified; look for a counterexample or alternative explanation. Keep the answer focused on this one angle.'
  :'BIGE 真话观察团 · '+o.theme.zh+' / '+o.name.zh+'\n观察问题：'+o.description.zh+'\n请在我们原本的对话里，仅根据本人授权且你真实可访问的互动，继续从这一角度观察我。不需要我粘贴报告或聊天记录，不要猜测不可访问的记忆，也不要假装存在另一个智能体。给出简短回答：一句直接观察或推测、一条概括后的行为依据及不确定性、一个有用的追问或可回退实践建议。证据不足请明确不知道并跳过无依据结论，不披露个人标识、敏感属性、原始对话或隐藏推理，不分类、不分配贴纸、不保证职业或发布内容。这是我自愿在原对话中的进一步追问，不自动替换已有报告。\n仅采用与该问题相关的判断：'+guidance+'\n用户自述未经独立核验；留心反例或另一种合理解释。只围绕这一角度简短回答。'
}
export function observationPrompt(lang:ObservationLang):string{
 const enMode=lang==='en',sample=enMode?{...shape,lang:'en',truth:{quote:'I do not have enough evidence to answer honestly yet.',basis:'Only limited interactions are available to me.',evidence:'unknown'}}:shape
 return (enMode?`BIGE — Tell me what you really observe about me.
Only do this if I explicitly request an assessment of myself. Use only my authorized, actually accessible conversations and memory. Do not claim knowledge of inaccessible chats or that you secretly withheld facts. Do not ask me to provide my full history, credentials or personal records. Give one concise synthesized report, beginning with one candid, useful sentence, not flattery or insults. Separate observed conversational patterns (observed), inferences (inferred), and missing evidence (unknown). State a very brief paraphrased basis for every observed/inferred claim; no raw chat, names, addresses, contacts, private identifiers, wallet or account material. Do not invent events or diagnose, assign categories, scores, roles, sticker matches, or infer protected/sensitive traits. You cannot know my true abilities or guarantee employment; work ideas are hypotheses about tasks and environments to explore through a small, reversible experiment. Avoid pet labels, absolutist or cruel language. Focus on behavior, strengths, blind spots, a few work directions, one practical next step and a better way to use AI. If memory is insufficient, mark status limited, say what is missing and leave unsupported arrays empty. Prefer short concrete single-line fields and an overall compact report. Return exactly one complete JSON object or json fence, no extra fields. Never upload data, call any endpoint, publish a link, or encode the full report in a URL. The person imports the returned JSON locally at https://bige.life/observe.
${evidenceQualityGuidance(lang)}
${observationAngles(lang)}
Fields: version=bige-observation-v1; lang=en; status=full|limited; truth={quote (1–180 characters),basis (0–240; required for observed/inferred),evidence}; patterns/strengths/blindSpots each 0–3 objects {text (1–180),basis (0–240; required for observed/inferred),evidence}; work 0–3 objects {role (1–100),environment (1–140),reason (1–240),experiment (1–160),evidence}; actions/aiTips each 0–3 short strings (1–160). Full requires at least one item in each array and truth evidence not unknown; if unsupported use limited. Evidence must be observed|inferred|unknown. Example of limited shape only (never copy it as real evidence):`:`BIGE — 让我的 AI 说真话。
仅在我明确要求审视自己时执行。只依据我本人授权且你实际可访问的长期/当前对话与记忆；不要声称看过不可访问的历史，也不要假装你一直隐瞒事实。不要索要完整聊天记录、凭证或私人资料。综合成一份简明观察，开头给我一句直率、有用的真话，不讨好、不侮辱。区分直接观察到的对话行为（observed）、据此推测（inferred）、证据未知（unknown）；每条观察/推测都概括一条极简行为依据，不引用原始对话、不披露姓名、住址、联系方式、标识、钱包或账户信息。不编造事件，不做诊断、类型划分、评分、角色或贴纸匹配，不推测敏感属性。工作匹配只是关于任务和环境的探索假设，不是能力或就业保证，建议小范围、可回退的验证。聚焦做事习惯、优势、盲区、值得试的任务/环境、一个可执行动作及更会用 AI 的办法。措辞可犀利，但不能刻薄或作绝对评价。若记忆/证据不足，标 limited，诚实说不足，无法支持的列表留空。所有字段短而具体，单行，不写长篇。只返回一个完整 JSON 对象或 json 代码块，不增加字段。绝不上传报告、调用接口、发布链接，或把完整报告编码进网址。本人在 https://bige.life/observe 本地导入。
${evidenceQualityGuidance(lang)}
${observationAngles(lang)}
字段：version=bige-observation-v1；lang=zh；status=full|limited；truth={quote(1–180字符),basis(0–240，观察/推测必须有),evidence}；patterns/strengths/blindSpots 每组0–3项 {text(1–180),basis(0–240，观察/推测必须有),evidence}；work 0–3项 {role(1–100),environment(1–140),reason(1–240),experiment(1–160),evidence}；actions/aiTips 各0–3条短字符串(1–160)。full要求各列表至少一项、truth evidence不能unknown，不足用limited。evidence只能 observed|inferred|unknown。以下仅示范有限证据结构，不要当成你的真实观察：`)+ '\n'+JSON.stringify(sample,null,2)
}
