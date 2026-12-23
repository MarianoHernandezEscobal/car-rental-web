// GET /healthz: healthcheck del contenedor del frontend.
// No consulta al backend a propósito: si la API está caída, el frontend
// sigue sano y no se reinicia por algo que no es culpa suya.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({
    status: "ok",
    version: process.env.APP_VERSION ?? "dev",
  });
}
