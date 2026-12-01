//! Error paths and edge cases of the renderer, colours, exports and flag, ported from
//! `python/deq-shapes/tests/test_errors.py` (messages match TypeScript).

use deq_shapes::color::{BLACK, parse_color, to_cmyk, to_hex};
use deq_shapes::drawing::build_drawing;
use deq_shapes::expand::expand;
use deq_shapes::export::export_shapes;
use deq_shapes::geometry::parse_path;
use deq_shapes::options::resolve_options;
use deq_shapes::pdf::{ColorSpace, write_pdf};
use deq_shapes::registry::suggest;
use deq_shapes::svg::{prepare, render_shape_data};
use deq_shapes::{compose, has_shape, render, render_flag};
use serde_json::{Map, Value, json};

/// A minimal shape description for tests.
fn shape(primitives: &[Value], params: &Value) -> Value {
    let prims: Vec<Value> = primitives
        .iter()
        .map(|p| {
            let mut m = Map::new();
            m.insert("layer".into(), json!("main"));
            if let Value::Object(o) = p {
                m.extend(o.clone());
            }
            Value::Object(m)
        })
        .collect();
    json!({
        "id": "t", "version": 1, "category": "test", "names": {"en": "T"},
        "aliases": [], "tags": [], "layers": ["main"], "symmetry": "none",
        "parameters": params, "primitives": prims,
    })
}

fn message<T: std::fmt::Debug>(r: deq_shapes::Result<T>) -> String {
    match r {
        Err(e) => e.message,
        Ok(v) => format!("NO ERROR: {v:?}"),
    }
}

fn has(text: &str, part: &str) {
    assert!(text.contains(part), "{part:?} not in {text:?}");
}

#[test]
fn parse_colors() {
    for (text, hex) in [
        ("#c00", "#cc0000"),
        ("#C00A", "#cc0000aa"),
        ("#123456", "#123456"),
        ("#12345678", "#12345678"),
        ("RebeccaPurple", "#663399"),
        (" white ", "#ffffff"),
        ("rgb(255, 0, 0)", "#ff0000"),
        ("rgba(0,0,255,0.5)", "#0000ff80"),
        ("rgb(100% 50% 0% / 25%)", "#ff800040"),
        ("rgb(none 0 0)", "#000000"),
        ("hsl(120 100% 25%)", "#008000"),
        ("hsla(-120, 100%, 50%, 1)", "#0000ff"),
        ("hsl(0.5turn 100% 50%)", "#00ffff"),
        ("hsl(3.14159rad 100% 50%)", "#00ffff"),
        ("hsl(200grad 100% 50%)", "#00ffff"),
        ("hsl(180deg 100% 50%)", "#00ffff"),
        ("hwb(0 0% 0%)", "#ff0000"),
        ("hwb(0 60% 60%)", "#808080"),
        ("lab(100 0 0)", "#ffffff"),
        ("lab(0% 0 0)", "#000000"),
        ("lch(54.29 106.84 40.85)", "#ff0000"),
        ("oklab(1 0 0)", "#ffffff"),
        ("oklab(62.8% 0.2249 0.1258)", "#ff0000"),
        ("oklch(0.628 0.2577 29.23)", "#ff0000"),
    ] {
        let c = parse_color(text, BLACK).map_err(|e| e.message);
        assert_eq!(c.map(to_hex), Ok(hex.to_owned()), "{text}");
    }
}

#[test]
fn color_keywords() -> deq_shapes::Result<()> {
    let red = (1.0, 0.0, 0.0, 1.0);
    assert_eq!(parse_color("currentColor", red)?, red);
    assert_eq!(parse_color("CURRENTCOLOR", BLACK)?, BLACK);
    assert_eq!(parse_color("transparent", BLACK)?, (0.0, 0.0, 0.0, 0.0));
    assert_eq!(
        to_hex(parse_color("oklch(50% 100% 0 / 0.5)", BLACK)?).len(),
        9
    );
    assert_eq!(to_hex((2.0, -1.0, 0.5, 1.0)), "#ff0080");
    Ok(())
}

