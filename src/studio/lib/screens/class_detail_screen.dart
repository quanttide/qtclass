import 'package:flutter/material.dart';

import '../models/class_state.dart';
import '../models/enrollment.dart';
import '../services/auth_events.dart';
import '../services/class_api.dart';
import '../services/course_service.dart';
import '../services/enrollment_api.dart';
import '../theme/studio_theme.dart';
import '../widgets/common/state_views.dart';
import '../widgets/common/status_tag.dart';
import '../widgets/common/studio_page.dart';
import 'login_screen.dart';

String _fmtTime(DateTime? time) {
  if (time == null) return '—';
  final d = time.toLocal();
  String two(int v) => v.toString().padLeft(2, '0');
  return '${d.year}-${two(d.month)}-${two(d.day)} ${two(d.hour)}:${two(d.minute)}';
}

/// 工作台 · 班级详情 — 展示一个班级的开班计划、招生信息与报名情况。
///
/// 公开班级信息不需要登录即可浏览；报名名单需要管理员身份，
/// 未登录时提示登录，不阻断公开信息。班级状态与字段由学习云写入面管理，本页只读。
class ClassDetailScreen extends StatefulWidget {
  const ClassDetailScreen({
    super.key,
    required this.classId,
    this.classApi,
    this.enrollmentApi,
  });

  final String classId;
  final ClassApi? classApi;
  final EnrollmentApi? enrollmentApi;

  @override
  State<ClassDetailScreen> createState() => _ClassDetailScreenState();
}

class _ClassDetailScreenState extends State<ClassDetailScreen> {
  late final ClassApi _classApi = widget.classApi ?? ClassApi();
  late final EnrollmentApi _api = widget.enrollmentApi ?? EnrollmentApi();

  ClassState? _class;
  bool _classLoading = true;
  String? _classError;

  EnrollmentBoard? _board;
  bool _boardLoading = true;
  String? _boardError;
  bool _needsAdmin = false;
  bool _needsLogin = false;

  @override
  void initState() {
    super.initState();
    AuthEvents.revision.addListener(_onAuthChanged);
    _loadClass();
    _loadBoard();
  }

  @override
  void dispose() {
    AuthEvents.revision.removeListener(_onAuthChanged);
    super.dispose();
  }

  void _onAuthChanged() {
    if (mounted) _loadBoard();
  }

