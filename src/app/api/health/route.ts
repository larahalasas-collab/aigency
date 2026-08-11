// Factory health probe — reachable without auth, never throws, no DB.
export async function GET() {
  return Response.json({ status: 'ok', timestamp: new Date().toISOString() });
}