#[test]
fn parse_color_rejects() {
    let long = format!("rgb({})", "1 ".repeat(40));
    for bad in [
        "#12",
        "#12345",
        "#ggg",
        "nope",
        "rgb(1 2)",
        "rgb(1 2 3 / 4 / 5)",
        "rgb(a b c)",
        "color(srgb 1 0 0)",
        long.as_str(),
        "rgb(1, 2, 3, 4, 5)",
    ] {
        assert!(parse_color(bad, BLACK).is_err(), "{bad} parsed");
    }
}

#[test]
fn cmyk() {
    assert_eq!(to_cmyk((0.0, 0.0, 0.0, 1.0)), (0.0, 0.0, 0.0, 1.0));
    assert_eq!(to_cmyk((1.0, 1.0, 1.0, 1.0)), (0.0, 0.0, 0.0, 0.0));
    assert_eq!(to_cmyk((1.0, 0.0, 0.0, 1.0)), (0.0, 1.0, 1.0, 0.0));
    let (c, m, y, k) = to_cmyk((0.5, 0.25, 0.0, 1.0));
    assert_eq!((c, m, y), (0.0, 0.5, 1.0));
    assert!((k - 0.5).abs() < 1e-9);
}

#[test]
fn options_errors() {
    has(&message(resolve_options(&json!([]))), "must be an object");
    let text = message(resolve_options(&json!({
        "size": "big", "strokeWidth": 0, "nope": 1, "params": [], "layerColors": [],
    })));
    for part in [
        "size: must be a finite number",
        "nope: unknown option",
        "params: must be an object",
        "layerColors: must be an object",
    ] {
        has(&text, part);
    }
    let mut params = Map::new();
    params.insert("Bad Name".into(), json!([]));
    for i in 0..33 {
        params.insert(format!("p{i}"), json!(1));
    }
    let mut layers = Map::new();
    layers.insert("Bad Layer".into(), json!("url(#x)"));
    for i in 0..65 {
        layers.insert(format!("l{i}"), json!("red"));
    }
    let text = message(resolve_options(
        &json!({ "params": params, "layerColors": layers }),
    ));
    for part in [
        "params.Bad Name: must be a parameter name",
        "must be a number, boolean or short text",
        "params: at most 32 parameters",
        "layerColors.Bad Layer: must be a layer id",
        "layerColors: at most 64 layer colours",
    ] {
        has(&text, part);
    }
    has(
        &message(render(
            "roj-half-sun",
            &json!({"layerColors": {"nope": "red"}}),
        )),
        "layerColors.nope: not a layer of roj-half-sun",
    );
}

#[test]
fn registry() {
    assert!(has_shape("roj-half-sun"));
    assert!(!has_shape("nope"));
    assert_eq!(
        suggest("roj-half-su").first().map(String::as_str),
        Some("roj-half-sun")
    );
    has(&message(render("roj-half-su", &json!({}))), "unknown shape");
    assert!(expand("roj-half-sun", None).is_ok_and(|f| !f.is_empty()));
}

#[test]
fn parameter_errors() {
    let s = shape(
        &[json!({"type": "dot", "cx": 12, "cy": 12})],
        &json!({
            "n": {"type": "integer", "min": 1, "max": 3, "default": 2, "description": "N"},
            "b": {"type": "boolean", "default": true, "description": "B"},
            "e": {"type": "enum", "values": ["a", "b"], "default": "a", "description": "E"},
        }),
    );
    let run = |p: Value| message(render_shape_data(&s, &json!({ "params": p })));
    has(
        &run(json!({"n": 1.5})),
        "parameter \"n\" must be an integer",
    );
    has(&run(json!({"n": 9})), "n=9 is outside 1..3");
    has(
        &run(json!({"b": 1})),
        "parameter \"b\" must be true or false",
    );
    has(&run(json!({"e": "c"})), "e=\"c\" is not one of a, b");
}