  Future<void> _loadClass() async {
    setState(() {
      _classLoading = true;
      _classError = null;
    });
    try {
      final rows = await _classApi.fetch();
      if (!mounted) return;
      final match = rows.where((c) => c.id == widget.classId);
      setState(() {
        _class = match.isEmpty ? null : match.first;
        _classLoading = false;
      });
    } on ClassApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _classError = e.message;
        _classLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _classError = '班级加载失败，请稍后重试';
        _classLoading = false;
      });
    }
  }

  Future<void> _loadBoard() async {
    setState(() {
      _boardLoading = true;
      _boardError = null;
    });
    try {
      final board = await _api.fetch();
      if (!mounted) return;
      setState(() {
        _board = board;
        _needsAdmin = false;
        _needsLogin = false;
        _boardLoading = false;
      });
    } on EnrollmentApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _board = null;
        _boardError = e.message;
        _needsAdmin = e.needsAdmin;
        _needsLogin = e.needsLogin;
        _boardLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _board = null;
        _boardError = '报名数据加载失败，请稍后重试';
        _boardLoading = false;
      });
    }
  }

  Future<bool> _login() async {
    final ok = await Navigator.of(
      context,
      rootNavigator: true,
    ).push<bool>(MaterialPageRoute(builder: (_) => const LoginScreen()));
    if (ok == true) {
      await _loadClass();
      await _loadBoard();
      return true;
    }
    return false;
  }

  String _labelOf(ClassState c) =>
      '${CourseService.byId(c.course)?.name ?? c.course} · ${c.name}';

  static StatusTone _toneOf(ClassPhase phase) => switch (phase) {
    ClassPhase.recruiting => StatusTone.info,
    ClassPhase.running => StatusTone.brand,
    ClassPhase.closed => StatusTone.neutral,
  };

  void _snack(String message) {
    if (!mounted) return;
    ScaffoldMessenger.of(
      context,
    ).showSnackBar(SnackBar(content: Text(message)));
  }

  Future<void> _showRoster(ClassState c) async {
    var board = _board;
    if (board == null && (_needsLogin || _needsAdmin)) {
      await _login();
      board = _board;
    }
    if (!mounted) return;
    if (board == null) {
      _snack(_boardError ?? '报名数据未加载');
      return;
    }
    final rows = board.ofClass(c.id);
    final label = _labelOf(c);
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('报名名单 · $label'),
        content: SizedBox(
          width: 420,
          child: rows.isEmpty
              ? const Text('还没有人报名')
              : ListView(
                  shrinkWrap: true,
                  children: [
                    for (final r in rows)
                      ListTile(
                        dense: true,
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          r.username.isEmpty ? r.subject : r.username,
                        ),
                        subtitle: Text(
                          '${r.subject} · ${_fmtTime(r.createdAt)}',
                        ),
                      ),
                  ],
                ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('关闭'),
          ),
        ],
      ),
    );
  }

  Widget _fieldRow(String label, String? value) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 3),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: 80,
          child: Text(
            label,
            style: const TextStyle(fontSize: 13, color: StudioColors.muted),
          ),
        ),
        Expanded(
          child: Text(
            value ?? '—',
            style: const TextStyle(fontSize: 13, color: StudioColors.text),
          ),
        ),
      ],
    ),
  );

  @override
  Widget build(BuildContext context) {
    final cls = _class;
    return StudioPage(
      title: cls == null ? '班级' : '班级 / ${_labelOf(cls)}',
      description: '开班计划、招生与学员',
      children: [
        BackLink(label: '返回班级列表', onPressed: () => Navigator.of(context).pop()),
        if (_classLoading)
          const LoadingView('班级加载中…')
        else if (_classError != null)
          ErrorView(message: _classError!, onRetry: _loadClass)
        else if (cls == null)
          const EmptyView('未找到该班级')
        else
          _buildDetail(context, cls),
      ],
    );
  }

  Widget _buildDetail(BuildContext context, ClassState cls) {
    final count = _board?.counts[cls.id] ?? 0;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: StudioColors.surface,
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: StudioColors.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  _labelOf(cls),
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: StudioColors.text,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              StatusTag(label: cls.phase.label, tone: _toneOf(cls.phase)),
            ],
          ),
          const SizedBox(height: 10),
          _buildEnrollmentSummary(context, cls, count),
          const SizedBox(height: 12),
          const Divider(height: 1),
          const SizedBox(height: 12),
          _fieldRow('开班', cls.start),
          _fieldRow('限额', cls.quota),
          _fieldRow('报名窗口', cls.window),
          _fieldRow('报名条件', cls.apply),
          const SizedBox(height: 12),
          const Divider(height: 1),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton(
                onPressed: () => _showRoster(cls),
                child: const Text('看名单'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildEnrollmentSummary(
    BuildContext context,
    ClassState cls,
    int count,
  ) {
    if (_boardLoading) {
      return const Text(
        '报名加载中…',
        style: TextStyle(fontSize: 13, color: StudioColors.muted),
      );
    }
    if (_boardError != null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            _boardError!,
            style: TextStyle(
              fontSize: 13,
              color: Theme.of(context).colorScheme.error,
            ),
          ),
          Wrap(
            spacing: 8,
            children: [
              TextButton(onPressed: _loadBoard, child: const Text('重试')),
              if (_needsLogin || _needsAdmin)
                TextButton(onPressed: _login, child: const Text('管理员登录')),
            ],
          ),
        ],
      );
    }
    return Text(
      '报名 $count 人',
      style: const TextStyle(fontSize: 13, color: StudioColors.muted),
    );
  }
}
