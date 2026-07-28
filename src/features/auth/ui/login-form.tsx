"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/features/auth/actions/auth-actions";

const initialState: LoginState = {};

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(login, initialState);

  return (
    <form action={formAction} className="mt-9 space-y-5">
      <label className="block text-sm font-semibold text-slate-700">
        メールアドレス
        <input
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.fields?.email}
          required
          placeholder="name@example.com"
          className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:bg-white"
        />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        パスワード
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          minLength={8}
          required
          placeholder="8文字以上"
          className="mt-2 block w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 outline-none transition focus:border-blue-500 focus:bg-white"
        />
      </label>
      {state.error ? (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={isPending}
        className="block w-full rounded-xl bg-blue-600 px-5 py-3.5 text-center text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? "ログイン中…" : "ログイン"}
      </button>
    </form>
  );
}