#[test]
fn primitive_errors() {
    let none = json!({});
    let run = |p: Value| message(render_shape_data(&shape(&[p], &none), &none));
    has(
        &run(
            json!({"type": "radial", "count": -1, "center": [12, 12], "start": 0,
            "sweep": 360, "element": {"type": "dot", "cx": 12, "cy": 2}}),
        ),
        "count must be a non-negative integer",
    );
    has(
        &run(json!({"type": "dot", "cx": 12, "cy": 12, "when": {"x": 1}})),
        "`when` uses unknown parameter \"x\"",
    );
    has(
        &run(json!({"type": "dot", "cx": 12, "cy": 12, "layer": ""})),
        "no layer",
    );
    has(
        &run(json!({"type": "arc", "cx": 12, "cy": 12, "r": 4, "start": 90, "end": 0})),
        "arc needs start < end",
    );
    has(
        &run(json!({"type": "repeat", "count": 2, "element": {"type": "dot", "cx": 12, "cy": 12}})),
        "repeat needs step or spread",
    );
    has(
        &run(
            json!({"type": "concentric", "count": 3, "center": [12, 12], "scaleStep": 0.6,
            "element": {"type": "circle", "cx": 12, "cy": 12, "r": 8}}),
        ),
        "copy 2 would have scale -0.200",
    );
    let mut deep = json!({"type": "dot", "cx": 12, "cy": 12});
    for _ in 0..8 {
        deep = json!({"type": "repeat", "count": 1, "step": [0, 0], "element": deep});
    }
    has(&run(deep), "nested deeper than");
    has(
        &run(json!({"type": "repeat", "count": 2001, "step": [0, 0],
            "element": {"type": "dot", "cx": 12, "cy": 12}})),
        "expands to more than 2000 items",
    );
    has(
        &run(json!({"type": "use", "shape": "t"})),
        "reference cycle t -> t",
    );
}

#[test]
fn more_primitives_render() -> deq_shapes::Result<()> {
    let step = |el: Value| json!({"type": "repeat", "count": 2, "step": [1, 1], "element": el});
    let mut s = shape(
        &[
            json!({"type": "arc", "cx": 12, "cy": 12, "r": 4, "start": 0, "end": 200}),
            json!({"type": "arc", "cx": 12, "cy": 12, "r": 6, "start": 0, "end": 360}),
            json!({"type": "ellipse", "cx": 12, "cy": 12, "rx": 6, "ry": 3}),
            json!({"type": "path", "d": "M2 2 H10 V10 Q12 12 14 10 C16 8 18 8 20 10 L22 22 Z"}),
            json!({"type": "path", "d": "M2 2 L4 4", "paint": "fill"}),
            json!({"type": "repeat", "count": 3, "spread": [10, 0], "align": "start",
                "element": {"type": "dot", "cx": 2, "cy": 20}}),
            json!({"type": "polyline", "points": []}),
            step(json!({"type": "arc", "cx": 12, "cy": 12, "r": 4, "start": 0, "end": 90})),
            step(json!({"type": "ellipse", "cx": 12, "cy": 12, "rx": 4, "ry": 2})),
            step(json!({"type": "path", "d": "M1 1 L2 2"})),
            step(json!({"type": "polyline", "points": [[1, 1], [2, 2]]})),
            json!({"type": "use", "shape": "roj-half-sun",
                "transform": {"scale": 0.5, "rotate": 30, "translate": [1, 1], "origin": [12, 12]}}),
        ],
        &json!({}),
    );
    s["layers"] = json!(["main", "rays", "center"]);
    let svg = render_shape_data(&s, &json!({"fill": "#ff0", "rotation": 30}))?;
    assert!(svg.contains("<ellipse"));
    assert!(svg.contains("A4 4 0 1 1"));
    let p = prepare(&s, &json!({"fill": "#ff0", "background": "red"}))?;
    let d = build_drawing(&p, BLACK)?;
    assert!(write_pdf(&d, ColorSpace::Cmyk, false, "test").starts_with(b"%PDF-1.7"));
    assert!(write_pdf(&d, ColorSpace::Rgb, true, "test").starts_with(b"%PDF-1.7"));
    Ok(())
}

#[test]
fn parse_path_errors() {
    has(&message(parse_path("L1 1")), "unsupported path data");
    has(&message(parse_path("M1 1 X")), "unsupported path data");
    has(&message(parse_path("M1")), "M needs 2 numbers");
    has(
        &message(parse_path("M1 1 2 3")),
        "expected a path command at token 3",
    );
    has(&message(parse_path("M1 1 L1 Z")), "L needs 2 numbers");
}

