import Link from "next/link";
import { listCampaigns } from "@/features/campaigns/data/campaign-repository";
import { DeleteCampaignButton } from "@/features/campaigns/ui/delete-campaign-button";
import { createClient } from "@/lib/supabase/server";

const statusLabel = { draft: "下書き", ready: "対象準備済み", sending: "配信中", completed: "完了", cancelled: "キャンセル" } as const;

export default async function CampaignsPage() {
  const campaigns = await listCampaigns(await createClient());
  return <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
    <div className="flex items-end justify-between gap-5"><div><p className="text-sm font-bold text-blue-600">CAMPAIGNS</p><h1 className="mt-2 text-3xl font-bold text-slate-900">キャンペーン</h1><p className="mt-2 text-sm text-slate-500">メール内容と配信対象を準備します。この画面からメールは送信されません。</p></div><Link href="/dashboard/campaigns/new" className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white">＋ 新規作成</Link></div>
    <section className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {campaigns.length === 0 ? <div className="grid min-h-72 place-items-center text-center"><div><p className="text-3xl">✎</p><h2 className="mt-3 font-bold text-slate-700">キャンペーンはまだありません</h2><p className="mt-2 text-sm text-slate-400">メール内容の下書きを作成してください。</p></div></div> : <div className="divide-y divide-slate-100">{campaigns.map((campaign) => <article key={campaign.id} className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"><div><div className="flex items-center gap-2"><h2 className="font-bold text-slate-800">{campaign.name}</h2><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">{statusLabel[campaign.status]}</span></div><p className="mt-2 text-sm text-slate-500">件名: {campaign.subject}</p><p className="mt-1 text-xs text-slate-400">更新: {new Intl.DateTimeFormat("ja-JP").format(new Date(campaign.updated_at))}</p></div><div className="flex items-center gap-4"><Link href={`/dashboard/campaigns/${campaign.id}`} className="text-sm font-bold text-blue-600 hover:underline">編集・対象選択</Link><DeleteCampaignButton id={campaign.id} name={campaign.name} /></div></article>)}</div>}
    </section>
  </main>;
}
