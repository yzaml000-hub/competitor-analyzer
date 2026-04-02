/**
 * 竞品功能分析引擎 v4
 *
 * 核心设计原则：
 *   - 动态领域识别：自动从输入文本判断产品所属领域，选择对应维度库
 *   - 非对称视角：区分"我方产品"和"竞品"，所有分析以我方为主视角
 *   - 强度细分：不只看"有没有"，还看"强不强"（基础支持 vs 深度支持）
 *   - 关键词自动扩展：同义词扩展补充匹配库
 *   - 机会点分类：必须有 / 差异化机会 / 潜在空白 / 守住优势 / 关注动向
 */

// ─── 强度等级定义 ────────────────────────────────
const STRENGTH = {
  deep:    { score: 4, label: '深度支持', short: '深度', color: '#22c55e', bg: 'rgba(34,197,94,0.15)',  border: 'rgba(34,197,94,0.35)'  },
  basic:   { score: 3, label: '基础支持', short: '基础', color: '#4f8ef7', bg: 'rgba(79,142,247,0.15)', border: 'rgba(79,142,247,0.35)' },
  mention: { score: 2, label: '仅提及',   short: '提及', color: '#f59e0b', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)'  },
  none:    { score: 1, label: '不支持',   short: '无',   color: '#4b5563', bg: 'rgba(75,85,99,0.1)',    border: 'rgba(75,85,99,0.2)'    }
};

// ─── 机会点类型定义 ──────────────────────────────
const OPP_TYPES = {
  must:       { label: '必须有',     icon: '⚡', color: '#ef4444', desc: '所有竞品都在做，不做就掉队' },
  diff:       { label: '差异化机会', icon: '🎯', color: '#4f8ef7', desc: '头部在做，有机会建立壁垒'   },
  blank:      { label: '潜在空白',   icon: '🔭', color: '#a855f7', desc: '无人深耕，可能是蓝海'       },
  defend:     { label: '守住优势',   icon: '🏰', color: '#22c55e', desc: '我方领先，需持续加深护城河' },
  watch:      { label: '关注动向',   icon: '👀', color: '#f59e0b', desc: '竞品在加速，需警惕追赶'     }
};

// ═══════════════════════════════════════════════════
// 领域维度库
// ═══════════════════════════════════════════════════

