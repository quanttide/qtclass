import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:qtclass_studio/services/enrollment_api.dart';

EnrollmentApi apiWith(
  MockClient client, {
  String? token = 'jwt-1',
  String baseUrl = 'http://gw/qtclass',
}) => EnrollmentApi(
  client: client,
  baseUrl: baseUrl,
  tokenProvider: () async => token,
);

void main() {
  group('EnrollmentApi', () {
    test('带 Bearer 取报名视图，明细与计数分开解析', () async {
      late http.Request seen;
      final client = MockClient((req) async {
        seen = req;
        return http.Response(
          jsonEncode({
            'enrollments': [
              {
                'subject': 's1',
                'username': 'alice',
                'classId': 'ai-programming-1',
                'createdAt': '2026-12-08T10:00:00Z',
              },
            ],
            'counts': {'ai-programming-1': 1},
          }),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final board = await apiWith(client).fetch();

      expect(seen.url.path, '/qtclass/admin/enrollments');
      expect(seen.headers['Authorization'], 'Bearer jwt-1');
      expect(board.rows.single.username, 'alice');
      expect(board.counts['ai-programming-1'], 1);
    });

    test('classId 过滤走查询参数', () async {
      late http.Request seen;
      final client = MockClient((req) async {
        seen = req;
        return http.Response(
          jsonEncode({'enrollments': [], 'counts': {}}),
          200,
        );
      });

      await apiWith(client).fetch(classId: 'ai-creative-1');

      expect(seen.url.queryParameters['classId'], 'ai-creative-1');
    });

    test('没登录直接抛 401，不发请求', () async {
      var called = false;
      final client = MockClient((_) async {
        called = true;
        return http.Response('{}', 200);
      });

      await expectLater(
        apiWith(client, token: null).fetch(),
        throwsA(
          isA<EnrollmentApiException>().having(
            (e) => e.needsLogin,
            'needsLogin',
            true,
          ),
        ),
      );
      expect(called, isFalse);
    });

    test('403 表示不是管理员，文案说清楚', () async {
      final client = MockClient(
        (_) async => http.Response('{"error":"admin required"}', 403),
      );

      await expectLater(
        apiWith(client).fetch(),
        throwsA(
          isA<EnrollmentApiException>()
              .having((e) => e.needsAdmin, 'needsAdmin', true)
              .having((e) => e.message, 'message', contains('不是管理员')),
        ),
      );
    });

    test('其它错误码报 HTTP 状态，不冒充成功', () async {
      final client = MockClient((_) async => http.Response('', 502));

      await expectLater(
        apiWith(client).fetch(),
        throwsA(
          isA<EnrollmentApiException>().having((e) => e.status, 'status', 502),
        ),
      );
    });
  });
}
