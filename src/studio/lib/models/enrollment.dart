/// 报名记录 — 与 provider 的 `store.Enrollment` 字段一一对应。
///
/// 数据源只有 provider（`GET /admin/enrollments`，需管理员角色）；studio 不存报名，
/// 只做展示面。学员侧报名动作在 lite，本仓不提供。
class Enrollment {
  /// 报名人（身份云 `sub`），不是展示名——展示名可能改，sub 不改。
  final String subject;

  /// 报名时的用户名，留痕用。
  final String username;

  /// 班级 id，对齐 lite cohorts 与 [CohortState.id]。
  final String cohortId;

  /// 报名时间。
  final DateTime? createdAt;

  const Enrollment({
    required this.subject,
    required this.username,
    required this.cohortId,
    this.createdAt,
  });

  factory Enrollment.fromJson(Map<String, dynamic> json) => Enrollment(
        subject: json['subject'] as String? ?? '',
        username: json['username'] as String? ?? '',
        cohortId: json['cohortId'] as String? ?? '',
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '')?.toLocal(),
      );
}

/// 后台一次取回的报名视图：明细 + 各班报名数。
class EnrollmentBoard {
  final List<Enrollment> rows;

  /// 班级 id → 报名条数。不随明细过滤变化，后台看的是全班量。
  final Map<String, int> counts;

  const EnrollmentBoard({required this.rows, required this.counts});

  static const empty = EnrollmentBoard(rows: [], counts: {});

  /// 某班的报名明细，按时间先后（早的在前）。
  List<Enrollment> ofCohort(String cohortId) =>
      rows.where((r) => r.cohortId == cohortId).toList()
        ..sort((a, b) => (a.createdAt ?? DateTime(0)).compareTo(b.createdAt ?? DateTime(0)));
}