// ─── 内容安全领域 ────────────────────────────────
const DIMENSIONS_CONTENT_SECURITY = [
  {
    id: 'text_detect', name: '文本内容检测', icon: '📝', weight: 1.0,
    desc: '涉政、涉黄、暴恐、违禁词、广告违规等文本违规识别',
    depthHint: '基础：关键词过滤；深度：语义理解+上下文关联+大模型双向检测',
    synonyms: {
      deep:   ['语义理解', '上下文关联', '大模型输入检测', '大模型输出检测', '双向检测', '流式检测', '正负向语义', '意识形态检测', '违禁词库'],
      basic:  ['文本审核', '文本检测', '涉政检测', '涉黄检测', '暴恐检测', '广告违规', '辱骂检测', '垃圾信息', '自定义关键词', '文本内容安全'],
      mention:['内容识别', '文字检测', '敏感词', '关键词过滤']
    },
    keywords: {
      deep:   ['语义理解', '上下文关联', '大模型输入输出', '双向检测', '流式检测', '正负向语义判断', '意识形态错误'],
      basic:  ['文本审核', '涉政', '涉黄', '暴恐', '广告违规', '辱骂', '垃圾信息', '自定义关键词', '违禁词'],
      mention:['文本检测', '内容识别', '敏感词']
    }
  },
  {
    id: 'image_detect', name: '图片内容检测', icon: '🖼️', weight: 1.0,
    desc: '图片鉴黄、鉴政、鉴暴、OCR文字识别、AI生成图检测',
    depthHint: '基础：图片分类识别；深度：OCR+人脸识别+LOGO识别+AI生成图鉴别',
    synonyms: {
      deep:   ['OCR识别', 'OCR', '人脸识别', 'LOGO识别', 'AI生成图', 'AI生成图识别', '图片溯源', '以图搜图'],
      basic:  ['图片审核', '图片检测', '图片鉴黄', '鉴黄', '鉴政', '鉴暴', '图像识别', '图片内容安全', '色情图片', '暴恐图片'],
      mention:['图片识别', '图像检测', '图片过滤']
    },
    keywords: {
      deep:   ['OCR', '人脸识别', 'LOGO识别', 'AI生成图', '图片溯源'],
      basic:  ['图片审核', '图片检测', '鉴黄', '鉴政', '鉴暴', '图像识别'],
      mention:['图片识别', '图像检测']
    }
  },
  {
    id: 'video_audio', name: '音视频审核', icon: '🎬', weight: 1.0,
    desc: '视频逐帧审核、直播流实时检测、语音转文字、Deepfake识别',
    depthHint: '基础：视频抽帧检测；深度：直播实时流+语音识别+Deepfake深度伪造识别',
    synonyms: {
      deep:   ['直播流审核', '实时流审核', '直播实时', '深度伪造', 'Deepfake', 'deepfake', '语音转文字', '音轨检测', '逐帧审核', '关键帧审核'],
      basic:  ['视频审核', '音视频审核', '视频检测', '音频检测', '视频内容安全', '语音检测', '视频鉴黄'],
      mention:['视频识别', '音频识别', '视频过滤']
    },
    keywords: {
      deep:   ['直播流', '实时流', 'Deepfake', '深度伪造', '语音转文字', '逐帧', '关键帧', '音轨检测'],
      basic:  ['视频审核', '音视频审核', '视频检测', '音频检测', '语音检测'],
      mention:['视频识别', '音频识别']
    }
  },
  {
    id: 'aigc_security', name: 'AIGC内容安全', icon: '🤖', weight: 1.0,
    desc: 'AI生成内容识别、Prompt安全过滤、大模型输入输出防护',
    depthHint: '基础：AI生成内容标记；深度：Prompt注入/越狱检测+大模型双向安全围栏+溯源水印',
    synonyms: {
      deep:   ['Prompt注入', 'prompt注入', '越狱检测', '越狱', '注入攻击', '敏感话题熔断', '安全围栏', '大模型安全', '输入输出安全', 'AIGC溯源', 'AI溯源', '内容水印', '隐式水印', 'AI生成内容识别', 'AI生成内容标识'],
      basic:  ['AIGC', 'AI生成', '文生图', 'Prompt安全', 'prompt安全', 'AI内容安全', 'AIGC检测', 'AI检测', '生成内容审核'],
      mention:['AI安全', '生成式AI', '大模型', 'LLM']
    },
    keywords: {
      deep:   ['Prompt注入', '越狱检测', '注入攻击', '敏感话题熔断', '安全围栏', 'AIGC溯源', '内容水印', '隐式水印', 'AI生成内容识别'],
      basic:  ['AIGC', 'AI生成', '文生图', 'Prompt安全', 'AIGC检测'],
      mention:['AI安全', '大模型安全', 'LLM']
    }
  },
  {
    id: 'strategy_engine', name: '策略配置引擎', icon: '⚙️', weight: 0.9,
    desc: '自定义词库、审核策略版本管理、场景化分级、灰度发布',
    depthHint: '基础：黑白名单词库；深度：自定义模型训练+多套策略并行+灰度发布+版本管理',
    synonyms: {
      deep:   ['自定义模型训练', '模型训练', '样本训练', '专属识别模型', '多套策略', '策略版本管理', '灰度发布', '场景化分级', '分级审核'],
      basic:  ['自定义词库', '黑名单', '白名单', '词库', '审核策略', '策略配置', '自定义规则'],
      mention:['规则配置', '策略管理', '词库管理']
    },
    keywords: {
      deep:   ['自定义分类模型', '模型训练', '样本训练', '多套策略', '策略版本管理', '灰度发布', '场景化分级'],
      basic:  ['自定义词库', '黑名单', '白名单', '审核策略', '策略配置'],
      mention:['规则配置', '策略管理']
    }
  },
  {
    id: 'human_review', name: '人工审核平台', icon: '👥', weight: 0.9,
    desc: '机器+人工双层审核、任务分配、质检、审核团队管理',
    depthHint: '基础：人工复核入口；深度：任务分配+质检+数据统计+企业自建审核团队',
    synonyms: {
      deep:   ['任务分配', '质检', '审核团队', '企业自建', '人工兜底', '双层审核', '机器+人工', '机器人工'],
      basic:  ['人工审核', '人工复核', '人工复审', '人工审核平台', '人工审核系统'],
      mention:['人工', '审核员', '人工干预']
    },
    keywords: {
      deep:   ['任务分配', '质检', '审核团队', '企业自建审核', '双层审核', '人工兜底'],
      basic:  ['人工审核', '人工复核', '人工复审', '人工审核平台'],
      mention:['人工', '审核员']
    }
  },
  {
    id: 'compliance', name: '合规与私有化', icon: '🔒', weight: 0.9,
    desc: '监管数据直连、私有化部署、行业合规（金融/政府/医疗）',
    depthHint: '基础：数据加密传输；深度：私有化部署+监管黑名单直连+合规备案辅导',
    synonyms: {
      deep:   ['私有化部署', '私有化', '本地化部署', '数据本地化', '监管数据直连', '黑名单库同步', '公安黑名单', '网信办', '合规备案', '算法备案', '大模型备案', '备案辅导', '等保'],
      basic:  ['合规', '数据安全', '安全合规', '金融合规', '政府合规', '医疗合规', '高安全等级'],
      mention:['安全', '合规要求', '监管']
    },
    keywords: {
      deep:   ['私有化部署', '本地化部署', '监管数据直连', '黑名单库同步', '合规备案', '算法备案', '大模型备案', '等保'],
      basic:  ['合规', '数据安全', '安全合规', '金融合规', '高安全等级'],
      mention:['安全', '监管']
    }
  },
  {
    id: 'api_integration', name: 'API与接入能力', icon: '🔌', weight: 0.8,
    desc: 'RESTful API、多语言SDK、同步/异步双模式、生态集成',
    depthHint: '基础：REST API；深度：同步+异步双模式+多语言SDK+云生态原生集成',
    synonyms: {
      deep:   ['同步异步', '同步实时', '异步批量', '双模式', '多语言SDK', 'Java SDK', 'Python SDK', 'Go SDK', '云生态集成', '原生对接', 'OSS集成', '视频点播集成'],
      basic:  ['API', 'RESTful', 'SDK', '接入', 'API接入', 'SDK接入', '开放API'],
      mention:['接口', '对接', '集成']
    },
    keywords: {
      deep:   ['同步', '异步', '双模式', 'Java', 'Python', 'PHP', 'Node.js', 'Go', '云生态', '原生对接'],
      basic:  ['API', 'RESTful', 'SDK', 'API接入'],
      mention:['接口', '对接']
    }
  },
  {
    id: 'stats_ops', name: '运营统计与报表', icon: '📊', weight: 0.7,
    desc: '审核量/通过率/拦截率统计、自定义报表、风险趋势分析',
    depthHint: '基础：基础数据统计；深度：实时统计+自定义报表+风险趋势分析+内容运营控制台',
    synonyms: {
      deep:   ['实时统计', '自定义报表', '风险趋势', '内容风险趋势', '拦截率', '通过率', '审核量统计', '运营控制台', '数据大屏'],
      basic:  ['统计', '报表', '数据统计', '审核统计', '运营统计'],
      mention:['数据', '报告', '分析']
    },
    keywords: {
      deep:   ['实时统计', '自定义报表', '风险趋势', '拦截率', '通过率', '运营控制台'],
      basic:  ['统计', '报表', '数据统计', '审核统计'],
      mention:['数据', '分析']
    }
  }
];

