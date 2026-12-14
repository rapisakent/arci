import app from './_server.mjs';

export default function handler(req, res) {
  const rawUrl = req.url || '/';
  try {
    const parsed = new URL(rawUrl, 'http://localhost');
    const originalPath = parsed.searchParams.get('__route_path');
    if (originalPath && originalPath.startsWith('/')) {
      parsed.searchParams.delete('__route_path');
      const remainingQuery = parsed.searchParams.toString();
      req.url = remainingQuery ? `${originalPath}?${remainingQuery}` : originalPath;
    }
  } catch {
    // Keep req.url unchanged if URL parsing fails
  }

  return app(req, res);
}
