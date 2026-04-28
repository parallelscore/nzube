export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      action_logs: {
        Row: {
          agent_id: string | null
          created_at: string
          culture_blocked: boolean
          culture_corrected: boolean
          escalation_status: string
          evaluation_latency_ms: number
          id: string
          intent: string
          organization_id: string | null
          policies_triggered: string[]
          policy_result: string
          reasoning_trace: Json
        }
        Insert: {
          agent_id?: string | null
          created_at?: string
          culture_blocked?: boolean
          culture_corrected?: boolean
          escalation_status?: string
          evaluation_latency_ms?: number
          id?: string
          intent: string
          organization_id?: string | null
          policies_triggered?: string[]
          policy_result: string
          reasoning_trace?: Json
        }
        Update: {
          agent_id?: string | null
          created_at?: string
          culture_blocked?: boolean
          culture_corrected?: boolean
          escalation_status?: string
          evaluation_latency_ms?: number
          id?: string
          intent?: string
          organization_id?: string | null
          policies_triggered?: string[]
          policy_result?: string
          reasoning_trace?: Json
        }
        Relationships: [
          {
            foreignKeyName: "action_logs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_certifications: {
        Row: {
          agent_id: string | null
          agent_name: string
          certified_at: string
          certified_by: string | null
          evidence: Json
          expires_at: string | null
          id: string
          organization_id: string | null
          skill_name: string
          status: string
        }
        Insert: {
          agent_id?: string | null
          agent_name: string
          certified_at?: string
          certified_by?: string | null
          evidence?: Json
          expires_at?: string | null
          id?: string
          organization_id?: string | null
          skill_name: string
          status?: string
        }
        Update: {
          agent_id?: string | null
          agent_name?: string
          certified_at?: string
          certified_by?: string | null
          evidence?: Json
          expires_at?: string | null
          id?: string
          organization_id?: string | null
          skill_name?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_certifications_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_did_documents: {
        Row: {
          agent_id: string
          compliance_certs: string[] | null
          created_at: string
          did: string
          did_document: Json
          id: string
          policy_lineage: Json | null
          public_key_multibase: string | null
          updated_at: string
        }
        Insert: {
          agent_id: string
          compliance_certs?: string[] | null
          created_at?: string
          did: string
          did_document?: Json
          id?: string
          policy_lineage?: Json | null
          public_key_multibase?: string | null
          updated_at?: string
        }
        Update: {
          agent_id?: string
          compliance_certs?: string[] | null
          created_at?: string
          did?: string
          did_document?: Json
          id?: string
          policy_lineage?: Json | null
          public_key_multibase?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_did_documents_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: true
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      agents: {
        Row: {
          api_key_hash: string | null
          authorized_environments: string[] | null
          authorized_resources: string[] | null
          auto_trust_enabled: boolean
          budget_reset_at: string
          budget_used_today_cents: number
          created_at: string
          daily_budget_cents: number
          description: string | null
          id: string
          last_active_at: string | null
          name: string
          owner: string | null
          owner_email: string | null
          status: Database["public"]["Enums"]["agent_status"]
          total_approved: number
          total_blocked: number
          total_requests: number
          total_violations: number
          trust_level: Database["public"]["Enums"]["agent_trust_level"]
          trust_score: number
          trust_score_history: Json
          updated_at: string
        }
        Insert: {
          api_key_hash?: string | null
          authorized_environments?: string[] | null
          authorized_resources?: string[] | null
          auto_trust_enabled?: boolean
          budget_reset_at?: string
          budget_used_today_cents?: number
          created_at?: string
          daily_budget_cents?: number
          description?: string | null
          id?: string
          last_active_at?: string | null
          name: string
          owner?: string | null
          owner_email?: string | null
          status?: Database["public"]["Enums"]["agent_status"]
          total_approved?: number
          total_blocked?: number
          total_requests?: number
          total_violations?: number
          trust_level?: Database["public"]["Enums"]["agent_trust_level"]
          trust_score?: number
          trust_score_history?: Json
          updated_at?: string
        }
        Update: {
          api_key_hash?: string | null
          authorized_environments?: string[] | null
          authorized_resources?: string[] | null
          auto_trust_enabled?: boolean
          budget_reset_at?: string
          budget_used_today_cents?: number
          created_at?: string
          daily_budget_cents?: number
          description?: string | null
          id?: string
          last_active_at?: string | null
          name?: string
          owner?: string | null
          owner_email?: string | null
          status?: Database["public"]["Enums"]["agent_status"]
          total_approved?: number
          total_blocked?: number
          total_requests?: number
          total_violations?: number
          trust_level?: Database["public"]["Enums"]["agent_trust_level"]
          trust_score?: number
          trust_score_history?: Json
          updated_at?: string
        }
        Relationships: []
      }
      approval_chains: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          environment_id: string | null
          id: string
          name: string
          require_all_steps: boolean
          risk_level_trigger: Database["public"]["Enums"]["risk_level"]
          steps: Json
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          environment_id?: string | null
          id?: string
          name: string
          require_all_steps?: boolean
          risk_level_trigger?: Database["public"]["Enums"]["risk_level"]
          steps?: Json
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          environment_id?: string | null
          id?: string
          name?: string
          require_all_steps?: boolean
          risk_level_trigger?: Database["public"]["Enums"]["risk_level"]
          steps?: Json
        }
        Relationships: [
          {
            foreignKeyName: "approval_chains_environment_id_fkey"
            columns: ["environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
        ]
      }
      approval_decisions: {
        Row: {
          approval_chain_id: string
          approver_id: string | null
          change_request_id: string
          decided_at: string
          decision: Database["public"]["Enums"]["approval_decision_type"]
          id: string
          notes: string | null
          step_number: number
        }
        Insert: {
          approval_chain_id: string
          approver_id?: string | null
          change_request_id: string
          decided_at?: string
          decision: Database["public"]["Enums"]["approval_decision_type"]
          id?: string
          notes?: string | null
          step_number: number
        }
        Update: {
          approval_chain_id?: string
          approver_id?: string | null
          change_request_id?: string
          decided_at?: string
          decision?: Database["public"]["Enums"]["approval_decision_type"]
          id?: string
          notes?: string | null
          step_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "approval_decisions_approval_chain_id_fkey"
            columns: ["approval_chain_id"]
            isOneToOne: false
            referencedRelation: "approval_chains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approval_decisions_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string
          actor_type: Database["public"]["Enums"]["audit_actor_type"]
          details: Json | null
          id: string
          ip_address: string | null
          new_state: Json | null
          previous_state: Json | null
          resource_id: string | null
          resource_type: string | null
          session_id: string | null
          timestamp: string
        }
        Insert: {
          action: Database["public"]["Enums"]["audit_action"]
          actor_id: string
          actor_type?: Database["public"]["Enums"]["audit_actor_type"]
          details?: Json | null
          id?: string
          ip_address?: string | null
          new_state?: Json | null
          previous_state?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Update: {
          action?: Database["public"]["Enums"]["audit_action"]
          actor_id?: string
          actor_type?: Database["public"]["Enums"]["audit_actor_type"]
          details?: Json | null
          id?: string
          ip_address?: string | null
          new_state?: Json | null
          previous_state?: Json | null
          resource_id?: string | null
          resource_type?: string | null
          session_id?: string | null
          timestamp?: string
        }
        Relationships: []
      }
      audit_trace_exports: {
        Row: {
          created_at: string
          destination: string | null
          export_type: string
          exported_by: string | null
          id: string
          organization_id: string | null
          trace_count: number
        }
        Insert: {
          created_at?: string
          destination?: string | null
          export_type?: string
          exported_by?: string | null
          id?: string
          organization_id?: string | null
          trace_count?: number
        }
        Update: {
          created_at?: string
          destination?: string | null
          export_type?: string
          exported_by?: string | null
          id?: string
          organization_id?: string | null
          trace_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "audit_trace_exports_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_features: {
        Row: {
          created_at: string
          description: string | null
          feature_key: string
          globally_enabled: boolean
          id: string
          name: string
          risk_level: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          feature_key: string
          globally_enabled?: boolean
          id?: string
          name: string
          risk_level?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          feature_key?: string
          globally_enabled?: boolean
          id?: string
          name?: string
          risk_level?: string
          updated_at?: string
        }
        Relationships: []
      }
      budget_requests: {
        Row: {
          agent_id: string
          created_at: string
          current_budget_cents: number
          id: string
          reason: string
          requested_amount_cents: number
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          current_budget_cents?: number
          id?: string
          reason: string
          requested_amount_cents: number
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          current_budget_cents?: number
          id?: string
          reason?: string
          requested_amount_cents?: number
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_requests_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      change_requests: {
        Row: {
          agent_id: string | null
          agent_name: string | null
          approval_chain_id: string | null
          approval_status: Json | null
          created_at: string
          created_by: string | null
          current_approval_step: number | null
          current_config: Json | null
          description: string | null
          environment_id: string | null
          estimated_cost_cents: number | null
          id: string
          proposed_config: Json | null
          resource_type: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          risk_level: Database["public"]["Enums"]["risk_level"]
          shadow_mode: boolean
          shadow_original_status: string | null
          source: Database["public"]["Enums"]["change_request_source"]
          status: Database["public"]["Enums"]["change_request_status"]
          template_id: string | null
          title: string
        }
        Insert: {
          agent_id?: string | null
          agent_name?: string | null
          approval_chain_id?: string | null
          approval_status?: Json | null
          created_at?: string
          created_by?: string | null
          current_approval_step?: number | null
          current_config?: Json | null
          description?: string | null
          environment_id?: string | null
          estimated_cost_cents?: number | null
          id?: string
          proposed_config?: Json | null
          resource_type?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: Database["public"]["Enums"]["risk_level"]
          shadow_mode?: boolean
          shadow_original_status?: string | null
          source?: Database["public"]["Enums"]["change_request_source"]
          status?: Database["public"]["Enums"]["change_request_status"]
          template_id?: string | null
          title: string
        }
        Update: {
          agent_id?: string | null
          agent_name?: string | null
          approval_chain_id?: string | null
          approval_status?: Json | null
          created_at?: string
          created_by?: string | null
          current_approval_step?: number | null
          current_config?: Json | null
          description?: string | null
          environment_id?: string | null
          estimated_cost_cents?: number | null
          id?: string
          proposed_config?: Json | null
          resource_type?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_level?: Database["public"]["Enums"]["risk_level"]
          shadow_mode?: boolean
          shadow_original_status?: string | null
          source?: Database["public"]["Enums"]["change_request_source"]
          status?: Database["public"]["Enums"]["change_request_status"]
          template_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "change_requests_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_approval_chain_id_fkey"
            columns: ["approval_chain_id"]
            isOneToOne: false
            referencedRelation: "approval_chains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_environment_id_fkey"
            columns: ["environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "change_requests_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "infrastructure_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      dashboard_configs: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          layout: Json
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          layout?: Json
          name?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          layout?: Json
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dashboard_widgets: {
        Row: {
          config: Json
          created_at: string
          dashboard_id: string
          id: string
          position: Json
          widget_type: Database["public"]["Enums"]["widget_type"]
        }
        Insert: {
          config?: Json
          created_at?: string
          dashboard_id: string
          id?: string
          position?: Json
          widget_type: Database["public"]["Enums"]["widget_type"]
        }
        Update: {
          config?: Json
          created_at?: string
          dashboard_id?: string
          id?: string
          position?: Json
          widget_type?: Database["public"]["Enums"]["widget_type"]
        }
        Relationships: [
          {
            foreignKeyName: "dashboard_widgets_dashboard_id_fkey"
            columns: ["dashboard_id"]
            isOneToOne: false
            referencedRelation: "dashboard_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      digest_recipients: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          email: string
          id: string
          name: string | null
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email: string
          id?: string
          name?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          email?: string
          id?: string
          name?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      environments: {
        Row: {
          auto_approve_enabled: boolean
          color: string | null
          created_at: string
          criticality: Database["public"]["Enums"]["environment_criticality"]
          description: string | null
          display_name: string | null
          governance_mode: string
          icon: string | null
          id: string
          name: string
          parent_environment_id: string | null
          require_approval_from: string[] | null
        }
        Insert: {
          auto_approve_enabled?: boolean
          color?: string | null
          created_at?: string
          criticality?: Database["public"]["Enums"]["environment_criticality"]
          description?: string | null
          display_name?: string | null
          governance_mode?: string
          icon?: string | null
          id?: string
          name: string
          parent_environment_id?: string | null
          require_approval_from?: string[] | null
        }
        Update: {
          auto_approve_enabled?: boolean
          color?: string | null
          created_at?: string
          criticality?: Database["public"]["Enums"]["environment_criticality"]
          description?: string | null
          display_name?: string | null
          governance_mode?: string
          icon?: string | null
          id?: string
          name?: string
          parent_environment_id?: string | null
          require_approval_from?: string[] | null
        }
        Relationships: [
          {
            foreignKeyName: "environments_parent_environment_id_fkey"
            columns: ["parent_environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
        ]
      }
      generated_reports: {
        Row: {
          date_range_end: string
          date_range_start: string
          generated_at: string
          generated_by: string | null
          id: string
          report_data: Json
          template_type: Database["public"]["Enums"]["report_template_type"]
        }
        Insert: {
          date_range_end: string
          date_range_start: string
          generated_at?: string
          generated_by?: string | null
          id?: string
          report_data?: Json
          template_type: Database["public"]["Enums"]["report_template_type"]
        }
        Update: {
          date_range_end?: string
          date_range_start?: string
          generated_at?: string
          generated_by?: string | null
          id?: string
          report_data?: Json
          template_type?: Database["public"]["Enums"]["report_template_type"]
        }
        Relationships: []
      }
      infrastructure_templates: {
        Row: {
          active: boolean
          base_config: Json
          configurable_fields: Json
          created_at: string
          created_by: string | null
          description: string | null
          environment_id: string | null
          estimated_monthly_cost_cents: number
          id: string
          locked_fields: Json
          name: string
          resource_type: string
          updated_at: string
          version: string
        }
        Insert: {
          active?: boolean
          base_config?: Json
          configurable_fields?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          environment_id?: string | null
          estimated_monthly_cost_cents?: number
          id?: string
          locked_fields?: Json
          name: string
          resource_type: string
          updated_at?: string
          version?: string
        }
        Update: {
          active?: boolean
          base_config?: Json
          configurable_fields?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          environment_id?: string | null
          estimated_monthly_cost_cents?: number
          id?: string
          locked_fields?: Json
          name?: string
          resource_type?: string
          updated_at?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "infrastructure_templates_environment_id_fkey"
            columns: ["environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          agent_seats_limit: number
          agent_seats_used: number
          created_at: string
          current_plan: string
          evaluation_latency_p95_ms: number
          health_score: number
          human_seats_limit: number
          human_seats_used: number
          id: string
          last_active_at: string | null
          lifecycle_status: string
          name: string
          owner_email: string | null
          owner_name: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          agent_seats_limit?: number
          agent_seats_used?: number
          created_at?: string
          current_plan?: string
          evaluation_latency_p95_ms?: number
          health_score?: number
          human_seats_limit?: number
          human_seats_used?: number
          id?: string
          last_active_at?: string | null
          lifecycle_status?: string
          name: string
          owner_email?: string | null
          owner_name?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          agent_seats_limit?: number
          agent_seats_used?: number
          created_at?: string
          current_plan?: string
          evaluation_latency_p95_ms?: number
          health_score?: number
          human_seats_limit?: number
          human_seats_used?: number
          id?: string
          last_active_at?: string | null
          lifecycle_status?: string
          name?: string
          owner_email?: string | null
          owner_name?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      policies: {
        Row: {
          applicable_environments: string[] | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          name: string
          rule_logic: Json | null
          severity: Database["public"]["Enums"]["policy_severity"]
          status: Database["public"]["Enums"]["policy_status"]
          tags: string[] | null
          tier: Database["public"]["Enums"]["policy_tier"]
          updated_at: string
        }
        Insert: {
          applicable_environments?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name: string
          rule_logic?: Json | null
          severity?: Database["public"]["Enums"]["policy_severity"]
          status?: Database["public"]["Enums"]["policy_status"]
          tags?: string[] | null
          tier?: Database["public"]["Enums"]["policy_tier"]
          updated_at?: string
        }
        Update: {
          applicable_environments?: string[] | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          name?: string
          rule_logic?: Json | null
          severity?: Database["public"]["Enums"]["policy_severity"]
          status?: Database["public"]["Enums"]["policy_status"]
          tags?: string[] | null
          tier?: Database["public"]["Enums"]["policy_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      policy_evaluations: {
        Row: {
          change_request_id: string
          evaluated_at: string
          id: string
          policy_id: string
          reasoning: string | null
          result: Database["public"]["Enums"]["evaluation_result"]
        }
        Insert: {
          change_request_id: string
          evaluated_at?: string
          id?: string
          policy_id: string
          reasoning?: string | null
          result: Database["public"]["Enums"]["evaluation_result"]
        }
        Update: {
          change_request_id?: string
          evaluated_at?: string
          id?: string
          policy_id?: string
          reasoning?: string | null
          result?: Database["public"]["Enums"]["evaluation_result"]
        }
        Relationships: [
          {
            foreignKeyName: "policy_evaluations_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "policy_evaluations_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_inheritance_tree: {
        Row: {
          active: boolean
          created_at: string
          id: string
          inheritance_mode: string
          organization_id: string | null
          parent_policy_id: string | null
          policy_id: string | null
          rule_name: string
          rule_type: string
          source_scope: string
          target_scope: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          inheritance_mode?: string
          organization_id?: string | null
          parent_policy_id?: string | null
          policy_id?: string | null
          rule_name: string
          rule_type?: string
          source_scope?: string
          target_scope?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          inheritance_mode?: string
          organization_id?: string | null
          parent_policy_id?: string | null
          policy_id?: string | null
          rule_name?: string
          rule_type?: string
          source_scope?: string
          target_scope?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_inheritance_tree_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          department: string | null
          display_name: string | null
          id: string
          timezone: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          display_name?: string | null
          id?: string
          timezone?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          department?: string | null
          display_name?: string | null
          id?: string
          timezone?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reasoning_ledger: {
        Row: {
          agent_plan: string | null
          change_request_id: string
          context_window_hash: string | null
          created_at: string
          decision_reasoning: string | null
          execution_status: Database["public"]["Enums"]["execution_status"]
          final_decision: Database["public"]["Enums"]["final_decision"]
          id: string
          intent_hash: string | null
          intent_payload: Json | null
          intent_signature: string | null
          intent_summary: string | null
          policies_evaluated: number | null
          policies_failed: number | null
          policies_passed: number | null
          previous_block_hash: string | null
          redaction_manifest: Json | null
          signing_agent_id: string | null
        }
        Insert: {
          agent_plan?: string | null
          change_request_id: string
          context_window_hash?: string | null
          created_at?: string
          decision_reasoning?: string | null
          execution_status?: Database["public"]["Enums"]["execution_status"]
          final_decision: Database["public"]["Enums"]["final_decision"]
          id?: string
          intent_hash?: string | null
          intent_payload?: Json | null
          intent_signature?: string | null
          intent_summary?: string | null
          policies_evaluated?: number | null
          policies_failed?: number | null
          policies_passed?: number | null
          previous_block_hash?: string | null
          redaction_manifest?: Json | null
          signing_agent_id?: string | null
        }
        Update: {
          agent_plan?: string | null
          change_request_id?: string
          context_window_hash?: string | null
          created_at?: string
          decision_reasoning?: string | null
          execution_status?: Database["public"]["Enums"]["execution_status"]
          final_decision?: Database["public"]["Enums"]["final_decision"]
          id?: string
          intent_hash?: string | null
          intent_payload?: Json | null
          intent_signature?: string | null
          intent_summary?: string | null
          policies_evaluated?: number | null
          policies_failed?: number | null
          policies_passed?: number | null
          previous_block_hash?: string | null
          redaction_manifest?: Json | null
          signing_agent_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reasoning_ledger_change_request_id_fkey"
            columns: ["change_request_id"]
            isOneToOne: false
            referencedRelation: "change_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reasoning_ledger_signing_agent_id_fkey"
            columns: ["signing_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      scl_rules: {
        Row: {
          active: boolean
          applies_to_tiers: string[] | null
          compiled_constraint: Json | null
          created_at: string
          created_by: string | null
          department_scope: string[] | null
          id: string
          natural_language: string
          skill_id: string | null
        }
        Insert: {
          active?: boolean
          applies_to_tiers?: string[] | null
          compiled_constraint?: Json | null
          created_at?: string
          created_by?: string | null
          department_scope?: string[] | null
          id?: string
          natural_language: string
          skill_id?: string | null
        }
        Update: {
          active?: boolean
          applies_to_tiers?: string[] | null
          compiled_constraint?: Json | null
          created_at?: string
          created_by?: string | null
          department_scope?: string[] | null
          id?: string
          natural_language?: string
          skill_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scl_rules_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      scl_template_usage: {
        Row: {
          adoption_count: number
          category: string
          created_at: string
          id: string
          last_used_at: string | null
          organization_id: string | null
          template_name: string
        }
        Insert: {
          adoption_count?: number
          category?: string
          created_at?: string
          id?: string
          last_used_at?: string | null
          organization_id?: string | null
          template_name: string
        }
        Update: {
          adoption_count?: number
          category?: string
          created_at?: string
          id?: string
          last_used_at?: string | null
          organization_id?: string | null
          template_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "scl_template_usage_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      setup_status: {
        Row: {
          created_at: string
          dismissed_tips: Json
          id: string
          onboarding_completed: boolean
          org_id: string
          setup_progress_dismissed: boolean
          steps_completed: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dismissed_tips?: Json
          id?: string
          onboarding_completed?: boolean
          org_id?: string
          setup_progress_dismissed?: boolean
          steps_completed?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dismissed_tips?: Json
          id?: string
          onboarding_completed?: boolean
          org_id?: string
          setup_progress_dismissed?: boolean
          steps_completed?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shadow_digests: {
        Row: {
          generated_at: string
          generated_by: string | null
          id: string
          period_end: string
          period_start: string
          recipient_count: number
          summary: Json
          total_shadow_violations: number
          total_would_have_blocked: number
          trigger_type: string
        }
        Insert: {
          generated_at?: string
          generated_by?: string | null
          id?: string
          period_end: string
          period_start: string
          recipient_count?: number
          summary?: Json
          total_shadow_violations?: number
          total_would_have_blocked?: number
          trigger_type?: string
        }
        Update: {
          generated_at?: string
          generated_by?: string | null
          id?: string
          period_end?: string
          period_start?: string
          recipient_count?: number
          summary?: Json
          total_shadow_violations?: number
          total_would_have_blocked?: number
          trigger_type?: string
        }
        Relationships: []
      }
      skill_certifications: {
        Row: {
          agent_id: string
          certified_at: string
          certified_by: string | null
          evidence: Json | null
          expires_at: string | null
          id: string
          skill_id: string
          status: Database["public"]["Enums"]["certification_status"]
        }
        Insert: {
          agent_id: string
          certified_at?: string
          certified_by?: string | null
          evidence?: Json | null
          expires_at?: string | null
          id?: string
          skill_id: string
          status?: Database["public"]["Enums"]["certification_status"]
        }
        Update: {
          agent_id?: string
          certified_at?: string
          certified_by?: string | null
          evidence?: Json | null
          expires_at?: string | null
          id?: string
          skill_id?: string
          status?: Database["public"]["Enums"]["certification_status"]
        }
        Relationships: [
          {
            foreignKeyName: "skill_certifications_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "skill_certifications_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      skills: {
        Row: {
          behavior_rules: Json | null
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          environment_scope: string[] | null
          id: string
          linked_policy_ids: string[] | null
          name: string
          owner_id: string | null
          status: Database["public"]["Enums"]["skill_status"]
          team_scope: string[] | null
          tier: Database["public"]["Enums"]["skill_tier"]
          updated_at: string
        }
        Insert: {
          behavior_rules?: Json | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          environment_scope?: string[] | null
          id?: string
          linked_policy_ids?: string[] | null
          name: string
          owner_id?: string | null
          status?: Database["public"]["Enums"]["skill_status"]
          team_scope?: string[] | null
          tier?: Database["public"]["Enums"]["skill_tier"]
          updated_at?: string
        }
        Update: {
          behavior_rules?: Json | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          environment_scope?: string[] | null
          id?: string
          linked_policy_ids?: string[] | null
          name?: string
          owner_id?: string | null
          status?: Database["public"]["Enums"]["skill_status"]
          team_scope?: string[] | null
          tier?: Database["public"]["Enums"]["skill_tier"]
          updated_at?: string
        }
        Relationships: []
      }
      social_graph_context: {
        Row: {
          created_at: string
          department: string | null
          display_name: string
          id: string
          reports_to: string | null
          seniority_level: Database["public"]["Enums"]["seniority_level"]
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          department?: string | null
          display_name: string
          id?: string
          reports_to?: string | null
          seniority_level?: Database["public"]["Enums"]["seniority_level"]
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          department?: string | null
          display_name?: string
          id?: string
          reports_to?: string | null
          seniority_level?: Database["public"]["Enums"]["seniority_level"]
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      team_members: {
        Row: {
          can_approve: boolean
          created_at: string
          id: string
          role: Database["public"]["Enums"]["team_member_role"]
          team_id: string
          user_id: string
        }
        Insert: {
          can_approve?: boolean
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["team_member_role"]
          team_id: string
          user_id: string
        }
        Update: {
          can_approve?: boolean
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["team_member_role"]
          team_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "teams"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      tenant_beta_features: {
        Row: {
          beta_feature_id: string
          enabled: boolean
          enabled_at: string | null
          enabled_by: string | null
          id: string
          organization_id: string
        }
        Insert: {
          beta_feature_id: string
          enabled?: boolean
          enabled_at?: string | null
          enabled_by?: string | null
          id?: string
          organization_id: string
        }
        Update: {
          beta_feature_id?: string
          enabled?: boolean
          enabled_at?: string | null
          enabled_by?: string | null
          id?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_beta_features_beta_feature_id_fkey"
            columns: ["beta_feature_id"]
            isOneToOne: false
            referencedRelation: "beta_features"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_beta_features_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_integrations: {
        Row: {
          active: boolean
          created_at: string
          error_rate: number
          id: string
          last_error: string | null
          last_intent_at: string | null
          organization_id: string
          provider: string
          status: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          error_rate?: number
          id?: string
          last_error?: string | null
          last_intent_at?: string | null
          organization_id: string
          provider: string
          status?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          error_rate?: number
          id?: string
          last_error?: string | null
          last_intent_at?: string | null
          organization_id?: string
          provider?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_integrations_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_scl_snippets: {
        Row: {
          active: boolean
          created_at: string
          id: string
          layer: string
          organization_id: string
          snippet: string
          title: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          layer?: string
          organization_id: string
          snippet: string
          title: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          layer?: string
          organization_id?: string
          snippet?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_scl_snippets_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verifiable_credentials: {
        Row: {
          agent_id: string
          claims: Json
          credential_type: string
          expires_at: string | null
          id: string
          issued_at: string
          issuer_did: string
          proof: Json
          revoked_at: string | null
          source_environment_id: string | null
          status: string
          subject_did: string
          target_environment_id: string | null
        }
        Insert: {
          agent_id: string
          claims?: Json
          credential_type?: string
          expires_at?: string | null
          id?: string
          issued_at?: string
          issuer_did: string
          proof?: Json
          revoked_at?: string | null
          source_environment_id?: string | null
          status?: string
          subject_did: string
          target_environment_id?: string | null
        }
        Update: {
          agent_id?: string
          claims?: Json
          credential_type?: string
          expires_at?: string | null
          id?: string
          issued_at?: string
          issuer_did?: string
          proof?: Json
          revoked_at?: string | null
          source_environment_id?: string | null
          status?: string
          subject_did?: string
          target_environment_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "verifiable_credentials_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifiable_credentials_source_environment_id_fkey"
            columns: ["source_environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verifiable_credentials_target_environment_id_fkey"
            columns: ["target_environment_id"]
            isOneToOne: false
            referencedRelation: "environments"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist: {
        Row: {
          agent_count: string
          company: string
          created_at: string
          full_name: string
          id: string
          invited_at: string | null
          role: string
          status: string
          work_email: string
        }
        Insert: {
          agent_count: string
          company: string
          created_at?: string
          full_name: string
          id?: string
          invited_at?: string | null
          role: string
          status?: string
          work_email: string
        }
        Update: {
          agent_count?: string
          company?: string
          created_at?: string
          full_name?: string
          id?: string
          invited_at?: string | null
          role?: string
          status?: string
          work_email?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempted_at: string
          duration_ms: number
          event_type: string
          id: string
          payload: Json
          response_body: string | null
          response_status: number | null
          success: boolean
          webhook_endpoint_id: string
        }
        Insert: {
          attempted_at?: string
          duration_ms?: number
          event_type: string
          id?: string
          payload?: Json
          response_body?: string | null
          response_status?: number | null
          success?: boolean
          webhook_endpoint_id: string
        }
        Update: {
          attempted_at?: string
          duration_ms?: number
          event_type?: string
          id?: string
          payload?: Json
          response_body?: string | null
          response_status?: number | null
          success?: boolean
          webhook_endpoint_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_webhook_endpoint_id_fkey"
            columns: ["webhook_endpoint_id"]
            isOneToOne: false
            referencedRelation: "webhook_endpoints"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_endpoints: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          environment_filter: string[] | null
          events: string[]
          failure_count: number
          id: string
          last_triggered_at: string | null
          name: string
          risk_level_filter: string[] | null
          secret: string
          url: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          environment_filter?: string[] | null
          events?: string[]
          failure_count?: number
          id?: string
          last_triggered_at?: string | null
          name: string
          risk_level_filter?: string[] | null
          secret: string
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          environment_filter?: string[] | null
          events?: string[]
          failure_count?: number
          id?: string
          last_triggered_at?: string | null
          name?: string
          risk_level_filter?: string[] | null
          secret?: string
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      agent_status: "active" | "inactive" | "suspended"
      agent_trust_level: "new" | "trusted" | "restricted"
      app_role: "admin" | "viewer"
      approval_decision_type: "approved" | "rejected" | "delegated"
      audit_action:
        | "policy_created"
        | "policy_updated"
        | "policy_deleted"
        | "policy_activated"
        | "policy_deactivated"
        | "change_request_submitted"
        | "change_request_auto_approved"
        | "change_request_approved"
        | "change_request_rejected"
        | "change_request_blocked"
        | "agent_registered"
        | "agent_suspended"
        | "agent_trust_changed"
        | "agent_key_regenerated"
        | "simulation_run"
        | "report_exported"
        | "user_login"
        | "user_logout"
        | "shadow_breach"
      audit_actor_type: "user" | "agent" | "system"
      certification_status: "active" | "revoked" | "expired"
      change_request_source: "agent" | "manual"
      change_request_status:
        | "pending_review"
        | "approved"
        | "rejected"
        | "auto_approved"
        | "blocked"
      environment_criticality: "critical" | "high" | "medium" | "low"
      evaluation_result: "pass" | "fail" | "warning"
      execution_status: "pending" | "executed" | "rolled_back" | "cancelled"
      final_decision: "approved" | "rejected" | "escalated"
      policy_severity: "critical" | "high" | "medium" | "low"
      policy_status: "active" | "inactive" | "draft"
      policy_tier: "safety" | "compliance" | "culture"
      report_template_type: "soc2" | "iso27001" | "custom"
      risk_level: "low" | "medium" | "high"
      seniority_level:
        | "executive"
        | "director"
        | "manager"
        | "senior"
        | "mid"
        | "junior"
        | "intern"
      skill_status: "draft" | "active" | "archived"
      skill_tier: "org" | "methodology" | "personal"
      team_member_role: "member" | "lead" | "admin"
      widget_type:
        | "total_change_requests"
        | "auto_approval_rate"
        | "policy_violations_caught"
        | "avg_review_time"
        | "days_since_critical_violation"
        | "active_agents_count"
        | "safety_adherence_rate"
        | "compliance_adherence_rate"
        | "pending_approvals_count"
        | "changes_over_time"
        | "policy_violations_by_type"
        | "agent_performance_comparison"
        | "risk_distribution"
        | "evaluation_outcomes_trend"
        | "recent_activity"
        | "pending_reviews"
        | "agent_alerts"
        | "recent_policy_changes"
        | "top_violated_policies"
        | "policy_health_score"
        | "compliance_summary"
        | "quick_actions"
        | "shadow_alerts"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      agent_status: ["active", "inactive", "suspended"],
      agent_trust_level: ["new", "trusted", "restricted"],
      app_role: ["admin", "viewer"],
      approval_decision_type: ["approved", "rejected", "delegated"],
      audit_action: [
        "policy_created",
        "policy_updated",
        "policy_deleted",
        "policy_activated",
        "policy_deactivated",
        "change_request_submitted",
        "change_request_auto_approved",
        "change_request_approved",
        "change_request_rejected",
        "change_request_blocked",
        "agent_registered",
        "agent_suspended",
        "agent_trust_changed",
        "agent_key_regenerated",
        "simulation_run",
        "report_exported",
        "user_login",
        "user_logout",
        "shadow_breach",
      ],
      audit_actor_type: ["user", "agent", "system"],
      certification_status: ["active", "revoked", "expired"],
      change_request_source: ["agent", "manual"],
      change_request_status: [
        "pending_review",
        "approved",
        "rejected",
        "auto_approved",
        "blocked",
      ],
      environment_criticality: ["critical", "high", "medium", "low"],
      evaluation_result: ["pass", "fail", "warning"],
      execution_status: ["pending", "executed", "rolled_back", "cancelled"],
      final_decision: ["approved", "rejected", "escalated"],
      policy_severity: ["critical", "high", "medium", "low"],
      policy_status: ["active", "inactive", "draft"],
      policy_tier: ["safety", "compliance", "culture"],
      report_template_type: ["soc2", "iso27001", "custom"],
      risk_level: ["low", "medium", "high"],
      seniority_level: [
        "executive",
        "director",
        "manager",
        "senior",
        "mid",
        "junior",
        "intern",
      ],
      skill_status: ["draft", "active", "archived"],
      skill_tier: ["org", "methodology", "personal"],
      team_member_role: ["member", "lead", "admin"],
      widget_type: [
        "total_change_requests",
        "auto_approval_rate",
        "policy_violations_caught",
        "avg_review_time",
        "days_since_critical_violation",
        "active_agents_count",
        "safety_adherence_rate",
        "compliance_adherence_rate",
        "pending_approvals_count",
        "changes_over_time",
        "policy_violations_by_type",
        "agent_performance_comparison",
        "risk_distribution",
        "evaluation_outcomes_trend",
        "recent_activity",
        "pending_reviews",
        "agent_alerts",
        "recent_policy_changes",
        "top_violated_policies",
        "policy_health_score",
        "compliance_summary",
        "quick_actions",
        "shadow_alerts",
      ],
    },
  },
} as const
