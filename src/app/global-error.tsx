"use client";

export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="es-PE">
      <head>
        <title>No pudimos cargar la página | Megatravel</title>
      </head>
      <body style={{ margin: 0, background: "white", color: "#152d49", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: "32rem", margin: "4rem auto", padding: "0 1.5rem" }}>
          <h1>No pudimos cargar la página</h1>
          <button type="button" onClick={() => retry()} style={{
            minHeight: 44, padding: "0.5rem 1rem", border: 0, borderRadius: 8, background: "#063b80",
            color: "white", fontSize: "1rem", fontWeight: 600, cursor: "pointer", outlineOffset: 4,
          }}>
            Reintentar
          </button>
        </main>
      </body>
    </html>
  );
}