// ─── 协作办公领域 ────────────────────────────────
const DIMENSIONS_COLLAB = [
  {
    id: 'im', name: '即时通讯', icon: '💬', weight: 1.0,
    desc: '单聊、群聊、消息管理、已读回执等基础沟通能力',
    depthHint: '基础：收发消息；深度：话题讨论、消息转任务、跨组织沟通',
    synonyms: {
      deep:   ['话题讨论', '消息转任务', '跨组织沟通', '频道', '子话题', '消息提醒', '已读未读'],
      basic:  ['即时通讯', '即时消息', '单聊', '群聊', '私信', '消息', '通讯', '聊天', 'IM', '内部沟通'],
      mention:['沟通', '联系', '通知', '提醒']
    },
    keywords: {
      deep:   ['话题讨论', '消息转任务', '与微信互通', 'DING消息', '已读回执'],
      basic:  ['即时通讯', '单聊', '群聊', '消息', '通讯', '聊天'],
      mention:['沟通', '联系']
    }
  },
  {
    id: 'meeting', name: '视频会议', icon: '📹', weight: 1.0,
    desc: '在线会议能力，包括人数上限、AI纪要、字幕翻译等',
    depthHint: '基础：视频通话；深度：千人会议+AI纪要+实时字幕+翻译',
    synonyms: {
      deep:   ['千人会议', 'AI纪要', 'AI会议纪要', '自动纪要', '实时字幕', '实时翻译', '同声传译'],
      basic:  ['视频会议', '在线会议', '视频通话', '远程会议', '屏幕共享', '会议录制'],
      mention:['会议', '音视频', '视频', '通话']
    },
    keywords: {
      deep:   ['1000人', 'AI会议纪要', '实时字幕', '实时翻译', '万人会议'],
      basic:  ['视频会议', '在线会议', '屏幕共享', '会议录制'],
      mention:['会议', '音视频']
    }
  },
  {
    id: 'docs', name: '文档协作', icon: '📝', weight: 1.0,
    desc: '在线文档创建、多人实时协作、知识库管理',
    depthHint: '基础：在线编辑；深度：多人实时协作+AI写作+知识库+思维导图',
    synonyms: {
      deep:   ['多人实时协作', 'AI写作', 'AI写作助手', '知识库', '思维导图', '流程图'],
      basic:  ['在线文档', '文档协作', '协作编辑', '文档编辑', '在线编辑', '云文档'],
      mention:['文件', '编辑', '写作', '笔记']
    },
    keywords: {
      deep:   ['多人实时协作', 'AI写作助手', '知识库', '思维导图', '流程图'],
      basic:  ['文档', '协作编辑', '在线编辑'],
      mention:['文件', '编辑']
    }
  },
  {
    id: 'project', name: '项目管理', icon: '📋', weight: 0.9,
    desc: '任务管理、里程碑、OKR目标管理、工时统计',
    depthHint: '基础：任务列表；深度：OKR+里程碑+工时+与文档联动',
    synonyms: {
      deep:   ['OKR', '目标管理', '里程碑', '工时统计', '甘特图', 'Sprint'],
      basic:  ['项目管理', '任务管理', '任务列表', '看板', '进度追踪', '待办'],
      mention:['任务', '项目', '进度', '计划']
    },
    keywords: {
      deep:   ['OKR', '目标管理', '里程碑', '工时统计', '甘特图'],
      basic:  ['项目管理', '任务管理', '看板', '进度追踪'],
      mention:['任务', '项目']
    }
  },
  {
    id: 'approval', name: '审批流程', icon: '✅', weight: 0.8,
    desc: '企业审批流程配置、条件分支、移动端审批',
    depthHint: '基础：标准审批模板；深度：可视化规则引擎+条件分支+版本管理',
    synonyms: {
      deep:   ['可视化流程', '条件分支', '规则引擎', '多级审批', '会签', '并行审批'],
      basic:  ['审批流程', '审批', '工作流', '移动审批', '流程审批'],
      mention:['审核', '流程', '申请']
    },
    keywords: {
      deep:   ['可视化流程配置', '条件分支', '复杂条件'],
      basic:  ['审批流程', '审批', '工作流', '移动审批'],
      mention:['审核', '流程']
    }
  },
  {
    id: 'attendance', name: '考勤管理', icon: '🕐', weight: 0.8,
    desc: '员工考勤、GPS打卡、人脸识别、外勤管理',
    depthHint: '基础：打卡记录；深度：GPS+人脸识别+外勤+IoT硬件',
    synonyms: {
      deep:   ['GPS打卡', 'GPS定位', '人脸识别', '人脸打卡', '外勤管理', '考勤机'],
      basic:  ['考勤', '打卡', '位置打卡', 'Wi-Fi打卡', '考勤管理'],
      mention:['出勤', '签到', '上班']
    },
    keywords: {
      deep:   ['GPS定位', '人脸识别打卡', '外勤管理', '考勤机'],
      basic:  ['考勤', '打卡', '位置打卡'],
      mention:['出勤', '签到']
    }
  },
  {
    id: 'lowcode', name: '低代码/开放平台', icon: '🔧', weight: 0.9,
    desc: '低代码开发、API开放、第三方应用集成',
    depthHint: '基础：应用市场；深度：低代码引擎+自定义机器人+2000+集成',
    synonyms: {
      deep:   ['低代码', '零代码', '无代码', '宜搭', '拖拽开发', '自定义机器人', '开放平台', 'Webhook'],
      basic:  ['API', '开放API', '第三方应用', '连接器', '集成', '应用市场'],
      mention:['扩展', '插件', '对接', '接口']
    },
    keywords: {
      deep:   ['低代码', '宜搭', '开放平台', '自定义机器人', '拖拽式'],
      basic:  ['API', '第三方应用', '连接器', '集成', '应用市场'],
      mention:['扩展', '插件']
    }
  },
  {
    id: 'ai', name: 'AI智能化', icon: '🤖', weight: 1.0,
    desc: 'AI能力赋能，包括智能写作、会议纪要、翻译等',
    depthHint: '基础：AI推荐；深度：AI纪要+字幕+翻译+写作助手全场景覆盖',
    synonyms: {
      deep:   ['AI写作', 'AI纪要', 'AI会议纪要', '实时字幕', '智能翻译', 'AI助手', '大模型', 'Copilot', '智能体'],
      basic:  ['AI', '人工智能', '智能', '自动化', '智能推荐'],
      mention:['自动', '智能', '推荐', '识别']
    },
    keywords: {
      deep:   ['AI写作助手', 'AI会议纪要', '实时字幕', '智能翻译', 'AI智能助手'],
      basic:  ['AI', '智能', '自动化'],
      mention:['自动', '智能推荐']
    }
  },
  {
    id: 'security', name: '安全合规', icon: '🔒', weight: 0.8,
    desc: '数据安全、私有化部署、会话存档、合规监管',
    depthHint: '基础：数据加密；深度：私有化部署+会话全量存档+合规审计',
    synonyms: {
      deep:   ['私有化部署', '会话存档', '消息存档', '全量存档', '合规监管', '审计日志', '等保'],
      basic:  ['数据加密', '安全保障', '企业级安全', '数据安全', '权限管理'],
      mention:['安全', '加密', '合规', '隐私']
    },
    keywords: {
      deep:   ['私有化部署', '会话存档', '消息全量存档', '合规监管', '审计日志'],
      basic:  ['数据加密', '安全保障', '企业级安全'],
      mention:['安全', '加密']
    }
  }
];

