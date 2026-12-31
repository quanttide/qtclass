import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:qtclass_studio/models/cohort_state.dart';
import 'package:qtclass_studio/services/cohort_api.dart';

CohortApi apiWith(MockClient client, {String baseUrl = 'http://gw/qtclass'}) =>
    CohortApi(client: client, baseUrl: baseUrl);

final _cohorts = [
  {
    'id': 'demo-1',
    'course': 'demo-code',
    'name': '首期',
    'status': 'running',
    'start': '示例开班日',
    'quota': '免费 3~5 名',
    'signup': {'label': '示例入口', 'href': 'https://example.com/entry'},
  },
];

void main() {
  group('CohortApi', () {
    test('fetch 解析 provider 班级载荷（status → phase，忽略未知字段）', () async {
      late http.Request seen;
      final client = MockClient((req) async {
        seen = req;
        return http.Response(
          jsonEncode(_cohorts),
          200,
          headers: {'content-type': 'application/json'},
        );
      });

      final rows = await apiWith(client).fetch();

      expect(seen.url.path, '/qtclass/cohorts');
      expect(rows, hasLength(1));
      expect(rows.single.id, 'demo-1');
      expect(rows.single.course, 'demo-code');
      expect(rows.single.phase, CohortPhase.running);
      expect(rows.single.quota, '免费 3~5 名');
    });

    test('fetch 非 200 报错，不冒充空列表', () async {
      final client = MockClient((_) async => http.Response('', 503));
      await expectLater(
        apiWith(client).fetch(),
        throwsA(
          isA<CohortApiException>().having((e) => e.status, 'status', 503),
        ),
      );
    });
  });
}
