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
      access_periods: {
        Row: {
          access_period_key: string
          created_at: string
          default_price_cents: number | null
          id: string
          is_active: boolean
          label: string
          notes: string | null
          short_label: string | null
          sort_order: number | null
          updated_at: string
          valid_from: string
          valid_until: string
        }
        Insert: {
          access_period_key: string
          created_at?: string
          default_price_cents?: number | null
          id?: string
          is_active?: boolean
          label: string
          notes?: string | null
          short_label?: string | null
          sort_order?: number | null
          updated_at?: string
          valid_from: string
          valid_until: string
        }
        Update: {
          access_period_key?: string
          created_at?: string
          default_price_cents?: number | null
          id?: string
          is_active?: boolean
          label?: string
          notes?: string | null
          short_label?: string | null
          sort_order?: number | null
          updated_at?: string
          valid_from?: string
          valid_until?: string
        }
        Relationships: []
      }
      account_aliases: {
        Row: {
          canonical_name: string
          course_short: string | null
          created_at: string
          id: string
          preferred_display_name: string
        }
        Insert: {
          canonical_name: string
          course_short?: string | null
          created_at?: string
          id?: string
          preferred_display_name: string
        }
        Update: {
          canonical_name?: string
          course_short?: string | null
          created_at?: string
          id?: string
          preferred_display_name?: string
        }
        Relationships: []
      }
      activity_log: {
        Row: {
          actor_id: string | null
          actor_type: Database["public"]["Enums"]["actor_type"]
          created_at: string
          duration_ms: number | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["entity_type"]
          event_type: string
          id: string
          message: string
          model: string
          payload_json: Json
          provider: string
          severity: Database["public"]["Enums"]["log_severity"]
        }
        Insert: {
          actor_id?: string | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          created_at?: string
          duration_ms?: number | null
          entity_id: string
          entity_type: Database["public"]["Enums"]["entity_type"]
          event_type?: string
          id?: string
          message?: string
          model?: string
          payload_json?: Json
          provider?: string
          severity?: Database["public"]["Enums"]["log_severity"]
        }
        Update: {
          actor_id?: string | null
          actor_type?: Database["public"]["Enums"]["actor_type"]
          created_at?: string
          duration_ms?: number | null
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["entity_type"]
          event_type?: string
          id?: string
          message?: string
          model?: string
          payload_json?: Json
          provider?: string
          severity?: Database["public"]["Enums"]["log_severity"]
        }
        Relationships: []
      }
      admin_notes: {
        Row: {
          created_at: string
          created_by: string | null
          entity_id: string
          entity_type: string
          id: string
          note: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          entity_id: string
          entity_type?: string
          id?: string
          note?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          entity_id?: string
          entity_type?: string
          id?: string
          note?: string
        }
        Relationships: []
      }
      ai_cost_log: {
        Row: {
          asset_code: string | null
          chapter_id: string | null
          created_at: string
          estimated_cost_usd: number | null
          id: string
          image_count: number | null
          input_tokens: number | null
          metadata: Json | null
          model: string | null
          operation_type: string
          output_tokens: number | null
          topic_id: string | null
        }
        Insert: {
          asset_code?: string | null
          chapter_id?: string | null
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          image_count?: number | null
          input_tokens?: number | null
          metadata?: Json | null
          model?: string | null
          operation_type: string
          output_tokens?: number | null
          topic_id?: string | null
        }
        Update: {
          asset_code?: string | null
          chapter_id?: string | null
          created_at?: string
          estimated_cost_usd?: number | null
          id?: string
          image_count?: number | null
          input_tokens?: number | null
          metadata?: Json | null
          model?: string | null
          operation_type?: string
          output_tokens?: number | null
          topic_id?: string | null
        }
        Relationships: []
      }
      ai_generation_cache: {
        Row: {
          action_type: string
          cache_key: string
          chapter_id: string | null
          completion_tokens: number | null
          course_id: string | null
          created_at: string
          error_message: string | null
          flagged: boolean
          generated_by_user_id: string | null
          id: string
          latency_ms: number | null
          model_version: string
          problem_id: string | null
          problem_version: string | null
          prompt_tokens: number | null
          prompt_version: string
          response_json: Json | null
          response_text: string | null
          session_id: string | null
          solution_version: string | null
          status: string
          tool_type: string
          total_tokens: number | null
          updated_at: string
        }
        Insert: {
          action_type: string
          cache_key: string
          chapter_id?: string | null
          completion_tokens?: number | null
          course_id?: string | null
          created_at?: string
          error_message?: string | null
          flagged?: boolean
          generated_by_user_id?: string | null
          id?: string
          latency_ms?: number | null
          model_version: string
          problem_id?: string | null
          problem_version?: string | null
          prompt_tokens?: number | null
          prompt_version: string
          response_json?: Json | null
          response_text?: string | null
          session_id?: string | null
          solution_version?: string | null
          status: string
          tool_type: string
          total_tokens?: number | null
          updated_at?: string
        }
        Update: {
          action_type?: string
          cache_key?: string
          chapter_id?: string | null
          completion_tokens?: number | null
          course_id?: string | null
          created_at?: string
          error_message?: string | null
          flagged?: boolean
          generated_by_user_id?: string | null
          id?: string
          latency_ms?: number | null
          model_version?: string
          problem_id?: string | null
          problem_version?: string | null
          prompt_tokens?: number | null
          prompt_version?: string
          response_json?: Json | null
          response_text?: string | null
          session_id?: string | null
          solution_version?: string | null
          status?: string
          tool_type?: string
          total_tokens?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_request_log: {
        Row: {
          action_type: string | null
          cache_hit: boolean
          cache_key: string | null
          chapter_id: string | null
          completion_tokens: number | null
          created_at: string
          error_message: string | null
          id: string
          latency_ms: number | null
          model_used: string | null
          problem_id: string | null
          prompt_tokens: number | null
          reasoning_effort: string | null
          session_id: string | null
          tool_type: string | null
          total_tokens: number | null
          user_id: string | null
        }
        Insert: {
          action_type?: string | null
          cache_hit: boolean
          cache_key?: string | null
          chapter_id?: string | null
          completion_tokens?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          model_used?: string | null
          problem_id?: string | null
          prompt_tokens?: number | null
          reasoning_effort?: string | null
          session_id?: string | null
          tool_type?: string | null
          total_tokens?: number | null
          user_id?: string | null
        }
        Update: {
          action_type?: string | null
          cache_hit?: boolean
          cache_key?: string | null
          chapter_id?: string | null
          completion_tokens?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          model_used?: string | null
          problem_id?: string | null
          prompt_tokens?: number | null
          reasoning_effort?: string | null
          session_id?: string | null
          tool_type?: string | null
          total_tokens?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      answer_packages: {
        Row: {
          answer_payload: Json
          approved_at: string | null
          approved_by: string | null
          computed_values: Json
          created_at: string
          extracted_inputs: Json
          generator: Database["public"]["Enums"]["answer_generator"]
          id: string
          output_type: Database["public"]["Enums"]["answer_output_type"]
          source_problem_id: string
          status: Database["public"]["Enums"]["answer_status"]
          validation_results: Json
          version: number
        }
        Insert: {
          answer_payload?: Json
          approved_at?: string | null
          approved_by?: string | null
          computed_values?: Json
          created_at?: string
          extracted_inputs?: Json
          generator?: Database["public"]["Enums"]["answer_generator"]
          id?: string
          output_type?: Database["public"]["Enums"]["answer_output_type"]
          source_problem_id: string
          status?: Database["public"]["Enums"]["answer_status"]
          validation_results?: Json
          version?: number
        }
        Update: {
          answer_payload?: Json
          approved_at?: string | null
          approved_by?: string | null
          computed_values?: Json
          created_at?: string
          extracted_inputs?: Json
          generator?: Database["public"]["Enums"]["answer_generator"]
          id?: string
          output_type?: Database["public"]["Enums"]["answer_output_type"]
          source_problem_id?: string
          status?: Database["public"]["Enums"]["answer_status"]
          validation_results?: Json
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "answer_packages_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string | null
          value: string | null
        }
        Insert: {
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      asset_events: {
        Row: {
          asset_name: string
          chapter_id: string | null
          course_id: string | null
          created_at: string
          event_type: string
          id: string
          is_lw_embed: boolean
          is_preview_mode: boolean
          lw_course_id: string | null
          lw_email: string | null
          lw_name: string | null
          lw_unit_id: string | null
          lw_user_id: string | null
          referrer: string | null
          seconds_spent: number | null
          section_name: string | null
          teaching_asset_id: string | null
          user_agent: string | null
        }
        Insert: {
          asset_name: string
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          is_lw_embed?: boolean
          is_preview_mode?: boolean
          lw_course_id?: string | null
          lw_email?: string | null
          lw_name?: string | null
          lw_unit_id?: string | null
          lw_user_id?: string | null
          referrer?: string | null
          seconds_spent?: number | null
          section_name?: string | null
          teaching_asset_id?: string | null
          user_agent?: string | null
        }
        Update: {
          asset_name?: string
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          is_lw_embed?: boolean
          is_preview_mode?: boolean
          lw_course_id?: string | null
          lw_email?: string | null
          lw_name?: string | null
          lw_unit_id?: string | null
          lw_user_id?: string | null
          referrer?: string | null
          seconds_spent?: number | null
          section_name?: string | null
          teaching_asset_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_events_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_flags: {
        Row: {
          created_at: string
          flag_reason: string
          flagged_by_va_id: string | null
          id: string
          notes: string | null
          resolved_at: string | null
          status: string
          teaching_asset_id: string
        }
        Insert: {
          created_at?: string
          flag_reason?: string
          flagged_by_va_id?: string | null
          id?: string
          notes?: string | null
          resolved_at?: string | null
          status?: string
          teaching_asset_id: string
        }
        Update: {
          created_at?: string
          flag_reason?: string
          flagged_by_va_id?: string | null
          id?: string
          notes?: string | null
          resolved_at?: string | null
          status?: string
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_flags_flagged_by_va_id_fkey"
            columns: ["flagged_by_va_id"]
            isOneToOne: false
            referencedRelation: "va_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asset_flags_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_flowcharts: {
        Row: {
          created_at: string
          flowchart_image_id: string | null
          flowchart_image_url: string | null
          id: string
          instruction_label: string | null
          instruction_number: number
          teaching_asset_id: string
        }
        Insert: {
          created_at?: string
          flowchart_image_id?: string | null
          flowchart_image_url?: string | null
          id?: string
          instruction_label?: string | null
          instruction_number?: number
          teaching_asset_id: string
        }
        Update: {
          created_at?: string
          flowchart_image_id?: string | null
          flowchart_image_url?: string | null
          id?: string
          instruction_label?: string | null
          instruction_number?: number
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_flowcharts_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_groups: {
        Row: {
          created_at: string
          group_code: string
          id: string
        }
        Insert: {
          created_at?: string
          group_code?: string
          id?: string
        }
        Update: {
          created_at?: string
          group_code?: string
          id?: string
        }
        Relationships: []
      }
      asset_issue_reports: {
        Row: {
          asset_name: string | null
          created_at: string | null
          id: string
          message: string
          reporter_email: string | null
          status: string | null
          teaching_asset_id: string | null
        }
        Insert: {
          asset_name?: string | null
          created_at?: string | null
          id?: string
          message: string
          reporter_email?: string | null
          status?: string | null
          teaching_asset_id?: string | null
        }
        Update: {
          asset_name?: string | null
          created_at?: string | null
          id?: string
          message?: string
          reporter_email?: string | null
          status?: string | null
          teaching_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_issue_reports_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_share_events: {
        Row: {
          asset_name: string
          created_at: string
          event_type: string
          id: string
          referrer: string | null
          teaching_asset_id: string | null
          user_agent: string | null
        }
        Insert: {
          asset_name: string
          created_at?: string
          event_type: string
          id?: string
          referrer?: string | null
          teaching_asset_id?: string | null
          user_agent?: string | null
        }
        Update: {
          asset_name?: string
          created_at?: string
          event_type?: string
          id?: string
          referrer?: string | null
          teaching_asset_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_share_events_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_code: string
          chapter_number: number
          confidence_score: number
          course_id: string
          created_at: string
          difficulty_estimate: number
          exercise_code: string
          google_sheet_url: string
          group_id: string | null
          id: string
          ocr_text: string
          source_problem_text: string
          status: Database["public"]["Enums"]["asset_status"]
          textbook_id: string | null
          variant_problem_text: string
          variant_solution_text: string
          video_status: Database["public"]["Enums"]["asset_video_status"]
          walkthrough_video_url: string
        }
        Insert: {
          asset_code: string
          chapter_number: number
          confidence_score?: number
          course_id: string
          created_at?: string
          difficulty_estimate?: number
          exercise_code?: string
          google_sheet_url?: string
          group_id?: string | null
          id?: string
          ocr_text?: string
          source_problem_text?: string
          status?: Database["public"]["Enums"]["asset_status"]
          textbook_id?: string | null
          variant_problem_text?: string
          variant_solution_text?: string
          video_status?: Database["public"]["Enums"]["asset_video_status"]
          walkthrough_video_url?: string
        }
        Update: {
          asset_code?: string
          chapter_number?: number
          confidence_score?: number
          course_id?: string
          created_at?: string
          difficulty_estimate?: number
          exercise_code?: string
          google_sheet_url?: string
          group_id?: string | null
          id?: string
          ocr_text?: string
          source_problem_text?: string
          status?: Database["public"]["Enums"]["asset_status"]
          textbook_id?: string | null
          variant_problem_text?: string
          variant_solution_text?: string
          video_status?: Database["public"]["Enums"]["asset_video_status"]
          walkthrough_video_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "asset_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_textbook_id_fkey"
            columns: ["textbook_id"]
            isOneToOne: false
            referencedRelation: "textbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      background_jobs: {
        Row: {
          batch_id: string
          completed_at: string | null
          created_at: string
          error: string | null
          id: string
          job_type: string
          payload: Json
          started_at: string | null
          status: string
        }
        Insert: {
          batch_id?: string
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_type: string
          payload?: Json
          started_at?: string | null
          status?: string
        }
        Update: {
          batch_id?: string
          completed_at?: string | null
          created_at?: string
          error?: string | null
          id?: string
          job_type?: string
          payload?: Json
          started_at?: string | null
          status?: string
        }
        Relationships: []
      }
      banked_questions: {
        Row: {
          ai_confidence_score: number
          answer_a: string
          answer_b: string
          answer_c: string
          answer_d: string
          answer_e: string
          asset_id: string | null
          correct_answer: string
          created_at: string
          difficulty: number
          id: string
          question_text: string
          question_type: Database["public"]["Enums"]["banked_question_type"]
          rating: number | null
          rejection_notes: string | null
          review_status: Database["public"]["Enums"]["question_review_status"]
          short_explanation: string
          teaching_asset_id: string | null
        }
        Insert: {
          ai_confidence_score?: number
          answer_a?: string
          answer_b?: string
          answer_c?: string
          answer_d?: string
          answer_e?: string
          asset_id?: string | null
          correct_answer?: string
          created_at?: string
          difficulty?: number
          id?: string
          question_text?: string
          question_type: Database["public"]["Enums"]["banked_question_type"]
          rating?: number | null
          rejection_notes?: string | null
          review_status?: Database["public"]["Enums"]["question_review_status"]
          short_explanation?: string
          teaching_asset_id?: string | null
        }
        Update: {
          ai_confidence_score?: number
          answer_a?: string
          answer_b?: string
          answer_c?: string
          answer_d?: string
          answer_e?: string
          asset_id?: string | null
          correct_answer?: string
          created_at?: string
          difficulty?: number
          id?: string
          question_text?: string
          question_type?: Database["public"]["Enums"]["banked_question_type"]
          rating?: number | null
          rejection_notes?: string | null
          review_status?: Database["public"]["Enums"]["question_review_status"]
          short_explanation?: string
          teaching_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "banked_questions_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "banked_questions_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      beta_email_schedule: {
        Row: {
          enabled: boolean
          last_run_at: string | null
          template_slug: string
          trigger_type: string
          trigger_value: number | null
          updated_at: string
        }
        Insert: {
          enabled?: boolean
          last_run_at?: string | null
          template_slug: string
          trigger_type?: string
          trigger_value?: number | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          last_run_at?: string | null
          template_slug?: string
          trigger_type?: string
          trigger_value?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "beta_email_schedule_template_slug_fkey"
            columns: ["template_slug"]
            isOneToOne: true
            referencedRelation: "beta_email_templates"
            referencedColumns: ["slug"]
          },
        ]
      }
      beta_email_sends: {
        Row: {
          created_at: string
          error: string | null
          id: string
          is_test: boolean
          recipient_email: string
          resend_id: string | null
          sent_by_user_id: string | null
          status: string
          student_id: string | null
          subject: string | null
          template_slug: string
          triggered_by: string
        }
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          is_test?: boolean
          recipient_email: string
          resend_id?: string | null
          sent_by_user_id?: string | null
          status: string
          student_id?: string | null
          subject?: string | null
          template_slug: string
          triggered_by?: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          is_test?: boolean
          recipient_email?: string
          resend_id?: string | null
          sent_by_user_id?: string | null
          status?: string
          student_id?: string | null
          subject?: string | null
          template_slug?: string
          triggered_by?: string
        }
        Relationships: []
      }
      beta_email_templates: {
        Row: {
          created_at: string
          description: string | null
          enabled: boolean
          from_email: string
          from_name: string
          html_body: string
          id: string
          is_managed: boolean
          name: string
          preheader: string | null
          reply_to: string
          slug: string
          sort_order: number
          subject: string
          text_body: string | null
          updated_at: string
          updated_by_user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          from_email?: string
          from_name?: string
          html_body: string
          id?: string
          is_managed?: boolean
          name: string
          preheader?: string | null
          reply_to?: string
          slug: string
          sort_order?: number
          subject: string
          text_body?: string | null
          updated_at?: string
          updated_by_user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          enabled?: boolean
          from_email?: string
          from_name?: string
          html_body?: string
          id?: string
          is_managed?: boolean
          name?: string
          preheader?: string | null
          reply_to?: string
          slug?: string
          sort_order?: number
          subject?: string
          text_body?: string | null
          updated_at?: string
          updated_by_user_id?: string | null
        }
        Relationships: []
      }
      beta_feedback_summaries: {
        Row: {
          categories: Json | null
          created_at: string
          date_range_end: string
          date_range_start: string
          feedback_count: number
          filters: Json
          generated_by_user_id: string | null
          id: string
          model_used: string | null
          quick_wins: Json | null
          suggested_prompts: Json | null
          summary_text: string | null
          top_chapters: Json | null
          top_features: Json | null
          top_issues: Json | null
        }
        Insert: {
          categories?: Json | null
          created_at?: string
          date_range_end: string
          date_range_start: string
          feedback_count?: number
          filters?: Json
          generated_by_user_id?: string | null
          id?: string
          model_used?: string | null
          quick_wins?: Json | null
          suggested_prompts?: Json | null
          summary_text?: string | null
          top_chapters?: Json | null
          top_features?: Json | null
          top_issues?: Json | null
        }
        Update: {
          categories?: Json | null
          created_at?: string
          date_range_end?: string
          date_range_start?: string
          feedback_count?: number
          filters?: Json
          generated_by_user_id?: string | null
          id?: string
          model_used?: string | null
          quick_wins?: Json | null
          suggested_prompts?: Json | null
          summary_text?: string | null
          top_chapters?: Json | null
          top_features?: Json | null
          top_issues?: Json | null
        }
        Relationships: []
      }
      bulk_fix_queue: {
        Row: {
          assets_errored: number
          assets_processed: number
          assets_skipped: number
          assets_succeeded: number
          completed_at: string | null
          created_at: string
          error_summary: string | null
          id: string
          model: string
          operation_key: string
          operation_name: string
          queue_position: number
          scope_chapter_id: string | null
          scope_course_id: string | null
          scope_status_filter: string
          started_at: string | null
          status: string
        }
        Insert: {
          assets_errored?: number
          assets_processed?: number
          assets_skipped?: number
          assets_succeeded?: number
          completed_at?: string | null
          created_at?: string
          error_summary?: string | null
          id?: string
          model?: string
          operation_key: string
          operation_name: string
          queue_position: number
          scope_chapter_id?: string | null
          scope_course_id?: string | null
          scope_status_filter?: string
          started_at?: string | null
          status?: string
        }
        Update: {
          assets_errored?: number
          assets_processed?: number
          assets_skipped?: number
          assets_succeeded?: number
          completed_at?: string | null
          created_at?: string
          error_summary?: string | null
          id?: string
          model?: string
          operation_key?: string
          operation_name?: string
          queue_position?: number
          scope_chapter_id?: string | null
          scope_course_id?: string | null
          scope_status_filter?: string
          started_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bulk_fix_queue_scope_chapter_id_fkey"
            columns: ["scope_chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bulk_fix_queue_scope_course_id_fkey"
            columns: ["scope_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      bundle_products: {
        Row: {
          anchor_price_cents: number
          course_ids: string[]
          created_at: string | null
          description: string | null
          discount_percent: number
          final_price_cents: number
          id: string
          is_active: boolean | null
          is_preset: boolean | null
          name: string
          semester_ids: string[]
          stripe_price_id_live: string | null
          stripe_price_id_test: string | null
          stripe_product_id_live: string | null
          stripe_product_id_test: string | null
        }
        Insert: {
          anchor_price_cents: number
          course_ids: string[]
          created_at?: string | null
          description?: string | null
          discount_percent: number
          final_price_cents: number
          id?: string
          is_active?: boolean | null
          is_preset?: boolean | null
          name: string
          semester_ids: string[]
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
        }
        Update: {
          anchor_price_cents?: number
          course_ids?: string[]
          created_at?: string | null
          description?: string | null
          discount_percent?: number
          final_price_cents?: number
          id?: string
          is_active?: boolean | null
          is_preset?: boolean | null
          name?: string
          semester_ids?: string[]
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
        }
        Relationships: []
      }
      campus_courses: {
        Row: {
          campus_id: string
          course_id: string
          course_match_confidence: number | null
          course_match_notes: string | null
          created_at: string
          display_order: number | null
          id: string
          is_active: boolean
          local_course_code: string | null
          local_course_name: string | null
          override_chapter_price_cents: number | null
          override_semester_price_cents: number | null
          source: string | null
        }
        Insert: {
          campus_id: string
          course_id: string
          course_match_confidence?: number | null
          course_match_notes?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          local_course_code?: string | null
          local_course_name?: string | null
          override_chapter_price_cents?: number | null
          override_semester_price_cents?: number | null
          source?: string | null
        }
        Update: {
          campus_id?: string
          course_id?: string
          course_match_confidence?: number | null
          course_match_notes?: string | null
          created_at?: string
          display_order?: number | null
          id?: string
          is_active?: boolean
          local_course_code?: string | null
          local_course_name?: string | null
          override_chapter_price_cents?: number | null
          override_semester_price_cents?: number | null
          source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_courses_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campus_courses_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_enrollments: {
        Row: {
          created_at: string
          enrollment_count: number
          id: string
          university_domain: string
          university_name: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          enrollment_count?: number
          id?: string
          university_domain: string
          university_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enrollment_count?: number
          id?: string
          university_domain?: string
          university_name?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      campus_intelligence: {
        Row: {
          adoption_count_intermediate: number
          adoption_count_intro: number
          adoption_count_total: number
          adoption_rank_intermediate: number | null
          adoption_rank_intro: number | null
          adoption_sources: Json
          adoption_tracks: Json
          ai_opportunity_notes: string | null
          ai_risk_notes: string | null
          ai_summary: string | null
          bap_presence_score: number
          best_contact_type: string | null
          campus_id: string
          campus_name: string | null
          city: string | null
          content_priority_score: number
          conversion_signal_score: number
          country: string | null
          country_code: string | null
          created_at: string
          existing_paid_signup_count: number
          existing_signup_count: number
          greek_presence_score: number
          id: string
          institution_name: string | null
          institution_type: string | null
          international: boolean
          is_high_value_market: boolean
          is_international_experimental: boolean
          is_target_market: boolean
          landing_page_priority_score: number
          market_priority: string
          market_region: string | null
          metadata: Json
          outreach_notes: string | null
          outreach_readiness_score: number
          outreach_status: string
          priority_score: number
          priority_tier: string
          professor_signal_score: number
          raw_source_json: Json
          reddit_accounting_mentions: number
          reddit_confidence: number
          reddit_mentions: number
          region: string | null
          seo_priority_score: number
          social_signal_score: number
          source_raw_count: number | null
          source_raw_location: string | null
          source_raw_name: string | null
          source_raw_rank: number | null
          state: string | null
          tam_confidence_label: string
          tam_score: number
          tam_tier: string
          tam_total_base: number
          updated_at: string
          warm_connection_notes: string | null
        }
        Insert: {
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_rank_intermediate?: number | null
          adoption_rank_intro?: number | null
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_opportunity_notes?: string | null
          ai_risk_notes?: string | null
          ai_summary?: string | null
          bap_presence_score?: number
          best_contact_type?: string | null
          campus_id: string
          campus_name?: string | null
          city?: string | null
          content_priority_score?: number
          conversion_signal_score?: number
          country?: string | null
          country_code?: string | null
          created_at?: string
          existing_paid_signup_count?: number
          existing_signup_count?: number
          greek_presence_score?: number
          id?: string
          institution_name?: string | null
          institution_type?: string | null
          international?: boolean
          is_high_value_market?: boolean
          is_international_experimental?: boolean
          is_target_market?: boolean
          landing_page_priority_score?: number
          market_priority?: string
          market_region?: string | null
          metadata?: Json
          outreach_notes?: string | null
          outreach_readiness_score?: number
          outreach_status?: string
          priority_score?: number
          priority_tier?: string
          professor_signal_score?: number
          raw_source_json?: Json
          reddit_accounting_mentions?: number
          reddit_confidence?: number
          reddit_mentions?: number
          region?: string | null
          seo_priority_score?: number
          social_signal_score?: number
          source_raw_count?: number | null
          source_raw_location?: string | null
          source_raw_name?: string | null
          source_raw_rank?: number | null
          state?: string | null
          tam_confidence_label?: string
          tam_score?: number
          tam_tier?: string
          tam_total_base?: number
          updated_at?: string
          warm_connection_notes?: string | null
        }
        Update: {
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_rank_intermediate?: number | null
          adoption_rank_intro?: number | null
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_opportunity_notes?: string | null
          ai_risk_notes?: string | null
          ai_summary?: string | null
          bap_presence_score?: number
          best_contact_type?: string | null
          campus_id?: string
          campus_name?: string | null
          city?: string | null
          content_priority_score?: number
          conversion_signal_score?: number
          country?: string | null
          country_code?: string | null
          created_at?: string
          existing_paid_signup_count?: number
          existing_signup_count?: number
          greek_presence_score?: number
          id?: string
          institution_name?: string | null
          institution_type?: string | null
          international?: boolean
          is_high_value_market?: boolean
          is_international_experimental?: boolean
          is_target_market?: boolean
          landing_page_priority_score?: number
          market_priority?: string
          market_region?: string | null
          metadata?: Json
          outreach_notes?: string | null
          outreach_readiness_score?: number
          outreach_status?: string
          priority_score?: number
          priority_tier?: string
          professor_signal_score?: number
          raw_source_json?: Json
          reddit_accounting_mentions?: number
          reddit_confidence?: number
          reddit_mentions?: number
          region?: string | null
          seo_priority_score?: number
          social_signal_score?: number
          source_raw_count?: number | null
          source_raw_location?: string | null
          source_raw_name?: string | null
          source_raw_rank?: number | null
          state?: string | null
          tam_confidence_label?: string
          tam_score?: number
          tam_tier?: string
          tam_total_base?: number
          updated_at?: string
          warm_connection_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_intelligence_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: true
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_landing_pages: {
        Row: {
          booking_link: string | null
          color_review_status: string
          course_codes: string[]
          created_at: string
          fallback_to_default_colors: boolean
          id: string
          mascot: string | null
          notes: string | null
          primary_color: string | null
          school_name: string
          secondary_color: string | null
          slug: string
          status: string
          updated_at: string
          use_school_colors: boolean
        }
        Insert: {
          booking_link?: string | null
          color_review_status?: string
          course_codes?: string[]
          created_at?: string
          fallback_to_default_colors?: boolean
          id?: string
          mascot?: string | null
          notes?: string | null
          primary_color?: string | null
          school_name: string
          secondary_color?: string | null
          slug: string
          status?: string
          updated_at?: string
          use_school_colors?: boolean
        }
        Update: {
          booking_link?: string | null
          color_review_status?: string
          course_codes?: string[]
          created_at?: string
          fallback_to_default_colors?: boolean
          id?: string
          mascot?: string | null
          notes?: string | null
          primary_color?: string | null
          school_name?: string
          secondary_color?: string | null
          slug?: string
          status?: string
          updated_at?: string
          use_school_colors?: boolean
        }
        Relationships: []
      }
      campus_pricing: {
        Row: {
          access_period_key: string | null
          anchor_price_cents: number | null
          campus_id: string | null
          checkout_label: string | null
          created_at: string
          discount_label: string | null
          discount_percent: number | null
          id: string
          internal_notes: string | null
          is_active: boolean
          label: string | null
          price_cents: number
          pricing_tier: string | null
          product_type: string
          updated_at: string
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          access_period_key?: string | null
          anchor_price_cents?: number | null
          campus_id?: string | null
          checkout_label?: string | null
          created_at?: string
          discount_label?: string | null
          discount_percent?: number | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          label?: string | null
          price_cents: number
          pricing_tier?: string | null
          product_type: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          access_period_key?: string | null
          anchor_price_cents?: number | null
          campus_id?: string | null
          checkout_label?: string | null
          created_at?: string
          discount_label?: string | null
          discount_percent?: number | null
          id?: string
          internal_notes?: string | null
          is_active?: boolean
          label?: string | null
          price_cents?: number
          pricing_tier?: string | null
          product_type?: string
          updated_at?: string
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_pricing_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_professor_signals: {
        Row: {
          avg_num_ratings: number | null
          avg_overall_rating: number | null
          campus_id: string
          created_at: string
          department_filter: string | null
          high_rating_count: number
          id: string
          last_checked_at: string | null
          low_rating_count: number
          match_confidence: number
          professor_count: number
          raw_summary_json: Json
          source: string
          source_school_id: string | null
          source_school_url: string | null
          status: string
          updated_at: string
        }
        Insert: {
          avg_num_ratings?: number | null
          avg_overall_rating?: number | null
          campus_id: string
          created_at?: string
          department_filter?: string | null
          high_rating_count?: number
          id?: string
          last_checked_at?: string | null
          low_rating_count?: number
          match_confidence?: number
          professor_count?: number
          raw_summary_json?: Json
          source?: string
          source_school_id?: string | null
          source_school_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          avg_num_ratings?: number | null
          avg_overall_rating?: number | null
          campus_id?: string
          created_at?: string
          department_filter?: string | null
          high_rating_count?: number
          id?: string
          last_checked_at?: string | null
          low_rating_count?: number
          match_confidence?: number
          professor_count?: number
          raw_summary_json?: Json
          source?: string
          source_school_id?: string | null
          source_school_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_professor_signals_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_professors: {
        Row: {
          campus_id: string
          created_at: string
          department: string | null
          email: string | null
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          campus_id: string
          created_at?: string
          department?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          campus_id?: string
          created_at?: string
          department?: string | null
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_professors_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_signals: {
        Row: {
          campus_id: string
          confidence_score: number | null
          created_at: string
          id: string
          metadata: Json
          signal_source: string | null
          signal_type: string
          signal_value: number | null
        }
        Insert: {
          campus_id: string
          confidence_score?: number | null
          created_at?: string
          id?: string
          metadata?: Json
          signal_source?: string | null
          signal_type: string
          signal_value?: number | null
        }
        Update: {
          campus_id?: string
          confidence_score?: number | null
          created_at?: string
          id?: string
          metadata?: Json
          signal_source?: string | null
          signal_type?: string
          signal_value?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "campus_signals_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campus_tam_estimates: {
        Row: {
          accounting_completions: number | null
          accounting_major_estimate: number | null
          adoption_count_intermediate: number
          adoption_count_intro: number
          adoption_count_total: number
          adoption_sources: Json
          adoption_tracks: Json
          ai_summary: string | null
          assumptions_json: Json
          business_completions: number | null
          business_school_enrollment: number | null
          campus_id: string
          confidence_label: string
          confidence_score: number
          created_at: string
          estimated_at: string
          id: string
          manual_intermediate1_estimate: number | null
          manual_intermediate2_estimate: number | null
          manual_intro1_estimate: number | null
          manual_intro2_estimate: number | null
          manual_notes: string | null
          raw_source_json: Json
          source_type: string
          source_url: string | null
          source_year: string | null
          tam_intermediate1_base: number
          tam_intermediate1_high: number
          tam_intermediate1_low: number
          tam_intermediate2_base: number
          tam_intermediate2_high: number
          tam_intermediate2_low: number
          tam_intro1_base: number
          tam_intro1_high: number
          tam_intro1_low: number
          tam_intro2_base: number
          tam_intro2_high: number
          tam_intro2_low: number
          tam_notes: string | null
          tam_score: number
          tam_tier: string
          tam_total_base: number
          tam_total_high: number
          tam_total_low: number
          total_enrollment: number | null
          undergraduate_enrollment: number | null
          updated_at: string
        }
        Insert: {
          accounting_completions?: number | null
          accounting_major_estimate?: number | null
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_summary?: string | null
          assumptions_json?: Json
          business_completions?: number | null
          business_school_enrollment?: number | null
          campus_id: string
          confidence_label?: string
          confidence_score?: number
          created_at?: string
          estimated_at?: string
          id?: string
          manual_intermediate1_estimate?: number | null
          manual_intermediate2_estimate?: number | null
          manual_intro1_estimate?: number | null
          manual_intro2_estimate?: number | null
          manual_notes?: string | null
          raw_source_json?: Json
          source_type?: string
          source_url?: string | null
          source_year?: string | null
          tam_intermediate1_base?: number
          tam_intermediate1_high?: number
          tam_intermediate1_low?: number
          tam_intermediate2_base?: number
          tam_intermediate2_high?: number
          tam_intermediate2_low?: number
          tam_intro1_base?: number
          tam_intro1_high?: number
          tam_intro1_low?: number
          tam_intro2_base?: number
          tam_intro2_high?: number
          tam_intro2_low?: number
          tam_notes?: string | null
          tam_score?: number
          tam_tier?: string
          tam_total_base?: number
          tam_total_high?: number
          tam_total_low?: number
          total_enrollment?: number | null
          undergraduate_enrollment?: number | null
          updated_at?: string
        }
        Update: {
          accounting_completions?: number | null
          accounting_major_estimate?: number | null
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_summary?: string | null
          assumptions_json?: Json
          business_completions?: number | null
          business_school_enrollment?: number | null
          campus_id?: string
          confidence_label?: string
          confidence_score?: number
          created_at?: string
          estimated_at?: string
          id?: string
          manual_intermediate1_estimate?: number | null
          manual_intermediate2_estimate?: number | null
          manual_intro1_estimate?: number | null
          manual_intro2_estimate?: number | null
          manual_notes?: string | null
          raw_source_json?: Json
          source_type?: string
          source_url?: string | null
          source_year?: string | null
          tam_intermediate1_base?: number
          tam_intermediate1_high?: number
          tam_intermediate1_low?: number
          tam_intermediate2_base?: number
          tam_intermediate2_high?: number
          tam_intermediate2_low?: number
          tam_intro1_base?: number
          tam_intro1_high?: number
          tam_intro1_low?: number
          tam_intro2_base?: number
          tam_intro2_high?: number
          tam_intro2_low?: number
          tam_notes?: string | null
          tam_score?: number
          tam_tier?: string
          tam_total_base?: number
          tam_total_high?: number
          tam_total_low?: number
          total_enrollment?: number | null
          undergraduate_enrollment?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "campus_tam_estimates_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      campuses: {
        Row: {
          accounting_department_name: string | null
          adoption_count_intermediate: number
          adoption_count_intro: number
          adoption_count_total: number
          adoption_group: string | null
          adoption_rank_intermediate: number | null
          adoption_rank_intro: number | null
          adoption_source: string | null
          adoption_sources: Json
          adoption_tracks: Json
          ai_enrichment_raw_json: Json | null
          ai_enrichment_status: string | null
          annual_tuition_in_state_cents: number | null
          annual_tuition_out_state_cents: number | null
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          archived_at: string | null
          archived_by: string | null
          assigned_at: string | null
          assigned_to: string | null
          assignment_batch: string | null
          assignment_notes: string | null
          assignment_status: string
          auto_name: string | null
          best_contact_type: string | null
          business_school_name: string | null
          canonical_name: string | null
          cheer: string | null
          city: string | null
          color_primary: string | null
          color_secondary: string | null
          color_tertiary: string | null
          colors_reviewed: boolean
          confidence_score: number | null
          country: string | null
          country_code: string | null
          course_aliases_json: Json | null
          course_code_notes: string | null
          course_codes_json: Json | null
          course_codes_reviewed: boolean
          course_family_codes_json: Json
          course_family_status_json: Json
          course_family_titles_json: Json
          created_at: string
          domains: string[]
          due_date: string | null
          email_domain: string | null
          enriched_at: string | null
          enrichment_confidence_notes: string | null
          enrollment_source: string | null
          enrollment_source_year: string | null
          enrollment_updated_at: string | null
          generated_theme_json: Json | null
          hipolabs_raw_json: Json | null
          hipolabs_status: string | null
          id: string
          institution_name: string | null
          institution_type: string | null
          international: boolean
          ipeds_unitid: number | null
          is_active: boolean
          is_sec: boolean
          landing_page_approved_at: string | null
          landing_page_approved_by: string | null
          landing_page_notes: string | null
          landing_page_reviewed: boolean
          landing_page_status: string | null
          last_outreach_at: string | null
          market_priority: string
          marketing_notes: string | null
          mascot: string | null
          mascot_cheer: string | null
          name: string
          next_action: string | null
          outreach_notes: string | null
          outreach_status: string | null
          preview_slug: string | null
          priority_score: number
          priority_tier: string
          ready_for_outreach: boolean
          region: string | null
          review_notes: string | null
          rmp_last_checked_at: string | null
          rmp_match_confidence: number
          rmp_match_notes: string | null
          rmp_match_status: string
          rmp_raw_matches_json: Json
          rmp_school_id: string | null
          rmp_school_name: string | null
          rmp_school_url: string | null
          school_type: string | null
          scorecard_school_name: string | null
          semester_end: string | null
          semester_start: string | null
          short_name: string | null
          slug: string
          state: string | null
          status: string
          stripe_coupon_id: string | null
          subreddit: string | null
          subreddit_confidence: number | null
          textbook_notes: string | null
          textbook_status: string
          textbook_track: string | null
          timezone: string
          total_enrollment: number | null
          tuition_currency: string | null
          tuition_estimated_at: string | null
          tuition_notes: string | null
          tuition_source: string | null
          tuition_source_url: string | null
          undergrad_enrollment: number | null
          updated_at: string
          use_school_colors: boolean | null
          warm_connection_notes: string | null
          website_url: string | null
        }
        Insert: {
          accounting_department_name?: string | null
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_group?: string | null
          adoption_rank_intermediate?: number | null
          adoption_rank_intro?: number | null
          adoption_source?: string | null
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_enrichment_raw_json?: Json | null
          ai_enrichment_status?: string | null
          annual_tuition_in_state_cents?: number | null
          annual_tuition_out_state_cents?: number | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          assignment_batch?: string | null
          assignment_notes?: string | null
          assignment_status?: string
          auto_name?: string | null
          best_contact_type?: string | null
          business_school_name?: string | null
          canonical_name?: string | null
          cheer?: string | null
          city?: string | null
          color_primary?: string | null
          color_secondary?: string | null
          color_tertiary?: string | null
          colors_reviewed?: boolean
          confidence_score?: number | null
          country?: string | null
          country_code?: string | null
          course_aliases_json?: Json | null
          course_code_notes?: string | null
          course_codes_json?: Json | null
          course_codes_reviewed?: boolean
          course_family_codes_json?: Json
          course_family_status_json?: Json
          course_family_titles_json?: Json
          created_at?: string
          domains?: string[]
          due_date?: string | null
          email_domain?: string | null
          enriched_at?: string | null
          enrichment_confidence_notes?: string | null
          enrollment_source?: string | null
          enrollment_source_year?: string | null
          enrollment_updated_at?: string | null
          generated_theme_json?: Json | null
          hipolabs_raw_json?: Json | null
          hipolabs_status?: string | null
          id?: string
          institution_name?: string | null
          institution_type?: string | null
          international?: boolean
          ipeds_unitid?: number | null
          is_active?: boolean
          is_sec?: boolean
          landing_page_approved_at?: string | null
          landing_page_approved_by?: string | null
          landing_page_notes?: string | null
          landing_page_reviewed?: boolean
          landing_page_status?: string | null
          last_outreach_at?: string | null
          market_priority?: string
          marketing_notes?: string | null
          mascot?: string | null
          mascot_cheer?: string | null
          name: string
          next_action?: string | null
          outreach_notes?: string | null
          outreach_status?: string | null
          preview_slug?: string | null
          priority_score?: number
          priority_tier?: string
          ready_for_outreach?: boolean
          region?: string | null
          review_notes?: string | null
          rmp_last_checked_at?: string | null
          rmp_match_confidence?: number
          rmp_match_notes?: string | null
          rmp_match_status?: string
          rmp_raw_matches_json?: Json
          rmp_school_id?: string | null
          rmp_school_name?: string | null
          rmp_school_url?: string | null
          school_type?: string | null
          scorecard_school_name?: string | null
          semester_end?: string | null
          semester_start?: string | null
          short_name?: string | null
          slug: string
          state?: string | null
          status?: string
          stripe_coupon_id?: string | null
          subreddit?: string | null
          subreddit_confidence?: number | null
          textbook_notes?: string | null
          textbook_status?: string
          textbook_track?: string | null
          timezone?: string
          total_enrollment?: number | null
          tuition_currency?: string | null
          tuition_estimated_at?: string | null
          tuition_notes?: string | null
          tuition_source?: string | null
          tuition_source_url?: string | null
          undergrad_enrollment?: number | null
          updated_at?: string
          use_school_colors?: boolean | null
          warm_connection_notes?: string | null
          website_url?: string | null
        }
        Update: {
          accounting_department_name?: string | null
          adoption_count_intermediate?: number
          adoption_count_intro?: number
          adoption_count_total?: number
          adoption_group?: string | null
          adoption_rank_intermediate?: number | null
          adoption_rank_intro?: number | null
          adoption_source?: string | null
          adoption_sources?: Json
          adoption_tracks?: Json
          ai_enrichment_raw_json?: Json | null
          ai_enrichment_status?: string | null
          annual_tuition_in_state_cents?: number | null
          annual_tuition_out_state_cents?: number | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          archived_at?: string | null
          archived_by?: string | null
          assigned_at?: string | null
          assigned_to?: string | null
          assignment_batch?: string | null
          assignment_notes?: string | null
          assignment_status?: string
          auto_name?: string | null
          best_contact_type?: string | null
          business_school_name?: string | null
          canonical_name?: string | null
          cheer?: string | null
          city?: string | null
          color_primary?: string | null
          color_secondary?: string | null
          color_tertiary?: string | null
          colors_reviewed?: boolean
          confidence_score?: number | null
          country?: string | null
          country_code?: string | null
          course_aliases_json?: Json | null
          course_code_notes?: string | null
          course_codes_json?: Json | null
          course_codes_reviewed?: boolean
          course_family_codes_json?: Json
          course_family_status_json?: Json
          course_family_titles_json?: Json
          created_at?: string
          domains?: string[]
          due_date?: string | null
          email_domain?: string | null
          enriched_at?: string | null
          enrichment_confidence_notes?: string | null
          enrollment_source?: string | null
          enrollment_source_year?: string | null
          enrollment_updated_at?: string | null
          generated_theme_json?: Json | null
          hipolabs_raw_json?: Json | null
          hipolabs_status?: string | null
          id?: string
          institution_name?: string | null
          institution_type?: string | null
          international?: boolean
          ipeds_unitid?: number | null
          is_active?: boolean
          is_sec?: boolean
          landing_page_approved_at?: string | null
          landing_page_approved_by?: string | null
          landing_page_notes?: string | null
          landing_page_reviewed?: boolean
          landing_page_status?: string | null
          last_outreach_at?: string | null
          market_priority?: string
          marketing_notes?: string | null
          mascot?: string | null
          mascot_cheer?: string | null
          name?: string
          next_action?: string | null
          outreach_notes?: string | null
          outreach_status?: string | null
          preview_slug?: string | null
          priority_score?: number
          priority_tier?: string
          ready_for_outreach?: boolean
          region?: string | null
          review_notes?: string | null
          rmp_last_checked_at?: string | null
          rmp_match_confidence?: number
          rmp_match_notes?: string | null
          rmp_match_status?: string
          rmp_raw_matches_json?: Json
          rmp_school_id?: string | null
          rmp_school_name?: string | null
          rmp_school_url?: string | null
          school_type?: string | null
          scorecard_school_name?: string | null
          semester_end?: string | null
          semester_start?: string | null
          short_name?: string | null
          slug?: string
          state?: string | null
          status?: string
          stripe_coupon_id?: string | null
          subreddit?: string | null
          subreddit_confidence?: number | null
          textbook_notes?: string | null
          textbook_status?: string
          textbook_track?: string | null
          timezone?: string
          total_enrollment?: number | null
          tuition_currency?: string | null
          tuition_estimated_at?: string | null
          tuition_notes?: string | null
          tuition_source?: string | null
          tuition_source_url?: string | null
          undergrad_enrollment?: number | null
          updated_at?: string
          use_school_colors?: boolean | null
          warm_connection_notes?: string | null
          website_url?: string | null
        }
        Relationships: []
      }
      ceq_teaching_blocks: {
        Row: {
          block_type: string
          body: string
          chapter_id: string
          created_at: string
          id: string
          sort_order: number
          source_asset_id: string | null
          source_note_id: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          block_type: string
          body: string
          chapter_id: string
          created_at?: string
          id?: string
          sort_order?: number
          source_asset_id?: string | null
          source_note_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          block_type?: string
          body?: string
          chapter_id?: string
          created_at?: string
          id?: string
          sort_order?: number
          source_asset_id?: string | null
          source_note_id?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ceq_teaching_blocks_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ceq_teaching_blocks_source_asset_id_fkey"
            columns: ["source_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ceq_teaching_blocks_source_note_id_fkey"
            columns: ["source_note_id"]
            isOneToOne: false
            referencedRelation: "ceq_tutoring_notes"
            referencedColumns: ["id"]
          },
        ]
      }
      ceq_tutoring_notes: {
        Row: {
          chapter_id: string
          created_at: string
          file_name: string
          id: string
          ocr_error: string | null
          ocr_status: string
          ocr_text: string | null
          page_count: number | null
          storage_path: string
          updated_at: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          file_name: string
          id?: string
          ocr_error?: string | null
          ocr_status?: string
          ocr_text?: string | null
          page_count?: number | null
          storage_path: string
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          file_name?: string
          id?: string
          ocr_error?: string | null
          ocr_status?: string
          ocr_text?: string | null
          page_count?: number | null
          storage_path?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ceq_tutoring_notes_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      ceqs: {
        Row: {
          admin_notes: string
          answer: string
          ceq_type: string
          common_mistake: string
          created_at: string
          difficulty: string
          draft_instruction: string
          explanation: string
          formula_block: string
          id: string
          include_common_mistake: boolean
          include_formula: boolean
          include_je: boolean
          include_student_explanation: boolean
          include_t_accounts: boolean
          include_teaching_script: boolean
          je_block: string
          mc_choices: Json
          progressive_reveal: boolean
          status: string
          student_explanation: string
          student_prompt: string
          t_account_block: string
          teaching_asset_id: string
          teaching_script: string
          thinking: Json
          title: string
          updated_at: string
        }
        Insert: {
          admin_notes?: string
          answer?: string
          ceq_type?: string
          common_mistake?: string
          created_at?: string
          difficulty?: string
          draft_instruction?: string
          explanation?: string
          formula_block?: string
          id?: string
          include_common_mistake?: boolean
          include_formula?: boolean
          include_je?: boolean
          include_student_explanation?: boolean
          include_t_accounts?: boolean
          include_teaching_script?: boolean
          je_block?: string
          mc_choices?: Json
          progressive_reveal?: boolean
          status?: string
          student_explanation?: string
          student_prompt?: string
          t_account_block?: string
          teaching_asset_id: string
          teaching_script?: string
          thinking?: Json
          title?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string
          answer?: string
          ceq_type?: string
          common_mistake?: string
          created_at?: string
          difficulty?: string
          draft_instruction?: string
          explanation?: string
          formula_block?: string
          id?: string
          include_common_mistake?: boolean
          include_formula?: boolean
          include_je?: boolean
          include_student_explanation?: boolean
          include_t_accounts?: boolean
          include_teaching_script?: boolean
          je_block?: string
          mc_choices?: Json
          progressive_reveal?: boolean
          status?: string
          student_explanation?: string
          student_prompt?: string
          t_account_block?: string
          teaching_asset_id?: string
          teaching_script?: string
          thinking?: Json
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ceqs_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      changelog: {
        Row: {
          created_at: string
          id: string
          prompt_number: number
          sub_tasks: Json
          title: string
        }
        Insert: {
          created_at?: string
          id?: string
          prompt_number: number
          sub_tasks?: Json
          title: string
        }
        Update: {
          created_at?: string
          id?: string
          prompt_number?: number
          sub_tasks?: Json
          title?: string
        }
        Relationships: []
      }
      chapter_accounts: {
        Row: {
          account_description: string
          account_name: string
          account_type: string
          balance_tooltip: string | null
          chapter_id: string
          contra_tooltip: string | null
          created_at: string
          credit_tooltip: string | null
          debit_tooltip: string | null
          example_beginning_balance: number | null
          example_credit_amount: number | null
          example_date_label: string | null
          example_debit_amount: number | null
          example_ending_balance: number | null
          fs_placement_tooltip: string | null
          generated_at: string | null
          id: string
          is_approved: boolean
          is_rejected: boolean | null
          normal_balance: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          account_description?: string
          account_name: string
          account_type?: string
          balance_tooltip?: string | null
          chapter_id: string
          contra_tooltip?: string | null
          created_at?: string
          credit_tooltip?: string | null
          debit_tooltip?: string | null
          example_beginning_balance?: number | null
          example_credit_amount?: number | null
          example_date_label?: string | null
          example_debit_amount?: number | null
          example_ending_balance?: number | null
          fs_placement_tooltip?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean
          is_rejected?: boolean | null
          normal_balance?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          account_description?: string
          account_name?: string
          account_type?: string
          balance_tooltip?: string | null
          chapter_id?: string
          contra_tooltip?: string | null
          created_at?: string
          credit_tooltip?: string | null
          debit_tooltip?: string | null
          example_beginning_balance?: number | null
          example_credit_amount?: number | null
          example_date_label?: string | null
          example_debit_amount?: number | null
          example_ending_balance?: number | null
          fs_placement_tooltip?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean
          is_rejected?: boolean | null
          normal_balance?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_accounts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_batch_run_items: {
        Row: {
          attempts: number
          batch_run_id: string
          created_variant_ids: Json | null
          duration_ms: number | null
          ended_at: string | null
          id: string
          last_error: string | null
          seq: number
          source_problem_id: string
          started_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          batch_run_id: string
          created_variant_ids?: Json | null
          duration_ms?: number | null
          ended_at?: string | null
          id?: string
          last_error?: string | null
          seq: number
          source_problem_id: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          batch_run_id?: string
          created_variant_ids?: Json | null
          duration_ms?: number | null
          ended_at?: string | null
          id?: string
          last_error?: string | null
          seq?: number
          source_problem_id?: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_batch_run_items_batch_run_id_fkey"
            columns: ["batch_run_id"]
            isOneToOne: false
            referencedRelation: "chapter_batch_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_batch_run_items_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_batch_runs: {
        Row: {
          avg_seconds_per_source: number | null
          chapter_id: string
          completed_sources: number
          course_id: string
          created_at: string
          created_by_user_id: string | null
          ended_at: string | null
          failed_sources: number
          id: string
          notes: string | null
          provider: string
          started_at: string | null
          status: string
          total_sources: number
          variant_count: number
        }
        Insert: {
          avg_seconds_per_source?: number | null
          chapter_id: string
          completed_sources?: number
          course_id: string
          created_at?: string
          created_by_user_id?: string | null
          ended_at?: string | null
          failed_sources?: number
          id?: string
          notes?: string | null
          provider?: string
          started_at?: string | null
          status?: string
          total_sources?: number
          variant_count?: number
        }
        Update: {
          avg_seconds_per_source?: number | null
          chapter_id?: string
          completed_sources?: number
          course_id?: string
          created_at?: string
          created_by_user_id?: string | null
          ended_at?: string | null
          failed_sources?: number
          id?: string
          notes?: string | null
          provider?: string
          started_at?: string | null
          status?: string
          total_sources?: number
          variant_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "chapter_batch_runs_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_batch_runs_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_build_runs: {
        Row: {
          approved_count: number
          avg_seconds_per_approved: number | null
          avg_seconds_per_terminal: number | null
          chapter_id: string
          course_id: string
          ended_at: string | null
          id: string
          import_count: number
          imported_source_ids: Json
          needs_fix_count: number
          notes: string | null
          started_at: string
          status: string
          terminal_count: number
          total_seconds: number | null
        }
        Insert: {
          approved_count?: number
          avg_seconds_per_approved?: number | null
          avg_seconds_per_terminal?: number | null
          chapter_id: string
          course_id: string
          ended_at?: string | null
          id?: string
          import_count?: number
          imported_source_ids?: Json
          needs_fix_count?: number
          notes?: string | null
          started_at?: string
          status?: string
          terminal_count?: number
          total_seconds?: number | null
        }
        Update: {
          approved_count?: number
          avg_seconds_per_approved?: number | null
          avg_seconds_per_terminal?: number | null
          chapter_id?: string
          course_id?: string
          ended_at?: string | null
          id?: string
          import_count?: number
          imported_source_ids?: Json
          needs_fix_count?: number
          notes?: string | null
          started_at?: string
          status?: string
          terminal_count?: number
          total_seconds?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_build_runs_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_build_runs_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_exam_mistakes: {
        Row: {
          chapter_id: string
          created_at: string | null
          example_text: string | null
          explanation: string | null
          generated_at: string | null
          id: string
          is_approved: boolean | null
          is_rejected: boolean | null
          mistake: string
          sort_order: number | null
          updated_at: string | null
        }
        Insert: {
          chapter_id: string
          created_at?: string | null
          example_text?: string | null
          explanation?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          mistake: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          chapter_id?: string
          created_at?: string | null
          example_text?: string | null
          explanation?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          mistake?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_exam_mistakes_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_formulas: {
        Row: {
          chapter_id: string
          components: Json | null
          created_at: string
          formula_explanation: string | null
          formula_expression: string
          formula_name: string
          generated_at: string
          id: string
          image_url: string | null
          is_approved: boolean
          is_rejected: boolean | null
          sort_order: number
          updated_at: string
        }
        Insert: {
          chapter_id: string
          components?: Json | null
          created_at?: string
          formula_explanation?: string | null
          formula_expression: string
          formula_name: string
          generated_at?: string
          id?: string
          image_url?: string | null
          is_approved?: boolean
          is_rejected?: boolean | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          components?: Json | null
          created_at?: string
          formula_explanation?: string | null
          formula_expression?: string
          formula_name?: string
          generated_at?: string
          id?: string
          image_url?: string | null
          is_approved?: boolean
          is_rejected?: boolean | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_formulas_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_je_categories: {
        Row: {
          category_name: string
          chapter_id: string
          created_at: string | null
          id: string
          sort_order: number | null
        }
        Insert: {
          category_name: string
          chapter_id: string
          created_at?: string | null
          id?: string
          sort_order?: number | null
        }
        Update: {
          category_name?: string
          chapter_id?: string
          created_at?: string | null
          id?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_je_categories_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_journal_entries: {
        Row: {
          category_id: string | null
          chapter_id: string
          created_at: string | null
          generated_at: string | null
          id: string
          is_approved: boolean | null
          is_rejected: boolean | null
          je_lines: Json
          sort_order: number | null
          source: string
          transaction_label: string
          updated_at: string | null
        }
        Insert: {
          category_id?: string | null
          chapter_id: string
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          je_lines?: Json
          sort_order?: number | null
          source?: string
          transaction_label: string
          updated_at?: string | null
        }
        Update: {
          category_id?: string | null
          chapter_id?: string
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          je_lines?: Json
          sort_order?: number | null
          source?: string
          transaction_label?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_journal_entries_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "chapter_je_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_journal_entries_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_key_terms: {
        Row: {
          category: string | null
          chapter_id: string
          created_at: string | null
          definition: string
          generated_at: string | null
          id: string
          is_approved: boolean | null
          is_rejected: boolean | null
          sort_order: number | null
          term: string
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          chapter_id: string
          created_at?: string | null
          definition: string
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          sort_order?: number | null
          term: string
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          chapter_id?: string
          created_at?: string | null
          definition?: string
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          sort_order?: number | null
          term?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_key_terms_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_memory_items: {
        Row: {
          chapter_id: string | null
          created_at: string | null
          generated_at: string | null
          id: string
          is_approved: boolean | null
          is_rejected: boolean | null
          item_type: string
          items: Json
          sort_order: number | null
          subtitle: string | null
          title: string
        }
        Insert: {
          chapter_id?: string | null
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          item_type: string
          items?: Json
          sort_order?: number | null
          subtitle?: string | null
          title: string
        }
        Update: {
          chapter_id?: string | null
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          is_rejected?: boolean | null
          item_type?: string
          items?: Json
          sort_order?: number | null
          subtitle?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_memory_items_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_problems: {
        Row: {
          build_run_id: string | null
          chapter_id: string
          combined_group_id: string | null
          contains_no_journal_entries: boolean
          course_id: string
          created_at: string
          dependency_status: string
          dependency_type: string
          detected_dependency_ref: string
          difficulty_internal:
            | Database["public"]["Enums"]["difficulty_level"]
            | null
          id: string
          import_status: string
          journal_entry_text: string | null
          ocr_confidence: string
          ocr_confidence_notes: string
          ocr_detected_label: string
          ocr_detected_lo: string
          ocr_detected_title: string
          ocr_detected_type: string
          ocr_extracted_problem_text: string
          ocr_extracted_solution_text: string
          ocr_status: string
          pipeline_status: Database["public"]["Enums"]["problem_pipeline_status"]
          problem_screenshot_url: string | null
          problem_screenshot_urls: string[]
          problem_text: string
          problem_type: Database["public"]["Enums"]["problem_type"]
          scenario_blocks_json: Json | null
          solution_pdf_file_id: string | null
          solution_pdf_page_end: number | null
          solution_pdf_page_start: number | null
          solution_screenshot_url: string | null
          solution_screenshot_urls: string[]
          solution_source: string
          solution_text: string
          solution_text_confidence: number | null
          source_code: string
          source_label: string
          source_type: string
          status: string
          title: string
        }
        Insert: {
          build_run_id?: string | null
          chapter_id: string
          combined_group_id?: string | null
          contains_no_journal_entries?: boolean
          course_id: string
          created_at?: string
          dependency_status?: string
          dependency_type?: string
          detected_dependency_ref?: string
          difficulty_internal?:
            | Database["public"]["Enums"]["difficulty_level"]
            | null
          id?: string
          import_status?: string
          journal_entry_text?: string | null
          ocr_confidence?: string
          ocr_confidence_notes?: string
          ocr_detected_label?: string
          ocr_detected_lo?: string
          ocr_detected_title?: string
          ocr_detected_type?: string
          ocr_extracted_problem_text?: string
          ocr_extracted_solution_text?: string
          ocr_status?: string
          pipeline_status?: Database["public"]["Enums"]["problem_pipeline_status"]
          problem_screenshot_url?: string | null
          problem_screenshot_urls?: string[]
          problem_text?: string
          problem_type?: Database["public"]["Enums"]["problem_type"]
          scenario_blocks_json?: Json | null
          solution_pdf_file_id?: string | null
          solution_pdf_page_end?: number | null
          solution_pdf_page_start?: number | null
          solution_screenshot_url?: string | null
          solution_screenshot_urls?: string[]
          solution_source?: string
          solution_text?: string
          solution_text_confidence?: number | null
          source_code?: string
          source_label?: string
          source_type?: string
          status?: string
          title?: string
        }
        Update: {
          build_run_id?: string | null
          chapter_id?: string
          combined_group_id?: string | null
          contains_no_journal_entries?: boolean
          course_id?: string
          created_at?: string
          dependency_status?: string
          dependency_type?: string
          detected_dependency_ref?: string
          difficulty_internal?:
            | Database["public"]["Enums"]["difficulty_level"]
            | null
          id?: string
          import_status?: string
          journal_entry_text?: string | null
          ocr_confidence?: string
          ocr_confidence_notes?: string
          ocr_detected_label?: string
          ocr_detected_lo?: string
          ocr_detected_title?: string
          ocr_detected_type?: string
          ocr_extracted_problem_text?: string
          ocr_extracted_solution_text?: string
          ocr_status?: string
          pipeline_status?: Database["public"]["Enums"]["problem_pipeline_status"]
          problem_screenshot_url?: string | null
          problem_screenshot_urls?: string[]
          problem_text?: string
          problem_type?: Database["public"]["Enums"]["problem_type"]
          scenario_blocks_json?: Json | null
          solution_pdf_file_id?: string | null
          solution_pdf_page_end?: number | null
          solution_pdf_page_start?: number | null
          solution_screenshot_url?: string | null
          solution_screenshot_urls?: string[]
          solution_source?: string
          solution_text?: string
          solution_text_confidence?: number | null
          source_code?: string
          source_label?: string
          source_type?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_problems_build_run_id_fkey"
            columns: ["build_run_id"]
            isOneToOne: false
            referencedRelation: "chapter_build_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_problems_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_problems_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_problems_solution_pdf_file_id_fkey"
            columns: ["solution_pdf_file_id"]
            isOneToOne: false
            referencedRelation: "uploaded_files"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_purpose: {
        Row: {
          chapter_id: string
          consequence_bullets: Json | null
          created_at: string | null
          generated_at: string | null
          id: string
          is_approved: boolean | null
          purpose_bullets: Json | null
          updated_at: string | null
        }
        Insert: {
          chapter_id: string
          consequence_bullets?: Json | null
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          purpose_bullets?: Json | null
          updated_at?: string | null
        }
        Update: {
          chapter_id?: string
          consequence_bullets?: Json | null
          created_at?: string | null
          generated_at?: string | null
          id?: string
          is_approved?: boolean | null
          purpose_bullets?: Json | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_purpose_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: true
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_questions: {
        Row: {
          asset_name: string | null
          chapter_id: string
          created_at: string
          fixed: boolean
          id: string
          issue_type: string
          question: string
          reply_text: string | null
          respond_by_at: string | null
          responded: boolean
          responded_at: string | null
          slack_thread_ts: string | null
          source_ref: string | null
          status: string
          student_email: string
          student_name: string | null
        }
        Insert: {
          asset_name?: string | null
          chapter_id: string
          created_at?: string
          fixed?: boolean
          id?: string
          issue_type?: string
          question?: string
          reply_text?: string | null
          respond_by_at?: string | null
          responded?: boolean
          responded_at?: string | null
          slack_thread_ts?: string | null
          source_ref?: string | null
          status?: string
          student_email: string
          student_name?: string | null
        }
        Update: {
          asset_name?: string | null
          chapter_id?: string
          created_at?: string
          fixed?: boolean
          id?: string
          issue_type?: string
          question?: string
          reply_text?: string | null
          respond_by_at?: string | null
          responded?: boolean
          responded_at?: string | null
          slack_thread_ts?: string | null
          source_ref?: string | null
          status?: string
          student_email?: string
          student_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_resources: {
        Row: {
          chapter_id: string
          course_id: string
          file_name: string
          file_type: Database["public"]["Enums"]["file_type"]
          file_url: string
          id: string
          uploaded_at: string
        }
        Insert: {
          chapter_id: string
          course_id: string
          file_name: string
          file_type?: Database["public"]["Enums"]["file_type"]
          file_url: string
          id?: string
          uploaded_at?: string
        }
        Update: {
          chapter_id?: string
          course_id?: string
          file_name?: string
          file_type?: Database["public"]["Enums"]["file_type"]
          file_url?: string
          id?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_resources_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_resources_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_section_config: {
        Row: {
          chapter_id: string
          hidden_item_ids: string[]
          id: string
          is_visible: boolean
          section_name: string
          updated_at: string
        }
        Insert: {
          chapter_id: string
          hidden_item_ids?: string[]
          id?: string
          is_visible?: boolean
          section_name: string
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          hidden_item_ids?: string[]
          id?: string
          is_visible?: boolean
          section_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_section_config_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_topics: {
        Row: {
          asset_codes: string[] | null
          chapter_id: string
          course_id: string | null
          created_at: string
          display_order: number
          generated_by_ai: boolean | null
          id: string
          is_active: boolean
          is_supplementary: boolean
          lw_imported: boolean
          lw_imported_at: string | null
          lw_imported_by: string | null
          lw_quiz_link: string | null
          lw_video_link: string | null
          merged_into_topic_id: string | null
          original_asset_codes: string[] | null
          quiz_status: string | null
          topic_description: string | null
          topic_name: string
          topic_number: number | null
          topic_rationale: string | null
          video_status: string | null
        }
        Insert: {
          asset_codes?: string[] | null
          chapter_id: string
          course_id?: string | null
          created_at?: string
          display_order?: number
          generated_by_ai?: boolean | null
          id?: string
          is_active?: boolean
          is_supplementary?: boolean
          lw_imported?: boolean
          lw_imported_at?: string | null
          lw_imported_by?: string | null
          lw_quiz_link?: string | null
          lw_video_link?: string | null
          merged_into_topic_id?: string | null
          original_asset_codes?: string[] | null
          quiz_status?: string | null
          topic_description?: string | null
          topic_name: string
          topic_number?: number | null
          topic_rationale?: string | null
          video_status?: string | null
        }
        Update: {
          asset_codes?: string[] | null
          chapter_id?: string
          course_id?: string | null
          created_at?: string
          display_order?: number
          generated_by_ai?: boolean | null
          id?: string
          is_active?: boolean
          is_supplementary?: boolean
          lw_imported?: boolean
          lw_imported_at?: string | null
          lw_imported_by?: string | null
          lw_quiz_link?: string | null
          lw_video_link?: string | null
          merged_into_topic_id?: string | null
          original_asset_codes?: string[] | null
          quiz_status?: string | null
          topic_description?: string | null
          topic_name?: string
          topic_number?: number | null
          topic_rationale?: string | null
          video_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chapter_topics_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_topics_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_topics_merged_into_topic_id_fkey"
            columns: ["merged_into_topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      chapter_videos: {
        Row: {
          chapter_id: string
          created_at: string
          id: string
          is_active: boolean
          recorded_at: string | null
          thumbnail_url: string | null
          title: string | null
          topic_id: string | null
          video_type: string
          vimeo_embed_url: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          recorded_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          topic_id?: string | null
          video_type?: string
          vimeo_embed_url: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          recorded_at?: string | null
          thumbnail_url?: string | null
          title?: string | null
          topic_id?: string | null
          video_type?: string
          vimeo_embed_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "chapter_videos_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chapter_videos_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      chapters: {
        Row: {
          chapter_name: string
          chapter_number: number
          course_id: string
          created_at: string
          id: string
          je_only_mode: boolean
          target_lessons: number | null
          topics_locked: boolean
          topics_locked_at: string | null
          topics_locked_count: number | null
        }
        Insert: {
          chapter_name: string
          chapter_number: number
          course_id: string
          created_at?: string
          id?: string
          je_only_mode?: boolean
          target_lessons?: number | null
          topics_locked?: boolean
          topics_locked_at?: string | null
          topics_locked_count?: number | null
        }
        Update: {
          chapter_name?: string
          chapter_number?: number
          course_id?: string
          created_at?: string
          id?: string
          je_only_mode?: boolean
          target_lessons?: number | null
          topics_locked?: boolean
          topics_locked_at?: string | null
          topics_locked_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "chapters_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      chart_of_accounts: {
        Row: {
          account_type: string
          canonical_name: string
          created_at: string
          id: string
          is_global_default: boolean
          keywords: string[] | null
          normal_balance: string
        }
        Insert: {
          account_type?: string
          canonical_name: string
          created_at?: string
          id?: string
          is_global_default?: boolean
          keywords?: string[] | null
          normal_balance?: string
        }
        Update: {
          account_type?: string
          canonical_name?: string
          created_at?: string
          id?: string
          is_global_default?: boolean
          keywords?: string[] | null
          normal_balance?: string
        }
        Relationships: []
      }
      company_names: {
        Row: {
          active: boolean
          created_at: string
          id: string
          name: string
          notes: string | null
          style: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          style?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          style?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      content_tasks: {
        Row: {
          chapter_id: string | null
          content_angle: string | null
          content_type: string
          course_id: string | null
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          priority: string
          source_permalink: string | null
          source_reddit_post_id: string | null
          status: string
          student_pain_point: string | null
          title: string
          topic: string | null
          updated_at: string
        }
        Insert: {
          chapter_id?: string | null
          content_angle?: string | null
          content_type: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: string
          source_permalink?: string | null
          source_reddit_post_id?: string | null
          status?: string
          student_pain_point?: string | null
          title: string
          topic?: string | null
          updated_at?: string
        }
        Update: {
          chapter_id?: string | null
          content_angle?: string | null
          content_type?: string
          course_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: string
          source_permalink?: string | null
          source_reddit_post_id?: string | null
          status?: string
          student_pain_point?: string | null
          title?: string
          topic?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      correction_events: {
        Row: {
          after_json: Json
          auto_tags: string[]
          before_json: Json
          chapter_id: string
          created_at: string
          diff_json: Json
          id: string
          source_problem_id: string
          summary: string
          user_id: string | null
        }
        Insert: {
          after_json?: Json
          auto_tags?: string[]
          before_json?: Json
          chapter_id: string
          created_at?: string
          diff_json?: Json
          id?: string
          source_problem_id: string
          summary?: string
          user_id?: string | null
        }
        Update: {
          after_json?: Json
          auto_tags?: string[]
          before_json?: Json
          chapter_id?: string
          created_at?: string
          diff_json?: Json
          id?: string
          source_problem_id?: string
          summary?: string
          user_id?: string | null
        }
        Relationships: []
      }
      coupon_resolutions: {
        Row: {
          coupon_applied: string | null
          coupons_considered: Json | null
          created_at: string | null
          email: string
          id: string
          product_id: string | null
          resolution_reason: string | null
        }
        Insert: {
          coupon_applied?: string | null
          coupons_considered?: Json | null
          created_at?: string | null
          email: string
          id?: string
          product_id?: string | null
          resolution_reason?: string | null
        }
        Update: {
          coupon_applied?: string | null
          coupons_considered?: Json | null
          created_at?: string | null
          email?: string
          id?: string
          product_id?: string | null
          resolution_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupon_resolutions_coupon_applied_fkey"
            columns: ["coupon_applied"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          applicable_to: string | null
          code: string
          created_at: string | null
          discount_percent: number
          id: string
          is_active: boolean | null
          name: string
          priority: number
          stripe_coupon_id_live: string | null
          stripe_coupon_id_test: string | null
          type: string
          university_id: string | null
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          applicable_to?: string | null
          code: string
          created_at?: string | null
          discount_percent: number
          id?: string
          is_active?: boolean | null
          name: string
          priority?: number
          stripe_coupon_id_live?: string | null
          stripe_coupon_id_test?: string | null
          type: string
          university_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          applicable_to?: string | null
          code?: string
          created_at?: string | null
          discount_percent?: number
          id?: string
          is_active?: boolean | null
          name?: string
          priority?: number
          stripe_coupon_id_live?: string | null
          stripe_coupon_id_test?: string | null
          type?: string
          university_id?: string | null
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_products: {
        Row: {
          anchor_price_cents: number
          chapter_id: string | null
          course_id: string
          created_at: string | null
          display_name: string
          id: string
          is_active: boolean | null
          original_price_cents: number | null
          price_cents: number
          product_type: string
          sale_expires_at: string | null
          sale_label: string | null
          semester_id: string | null
          stripe_price_id_live: string | null
          stripe_price_id_test: string | null
          stripe_product_id_live: string | null
          stripe_product_id_test: string | null
          updated_at: string | null
        }
        Insert: {
          anchor_price_cents?: number
          chapter_id?: string | null
          course_id: string
          created_at?: string | null
          display_name: string
          id?: string
          is_active?: boolean | null
          original_price_cents?: number | null
          price_cents?: number
          product_type: string
          sale_expires_at?: string | null
          sale_label?: string | null
          semester_id?: string | null
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
          updated_at?: string | null
        }
        Update: {
          anchor_price_cents?: number
          chapter_id?: string | null
          course_id?: string
          created_at?: string | null
          display_name?: string
          id?: string
          is_active?: boolean | null
          original_price_cents?: number | null
          price_cents?: number
          product_type?: string
          sale_expires_at?: string | null
          sale_label?: string | null
          semester_id?: string | null
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_products_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_products_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_products_semester_id_fkey"
            columns: ["semester_id"]
            isOneToOne: false
            referencedRelation: "semesters"
            referencedColumns: ["id"]
          },
        ]
      }
      course_textbooks: {
        Row: {
          course_id: string
          created_at: string
          id: string
          textbook_id: string
        }
        Insert: {
          course_id: string
          created_at?: string
          id?: string
          textbook_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          id?: string
          textbook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_textbooks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "course_textbooks_textbook_id_fkey"
            columns: ["textbook_id"]
            isOneToOne: false
            referencedRelation: "textbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          code: string
          course_name: string
          created_at: string
          description: string
          id: string
          slug: string
        }
        Insert: {
          code?: string
          course_name: string
          created_at?: string
          description?: string
          id?: string
          slug: string
        }
        Update: {
          code?: string
          course_name?: string
          created_at?: string
          description?: string
          id?: string
          slug?: string
        }
        Relationships: []
      }
      cram_feedback: {
        Row: {
          chapter_id: string
          content_id: string
          content_type: string
          created_at: string
          id: string
          session_id: string
        }
        Insert: {
          chapter_id: string
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          session_id: string
        }
        Update: {
          chapter_id?: string
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cram_feedback_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      cram_tab_visibility: {
        Row: {
          is_visible: boolean
          tab_name: string
          updated_at: string
        }
        Insert: {
          is_visible?: boolean
          tab_name: string
          updated_at?: string
        }
        Update: {
          is_visible?: boolean
          tab_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      dashboard_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          is_read: boolean
          kind: string
          link_url: string | null
          metadata: Json
          read_at: string | null
          severity: string
          source_id: string | null
          source_table: string | null
          title: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind: string
          link_url?: string | null
          metadata?: Json
          read_at?: string | null
          severity?: string
          source_id?: string | null
          source_table?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          kind?: string
          link_url?: string | null
          metadata?: Json
          read_at?: string | null
          severity?: string
          source_id?: string | null
          source_table?: string | null
          title?: string
        }
        Relationships: []
      }
      dissector_problems: {
        Row: {
          chapter_id: string | null
          completions: number | null
          course_id: string | null
          created_at: string | null
          highlights: Json
          id: string
          plays: number | null
          problem_text: string
          status: string | null
          teaching_asset_id: string | null
        }
        Insert: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          highlights?: Json
          id?: string
          plays?: number | null
          problem_text: string
          status?: string | null
          teaching_asset_id?: string | null
        }
        Update: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          highlights?: Json
          id?: string
          plays?: number | null
          problem_text?: string
          status?: string | null
          teaching_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dissector_problems_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dissector_problems_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dissector_problems_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      edu_preview_sessions: {
        Row: {
          asset_codes: string[]
          asset_ids: string[]
          created_at: string
          email: string
          expires_at: string
          id: string
          used: boolean
        }
        Insert: {
          asset_codes: string[]
          asset_ids: string[]
          created_at?: string
          email: string
          expires_at: string
          id?: string
          used?: boolean
        }
        Update: {
          asset_codes?: string[]
          asset_ids?: string[]
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          used?: boolean
        }
        Relationships: []
      }
      email_campus_overrides: {
        Row: {
          campus_id: string
          created_at: string
          email: string
          id: string
          note: string | null
        }
        Insert: {
          campus_id: string
          created_at?: string
          email: string
          id?: string
          note?: string | null
        }
        Update: {
          campus_id?: string
          created_at?: string
          email?: string
          id?: string
          note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_campus_overrides_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      emails: {
        Row: {
          ai_refined_body: string | null
          ai_strategy_notes: string | null
          audience: string
          course_tags: string[] | null
          created_at: string
          email_type: string
          final_draft: string | null
          giving: string
          hoping_to_receive: string
          id: string
          is_series: boolean | null
          journal_body: string
          local_flavor: string
          max_refinements: number
          purpose: string
          refinement_count: number
          refinement_history: Json | null
          semester: string
          send_date: string | null
          send_day: string | null
          send_time: string | null
          send_week: number | null
          sent_at: string | null
          series_name: string | null
          series_order: number | null
          status: string
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_refined_body?: string | null
          ai_strategy_notes?: string | null
          audience?: string
          course_tags?: string[] | null
          created_at?: string
          email_type?: string
          final_draft?: string | null
          giving?: string
          hoping_to_receive?: string
          id?: string
          is_series?: boolean | null
          journal_body?: string
          local_flavor?: string
          max_refinements?: number
          purpose?: string
          refinement_count?: number
          refinement_history?: Json | null
          semester?: string
          send_date?: string | null
          send_day?: string | null
          send_time?: string | null
          send_week?: number | null
          sent_at?: string | null
          series_name?: string | null
          series_order?: number | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_refined_body?: string | null
          ai_strategy_notes?: string | null
          audience?: string
          course_tags?: string[] | null
          created_at?: string
          email_type?: string
          final_draft?: string | null
          giving?: string
          hoping_to_receive?: string
          id?: string
          is_series?: boolean | null
          journal_body?: string
          local_flavor?: string
          max_refinements?: number
          purpose?: string
          refinement_count?: number
          refinement_history?: Json | null
          semester?: string
          send_date?: string | null
          send_day?: string | null
          send_time?: string | null
          send_week?: number | null
          sent_at?: string | null
          series_name?: string | null
          series_order?: number | null
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      enrollment_cache: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          email: string
          id: string
          is_enrolled: boolean | null
          last_checked_at: string | null
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          email: string
          id?: string
          is_enrolled?: boolean | null
          last_checked_at?: string | null
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          email?: string
          id?: string
          is_enrolled?: boolean | null
          last_checked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enrollment_cache_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollment_cache_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_builder_accounts: {
        Row: {
          account_name: string
          account_type: string
          chapter_id: string | null
          id: string
          normal_balance: string
        }
        Insert: {
          account_name: string
          account_type: string
          chapter_id?: string | null
          id?: string
          normal_balance: string
        }
        Update: {
          account_name?: string
          account_type?: string
          chapter_id?: string | null
          id?: string
          normal_balance?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_builder_accounts_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_builder_items: {
        Row: {
          date_label: string | null
          deleted: boolean | null
          entries: Json
          id: string
          set_id: string | null
          sort_order: number | null
          source_asset_id: string | null
          transaction_description: string
        }
        Insert: {
          date_label?: string | null
          deleted?: boolean | null
          entries: Json
          id?: string
          set_id?: string | null
          sort_order?: number | null
          source_asset_id?: string | null
          transaction_description: string
        }
        Update: {
          date_label?: string | null
          deleted?: boolean | null
          entries?: Json
          id?: string
          set_id?: string | null
          sort_order?: number | null
          source_asset_id?: string | null
          transaction_description?: string
        }
        Relationships: [
          {
            foreignKeyName: "entry_builder_items_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "entry_builder_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_builder_items_source_asset_id_fkey"
            columns: ["source_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      entry_builder_sets: {
        Row: {
          chapter_id: string | null
          completions: number | null
          course_id: string | null
          created_at: string | null
          id: string
          plays: number | null
          status: string | null
        }
        Insert: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
        }
        Update: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "entry_builder_sets_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entry_builder_sets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions_waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          source: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          source?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source?: string
        }
        Relationships: []
      }
      explanation_feedback: {
        Row: {
          asset_id: string
          asset_name: string | null
          context: Json | null
          created_at: string
          helpful: boolean
          id: string
          note: string | null
          reason: string[] | null
          section: string | null
          user_email: string | null
        }
        Insert: {
          asset_id: string
          asset_name?: string | null
          context?: Json | null
          created_at?: string
          helpful: boolean
          id?: string
          note?: string | null
          reason?: string[] | null
          section?: string | null
          user_email?: string | null
        }
        Update: {
          asset_id?: string
          asset_name?: string | null
          context?: Json | null
          created_at?: string
          helpful?: boolean
          id?: string
          note?: string | null
          reason?: string[] | null
          section?: string | null
          user_email?: string | null
        }
        Relationships: []
      }
      export_events: {
        Row: {
          asset_code: string | null
          asset_id: string | null
          chapter_id: string | null
          course_id: string | null
          created_at: string
          email: string | null
          event_name: string
          id: string
          metadata: Json
          sheet_url: string | null
          user_id: string | null
        }
        Insert: {
          asset_code?: string | null
          asset_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          event_name: string
          id?: string
          metadata?: Json
          sheet_url?: string | null
          user_id?: string | null
        }
        Update: {
          asset_code?: string | null
          asset_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          event_name?: string
          id?: string
          metadata?: Json
          sheet_url?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      export_set_items: {
        Row: {
          export_set_id: string
          id: string
          order_index: number
          teaching_asset_id: string
        }
        Insert: {
          export_set_id: string
          id?: string
          order_index?: number
          teaching_asset_id: string
        }
        Update: {
          export_set_id?: string
          id?: string
          order_index?: number
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_set_items_export_set_id_fkey"
            columns: ["export_set_id"]
            isOneToOne: false
            referencedRelation: "export_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_set_items_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      export_set_questions: {
        Row: {
          banked_question_id: string
          created_at: string
          export_set_id: string
          id: string
          order_index: number
        }
        Insert: {
          banked_question_id: string
          created_at?: string
          export_set_id: string
          id?: string
          order_index?: number
        }
        Update: {
          banked_question_id?: string
          created_at?: string
          export_set_id?: string
          id?: string
          order_index?: number
        }
        Relationships: [
          {
            foreignKeyName: "export_set_questions_banked_question_id_fkey"
            columns: ["banked_question_id"]
            isOneToOne: false
            referencedRelation: "banked_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_set_questions_export_set_id_fkey"
            columns: ["export_set_id"]
            isOneToOne: false
            referencedRelation: "export_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      export_sets: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          created_at: string
          id: string
          name: string
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "export_sets_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "export_sets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback_inbox_status: {
        Row: {
          archived_at: string | null
          copied_at: string | null
          created_at: string
          fixed_at: string | null
          id: string
          notes: string | null
          reviewed_at: string | null
          source_id: string
          source_table: string
          status: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          archived_at?: string | null
          copied_at?: string | null
          created_at?: string
          fixed_at?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          source_id: string
          source_table: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          archived_at?: string | null
          copied_at?: string | null
          created_at?: string
          fixed_at?: string | null
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          source_id?: string
          source_table?: string
          status?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      flashcard_decks: {
        Row: {
          chapter_id: string | null
          chapter_number: number | null
          completions: number | null
          course_code: string | null
          course_id: string | null
          created_at: string | null
          id: string
          plays: number | null
          status: string | null
          total_cards: number | null
          updated_at: string | null
        }
        Insert: {
          chapter_id?: string | null
          chapter_number?: number | null
          completions?: number | null
          course_code?: string | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
          total_cards?: number | null
          updated_at?: string | null
        }
        Update: {
          chapter_id?: string | null
          chapter_number?: number | null
          completions?: number | null
          course_code?: string | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
          total_cards?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "flashcard_decks_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flashcard_decks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcards: {
        Row: {
          back: string
          card_type: string
          created_at: string | null
          deck_id: string | null
          deleted: boolean | null
          front: string
          id: string
          sort_order: number | null
          source_asset_id: string | null
        }
        Insert: {
          back: string
          card_type: string
          created_at?: string | null
          deck_id?: string | null
          deleted?: boolean | null
          front: string
          id?: string
          sort_order?: number | null
          source_asset_id?: string | null
        }
        Update: {
          back?: string
          card_type?: string
          created_at?: string | null
          deck_id?: string | null
          deleted?: boolean | null
          front?: string
          id?: string
          sort_order?: number | null
          source_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_deck_id_fkey"
            columns: ["deck_id"]
            isOneToOne: false
            referencedRelation: "flashcard_decks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flashcards_source_asset_id_fkey"
            columns: ["source_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      focus_sessions: {
        Row: {
          actual_minutes: number | null
          completed_at: string | null
          created_at: string
          domain: string
          duration_minutes: number
          focus_area: string
          focus_detail: string | null
          id: string
          intention: string
          lesson_id: string | null
          notes: string | null
          started_at: string
          user_id: string
        }
        Insert: {
          actual_minutes?: number | null
          completed_at?: string | null
          created_at?: string
          domain?: string
          duration_minutes?: number
          focus_area: string
          focus_detail?: string | null
          id?: string
          intention?: string
          lesson_id?: string | null
          notes?: string | null
          started_at?: string
          user_id: string
        }
        Update: {
          actual_minutes?: number | null
          completed_at?: string | null
          created_at?: string
          domain?: string
          duration_minutes?: number
          focus_area?: string
          focus_detail?: string | null
          id?: string
          intention?: string
          lesson_id?: string | null
          notes?: string | null
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "focus_sessions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      formula_items: {
        Row: {
          deleted: boolean | null
          formula_name: string
          formula_text: string
          hint: string | null
          id: string
          set_id: string | null
          sort_order: number | null
          source_asset_id: string | null
        }
        Insert: {
          deleted?: boolean | null
          formula_name: string
          formula_text: string
          hint?: string | null
          id?: string
          set_id?: string | null
          sort_order?: number | null
          source_asset_id?: string | null
        }
        Update: {
          deleted?: boolean | null
          formula_name?: string
          formula_text?: string
          hint?: string | null
          id?: string
          set_id?: string | null
          sort_order?: number | null
          source_asset_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formula_items_set_id_fkey"
            columns: ["set_id"]
            isOneToOne: false
            referencedRelation: "formula_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formula_items_source_asset_id_fkey"
            columns: ["source_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      formula_sets: {
        Row: {
          chapter_id: string | null
          completions: number | null
          course_id: string | null
          created_at: string | null
          id: string
          plays: number | null
          status: string | null
        }
        Insert: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
        }
        Update: {
          chapter_id?: string | null
          completions?: number | null
          course_id?: string | null
          created_at?: string | null
          id?: string
          plays?: number | null
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "formula_sets_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "formula_sets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_debug_notes: {
        Row: {
          activity_log_run_id: string | null
          activity_log_snapshot: Json | null
          admin_note: string
          ai_output_raw: string | null
          annotated_by: string | null
          chapter_id: string
          correct_answer: string | null
          course_id: string
          created_at: string | null
          debug_session_id: string | null
          error_field: string
          error_type: string
          generation_prompt: string | null
          id: string
          resolution_note: string | null
          resolved: boolean | null
          resolved_at: string | null
          teaching_asset_id: string
          updated_at: string | null
        }
        Insert: {
          activity_log_run_id?: string | null
          activity_log_snapshot?: Json | null
          admin_note: string
          ai_output_raw?: string | null
          annotated_by?: string | null
          chapter_id: string
          correct_answer?: string | null
          course_id: string
          created_at?: string | null
          debug_session_id?: string | null
          error_field: string
          error_type: string
          generation_prompt?: string | null
          id?: string
          resolution_note?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          teaching_asset_id: string
          updated_at?: string | null
        }
        Update: {
          activity_log_run_id?: string | null
          activity_log_snapshot?: Json | null
          admin_note?: string
          ai_output_raw?: string | null
          annotated_by?: string | null
          chapter_id?: string
          correct_answer?: string | null
          course_id?: string
          created_at?: string | null
          debug_session_id?: string | null
          error_field?: string
          error_type?: string
          generation_prompt?: string | null
          id?: string
          resolution_note?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          teaching_asset_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generation_debug_notes_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generation_debug_notes_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          level: string
          message: string
          payload_json: Json | null
          run_id: string
          scope: string
          seq: number
        }
        Insert: {
          created_at?: string
          event_type?: string
          id?: string
          level?: string
          message?: string
          payload_json?: Json | null
          run_id: string
          scope?: string
          seq?: number
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          level?: string
          message?: string
          payload_json?: Json | null
          run_id?: string
          scope?: string
          seq?: number
        }
        Relationships: [
          {
            foreignKeyName: "generation_events_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "generation_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_jobs: {
        Row: {
          completed_at: string | null
          error: string
          id: string
          input_payload: Json
          job_type: Database["public"]["Enums"]["generation_job_type"]
          requested_at: string
          requested_by: string | null
          source_problem_id: string
          status: Database["public"]["Enums"]["generation_job_status"]
        }
        Insert: {
          completed_at?: string | null
          error?: string
          id?: string
          input_payload?: Json
          job_type?: Database["public"]["Enums"]["generation_job_type"]
          requested_at?: string
          requested_by?: string | null
          source_problem_id: string
          status?: Database["public"]["Enums"]["generation_job_status"]
        }
        Update: {
          completed_at?: string | null
          error?: string
          id?: string
          input_payload?: Json
          job_type?: Database["public"]["Enums"]["generation_job_type"]
          requested_at?: string
          requested_by?: string | null
          source_problem_id?: string
          status?: Database["public"]["Enums"]["generation_job_status"]
        }
        Relationships: [
          {
            foreignKeyName: "generation_jobs_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      generation_runs: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          created_at: string
          debug_bundle_json: Json | null
          duration_ms: number | null
          error_summary: string | null
          id: string
          model: string | null
          provider: string
          source_problem_id: string | null
          status: string
          user_id: string | null
          variant_id: string | null
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          debug_bundle_json?: Json | null
          duration_ms?: number | null
          error_summary?: string | null
          id?: string
          model?: string | null
          provider?: string
          source_problem_id?: string | null
          status?: string
          user_id?: string | null
          variant_id?: string | null
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          debug_bundle_json?: Json | null
          duration_ms?: number | null
          error_summary?: string | null
          id?: string
          model?: string | null
          provider?: string
          source_problem_id?: string | null
          status?: string
          user_id?: string | null
          variant_id?: string | null
        }
        Relationships: []
      }
      google_sheets: {
        Row: {
          created_at: string
          id: string
          lesson_id: string
          sheet_url: string
        }
        Insert: {
          created_at?: string
          id?: string
          lesson_id: string
          sheet_url: string
        }
        Update: {
          created_at?: string
          id?: string
          lesson_id?: string
          sheet_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_sheets_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      greek_organizations: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      greek_orgs: {
        Row: {
          aliases: string[]
          campus_id: string
          council: string | null
          created_at: string
          id: string
          org_name: string
          org_slug: string
          org_type: string | null
          status: string
        }
        Insert: {
          aliases?: string[]
          campus_id: string
          council?: string | null
          created_at?: string
          id?: string
          org_name: string
          org_slug: string
          org_type?: string | null
          status?: string
        }
        Update: {
          aliases?: string[]
          campus_id?: string
          council?: string | null
          created_at?: string
          id?: string
          org_name?: string
          org_slug?: string
          org_type?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "greek_orgs_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      greek_waitlist: {
        Row: {
          campus_id: string | null
          created_at: string
          email: string
          greek_org_id: string | null
          id: string
          org_name: string
          source: string
        }
        Insert: {
          campus_id?: string | null
          created_at?: string
          email: string
          greek_org_id?: string | null
          id?: string
          org_name: string
          source?: string
        }
        Update: {
          campus_id?: string | null
          created_at?: string
          email?: string
          greek_org_id?: string | null
          id?: string
          org_name?: string
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "greek_waitlist_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "greek_waitlist_greek_org_id_fkey"
            columns: ["greek_org_id"]
            isOneToOne: false
            referencedRelation: "greek_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_page_leads: {
        Row: {
          campus_signup_number: number | null
          course_slug: string | null
          created_at: string
          email: string
          email_type: string
          id: string
          intent_tag: string | null
          source: string | null
          university_domain: string | null
          university_name: string | null
        }
        Insert: {
          campus_signup_number?: number | null
          course_slug?: string | null
          created_at?: string
          email: string
          email_type?: string
          id?: string
          intent_tag?: string | null
          source?: string | null
          university_domain?: string | null
          university_name?: string | null
        }
        Update: {
          campus_signup_number?: number | null
          course_slug?: string | null
          created_at?: string
          email?: string
          email_type?: string
          id?: string
          intent_tag?: string | null
          source?: string | null
          university_domain?: string | null
          university_name?: string | null
        }
        Relationships: []
      }
      lesson_outputs: {
        Row: {
          canva_slide_blocks: string | null
          generated_at: string | null
          id: string
          lesson_id: string
          lesson_summary: string | null
          problem_breakdown: string | null
          rewritten_exam_problems: string | null
          slide_script: string | null
          video_outline: string | null
        }
        Insert: {
          canva_slide_blocks?: string | null
          generated_at?: string | null
          id?: string
          lesson_id: string
          lesson_summary?: string | null
          problem_breakdown?: string | null
          rewritten_exam_problems?: string | null
          slide_script?: string | null
          video_outline?: string | null
        }
        Update: {
          canva_slide_blocks?: string | null
          generated_at?: string | null
          id?: string
          lesson_id?: string
          lesson_summary?: string | null
          problem_breakdown?: string | null
          rewritten_exam_problems?: string | null
          slide_script?: string | null
          video_outline?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_outputs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_plans: {
        Row: {
          created_at: string
          generated_lesson_plan: string | null
          generated_problem_list: string | null
          generated_video_outline: string | null
          id: string
          lesson_id: string
          questionnaire_answers: Json
          refinement_history: Json | null
        }
        Insert: {
          created_at?: string
          generated_lesson_plan?: string | null
          generated_problem_list?: string | null
          generated_video_outline?: string | null
          id?: string
          lesson_id: string
          questionnaire_answers?: Json
          refinement_history?: Json | null
        }
        Update: {
          created_at?: string
          generated_lesson_plan?: string | null
          generated_problem_list?: string | null
          generated_video_outline?: string | null
          id?: string
          lesson_id?: string
          questionnaire_answers?: Json
          refinement_history?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "lesson_plans_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      lesson_problem_pairs: {
        Row: {
          id: string
          lesson_id: string
          problem_pair_id: string
          sequence_order: number
        }
        Insert: {
          id?: string
          lesson_id: string
          problem_pair_id: string
          sequence_order?: number
        }
        Update: {
          id?: string
          lesson_id?: string
          problem_pair_id?: string
          sequence_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "lesson_problem_pairs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_problem_pairs_problem_pair_id_fkey"
            columns: ["problem_pair_id"]
            isOneToOne: false
            referencedRelation: "problem_pairs"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          chapter_id: string
          concept_explanation: string | null
          course_id: string
          created_at: string
          id: string
          lesson_order: number | null
          lesson_status: Database["public"]["Enums"]["lesson_status"]
          lesson_title: string
          must_memorize: string | null
          shortcuts: string | null
          status_filmed: boolean | null
          status_planned: boolean | null
          status_posted: boolean | null
          status_quiz_created: boolean | null
          status_ready_to_film: boolean | null
          topic: string | null
          traps: string | null
        }
        Insert: {
          chapter_id: string
          concept_explanation?: string | null
          course_id: string
          created_at?: string
          id?: string
          lesson_order?: number | null
          lesson_status?: Database["public"]["Enums"]["lesson_status"]
          lesson_title: string
          must_memorize?: string | null
          shortcuts?: string | null
          status_filmed?: boolean | null
          status_planned?: boolean | null
          status_posted?: boolean | null
          status_quiz_created?: boolean | null
          status_ready_to_film?: boolean | null
          topic?: string | null
          traps?: string | null
        }
        Update: {
          chapter_id?: string
          concept_explanation?: string | null
          course_id?: string
          created_at?: string
          id?: string
          lesson_order?: number | null
          lesson_status?: Database["public"]["Enums"]["lesson_status"]
          lesson_title?: string
          must_memorize?: string | null
          shortcuts?: string | null
          status_filmed?: boolean | null
          status_planned?: boolean | null
          status_posted?: boolean | null
          status_quiz_created?: boolean | null
          status_ready_to_film?: boolean | null
          topic?: string | null
          traps?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lessons_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      lifetime_products: {
        Row: {
          anchor_price_cents: number | null
          created_at: string | null
          id: string
          is_active: boolean | null
          stripe_price_id_live: string | null
          stripe_price_id_test: string | null
          stripe_product_id_live: string | null
          stripe_product_id_test: string | null
        }
        Insert: {
          anchor_price_cents?: number | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
        }
        Update: {
          anchor_price_cents?: number | null
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          stripe_price_id_live?: string | null
          stripe_price_id_test?: string | null
          stripe_product_id_live?: string | null
          stripe_product_id_test?: string | null
        }
        Relationships: []
      }
      lw_items: {
        Row: {
          answer_1: string
          answer_10: string
          answer_2: string
          answer_3: string
          answer_4: string
          answer_5: string
          answer_6: string
          answer_7: string
          answer_8: string
          answer_9: string
          banked_at: string | null
          chapter_id: string
          correct_answer: string
          correct_explanation: string
          course_id: string
          created_at: string
          id: string
          include_in_bank: boolean
          incorrect_explanation: string
          item_key: string
          item_label: string
          lw_type: string
          needs_topic_review: boolean
          question_text: string
          source_problem_id: string
          status: string
          topic_id: string | null
          topic_locked: boolean
          updated_at: string
        }
        Insert: {
          answer_1?: string
          answer_10?: string
          answer_2?: string
          answer_3?: string
          answer_4?: string
          answer_5?: string
          answer_6?: string
          answer_7?: string
          answer_8?: string
          answer_9?: string
          banked_at?: string | null
          chapter_id: string
          correct_answer?: string
          correct_explanation?: string
          course_id: string
          created_at?: string
          id?: string
          include_in_bank?: boolean
          incorrect_explanation?: string
          item_key?: string
          item_label?: string
          lw_type?: string
          needs_topic_review?: boolean
          question_text?: string
          source_problem_id: string
          status?: string
          topic_id?: string | null
          topic_locked?: boolean
          updated_at?: string
        }
        Update: {
          answer_1?: string
          answer_10?: string
          answer_2?: string
          answer_3?: string
          answer_4?: string
          answer_5?: string
          answer_6?: string
          answer_7?: string
          answer_8?: string
          answer_9?: string
          banked_at?: string | null
          chapter_id?: string
          correct_answer?: string
          correct_explanation?: string
          course_id?: string
          created_at?: string
          id?: string
          include_in_bank?: boolean
          incorrect_explanation?: string
          item_key?: string
          item_label?: string
          lw_type?: string
          needs_topic_review?: boolean
          question_text?: string
          source_problem_id?: string
          status?: string
          topic_id?: string | null
          topic_locked?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lw_items_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lw_items_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lw_items_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lw_items_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      magic_link_nonces: {
        Row: {
          consumed_at: string | null
          created_at: string
          device_fingerprint: string
          email: string
          expires_at: string
          id: string
          ip: string | null
          nonce: string
          user_agent: string | null
        }
        Insert: {
          consumed_at?: string | null
          created_at?: string
          device_fingerprint: string
          email: string
          expires_at: string
          id?: string
          ip?: string | null
          nonce: string
          user_agent?: string | null
        }
        Update: {
          consumed_at?: string | null
          created_at?: string
          device_fingerprint?: string
          email?: string
          expires_at?: string
          id?: string
          ip?: string | null
          nonce?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      music_links: {
        Row: {
          created_at: string
          id: string
          title: string
          user_id: string
          youtube_url: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          user_id: string
          youtube_url: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          user_id?: string
          youtube_url?: string
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      org_accounts: {
        Row: {
          auto_reup_enabled: boolean
          campus_id: string
          contact_email: string
          created_at: string
          greek_org_id: string | null
          id: string
          org_name_manual: string | null
          payment_method: string
          status: string
          stripe_customer_id: string | null
          weekly_seat_limit: number
        }
        Insert: {
          auto_reup_enabled?: boolean
          campus_id: string
          contact_email: string
          created_at?: string
          greek_org_id?: string | null
          id?: string
          org_name_manual?: string | null
          payment_method?: string
          status?: string
          stripe_customer_id?: string | null
          weekly_seat_limit?: number
        }
        Update: {
          auto_reup_enabled?: boolean
          campus_id?: string
          contact_email?: string
          created_at?: string
          greek_org_id?: string | null
          id?: string
          org_name_manual?: string | null
          payment_method?: string
          status?: string
          stripe_customer_id?: string | null
          weekly_seat_limit?: number
        }
        Relationships: [
          {
            foreignKeyName: "org_accounts_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_accounts_greek_org_id_fkey"
            columns: ["greek_org_id"]
            isOneToOne: false
            referencedRelation: "greek_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      org_admins: {
        Row: {
          created_at: string
          id: string
          org_account_id: string
          role: string
          user_email: string
        }
        Insert: {
          created_at?: string
          id?: string
          org_account_id: string
          role?: string
          user_email: string
        }
        Update: {
          created_at?: string
          id?: string
          org_account_id?: string
          role?: string
          user_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_admins_org_account_id_fkey"
            columns: ["org_account_id"]
            isOneToOne: false
            referencedRelation: "org_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      org_license_purchases: {
        Row: {
          created_at: string
          id: string
          org_account_id: string
          payment_status: string
          price_per_seat: number
          seats_purchased: number
          seats_used: number
          stripe_session_id: string | null
          total_paid: number
        }
        Insert: {
          created_at?: string
          id?: string
          org_account_id: string
          payment_status?: string
          price_per_seat: number
          seats_purchased: number
          seats_used?: number
          stripe_session_id?: string | null
          total_paid?: number
        }
        Update: {
          created_at?: string
          id?: string
          org_account_id?: string
          payment_status?: string
          price_per_seat?: number
          seats_purchased?: number
          seats_used?: number
          stripe_session_id?: string | null
          total_paid?: number
        }
        Relationships: [
          {
            foreignKeyName: "org_license_purchases_org_account_id_fkey"
            columns: ["org_account_id"]
            isOneToOne: false
            referencedRelation: "org_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      org_members: {
        Row: {
          email: string
          id: string
          joined_at: string
          org_account_id: string
          purchase_id: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          email: string
          id?: string
          joined_at?: string
          org_account_id: string
          purchase_id?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          email?: string
          id?: string
          joined_at?: string
          org_account_id?: string
          purchase_id?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_account_id_fkey"
            columns: ["org_account_id"]
            isOneToOne: false
            referencedRelation: "org_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "org_members_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "org_license_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      org_pending_auto_reup: {
        Row: {
          email: string
          fulfilled_at: string | null
          id: string
          org_account_id: string
          queued_at: string
          status: string
        }
        Insert: {
          email: string
          fulfilled_at?: string | null
          id?: string
          org_account_id: string
          queued_at?: string
          status?: string
        }
        Update: {
          email?: string
          fulfilled_at?: string | null
          id?: string
          org_account_id?: string
          queued_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_pending_auto_reup_org_account_id_fkey"
            columns: ["org_account_id"]
            isOneToOne: false
            referencedRelation: "org_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      org_seat_pricing: {
        Row: {
          badge: string | null
          created_at: string
          id: string
          is_active: boolean
          is_promo: boolean
          is_recommended: boolean
          label: string | null
          per_seat_cents: number | null
          seats: number
          sort_order: number
          total_cents: number
          updated_at: string
          valid_until: string | null
        }
        Insert: {
          badge?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_promo?: boolean
          is_recommended?: boolean
          label?: string | null
          per_seat_cents?: number | null
          seats: number
          sort_order?: number
          total_cents: number
          updated_at?: string
          valid_until?: string | null
        }
        Update: {
          badge?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_promo?: boolean
          is_recommended?: boolean
          label?: string | null
          per_seat_cents?: number | null
          seats?: number
          sort_order?: number
          total_cents?: number
          updated_at?: string
          valid_until?: string | null
        }
        Relationships: []
      }
      outreach_email_events: {
        Row: {
          created_at: string
          event_type: string
          id: string
          lead_id: string | null
          message_id: string | null
          payload: Json | null
        }
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          lead_id?: string | null
          message_id?: string | null
          payload?: Json | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          lead_id?: string | null
          message_id?: string | null
          payload?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_email_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "outreach_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_email_templates: {
        Row: {
          body: string
          created_at: string
          id: string
          is_active: boolean
          is_locked: boolean
          kind: string
          name: string
          subject: string
          updated_at: string
          variant: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_locked?: boolean
          kind?: string
          name: string
          subject: string
          updated_at?: string
          variant?: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_locked?: boolean
          kind?: string
          name?: string
          subject?: string
          updated_at?: string
          variant?: string
        }
        Relationships: []
      }
      outreach_leads: {
        Row: {
          affiliation: string | null
          bounced_at: string | null
          campus_id: string | null
          clicks_count: number
          complained_at: string | null
          course_notes: string | null
          created_at: string
          delivered_at: string | null
          department: string | null
          email: string
          first_clicked_at: string | null
          first_name: string | null
          first_opened_at: string | null
          follow_up_1_sent_at: string | null
          follow_up_2_sent_at: string | null
          follow_up_3_sent_at: string | null
          id: string
          is_phd: boolean
          last_message_id: string | null
          last_name: string | null
          notes: string | null
          opens_count: number
          replied_at: string | null
          school_id: string | null
          sent_at: string | null
          sequence_stopped_at: string | null
          sequence_stopped_reason: string | null
          skip_landing_page: boolean
          source: string | null
          status: string
          updated_at: string
        }
        Insert: {
          affiliation?: string | null
          bounced_at?: string | null
          campus_id?: string | null
          clicks_count?: number
          complained_at?: string | null
          course_notes?: string | null
          created_at?: string
          delivered_at?: string | null
          department?: string | null
          email: string
          first_clicked_at?: string | null
          first_name?: string | null
          first_opened_at?: string | null
          follow_up_1_sent_at?: string | null
          follow_up_2_sent_at?: string | null
          follow_up_3_sent_at?: string | null
          id?: string
          is_phd?: boolean
          last_message_id?: string | null
          last_name?: string | null
          notes?: string | null
          opens_count?: number
          replied_at?: string | null
          school_id?: string | null
          sent_at?: string | null
          sequence_stopped_at?: string | null
          sequence_stopped_reason?: string | null
          skip_landing_page?: boolean
          source?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          affiliation?: string | null
          bounced_at?: string | null
          campus_id?: string | null
          clicks_count?: number
          complained_at?: string | null
          course_notes?: string | null
          created_at?: string
          delivered_at?: string | null
          department?: string | null
          email?: string
          first_clicked_at?: string | null
          first_name?: string | null
          first_opened_at?: string | null
          follow_up_1_sent_at?: string | null
          follow_up_2_sent_at?: string | null
          follow_up_3_sent_at?: string | null
          id?: string
          is_phd?: boolean
          last_message_id?: string | null
          last_name?: string | null
          notes?: string | null
          opens_count?: number
          replied_at?: string | null
          school_id?: string | null
          sent_at?: string | null
          sequence_stopped_at?: string | null
          sequence_stopped_reason?: string | null
          skip_landing_page?: boolean
          source?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_leads_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_leads_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "outreach_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_saved_views: {
        Row: {
          builtin_key: string | null
          created_at: string
          filters: Json
          id: string
          is_builtin: boolean
          is_shared: boolean
          name: string
          sort_order: number
          updated_at: string
          user_id: string | null
        }
        Insert: {
          builtin_key?: string | null
          created_at?: string
          filters?: Json
          id?: string
          is_builtin?: boolean
          is_shared?: boolean
          name: string
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          builtin_key?: string | null
          created_at?: string
          filters?: Json
          id?: string
          is_builtin?: boolean
          is_shared?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      outreach_schools: {
        Row: {
          course_codes: string[]
          created_at: string
          id: string
          landing_page_status: string
          mascot: string | null
          school_colors: string[]
          school_name: string
          slug: string
          updated_at: string
          waitlist_count: number
        }
        Insert: {
          course_codes?: string[]
          created_at?: string
          id?: string
          landing_page_status?: string
          mascot?: string | null
          school_colors?: string[]
          school_name: string
          slug: string
          updated_at?: string
          waitlist_count?: number
        }
        Update: {
          course_codes?: string[]
          created_at?: string
          id?: string
          landing_page_status?: string
          mascot?: string | null
          school_colors?: string[]
          school_name?: string
          slug?: string
          updated_at?: string
          waitlist_count?: number
        }
        Relationships: []
      }
      outreach_send_log: {
        Row: {
          id: string
          lead_id: string | null
          sender_email: string
          sent_at: string
        }
        Insert: {
          id?: string
          lead_id?: string | null
          sender_email: string
          sent_at?: string
        }
        Update: {
          id?: string
          lead_id?: string | null
          sender_email?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_send_log_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "outreach_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_student_leads: {
        Row: {
          campus_id: string | null
          campus_slug: string | null
          course_code: string | null
          created_at: string
          email: string
          id: string
          referrer: string | null
          school_name: string | null
          source: string
          updated_at: string
          user_agent: string | null
        }
        Insert: {
          campus_id?: string | null
          campus_slug?: string | null
          course_code?: string | null
          created_at?: string
          email: string
          id?: string
          referrer?: string | null
          school_name?: string | null
          source?: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          campus_id?: string | null
          campus_slug?: string | null
          course_code?: string | null
          created_at?: string
          email?: string
          id?: string
          referrer?: string | null
          school_name?: string | null
          source?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_student_leads_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_va_campus_assignments: {
        Row: {
          assigned_by_email: string | null
          assigned_for_date: string | null
          campus_id: string
          created_at: string
          id: string
          notes: string | null
          va_account_id: string
        }
        Insert: {
          assigned_by_email?: string | null
          assigned_for_date?: string | null
          campus_id: string
          created_at?: string
          id?: string
          notes?: string | null
          va_account_id: string
        }
        Update: {
          assigned_by_email?: string | null
          assigned_for_date?: string | null
          campus_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          va_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_va_campus_assignments_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "outreach_va_campus_assignments_va_account_id_fkey"
            columns: ["va_account_id"]
            isOneToOne: false
            referencedRelation: "va_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_waitlist_signups: {
        Row: {
          course: string | null
          created_at: string
          email: string
          id: string
          name: string
          need_help_with: string | null
          school_id: string | null
        }
        Insert: {
          course?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          need_help_with?: string | null
          school_id?: string | null
        }
        Update: {
          course?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          need_help_with?: string | null
          school_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_waitlist_signups_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "outreach_schools"
            referencedColumns: ["id"]
          },
        ]
      }
      parsed_solution_blocks: {
        Row: {
          chapter_id: string
          cleaned_text: string
          confidence: number
          course_id: string
          created_at: string
          file_id: string
          id: string
          page_end: number | null
          page_start: number | null
          raw_text: string
          source_code: string
          source_type: string
          status: string
        }
        Insert: {
          chapter_id: string
          cleaned_text?: string
          confidence?: number
          course_id: string
          created_at?: string
          file_id: string
          id?: string
          page_end?: number | null
          page_start?: number | null
          raw_text?: string
          source_code?: string
          source_type?: string
          status?: string
        }
        Update: {
          chapter_id?: string
          cleaned_text?: string
          confidence?: number
          course_id?: string
          created_at?: string
          file_id?: string
          id?: string
          page_end?: number | null
          page_start?: number | null
          raw_text?: string
          source_code?: string
          source_type?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "parsed_solution_blocks_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parsed_solution_blocks_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parsed_solution_blocks_file_id_fkey"
            columns: ["file_id"]
            isOneToOne: false
            referencedRelation: "uploaded_files"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_links: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          created_at: string
          id: string
          is_active: boolean
          label: string
          link_type: string
          original_price_cents: number | null
          price_cents: number
          sale_expires_at: string | null
          sale_label: string | null
          url: string
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          link_type?: string
          original_price_cents?: number | null
          price_cents?: number
          sale_expires_at?: string | null
          sale_label?: string | null
          url?: string
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          label?: string
          link_type?: string
          original_price_cents?: number | null
          price_cents?: number
          sale_expires_at?: string | null
          sale_label?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_links_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_links_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      preview_rate_limits: {
        Row: {
          attempt_count: number
          first_attempt_at: string
          id: string
          ip_hash: string
          last_attempt_at: string
        }
        Insert: {
          attempt_count?: number
          first_attempt_at?: string
          id?: string
          ip_hash: string
          last_attempt_at?: string
        }
        Update: {
          attempt_count?: number
          first_attempt_at?: string
          id?: string
          ip_hash?: string
          last_attempt_at?: string
        }
        Relationships: []
      }
      priority_queue_config: {
        Row: {
          beta_mode: boolean | null
          cutoff_time: string | null
          id: string
          is_active: boolean | null
          price_cents: number | null
          same_day_price_cents: number | null
          two_day_price_cents: number | null
          updated_at: string | null
        }
        Insert: {
          beta_mode?: boolean | null
          cutoff_time?: string | null
          id?: string
          is_active?: boolean | null
          price_cents?: number | null
          same_day_price_cents?: number | null
          two_day_price_cents?: number | null
          updated_at?: string | null
        }
        Update: {
          beta_mode?: boolean | null
          cutoff_time?: string | null
          id?: string
          is_active?: boolean | null
          price_cents?: number | null
          same_day_price_cents?: number | null
          two_day_price_cents?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      priority_queue_sessions: {
        Row: {
          clocked_in_at: string | null
          clocked_out_at: string | null
          cutoff_time: string | null
          id: string
          revenue_cents: number | null
          submissions_count: number | null
        }
        Insert: {
          clocked_in_at?: string | null
          clocked_out_at?: string | null
          cutoff_time?: string | null
          id?: string
          revenue_cents?: number | null
          submissions_count?: number | null
        }
        Update: {
          clocked_in_at?: string | null
          clocked_out_at?: string | null
          cutoff_time?: string | null
          id?: string
          revenue_cents?: number | null
          submissions_count?: number | null
        }
        Relationships: []
      }
      problem_assets: {
        Row: {
          asset_type: string
          created_at: string
          file_name: string
          file_url: string
          id: string
          page_index: number
          problem_pair_id: string
        }
        Insert: {
          asset_type?: string
          created_at?: string
          file_name?: string
          file_url: string
          id?: string
          page_index?: number
          problem_pair_id: string
        }
        Update: {
          asset_type?: string
          created_at?: string
          file_name?: string
          file_url?: string
          id?: string
          page_index?: number
          problem_pair_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_assets_problem_pair_id_fkey"
            columns: ["problem_pair_id"]
            isOneToOne: false
            referencedRelation: "problem_pairs"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_instructions: {
        Row: {
          created_at: string
          id: string
          instruction_number: number
          instruction_text: string
          teaching_asset_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          instruction_number: number
          instruction_text?: string
          teaching_asset_id: string
        }
        Update: {
          created_at?: string
          id?: string
          instruction_number?: number
          instruction_text?: string
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_instructions_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_issue_reports: {
        Row: {
          asset_id: string
          asset_name: string | null
          created_at: string
          id: string
          issue_types: string[]
          note: string | null
          user_email: string | null
        }
        Insert: {
          asset_id: string
          asset_name?: string | null
          created_at?: string
          id?: string
          issue_types?: string[]
          note?: string | null
          user_email?: string | null
        }
        Update: {
          asset_id?: string
          asset_name?: string | null
          created_at?: string
          id?: string
          issue_types?: string[]
          note?: string | null
          user_email?: string | null
        }
        Relationships: []
      }
      problem_pairs: {
        Row: {
          chapter_id: string
          created_at: string
          description: string | null
          id: string
          notes: string | null
          number: number
          problem_code: string
          status: string
          type: string
          updated_at: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          number: number
          problem_code: string
          status?: string
          type?: string
          updated_at?: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          description?: string | null
          id?: string
          notes?: string | null
          number?: number
          problem_code?: string
          status?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_pairs_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      problem_referrals: {
        Row: {
          converted: boolean
          converted_at: string | null
          created_at: string
          event_type: string
          id: string
          problem_code: string | null
          problem_id: string | null
          referrer_id: string
          referrer_url: string | null
          user_agent: string | null
          visitor_email: string | null
          visitor_id: string | null
        }
        Insert: {
          converted?: boolean
          converted_at?: string | null
          created_at?: string
          event_type?: string
          id?: string
          problem_code?: string | null
          problem_id?: string | null
          referrer_id: string
          referrer_url?: string | null
          user_agent?: string | null
          visitor_email?: string | null
          visitor_id?: string | null
        }
        Update: {
          converted?: boolean
          converted_at?: string | null
          created_at?: string
          event_type?: string
          id?: string
          problem_code?: string | null
          problem_id?: string | null
          referrer_id?: string
          referrer_url?: string | null
          user_agent?: string | null
          visitor_email?: string | null
          visitor_id?: string | null
        }
        Relationships: []
      }
      problem_variants: {
        Row: {
          answer_parts_json: Json | null
          base_problem_id: string
          candidate_data: Json
          created_at: string
          highlight_key_json: Json | null
          id: string
          je_entries_json: Json | null
          je_entry_status_json: Json | null
          je_skeleton_json: Json | null
          journal_entry_completed_json: Json | null
          journal_entry_template_json: Json | null
          parts_json: Json | null
          reviewed_at: string | null
          variant_label: string
          variant_problem_text: string
          variant_solution_text: string
          variant_status: string
        }
        Insert: {
          answer_parts_json?: Json | null
          base_problem_id: string
          candidate_data?: Json
          created_at?: string
          highlight_key_json?: Json | null
          id?: string
          je_entries_json?: Json | null
          je_entry_status_json?: Json | null
          je_skeleton_json?: Json | null
          journal_entry_completed_json?: Json | null
          journal_entry_template_json?: Json | null
          parts_json?: Json | null
          reviewed_at?: string | null
          variant_label?: string
          variant_problem_text?: string
          variant_solution_text?: string
          variant_status?: string
        }
        Update: {
          answer_parts_json?: Json | null
          base_problem_id?: string
          candidate_data?: Json
          created_at?: string
          highlight_key_json?: Json | null
          id?: string
          je_entries_json?: Json | null
          je_entry_status_json?: Json | null
          je_skeleton_json?: Json | null
          journal_entry_completed_json?: Json | null
          journal_entry_template_json?: Json | null
          parts_json?: Json | null
          reviewed_at?: string | null
          variant_label?: string
          variant_problem_text?: string
          variant_solution_text?: string
          variant_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "problem_variants_base_problem_id_fkey"
            columns: ["base_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          last_login_at: string | null
          last_login_ip: string | null
          last_user_agent: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          last_login_at?: string | null
          last_login_ip?: string | null
          last_user_agent?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          last_login_at?: string | null
          last_login_ip?: string | null
          last_user_agent?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reddit_opportunities: {
        Row: {
          ai_response_draft: string | null
          ai_summary: string | null
          asset_created_url: string | null
          campus_id: string | null
          chapter_id: string | null
          content_task_id: string | null
          course_id: string | null
          created_at: string
          id: string
          notes: string | null
          opportunity_score: number
          opportunity_type: string
          recommended_action: string | null
          reddit_post_id: string
          replied_at: string | null
          reply_notes: string | null
          reply_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          ai_response_draft?: string | null
          ai_summary?: string | null
          asset_created_url?: string | null
          campus_id?: string | null
          chapter_id?: string | null
          content_task_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          opportunity_score?: number
          opportunity_type: string
          recommended_action?: string | null
          reddit_post_id: string
          replied_at?: string | null
          reply_notes?: string | null
          reply_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          ai_response_draft?: string | null
          ai_summary?: string | null
          asset_created_url?: string | null
          campus_id?: string | null
          chapter_id?: string | null
          content_task_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          opportunity_score?: number
          opportunity_type?: string
          recommended_action?: string | null
          reddit_post_id?: string
          replied_at?: string | null
          reply_notes?: string | null
          reply_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reddit_opportunities_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_opportunities_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_opportunities_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_opportunities_reddit_post_id_fkey"
            columns: ["reddit_post_id"]
            isOneToOne: false
            referencedRelation: "reddit_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      reddit_posts: {
        Row: {
          author_hash: string | null
          body: string | null
          comment_count: number
          created_at: string
          created_utc: string | null
          id: string
          import_source: string | null
          matched_campus_id: string | null
          matched_chapter_id: string | null
          matched_course_id: string | null
          matched_keywords: Json
          matched_topic: string | null
          permalink: string | null
          raw_json: Json
          reddit_post_id: string | null
          score: number
          source_id: string | null
          source_type: string | null
          subreddit: string
          title: string | null
          updated_at: string
          url: string | null
        }
        Insert: {
          author_hash?: string | null
          body?: string | null
          comment_count?: number
          created_at?: string
          created_utc?: string | null
          id?: string
          import_source?: string | null
          matched_campus_id?: string | null
          matched_chapter_id?: string | null
          matched_course_id?: string | null
          matched_keywords?: Json
          matched_topic?: string | null
          permalink?: string | null
          raw_json?: Json
          reddit_post_id?: string | null
          score?: number
          source_id?: string | null
          source_type?: string | null
          subreddit: string
          title?: string | null
          updated_at?: string
          url?: string | null
        }
        Update: {
          author_hash?: string | null
          body?: string | null
          comment_count?: number
          created_at?: string
          created_utc?: string | null
          id?: string
          import_source?: string | null
          matched_campus_id?: string | null
          matched_chapter_id?: string | null
          matched_course_id?: string | null
          matched_keywords?: Json
          matched_topic?: string | null
          permalink?: string | null
          raw_json?: Json
          reddit_post_id?: string | null
          score?: number
          source_id?: string | null
          source_type?: string | null
          subreddit?: string
          title?: string | null
          updated_at?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reddit_posts_matched_campus_id_fkey"
            columns: ["matched_campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_posts_matched_chapter_id_fkey"
            columns: ["matched_chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_posts_matched_course_id_fkey"
            columns: ["matched_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_posts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reddit_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      reddit_scan_jobs: {
        Row: {
          campus_id: string | null
          completed_at: string | null
          created_at: string
          date_end: string | null
          date_start: string | null
          duplicate_count: number
          error_message: string | null
          id: string
          imported_count: number
          max_results: number
          notes: string | null
          provider: string
          results_count: number
          search_query: string | null
          status: string
          subreddit: string | null
        }
        Insert: {
          campus_id?: string | null
          completed_at?: string | null
          created_at?: string
          date_end?: string | null
          date_start?: string | null
          duplicate_count?: number
          error_message?: string | null
          id?: string
          imported_count?: number
          max_results?: number
          notes?: string | null
          provider: string
          results_count?: number
          search_query?: string | null
          status?: string
          subreddit?: string | null
        }
        Update: {
          campus_id?: string | null
          completed_at?: string | null
          created_at?: string
          date_end?: string | null
          date_start?: string | null
          duplicate_count?: number
          error_message?: string | null
          id?: string
          imported_count?: number
          max_results?: number
          notes?: string | null
          provider?: string
          results_count?: number
          search_query?: string | null
          status?: string
          subreddit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reddit_scan_jobs_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
        ]
      }
      reddit_scan_logs: {
        Row: {
          details: Json
          duplicates_skipped: number
          duration_ms: number | null
          error: string | null
          finished_at: string | null
          id: string
          opportunities_created: number
          posts_inserted: number
          posts_scanned: number
          source_id: string | null
          started_at: string
          triaged_count: number
        }
        Insert: {
          details?: Json
          duplicates_skipped?: number
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          opportunities_created?: number
          posts_inserted?: number
          posts_scanned?: number
          source_id?: string | null
          started_at?: string
          triaged_count?: number
        }
        Update: {
          details?: Json
          duplicates_skipped?: number
          duration_ms?: number | null
          error?: string | null
          finished_at?: string | null
          id?: string
          opportunities_created?: number
          posts_inserted?: number
          posts_scanned?: number
          source_id?: string | null
          started_at?: string
          triaged_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "reddit_scan_logs_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "reddit_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      reddit_search_jobs: {
        Row: {
          ai_reason: string | null
          apify_actor_id: string | null
          attempts: number
          campus_id: string | null
          completed_at: string | null
          course_id: string | null
          created_at: string
          date_end: string | null
          date_start: string | null
          duplicate_count: number
          error_message: string | null
          id: string
          imported_count: number
          last_run_at: string | null
          locked_at: string | null
          log: Json
          max_results: number
          metadata: Json | null
          provider: string
          results_count: number
          search_category: string
          search_query: string
          search_target: string
          status: string
          subreddit: string | null
          updated_at: string
        }
        Insert: {
          ai_reason?: string | null
          apify_actor_id?: string | null
          attempts?: number
          campus_id?: string | null
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          date_end?: string | null
          date_start?: string | null
          duplicate_count?: number
          error_message?: string | null
          id?: string
          imported_count?: number
          last_run_at?: string | null
          locked_at?: string | null
          log?: Json
          max_results?: number
          metadata?: Json | null
          provider?: string
          results_count?: number
          search_category: string
          search_query: string
          search_target?: string
          status?: string
          subreddit?: string | null
          updated_at?: string
        }
        Update: {
          ai_reason?: string | null
          apify_actor_id?: string | null
          attempts?: number
          campus_id?: string | null
          completed_at?: string | null
          course_id?: string | null
          created_at?: string
          date_end?: string | null
          date_start?: string | null
          duplicate_count?: number
          error_message?: string | null
          id?: string
          imported_count?: number
          last_run_at?: string | null
          locked_at?: string | null
          log?: Json
          max_results?: number
          metadata?: Json | null
          provider?: string
          results_count?: number
          search_category?: string
          search_query?: string
          search_target?: string
          status?: string
          subreddit?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reddit_search_jobs_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_search_jobs_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      reddit_sources: {
        Row: {
          campus_id: string | null
          course_id: string | null
          created_at: string
          id: string
          is_active: boolean
          last_scan_error: string | null
          last_scan_stats: Json | null
          last_scanned_at: string | null
          notes: string | null
          scan_frequency_minutes: number
          search_query: string | null
          source_type: string
          subreddit_name: string | null
          updated_at: string
        }
        Insert: {
          campus_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          last_scan_error?: string | null
          last_scan_stats?: Json | null
          last_scanned_at?: string | null
          notes?: string | null
          scan_frequency_minutes?: number
          search_query?: string | null
          source_type: string
          subreddit_name?: string | null
          updated_at?: string
        }
        Update: {
          campus_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          last_scan_error?: string | null
          last_scan_stats?: Json | null
          last_scanned_at?: string | null
          notes?: string | null
          scan_frequency_minutes?: number
          search_query?: string | null
          source_type?: string
          subreddit_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reddit_sources_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reddit_sources_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_attributions: {
        Row: {
          created_at: string
          id: string
          landing_at: string
          referral_code: string
          referred_email: string | null
          referred_user_id: string | null
          referrer_user_id: string
          signup_at: string | null
          status: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          landing_at?: string
          referral_code: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_user_id: string
          signup_at?: string | null
          status?: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          landing_at?: string
          referral_code?: string
          referred_email?: string | null
          referred_user_id?: string | null
          referrer_user_id?: string
          signup_at?: string | null
          status?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          balance_cents: number | null
          converted: boolean | null
          created_at: string | null
          id: string
          pass_code: string | null
          referred_email: string
          referrer_email: string
          revenue_cents: number | null
        }
        Insert: {
          balance_cents?: number | null
          converted?: boolean | null
          created_at?: string | null
          id?: string
          pass_code?: string | null
          referred_email: string
          referrer_email: string
          revenue_cents?: number | null
        }
        Update: {
          balance_cents?: number | null
          converted?: boolean | null
          created_at?: string | null
          id?: string
          pass_code?: string | null
          referred_email?: string
          referrer_email?: string
          revenue_cents?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "referrals_pass_code_fkey"
            columns: ["pass_code"]
            isOneToOne: false
            referencedRelation: "viral_passes"
            referencedColumns: ["pass_code"]
          },
        ]
      }
      repair_notes: {
        Row: {
          answer_package_id: string
          created_at: string
          created_by: string | null
          desired_fix: string
          do_not_change: string | null
          id: string
          note_type: Database["public"]["Enums"]["repair_note_type"]
          resolved_at: string | null
          source_problem_id: string
          status: Database["public"]["Enums"]["repair_note_status"]
          what_was_wrong: string
        }
        Insert: {
          answer_package_id: string
          created_at?: string
          created_by?: string | null
          desired_fix?: string
          do_not_change?: string | null
          id?: string
          note_type?: Database["public"]["Enums"]["repair_note_type"]
          resolved_at?: string | null
          source_problem_id: string
          status?: Database["public"]["Enums"]["repair_note_status"]
          what_was_wrong?: string
        }
        Update: {
          answer_package_id?: string
          created_at?: string
          created_by?: string | null
          desired_fix?: string
          do_not_change?: string | null
          id?: string
          note_type?: Database["public"]["Enums"]["repair_note_type"]
          resolved_at?: string | null
          source_problem_id?: string
          status?: Database["public"]["Enums"]["repair_note_status"]
          what_was_wrong?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_notes_answer_package_id_fkey"
            columns: ["answer_package_id"]
            isOneToOne: false
            referencedRelation: "answer_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_notes_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      roadmap_items: {
        Row: {
          category: string
          completed_at: string | null
          content_tags: string[] | null
          created_at: string
          description: string | null
          domain: string
          id: string
          priority: string
          series_id: string | null
          status: string
          target_semester: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          completed_at?: string | null
          content_tags?: string[] | null
          created_at?: string
          description?: string | null
          domain?: string
          id?: string
          priority?: string
          series_id?: string | null
          status?: string
          target_semester?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          completed_at?: string | null
          content_tags?: string[] | null
          created_at?: string
          description?: string | null
          domain?: string
          id?: string
          priority?: string
          series_id?: string | null
          status?: string
          target_semester?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "roadmap_items_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "vlog_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      semesters: {
        Row: {
          created_at: string | null
          default_discount_percent: number | null
          end_date: string
          id: string
          is_active: boolean | null
          name: string
          start_date: string
          year: number
        }
        Insert: {
          created_at?: string | null
          default_discount_percent?: number | null
          end_date: string
          id?: string
          is_active?: boolean | null
          name: string
          start_date: string
          year: number
        }
        Update: {
          created_at?: string | null
          default_discount_percent?: number | null
          end_date?: string
          id?: string
          is_active?: boolean | null
          name?: string
          start_date?: string
          year?: number
        }
        Relationships: []
      }
      session_prep_submissions: {
        Row: {
          appointment_at: string | null
          course: string | null
          created_at: string
          email: string
          file_paths: string[]
          id: string
          name: string
          notes: string | null
          school: string | null
        }
        Insert: {
          appointment_at?: string | null
          course?: string | null
          created_at?: string
          email: string
          file_paths?: string[]
          id?: string
          name: string
          notes?: string | null
          school?: string | null
        }
        Update: {
          appointment_at?: string | null
          course?: string | null
          created_at?: string
          email?: string
          file_paths?: string[]
          id?: string
          name?: string
          notes?: string | null
          school?: string | null
        }
        Relationships: []
      }
      sharing_warnings: {
        Row: {
          action_taken: string | null
          created_at: string | null
          details: Json | null
          email: string
          id: string
          is_reviewed: boolean | null
          reviewed_at: string | null
          reviewed_by: string | null
          student_id: string
          warning_level: string
          warning_type: string
        }
        Insert: {
          action_taken?: string | null
          created_at?: string | null
          details?: Json | null
          email: string
          id?: string
          is_reviewed?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id: string
          warning_level?: string
          warning_type: string
        }
        Update: {
          action_taken?: string | null
          created_at?: string | null
          details?: Json | null
          email?: string
          id?: string
          is_reviewed?: boolean | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          student_id?: string
          warning_level?: string
          warning_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "sharing_warnings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      sheet_prep_log: {
        Row: {
          archived: boolean
          id: string
          notes: string | null
          reviewed: boolean
          reviewed_at: string | null
          submitted_at: string
          teaching_asset_id: string
          va_account_id: string | null
        }
        Insert: {
          archived?: boolean
          id?: string
          notes?: string | null
          reviewed?: boolean
          reviewed_at?: string | null
          submitted_at?: string
          teaching_asset_id: string
          va_account_id?: string | null
        }
        Update: {
          archived?: boolean
          id?: string
          notes?: string | null
          reviewed?: boolean
          reviewed_at?: string | null
          submitted_at?: string
          teaching_asset_id?: string
          va_account_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sheet_prep_log_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sheet_prep_log_va_account_id_fkey"
            columns: ["va_account_id"]
            isOneToOne: false
            referencedRelation: "va_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      sheet_templates: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          template_file_id: string
          version: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          template_file_id: string
          version?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          template_file_id?: string
          version?: string
        }
        Relationships: []
      }
      simplified_problem_cache: {
        Row: {
          asset_id: string
          created_at: string
          id: string
          model_used: string | null
          simplified_text: string
          updated_at: string
        }
        Insert: {
          asset_id: string
          created_at?: string
          id?: string
          model_used?: string | null
          simplified_text: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          created_at?: string
          id?: string
          model_used?: string | null
          simplified_text?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_content: {
        Row: {
          id: string
          key: string
          updated_at: string | null
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string | null
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string | null
          value?: string
        }
        Relationships: []
      }
      solutions_qa_assets: {
        Row: {
          asset_name: string
          assigned_to: string | null
          chapter_id: string
          course_id: string
          created_at: string
          id: string
          qa_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          teaching_asset_id: string
        }
        Insert: {
          asset_name: string
          assigned_to?: string | null
          chapter_id: string
          course_id: string
          created_at?: string
          id?: string
          qa_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          teaching_asset_id: string
        }
        Update: {
          asset_name?: string
          assigned_to?: string | null
          chapter_id?: string
          course_id?: string
          created_at?: string
          id?: string
          qa_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solutions_qa_assets_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_qa_issues: {
        Row: {
          asset_name: string
          created_at: string
          fix_description: string | null
          fix_scope: string
          fix_status: string
          id: string
          issue_description: string
          qa_asset_id: string
          screenshot_url: string | null
          section: string
          suggested_fix: string | null
        }
        Insert: {
          asset_name: string
          created_at?: string
          fix_description?: string | null
          fix_scope?: string
          fix_status?: string
          id?: string
          issue_description: string
          qa_asset_id: string
          screenshot_url?: string | null
          section: string
          suggested_fix?: string | null
        }
        Update: {
          asset_name?: string
          created_at?: string
          fix_description?: string | null
          fix_scope?: string
          fix_status?: string
          id?: string
          issue_description?: string
          qa_asset_id?: string
          screenshot_url?: string | null
          section?: string
          suggested_fix?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solutions_qa_issues_qa_asset_id_fkey"
            columns: ["qa_asset_id"]
            isOneToOne: false
            referencedRelation: "solutions_qa_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      solutions_qa_reviews: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          asset_name: string
          chapter_id: string
          course_id: string
          created_at: string
          fix_description: string | null
          id: string
          issue_description: string | null
          lovable_prompt_generated: boolean
          qa_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          screenshot_url: string | null
          teaching_asset_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          asset_name?: string
          chapter_id: string
          course_id: string
          created_at?: string
          fix_description?: string | null
          id?: string
          issue_description?: string | null
          lovable_prompt_generated?: boolean
          qa_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          teaching_asset_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          asset_name?: string
          chapter_id?: string
          course_id?: string
          created_at?: string
          fix_description?: string | null
          id?: string
          issue_description?: string | null
          lovable_prompt_generated?: boolean
          qa_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          screenshot_url?: string | null
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "solutions_qa_reviews_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      sprint_activity_log: {
        Row: {
          action_detail: string | null
          action_type: string
          created_at: string
          id: string
          lesson_id: string | null
          session_id: string
          user_id: string
        }
        Insert: {
          action_detail?: string | null
          action_type: string
          created_at?: string
          id?: string
          lesson_id?: string | null
          session_id: string
          user_id: string
        }
        Update: {
          action_detail?: string | null
          action_type?: string
          created_at?: string
          id?: string
          lesson_id?: string | null
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sprint_activity_log_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sprint_activity_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "focus_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      story_ideas: {
        Row: {
          created_at: string
          description: string | null
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      story_uploads: {
        Row: {
          file_name: string
          file_url: string
          id: string
          story_idea_id: string
          uploaded_at: string
          user_id: string
        }
        Insert: {
          file_name: string
          file_url: string
          id?: string
          story_idea_id: string
          uploaded_at?: string
          user_id: string
        }
        Update: {
          file_name?: string
          file_url?: string
          id?: string
          story_idea_id?: string
          uploaded_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "story_uploads_story_idea_id_fkey"
            columns: ["story_idea_id"]
            isOneToOne: false
            referencedRelation: "story_ideas"
            referencedColumns: ["id"]
          },
        ]
      }
      student_devices: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          device_fingerprint: string
          device_name: string | null
          email: string
          first_login_at: string | null
          flag_reason: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          is_flagged: boolean | null
          last_login_at: string | null
          login_count: number | null
          region: string | null
          student_id: string
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          device_fingerprint: string
          device_name?: string | null
          email: string
          first_login_at?: string | null
          flag_reason?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          is_flagged?: boolean | null
          last_login_at?: string | null
          login_count?: number | null
          region?: string | null
          student_id: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          device_fingerprint?: string
          device_name?: string | null
          email?: string
          first_login_at?: string | null
          flag_reason?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          is_flagged?: boolean | null
          last_login_at?: string | null
          login_count?: number | null
          region?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_devices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_emails: {
        Row: {
          attempted_at: string | null
          chapter_id: string | null
          converted: boolean | null
          course_id: string | null
          email: string
          founding_student: boolean
          id: string
        }
        Insert: {
          attempted_at?: string | null
          chapter_id?: string | null
          converted?: boolean | null
          course_id?: string | null
          email: string
          founding_student?: boolean
          id?: string
        }
        Update: {
          attempted_at?: string | null
          chapter_id?: string | null
          converted?: boolean | null
          course_id?: string | null
          email?: string
          founding_student?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_emails_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_emails_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      student_events: {
        Row: {
          campus_id: string | null
          course_slug: string | null
          created_at: string | null
          device_type: string | null
          email: string | null
          event_data: Json | null
          event_type: string
          id: string
          page_url: string | null
          referrer: string | null
          session_id: string | null
          student_id: string | null
          utm_campaign: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          campus_id?: string | null
          course_slug?: string | null
          created_at?: string | null
          device_type?: string | null
          email?: string | null
          event_data?: Json | null
          event_type: string
          id?: string
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          student_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          campus_id?: string | null
          course_slug?: string | null
          created_at?: string | null
          device_type?: string | null
          email?: string | null
          event_data?: Json | null
          event_type?: string
          id?: string
          page_url?: string | null
          referrer?: string | null
          session_id?: string | null
          student_id?: string | null
          utm_campaign?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_events_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_events_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      student_helper_feedback: {
        Row: {
          action_type: string
          asset_id: string | null
          cache_key: string | null
          chapter_id: string | null
          comment: string | null
          course_id: string | null
          created_at: string
          email: string | null
          id: string
          rating: number
          session_id: string | null
          tool_type: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          asset_id?: string | null
          cache_key?: string | null
          chapter_id?: string | null
          comment?: string | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          rating: number
          session_id?: string | null
          tool_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          asset_id?: string | null
          cache_key?: string | null
          chapter_id?: string | null
          comment?: string | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          rating?: number
          session_id?: string | null
          tool_type?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      student_onboarding: {
        Row: {
          accounting_major_status: string | null
          beta_number: number | null
          campus_beta_number: number | null
          campus_id: string | null
          campus_other: string | null
          completed_at: string | null
          confidence_1_10: number | null
          course_id: string | null
          created_at: string
          display_name: string | null
          early_bird_opt_in: boolean
          email: string
          first_name: string | null
          greek_org_id: string | null
          greek_org_other: string | null
          id: string
          is_accounting_major: string | null
          is_in_greek_life: boolean | null
          is_legacy: boolean
          last_name: string | null
          onboarding_version: string | null
          syllabus_file_path: string | null
          updated_at: string
          user_id: string
          user_role: string | null
          welcomed_at: string | null
        }
        Insert: {
          accounting_major_status?: string | null
          beta_number?: number | null
          campus_beta_number?: number | null
          campus_id?: string | null
          campus_other?: string | null
          completed_at?: string | null
          confidence_1_10?: number | null
          course_id?: string | null
          created_at?: string
          display_name?: string | null
          early_bird_opt_in?: boolean
          email: string
          first_name?: string | null
          greek_org_id?: string | null
          greek_org_other?: string | null
          id?: string
          is_accounting_major?: string | null
          is_in_greek_life?: boolean | null
          is_legacy?: boolean
          last_name?: string | null
          onboarding_version?: string | null
          syllabus_file_path?: string | null
          updated_at?: string
          user_id: string
          user_role?: string | null
          welcomed_at?: string | null
        }
        Update: {
          accounting_major_status?: string | null
          beta_number?: number | null
          campus_beta_number?: number | null
          campus_id?: string | null
          campus_other?: string | null
          completed_at?: string | null
          confidence_1_10?: number | null
          course_id?: string | null
          created_at?: string
          display_name?: string | null
          early_bird_opt_in?: boolean
          email?: string
          first_name?: string | null
          greek_org_id?: string | null
          greek_org_other?: string | null
          id?: string
          is_accounting_major?: string | null
          is_in_greek_life?: boolean | null
          is_legacy?: boolean
          last_name?: string | null
          onboarding_version?: string | null
          syllabus_file_path?: string | null
          updated_at?: string
          user_id?: string
          user_role?: string | null
          welcomed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_onboarding_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_onboarding_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_onboarding_greek_org_id_fkey"
            columns: ["greek_org_id"]
            isOneToOne: false
            referencedRelation: "greek_orgs"
            referencedColumns: ["id"]
          },
        ]
      }
      student_purchases: {
        Row: {
          campus_id: string | null
          chapter_id: string | null
          course_id: string | null
          created_at: string | null
          discount_applied_cents: number | null
          email: string
          expires_at: string | null
          id: string
          lw_enrollment_id: string | null
          lw_enrollment_status: string | null
          price_paid_cents: number | null
          purchase_type: string
          stripe_customer_id: string | null
          stripe_session_id: string | null
          student_id: string | null
          user_id: string | null
        }
        Insert: {
          campus_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string | null
          discount_applied_cents?: number | null
          email: string
          expires_at?: string | null
          id?: string
          lw_enrollment_id?: string | null
          lw_enrollment_status?: string | null
          price_paid_cents?: number | null
          purchase_type: string
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Update: {
          campus_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string | null
          discount_applied_cents?: number | null
          email?: string
          expires_at?: string | null
          id?: string
          lw_enrollment_id?: string | null
          lw_enrollment_status?: string | null
          price_paid_cents?: number | null
          purchase_type?: string
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          student_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_purchases_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_purchases_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_purchases_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_purchases_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          auth_user_id: string | null
          campus_id: string | null
          created_at: string
          early_bird_opt_in: boolean
          early_bird_opt_in_at: string | null
          email: string
          id: string
          name: string | null
          professor_id: string | null
          updated_at: string
        }
        Insert: {
          auth_user_id?: string | null
          campus_id?: string | null
          created_at?: string
          early_bird_opt_in?: boolean
          early_bird_opt_in_at?: string | null
          email: string
          id?: string
          name?: string | null
          professor_id?: string | null
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          campus_id?: string | null
          created_at?: string
          early_bird_opt_in?: boolean
          early_bird_opt_in_at?: string | null
          email?: string
          id?: string
          name?: string | null
          professor_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "students_campus_id_fkey"
            columns: ["campus_id"]
            isOneToOne: false
            referencedRelation: "campuses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_professor_id_fkey"
            columns: ["professor_id"]
            isOneToOne: false
            referencedRelation: "campus_professors"
            referencedColumns: ["id"]
          },
        ]
      }
      study_tool_idea_feedback: {
        Row: {
          anonymous_id: string | null
          chapter_id: string | null
          course_id: string | null
          created_at: string
          id: string
          idea_key: string | null
          idea_label: string | null
          metadata: Json | null
          page_url: string | null
          session_id: string | null
          suggestion_text: string | null
          user_id: string | null
          vote: string | null
        }
        Insert: {
          anonymous_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          idea_key?: string | null
          idea_label?: string | null
          metadata?: Json | null
          page_url?: string | null
          session_id?: string | null
          suggestion_text?: string | null
          user_id?: string | null
          vote?: string | null
        }
        Update: {
          anonymous_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          id?: string
          idea_key?: string | null
          idea_label?: string | null
          metadata?: Json | null
          page_url?: string | null
          session_id?: string | null
          suggestion_text?: string | null
          user_id?: string | null
          vote?: string | null
        }
        Relationships: []
      }
      study_tool_response_feedback: {
        Row: {
          action_type: string
          anonymous_id: string | null
          asset_id: string | null
          chapter_id: string | null
          course_id: string | null
          created_at: string
          feedback_text: string | null
          id: string
          metadata: Json | null
          page_url: string | null
          problem_id: string | null
          rating: string
          response_cache_id: string | null
          response_cache_key: string | null
          session_id: string | null
          tool_type: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action_type: string
          anonymous_id?: string | null
          asset_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          feedback_text?: string | null
          id?: string
          metadata?: Json | null
          page_url?: string | null
          problem_id?: string | null
          rating: string
          response_cache_id?: string | null
          response_cache_key?: string | null
          session_id?: string | null
          tool_type: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action_type?: string
          anonymous_id?: string | null
          asset_id?: string | null
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          feedback_text?: string | null
          id?: string
          metadata?: Json | null
          page_url?: string | null
          problem_id?: string | null
          rating?: string
          response_cache_id?: string | null
          response_cache_key?: string | null
          session_id?: string | null
          tool_type?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      survive_ai_responses: {
        Row: {
          asset_id: string | null
          created_at: string | null
          helpful_count: number | null
          id: string
          model_used: string | null
          not_helpful_count: number | null
          prompt_type: string
          response_text: string
          video_requested_count: number | null
        }
        Insert: {
          asset_id?: string | null
          created_at?: string | null
          helpful_count?: number | null
          id?: string
          model_used?: string | null
          not_helpful_count?: number | null
          prompt_type: string
          response_text: string
          video_requested_count?: number | null
        }
        Update: {
          asset_id?: string | null
          created_at?: string | null
          helpful_count?: number | null
          id?: string
          model_used?: string | null
          not_helpful_count?: number | null
          prompt_type?: string
          response_text?: string
          video_requested_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "survive_ai_responses_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      survive_ai_subscribers: {
        Row: {
          created_at: string
          email: string
          id: string
          source_context: Json
          tag: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          source_context?: Json
          tag?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          source_context?: Json
          tag?: string
        }
        Relationships: []
      }
      teaching_asset_ceq_flags: {
        Row: {
          is_core: boolean
          marked_at: string
          marked_by: string | null
          teaching_asset_id: string
        }
        Insert: {
          is_core?: boolean
          marked_at?: string
          marked_by?: string | null
          teaching_asset_id: string
        }
        Update: {
          is_core?: boolean
          marked_at?: string
          marked_by?: string | null
          teaching_asset_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_asset_ceq_flags_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: true
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_asset_ceq_part_focus: {
        Row: {
          created_at: string
          id: string
          part_index: number
          part_label: string
          teaching_asset_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          part_index: number
          part_label?: string
          teaching_asset_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          part_index?: number
          part_label?: string
          teaching_asset_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teaching_asset_ceq_part_focus_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      teaching_assets: {
        Row: {
          admin_notes: Json
          ai_chapter_run_id: string | null
          ai_generated_at: string | null
          ai_generation_error: string | null
          ai_generation_status: string | null
          ai_model_used: string | null
          answer_summary_backup: string | null
          asset_approved_at: string | null
          asset_name: string
          asset_type: Database["public"]["Enums"]["asset_type"]
          banked_generated_at: string | null
          banked_generation_status: string
          banked_review_status: string
          banked_reviewed_at: string | null
          base_raw_problem_id: string | null
          chapter_id: string
          concept_notes: string | null
          core_rank: number | null
          course_id: string
          created_at: string
          csv_export_status: string
          csv_exported_at: string | null
          debug_annotated_at: string | null
          debug_session_id: string | null
          deployment_completed_at: string | null
          deployment_status: string
          difficulty: Database["public"]["Enums"]["asset_difficulty"] | null
          ebook_status: string
          exam_traps: string | null
          financial_statements_json: Json | null
          fix_notes: string | null
          fix_status: string | null
          flowchart_image_id: string | null
          flowchart_image_url: string | null
          google_sheet_file_id: string | null
          google_sheet_status: string
          google_sheet_url: string | null
          id: string
          important_formulas: string | null
          instruction_1: string | null
          instruction_2: string | null
          instruction_3: string | null
          instruction_4: string | null
          instruction_5: string | null
          instruction_list: string | null
          je_transaction_labels: Json | null
          journal_entry_block: string | null
          journal_entry_completed_json: Json | null
          journal_entry_template_json: Json | null
          last_bulk_fix_at: string | null
          last_bulk_fix_label: string | null
          last_reviewed_at: string | null
          last_reviewed_by: string | null
          last_tutored_at: string | null
          lw_activity_url: string | null
          lw_csv_exported_at: string | null
          lw_ebook_url: string | null
          lw_html_added: boolean | null
          lw_import_status: string
          lw_imported_at: string | null
          lw_quiz_url: string | null
          lw_video_url: string | null
          mc_status: string
          phase2_entered_at: string | null
          phase2_status: string | null
          practice_page_views: number | null
          prep_doc_id: string | null
          prep_doc_url: string | null
          problem_context: string | null
          problem_context_backup: string | null
          problem_text_backup: string | null
          problem_text_ht_backup: string | null
          problem_title: string | null
          problem_type: string | null
          qa_status: string
          sheet_last_synced_at: string | null
          sheet_master_url: string | null
          sheet_path_url: string | null
          sheet_practice_url: string | null
          sheet_promo_url: string | null
          sheet_template_version: string | null
          solution_screenshot_url: string | null
          solutions_page_views: number | null
          source_number: string | null
          source_ref: string | null
          source_type: string | null
          supplementary_je_json: Json | null
          survive_problem_text: string
          survive_solution_explanation_cache: Json | null
          survive_solution_json: Json | null
          survive_solution_json_generated_at: string | null
          survive_solution_text: string
          survive_solution_text_original: string | null
          t_accounts_json: Json | null
          tables_json: Json | null
          tags: string[]
          test_slide_id: string | null
          test_slide_url: string | null
          times_used: number
          topic_id: string | null
          updated_at: string
          uses_financial_statements: boolean
          uses_t_accounts: boolean
          uses_tables: boolean
          v2_embedded_at: string | null
          v2_status: string
          video_production_status: string
          video_ready_at: string | null
          whiteboard_status: string
          worked_steps: string | null
          worked_steps_backup: string | null
          you_business_name: string | null
          you_format_approved_at: string | null
          you_format_approved_by: string | null
          you_format_generated_at: string | null
          you_format_notes: string | null
          you_format_status: string
          you_instruction_1: string | null
          you_instruction_2: string | null
          you_instruction_3: string | null
          you_instruction_4: string | null
          you_instruction_5: string | null
          you_problem_text: string | null
        }
        Insert: {
          admin_notes?: Json
          ai_chapter_run_id?: string | null
          ai_generated_at?: string | null
          ai_generation_error?: string | null
          ai_generation_status?: string | null
          ai_model_used?: string | null
          answer_summary_backup?: string | null
          asset_approved_at?: string | null
          asset_name?: string
          asset_type?: Database["public"]["Enums"]["asset_type"]
          banked_generated_at?: string | null
          banked_generation_status?: string
          banked_review_status?: string
          banked_reviewed_at?: string | null
          base_raw_problem_id?: string | null
          chapter_id: string
          concept_notes?: string | null
          core_rank?: number | null
          course_id: string
          created_at?: string
          csv_export_status?: string
          csv_exported_at?: string | null
          debug_annotated_at?: string | null
          debug_session_id?: string | null
          deployment_completed_at?: string | null
          deployment_status?: string
          difficulty?: Database["public"]["Enums"]["asset_difficulty"] | null
          ebook_status?: string
          exam_traps?: string | null
          financial_statements_json?: Json | null
          fix_notes?: string | null
          fix_status?: string | null
          flowchart_image_id?: string | null
          flowchart_image_url?: string | null
          google_sheet_file_id?: string | null
          google_sheet_status?: string
          google_sheet_url?: string | null
          id?: string
          important_formulas?: string | null
          instruction_1?: string | null
          instruction_2?: string | null
          instruction_3?: string | null
          instruction_4?: string | null
          instruction_5?: string | null
          instruction_list?: string | null
          je_transaction_labels?: Json | null
          journal_entry_block?: string | null
          journal_entry_completed_json?: Json | null
          journal_entry_template_json?: Json | null
          last_bulk_fix_at?: string | null
          last_bulk_fix_label?: string | null
          last_reviewed_at?: string | null
          last_reviewed_by?: string | null
          last_tutored_at?: string | null
          lw_activity_url?: string | null
          lw_csv_exported_at?: string | null
          lw_ebook_url?: string | null
          lw_html_added?: boolean | null
          lw_import_status?: string
          lw_imported_at?: string | null
          lw_quiz_url?: string | null
          lw_video_url?: string | null
          mc_status?: string
          phase2_entered_at?: string | null
          phase2_status?: string | null
          practice_page_views?: number | null
          prep_doc_id?: string | null
          prep_doc_url?: string | null
          problem_context?: string | null
          problem_context_backup?: string | null
          problem_text_backup?: string | null
          problem_text_ht_backup?: string | null
          problem_title?: string | null
          problem_type?: string | null
          qa_status?: string
          sheet_last_synced_at?: string | null
          sheet_master_url?: string | null
          sheet_path_url?: string | null
          sheet_practice_url?: string | null
          sheet_promo_url?: string | null
          sheet_template_version?: string | null
          solution_screenshot_url?: string | null
          solutions_page_views?: number | null
          source_number?: string | null
          source_ref?: string | null
          source_type?: string | null
          supplementary_je_json?: Json | null
          survive_problem_text?: string
          survive_solution_explanation_cache?: Json | null
          survive_solution_json?: Json | null
          survive_solution_json_generated_at?: string | null
          survive_solution_text?: string
          survive_solution_text_original?: string | null
          t_accounts_json?: Json | null
          tables_json?: Json | null
          tags?: string[]
          test_slide_id?: string | null
          test_slide_url?: string | null
          times_used?: number
          topic_id?: string | null
          updated_at?: string
          uses_financial_statements?: boolean
          uses_t_accounts?: boolean
          uses_tables?: boolean
          v2_embedded_at?: string | null
          v2_status?: string
          video_production_status?: string
          video_ready_at?: string | null
          whiteboard_status?: string
          worked_steps?: string | null
          worked_steps_backup?: string | null
          you_business_name?: string | null
          you_format_approved_at?: string | null
          you_format_approved_by?: string | null
          you_format_generated_at?: string | null
          you_format_notes?: string | null
          you_format_status?: string
          you_instruction_1?: string | null
          you_instruction_2?: string | null
          you_instruction_3?: string | null
          you_instruction_4?: string | null
          you_instruction_5?: string | null
          you_problem_text?: string | null
        }
        Update: {
          admin_notes?: Json
          ai_chapter_run_id?: string | null
          ai_generated_at?: string | null
          ai_generation_error?: string | null
          ai_generation_status?: string | null
          ai_model_used?: string | null
          answer_summary_backup?: string | null
          asset_approved_at?: string | null
          asset_name?: string
          asset_type?: Database["public"]["Enums"]["asset_type"]
          banked_generated_at?: string | null
          banked_generation_status?: string
          banked_review_status?: string
          banked_reviewed_at?: string | null
          base_raw_problem_id?: string | null
          chapter_id?: string
          concept_notes?: string | null
          core_rank?: number | null
          course_id?: string
          created_at?: string
          csv_export_status?: string
          csv_exported_at?: string | null
          debug_annotated_at?: string | null
          debug_session_id?: string | null
          deployment_completed_at?: string | null
          deployment_status?: string
          difficulty?: Database["public"]["Enums"]["asset_difficulty"] | null
          ebook_status?: string
          exam_traps?: string | null
          financial_statements_json?: Json | null
          fix_notes?: string | null
          fix_status?: string | null
          flowchart_image_id?: string | null
          flowchart_image_url?: string | null
          google_sheet_file_id?: string | null
          google_sheet_status?: string
          google_sheet_url?: string | null
          id?: string
          important_formulas?: string | null
          instruction_1?: string | null
          instruction_2?: string | null
          instruction_3?: string | null
          instruction_4?: string | null
          instruction_5?: string | null
          instruction_list?: string | null
          je_transaction_labels?: Json | null
          journal_entry_block?: string | null
          journal_entry_completed_json?: Json | null
          journal_entry_template_json?: Json | null
          last_bulk_fix_at?: string | null
          last_bulk_fix_label?: string | null
          last_reviewed_at?: string | null
          last_reviewed_by?: string | null
          last_tutored_at?: string | null
          lw_activity_url?: string | null
          lw_csv_exported_at?: string | null
          lw_ebook_url?: string | null
          lw_html_added?: boolean | null
          lw_import_status?: string
          lw_imported_at?: string | null
          lw_quiz_url?: string | null
          lw_video_url?: string | null
          mc_status?: string
          phase2_entered_at?: string | null
          phase2_status?: string | null
          practice_page_views?: number | null
          prep_doc_id?: string | null
          prep_doc_url?: string | null
          problem_context?: string | null
          problem_context_backup?: string | null
          problem_text_backup?: string | null
          problem_text_ht_backup?: string | null
          problem_title?: string | null
          problem_type?: string | null
          qa_status?: string
          sheet_last_synced_at?: string | null
          sheet_master_url?: string | null
          sheet_path_url?: string | null
          sheet_practice_url?: string | null
          sheet_promo_url?: string | null
          sheet_template_version?: string | null
          solution_screenshot_url?: string | null
          solutions_page_views?: number | null
          source_number?: string | null
          source_ref?: string | null
          source_type?: string | null
          supplementary_je_json?: Json | null
          survive_problem_text?: string
          survive_solution_explanation_cache?: Json | null
          survive_solution_json?: Json | null
          survive_solution_json_generated_at?: string | null
          survive_solution_text?: string
          survive_solution_text_original?: string | null
          t_accounts_json?: Json | null
          tables_json?: Json | null
          tags?: string[]
          test_slide_id?: string | null
          test_slide_url?: string | null
          times_used?: number
          topic_id?: string | null
          updated_at?: string
          uses_financial_statements?: boolean
          uses_t_accounts?: boolean
          uses_tables?: boolean
          v2_embedded_at?: string | null
          v2_status?: string
          video_production_status?: string
          video_ready_at?: string | null
          whiteboard_status?: string
          worked_steps?: string | null
          worked_steps_backup?: string | null
          you_business_name?: string | null
          you_format_approved_at?: string | null
          you_format_approved_by?: string | null
          you_format_generated_at?: string | null
          you_format_notes?: string | null
          you_format_status?: string
          you_instruction_1?: string | null
          you_instruction_2?: string | null
          you_instruction_3?: string | null
          you_instruction_4?: string | null
          you_instruction_5?: string | null
          you_problem_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "teaching_assets_base_raw_problem_id_fkey"
            columns: ["base_raw_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assets_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assets_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "teaching_assets_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      textbooks: {
        Row: {
          created_at: string
          edition: string
          id: string
          isbn: string
          publisher: string
          title: string
        }
        Insert: {
          created_at?: string
          edition?: string
          id?: string
          isbn?: string
          publisher?: string
          title: string
        }
        Update: {
          created_at?: string
          edition?: string
          id?: string
          isbn?: string
          publisher?: string
          title?: string
        }
        Relationships: []
      }
      topic_quiz_questions: {
        Row: {
          chapter_id: string
          correct_answer: string
          created_at: string
          example_asset_id: string | null
          explanation_a: string | null
          explanation_b: string | null
          explanation_c: string | null
          explanation_correct: string
          explanation_d: string | null
          generated_at: string
          id: string
          je_accounts: Json | null
          je_description: string | null
          lee_notes: string | null
          option_a: string | null
          option_b: string | null
          option_c: string | null
          option_d: string | null
          question_number: number
          question_text: string
          question_type: string
          review_status: string
          reviewed_at: string | null
          topic_id: string
        }
        Insert: {
          chapter_id: string
          correct_answer?: string
          created_at?: string
          example_asset_id?: string | null
          explanation_a?: string | null
          explanation_b?: string | null
          explanation_c?: string | null
          explanation_correct?: string
          explanation_d?: string | null
          generated_at?: string
          id?: string
          je_accounts?: Json | null
          je_description?: string | null
          lee_notes?: string | null
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          question_number?: number
          question_text?: string
          question_type?: string
          review_status?: string
          reviewed_at?: string | null
          topic_id: string
        }
        Update: {
          chapter_id?: string
          correct_answer?: string
          created_at?: string
          example_asset_id?: string | null
          explanation_a?: string | null
          explanation_b?: string | null
          explanation_c?: string | null
          explanation_correct?: string
          explanation_d?: string | null
          generated_at?: string
          id?: string
          je_accounts?: Json | null
          je_description?: string | null
          lee_notes?: string | null
          option_a?: string | null
          option_b?: string | null
          option_c?: string | null
          option_d?: string | null
          question_number?: number
          question_text?: string
          question_type?: string
          review_status?: string
          reviewed_at?: string | null
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_quiz_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_quiz_questions_example_asset_id_fkey"
            columns: ["example_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_quiz_questions_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_rules: {
        Row: {
          chapter_number: number
          course_short: string
          created_at: string
          id: string
          match_field: string
          pattern: string
          priority: number
          topic_name: string
        }
        Insert: {
          chapter_number: number
          course_short: string
          created_at?: string
          id?: string
          match_field?: string
          pattern: string
          priority?: number
          topic_name: string
        }
        Update: {
          chapter_number?: number
          course_short?: string
          created_at?: string
          id?: string
          match_field?: string
          pattern?: string
          priority?: number
          topic_name?: string
        }
        Relationships: []
      }
      topic_templates: {
        Row: {
          chapter_number: number
          course_short: string
          created_at: string
          display_order: number
          id: string
          topic_name: string
        }
        Insert: {
          chapter_number: number
          course_short: string
          created_at?: string
          display_order?: number
          id?: string
          topic_name: string
        }
        Update: {
          chapter_number?: number
          course_short?: string
          created_at?: string
          display_order?: number
          id?: string
          topic_name?: string
        }
        Relationships: []
      }
      topic_video_requests: {
        Row: {
          created_at: string
          id: string
          topic_id: string
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          topic_id: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          topic_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "topic_video_requests_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chapter_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_explore_items: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          title: string
          trip_id: string
          url: string | null
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          title: string
          trip_id: string
          url?: string | null
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          title?: string
          trip_id?: string
          url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_explore_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_task_links: {
        Row: {
          created_at: string
          id: string
          label: string
          task_id: string
          url: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label?: string
          task_id: string
          url: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          task_id?: string
          url?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_task_links_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "trip_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_tasks: {
        Row: {
          assigned_to: string
          category: string
          completed_at: string | null
          created_at: string
          description: string | null
          id: string
          is_listed: boolean | null
          is_sold: boolean | null
          sold_price: number | null
          sort_order: number | null
          status: string
          target_date: string | null
          title: string
          trip_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          assigned_to?: string
          category?: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_listed?: boolean | null
          is_sold?: boolean | null
          sold_price?: number | null
          sort_order?: number | null
          status?: string
          target_date?: string | null
          title: string
          trip_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_to?: string
          category?: string
          completed_at?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_listed?: boolean | null
          is_sold?: boolean | null
          sold_price?: number | null
          sort_order?: number | null
          status?: string
          target_date?: string | null
          title?: string
          trip_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_tasks_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          location: string
          start_date: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          location: string
          start_date?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          location?: string
          start_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      uploaded_files: {
        Row: {
          chapter_id: string | null
          course_id: string | null
          created_at: string
          filename: string
          id: string
          mime_type: string
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          filename: string
          id?: string
          mime_type?: string
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          chapter_id?: string | null
          course_id?: string | null
          created_at?: string
          filename?: string
          id?: string
          mime_type?: string
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "uploaded_files_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "uploaded_files_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          created_at: string
          email_max_refinements: number | null
          email_style_guide: string | null
          email_types: string[] | null
          id: string
          semester_end_date: string | null
          semester_start_date: string | null
          semesters: string[] | null
          style_guide: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_max_refinements?: number | null
          email_style_guide?: string | null
          email_types?: string[] | null
          id?: string
          semester_end_date?: string | null
          semester_start_date?: string | null
          semesters?: string[] | null
          style_guide?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_max_refinements?: number | null
          email_style_guide?: string | null
          email_types?: string[] | null
          id?: string
          semester_end_date?: string | null
          semester_start_date?: string | null
          semesters?: string[] | null
          style_guide?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      va_accounts: {
        Row: {
          account_status: string
          assigned_chapter_id: string | null
          assigned_course_id: string | null
          completed_at: string | null
          created_at: string
          email: string
          first_action_at: string | null
          first_login_at: string | null
          full_name: string
          id: string
          last_action_at: string | null
          role: string
          test_assigned_at: string
          user_id: string
        }
        Insert: {
          account_status?: string
          assigned_chapter_id?: string | null
          assigned_course_id?: string | null
          completed_at?: string | null
          created_at?: string
          email: string
          first_action_at?: string | null
          first_login_at?: string | null
          full_name: string
          id?: string
          last_action_at?: string | null
          role?: string
          test_assigned_at?: string
          user_id: string
        }
        Update: {
          account_status?: string
          assigned_chapter_id?: string | null
          assigned_course_id?: string | null
          completed_at?: string | null
          created_at?: string
          email?: string
          first_action_at?: string | null
          first_login_at?: string | null
          full_name?: string
          id?: string
          last_action_at?: string | null
          role?: string
          test_assigned_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "va_accounts_assigned_chapter_id_fkey"
            columns: ["assigned_chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "va_accounts_assigned_course_id_fkey"
            columns: ["assigned_course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      va_activity_log: {
        Row: {
          action_type: string
          asset_id: string | null
          chapter_id: string | null
          created_at: string
          id: string
          payload_json: Json | null
          user_id: string
        }
        Insert: {
          action_type: string
          asset_id?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          payload_json?: Json | null
          user_id: string
        }
        Update: {
          action_type?: string
          asset_id?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          payload_json?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "va_activity_log_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
      va_assignments: {
        Row: {
          assigned_at: string
          assigned_role: string
          chapter_id: string
          course_id: string
          created_at: string
          hours_logged: number
          id: string
          notes: string | null
          status: string
          va_account_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_role?: string
          chapter_id: string
          course_id: string
          created_at?: string
          hours_logged?: number
          id?: string
          notes?: string | null
          status?: string
          va_account_id: string
        }
        Update: {
          assigned_at?: string
          assigned_role?: string
          chapter_id?: string
          course_id?: string
          created_at?: string
          hours_logged?: number
          id?: string
          notes?: string | null
          status?: string
          va_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "va_assignments_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "va_assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "va_assignments_va_account_id_fkey"
            columns: ["va_account_id"]
            isOneToOne: false
            referencedRelation: "va_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      va_completion_log: {
        Row: {
          asset_name: string
          chapter_number: number
          completed_at: string
          completion_type: string
          course_code: string
          id: string
          source_code: string
          teaching_asset_id: string | null
          user_id: string
          va_account_id: string
        }
        Insert: {
          asset_name?: string
          chapter_number?: number
          completed_at?: string
          completion_type?: string
          course_code?: string
          id?: string
          source_code?: string
          teaching_asset_id?: string | null
          user_id: string
          va_account_id: string
        }
        Update: {
          asset_name?: string
          chapter_number?: number
          completed_at?: string
          completion_type?: string
          course_code?: string
          id?: string
          source_code?: string
          teaching_asset_id?: string | null
          user_id?: string
          va_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "va_completion_log_teaching_asset_id_fkey"
            columns: ["teaching_asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      va_feedback: {
        Row: {
          created_at: string
          feedback: string
          id: string
          lovable_prompt: string | null
          page_url: string | null
          screenshot_url_1: string | null
          screenshot_url_2: string | null
          screenshot_url_3: string | null
          va_name: string | null
        }
        Insert: {
          created_at?: string
          feedback: string
          id?: string
          lovable_prompt?: string | null
          page_url?: string | null
          screenshot_url_1?: string | null
          screenshot_url_2?: string | null
          screenshot_url_3?: string | null
          va_name?: string | null
        }
        Update: {
          created_at?: string
          feedback?: string
          id?: string
          lovable_prompt?: string | null
          page_url?: string | null
          screenshot_url_1?: string | null
          screenshot_url_2?: string | null
          screenshot_url_3?: string | null
          va_name?: string | null
        }
        Relationships: []
      }
      va_questions: {
        Row: {
          addressed_at: string | null
          admin_response: string | null
          chapter_id: string | null
          created_at: string
          id: string
          question: string
          status: string
          va_account_id: string
        }
        Insert: {
          addressed_at?: string | null
          admin_response?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          question?: string
          status?: string
          va_account_id: string
        }
        Update: {
          addressed_at?: string | null
          admin_response?: string | null
          chapter_id?: string | null
          created_at?: string
          id?: string
          question?: string
          status?: string
          va_account_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "va_questions_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "va_questions_va_account_id_fkey"
            columns: ["va_account_id"]
            isOneToOne: false
            referencedRelation: "va_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      va_survey_responses: {
        Row: {
          background: string | null
          created_at: string
          edtech_experience: string | null
          focus_area_answer: string | null
          hours_per_week: string | null
          id: string
          instruction_preference: string | null
          location: string | null
          location_timezone: string | null
          name: string
          outside_interest: string | null
          ranked_interests: Json
          software_tools: string | null
          study_background: string | null
          unlisted_skills: string | null
          user_id: string
          work_hours: string | null
        }
        Insert: {
          background?: string | null
          created_at?: string
          edtech_experience?: string | null
          focus_area_answer?: string | null
          hours_per_week?: string | null
          id?: string
          instruction_preference?: string | null
          location?: string | null
          location_timezone?: string | null
          name: string
          outside_interest?: string | null
          ranked_interests?: Json
          software_tools?: string | null
          study_background?: string | null
          unlisted_skills?: string | null
          user_id: string
          work_hours?: string | null
        }
        Update: {
          background?: string | null
          created_at?: string
          edtech_experience?: string | null
          focus_area_answer?: string | null
          hours_per_week?: string | null
          id?: string
          instruction_preference?: string | null
          location?: string | null
          location_timezone?: string | null
          name?: string
          outside_interest?: string | null
          ranked_interests?: Json
          software_tools?: string | null
          study_background?: string | null
          unlisted_skills?: string | null
          user_id?: string
          work_hours?: string | null
        }
        Relationships: []
      }
      variant_feedback: {
        Row: {
          created_at: string
          free_text_note: string | null
          id: string
          rejection_reason: string
          source_problem_id: string
          variant_data: Json
        }
        Insert: {
          created_at?: string
          free_text_note?: string | null
          id?: string
          rejection_reason: string
          source_problem_id: string
          variant_data?: Json
        }
        Update: {
          created_at?: string
          free_text_note?: string | null
          id?: string
          rejection_reason?: string
          source_problem_id?: string
          variant_data?: Json
        }
        Relationships: [
          {
            foreignKeyName: "variant_feedback_source_problem_id_fkey"
            columns: ["source_problem_id"]
            isOneToOne: false
            referencedRelation: "chapter_problems"
            referencedColumns: ["id"]
          },
        ]
      }
      variant_generation_settings: {
        Row: {
          created_at: string
          default_difficulty: string
          exam_realism: Json
          id: string
          je_answer_only: boolean
          je_canva_export: boolean
          je_fully_worked: boolean
          je_google_sheets_format: boolean
          no_written_explanation: boolean
          require_different_company: boolean
          require_different_scenario: boolean
          require_different_values: boolean
          store_solution_internally: boolean
          teaching_tone: Json
          tricky_je_direction_trap: boolean
          tricky_missing_info: boolean
          tricky_multi_step_decoy: boolean
          tricky_numerical_decoys: boolean
          tricky_partial_period: boolean
          tricky_sign_reversal: boolean
          updated_at: string
          use_company_names: boolean
          user_id: string
          variants_per_request: number
          video_linked_explanation: boolean
        }
        Insert: {
          created_at?: string
          default_difficulty?: string
          exam_realism?: Json
          id?: string
          je_answer_only?: boolean
          je_canva_export?: boolean
          je_fully_worked?: boolean
          je_google_sheets_format?: boolean
          no_written_explanation?: boolean
          require_different_company?: boolean
          require_different_scenario?: boolean
          require_different_values?: boolean
          store_solution_internally?: boolean
          teaching_tone?: Json
          tricky_je_direction_trap?: boolean
          tricky_missing_info?: boolean
          tricky_multi_step_decoy?: boolean
          tricky_numerical_decoys?: boolean
          tricky_partial_period?: boolean
          tricky_sign_reversal?: boolean
          updated_at?: string
          use_company_names?: boolean
          user_id: string
          variants_per_request?: number
          video_linked_explanation?: boolean
        }
        Update: {
          created_at?: string
          default_difficulty?: string
          exam_realism?: Json
          id?: string
          je_answer_only?: boolean
          je_canva_export?: boolean
          je_fully_worked?: boolean
          je_google_sheets_format?: boolean
          no_written_explanation?: boolean
          require_different_company?: boolean
          require_different_scenario?: boolean
          require_different_values?: boolean
          store_solution_internally?: boolean
          teaching_tone?: Json
          tricky_je_direction_trap?: boolean
          tricky_missing_info?: boolean
          tricky_multi_step_decoy?: boolean
          tricky_numerical_decoys?: boolean
          tricky_partial_period?: boolean
          tricky_sign_reversal?: boolean
          updated_at?: string
          use_company_names?: boolean
          user_id?: string
          variants_per_request?: number
          video_linked_explanation?: boolean
        }
        Relationships: []
      }
      video_request_upvotes: {
        Row: {
          created_at: string | null
          id: string
          student_email: string | null
          video_request_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          student_email?: string | null
          video_request_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          student_email?: string | null
          video_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_request_upvotes_video_request_id_fkey"
            columns: ["video_request_id"]
            isOneToOne: false
            referencedRelation: "video_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      video_requests: {
        Row: {
          asset_id: string | null
          created_at: string | null
          id: string
          is_accounting_major: boolean | null
          is_priority: boolean | null
          priority_paid_at: string | null
          prompt_type: string | null
          question: string
          status: string | null
          student_email: string | null
          upvote_count: number | null
          video_url: string | null
        }
        Insert: {
          asset_id?: string | null
          created_at?: string | null
          id?: string
          is_accounting_major?: boolean | null
          is_priority?: boolean | null
          priority_paid_at?: string | null
          prompt_type?: string | null
          question: string
          status?: string | null
          student_email?: string | null
          upvote_count?: number | null
          video_url?: string | null
        }
        Update: {
          asset_id?: string | null
          created_at?: string | null
          id?: string
          is_accounting_major?: boolean | null
          is_priority?: boolean | null
          priority_paid_at?: string | null
          prompt_type?: string | null
          question?: string
          status?: string | null
          student_email?: string | null
          upvote_count?: number | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "video_requests_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
        ]
      }
      viral_passes: {
        Row: {
          asset_id: string | null
          conversion_window: string | null
          converted_at: string | null
          created_at: string | null
          id: string
          opened_at: string | null
          original_2hr_expires_at: string | null
          pass_code: string
          recipient_email: string | null
          trial_expires_at: string | null
          trial_started_at: string | null
          trial_type: string | null
          video_request_id: string | null
        }
        Insert: {
          asset_id?: string | null
          conversion_window?: string | null
          converted_at?: string | null
          created_at?: string | null
          id?: string
          opened_at?: string | null
          original_2hr_expires_at?: string | null
          pass_code: string
          recipient_email?: string | null
          trial_expires_at?: string | null
          trial_started_at?: string | null
          trial_type?: string | null
          video_request_id?: string | null
        }
        Update: {
          asset_id?: string | null
          conversion_window?: string | null
          converted_at?: string | null
          created_at?: string | null
          id?: string
          opened_at?: string | null
          original_2hr_expires_at?: string | null
          pass_code?: string
          recipient_email?: string | null
          trial_expires_at?: string | null
          trial_started_at?: string | null
          trial_type?: string | null
          video_request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "viral_passes_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "teaching_assets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "viral_passes_video_request_id_fkey"
            columns: ["video_request_id"]
            isOneToOne: false
            referencedRelation: "video_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      vlog_episodes: {
        Row: {
          created_at: string
          description: string | null
          episode_number: number
          id: string
          season_id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          episode_number: number
          id?: string
          season_id: string
          status?: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          episode_number?: number
          id?: string
          season_id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vlog_episodes_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "vlog_seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      vlog_seasons: {
        Row: {
          created_at: string
          description: string | null
          id: string
          season_number: number
          series_name: string
          target_semester: string | null
          title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          season_number: number
          series_name?: string
          target_semester?: string | null
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          season_number?: number
          series_name?: string
          target_semester?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      waitlist_signups: {
        Row: {
          campus_slug: string | null
          course_slug: string | null
          created_at: string
          email: string
          id: string
          tag: string
        }
        Insert: {
          campus_slug?: string | null
          course_slug?: string | null
          created_at?: string
          email: string
          id?: string
          tag: string
        }
        Update: {
          campus_slug?: string | null
          course_slug?: string | null
          created_at?: string
          email?: string
          id?: string
          tag?: string
        }
        Relationships: []
      }
      web_dev_features: {
        Row: {
          bullet_points: Json
          created_at: string
          description: string
          id: string
          image_url: string | null
          page_url: string | null
          sort_order: number
          status: string
          title: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          bullet_points?: Json
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          page_url?: string | null
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          bullet_points?: Json
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          page_url?: string | null
          sort_order?: number
          status?: string
          title?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      you_format_businesses: {
        Row: {
          created_at: string
          description: string | null
          domain: string
          id: string
          is_active: boolean
          name: string
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          domain: string
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          domain?: string
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      you_format_chapter_domains: {
        Row: {
          chapter_id: string
          created_at: string
          domain: string
          id: string
        }
        Insert: {
          chapter_id: string
          created_at?: string
          domain: string
          id?: string
        }
        Update: {
          chapter_id?: string
          created_at?: string
          domain?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "you_format_chapter_domains_chapter_id_fkey"
            columns: ["chapter_id"]
            isOneToOne: false
            referencedRelation: "chapters"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      calculate_respond_by: { Args: { p_created_at: string }; Returns: string }
      claim_beta_number: {
        Args: { p_campus_id: string; p_user_id: string }
        Returns: {
          beta_number: number
          campus_beta_number: number
        }[]
      }
      claim_org_seat: {
        Args: { p_email: string; p_org_account_id: string }
        Returns: Json
      }
      count_student_devices: { Args: { p_student_id: string }; Returns: number }
      get_campus_price: {
        Args: { p_campus_slug: string; p_product_type: string }
        Returns: number
      }
      get_chapter_entry_assets: {
        Args: { p_chapter_id: string }
        Returns: {
          first_asset_name: string
          first_je_asset_name: string
        }[]
      }
      get_paid_student_count_for_campus: {
        Args: { p_campus_slug: string }
        Returns: number
      }
      get_semester_enrollment_count: {
        Args: { p_campus_slug: string }
        Returns: number
      }
      increment_practice_views: {
        Args: { asset_id: string }
        Returns: undefined
      }
      increment_solutions_views: {
        Args: { asset_id: string }
        Returns: undefined
      }
      increment_survive_helpful: {
        Args: { p_asset_id: string; p_prompt_type: string }
        Returns: undefined
      }
      is_lee: { Args: never; Returns: boolean }
      recompute_campus_intelligence_score: {
        Args: { p_id: string }
        Returns: {
          market: string
          score: number
          tier: string
        }[]
      }
      recompute_campus_priority: {
        Args: { p_campus_id: string }
        Returns: {
          score: number
          tier: string
        }[]
      }
    }
    Enums: {
      actor_type: "user" | "system" | "ai"
      answer_generator: "ai" | "system" | "mixed"
      answer_output_type:
        | "numeric_values"
        | "journal_entries"
        | "multiple_choice"
        | "mixed"
      answer_status: "drafted" | "needs_review" | "approved"
      asset_difficulty: "standard" | "harder" | "tricky"
      asset_status: "imported" | "variant_generated" | "approved" | "banked"
      asset_type:
        | "practice_problem"
        | "journal_entry"
        | "concept_review"
        | "exam_prep"
      asset_video_status: "none" | "coming_soon" | "published"
      banked_question_type:
        | "JE_MC"
        | "CALC_MC"
        | "CONCEPT_MC"
        | "TRUE_FALSE"
        | "TRAP"
        | "RELEVANT_INFO"
        | "IRRELEVANT_INFO"
      difficulty_level: "easy" | "medium" | "hard" | "tricky"
      entity_type:
        | "source_problem"
        | "lw_item"
        | "export_job"
        | "topic"
        | "chapter"
        | "system"
      file_type: "textbook" | "solutions" | "tutoring" | "transcript" | "other"
      generation_job_status: "queued" | "running" | "done" | "failed"
      generation_job_type: "generate" | "regenerate_with_repair_note"
      lesson_status:
        | "Planning"
        | "Sheet Generated"
        | "Filming"
        | "Editing"
        | "Published"
      log_severity: "info" | "warn" | "error"
      problem_pipeline_status:
        | "imported"
        | "generated"
        | "approved"
        | "banked"
        | "ready_to_film"
        | "deployed"
      problem_type: "exercise" | "problem" | "custom" | "quick_study"
      question_review_status: "pending" | "approved" | "rejected"
      repair_note_status: "open" | "resolved"
      repair_note_type:
        | "math_fix"
        | "format_fix"
        | "wording_fix"
        | "missing_step"
        | "wrong_topic"
        | "other"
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
      actor_type: ["user", "system", "ai"],
      answer_generator: ["ai", "system", "mixed"],
      answer_output_type: [
        "numeric_values",
        "journal_entries",
        "multiple_choice",
        "mixed",
      ],
      answer_status: ["drafted", "needs_review", "approved"],
      asset_difficulty: ["standard", "harder", "tricky"],
      asset_status: ["imported", "variant_generated", "approved", "banked"],
      asset_type: [
        "practice_problem",
        "journal_entry",
        "concept_review",
        "exam_prep",
      ],
      asset_video_status: ["none", "coming_soon", "published"],
      banked_question_type: [
        "JE_MC",
        "CALC_MC",
        "CONCEPT_MC",
        "TRUE_FALSE",
        "TRAP",
        "RELEVANT_INFO",
        "IRRELEVANT_INFO",
      ],
      difficulty_level: ["easy", "medium", "hard", "tricky"],
      entity_type: [
        "source_problem",
        "lw_item",
        "export_job",
        "topic",
        "chapter",
        "system",
      ],
      file_type: ["textbook", "solutions", "tutoring", "transcript", "other"],
      generation_job_status: ["queued", "running", "done", "failed"],
      generation_job_type: ["generate", "regenerate_with_repair_note"],
      lesson_status: [
        "Planning",
        "Sheet Generated",
        "Filming",
        "Editing",
        "Published",
      ],
      log_severity: ["info", "warn", "error"],
      problem_pipeline_status: [
        "imported",
        "generated",
        "approved",
        "banked",
        "ready_to_film",
        "deployed",
      ],
      problem_type: ["exercise", "problem", "custom", "quick_study"],
      question_review_status: ["pending", "approved", "rejected"],
      repair_note_status: ["open", "resolved"],
      repair_note_type: [
        "math_fix",
        "format_fix",
        "wording_fix",
        "missing_step",
        "wrong_topic",
        "other",
      ],
    },
  },
} as const
