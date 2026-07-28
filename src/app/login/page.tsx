import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "@/features/auth/ui/login-form";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.08fr_0.92fr]">
      <section className="relative hidden overflow-hidden bg-[#172033] px-16 py-14 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-20 h-80 w-80 rounded-full bg-blue-500/20 blur-3xl" />
        <BrandLogo light />
        <div className="relative max-w-xl">
          <p className="mb-5 text-sm font-bold tracking-[0.22em] text-blue-300">SIMPLE &amp; RELIABLE</p>
          <h1 className="text-5xl leading-[1.35] font-bold">大切なお客様へ、<br />確実に届ける。</h1>
          <p className="mt-7 max-w-md text-base leading-8 text-slate-300">一人ひとりに個別で、安全に。小規模な顧客コミュニケーションのためのメール配信ツールです。</p>
        </div>
        <p className="text-xs text-slate-500">© 2026 MailSend</p>
      </section>
      <section className="flex items-center justify-center bg-white px-6 py-16">
        <div className="w-full max-w-md">
          <div className="mb-12 lg:hidden"><BrandLogo /></div>
          <p className="text-sm font-bold text-blue-600">WELCOME BACK</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-900">ログイン</h2>
          <p className="mt-3 text-sm text-slate-500">管理画面にアクセスするにはログインしてください。</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
