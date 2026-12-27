const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#e54855"/><path d="M32 10c-5.8 9.1-15 19.1-15 29a15 15 0 0 0 30 0c0-9.9-9.2-19.9-15-29Z" fill="#fff"/></svg>`;

export function GET() {
  return new Response(favicon, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=86400",
    },
  });
}
