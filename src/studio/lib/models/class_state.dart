/// 班级展示模型 — class 正本在学习云 `Class`（`GET /classes` 原样下发），
/// studio 只读展示；状态与字段的写入由学习云写入面管理，本端不提供写回。
///
/// 三态与 provider `status` 对齐：招生中 → 进行中 → 已结课；
/// 开班日期 / 限额 / 报名窗口 / 报名条件无事实留空、不编。
class ClassState {
  /// 对齐 lite classes 的 id，如 `ai-programming-1`。
  final String id;

  /// 课程名（对齐 lite 的 course 字段）。
  final String course;

  /// 期名，如「首期」。
  final String name;

  /// 当前状态。
  final ClassPhase phase;

  /// 开班日期，如「11 月 25 日」；无事实为 null。
  final String? start;

  /// 限额，如「免费 3~5 名」；无事实为 null。
  final String? quota;

  /// 报名窗口，如「免费班 11 月 23 日起开放」；无事实为 null。
  final String? window;

  /// 报名条件（交成品口径）；无事实为 null。
  final String? apply;

  const ClassState({
    required this.id,
    required this.course,
    required this.name,
    required this.phase,
    this.start,
    this.quota,
    this.window,
    this.apply,
  });

  /// 从 JSON 构造；无事实字段缺省 null。
  /// 状态取 provider 的 `status`（兼容旧字段名 `phase`）。
  factory ClassState.fromJson(Map<String, dynamic> json) => ClassState(
    id: json['id'] as String,
    course: json['course'] as String? ?? '',
    name: json['name'] as String? ?? '',
    phase: _parsePhase(json['status'] ?? json['phase']),
    start: json['start'] as String?,
    quota: json['quota'] as String?,
    window: json['window'] as String?,
    apply: json['apply'] as String?,
  );

  Map<String, dynamic> toJson() => {
    'id': id,
    'course': course,
    'name': name,
    'status': phase.name,
    if (start != null) 'start': start,
    if (quota != null) 'quota': quota,
    if (window != null) 'window': window,
    if (apply != null) 'apply': apply,
  };
}

ClassPhase _parsePhase(Object? raw) => ClassPhase.values.firstWhere(
  (e) => e.name == raw,
  orElse: () => ClassPhase.recruiting,
);

/// 班级三态（标签与 lite 的 CLASS_STATUS_LABEL 一致）。
enum ClassPhase {
  recruiting('招生中'),
  running('进行中'),
  closed('已结课');

  const ClassPhase(this.label);

  /// 中文标签。
  final String label;
}
