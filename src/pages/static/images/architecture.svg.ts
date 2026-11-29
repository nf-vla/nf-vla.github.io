import { architectureSvg } from '../../../lib/architecture';

/* The architecture figure as a standalone, light-theme SVG for the paper or slides. */
export function GET() {
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${architectureSvg({ standalone: true })}\n`, {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
}
