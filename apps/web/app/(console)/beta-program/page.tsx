"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { PageHeader } from "../../../components/ui";

export default function BetaProgramPage() {
  const { fetchApi } = useApi();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organisation, setOrganisation] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResult("");
    const r = await fetchApi("/governance/beta-applications", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ applicantName: name, applicantEmail: email, organisationName: organisation }),
    });
    setResult(r.ok ? `Submitted: ${(r.data as { id?: string }).id}` : "Submission failed");
    setLoading(false);
  }

  return (
    <>
      <PageHeader title="Beta program" description="Join the sandbox beta program and test new capabilities." />
      <form onSubmit={submit} style={{ display: "grid", gap: "0.5rem", maxWidth: 480 }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" required />
        <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" type="email" required />
        <input value={organisation} onChange={(e) => setOrganisation(e.target.value)} placeholder="Organisation" required />
        <button type="submit" disabled={loading}>{loading ? "Submitting" : "Apply"}</button>
      </form>
      {result ? <p>{result}</p> : null}
    </>
  );
}
