# MailSend

最大100件程度の購入者に、受信者単位で安全にメールを届ける管理システムです。Phase 0の基盤に加え、最初のPhase 1タスクとしてSupabase Authによる管理画面認証を実装しています。実メール送信とDBマイグレーションはまだ含みません。

## 配信設計の原則

- BCCによる一括送信は行わず、1リクエストにつき受信者1名へ送信する
- 配信直前に配信停止状態を確認し、停止者を必ず除外する（Phase 1）
- DBの一意制約と冪等キーを使い、リトライ時も二重送信を防ぐ（Phase 1）
- UI、データアクセス、ドメイン境界、外部メールプロバイダーを分離する
- サービスロールキーとResend APIキーはサーバー以外で参照しない

## 技術スタック

Next.js (App Router) / React / TypeScript (strict) / Tailwind CSS / Supabase Auth・PostgreSQL / Resend / Vercel

## セットアップ

### 必要環境

- Node.js 22以上
- npm 10以上
- Supabaseプロジェクト（連携を試す場合）
- Resendアカウント（Phase 1以降）

### ローカル起動

```bash
git clone <repository-url>
cd mailsend
npm install
cp .env.example .env.local
# .env.local を自分の値で更新
npm run dev
```

Supabase Dashboardの Authentication > URL Configuration でSite URLを `http://localhost:3000` に設定し、Authentication > Usersから管理者ユーザーを作成してください。`http://localhost:3000` は `/login` へ遷移し、作成したユーザーでログインできます。未認証で `/dashboard` を開いた場合はログイン画面へ戻ります。

環境値は利用時にZodで検証されます。秘密値を `.env.local` に保存し、Gitへ追加しないでください。

### データベース

Supabase CLIとDockerを利用できる環境では、ローカルDBへマイグレーションを適用できます。

```bash
npx supabase start
npx supabase db reset
```

既存のSupabaseプロジェクトへ適用する場合は、内容を確認してから次を実行します。

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

マイグレーションは`customers`、`campaigns`、`delivery_jobs`、`delivery_attempts`を作成します。全テーブルでRLSを有効にし、認証ユーザーは自分のデータだけを操作できます。顧客はユーザーごとに100件までに制限され、配信ジョブにはキャンペーン・顧客の組み合わせと冪等キーの一意制約があります。

### 顧客管理

ログイン後に `/dashboard/customers` を開くと、顧客の検索、登録、編集、削除、配信停止／再開ができます。CSVは `name,email` または `名前,メールアドレス` のヘッダーに対応し、重複メールアドレスを除外します。ファイルは1MB以内、顧客はDB制約を含めユーザーごとに最大100件です。

### キャンペーン準備

`/dashboard/campaigns` でメール内容の下書きを作成し、配信停止中を除く顧客から最大100件の対象を選択できます。対象の置換とキャンペーン状態更新はDB関数内で原子的に行われます。

対象準備後は確認チェックを入れ、10件ずつResendへ個別送信できます。送信直前にDBで配信停止を再確認し、停止者を除外します。ジョブ確保は排他的に行い、プロバイダーには永続的な冪等キーを渡します。失敗は最大3回まで再試行でき、10分以上停止した処理は安全に再確保されます。

### 品質チェック

```bash
npm run lint
npm run typecheck
npm run test
npm run build
```

### Vercel

1. リポジトリをVercelへImportする
2. `.env.example` の全変数をProject Settings > Environment Variablesへ登録する
3. Node.js 22を選び、デプロイする

## ディレクトリ構成

```text
src/
├── app/                         # ルーティングと画面（UI）
│   ├── dashboard/page.tsx       # 仮ダッシュボード
│   └── login/page.tsx           # ログイン
├── components/                  # 共有UI（今後追加）
├── features/
│   ├── auth/                    # 認証ActionとUI
│   └── email/
│       ├── domain/              # プロバイダー非依存の契約
│       └── infrastructure/      # Resendアダプター層
└── lib/
    ├── env/                     # 環境変数の検証
    └── supabase/                # Browser/Serverクライアント
supabase/
└── migrations/                  # PostgreSQLスキーマとRLS
```

今後は機能単位で `features/<feature>/{domain,application,infrastructure,ui}` を追加します。これにより、管理UIだけでなく将来のLeadHIVEや外部APIも同じapplication層を利用できます。

## Phase 0で実装済み

- Next.js、React、TypeScript strict、Tailwind CSS、ESLintの初期設定
- レスポンシブなログイン・ダッシュボードUI
- Supabase Authのログイン、ログアウト、セッションCookie更新、保護ルート
- SupabaseのBrowser/ServerクライアントファクトリーとDB型
- 顧客・キャンペーン・配信ジョブ・配信試行のDBスキーマ、RLS、100件制限
- 顧客一覧・検索・登録・編集・削除・配信停止／再開・CSV取込
- キャンペーン下書きの作成・編集・削除、HTMLプレビュー、配信対象選択
- Zodによる公開・サーバー環境変数の遅延バリデーション
- 受信者1名と冪等キーを必須にしたメール配信サービス境界
- Resendによる受信者単位の個別送信、冪等送信、配信結果・試行履歴の記録

## 未実装 / Phase 1候補

1. Resend Webhookの署名検証と配信結果・バウンスの反映
2. 3回失敗したジョブの管理者向け再開・除外UI
3. 外部システム向け認証済みAPIとレート制限
4. 結合・E2Eテスト、監査ログ、監視、エラー通知

## セキュリティ上の注意

`.env*` は `.env.example` を除いてGit管理外です。SupabaseのService Role KeyやResend API Keyをブラウザーコード、ログ、エラーメッセージへ含めないでください。
