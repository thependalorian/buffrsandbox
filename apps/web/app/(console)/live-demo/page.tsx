"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { PageHeader } from "../../../components/ui";

export default function LiveDemoPage() {
  const { fetchApi } = useApi();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [date, setDate] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult("");
    const r = await fetchApi("/governance/demo-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ requesterName: name, requesterEmail: email, organisationName: organisation, preferredDate: date || undefined }),
    });
    setResult(r.ok ? `Requested: ${(r.data as { id?: string }).id}` : "Request failed");
    setLoading(false);
  }

  return (
    <>
      <PageHeader title="Live demo" description="Try a live sandbox demo with synthetic data." />
      <form onSubmit={submit} style={{ display: "grid", gap: "0.5rem", maxWidth: 480 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" required />
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <input value={organisation} onChange={(e) => setOrganisation(e.target.value)} placeholder="Organisation" required />
        <input value={date} onChange={(e) => setDate(e.target.value)} type="date" />
        <button type="submit" disabled={loading}>{loading ? "Submitting" : "Request demo"}</button>
      </form>
      {result ? <p>{result}</p> : null}
    </>
  );
}
