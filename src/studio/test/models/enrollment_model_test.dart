import 'package:flutter_test/flutter_test.dart';
import 'package:qtclass_studio/models/enrollment.dart';

void main() {
  group('Enrollment', () {
    test('来自 provider 的字段一一对上', () {
      final e = Enrollment.fromJson({
        'subject': 'e5ed858a-999e',
        'username': 'e2e-student',
        'classId': 'ai-programming-1',
        'createdAt': '2026-12-08T13:04:03.242321756Z',
      });

      expect(e.subject, 'e5ed858a-999e');
      expect(e.username, 'e2e-student');
      expect(e.classId, 'ai-programming-1');
      expect(e.createdAt, isNotNull);
    });

    test('缺字段不抛异常，时间解析不了留空', () {
      final e = Enrollment.fromJson({
        'classId': 'ai-programming-1',
        'createdAt': '不是时间',
      });

      expect(e.subject, '');
      expect(e.username, '');
      expect(e.createdAt, isNull);
    });
  });

  group('EnrollmentBoard', () {
    final board = EnrollmentBoard(
      rows: [
        Enrollment(
          subject: 's2',
          username: 'late',
          classId: 'ai-creative-1',
          createdAt: DateTime.utc(2026, 12, 8, 10),
        ),
        Enrollment(
          subject: 's1',
          username: 'early',
          classId: 'ai-creative-1',
          createdAt: DateTime.utc(2026, 12, 8, 9),
        ),
        Enrollment(
          subject: 's3',
          username: 'other',
          classId: 'ai-office-1',
          createdAt: DateTime.utc(2026, 12, 8, 11),
        ),
      ],
      counts: {'ai-creative-1': 2, 'ai-office-1': 1},
    );

    test('按班取明细，早的在前', () {
      expect(board.ofClass('ai-creative-1').map((e) => e.username), [
        'early',
        'late',
      ]);
    });

    test('没有报名的班给空列表，不是 null', () {
      expect(board.ofClass('no-such'), isEmpty);
    });

    test('空视图也是可用对象', () {
      expect(EnrollmentBoard.empty.ofClass('ai-creative-1'), isEmpty);
      expect(EnrollmentBoard.empty.counts, isEmpty);
    });
  });
}
