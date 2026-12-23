/* =========================================================
   安全教育培训工作台 · 数据模型与基础数据
   依据 GB 45673—2025《危险化学品企业安全生产标准化通用规范》5.4 条
   ========================================================= */
(function (w) {
  'use strict';

  var F = function (k, label, type, extra) {
    var o = { k: k, label: label, type: type || 'text' };
    if (extra) for (var p in extra) o[p] = extra[p];
    return o;
  };

  /* ---------- 枚举 ---------- */
  var ENUM = {
    gender: ['男', '女'],
    employType: ['正式', '劳务派遣', '承包商', '实习'],
    edu: ['初中及以下', '高中', '中专/技校', '大专', '本科', '硕士及以上'],
    title: ['无', '员级', '助理级', '中级', '副高级', '正高级'],
    personStatus: ['在岗', '离岗', '转岗', '离职'],
    postCat: ['主要负责人', '分管安全负责人', '安全总监', '专职安全管理人员', '车间管理', '技术管理', '班组长', '操作岗位', '特种作业', '特种设备', '后勤保障', '其他'],
    courseType: ['三级教育', '日常再培训', '专项培训', '特种作业', '继续教育', '四新培训', '班组活动'],
    planCat: ['三级教育', '日常再培训', '专项'],
    method: ['授课', '实操', '仿真', '线上', '师带徒', '现场观摩'],
    planObj: ['全员', '按岗位', '按人员'],
    planStatus: ['未开始', '进行中', '已完成', '延期', '取消'],
    activityCat: ['事故案例', '操作规程', '应急处置', '隐患排查', '安全分享'],
    specialType: ['三级教育', '转岗教育', '脱岗复岗', '四新培训', '承包商教育', '其他'],
    specialStatus: ['进行中', '已完成', '禁止上岗'],
    certType: ['特种作业操作证', '特种设备作业人员证', '特种设备安全管理人员证', '主要负责人/安全管理人员考核合格证', '注册安全工程师', '其他'],
    assessLevel: ['优秀', '良好', '合格', '不胜任'],
    needStatus: ['待审议', '已采纳', '未采纳'],
    needSource: ['年度调研', '临时需求'],
    needDim: ['岗位能力差距', '法规新要求', '事故教训', '员工自评', '领导要求', '外部检查问题'],
    actResult: ['无', '再培训', '复评', '调整岗位']
  };

  /* ---------- 集合定义（用于通用列表/表单） ---------- */
  var COLLS = {
    people: {
      title: '人员台账',
      single: '人员',
      icon: '人',
      fields: [
        F('code', '工号', 'text', { req: 1, w: 90 }),
        F('name', '姓名', 'text', { req: 1, w: 90 }),
        F('gender', '性别', 'select', { opts: ENUM.gender, w: 60 }),
        F('birth', '出生年月', 'date', { w: 0 }),
        F('id4', '身份证后4位', 'text', { w: 0 }),
        F('deptId', '部门/车间', 'dept', { req: 1, w: 150 }),
        F('areaId', '装置/区域', 'area', { w: 100 }),
        F('postId', '岗位', 'post', { req: 1, w: 150 }),
        F('employType', '用工性质', 'select', { opts: ENUM.employType, w: 90 }),
        F('hireDate', '入职日期', 'date', { w: 110 }),
        F('edu', '学历', 'select', { opts: ENUM.edu, w: 100 }),
        F('major', '专业', 'text', { w: 120 }),
        F('title', '职称', 'select', { opts: ENUM.title, w: 90 }),
        F('certs', '持证情况', 'text', { w: 160, ph: '如：低压电工、叉车、危化品安全作业' }),
        F('phone', '联系电话', 'text', { w: 120 }),
        F('status', '状态', 'select', { opts: ENUM.personStatus, req: 1, w: 70 }),
        F('leaveDate', '离岗/转岗日期', 'date', { w: 0 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['code', 'name', 'deptId', 'postId', 'postCat', 'edu', 'title', 'status'],
      search: ['code', 'name', 'postName'],
      filters: [['deptId', '部门'], ['status', '状态'], ['employType', '用工性质']]
    },
    posts: {
      title: '岗位任职标准',
      single: '岗位',
      icon: '岗',
      fields: [
        F('code', '岗位编号', 'text', { req: 1, w: 100 }),
        F('name', '岗位名称', 'text', { req: 1, w: 160 }),
        F('category', '岗位类别', 'select', { opts: ENUM.postCat, req: 1, w: 130 }),
        F('isKey', '关键岗位', 'checkbox', { w: 90 }),
        F('duty', '一岗一责（岗位安全生产责任）', 'textarea', { w: 0 }),
        F('tasks', '岗位任务清单', 'textarea', { w: 0 }),
        F('std_major', '专业要求', 'text', { w: 160 }),
        F('std_edu', '学历要求', 'select', { opts: ENUM.edu, w: 110 }),
        F('std_title', '职称/资格要求', 'text', { w: 150 }),
        F('std_years', '工作经历年限', 'number', { w: 110 }),
        F('std_specialCert', '特种作业/设备证要求', 'text', { w: 160 }),
        F('std_annualHours', '年度应培学时', 'number', { w: 110 }),
        F('std_knowledge', '能力项·知识', 'textarea', { w: 0 }),
        F('std_skill', '能力项·技能', 'textarea', { w: 0 }),
        F('std_emergency', '能力项·应急', 'textarea', { w: 0 }),
        F('std_physical', '身体条件', 'text', { w: 0 }),
        F('std_contra', '职业禁忌', 'text', { w: 0 })
      ],
      listCols: ['code', 'name', 'category', 'isKey', 'std_edu', 'std_title', 'std_annualHours'],
      search: ['code', 'name', 'category'],
      filters: [['category', '岗位类别']]
    },
    courses: {
      title: '课程库',
      single: '课程',
      icon: '课',
      fields: [
        F('code', '课程编号', 'text', { req: 1, w: 100 }),
        F('name', '课程名称', 'text', { req: 1, w: 200 }),
        F('type', '课程类别', 'select', { opts: ENUM.courseType, req: 1, w: 120 }),
        F('hours', '标准学时', 'number', { w: 90 }),
        F('method', '默认方式', 'select', { opts: ENUM.method, w: 100 }),
        F('goal', '培训目标', 'text', { w: 200 }),
        F('content', '主要内容', 'textarea', { w: 0 })
      ],
      listCols: ['code', 'name', 'type', 'hours', 'method', 'goal'],
      search: ['code', 'name', 'type'],
      filters: [['type', '课程类别']]
    },
    needs: {
      title: '培训需求调研',
      single: '需求',
      icon: '需',
      fields: [
        F('year', '年度', 'number', { req: 1, w: 80 }),
        F('source', '来源', 'select', { opts: ENUM.needSource, w: 110 }),
        F('dimension', '调研维度', 'select', { opts: ENUM.needDim, w: 130 }),
        F('content', '需求内容', 'textarea', { req: 1, w: 0 }),
        F('postId', '涉及岗位', 'post', { w: 160 }),
        F('hours', '建议学时', 'number', { w: 90 }),
        F('status', '处理状态', 'select', { opts: ENUM.needStatus, w: 100 }),
        F('reason', '未采纳理由', 'text', { w: 0 }),
        F('planId', '转入计划', 'plan', { w: 150 })
      ],
      listCols: ['year', 'source', 'dimension', 'content', 'postId', 'hours', 'status'],
      search: ['content'],
      filters: [['year', '年度'], ['status', '处理状态']]
    },
    plans: {
      title: '年度培训计划',
      single: '计划',
      icon: '计',
      fields: [
        F('code', '计划编号', 'text', { req: 1, w: 110 }),
        F('name', '培训项目名称', 'text', { req: 1, w: 220 }),
        F('category', '类别', 'select', { opts: ENUM.planCat, req: 1, w: 100 }),
        F('year', '年度', 'number', { req: 1, w: 80 }),
        F('objType', '对象类型', 'select', { opts: ENUM.planObj, req: 1, w: 100 }),
        F('postIds', '对象岗位', 'posts', { w: 200 }),
        F('personIds', '对象人员', 'people', { w: 200 }),
        F('hours', '学时', 'number', { req: 1, w: 80 }),
        F('method', '培训方式', 'select', { opts: ENUM.method, w: 100 }),
        F('trainer', '讲师', 'text', { w: 100 }),
        F('month', '计划月份', 'number', { w: 90 }),
        F('deptId', '责任部门', 'dept', { w: 140 }),
        F('budget', '经费(元)', 'number', { w: 90 }),
        F('assess', '考核方式', 'text', { w: 120 }),
        F('status', '完成状态', 'select', { opts: ENUM.planStatus, w: 100 })
      ],
      listCols: ['code', 'name', 'category', 'year', 'hours', 'month', 'deptId', 'trainer', 'status'],
      search: ['code', 'name', 'trainer'],
      filters: [['year', '年度'], ['category', '类别'], ['status', '状态'], ['deptId', '责任部门']]
    },
    sessions: {
      title: '培训实施与归档',
      single: '实施记录',
      icon: '实',
      fields: [
        F('title', '培训主题', 'text', { req: 1, w: 220 }),
        F('planId', '对应计划', 'plan', { w: 180 }),
        F('date', '实施日期', 'date', { req: 1, w: 120 }),
        F('place', '地点', 'text', { w: 140 }),
        F('trainer', '主讲人', 'text', { w: 100 }),
        F('attend', '参训人员', 'people', { w: 200 }),
        F('hours', '实际学时', 'number', { w: 90 }),
        F('passLine', '合格线', 'number', { w: 80 }),
        F('m_sign', '签到表', 'checkbox', { w: 0 }),
        F('m_paper', '试卷/实操评分', 'checkbox', { w: 0 }),
        F('m_score', '成绩', 'checkbox', { w: 0 }),
        F('m_eval', '效果评价', 'checkbox', { w: 0 }),
        F('m_photo', '照片', 'checkbox', { w: 0 }),
        F('m_notice', '通知', 'checkbox', { w: 0 }),
        F('m_ppt', '课件', 'checkbox', { w: 0 }),
        F('m_summary', '总结', 'checkbox', { w: 0 }),
        F('eval_reaction', '柯氏·反应层', 'number', { w: 0 }),
        F('eval_learning', '柯氏·学习层', 'number', { w: 0 }),
        F('eval_behavior', '柯氏·行为层', 'number', { w: 0 }),
        F('eval_result', '柯氏·结果层', 'number', { w: 0 }),
        F('summary', '培训小结', 'textarea', { w: 0 })
      ],
      listCols: ['date', 'title', 'planId', 'trainer', 'hours', 'closedFlag'],
      search: ['title', 'trainer', 'place'],
      filters: [['date', '实施日期']]
    },
    activities: {
      title: '班组安全活动',
      single: '活动记录',
      icon: '班',
      fields: [
        F('teamId', '班组', 'dept', { req: 1, w: 140 }),
        F('date', '日期', 'date', { req: 1, w: 120 }),
        F('host', '主持人', 'text', { w: 100 }),
        F('category', '主题类别', 'select', { opts: ENUM.activityCat, w: 110 }),
        F('topic', '活动主题', 'text', { req: 1, w: 200 }),
        F('should', '应到人数', 'number', { w: 90 }),
        F('actual', '实到人数', 'number', { w: 90 }),
        F('absentIds', '缺席人员', 'people', { w: 160 }),
        F('content', '内容摘要', 'textarea', { w: 0 }),
        F('issues', '讨论问题', 'textarea', { w: 0 }),
        F('fixes', '整改事项', 'textarea', { w: 0 }),
        F('photo', '照片/链接', 'text', { w: 0 }),
        F('score', '抽查评分(百分制)', 'number', { w: 110 }),
        F('leaderName', '参加领导', 'text', { w: 110 }),
        F('leaderRole', '领导职务', 'text', { w: 120 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['date', 'teamId', 'category', 'topic', 'actual', 'score', 'leaderName'],
      search: ['topic', 'host', 'leaderName'],
      filters: [['teamId', '班组'], ['category', '主题类别']]
    },
    visitors: {
      title: '外来人员教育培训',
      single: '外来人员',
      icon: '外',
      fields: [
        F('unit', '来访单位', 'text', { req: 1, w: 170 }),
        F('head', '带队/联系人', 'text', { w: 110 }),
        F('count', '人数', 'number', { w: 70 }),
        F('purpose', '来访事由', 'select', { opts: ['参观', '学习', '检查', '供应商', '施工'], req: 1, w: 90 }),
        F('dateIn', '入厂日期', 'date', { req: 1, w: 120 }),
        F('dateOut', '离厂日期', 'date', { w: 120 }),
        F('escort', '陪同人', 'text', { w: 100 }),
        F('eduBy', '教育人', 'text', { w: 100 }),
        F('content', '告知内容', 'textarea', { w: 0 }),
        F('noticeNo', '告知书编号', 'text', { w: 140 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['dateIn', 'unit', 'head', 'count', 'purpose', 'escort', 'eduBy'],
      search: ['unit', 'head', 'escort'],
      filters: [['purpose', '来访事由']]
    },
    specials: {
      title: '特定人员专项培训',
      single: '专项记录',
      icon: '专',
      fields: [
        F('type', '专项类型', 'select', { opts: ENUM.specialType, req: 1, w: 110 }),
        F('personId', '人员', 'person', { req: 1, w: 160 }),
        F('startDate', '启动日期', 'date', { w: 120 }),
        F('s1_date', '厂级·日期', 'date', { w: 0 }),
        F('s1_hours', '厂级·学时', 'number', { w: 0 }),
        F('s1_by', '厂级·教育人', 'text', { w: 0 }),
        F('s1_score', '厂级·成绩', 'number', { w: 0 }),
        F('s2_date', '车间级·日期', 'date', { w: 0 }),
        F('s2_hours', '车间级·学时', 'number', { w: 0 }),
        F('s2_by', '车间级·教育人', 'text', { w: 0 }),
        F('s2_score', '车间级·成绩', 'number', { w: 0 }),
        F('s3_date', '班组级·日期', 'date', { w: 0 }),
        F('s3_hours', '班组级·学时', 'number', { w: 0 }),
        F('s3_by', '班组级·教育人', 'text', { w: 0 }),
        F('s3_score', '班组级·成绩', 'number', { w: 0 }),
        F('mentor', '师带徒·师傅', 'text', { w: 0 }),
        F('mentorEval', '师带徒·评价', 'text', { w: 0 }),
        F('onboardBy', '上岗审批人', 'text', { w: 0 }),
        F('onboardTime', '上岗审批时间', 'date', { w: 0 }),
        F('status', '状态', 'select', { opts: ENUM.specialStatus, w: 110 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['type', 'personId', 'startDate', 's1_hours', 's2_hours', 's3_hours', 'mentor', 'status'],
      search: ['type', 'remark'],
      filters: [['type', '专项类型'], ['status', '状态']]
    },
    certs: {
      title: '证书台账',
      single: '证书',
      icon: '证',
      fields: [
        F('personId', '持证人', 'person', { req: 1, w: 150 }),
        F('type', '证书类型', 'select', { opts: ENUM.certType, req: 1, w: 200 }),
        F('name', '证书/作业项目', 'text', { w: 170 }),
        F('no', '证书编号', 'text', { w: 140 }),
        F('authority', '发证机关', 'text', { w: 150 }),
        F('issue', '发证日期', 'date', { w: 120 }),
        F('expire', '有效期至', 'date', { req: 1, w: 120 }),
        F('reviewCycle', '复审周期(月)', 'number', { w: 110 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['personId', 'type', 'name', 'no', 'authority', 'expire', 'daysLeft'],
      search: ['no', 'name', 'authority'],
      filters: [['type', '证书类型']]
    },
    assessments: {
      title: '履职能力评估',
      single: '评估',
      icon: '评',
      fields: [
        F('year', '评估年度', 'number', { req: 1, w: 90 }),
        F('personId', '被评估人', 'person', { req: 1, w: 160 }),
        F('stdFail', '任职标准不符合项数', 'number', { w: 160 }),
        F('stdBonus', '学历/职称提升加分', 'number', { w: 150 }),
        F('dutyRef', '责任制履职考核得分', 'number', { w: 160 }),
        F('e_self', '自我评价得分', 'number', { w: 130 }),
        F('e_leader', '直属领导评价得分', 'number', { w: 140 }),
        F('e_dept', '部门/车间负责人评价', 'number', { w: 160 }),
        F('e_peer', '协作部门岗位评价均分', 'number', { w: 160 }),
        F('peerCount', '参与评价人数', 'number', { w: 120 }),
        F('action', '结果应用', 'select', { opts: ENUM.actResult, w: 110 }),
        F('approver', '审核人', 'text', { w: 100 }),
        F('remark', '备注', 'textarea', { w: 0 })
      ],
      listCols: ['year', 'personId', 'stdScore', 'dutyScore', 'evalScore', 'total', 'level', 'action'],
      search: ['approver'],
      filters: [['year', '年度'], ['level', '等级']]
    },
    surveys: {
      title: '员工需求问卷',
      single: '问卷',
      icon: '问',
      fields: [
        F('year', '年度', 'number', { w: 80 }),
        F('personId', '填报人', 'person', { w: 150 }),
        F('gap', '自评能力差距', 'textarea', { w: 0 }),
        F('suggest', '培训建议', 'textarea', { w: 0 }),
        F('submitTime', '提交时间', 'text', { w: 140 })
      ],
      listCols: ['year', 'personId', 'gap', 'submitTime'],
      search: ['gap', 'suggest'],
      filters: [['year', '年度']]
    }
  };

  /* ---------- 原始数据（岗位库、课程库、主题库） ---------- */
  var POST_LIB = [
    ['GW-01', '主要负责人', '主要负责人', 1, '化工/化学/安全类大专及以上学历或化工类中级及以上职称；应急管理部门考核合格并每年再培训', '全面负责企业安全生产，组织建立并落实全员安全生产责任制'],
    ['GW-02', '分管安全生产负责人', '分管安全负责人', 1, '同上；具备化工生产实践经验', '协助主要负责人分管安全生产，组织风险管控与隐患治理'],
    ['GW-03', '安全总监', '安全总监', 1, '化工类大专及以上或中级职称，注册安全工程师优先', '统筹安全管理体系运行与监督考核'],
    ['GW-04', '专职安全管理人员', '专职安全管理人员', 1, '中级及以上化工专业技术职称或化工安全类注册安全工程师', '开展日常安全检查、教育培训、作业票证管理、应急管理'],
    ['GW-05', '车间主任', '车间管理', 1, '化工类大专及以上，5年以上化工生产经历', '车间安全生产第一责任人，组织车间级教育、风险辨识与隐患整改'],
    ['GW-06', '工段长', '车间管理', 0, '高中及以上，3年以上本工段经历', '工段范围安全操作与异常处置组织'],
    ['GW-07', '班组长', '班组长', 1, '高中及以上并接受危化品安全培训合格，3年以上操作经历', '班组安全活动组织、交接班、现场作业监护'],
    ['GW-08', '内操（DCS）', '操作岗位', 1, '高中及以上或化工职业教育背景，经危化品安全培训考核合格；涉爆炸危险性化学品装置须化工类大专及以上', 'DCS 监控、工艺参数调整、报警处置、开停车操作'],
    ['GW-09', '外操（现场操作）', '操作岗位', 1, '同上', '现场巡检、机泵切换、取样、异常上报'],
    ['GW-10', '罐区操作工', '操作岗位', 1, '同上', '储罐收付、切水、检尺、防泄漏与防火防爆管理'],
    ['GW-11', '装卸车操作工', '操作岗位', 1, '同上，持危化品装卸相关培训合格', '汽车/火车装卸作业、静电接地、溢流与泄漏防控'],
    ['GW-12', '化验分析工', '操作岗位', 0, '化工分析相关专业中专及以上', '样品采集与化验、试剂管理、分析室安全'],
    ['GW-13', '电气运行与检修', '特种作业', 1, '高中及以上，持低压/高压电工作业证', '电气设备运行维护、检修作业与临时用电管理'],
    ['GW-14', '仪表维护工', '操作岗位', 0, '仪表自动化相关专业中专及以上', '仪表与联锁系统维护、校验、故障处理'],
    ['GW-15', '机修钳工', '操作岗位', 0, '高中及以上，具备钳工技能', '设备检修、动火与受限空间作业配合'],
    ['GW-16', '锅炉/压力容器操作', '特种设备', 1, '持特种设备作业人员证（相应项目）', '锅炉、压力容器、压力管道运行操作'],
    ['GW-17', '叉车司机', '特种设备', 1, '持叉车司机特种设备作业人员证', '厂内物料搬运与装卸'],
    ['GW-18', '消防设施操作员', '特种作业', 1, '持消防设施操作员证', '消防设施巡检、值班与初期火灾处置'],
    ['GW-19', '门卫/保卫', '后勤保障', 0, '初中及以上，经入厂安全教育', '出入厂管理、外来人员登记与告知'],
    ['GW-20', '承包商作业人员', '其他', 1, '经入厂安全教育合格并办理入厂证', '按作业方案施工，遵守作业票与监护要求']
  ];

  var COURSE_LIB = [
    ['KC-01', '安全生产法律法规与企业规章制度', '日常再培训', 4, '授课', '掌握安全生产法、危化品安全管理条例及企业制度要求'],
    ['KC-02', '危险化学品基础知识与MSDS', '日常再培训', 4, '授课', '识別本岗位涉及化学品的危险特性与防护要求'],
    ['KC-03', '岗位操作规程与工艺指标', '日常再培训', 6, '授课', '熟练执行本岗位操作规程与工艺控制指标'],
    ['KC-04', '风险辨识与隐患排查治理', '日常再培训', 4, '授课', '掌握JSA/HAZOP基本方法与隐患上报流程'],
    ['KC-05', '特殊作业许可与监护（动火/受限空间/高处/盲板等）', '专项培训', 6, '授课', '掌握八大特殊作业票证办理与现场监护要求'],
    ['KC-06', '应急处置与自救互救（含空气呼吸器）', '专项培训', 6, '实操', '熟练佩戴正压式空气呼吸器，掌握泄漏、火灾初期处置'],
    ['KC-07', '消防设施器材使用与疏散逃生', '专项培训', 4, '实操', '会使用灭火器、消火栓，熟悉疏散路线'],
    ['KC-08', '典型事故案例警示教育', '日常再培训', 2, '授课', '通过同行业事故案例强化风险意识'],
    ['KC-09', '双重预防机制与安全生产标准化', '日常再培训', 4, '授课', '理解双重预防机制与标准化要素要求'],
    ['KC-10', '危险化学品重大危险源管理', '专项培训', 4, '授课', '掌握重大危险源包保责任与监测预警要求'],
    ['KC-11', '变更管理（MOC）与开停车安全', '专项培训', 4, '授课', '掌握变更申请、风险评估与开停车安全条件确认'],
    ['KC-12', '厂级安全教育（三级教育之一）', '三级教育', 24, '授课', '了解企业概况、安全制度、危险因素与应急知识'],
    ['KC-13', '车间级安全教育（三级教育之二）', '三级教育', 24, '授课', '掌握车间工艺特点、危险源与操作规程'],
    ['KC-14', '班组级安全教育（三级教育之三）', '三级教育', 24, '师带徒', '掌握本岗位操作、设备与应急处置'],
    ['KC-15', '特种作业人员复审培训', '特种作业', 8, '授课', '按取证项目复审要求完成培训与考核'],
    ['KC-16', '新工艺/新技术/新设备/新产品专项培训', '四新培训', 8, '授课', '掌握四新内容的风险与操作要求，考核合格上岗'],
    ['KC-17', '班组安全活动标准动作', '班组活动', 2, '现场观摩', '规范班组活动组织、记录与问题闭环'],
    ['KC-18', '承包商入厂安全教育', '专项培训', 2, '授课', '掌握厂区禁令、作业许可、应急集合点与撤离路线'],
    ['KC-19', '职业健康与劳动防护用品使用', '日常再培训', 2, '实操', '正确选用与佩戴劳动防护用品，识别职业危害'],
    ['KC-20', '安全领导力与责任制履职', '继续教育', 4, '授课', '主要负责人及管理人员履职要求与考核要点']
  ];

  var TOPIC_LIB = {
    '事故案例': ['同行业典型泄漏爆炸事故复盘', '本企业历史未遂事件分析', '承包商作业事故案例', '冬季防冻凝事故案例'],
    '操作规程': ['本岗位操作规程逐条对照', '工艺指标超限处置', '开停车操作步骤演练', '交接班重点事项'],
    '应急处置': ['泄漏应急处置演练', '空气呼吸器佩戴实操', '初期火灾扑救', '人员中毒急救与疏散'],
    '隐患排查': ['现场隐患随手拍讲评', '设备跑冒滴漏排查', '消防通道与器材检查', '作业票证常见问题'],
    '安全分享': ['我的安全经验分享', '身边违章行为剖析', '安全家书/亲情寄语', '安全合理化建议']
  };

  /* ---------- 标准条款对照（5.4） ---------- */
  var CLAUSES = [
    ['5.4.1.1', '识别安全教育和培训需求，确定各岗位具体培训内容，制定并实施年度安全教育和培训计划', '需求调研 / 年度培训计划 / 岗位—课程矩阵', '需求调研表、计划审批单、矩阵表、实施记录'],
    ['5.4.1.2', '对培训效果进行评价，根据评价结果调整和优化培训内容', '实施记录·柯氏四级评价 / 年度复盘', '效果评价表、计划调整记录'],
    ['5.4.1.3', '建立健全从业人员安全教育和培训档案，记录时间、内容、考核结果及复训情况', '一人一档 / 培训实施 / 证书台账', '个人档案卡、学时台账、复训记录'],
    ['5.4.2.1', '结合岗位职责和安全要求，明确专业、学历、职称、工作经历等要求，建立岗位能力标准', '岗位任职标准', '岗位说明书、能力标准清单'],
    ['5.4.2.2', '将岗位能力标准转化为培训目标，确定培训内容和方式', '岗位—课程矩阵', '矩阵表、课程库'],
    ['5.4.3.1', '主要负责人和安全生产管理人员由主管部门考核合格', '证书台账 / 专项培训 / 重大隐患预警', '考核合格证、再培训记录'],
    ['5.4.3.2', '在岗从业人员接受安全教育和培训（法规、标准、制度、规程）', '年度计划 / 实施记录 / 学时统计', '培训记录、学时台账'],
    ['5.4.3.3', '新从业人员厂级、车间级、班组级教育；转岗、脱岗半年以上人员车间级、班组级教育', '三次教育流程 / 转岗脱岗自动触发', '三级教育卡、转岗复岗记录'],
    ['5.4.3.4', '特种作业人员取得相应资格方可上岗', '证书台账 / 持证率预警', '特种作业证、持证台账'],
    ['5.4.3.5', '新工艺、新技术、新设备、新产品投用前专门培训，考核合格上岗', '四新培训专项记录', '四新培训方案与考核记录'],
    ['5.4.3.6', '劳务派遣人员纳入统一管理，按计划开展培训', '人员台账·用工性质 / 计划对象', '派遣人员培训记录'],
    ['5.4.4.1', '承包商入厂教育、进入现场前教育并保存记录', '承包商教育 / 外来人员台账', '入厂教育记录、入厂证、现场前教育记录'],
    ['5.4.4.2', '外来参观、学习、检查及供应商人员安全教育', '外来人员台账 / 安全告知书', '告知书（签字）、登记台账'],
    ['5.4.5.1', '定期开展履职能力评估，不胜任者再培训，考核不合格者调整岗位', '履职能力评估 / 结果应用闭环', '评估表、再培训与调岗记录'],
    ['5.4.5.2', '采取师带徒、实操、仿真、在职教育等方式提升技能', '师带徒记录 / 培训方式统计', '师带徒协议与评价'],
    ['5.4.6.1', '规模以上企业建设并运营安全培训空间', '培训空间台账（制度/课程/场所/线上平台/团队）', '培训空间清单与运行记录'],
    ['5.4.6.2', '培训空间具备制度、课程体系、场所、线上平台、培训团队', '课程库 / 培训团队（讲师）', '课程清单、讲师名单、场地清单'],
    ['5.4.7', '证实方法：查验计划、能力标准、培训档案、取证情况、培训空间', '证据包导出（一键生成检查资料目录）', '本工作台导出成果']
  ];

  var DEFAULT_SETTINGS = {
    company: { name: '××化工有限公司', short: '××化工', loc: '江苏省徐州市', logo: '安' },
    base: { annualHours: 20, mgrHours: 20, newTotal: 72, l1: '', l2: '', l3: '' },
    rules: { certWarnDays: 60, absenceDays: 180, activityPerMonth: 2 },
    assess: { stdFull: 40, deduct: 20, bonusMax: 10, dutyFull: 30, evalSelf: 5, evalLeader: 10, evalDept: 10, evalPeer: 5, peerCount: 10 }
  };

  var DEFAULT_ORG = {
    depts: [
      { id: 'D1', name: '××化工有限公司', type: '公司', parentId: '' },
      { id: 'D2', name: '安全环保部', type: '部门', parentId: 'D1' },
      { id: 'D3', name: '生产技术部', type: '部门', parentId: 'D1' },
      { id: 'D4', name: '合成车间', type: '车间', parentId: 'D1' },
      { id: 'D5', name: '合成工段', type: '工段', parentId: 'D4' },
      { id: 'D6', name: '合成一班', type: '班组', parentId: 'D5' },
      { id: 'D7', name: '合成二班', type: '班组', parentId: 'D5' },
      { id: 'D8', name: '储运车间', type: '车间', parentId: 'D1' },
      { id: 'D9', name: '罐区班', type: '班组', parentId: 'D8' },
      { id: 'D10', name: '装卸班', type: '班组', parentId: 'D8' }
    ],
    areas: [{ id: 'A1', name: '合成装置区' }, { id: 'A2', name: '罐区' }, { id: 'A3', name: '装卸区' }, { id: 'A4', name: '公用工程' }]
  };

  w.SCHEMA = {
    ENUM: ENUM,
    COLLS: COLLS,
    POST_LIB: POST_LIB,
    COURSE_LIB: COURSE_LIB,
    TOPIC_LIB: TOPIC_LIB,
    CLAUSES: CLAUSES,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    DEFAULT_ORG: DEFAULT_ORG,
    COLL_KEYS: Object.keys(COLLS)
  };
})(window);