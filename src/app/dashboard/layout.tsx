import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { logout } from "@/features/auth/actions/auth-actions";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return <div className="min-h-screen bg-[#f6f7f9]">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-5 py-3 lg:px-8">
        <BrandLogo compact />
        <nav aria-label="管理メニュー" className="hidden items-center gap-1 md:flex">
          <Link href="/dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">概要</Link>
          <Link href="/dashboard/customers" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">顧客管理</Link>
          <Link href="/dashboard/campaigns" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50">キャンペーン</Link>
        </nav>
        <div className="flex items-center gap-3"><span className="hidden max-w-52 truncate text-sm text-slate-500 sm:block">{user.email}</span><form action={logout}><button className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50">ログアウト</button></form></div>
      </div>
      <nav aria-label="モバイル管理メニュー" className="flex border-t border-slate-100 px-5 md:hidden"><Link href="/dashboard" className="px-3 py-3 text-sm font-semibold text-slate-600">概要</Link><Link href="/dashboard/customers" className="px-3 py-3 text-sm font-semibold text-slate-600">顧客管理</Link><Link href="/dashboard/campaigns" className="px-3 py-3 text-sm font-semibold text-slate-600">キャンペーン</Link></nav>
    </header>
    {children}
  </div>;
}
