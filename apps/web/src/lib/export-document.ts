export function buildExportDocument(html: string, title = "KExport content") {
  const lang = html.match(/data-kexport-locale="([^"]+)"/)?.[1] || "en";
  return `<!doctype html>
<html lang="${lang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${title}</title>
    <style>
      :root { color: #16161d; background: #ffffff; font-family: Arial, Helvetica, sans-serif; }
      body { margin: 0; background: #ffffff; }
      .document { max-width: 860px; margin: 0 auto; padding: 40px 32px 56px; line-height: 1.65; font-size: 16px; }
      h1, h2, h3 { line-height: 1.18; color: #111827; margin: 0 0 14px; }
      h1 { font-size: 42px; letter-spacing: 0; }
      h2 { font-size: 25px; margin-top: 34px; }
      p, li { color: #30313d; }
      a { color: #5346e8; }
      img { max-width: 100%; height: auto; }
      figure { margin: 24px 0; }
      figcaption { margin-top: 8px; color: #777b88; font-size: 13px; text-align: center; }
      .hero { border-left: 6px solid #6d5dfc; background: #f7f7ff; border-radius: 18px; padding: 28px; margin-bottom: 28px; }
      .eyebrow { margin: 0 0 8px; color: #5346e8; font-size: 13px; font-weight: 700; letter-spacing: .04em; text-transform: uppercase; }
      .lead { font-size: 18px; color: #343646; }
      .cta { display: inline-block; margin-top: 14px; border-radius: 999px; padding: 10px 18px; color: #ffffff; font-weight: 700; text-decoration: none; }
      .market-card, .empty-visual { background: #f8fafc; border: 1px solid #e5e7eb; border-radius: 16px; padding: 20px; }
      @media print {
        .document { max-width: none; padding: 24px; }
        .hero, .market-card, .empty-visual { break-inside: avoid; }
      }
    </style>
  </head>
  <body>
    <main class="document">${html}</main>
  </body>
</html>`;
}
