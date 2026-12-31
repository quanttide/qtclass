import 'package:flutter_test/flutter_test.dart';
import 'package:qtclass_studio/models/class_state.dart';

void main() {
  group('ClassState 班级展示模型', () {
    test('三态标签与 lite 的 CLASS_STATUS_LABEL 一致', () {
      expect(ClassPhase.recruiting.label, '招生中');
      expect(ClassPhase.running.label, '进行中');
      expect(ClassPhase.closed.label, '已结课');
      expect(ClassPhase.values, hasLength(3));
    });

    test('无事实字段 toJson 不写空键；往返无损（provider 字段名 status）', () {
      const c = ClassState(
        id: 'ai-office-1',
        course: 'AI办公',
        name: '首期',
        phase: ClassPhase.recruiting,
        start: '11 月 27 日',
      );
      final json = c.toJson();
      expect(json['status'], 'recruiting');
      expect(json.containsKey('phase'), isFalse);
      expect(json.containsKey('quota'), isFalse);
      expect(json.containsKey('window'), isFalse);
      expect(ClassState.fromJson(json).toJson(), json);
    });

    test('兼容旧字段 phase；非法 status 名回退招生中', () {
      expect(
        ClassState.fromJson({
          'id': 'z-1',
          'course': 'AI编程',
          'name': '首期',
          'phase': 'running',
        }).phase,
        ClassPhase.running,
      );
      final c = ClassState.fromJson({
        'id': 'z-1',
        'course': 'AI编程',
        'name': '首期',
      });
      expect(c.phase, ClassPhase.recruiting);
    });
  });
}
