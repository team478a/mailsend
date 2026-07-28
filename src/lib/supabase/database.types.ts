export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      campaigns: {
        Row: {
          created_at: string;
          html_body: string;
          id: string;
          name: string;
          owner_id: string;
          status: Database["public"]["Enums"]["campaign_status"];
          subject: string;
          text_body: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          html_body: string;
          id?: string;
          name: string;
          owner_id?: string;
          status?: Database["public"]["Enums"]["campaign_status"];
          subject: string;
          text_body?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          html_body?: string;
          id?: string;
          name?: string;
          owner_id?: string;
          status?: Database["public"]["Enums"]["campaign_status"];
          subject?: string;
          text_body?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      customers: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          name: string | null;
          owner_id: string;
          unsubscribed_at: string | null;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          email: string;
          id?: string;
          name?: string | null;
          owner_id?: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          name?: string | null;
          owner_id?: string;
          unsubscribed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      delivery_attempts: {
        Row: {
          attempt_number: number;
          delivery_job_id: string;
          error_code: string | null;
          error_message: string | null;
          finished_at: string | null;
          id: number;
          provider_message_id: string | null;
          started_at: string;
          status: Database["public"]["Enums"]["delivery_attempt_status"];
        };
        Insert: {
          attempt_number: number;
          delivery_job_id: string;
          error_code?: string | null;
          error_message?: string | null;
          finished_at?: string | null;
          id?: never;
          provider_message_id?: string | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["delivery_attempt_status"];
        };
        Update: {
          attempt_number?: number;
          delivery_job_id?: string;
          error_code?: string | null;
          error_message?: string | null;
          finished_at?: string | null;
          id?: never;
          provider_message_id?: string | null;
          started_at?: string;
          status?: Database["public"]["Enums"]["delivery_attempt_status"];
        };
        Relationships: [
          {
            foreignKeyName: "delivery_attempts_delivery_job_id_fkey";
            columns: ["delivery_job_id"];
            isOneToOne: false;
            referencedRelation: "delivery_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_jobs: {
        Row: {
          campaign_id: string;
          created_at: string;
          customer_id: string;
          id: string;
          idempotency_key: string;
          last_error: string | null;
          provider_message_id: string | null;
          recipient_email: string;
          recipient_name: string | null;
          sent_at: string | null;
          status: Database["public"]["Enums"]["delivery_status"];
          updated_at: string;
        };
        Insert: {
          campaign_id: string;
          created_at?: string;
          customer_id: string;
          id?: string;
          idempotency_key: string;
          last_error?: string | null;
          provider_message_id?: string | null;
          recipient_email?: string;
          recipient_name?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["delivery_status"];
          updated_at?: string;
        };
        Update: {
          campaign_id?: string;
          created_at?: string;
          customer_id?: string;
          id?: string;
          idempotency_key?: string;
          last_error?: string | null;
          provider_message_id?: string | null;
          recipient_email?: string;
          recipient_name?: string | null;
          sent_at?: string | null;
          status?: Database["public"]["Enums"]["delivery_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_jobs_campaign_id_fkey";
            columns: ["campaign_id"];
            isOneToOne: false;
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "delivery_jobs_customer_id_fkey";
            columns: ["customer_id"];
            isOneToOne: false;
            referencedRelation: "customers";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      begin_campaign_delivery: {
        Args: { p_campaign_id: string };
        Returns: boolean;
      };
      claim_delivery_job: {
        Args: { p_job_id: string };
        Returns: Array<{
          attempt_number: number;
          email_html: string;
          email_subject: string;
          email_text: string | null;
          idempotency_key: string;
          job_id: string;
          recipient_email: string;
          recipient_id: string;
        }>;
      };
      finalize_campaign_delivery: {
        Args: { p_campaign_id: string };
        Returns: Database["public"]["Enums"]["campaign_status"];
      };
      finish_delivery_job: {
        Args: {
          p_attempt_number: number;
          p_error_message?: string | null;
          p_job_id: string;
          p_provider_message_id?: string | null;
          p_succeeded: boolean;
        };
        Returns: boolean;
      };
      set_campaign_audience: {
        Args: { p_campaign_id: string; p_customer_ids: string[] };
        Returns: number;
      };
    };
    Enums: {
      campaign_status: "draft" | "ready" | "sending" | "completed" | "cancelled";
      delivery_attempt_status: "started" | "succeeded" | "failed";
      delivery_status: "pending" | "processing" | "sent" | "failed" | "skipped_unsubscribed";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type TableRow<TableName extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][TableName]["Row"];
export type TableInsert<TableName extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][TableName]["Insert"];
export type TableUpdate<TableName extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][TableName]["Update"];
