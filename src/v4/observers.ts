/** Comic observer roles; each is a voluntary sticker or an observation angle.
 * Legacy code is an internal asset key, not a personality type.
 * Never assign these roles from AI observations or attribute them to the user. */
export type ObserverId = 'o01' | 'o02' | 'o03' | 'o04' | 'o05' | 'o06' | 'o07' | 'o08' | 'o09' | 'o10' | 'o11' | 'o12' | 'o13' | 'o14' | 'o15' | 'o16';
type LocalizedText = {zh: string; en: string};
export const observers: readonly {
  id: ObserverId;
  code: string;
  name: LocalizedText;
  theme: LocalizedText;
  description: LocalizedText;
}[] = [
  {
    "id": "o01",
    "code": "SEIC",
    "name": {
      "zh": "真话警报",
      "en": "Truth Alarm"
    },
    "theme": {
      "zh": "AI没说的",
      "en": "The Unsaid"
    },
    "description": {
      "zh": "你一直在绕过哪句不好听的话？",
      "en": "Which uncomfortable truth might you be avoiding?"
    }
  },
  {
    "id": "o02",
    "code": "SEDC",
    "name": {
      "zh": "证据法医",
      "en": "Fact Detective"
    },
    "theme": {
      "zh": "AI没说的",
      "en": "The Unsaid"
    },
    "description": {
      "zh": "先别附和，哪句话其实缺少证据？",
      "en": "Before agreeing, which claim lacks evidence?"
    }
  },
  {
    "id": "o03",
    "code": "SVDA",
    "name": {
      "zh": "脑内拆弹员",
      "en": "Assumption Defuser"
    },
    "theme": {
      "zh": "AI没说的",
      "en": "The Unsaid"
    },
    "description": {
      "zh": "你是不是把一种可能，当成了必然？",
      "en": "Are you treating a possibility as a certainty?"
    }
  },
  {
    "id": "o04",
    "code": "SVIC",
    "name": {
      "zh": "情绪译码员",
      "en": "Emotion Decoder"
    },
    "theme": {
      "zh": "AI没说的",
      "en": "The Unsaid"
    },
    "description": {
      "zh": "这次争论，是在讲事实还是在表达感受？",
      "en": "Is this argument about facts or feelings?"
    }
  },
  {
    "id": "o05",
    "code": "SEDA",
    "name": {
      "zh": "好奇探针",
      "en": "Curiosity Probe"
    },
    "theme": {
      "zh": "行为显微镜",
      "en": "Behavior Under Glass"
    },
    "description": {
      "zh": "你最常主动研究什么？",
      "en": "What do you keep exploring on your own?"
    }
  },
  {
    "id": "o06",
    "code": "BEDC",
    "name": {
      "zh": "流程解剖师",
      "en": "Workflow Surgeon"
    },
    "theme": {
      "zh": "行为显微镜",
      "en": "Behavior Under Glass"
    },
    "description": {
      "zh": "你怎样把混乱拆成步骤？",
      "en": "How do you turn chaos into steps?"
    }
  },
  {
    "id": "o07",
    "code": "BEIC",
    "name": {
      "zh": "交付哨兵",
      "en": "Delivery Watch"
    },
    "theme": {
      "zh": "行为显微镜",
      "en": "Behavior Under Glass"
    },
    "description": {
      "zh": "你承诺的事，哪些真的交付了？",
      "en": "Which promises actually turned into results?"
    }
  },
  {
    "id": "o08",
    "code": "BEIA",
    "name": {
      "zh": "决策急刹员",
      "en": "Decision Brake"
    },
    "theme": {
      "zh": "行为显微镜",
      "en": "Behavior Under Glass"
    },
    "description": {
      "zh": "何时继续，何时推倒重来？",
      "en": "When do you persist, and when do you restart?"
    }
  },
  {
    "id": "o09",
    "code": "BEDA",
    "name": {
      "zh": "长板工头",
      "en": "Strength Builder"
    },
    "theme": {
      "zh": "长板与盲区",
      "en": "Strengths & Blind Spots"
    },
    "description": {
      "zh": "你真正做得好的，凭什么证据？",
      "en": "What evidence supports your strengths?"
    }
  },
  {
    "id": "o10",
    "code": "SVDC",
    "name": {
      "zh": "思路缝合师",
      "en": "Idea Stitcher"
    },
    "theme": {
      "zh": "长板与盲区",
      "en": "Strengths & Blind Spots"
    },
    "description": {
      "zh": "你常把哪些看似无关的东西连起来？",
      "en": "Which seemingly unrelated ideas do you connect?"
    }
  },
  {
    "id": "o11",
    "code": "BVIA",
    "name": {
      "zh": "灵感调试员",
      "en": "Idea Debugger"
    },
    "theme": {
      "zh": "长板与盲区",
      "en": "Strengths & Blind Spots"
    },
    "description": {
      "zh": "哪些点子值得试，哪些只是看着很爽？",
      "en": "Which ideas deserve a test, and which just sound good?"
    }
  },
  {
    "id": "o12",
    "code": "BVDA",
    "name": {
      "zh": "完美主义质检",
      "en": "Quality Inspector"
    },
    "theme": {
      "zh": "长板与盲区",
      "en": "Strengths & Blind Spots"
    },
    "description": {
      "zh": "再打磨一遍会更好，还是已经够了？",
      "en": "Will another polish help, or is it good enough?"
    }
  },
  {
    "id": "o13",
    "code": "SEIA",
    "name": {
      "zh": "岗位试飞员",
      "en": "Role Tester"
    },
    "theme": {
      "zh": "工作实验室",
      "en": "Work Lab"
    },
    "description": {
      "zh": "什么小任务能验证你适不适合这份工作？",
      "en": "What small task could test your fit for a role?"
    }
  },
  {
    "id": "o14",
    "code": "SVIA",
    "name": {
      "zh": "环境勘探员",
      "en": "Workstyle Scout"
    },
    "theme": {
      "zh": "工作实验室",
      "en": "Work Lab"
    },
    "description": {
      "zh": "什么节奏、团队与自由度更能让你发挥？",
      "en": "What pace, team, and autonomy help you thrive?"
    }
  },
  {
    "id": "o15",
    "code": "BVDC",
    "name": {
      "zh": "续航管理员",
      "en": "Energy Steward"
    },
    "theme": {
      "zh": "工作实验室",
      "en": "Work Lab"
    },
    "description": {
      "zh": "哪些工作给你能量，哪些只会耗尽你？",
      "en": "Which work energizes or drains you?"
    }
  },
  {
    "id": "o16",
    "code": "BVIC",
    "name": {
      "zh": "沟通点火器",
      "en": "Communication Spark"
    },
    "theme": {
      "zh": "工作实验室",
      "en": "Work Lab"
    },
    "description": {
      "zh": "你的表达与协作更适合解决什么问题？",
      "en": "Which problems suit your way of communicating and collaborating?"
    }
  }
];