// ─── 电商/零售领域 ────────────────────────────────
const DIMENSIONS_ECOMMERCE = [
  {
    id: 'product_mgmt', name: '商品管理', icon: '📦', weight: 1.0,
    desc: '商品上架、SKU管理、库存、价格策略',
    depthHint: '基础：商品上架；深度：多SKU+动态定价+库存预警+跨平台同步',
    synonyms: {
      deep:   ['多SKU', '动态定价', '库存预警', '跨平台同步', '商品模板', '批量上架'],
      basic:  ['商品管理', '商品上架', 'SKU', '库存管理', '价格管理'],
      mention:['商品', '产品', '货品']
    },
    keywords: {
      deep:   ['多SKU', '动态定价', '库存预警', '跨平台同步'],
      basic:  ['商品管理', '商品上架', 'SKU', '库存管理'],
      mention:['商品', '产品']
    }
  },
  {
    id: 'order_mgmt', name: '订单管理', icon: '🛒', weight: 1.0,
    desc: '订单处理、退换货、物流跟踪、售后管理',
    depthHint: '基础：订单列表；深度：自动化处理+退换货流程+物流实时追踪+售后SLA',
    synonyms: {
      deep:   ['自动化处理', '退换货流程', '物流实时追踪', '售后SLA', '订单自动分配'],
      basic:  ['订单管理', '订单处理', '退换货', '物流跟踪', '售后管理'],
      mention:['订单', '购买', '交易']
    },
    keywords: {
      deep:   ['自动化处理', '退换货流程', '物流实时追踪', '售后SLA'],
      basic:  ['订单管理', '订单处理', '退换货', '物流跟踪'],
      mention:['订单', '交易']
    }
  },
  {
    id: 'marketing', name: '营销工具', icon: '📣', weight: 0.9,
    desc: '优惠券、满减、拼团、直播带货等营销能力',
    depthHint: '基础：优惠券/满减；深度：拼团+直播带货+个性化推荐+营销自动化',
    synonyms: {
      deep:   ['拼团', '直播带货', '个性化推荐', '营销自动化', '裂变营销', '私域营销'],
      basic:  ['优惠券', '满减', '促销', '营销工具', '活动管理'],
      mention:['营销', '推广', '活动']
    },
    keywords: {
      deep:   ['拼团', '直播带货', '个性化推荐', '营销自动化'],
      basic:  ['优惠券', '满减', '促销', '营销工具'],
      mention:['营销', '推广']
    }
  },
  {
    id: 'data_analytics', name: '数据分析', icon: '📊', weight: 0.9,
    desc: '销售数据、用户行为分析、经营报表',
    depthHint: '基础：销售报表；深度：用户行为分析+漏斗分析+实时大屏+AI预测',
    synonyms: {
      deep:   ['用户行为分析', '漏斗分析', '实时大屏', 'AI预测', '智能选品'],
      basic:  ['数据分析', '销售报表', '经营分析', '数据统计'],
      mention:['数据', '报表', '分析']
    },
    keywords: {
      deep:   ['用户行为分析', '漏斗分析', '实时大屏', 'AI预测'],
      basic:  ['数据分析', '销售报表', '经营分析'],
      mention:['数据', '报表']
    }
  },
  {
    id: 'customer_service', name: '客服系统', icon: '🎧', weight: 0.8,
    desc: '在线客服、智能机器人、工单系统',
    depthHint: '基础：在线客服；深度：AI机器人+工单系统+全渠道接入+客服质检',
    synonyms: {
      deep:   ['AI机器人', '智能客服', '工单系统', '全渠道接入', '客服质检'],
      basic:  ['在线客服', '客服系统', '客服', '售后服务'],
      mention:['服务', '支持', '咨询']
    },
    keywords: {
      deep:   ['AI机器人', '智能客服', '工单系统', '全渠道接入'],
      basic:  ['在线客服', '客服系统'],
      mention:['服务', '支持']
    }
  }
];

