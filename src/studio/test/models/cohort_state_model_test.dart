import 'package:flutter_test/flutter_test.dart';
import 'package:qtclass_studio/models/cohort_state.dart';

void main() {
  group('CohortState 班级展示模型', () {
    test('三态标签与 lite 的 COHORT_STATUS_LABEL 一致', () {
      expect(CohortPhase.recruiting.label, '招生中');
      expect(CohortPhase.running.label, '进行中');
      expect(CohortPhase.closed.label, '已结课');
      expect(CohortPhase.values, hasLength(3));
    });

    test('无事实字段 toJson 不写空键；往返无损（provider 字段名 status）', () {
      const c = CohortState(
        id: 'ai-office-1',
        course: 'AI办公',
        name: '首期',
        phase: CohortPhase.recruiting,
        start: '11 月 27 日',
      );
      final json = c.toJson();
      expect(json['status'], 'recruiting');
      expect(json.containsKey('phase'), isFalse);
      expect(json.containsKey('quota'), isFalse);
      expect(json.containsKey('window'), isFalse);
      expect(CohortState.fromJson(json).toJson(), json);
    });

    test('兼容旧字段 phase；非法 status 名回退招生中', () {
      expect(
        CohortState.fromJson({
          'id': 'z-1',
          'course': 'AI编程',
          'name': '首期',
          'phase': 'running',
        }).phase,
        CohortPhase.running,
      );
      final c = CohortState.fromJson({
        'id': 'z-1',
        'course': 'AI编程',
        'name': '首期',
      });
      expect(c.phase, CohortPhase.recruiting);
    });
  });
}
