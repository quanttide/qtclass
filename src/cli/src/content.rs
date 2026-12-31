//! 课堂内容接口（qtclass provider `GET /levels` `/courses` `/classes` `/examples` `/lessons`）的契约校验。
//!
//! 课堂侧字段由本模块校验；课时内嵌的课程云内容用标准库
//! `quanttide_course::{LessonContent, Scene, Criterion}` 解析与校验。

use std::collections::{HashMap, HashSet};

use quanttide_course::{Criterion, LessonContent, Scene};
use serde::Deserialize;
use serde_json::Value;

/// 内容接口清单：分别拉取、一起校验。
pub const ENDPOINTS: [&str; 5] = ["levels", "courses", "classes", "examples", "lessons"];

/// 校验通过后的载荷摘要。
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Summary {
    pub courses: usize,
    pub lessons: usize,
    pub scenes: usize,
    pub criteria: usize,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ClassroomLevel {
    key: String,
    #[serde(default)]
    label: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ClassroomCourse {
    id: String,
    slug: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct ClassroomLesson {
    id: String,
    #[serde(default)]
    source_lesson_id: Option<String>,
    name: String,
    course: String,
    content: LessonContent,
    scenes: Vec<Scene>,
    criteria: Vec<Criterion>,
}

/// 从 provider 拉取一个内容接口的原文。
pub fn fetch_endpoint(base_url: &str, endpoint: &str) -> Result<String, String> {
    let url = format!("{}/{}", base_url.trim_end_matches('/'), endpoint);
    let resp = ureq::get(&url).call().map_err(|e| match e {
        ureq::Error::Status(code, _) => format!("请求 {} 失败（HTTP {}）", url, code),
        other => format!("请求 {} 失败：{}", url, other),
    })?;
    resp.into_string()
        .map_err(|e| format!("读取 {} 响应失败：{}", url, e))
}

/// 依次拉取五个内容接口，返回「接口名 → 原文」。
pub fn fetch_all(base_url: &str) -> Result<HashMap<String, String>, String> {
    let mut out = HashMap::new();
    for endpoint in ENDPOINTS {
        out.insert(endpoint.to_string(), fetch_endpoint(base_url, endpoint)?);
    }
    Ok(out)
}

/// 解析并校验一组内容接口原文。
pub fn validate_content(raws: &HashMap<String, String>) -> Result<Summary, Vec<String>> {
    let mut values: HashMap<&str, Value> = HashMap::new();
    let mut errors = Vec::new();
    for endpoint in ENDPOINTS {
        match raws.get(endpoint) {
            None => errors.push(format!("缺 {} 接口原文", endpoint)),
            Some(raw) => match serde_json::from_str::<Value>(raw) {
                Ok(v) => {
                    values.insert(endpoint, v);
                }
                Err(e) => errors.push(format!("{} 不是合法 JSON：{}", endpoint, e)),
            },
        }
    }
    if !errors.is_empty() {
        return Err(errors);
    }
    validate_values(&values)
}

fn validate_values(values: &HashMap<&str, Value>) -> Result<Summary, Vec<String>> {
    let mut errors = Vec::new();

    let empty: Vec<Value> = Vec::new();
    let level_items: &[Value] = match values.get("levels").and_then(Value::as_array) {
        Some(items) => items.as_slice(),
        None => {
            errors.push("内容载荷字段不合法：levels 应为数组".to_string());
            &empty
        }
    };
    validate_levels(level_items, &mut errors);

    let course_items: &[Value] = match values
        .get("courses")
        .and_then(|v| v.get("courses"))
        .and_then(Value::as_array)
    {
        Some(items) => items.as_slice(),
        None => {
            errors.push("内容载荷缺 courses".to_string());
            &empty
        }
    };
    let course_slugs = validate_courses(course_items, &mut errors);

    for endpoint in ["classes", "examples"] {
        match values.get(endpoint).and_then(Value::as_array) {
            Some(_) => {}
            None => errors.push(format!("内容载荷字段不合法：{} 应为数组", endpoint)),
        }
    }

    let mut lessons = 0;
    let mut scenes = 0;
    let mut criteria = 0;
    if let Some(items) = values.get("lessons").and_then(Value::as_array) {
        for (index, raw) in items.iter().enumerate() {
            match serde_json::from_value::<ClassroomLesson>(raw.clone()) {
                Ok(lesson) => {
                    lessons += 1;
                    scenes += lesson.scenes.len();
                    criteria += lesson.criteria.len();
                    validate_lesson(&lesson, index, &course_slugs, &mut errors);
                }
                Err(e) => errors.push(format!(
                    "内容载荷字段不合法：lessons[{}] 不符合课堂内容契约（{}）",
                    index, e
                )),
            }
        }
    } else {
        errors.push("内容载荷字段不合法：lessons 应为数组".to_string());
    }

    if errors.is_empty() {
        Ok(Summary {
            courses: course_items.len(),
            lessons,
            scenes,
            criteria,
        })
    } else {
        Err(errors)
    }
}

fn validate_levels(items: &[Value], errors: &mut Vec<String>) {
    let mut keys = HashSet::new();
    for (index, raw) in items.iter().enumerate() {
        match serde_json::from_value::<ClassroomLevel>(raw.clone()) {
            Ok(level) => {
                if level.key.is_empty() {
                    errors.push(format!(
                        "内容载荷字段不合法：levels[{}].key 不应为空",
                        index
                    ));
                    continue;
                }
                if !keys.insert(level.key.clone()) {
                    errors.push(format!(
                        "内容载荷字段不合法：levels 存在重复 key（{}）",
                        level.key
                    ));
                }
                if level.label.as_deref() == Some("") {
                    errors.push(format!(
                        "内容载荷字段不合法：levels[{}].label 不应为空串",
                        index
                    ));
                }
                if raw.get("sortOrder").and_then(Value::as_i64).is_none() {
                    errors.push(format!(
                        "内容载荷字段不合法：levels[{}].sortOrder 应为整数",
                        index
                    ));
                }
            }
            Err(e) => errors.push(format!(
                "内容载荷字段不合法：levels[{}] 不符合学年字典契约（{}）",
                index, e
            )),
        }
    }
}

fn validate_courses(items: &[Value], errors: &mut Vec<String>) -> HashSet<String> {
    let mut slugs = HashSet::new();
    for (index, raw) in items.iter().enumerate() {
        match serde_json::from_value::<ClassroomCourse>(raw.clone()) {
            Ok(course) => {
                if course.id.is_empty() {
                    errors.push(format!(
                        "内容载荷字段不合法：courses[{}].id 不应为空",
                        index
                    ));
                }
                if course.slug.is_empty() {
                    errors.push(format!(
                        "内容载荷字段不合法：courses[{}].slug 不应为空",
                        index
                    ));
                }
                // 学年字典 key（空值表示未指定学年）；字典外学年允许（页面降级归尾）
                if raw.get("level").and_then(Value::as_str).is_none() {
                    errors.push(format!(
                        "内容载荷字段不合法：courses[{}].level 应为字符串",
                        index
                    ));
                }
                slugs.insert(course.slug);
            }
            Err(e) => errors.push(format!(
                "内容载荷字段不合法：courses[{}] 不符合课堂课程契约（{}）",
                index, e
            )),
        }
    }
    slugs
}

fn validate_lesson(
    lesson: &ClassroomLesson,
    index: usize,
    course_slugs: &HashSet<String>,
    errors: &mut Vec<String>,
) {
    let path = format!("lessons[{}]", index);
    if lesson.id.is_empty() {
        errors.push(format!("内容载荷字段不合法：{}.id 不应为空", path));
    }
    if lesson.name.is_empty() {
        errors.push(format!("内容载荷字段不合法：{}.name 不应为空", path));
    }
    if lesson.course.is_empty() {
        errors.push(format!("内容载荷字段不合法：{}.course 不应为空", path));
    } else if !course_slugs.contains(&lesson.course) {
        errors.push(format!(
            "{} 的 course {} 不在 courses 中",
            path, lesson.course
        ));
    }
    if let Some(source) = &lesson.source_lesson_id {
        if *source != lesson.content.id {
            errors.push(format!(
                "{}.sourceLessonId（{}）与 content.id（{}）不一致",
                path, source, lesson.content.id
            ));
        }
    }

    let mut scene_ids = HashSet::new();
    for (scene_index, scene) in lesson.scenes.iter().enumerate() {
        if scene.id.is_empty() {
            errors.push(format!(
                "内容载荷字段不合法：{}.scenes[{}].id 不应为空",
                path, scene_index
            ));
        }
        if scene.lesson_id != lesson.content.id {
            errors.push(format!(
                "{}.scenes[{}].lessonId（{}）与 content.id（{}）不一致",
                path, scene_index, scene.lesson_id, lesson.content.id
            ));
        }
        scene_ids.insert(scene.id.as_str());
    }

    let mut criterion_ids = HashSet::new();
    for (criterion_index, criterion) in lesson.criteria.iter().enumerate() {
        if criterion.id.is_empty() {
            errors.push(format!(
                "内容载荷字段不合法：{}.criteria[{}].id 不应为空",
                path, criterion_index
            ));
        }
        if criterion.lesson_id != lesson.content.id {
            errors.push(format!(
                "{}.criteria[{}].lessonId（{}）与 content.id（{}）不一致",
                path, criterion_index, criterion.lesson_id, lesson.content.id
            ));
        }
        if let Some(scene_id) = &criterion.scene_id {
            if !scene_ids.contains(scene_id.as_str()) {
                errors.push(format!(
                    "{}.criteria[{}].sceneId（{}）不在 scenes 中",
                    path, criterion_index, scene_id
                ));
            }
        }
        criterion_ids.insert(criterion.id.as_str());
    }

    for (criterion_index, criterion_id) in lesson.content.criteria.iter().enumerate() {
        if !criterion_ids.contains(criterion_id.as_str()) {
            errors.push(format!(
                "{}.content.criteria[{}]（{}）不在 lessons[{}].criteria 中",
                path, criterion_index, criterion_id, index
            ));
        }
    }
    for (scene_index, scene) in lesson.scenes.iter().enumerate() {
        for (criterion_index, criterion_id) in scene.criteria.iter().enumerate() {
            if !criterion_ids.contains(criterion_id.as_str()) {
                errors.push(format!(
                    "{}.scenes[{}].criteria[{}]（{}）不在 lessons[{}].criteria 中",
                    path, scene_index, criterion_index, criterion_id, index
                ));
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn valid_raws() -> HashMap<String, String> {
        let levels = json!([
            {"key": "大二", "sortOrder": 2},
            {"key": "大一", "label": "第一学年", "sortOrder": 1}
        ]);
        let courses = json!({"courses": [{"id": "prod", "slug": "prod", "level": "大一"}]});
        let classes = json!([]);
        let examples = json!([]);
        let lessons = json!([{
            "id": "lesson-1",
            "sourceLessonId": "less-1",
            "name": "lesson-1",
            "course": "prod",
            "content": {
                "id": "less-1",
                "courseId": "cour-1",
                "title": "课时",
                "criteria": ["cri-1"]
            },
            "scenes": [{
                "id": "scen-1",
                "lessonId": "less-1",
                "slug": "open",
                "body": "正文",
                "choices": [],
                "criteria": ["cri-1"]
            }],
            "criteria": [{
                "id": "cri-1",
                "lessonId": "less-1",
                "sceneId": "scen-1",
                "title": "标准",
                "description": "判定"
            }]
        }]);
        HashMap::from([
            ("levels".to_string(), levels.to_string()),
            ("courses".to_string(), courses.to_string()),
            ("classes".to_string(), classes.to_string()),
            ("examples".to_string(), examples.to_string()),
            ("lessons".to_string(), lessons.to_string()),
        ])
    }

    #[test]
    fn accepts_valid_payload() {
        let summary = validate_content(&valid_raws()).unwrap();
        assert_eq!(
            summary,
            Summary {
                courses: 1,
                lessons: 1,
                scenes: 1,
                criteria: 1,
            }
        );
    }

    #[test]
    fn rejects_missing_endpoint() {
        let mut raws = valid_raws();
        raws.remove("levels");
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("缺 levels")));
    }

    #[test]
    fn rejects_duplicate_level_key() {
        let mut raws = valid_raws();
        raws.insert(
            "levels".to_string(),
            json!([{"key": "大一", "sortOrder": 1}, {"key": "大一", "sortOrder": 2}]).to_string(),
        );
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("重复 key")));
    }

    #[test]
    fn rejects_malformed_level() {
        let mut raws = valid_raws();
        raws.insert("levels".to_string(), json!([{"key": "大一"}]).to_string());
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("levels[0]")));
    }

    #[test]
    fn rejects_missing_course_level() {
        let mut raws = valid_raws();
        raws.insert(
            "courses".to_string(),
            json!({"courses": [{"id": "prod", "slug": "prod"}]}).to_string(),
        );
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("courses[0]")));
    }

    #[test]
    fn rejects_malformed_scene() {
        let mut raws = valid_raws();
        let mut lessons: Value = serde_json::from_str(raws.get("lessons").unwrap()).unwrap();
        lessons[0]["scenes"][0]
            .as_object_mut()
            .unwrap()
            .remove("slug");
        raws.insert("lessons".to_string(), lessons.to_string());
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("lessons[0]")));
    }

    #[test]
    fn rejects_dangling_criterion_reference() {
        let mut raws = valid_raws();
        let mut lessons: Value = serde_json::from_str(raws.get("lessons").unwrap()).unwrap();
        lessons[0]["content"]["criteria"] = json!(["cri-missing"]);
        raws.insert("lessons".to_string(), lessons.to_string());
        let errors = validate_content(&raws).unwrap_err();
        assert!(errors.iter().any(|e| e.contains("cri-missing")));
    }
}
