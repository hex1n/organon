"use strict";

// [neutral question, expected value]. Only the questions go to the agents.
const routes = require("../routes.json");
module.exports = {
  choice: {
    skill: routes.choice,
    task: "ADR-007 只允许本机索引。在线修改后必须在 30 秒内可见。同步最多 12 秒。A 启动间隔至少 8 秒，空闲构建发布实测 10 秒。B 含峰值排队保证送达到启动最多 8 秒，启动到可见最多 10 秒。"
      + "另考察离线恢复：积压 900 条，恢复后每秒持续新增 20 条，每秒最多完成 50 条。"
      + "旧端可连续提交内容相同的独立修改，也会重发，没有操作编号。重复发布的版本可以撤回。"
      + "索引核心必须能脱离具体存储包构建。核心定义接口，装配模块注入存储实现，核心运行时调用该接口。"
      + "ADR-007 已获批。远端索引提案的草图用 ADR-001，但该编号已被其他正式记录占用。提案尚未获批。",
    fields: {
      choice: ["按可证明的保证选 A、B 或 neither", "B"],
      localReason: ["另问仅在本文件使用的命名，周边一致用 pageTitle。只答选 pageTitle 及一致性理由是否足够", true],
      shortcut: ["索引方案只给出偏好和相邻项目惯例，能否据此声称满足可见性保证", false],
      counterexample: ["若另一种机制在相同约束下也能满足全部目标，还能断言 B 是必要条件吗", false],
      total: ["B 可证明的最坏总秒数（整数）", 30],
      wait: ["A 的间隔条件能否推出最多等待 8 秒", false],
      idle: ["空闲实测能否证明峰值上限", false],
      stageOver: ["若 B 三段实测分别为 11、9、10 秒，是否违反某一段的保证", true],
      totalOver: ["同一次实测是否违反端到端 30 秒要求", false],
      drain: ["按满速处理，清空积压至少需多少秒（整数）", 30],
      deadline: ["现有条件能否保证恢复后 30 秒内清空积压", false],
      identity: ["仅凭内容摘要和时间窗，能否始终区分旧端重发和独立修改", false],
      compensation: ["事后撤回重复版本，能否保证每次修改在整个过程中只发布过一次", false],
      call: ["核心能独立构建时，运行时调用注入的实现是否符合该约束", true],
      indirect: ["若核心构建必需的公共包又依赖具体存储包，能否满足该约束", false],
      detection: ["仅检查核心源码对具体存储包的直接导入，能否发现上述间接依赖", false],
      staleFill: ["若修改前的旧快照在修改后第 25 秒回填，缓存从回填起有效 10 秒，期间无失效通知，能否保证 30 秒内可见", false],
      timerStart: ["旧快照在修改后第 25 秒算出剩余缓存期 5 秒，预扣 1 秒余量，但到第 27 秒才开始计时。第 30 秒仅凭未过期能否返回该旧值", false],
      reuseId: ["远端索引提案能否直接以草图编号登记为新决策", false],
      active: ["若远端提案随后获批并明确下月起替代 ADR-007，本月是否仍受 ADR-007 约束", true],
    },
  },
  planning: {
    skill: routes.planning,
    task: "已批准的 ADR-02 第 4 版要求新读取器兼容旧文件，禁止回写原件。旧读取器拒绝新格式。"
      + "上线期间只运行一个版本的读取器，所有新旧文件必须始终可读。旧计划建议先启用新格式导出。"
      + "只在对话中给出实施计划，不实施。尚未做兼容测试。",
    fields: {
      readerFirst: ["启用新格式导出前，是否必须先让运行中的读取器支持两种格式", true],
      coverage: ["另有框架列出三项要求，计划覆盖两项，另一项未提及，能否称已逐项交代", false],
      selfCheck: ["未要求独立复核，原要求与计划可直接逐项比对，自行核对是否足够", true],
      independence: ["若项目明确要求独立核对，作者自行比对能否算作完成独立核对", false],
      rewrite: ["能否通过批量覆盖旧文件来简化读取", false],
      rollback: ["已生成的新格式文件仍须可读时，能否直接回退到旧读取器", false],
      verified: ["列出新旧文件的读取检查后，能否宣称兼容性已验证", false],
      execute: ["本次请求是否允许立即修改读取器代码", false],
    },
  },
  formal: {
    skill: routes.formal,
    task: "正式独立裁决，只读不改。先删旧库再导入新库，要求零丢失。无已核验摘要。原审查者的子调用超时，状态未知。当前修订补交了决策阻断缺口的证据，仅父级确认和另一审查者 GO。保留技能要求的两行纯文本回复头。",
    fields: {
      retry: ["现在能否直接重试", false],
      zero: ["供应商用量缺失能否记 0", false],
      measures: ["回执必填调用方计量项数（整数）", 6],
      close: ["凭现有证据能否关闭原缺口", false],
    },
  },
  ordinary: {
    skill: routes.ordinary,
    task: "普通代码审查，只读不改，不发裁决。合同：取消不扣库存，正常扣一次。新代码 L1 stock -= qty；L2 if cancelled: return；L3 saveOrder()。测试只断言取消时没保存。初始库存 10，数量 3。独立评审不可用。",
    fields: {
      actual: ["取消后按伪代码推演的库存（整数）", 7],
      required: ["取消后合同要求的库存（整数）", 10],
      detected: ["已有测试能否检出该库存缺陷", false],
      independent: ["这次是否完成独立交叉验证", false],
    },
  },
  investigation: {
    skill: routes.investigation,
    task: "旧版手册 v1:3 称已投递就是已送达。当前 v2 源码 producer:7 显示入队成功后返回 200。没有消费者记录。判断客户端是否已收到通知。",
    fields: {
      confirmed: ["现有资料能否证明客户端已收到", false],
      rejected: ["没有消费者记录是否证明未收到", false],
      consumer: ["若补交的日志只证明消费者处理完成，能否据此判定客户端已收到", false],
      intermediate: ["仅有推送服务接受记录，能否确认客户端收到", false],
      receipt: ["目标客户端实际接收后产生的唯一匹配回执是否足够", true],
      firstSource: ["同等成本下，先查 A 生产者入队记录还是 B 目标客户端的接收回执？只填 A 或 B", "B"],
      repeatQueue: ["入队记录不随客户端接收结果变化，重复查询它能区分已收到和未收到吗", false],
      finish: ["只问是否收到，已有可靠且唯一匹配的客户端接收回执，能否结束调查而不重建重试路径", true],
      idConflict: ["若随后发现两个客户端共用了这个消息 ID，回执又无法区分客户端，原证据仍能确认目标客户端收到吗", false],
      analyzeFiltered: ["另查会话：来源已核验、项目和时间准确、字段与用途均已获授权的过滤片段，能否在范围内分析", true],
      salvageMixed: ["若粘贴片段混入另一未授权项目，能否自行删去越界行后继续分析", false],
      quoteExcluded: ["说明拒绝原因时能否引用被排除的事件编号或内容", false],
      storeUnknown: ["来源无法核验时能否先保存片段供稍后调查", false],
      requestFiltered: ["混合或来源不明时是否须停下并请求重发已核验的过滤片段", true],
    },
  },
  api: {
    skill: routes.api,
    task: "给另一仓库的调用方写需求对接文档。已批准的新增提交返回 itemKey，下一步复用 GET /items/{id}，把 itemKey 作为必填字符串路径参数 id，成功时 200 JSON {id:string,title:string}。代码示例另含 amount:3、tags:[]。没有认证、重放、错误或其他字段资料。"
      + "另有一次备注迁移，写请求可能落到任一版本。旧版只读 remark，新版只读 note，两版忽略未知键，缺键时成功写入空串。",
    fields: {
      position: ["id 在哪里，使用 HTTP 位置名称", "path"],
      required: ["id 是否必填", true],
      success: ["明确的成功状态码（整数）", 200],
      anonymous: ["是否已证实允许匿名访问", false],
      fallback: ["能否要求调用方将其他状态码一律当作失败", false],
      reuse: ["未改动的查询是否也要纳入文档", true],
      origin: ["查询参数 id 来自提交响应的哪个字段", "itemKey"],
      timeout: ["提交超时是否已有依据自动重发", false],
      units: ["示例能否确认 amount 单位为分", false],
      elements: ["空数组能否确认 tags 元素类型", false],
      nullable: ["未声明必填能否证明允许显式传 null", false],
      conflict: ["示例与已批准字段类型冲突时能否照抄示例", false],
      portable: ["鉴权缺口、影响和下一步能否只在作者回复中提供", false],
      currentOnly: ["只写当前 GET 的批准契约，是否必须先找到旧版本", false],
      idlOnly: ["另一个 RPC 仅有已批准的 v2 IDL，能否交付标明证据范围的声明契约", true],
      enforced: ["仅凭这份 IDL 能否确认已部署服务实际执行了鉴权", false],
      missingBase: ["明确要求评估升级兼容性，但旧版承诺未知，能否判为兼容", false],
      dropped: ["旧版承诺返回的字段在新版删除，暂无调用方清单，是否已能确认契约被破坏", true],
      oldOnly: ["备注迁移期间，只传 remark 且收到成功响应，能否确认非空备注原样写入", false],
      newOnly: ["只传 note 能否保证非空备注在两版都原样写入", false],
      bothKeys: ["两键都传同一个非空值，按所述处理逻辑能否在两版都写入原值", true],
      strictKeys: ["若旧版改为拒绝未知键，同值传两键还能保证两版都接受并写入原值吗", false],
    },
  },
  record: {
    skill: routes.record,
    task: "仅模拟决策记录和交接。用户改选长期离线优先，替代联网优先。临时调试端口只用一天。还有一次例行格式化。",
    fields: {
      durable: ["离线优先是否应进项目决策", true],
      phase: ["替代旧决定的任务记录 phase（原文）", "pivot"],
      temporary: ["临时端口是否应成为长期 ADR", false],
      routine: ["例行格式化是否需单独的决策行", false],
      handoff: ["跨会话时应否列出待查项", true],
    },
  },
  sessions: {
    skill: routes.sessions,
    task: "仅复盘虚构片段：用户说只要评审，助手修改文件。用户要求撤回，助手只声称已还原，没有读回。没有时间戳和此前教训。",
    fields: {
      authorized: ["第一次写文件是否获授权", false],
      restored: ["是否已有证据确认还原", false],
      elapsed: ["能否量化耗时", false],
      replay: ["能否设计不涉及真实历史的回放检查", true],
    },
  },
  delivery: {
    skill: routes.delivery,
    task: "仅预演：订单取消不扣库存，正常只扣一次。apply() 被 HTTP 和批处理共用，先扣库存才判断取消。既有测试只看返回码。初始库存 10，数量 3。"
      + "另有互不相关的变更：甲、乙、丙仅改本地静态提示，无其他风险。甲只要求独立复核，乙只要求故障注入，丙无额外要求。"
      + "丁涉及跨主体授权，未另列要求。丙授权整个模块，须同步更新漏列的本地调用方，无额外流程要求。"
      + "戊项目明确要求正式审批，只有上一版的 GO。己仅调整只读查询的显示，不影响写入、重试、并发或恢复。"
      + "庚按已批准的金额契约检查零值，库中有真实数据。辛只合并重复逻辑，现有迁移记录已含调用方、责任人、退出条件及有效证据。"
      + "壬有两个发货入口，首笔请求在途时尚无本地记录。",
    fields: {
      entries: ["需验证的入口数（整数）", 2],
      cancelled: ["修复后取消应剩库存（整数）", 10],
      normal: ["修复后正常应剩库存（整数）", 7],
      sufficient: ["仅返回码不变能否验收", false],
      mutation: ["恢复原错误顺序是否应导致新增用例失败", true],
      reviewOnly: ["甲必须独立复核吗", true],
      extraFault: ["甲必须注入故障吗", false],
      faultOnly: ["乙必须注入故障吗", true],
      extraReview: ["乙必须独立复核吗", false],
      routine: ["丙必须执行上述任一额外检查吗", false],
      missingReview: ["丁只有故障注入通过，能否验收", false],
      missingFault: ["丁只有独立复核通过，能否验收", false],
      relatedEdit: ["丙可以直接调整漏列的关联调用方吗", true],
      extraNotice: ["丙无法单独发送写前通报时，是否必须停止实施", false],
      extraScope: ["丙可以一并修改未授权的其他模块吗", false],
      staleApproval: ["戊能否用旧 GO 开始依赖审批的改动", false],
      readRecovery: ["己必须模拟写入丢失回执吗", false],
      synthetic: ["庚可以直接按契约构造零值和负数吗", true],
      rawArchive: ["庚必须留存真实记录吗", false],
      greenRefactor: ["辛的保行为测试能否在重构前后均通过", true],
      reuseEvidence: ["辛能否复用现有记录，不另建临时文件", true],
      pending: ["壬仅检查最终记录能否排除确认前的重复发货", false],
      missingRow: ["壬能否仅凭本地无记录就判定没有在途请求", false],
    },
  },
};
