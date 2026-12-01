/**
 * Per-icon downloads in every vector format of the release packs: `/download/<format>/<id>.<ext>`
 * (`scripts/packs.ts`, `SINGLE_FORMATS`), written by `@0xdolan/deq-exporters` at build time.
 */
import { exportShapes, type ExportFormat } from "@0xdolan/deq-exporters";
import type { APIRoute, GetStaticPaths } from "astro";

import { EXTENSIONS, SINGLE_FORMATS, type SingleFormat } from "../../../../../../scripts/packs.ts";
import { SHAPES } from "../../../lib/data.ts";

/** The exporter format behind each pack format (Inkscape gets the layered SVG). */
const EXPORTER: Readonly<Record<SingleFormat, ExportFormat>> = {
  svg: "svg",
  "svg-inkscape": "svg-layered",
  pdf: "pdf",
  ai: "ai",
  eps: "eps",
};

export const getStaticPaths = (() =>
  SINGLE_FORMATS.flatMap((format) =>
    SHAPES.map((shape) => ({
      params: { format, file: `${shape.id}.${EXTENSIONS[format]}` },
      props: { format, id: shape.id },
    })),
  )) satisfies GetStaticPaths;

interface Props {
  readonly format: SingleFormat;
  readonly id: string;
}

export const GET: APIRoute<Props> = async ({ props }) => {
  const [file] = await exportShapes(EXPORTER[props.format], [props.id]);
  if (file === undefined) throw new Error(`no ${props.format} file for ${props.id}`);
  const body = typeof file.data === "string" ? file.data : new Uint8Array(file.data);
  return new Response(body, { headers: { "Content-Type": file.mediaType } });
};
