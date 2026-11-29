//! Property-based tests (proptest), mirroring `packages/core/test/property.test.ts`.

use deq_shapes::format::num;
use deq_shapes::{get_shape, list_shapes, render};
use proptest::prelude::*;
use regex::Regex;
use serde_json::{Map, Value, json};
use std::sync::LazyLock;

static IDS: LazyLock<Vec<String>> = LazyLock::new(|| {
    list_shapes(None)
        .iter()
        .filter_map(|s| s["id"].as_str().map(str::to_owned))
        .collect()
});

static UNSAFE: LazyLock<Option<Regex>> = LazyLock::new(|| {
    Regex::new(r"(?i)<script|<foreignObject|\shref=|xlink:|url\(|\son[a-z]+=|<!").ok()
});
static TAG: LazyLock<Option<Regex>> =
    LazyLock::new(|| Regex::new(r"<(/?)([a-zA-Z]+)[^>]*?(/?)>").ok());
static TITLE: LazyLock<Option<Regex>> =
    LazyLock::new(|| Regex::new(r#"<title>[^<]*</title>|aria-label="[^"]*""#).ok());
static DECIMALS: LazyLock<Option<Regex>> = LazyLock::new(|| Regex::new(r"-?\d+\.(\d+)").ok());

fn re(r: &'static LazyLock<Option<Regex>>) -> Result<&'static Regex, TestCaseError> {
    r.as_ref().ok_or_else(|| TestCaseError::fail("bad regex"))
}

/// A valid parameter set for a shape (any subset of its parameters).
fn params_for(id: &str) -> BoxedStrategy<Value> {
    let Ok(shape) = get_shape(id) else {
        return Just(json!({})).boxed();
    };
    let decls: Vec<(String, Value)> = shape["parameters"]
        .as_object()
        .map(|m| m.iter().map(|(k, v)| (k.clone(), v.clone())).collect())
        .unwrap_or_default();
    let parts: Vec<BoxedStrategy<Option<(String, Value)>>> = decls
        .into_iter()
        .map(|(name, d)| {
            let value: BoxedStrategy<Value> = match d["type"].as_str() {
                Some("integer") => {
                    let lo = d["min"].as_i64().unwrap_or(0);
                    let hi = d["max"].as_i64().unwrap_or(lo);
                    (lo..=hi).prop_map(Value::from).boxed()
                }
                Some("boolean") => any::<bool>().prop_map(Value::from).boxed(),
                _ => {
                    let values = d["values"].as_array().cloned().unwrap_or_default();
                    if values.is_empty() {
                        Just(Value::Null).boxed()
                    } else {
                        proptest::sample::select(values).boxed()
                    }
                }
            };
            proptest::option::of(value.prop_map(move |v| (name.clone(), v)))
                .prop_filter("no nulls", |p| p.as_ref().is_none_or(|(_, v)| !v.is_null()))
                .boxed()
        })
        .collect();
    parts
        .prop_map(|ps| Value::Object(ps.into_iter().flatten().collect::<Map<_, _>>()))
        .boxed()
}

const COLOURS: [&str; 5] = ["currentColor", "#ED2024", "#fff", "rgb(1 2 3)", "teal"];

fn options() -> impl Strategy<Value = Value> {
    (
        (
            proptest::option::of(1.0..512.0f64),
            proptest::option::of(proptest::sample::select(&COLOURS[..])),
            proptest::option::of(0.05..12.0f64),
            proptest::option::of(any::<bool>()),
            proptest::option::of(proptest::sample::select(&["none", "#FEBD11"][..])),
            proptest::option::of(0.0..=1.0f64),
            proptest::option::of(0.0..=1.0f64),
        ),
        (
            proptest::option::of(proptest::sample::select(&["round", "butt", "square"][..])),
            proptest::option::of(proptest::sample::select(&["round", "miter", "bevel"][..])),
            proptest::option::of(0.1..4.0f64),
            proptest::option::of(-720.0..720.0f64),
            proptest::option::of(any::<bool>()),
            proptest::option::of(any::<bool>()),
            proptest::option::of(0.0..24.0f64),
            proptest::option::of("\\PC{0,40}"),
        ),
    )
        .prop_map(|(a, b)| {
            let mut m = Map::new();
            let mut put = |k: &str, v: Option<Value>| {
                if let Some(v) = v {
                    m.insert(k.to_owned(), v);
                }
            };
            put("size", a.0.map(Value::from));
            put("color", a.1.map(Value::from));
            put("strokeWidth", a.2.map(Value::from));
            put("absoluteStrokeWidth", a.3.map(Value::from));
            put("fill", a.4.map(Value::from));
            put("fillOpacity", a.5.map(Value::from));
            put("strokeOpacity", a.6.map(Value::from));
            put("linecap", b.0.map(Value::from));
            put("linejoin", b.1.map(Value::from));
            put("dotScale", b.2.map(Value::from));
            put("rotation", b.3.map(Value::from));
            put("flipX", b.4.map(Value::from));
            put("flipY", b.5.map(Value::from));
            put("padding", b.6.map(Value::from));
            put("title", b.7.map(Value::from));
            Value::Object(m)
        })
}

fn shape_and_options() -> impl Strategy<Value = (String, Value)> {
    proptest::sample::select(IDS.clone()).prop_flat_map(|id| {
        (Just(id.clone()), params_for(&id), options()).prop_map(|(id, params, mut opts)| {
            if let Value::Object(m) = &mut opts {
                m.insert("params".to_owned(), params);
            }
            (id, opts)
        })
    })
}

/// Balanced tags, nothing executable, no external references, at most 3 decimals.
fn check_svg(svg: &str) -> Result<(), TestCaseError> {
    prop_assert!(svg.starts_with(r#"<svg xmlns="http://www.w3.org/2000/svg" "#));
    prop_assert!(svg.ends_with("</svg>"));
    prop_assert!(!re(&UNSAFE)?.is_match(svg), "unsafe markup in {}", svg);
    let mut stack: Vec<&str> = Vec::new();
    for c in re(&TAG)?.captures_iter(svg) {
        let tag = c.get(2).map_or("", |m| m.as_str());
        if c.get(3).is_some_and(|m| !m.is_empty()) {
            continue;
        }
        if c.get(1).is_some_and(|m| !m.is_empty()) {
            prop_assert_eq!(stack.pop(), Some(tag));
        } else {
            stack.push(tag);
        }
    }
    prop_assert!(stack.is_empty());
    let attrs = re(&TITLE)?.replace_all(svg, "");
    for c in re(&DECIMALS)?.captures_iter(&attrs) {
        prop_assert!(c.get(1).map_or(0, |m| m.as_str().len()) <= 3);
    }
    Ok(())
}

proptest! {
    #![proptest_config(ProptestConfig::with_cases(300))]

    #[test]
    fn valid_input_renders_safe_svg((id, opts) in shape_and_options()) {
        let svg = render(&id, &opts).map_err(|e| TestCaseError::fail(e.to_string()))?;
        check_svg(&svg)?;
    }

    #[test]
    fn rendering_is_deterministic((id, opts) in shape_and_options()) {
        prop_assert_eq!(render(&id, &opts).ok(), render(&id, &opts.clone()).ok());
    }

    #[test]
    fn width_and_height_equal_size(
        id in proptest::sample::select(IDS.clone()),
        size in 1..=8192u32,
    ) {
        let svg = render(&id, &json!({ "size": size }))
            .map_err(|e| TestCaseError::fail(e.to_string()))?;
        let n = num(f64::from(size));
        let expected = format!(r#"width="{n}" height="{n}""#);
        prop_assert!(svg.contains(&expected));
    }

    #[test]
    fn titles_never_break_out_of_markup(title in "\\PC{0,256}") {
        let svg = render("comb", &json!({ "title": title, "ariaLabel": title }))
            .map_err(|e| TestCaseError::fail(e.to_string()))?;
        check_svg(&svg)?;
        prop_assert!(svg.matches("<title>").count() <= 1);
    }

    #[test]
    fn unknown_ids_fail(id in "\\PC{0,80}") {
        prop_assume!(!IDS.contains(&id));
        let empty = json!({});
        prop_assert!(render(&id, &empty).is_err(), "{} rendered", id);
    }
}
