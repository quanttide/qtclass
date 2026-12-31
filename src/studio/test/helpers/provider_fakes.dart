import 'package:qtclass_studio/models/class_state.dart';
import 'package:qtclass_studio/models/enrollment.dart';
import 'package:qtclass_studio/services/class_api.dart';
import 'package:qtclass_studio/services/enrollment_api.dart';

/// 测试桩：不走网络的班级 API。
class FakeClassApi extends ClassApi {
  FakeClassApi({List<ClassState>? classes, this.fetchError})
    : classes = classes ?? [],
      super();

  List<ClassState> classes;
  final ClassApiException? fetchError;
  int fetchCalls = 0;

  @override
  Future<List<ClassState>> fetch() async {
    fetchCalls++;
    if (fetchError != null) throw fetchError!;
    return List.of(classes);
  }
}

/// 测试桩：不走网络的报名后台 API。
class FakeEnrollmentApi extends EnrollmentApi {
  FakeEnrollmentApi({this.board, this.error});

  final EnrollmentBoard? board;
  final EnrollmentApiException? error;
  int calls = 0;

  @override
  Future<EnrollmentBoard> fetch({String? classId}) async {
    calls++;
    if (error != null) throw error!;
    return board ?? EnrollmentBoard.empty;
  }
}
