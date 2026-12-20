"use client";

import { useState } from "react";

export function TryItConsole() {
  const [method, setMethod] = useState("GET");
  const [path, setPath] = useState("/health");
  const [body, setBody] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setResult("");
    try {
      const base = process.env.NEXT_PUBLIC_API_BASE_URL || "";
      const res = await fetch(`${base}${path}`, {
        method,
        headers: body ? { "content-type": "application/json" } : {},
        body: body || undefined,
      });
      const text = await res.text();
      setResult(`${res.status} ${res.statusText}\n${text}`);
    } catch (e) {
      setResult(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section style={{ marginTop: "1.5rem" }}>
      <h2>Interactive API Try-It console</h2>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
        <select value={method} onChange={(e) => setMethod(e.target.value)}>
          <option>GET</option>
          <option>POST</option>
          <option>PUT</option>
          <option>PATCH</option>
          <option>DELETE</option>
        </select>
        <input value={path} onChange={(e) => setPath(e.target.value)} style={{ flex: 1, minWidth: 240 }} />
        <button type="button" onClick={run} disabled={loading}>{loading ? "Running" : "Run"}</button>
      </div>
      <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="JSON body (optional)" style={{ width: "100%", minHeight: 80, marginTop: "0.5rem" }} />
      <pre style={{ whiteSpace: "pre-wrap", marginTop: "0.5rem", padding: "0.5rem", border: "1px solid #ccc" }}>{result || "No result yet."}</pre>
    </section>
  );
}