// ═══════════════════════════════════════════════════
// 领域识别器
// ═══════════════════════════════════════════════════

const DOMAIN_SIGNALS = {
  content_security: {
    label: '内容安全',
    signals: ['内容安全', '内容审核', '内容检测', '涉政', '涉黄', '鉴黄', '鉴政', '暴恐', '违禁词',
              'AIGC安全', 'AIGC内容', '大模型安全', 'Prompt', 'prompt', '越狱', '注入攻击',
              'Deepfake', 'deepfake', '深度伪造', 'UGC', '内容风控', '内容合规',
              '审核平台', '人工审核', '机器审核', '内容识别', '违规检测'],
    weight: 2
  },
  collab: {
    label: '协作办公',
    signals: ['即时通讯', '视频会议', '文档协作', '项目管理', '审批流程', '考勤',
              '企业协作', '团队协作', '办公平台', '钉钉', '飞书', '企业微信',
              '在线文档', '知识库', 'OKR', '工时', '打卡'],
    weight: 2
  },
  ecommerce: {
    label: '电商/零售',
    signals: ['电商', '零售', '商品管理', '订单管理', '购物车', 'SKU', '库存',
              '营销工具', '优惠券', '拼团', '直播带货', '店铺', '商家'],
    weight: 2
  }
};

