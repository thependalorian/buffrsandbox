"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type Wallet = { id?: string; wallet_ref?: string; holder_type_code?: string; balance?: string; currency_code?: string; status?: string };
type Token = { id?: string; token_ref?: string; event_type_code?: string; amount?: string; currency_code?: string; status?: string };
type Position = { id?: string; position_ref?: string; amount?: string; currency_code?: string; status?: string };

export default function DigitalCashPage() {
  const { fetchApi } = useApi();
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [w, t, p] = await Promise.all([fetchApi("/emoney/cbdc/wallets"), fetchApi("/emoney/cbdc/tokens"), fetchApi("/emoney/cbdc/treasury-positions")]);
    const bad = [w, t, p].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setWallets((w.data as { wallets?: Wallet[] }).wallets ?? []);
    setTokens((t.data as { tokens?: Token[] }).tokens ?? []);
    setPositions((p.data as { positions?: Position[] }).positions ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Digital cash and CBDC" description="CBDC wallets, token lifecycle events, and treasury positions." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable caption="CBDC wallets" columns={["Wallet", "Holder", "Balance", "Currency", "Status"]} rows={wallets.map((w) => [w.wallet_ref || "-", w.holder_type_code || "-", w.balance || "-", w.currency_code || "-", w.status || "-"])} />
        {wallets.length === 0 ? <EmptyState title="No wallets" detail="No CBDC wallets are registered." /> : null}
        <DataTable caption="Token events" columns={["Token", "Event", "Amount", "Currency", "Status"]} rows={tokens.map((t) => [t.token_ref || "-", t.event_type_code || "-", t.amount || "-", t.currency_code || "-", t.status || "-"])} />
        {tokens.length === 0 ? <EmptyState title="No tokens" detail="No token events are registered." /> : null}
        <DataTable caption="Treasury positions" columns={["Position", "Amount", "Currency", "Status"]} rows={positions.map((p) => [p.position_ref || "-", p.amount || "-", p.currency_code || "-", p.status || "-"])} />
        {positions.length === 0 ? <EmptyState title="No positions" detail="No treasury positions are registered." /> : null}
      </LoadGate>
    </>
  );
}