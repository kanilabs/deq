"""Property-based tests (Hypothesis), mirroring packages/core/test/property.test.ts."""

import contextlib
import re
from typing import Any

from hypothesis import assume, given, settings
from hypothesis import strategies as st

from deq_shapes import DeqError, get_shape, list_shapes, render
from deq_shapes._format import num

IDS = [s["id"] for s in list_shapes()]


@st.composite
def params_for(draw: st.DrawFn, shape_id: str) -> dict[str, Any]:
    """A valid parameter set for a shape (any subset of its parameters)."""
    out: dict[str, Any] = {}
    for name, d in get_shape(shape_id)["parameters"].items():
        if not draw(st.booleans()):
            continue
        if d["type"] == "integer":
            out[name] = draw(st.integers(d["min"], d["max"]))
        elif d["type"] == "boolean":
            out[name] = draw(st.booleans())
        else:
            out[name] = draw(st.sampled_from(d["values"]))
    return out


def _num(lo: float, hi: float) -> st.SearchStrategy[float]:
    return st.floats(lo, hi, allow_nan=False, allow_infinity=False)


OPTIONS = st.fixed_dictionaries(
    {},
    optional={
        "size": _num(1, 512),
        "color": st.sampled_from(["currentColor", "#ED2024", "#fff", "rgb(1 2 3)", "teal"]),
        "strokeWidth": _num(0.05, 12),
        "absoluteStrokeWidth": st.booleans(),
        "fill": st.sampled_from(["none", "#FEBD11"]),
        "fillOpacity": _num(0, 1),
        "strokeOpacity": _num(0, 1),
        "linecap": st.sampled_from(["round", "butt", "square"]),
        "linejoin": st.sampled_from(["round", "miter", "bevel"]),
        "dotScale": _num(0.1, 4),
        "rotation": _num(-720, 720),
        "flipX": st.booleans(),
        "flipY": st.booleans(),
        "padding": _num(0, 24),
        "background": st.sampled_from(["none", "#000"]),
        "title": st.text(max_size=40),
        "ariaLabel": st.text(max_size=40),
    },
)


@st.composite
def shape_and_options(draw: st.DrawFn) -> tuple[str, dict[str, Any]]:
    shape_id = draw(st.sampled_from(IDS))
    return shape_id, {**draw(OPTIONS), "params": draw(params_for(shape_id))}


UNSAFE = re.compile(r"<script|<foreignObject|\shref=|xlink:|url\(|\son[a-z]+=|<!", re.IGNORECASE)
TAG = re.compile(r"<(/?)([a-zA-Z]+)[^>]*?(/?)>")


def check_svg(svg: str) -> None:
    """Balanced tags, nothing executable, no external references, at most 3 decimals."""
    assert svg.startswith('<svg xmlns="http://www.w3.org/2000/svg" ')
    assert svg.endswith("</svg>")
    assert not UNSAFE.search(svg)
    stack: list[str] = []
    for close, tag, self_closing in TAG.findall(svg):
        if self_closing:
            continue
        if close:
            assert stack.pop() == tag
        else:
            stack.append(tag)
    assert stack == []
    attrs = re.sub(r"<title>[^<]*</title>", "", svg, count=1)
    attrs = re.sub(r'aria-label="[^"]*"', "", attrs, count=1)
    for decimals in re.findall(r"-?\d+\.(\d+)", attrs):
        assert len(decimals) <= 3


@settings(max_examples=300, deadline=None)
@given(shape_and_options())
def test_valid_input_renders_safe_svg(case: tuple[str, dict[str, Any]]) -> None:
    shape_id, opts = case
    check_svg(render(shape_id, opts))


@settings(max_examples=150, deadline=None)
@given(shape_and_options())
def test_rendering_is_deterministic(case: tuple[str, dict[str, Any]]) -> None:
    shape_id, opts = case
    assert render(shape_id, opts) == render(shape_id, dict(opts))


@given(st.sampled_from(IDS), st.integers(1, 8192))
def test_width_and_height_equal_size(shape_id: str, size: int) -> None:
    assert f'width="{num(size)}" height="{num(size)}"' in render(shape_id, {"size": size})


@settings(deadline=None)
@given(st.text(max_size=256))
def test_titles_never_break_out_of_markup(title: str) -> None:
    svg = render("comb", {"title": title, "ariaLabel": title})
    check_svg(svg)
    assert svg.count("<title>") <= 1


JUNK = st.recursive(
    st.none() | st.booleans() | st.integers() | st.floats() | st.text(max_size=20),
    lambda inner: (
        st.lists(inner, max_size=4) | st.dictionaries(st.text(max_size=12), inner, max_size=4)
    ),
    max_leaves=12,
)


@given(JUNK)
def test_invalid_options_fail_with_deq_error(junk: Any) -> None:
    with contextlib.suppress(DeqError):
        render("comb", junk)


@given(st.text(max_size=80))
def test_unknown_ids_fail(shape_id: str) -> None:
    assume(shape_id not in IDS)
    try:
        render(shape_id)
    except DeqError:
        return
    raise AssertionError(f"{shape_id!r} rendered")
