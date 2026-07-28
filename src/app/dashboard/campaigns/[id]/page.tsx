import Link from "next/link";
import { notFound } from "next/navigation";
import { getAudienceIds, getCampaign } from "@/features/campaigns/data/campaign-repository";
import { AudienceForm } from "@/features/campaigns/ui/audience-form";
import { CampaignForm } from "@/features/campaigns/ui/campaign-form";
import { DeleteCampaignButton } from "@/features/campaigns/ui/delete-campaign-button";
import { listCustomers } from "@/features/customers/data/customer-repository";
import { campaignIdSchema } from "@/features/campaigns/domain/campaign-schema";
import { getDeliverySummary } from "@/features/email/data/delivery-repository";
import { DeliveryPanel } from "@/features/email/ui/delivery-panel";
import { createClient } from "@/lib/supabase/server";

type Props = Readonly<{ params: Promise<{ id: string }> }>;

export default async function CampaignDetailPage({ params }: Props) {
  const parsedId = campaignIdSchema.safeParse((await params).id);
  if (!parsedId.success) notFound();
  const client = await createClient();
  const [campaign, customers, selectedIds, deliverySummary] = await Promise.all([getCampaign(client, parsedId.data), listCustomers(client), getAudienceIds(client, parsedId.data), getDeliverySummary(client, parsedId.data)]);
  if (!campaign) notFound();
  const availableCustomers = customers.filter((customer) => customer.unsubscribed_at === null);
  const editable = campaign.status === "draft" || campaign.status === "ready";

  return <main className="mx-auto max-w-7xl px-5 py-10 lg:px-8">
    <div className="flex items-center justify-between"><Link href="/dashboard/campaigns" className="text-sm font-semibold text-slate-500">← キャンペーン一覧</Link><DeleteCampaignButton id={campaign.id} name={campaign.name} redirectAfter /></div>
    <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"><p className="text-sm font-bold text-blue-600">CONTENT</p><h1 className="mt-2 mb-7 text-2xl font-bold">メール内容</h1>{editable ? <CampaignForm campaign={campaign} /> : <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">配信処理が始まったキャンペーンは編集できません。</p>}</section>
      <div className="space-y-6">
        <DeliveryPanel campaignId={campaign.id} campaignStatus={campaign.status} summary={deliverySummary} />
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">{editable ? <AudienceForm campaignId={campaign.id} customers={availableCustomers} selectedIds={selectedIds} /> : <p className="text-sm text-slate-500">配信対象: {selectedIds.length}件</p>}</section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="font-bold text-slate-900">HTMLプレビュー</h2><p className="mt-1 text-xs text-slate-500">スクリプトを実行しない隔離プレビューです。</p><iframe title="メールHTMLプレビュー" sandbox="" srcDoc={campaign.html_body} className="mt-4 h-80 w-full rounded-xl border border-slate-200 bg-white" /></section>
      </div>
    </div>
  </main>;
}