/**
 * 从所有产品的描述文本中识别领域
 * 返回领域ID和对应的DIMENSIONS数组
 */
function detectDomain(products) {
  const allText = products.map(p => (p.name || '') + ' ' + (p.description || '')).join(' ');

  const scores = {};
  Object.entries(DOMAIN_SIGNALS).forEach(([domain, cfg]) => {
    scores[domain] = 0;
    cfg.signals.forEach(sig => {
      if (allText.includes(sig)) scores[domain] += cfg.weight;
    });
  });

  // 找最高分领域
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];

  // 如果最高分 < 2，默认协作办公
  if (!best || best[1] < 2) {
    return { domain: 'collab', label: '协作办公', dimensions: DIMENSIONS_COLLAB };
  }

  const domainMap = {
    content_security: { label: '内容安全', dimensions: DIMENSIONS_CONTENT_SECURITY },
    collab:           { label: '协作办公', dimensions: DIMENSIONS_COLLAB },
    ecommerce:        { label: '电商/零售', dimensions: DIMENSIONS_ECOMMERCE }
  };

  return { domain: best[0], ...domainMap[best[0]], scores };
}

// ─── 关键词自动扩展 ──────────────────────────────
function expandKeywords(text, dim) {
  if (!text) return { expanded: dim.keywords, autoAdded: {} };

  const autoAdded = { deep: [], basic: [], mention: [] };

  ['deep', 'basic', 'mention'].forEach(tier => {
    const existing = new Set([
      ...(dim.keywords.deep   || []),
      ...(dim.keywords.basic  || []),
      ...(dim.keywords.mention|| [])
    ]);
    (dim.synonyms?.[tier] || []).forEach(syn => {
      if (!existing.has(syn) && text.includes(syn)) {
        autoAdded[tier].push(syn);
      }
    });
  });

  // 深度信号词+维度词组合
  const deepSignals = ['深度', '全面', '完整', '智能', '自动', '高级', '专业', '企业级', '全量', '全流程', '一体化'];
  const allKnownWords = new Set([
    ...Object.values(dim.keywords).flat(),
    ...Object.values(dim.synonyms || {}).flat()
  ]);
  const seedWords = [dim.name, ...(dim.keywords.basic || []).slice(0, 2)];
  seedWords.forEach(seed => {
    deepSignals.forEach(signal => {
      const combo = signal + seed;
      if (text.includes(combo) && !allKnownWords.has(combo)) {
        if (!autoAdded.deep.includes(combo)) autoAdded.deep.push(combo);
      }
      const combo2 = seed + signal;
      if (text.includes(combo2) && !allKnownWords.has(combo2)) {
        if (!autoAdded.deep.includes(combo2)) autoAdded.deep.push(combo2);
      }
    });
  });

  const expanded = {
    deep:    [...(dim.keywords.deep    || []), ...autoAdded.deep],
    basic:   [...(dim.keywords.basic   || []), ...autoAdded.basic],
    mention: [...(dim.keywords.mention || []), ...autoAdded.mention]
  };

  return { expanded, autoAdded };
}

// ─── 强度评分 ────────────────────────────────────
function scoreStrength(text, dim) {
  if (!text) return { level: 'none', score: 1, matchedKeywords: [], autoMatchedKeywords: [], confidence: 0 };

  const { expanded, autoAdded } = expandKeywords(text, dim);

  const matched     = { deep: [], basic: [], mention: [] };
  const autoMatched = { deep: [], basic: [], mention: [] };

  ['deep', 'basic', 'mention'].forEach(tier => {
    (dim.keywords[tier] || []).forEach(kw => {
      if (text.includes(kw)) matched[tier].push(kw);
    });
    (autoAdded[tier] || []).forEach(kw => {
      if (text.includes(kw)) {
        matched[tier].push(kw);
        autoMatched[tier].push(kw);
      }
    });
  });

  const dc = matched.deep.length, bc = matched.basic.length, mc = matched.mention.length;

  let level;
  if (dc >= 2 || (dc >= 1 && bc >= 1)) level = 'deep';
  else if (dc === 1 || bc >= 2)         level = 'basic';
  else if (bc === 1 || mc >= 1)         level = 'mention';
  else                                  level = 'none';

  const allMatched     = [...matched.deep,     ...matched.basic,     ...matched.mention];
  const allAutoMatched = [...autoMatched.deep, ...autoMatched.basic, ...autoMatched.mention];
  const confidence     = Math.min(100, Math.round((dc * 4 + bc * 2 + mc) / 10 * 100));

  return {
    level,
    score: STRENGTH[level].score,
    matchedKeywords: allMatched,
    autoMatchedKeywords: allAutoMatched,
    confidence
  };
}

