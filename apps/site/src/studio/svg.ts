/**
 * Put renderer output into the DOM without HTML parsing: the markup is parsed as SVG XML
 * and imported, so nothing in it can become an HTML element or script. The markup comes
 * from core's renderer, which escapes every attribute and text value.
 */
const SVG_NS = "http://www.w3.org/2000/svg";
/** The elements the renderers write; markup with anything else is refused. */
const ELEMENTS: ReadonlySet<string> = new Set([
  "svg",
  "g",
  "title",
  "desc",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
]);
/** Event handlers, links and styles never come from the renderers. */
const UNSAFE_NAME = /^(?:on|href$|style$)/iu;
const UNSAFE_VALUE = /url\(|javascript:/iu;

/** Parse an SVG document string into an element owned by `document`, or undefined. */
export function parseSvg(markup: string): SVGSVGElement | undefined {
  const doc = new DOMParser().parseFromString(markup, "image/svg+xml");
  const root = doc.documentElement;
  if (root.namespaceURI !== SVG_NS || root.localName !== "svg") return undefined;
  if (doc.getElementsByTagName("parsererror").length > 0) return undefined;
  for (const el of [root, ...Array.from(root.querySelectorAll("*"))]) {
    if (el.namespaceURI !== SVG_NS || !ELEMENTS.has(el.localName)) return undefined;
    for (const attr of Array.from(el.attributes)) {
      if (UNSAFE_NAME.test(attr.localName) || UNSAFE_VALUE.test(attr.value)) return undefined;
    }
  }
  return document.importNode(root, true) as unknown as SVGSVGElement;
}

/** Svelte action: replace the node's children with the parsed SVG markup. */
export function svgMarkup(node: Element, markup: string): { update: (m: string) => void } {
  const apply = (m: string) => {
    const svg = parseSvg(m);
    if (svg) node.replaceChildren(svg);
    else node.replaceChildren();
  };
  apply(markup);
  return { update: apply };
}
