"use client";
import { LoadingState } from "../../components/ui";
import { copy } from "../../lib/copy";

export default function ConsoleLoading() {
  return (
    <div className="app-main-inner">
      <LoadingState label={copy.boundary.loading} />
    </div>
  );
}
