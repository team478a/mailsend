"use client";

import { useActionState, useEffect, useRef } from "react";
import { createCustomerAction, updateCustomerAction, type CustomerActionState } from "@/features/customers/actions/customer-actions";

const initialState: CustomerActionState = {};

type Props = Readonly<{
  customer?: Readonly<{ id: string; name: string | null; email: string }>;
}>;

export function CustomerForm({ customer }: Props) {
  const action = customer ? updateCustomerAction.bind(null, customer.id) : createCustomerAction;
  const [state, formAction, pending] = useActionState(action, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!customer && state.status === "success") formRef.current?.reset();
  }, [customer, state.status]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <label className="block text-sm font-semibold text-slate-700">名前（任意）
        <input name="name" defaultValue={customer?.name ?? ""} maxLength={200} placeholder="山田 太郎" className="mt-2 block w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
        {state.fieldErrors?.name?.[0] ? <span className="mt-1 block text-xs text-red-600">{state.fieldErrors.name[0]}</span> : null}
      </label>
      <label className="block text-sm font-semibold text-slate-700">メールアドレス
        <input name="email" type="email" defaultValue={customer?.email ?? ""} required placeholder="customer@example.com" className="mt-2 block w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-blue-500" />
        {state.fieldErrors?.email?.[0] ? <span className="mt-1 block text-xs text-red-600">{state.fieldErrors.email[0]}</span> : null}
      </label>
      {state.message ? <p role="status" className={`rounded-lg px-3 py-2 text-sm ${state.status === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>{state.message}</p> : null}
      <button disabled={pending} className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">{pending ? "保存中…" : customer ? "変更を保存" : "顧客を登録"}</button>
    </form>
  );
}
