import Link from "next/link";
import { CampaignForm } from "@/features/campaigns/ui/campaign-form";

export default function NewCampaignPage() {
  return <main className="mx-auto max-w-4xl px-5 py-10 lg:px-8"><Link href="/dashboard/campaigns" className="text-sm font-semibold text-slate-500">← キャンペーン一覧</Link><div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-sm font-bold text-blue-600">NEW CAMPAIGN</p><h1 className="mt-2 text-2xl font-bold">キャンペーンを作成</h1><p className="mt-2 mb-8 text-sm text-slate-500">まずメール内容を下書きとして保存します。保存後に配信対象を選択できます。</p><CampaignForm /></div></main>;
}
