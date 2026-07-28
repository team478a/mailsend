"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteCampaignAction } from "@/features/campaigns/actions/campaign-actions";

export function DeleteCampaignButton({ id, name, redirectAfter = false }: { id: string; name: string; redirectAfter?: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return <span><button disabled={pending} onClick={() => {
    if (!window.confirm(`「${name}」を削除しますか？`)) return;
    startTransition(async () => { const result = await deleteCampaignAction(id); if (result.status === "error") setError(result.message); else if (redirectAfter) router.push("/dashboard/campaigns"); });
  }} className="text-sm font-semibold text-red-600 hover:underline disabled:opacity-50">{pending ? "削除中…" : "削除"}</button>{error ? <span className="ml-2 text-xs text-red-600">{error}</span> : null}</span>;
}
