"use client";

import { useState, useTransition } from "react";
import { deleteCustomerAction, setSubscriptionAction } from "@/features/customers/actions/customer-actions";

export function DeleteCustomerButton({ id, name }: { id: string; name: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return <button disabled={pending} onClick={() => {
    if (window.confirm(`${name}を削除しますか？この操作は取り消せません。`)) startTransition(async () => {
      const result = await deleteCustomerAction(id);
      setError(result.status === "error" ? result.message : undefined);
    });
  }} title={error} className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50">{pending ? "削除中…" : error ?? "削除"}</button>;
}

export function SubscriptionButton({ id, subscribed }: { id: string; subscribed: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  return <button disabled={pending} onClick={() => startTransition(async () => {
    const result = await setSubscriptionAction(id, !subscribed);
    setError(result.status === "error" ? result.message : undefined);
  })} title={error} className="text-xs font-semibold text-slate-600 hover:underline disabled:opacity-50">{pending ? "更新中…" : error ?? (subscribed ? "配信停止にする" : "配信を再開")}</button>;
}