// ─── 核心分析函数 ────────────────────────────────
function analyzeProducts(products, myProductId) {
  if (!products || products.length < 2) return null;

  const myProduct   = products.find(p => p.id === myProductId) || products[0];
  const competitors = products.filter(p => p.id !== myProduct.id);

  // 自动识别领域，选择对应维度
  const { domain, label: domainLabel, dimensions } = detectDomain(products);

  // Step 1: 为每个产品每个维度打强度分
  const matrix = {};
  dimensions.forEach(dim => {
    matrix[dim.id] = {};
    products.forEach(p => {
      matrix[dim.id][p.id] = scoreStrength(p.description, dim);
    });
  });

  // Step 2: 以我方为视角，生成每个维度的竞争态势
  const dimInsights = {};
  dimensions.forEach(dim => {
    const myScore    = matrix[dim.id][myProduct.id].score;
    const compScores = competitors.map(c => ({ ...c, ...matrix[dim.id][c.id] }));
    const maxCompScore = Math.max(...compScores.map(c => c.score));
    const avgCompScore = compScores.reduce((s, c) => s + c.score, 0) / compScores.length;

    let position;
    if (myScore >= maxCompScore + 1)      position = 'lead';
    else if (myScore >= maxCompScore)     position = 'tie_lead';
    else if (myScore >= maxCompScore - 1) position = 'tie';
    else if (myScore >= maxCompScore - 2) position = 'behind';
    else                                  position = 'far_behind';

    const topComp = compScores.reduce((a, b) => a.score > b.score ? a : b);

    dimInsights[dim.id] = {
      myScore, myLevel: matrix[dim.id][myProduct.id].level,
      compScores, maxCompScore, avgCompScore,
      position, topComp,
      gap: myScore - maxCompScore
    };
  });

  // Step 3: 生成机会点
  const opportunities = generateMyOpportunities(myProduct, competitors, matrix, dimInsights, dimensions);

  // Step 4: 综合得分
  const totalScores = {};
  products.forEach(p => {
    totalScores[p.id] = Math.round(
      dimensions.reduce((s, d) => s + matrix[d.id][p.id].score * d.weight, 0) * 10
    ) / 10;
  });

  // Step 5: 我方优势/劣势维度汇总
  const myLeadDims   = dimensions.filter(d => dimInsights[d.id].position === 'lead' || dimInsights[d.id].position === 'tie_lead');
  const myBehindDims = dimensions.filter(d => dimInsights[d.id].position === 'behind' || dimInsights[d.id].position === 'far_behind');
  const myTieDims    = dimensions.filter(d => dimInsights[d.id].position === 'tie');

  return {
    products, myProduct, competitors,
    matrix, dimInsights, opportunities,
    totalScores, myLeadDims, myBehindDims, myTieDims,
    dimensions,
    domain, domainLabel   // 新增：返回识别到的领域
  };
}

