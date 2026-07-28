export function BrandLogo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return <div className="relative flex items-center gap-3"><span className={`${compact ? "size-9 rounded-lg" : "size-10 rounded-xl"} grid place-items-center bg-blue-600 font-black text-white`}>M</span><span className={`${compact ? "text-base" : "text-xl"} font-bold ${light ? "text-white" : "text-slate-900"}`}>MailSend</span></div>;
}
