let angularHandler;

export default async function vercelHandler(req, res) {
  if (!angularHandler) {
    const server = await import('../dist/fjob-frontend-web/server/server.mjs');
    angularHandler = server.reqHandler;
  }

  return angularHandler(req, res);
}
