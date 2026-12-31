import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/class_state.dart';
import 'provider_config.dart';

/// 班级数据源：读 `GET /classes`（公开，学习云 Class 经 provider 原样下发）。
///
/// 班级状态与字段的写入不属本端：class 正本在学习云，由学习云写入面管理。
class ClassApi {
  ClassApi({http.Client? client, String? baseUrl})
    : _client = client ?? http.Client(),
      baseUrl = ProviderConfig.resolveBase(baseUrl);

  final http.Client _client;
  final String baseUrl;

  /// 取班级表（学习云 Class，经 provider `GET /classes` 原样下发）。
  Future<List<ClassState>> fetch() async {
    final resp = await _client
        .get(ProviderConfig.uri('/classes', baseUrl: baseUrl))
        .timeout(const Duration(seconds: 20));
    if (resp.statusCode != 200) {
      throw ClassApiException(
        '班级加载失败（HTTP ${resp.statusCode}）',
        resp.statusCode,
      );
    }
    final data = jsonDecode(utf8.decode(resp.bodyBytes));
    if (data is! List) {
      throw const ClassApiException('班级载荷格式不对');
    }
    return [
      for (final item in data)
        if (item is Map) ClassState.fromJson(Map<String, dynamic>.from(item)),
    ];
  }
}

class ClassApiException implements Exception {
  const ClassApiException(this.message, [this.status = 0]);

  final String message;
  final int status;

  @override
  String toString() => message;
}
