const ID_SEGMENT =
  /^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9a-f]{16,})$/i;

export function normalizeRoute(raw: string): string {
  const path = raw.split(/[?#]/)[0] ?? "";
  const segments = path
    .split("/")
    .filter(Boolean)
    .slice(0, 6)
    .map((segment) => (ID_SEGMENT.test(segment) ? ":id" : segment));
  return `/${segments.join("/")}`.slice(0, 80);
}
