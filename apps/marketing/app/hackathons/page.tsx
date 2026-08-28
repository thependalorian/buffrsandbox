import { redirect } from "next/navigation";

/** Dead-end fix: old path → nested sandbox programme page */
export default function HackathonsRedirect() {
  redirect("/sandbox/hackathons");
}
