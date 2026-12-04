export function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

export function jsonOk(data: unknown): Response {
  return Response.json(data);
}