// ─── 以我方为视角生成机会点 ──────────────────────
function generateMyOpportunities(myProduct, competitors, matrix, dimInsights, dimensions) {
  const opps = [];

  dimensions.forEach(dim => {
    const ins = dimInsights[dim.id];
    const myS = ins.myScore;
    const maxCompS = ins.maxCompScore;
    const avgCompS = ins.avgCompScore;
    const allCompDeep = competitors.every(c => matrix[dim.id][c.id].score >= 4);
    const anyCompDeep = competitors.some(c => matrix[dim.id][c.id].score >= 4);
    const allWeak = myS <= 2 && maxCompS <= 2;

    if (allCompDeep && myS < 4) {
      opps.push({
        type: 'must', dim: dim.id, dimName: dim.name, dimIcon: dim.icon,
        priority: myS <= 2 ? 'critical' : 'high',
        title: `${dim.name}是行业基线，我方需补齐`,
        situation: `竞品均已深度支持「${dim.name}」，我方当前处于${STRENGTH[matrix[dim.id][myProduct.id].level].label}阶段。`,
        action: `尽快将${dim.name}能力从"${STRENGTH[matrix[dim.id][myProduct.id].level].label}"升级到"深度支持"，否则在该维度将持续失分。`,
        depthHint: dim.depthHint
      });
    }

    if (ins.position === 'lead' && myS >= 4) {
      const weakComps = competitors.filter(c => matrix[dim.id][c.id].score < myS);
      opps.push({
        type: 'defend', dim: dim.id, dimName: dim.name, dimIcon: dim.icon,
        priority: 'high',
        title: `${dim.name}是我方核心壁垒，持续加深`,
        situation: `我方在「${dim.name}」深度领先${weakComps.map(c => c.name).join('、')}，是当前差异化优势。`,
        action: `持续投入${dim.name}，从"深度支持"走向"行业标杆"，拉大与竞品的差距，形成用户迁移成本。`,
        depthHint: dim.depthHint
      });
    }

    if (anyCompDeep && !allCompDeep && myS >= 3) {
      const leadComp = competitors.find(c => matrix[dim.id][c.id].score >= 4);
      opps.push({
        type: 'diff', dim: dim.id, dimName: dim.name, dimIcon: dim.icon,
        priority: 'medium',
        title: `${dim.name}：跟进${leadComp?.name || '头部竞品'}，建立差异化`,
        situation: `${leadComp?.name}已深度布局「${dim.name}」，其他竞品尚未跟上，我方处于基础支持阶段。`,
        action: `参考${leadComp?.name}的做法，结合我方场景做差异化深化，避免被拉开差距的同时找到细分突破口。`,
        depthHint: dim.depthHint
      });
    }

    if (allWeak) {
      opps.push({
        type: 'blank', dim: dim.id, dimName: dim.name, dimIcon: dim.icon,
        priority: 'medium',
        title: `${dim.name}：行业空白，先发可建壁垒`,
        situation: `所有竞品在「${dim.name}」维度均处于弱势（平均分${avgCompS.toFixed(1)}/4），用户需求尚未被充分满足。`,
        action: `评估${dim.name}的真实用户需求，若需求明确，率先深耕可建立先发优势；若需求模糊，先做小规模验证。`,
        depthHint: dim.depthHint
      });
    }

    if (ins.position === 'behind' && anyCompDeep) {
      const threatComp = competitors.filter(c => matrix[dim.id][c.id].score >= 4);
      opps.push({
        type: 'watch', dim: dim.id, dimName: dim.name, dimIcon: dim.icon,
        priority: 'high',
        title: `警惕：${threatComp.map(c => c.name).join('、')}在${dim.name}上领先`,
        situation: `${threatComp.map(c => c.name).join('、')}已在「${dim.name}」建立深度能力，我方落后${Math.abs(ins.gap)}个等级。`,
        action: `制定追赶计划，明确是"跟进补齐"还是"绕开竞争找细分"，避免在该维度持续失血。`,
        depthHint: dim.depthHint
      });
    }
  });

  // 去重（同一维度只保留优先级最高的）
  const seen = new Map();
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  opps.forEach(o => {
    const key = o.dim;
    if (!seen.has(key) || priorityOrder[o.priority] < priorityOrder[seen.get(key).priority]) {
      seen.set(key, o);
    }
  });

  const deduped = Array.from(seen.values());
  const typeOrder = { must: 0, watch: 1, defend: 2, diff: 3, blank: 4 };
  deduped.sort((a, b) => {
    const ta = typeOrder[a.type] ?? 9, tb = typeOrder[b.type] ?? 9;
    if (ta !== tb) return ta - tb;
    const wa = dimensions.find(d => d.id === a.dim)?.weight ?? 0;
    const wb = dimensions.find(d => d.id === b.dim)?.weight ?? 0;
    return wb - wa;
  });

  return deduped;
}

// ─── 竞品动态数据 ────────────────────────────────
const COMPETITOR_DYNAMICS = {
  dingtalk: {
    recentMoves: [
      { date: '2024-Q4', feature: 'AI助理全面上线', signal: '押注AI办公助手，对标飞书AI' },
      { date: '2024-Q3', feature: '低代码宜搭3.0发布', signal: '持续深化低代码，巩固中小企业壁垒' },
      { date: '2024-Q2', feature: '钉钉文档大升级', signal: '补齐文档协作短板，追赶飞书文档' }
    ],
    bet: '押注AI+低代码双轮驱动，重点防守中小企业市场'
  },
  wecom: {
    recentMoves: [
      { date: '2024-Q4', feature: '企微AI客服助手', signal: '将AI能力集中在客户服务场景' },
      { date: '2024-Q3', feature: '客户群SOP升级', signal: '持续深化私域运营，巩固CRM壁垒' },
      { date: '2024-Q2', feature: '与腾讯会议深度打通', signal: '补齐会议能力，减少对外部工具依赖' }
    ],
    bet: '押注微信生态+私域运营，重点服务零售/金融行业'
  }
};

function getCompetitorDynamics(productId) {
  return COMPETITOR_DYNAMICS[productId] || null;
}

if (typeof module !== 'undefined') {
  module.exports = {
    analyzeProducts, detectDomain, scoreStrength, expandKeywords, getCompetitorDynamics,
    DIMENSIONS_CONTENT_SECURITY, DIMENSIONS_COLLAB, DIMENSIONS_ECOMMERCE,
    STRENGTH, OPP_TYPES
  };
}