#[test]
fn compose_errors() {
    has(
        &message(compose(&json!([]), &Value::Null)),
        "must be a list of 1 to 64 parts",
    );
    let text = message(compose(
        &json!([
            5,
            {"shape": 5, "extra": 1, "layer": "Bad", "params": {"x": []}},
            {"shape": "roj-half-sun", "transform": 3},
            {"shape": "roj-half-sun",
             "transform": {"translate": [1], "scale": 9, "rotate": 999, "skew": 1}},
        ]),
        &Value::Null,
    ));
    for part in [
        "0: must be an object",
        "1.extra: unknown field",
        "1.shape: must be a shape id",
        "1.layer: must be a layer id",
        "2.transform: must be an object",
        "3.transform.translate: must be [x, y]",
        "3.transform.scale: must be above 0 and at most 4",
        "3.transform.rotate: must be from -360 to 360",
        "3.transform.skew: unknown field",
    ] {
        has(&text, part);
    }
    assert!(
        compose(
            &json!([{"shape": "roj-half-sun", "layer": "a"}]),
            &Value::Null
        )
        .is_ok_and(|s| s.starts_with("<svg"))
    );
}

#[test]
fn flag_errors() {
    let text = message(render_flag(
        &json!({"variant": 5, "width": 0, "title": 5, "x": 1}),
    ));
    for part in [
        "variant: must be text of at most 64 chars",
        "width: must be an integer from 1 to 8192",
        "title: must be text of at most 256 chars",
        "x: unknown option",
    ] {
        has(&text, part);
    }
    has(
        &message(render_flag(&json!({"variant": "nope"}))),
        "variant: must be one of",
    );
}

#[test]
fn export_every_port_format() -> deq_shapes::Result<()> {
    let items = [
        json!("roj-half-sun"),
        json!({"shape": "comb", "name": "my-comb", "params": {}, "options": {"size": 32}}),
        json!({"parts": [{"shape": "roj-half-sun"}], "name": "combo"}),
    ];
    let opts = json!({"render": {"color": "#ED2024"}, "currentColor": "#123456",
        "scales": [1, 2], "quality": 80, "icoSizes": [16, 32], "matte": "#fff"});
    for fmt in [
        "svg",
        "svg-layered",
        "svg-sprite",
        "pdf",
        "png",
        "jpg",
        "webp",
        "ico",
    ] {
        let files = export_shapes(fmt, &items, &opts)?;
        assert!(!files.is_empty(), "{fmt}");
        assert!(files.iter().all(|f| !f.data.is_empty()), "{fmt}");
    }
    let cmyk = export_shapes(
        "pdf",
        &items[..1],
        &json!({"colorSpace": "cmyk", "layers": false}),
    )?;
    assert!(cmyk[0].data.starts_with(b"%PDF"));
    let sprite = export_shapes("svg-sprite", &items[..1], &json!({"prefix": "x-"}))?;
    assert!(String::from_utf8_lossy(&sprite[0].data).contains("id=\"x-roj-half-sun\""));
    Ok(())
}

#[test]
fn export_errors() {
    let one = [json!("comb")];
    has(
        &message(export_shapes("nope", &one, &json!({}))),
        "format: must be one of",
    );
    let text = message(export_shapes(
        "png",
        &one,
        &json!({
            "x": 1, "currentColor": 5, "scales": [1, 1], "icoSizes": [999], "quality": 101,
            "colorSpace": "lab", "layers": "yes", "prefix": "9",
        }),
    ));
    for part in [
        "x: unknown option",
        "currentColor: must be a string of at most 64 characters",
        "scales: scales must be unique",
        "icoSizes: must be 1 to 8 integers from 1 to 256",
        "quality: must be an integer from 0 to 100",
        "colorSpace: must be \"rgb\" or \"cmyk\"",
        "layers: must be true or false",
        "prefix: must match",
    ] {
        has(&text, part);
    }
    assert!(export_shapes("svg", &one, &json!({"matte": "nope"})).is_err());
    assert!(export_shapes("svg", &[], &json!({})).is_err());
    assert!(
        export_shapes(
            "svg",
            &[json!({"shape": "comb", "name": "Bad Name"})],
            &json!({})
        )
        .is_err()
    );
    assert!(export_shapes("svg", &[json!(5)], &json!({})).is_err());
    let node = message(export_shapes("psd", &one, &json!({})));
    assert!(!node.starts_with("NO ERROR"), "{node}");
}
