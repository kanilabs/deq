// @vitest-environment happy-dom
import { render } from "@0xdolan/deq-core";
import { describe, expect, it } from "vitest";

import { parseSvg } from "../src/studio/svg.ts";

const wrap = (inner: string, attrs = ""): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"${attrs}>${inner}</svg>`;

describe("parseSvg", () => {
  it("accepts renderer output", () => {
    const svg = parseSvg(render("roj-half-sun", { title: "Sun" }));
    expect(svg?.localName).toBe("svg");
    expect(svg?.ownerDocument).toBe(document);
  });

  it.each([
    ["script", wrap("<script>alert(1)</script>")],
    ["foreignObject", wrap("<foreignObject><div/></foreignObject>")],
    ["unknown element", wrap('<image href="x.png"/>')],
    ["handler", wrap('<circle cx="1" cy="1" r="1" onclick="alert(1)"/>')],
    ["root handler", wrap("", ' onload="alert(1)"')],
    ["link", wrap('<a href="javascript:alert(1)"><path d="M0 0"/></a>')],
    ["style", wrap('<path d="M0 0" style="fill:red"/>')],
    ["url paint", wrap('<path d="M0 0" fill="url(#g)"/>')],
    ["html root", "<html xmlns='http://www.w3.org/1999/xhtml'/>"],
    ["broken XML", "<svg xmlns='http://www.w3.org/2000/svg'><g></svg>"],
  ])("refuses %s", (_name, markup) => {
    expect(parseSvg(markup)).toBeUndefined();
  });
});
