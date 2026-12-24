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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      batch_job_mst: {
        Row: {
          cron_expr: string | null
          crt_at: string
          freq_cd: string | null
          job_cd: string
          job_desc: string | null
          job_id: string
          job_nm: string
          param_schema_json: Json | null
          team_id: string | null
          upd_at: string | null
          use_yn: boolean
        }
        Insert: {
          cron_expr?: string | null
          crt_at?: string
          freq_cd?: string | null
          job_cd: string
          job_desc?: string | null
          job_id?: string
          job_nm: string
          param_schema_json?: Json | null
          team_id?: string | null
          upd_at?: string | null
          use_yn?: boolean
        }
        Update: {
          cron_expr?: string | null
          crt_at?: string
          freq_cd?: string | null
          job_cd?: string
          job_desc?: string | null
          job_id?: string
          job_nm?: string
          param_schema_json?: Json | null
          team_id?: string | null
          upd_at?: string | null
          use_yn?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "batch_job_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      batch_run_hist: {
        Row: {
          duration_ms: number | null
          finished_at: string | null
          job_id: string
          param_json: Json | null
          result_json: Json | null
          result_msg: string | null
          run_id: string
          started_at: string
          status: string
          trig_by: string | null
          trig_type: string
        }
        Insert: {
          duration_ms?: number | null
          finished_at?: string | null
          job_id: string
          param_json?: Json | null
          result_json?: Json | null
          result_msg?: string | null
          run_id?: string
          started_at?: string
          status: string
          trig_by?: string | null
          trig_type: string
        }
        Update: {
          duration_ms?: number | null
          finished_at?: string | null
          job_id?: string
          param_json?: Json | null
          result_json?: Json | null
          result_msg?: string | null
          run_id?: string
          started_at?: string
          status?: string
          trig_by?: string | null
          trig_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "batch_run_hist_job_id_fkey"
            columns: ["job_id"]
            isOneToOne: false
            referencedRelation: "batch_job_mst"
            referencedColumns: ["job_id"]
          },
          {
            foreignKeyName: "batch_run_hist_trig_by_fkey"
            columns: ["trig_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      brd_post_mst: {
        Row: {
          crt_at: string | null
          del_yn: boolean | null
          pin_yn: boolean | null
          post_cont: string
          post_id: string
          post_nm: string
          post_type_enm: string
          team_id: string
          upd_at: string | null
          vers: number | null
          writ_mem_id: string | null
        }
        Insert: {
          crt_at?: string | null
          del_yn?: boolean | null
          pin_yn?: boolean | null
          post_cont: string
          post_id?: string
          post_nm: string
          post_type_enm: string
          team_id: string
          upd_at?: string | null
          vers?: number | null
          writ_mem_id?: string | null
        }
        Update: {
          crt_at?: string | null
          del_yn?: boolean | null
          pin_yn?: boolean | null
          post_cont?: string
          post_id?: string
          post_nm?: string
          post_type_enm?: string
          team_id?: string
          upd_at?: string | null
          vers?: number | null
          writ_mem_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brd_post_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "brd_post_mst_writ_mem_id_fkey"
            columns: ["writ_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      brd_post_read_hist: {
        Row: {
          mem_id: string
          post_id: string
          read_at: string | null
        }
        Insert: {
          mem_id: string
          post_id: string
          read_at?: string | null
        }
        Update: {
          mem_id?: string
          post_id?: string
          read_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "brd_post_read_hist_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "brd_post_read_hist_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "brd_post_mst"
            referencedColumns: ["post_id"]
          },
        ]
      }
      chg_hist: {
        Row: {
          actor_mem_id: string | null
          actor_src_cd: string
          actor_team_id: string | null
          chg_cols_json: Json
          chg_id: string
          chg_tp_cd: string
          crt_at: string
          row_id: string
          tbl_nm: string
        }
        Insert: {
          actor_mem_id?: string | null
          actor_src_cd: string
          actor_team_id?: string | null
          chg_cols_json: Json
          chg_id?: string
          chg_tp_cd: string
          crt_at?: string
          row_id: string
          tbl_nm: string
        }
        Update: {
          actor_mem_id?: string | null
          actor_src_cd?: string
          actor_team_id?: string | null
          chg_cols_json?: Json
          chg_id?: string
          chg_tp_cd?: string
          crt_at?: string
          row_id?: string
          tbl_nm?: string
        }
        Relationships: []
      }
      cmm_cd_grp_mst: {
        Row: {
          cd_grp_cd: string
          cd_grp_id: string
          cd_grp_nm: string
          crt_at: string
          del_yn: boolean
          sort_ord: number
          upd_at: string
          use_yn: boolean
          vers: number
        }
        Insert: {
          cd_grp_cd: string
          cd_grp_id?: string
          cd_grp_nm: string
          crt_at?: string
          del_yn?: boolean
          sort_ord?: number
          upd_at?: string
          use_yn?: boolean
          vers?: number
        }
        Update: {
          cd_grp_cd?: string
          cd_grp_id?: string
          cd_grp_nm?: string
          crt_at?: string
          del_yn?: boolean
          sort_ord?: number
          upd_at?: string
          use_yn?: boolean
          vers?: number
        }
        Relationships: []
      }
      cmm_cd_mst: {
        Row: {
          cd: string
          cd_desc: string | null
          cd_grp_id: string
          cd_id: string
          cd_nm: string
          crt_at: string
          del_yn: boolean
          is_default_yn: boolean
          sort_ord: number
          team_id: string | null
          upd_at: string
          use_yn: boolean
          vers: number
        }
        Insert: {
          cd: string
          cd_desc?: string | null
          cd_grp_id: string
          cd_id?: string
          cd_nm: string
          crt_at?: string
          del_yn?: boolean
          is_default_yn?: boolean
          sort_ord?: number
          team_id?: string | null
          upd_at?: string
          use_yn?: boolean
          vers?: number
        }
        Update: {
          cd?: string
          cd_desc?: string | null
          cd_grp_id?: string
          cd_id?: string
          cd_nm?: string
          crt_at?: string
          del_yn?: boolean
          is_default_yn?: boolean
          sort_ord?: number
          team_id?: string | null
          upd_at?: string
          use_yn?: boolean
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "cmm_cd_mst_cd_grp_id_fkey"
            columns: ["cd_grp_id"]
            isOneToOne: false
            referencedRelation: "cmm_cd_grp_mst"
            referencedColumns: ["cd_grp_id"]
          },
          {
            foreignKeyName: "cmm_cd_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      cmnt_mention_rel: {
        Row: {
          cmnt_id: string
          mem_id: string
        }
        Insert: {
          cmnt_id: string
          mem_id: string
        }
        Update: {
          cmnt_id?: string
          mem_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cmnt_mention_rel_cmnt_id_fkey"
            columns: ["cmnt_id"]
            isOneToOne: false
            referencedRelation: "cmnt_mst"
            referencedColumns: ["cmnt_id"]
          },
          {
            foreignKeyName: "cmnt_mention_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      cmnt_mst: {
        Row: {
          cmnt_id: string
          cont_txt: string
          crt_at: string
          del_yn: boolean
          edit_yn: boolean
          entity_id: string
          entity_type: string
          mem_id: string
          prnt_id: string | null
          team_id: string
          upd_at: string
        }
        Insert: {
          cmnt_id?: string
          cont_txt: string
          crt_at?: string
          del_yn?: boolean
          edit_yn?: boolean
          entity_id: string
          entity_type: string
          mem_id: string
          prnt_id?: string | null
          team_id: string
          upd_at?: string
        }
        Update: {
          cmnt_id?: string
          cont_txt?: string
          crt_at?: string
          del_yn?: boolean
          edit_yn?: boolean
          entity_id?: string
          entity_type?: string
          mem_id?: string
          prnt_id?: string | null
          team_id?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cmnt_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "cmnt_mst_prnt_id_fkey"
            columns: ["prnt_id"]
            isOneToOne: false
            referencedRelation: "cmnt_mst"
            referencedColumns: ["cmnt_id"]
          },
          {
            foreignKeyName: "cmnt_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      comp_evt_cfg: {
        Row: {
          comp_evt_id: string
          comp_evt_type: string
          comp_id: string
          crt_at: string
          del_yn: boolean
          upd_at: string
          vers: number
        }
        Insert: {
          comp_evt_id?: string
          comp_evt_type: string
          comp_id: string
          crt_at?: string
          del_yn?: boolean
          upd_at?: string
          vers?: number
        }
        Update: {
          comp_evt_id?: string
          comp_evt_type?: string
          comp_id?: string
          crt_at?: string
          del_yn?: boolean
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_comp_evt_cfg__comp_mst"
            columns: ["comp_id"]
            isOneToOne: false
            referencedRelation: "comp_mst"
            referencedColumns: ["comp_id"]
          },
        ]
      }
      comp_mst: {
        Row: {
          comp_id: string
          comp_nm: string
          comp_sprt_cd: string | null
          crt_at: string
          crt_by: string | null
          del_yn: boolean
          end_dt: string | null
          ext_id: string | null
          loc_nm: string | null
          short_id: string | null
          src_url: string | null
          stt_dt: string
          upd_at: string
          vers: number
        }
        Insert: {
          comp_id?: string
          comp_nm: string
          comp_sprt_cd?: string | null
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          end_dt?: string | null
          ext_id?: string | null
          loc_nm?: string | null
          short_id?: string | null
          src_url?: string | null
          stt_dt: string
          upd_at?: string
          vers?: number
        }
        Update: {
          comp_id?: string
          comp_nm?: string
          comp_sprt_cd?: string | null
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          end_dt?: string | null
          ext_id?: string | null
          loc_nm?: string | null
          short_id?: string | null
          src_url?: string | null
          stt_dt?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_comp_mst__crt_by"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      comp_reg_rel: {
        Row: {
          comp_evt_id: string | null
          comp_reg_id: string
          crt_at: string
          del_yn: boolean
          mem_id: string
          prt_role_cd: string
          team_comp_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          comp_evt_id?: string | null
          comp_reg_id?: string
          crt_at?: string
          del_yn?: boolean
          mem_id: string
          prt_role_cd: string
          team_comp_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          comp_evt_id?: string | null
          comp_reg_id?: string
          crt_at?: string
          del_yn?: boolean
          mem_id?: string
          prt_role_cd?: string
          team_comp_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_comp_reg_rel__comp_evt_cfg"
            columns: ["comp_evt_id"]
            isOneToOne: false
            referencedRelation: "comp_evt_cfg"
            referencedColumns: ["comp_evt_id"]
          },
          {
            foreignKeyName: "fk_comp_reg_rel__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_comp_reg_rel__team_comp"
            columns: ["team_comp_id"]
            isOneToOne: false
            referencedRelation: "team_comp_plan_rel"
            referencedColumns: ["team_comp_id"]
          },
        ]
      }
      cpn_mst: {
        Row: {
          cpn_amt: number | null
          cpn_id: string
          cpn_tp_cd: string
          cpn_txt: string
          crt_at: string
          del_yn: boolean
          exp_dt: string | null
          mem_id: string
          reg_by_mem_id: string
          team_id: string
          upd_at: string
          used_by_mem_id: string | null
          used_dt: string | null
          used_memo_txt: string | null
          used_yn: boolean
          vers: number
        }
        Insert: {
          cpn_amt?: number | null
          cpn_id?: string
          cpn_tp_cd: string
          cpn_txt: string
          crt_at?: string
          del_yn?: boolean
          exp_dt?: string | null
          mem_id: string
          reg_by_mem_id: string
          team_id: string
          upd_at?: string
          used_by_mem_id?: string | null
          used_dt?: string | null
          used_memo_txt?: string | null
          used_yn?: boolean
          vers?: number
        }
        Update: {
          cpn_amt?: number | null
          cpn_id?: string
          cpn_tp_cd?: string
          cpn_txt?: string
          crt_at?: string
          del_yn?: boolean
          exp_dt?: string | null
          mem_id?: string
          reg_by_mem_id?: string
          team_id?: string
          upd_at?: string
          used_by_mem_id?: string | null
          used_dt?: string | null
          used_memo_txt?: string | null
          used_yn?: boolean
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_cpn_mst__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_cpn_mst__reg_mem_mst"
            columns: ["reg_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_cpn_mst__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "fk_cpn_mst__used_mem_mst"
            columns: ["used_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      effect_mst: {
        Row: {
          effect_cd: string
          effect_nm: string
          effect_type: string
          rarity_level: number
          sort_ord: number
          unlock_cond_json: Json | null
          use_yn: boolean
        }
        Insert: {
          effect_cd: string
          effect_nm: string
          effect_type: string
          rarity_level: number
          sort_ord?: number
          unlock_cond_json?: Json | null
          use_yn?: boolean
        }
        Update: {
          effect_cd?: string
          effect_nm?: string
          effect_type?: string
          rarity_level?: number
          sort_ord?: number
          unlock_cond_json?: Json | null
          use_yn?: boolean
        }
        Relationships: []
      }
      evt_gthr_rel: {
        Row: {
          created_at: string
          evt_id: string
          gthr_id: string
          sess_type_cd: string
          wk_no: number
        }
        Insert: {
          created_at?: string
          evt_id: string
          gthr_id: string
          sess_type_cd: string
          wk_no: number
        }
        Update: {
          created_at?: string
          evt_id?: string
          gthr_id?: string
          sess_type_cd?: string
          wk_no?: number
        }
        Relationships: [
          {
            foreignKeyName: "evt_gthr_rel_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
          {
            foreignKeyName: "evt_gthr_rel_gthr_id_fkey"
            columns: ["gthr_id"]
            isOneToOne: true
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
        ]
      }
      evt_mlg_act_hist: {
        Row: {
          act_dt: string
          act_id: string
          aply_mults: Json | null
          base_mlg: number
          created_at: string
          dst_km: number
          elv_m: number | null
          final_mlg: number
          photo_url: string | null
          prt_id: string
          review: string | null
          sprt_enm: Database["public"]["Enums"]["evt_mlg_sprt_enm"]
          updated_at: string
        }
        Insert: {
          act_dt: string
          act_id?: string
          aply_mults?: Json | null
          base_mlg: number
          created_at?: string
          dst_km: number
          elv_m?: number | null
          final_mlg: number
          photo_url?: string | null
          prt_id: string
          review?: string | null
          sprt_enm: Database["public"]["Enums"]["evt_mlg_sprt_enm"]
          updated_at?: string
        }
        Update: {
          act_dt?: string
          act_id?: string
          aply_mults?: Json | null
          base_mlg?: number
          created_at?: string
          dst_km?: number
          elv_m?: number | null
          final_mlg?: number
          photo_url?: string | null
          prt_id?: string
          review?: string | null
          sprt_enm?: Database["public"]["Enums"]["evt_mlg_sprt_enm"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_mlg_act_hist_prt_id_fkey"
            columns: ["prt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_prt_rel"
            referencedColumns: ["prt_id"]
          },
        ]
      }
      evt_mlg_mth_snap: {
        Row: {
          achv_mlg: number
          achv_yn: boolean
          act_cnt: number
          base_dt: string
          created_at: string
          goal_id: string
          goal_mlg: number
          lst_act_dt: string | null
          prt_id: string
          updated_at: string
        }
        Insert: {
          achv_mlg?: number
          achv_yn?: boolean
          act_cnt?: number
          base_dt: string
          created_at?: string
          goal_id?: string
          goal_mlg: number
          lst_act_dt?: string | null
          prt_id: string
          updated_at?: string
        }
        Update: {
          achv_mlg?: number
          achv_yn?: boolean
          act_cnt?: number
          base_dt?: string
          created_at?: string
          goal_id?: string
          goal_mlg?: number
          lst_act_dt?: string | null
          prt_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_mlg_mth_snap_prt_id_fkey"
            columns: ["prt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_prt_rel"
            referencedColumns: ["prt_id"]
          },
        ]
      }
      evt_mlg_mult_cfg: {
        Row: {
          active_yn: boolean
          created_at: string
          end_dt: string | null
          evt_id: string
          mult_id: string
          mult_nm: string
          mult_val: number
          stt_dt: string | null
          updated_at: string
        }
        Insert: {
          active_yn?: boolean
          created_at?: string
          end_dt?: string | null
          evt_id: string
          mult_id?: string
          mult_nm: string
          mult_val: number
          stt_dt?: string | null
          updated_at?: string
        }
        Update: {
          active_yn?: boolean
          created_at?: string
          end_dt?: string | null
          evt_id?: string
          mult_id?: string
          mult_nm?: string
          mult_val?: number
          stt_dt?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_mlg_mult_cfg_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
        ]
      }
      evt_pb_cfg: {
        Row: {
          created_at: string
          deposit_amt: number
          entry_fee_amt: number
          evt_id: string
          full_rfnd_attd_cnt: number
          late_join_wk_no: number
          mlg_dc_amt: number
          rule_json: Json
          tot_sess_cnt: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          deposit_amt?: number
          entry_fee_amt?: number
          evt_id: string
          full_rfnd_attd_cnt?: number
          late_join_wk_no?: number
          mlg_dc_amt?: number
          rule_json?: Json
          tot_sess_cnt?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          deposit_amt?: number
          entry_fee_amt?: number
          evt_id?: string
          full_rfnd_attd_cnt?: number
          late_join_wk_no?: number
          mlg_dc_amt?: number
          rule_json?: Json
          tot_sess_cnt?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_pb_cfg_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: true
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
        ]
      }
      evt_pb_grp_mst: {
        Row: {
          color_no: number | null
          created_at: string
          evt_id: string
          grp_id: string
          grp_nm: string
          sort_ord: number
          updated_at: string
        }
        Insert: {
          color_no?: number | null
          created_at?: string
          evt_id: string
          grp_id?: string
          grp_nm: string
          sort_ord?: number
          updated_at?: string
        }
        Update: {
          color_no?: number | null
          created_at?: string
          evt_id?: string
          grp_id?: string
          grp_nm?: string
          sort_ord?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_pb_grp_mst_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
        ]
      }
      evt_pb_prt_rel: {
        Row: {
          aprv_at: string | null
          aprv_yn: boolean
          created_at: string
          deposit_amt: number
          entry_fee_amt: number
          entry_fee_dc_amt: number
          evt_id: string
          goal_sec: number | null
          grp_id: string | null
          join_wk_no: number
          mem_id: string
          prt_id: string
          trn_grp_cd: string | null
          updated_at: string
          wdrw_dt: string | null
          wdrw_rfnd_yn: boolean
          wdrw_rsn_txt: string | null
        }
        Insert: {
          aprv_at?: string | null
          aprv_yn?: boolean
          created_at?: string
          deposit_amt: number
          entry_fee_amt: number
          entry_fee_dc_amt?: number
          evt_id: string
          goal_sec?: number | null
          grp_id?: string | null
          join_wk_no?: number
          mem_id: string
          prt_id?: string
          trn_grp_cd?: string | null
          updated_at?: string
          wdrw_dt?: string | null
          wdrw_rfnd_yn?: boolean
          wdrw_rsn_txt?: string | null
        }
        Update: {
          aprv_at?: string | null
          aprv_yn?: boolean
          created_at?: string
          deposit_amt?: number
          entry_fee_amt?: number
          entry_fee_dc_amt?: number
          evt_id?: string
          goal_sec?: number | null
          grp_id?: string | null
          join_wk_no?: number
          mem_id?: string
          prt_id?: string
          trn_grp_cd?: string | null
          updated_at?: string
          wdrw_dt?: string | null
          wdrw_rfnd_yn?: boolean
          wdrw_rsn_txt?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evt_pb_prt_rel_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
          {
            foreignKeyName: "evt_pb_prt_rel_grp_id_fkey"
            columns: ["grp_id"]
            isOneToOne: false
            referencedRelation: "evt_pb_grp_mst"
            referencedColumns: ["grp_id"]
          },
          {
            foreignKeyName: "evt_pb_prt_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      evt_pb_rec_hist: {
        Row: {
          cnfm_yn: boolean
          created_at: string
          crt_by: string | null
          prt_id: string
          rec_id: string
          rec_sec: number
          rec_type_cd: string
          updated_at: string
        }
        Insert: {
          cnfm_yn?: boolean
          created_at?: string
          crt_by?: string | null
          prt_id: string
          rec_id?: string
          rec_sec: number
          rec_type_cd: string
          updated_at?: string
        }
        Update: {
          cnfm_yn?: boolean
          created_at?: string
          crt_by?: string | null
          prt_id?: string
          rec_id?: string
          rec_sec?: number
          rec_type_cd?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_pb_rec_hist_crt_by_fkey"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "evt_pb_rec_hist_prt_id_fkey"
            columns: ["prt_id"]
            isOneToOne: false
            referencedRelation: "evt_pb_prt_rel"
            referencedColumns: ["prt_id"]
          },
        ]
      }
      evt_pb_sess_plan: {
        Row: {
          created_at: string
          easy_txt: string | null
          evt_id: string
          main_txt: string
          note_txt: string | null
          self_trn_txt: string | null
          sess_no: number
          trn_kind_cd: string
          ttl: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          easy_txt?: string | null
          evt_id: string
          main_txt: string
          note_txt?: string | null
          self_trn_txt?: string | null
          sess_no: number
          trn_kind_cd: string
          ttl: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          easy_txt?: string | null
          evt_id?: string
          main_txt?: string
          note_txt?: string | null
          self_trn_txt?: string | null
          sess_no?: number
          trn_kind_cd?: string
          ttl?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_pb_sess_plan_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
        ]
      }
      evt_team_mst: {
        Row: {
          created_at: string
          desc_txt: string | null
          end_dt: string
          evt_id: string
          evt_nm: string
          evt_type_cd: string
          stt_dt: string
          stts_enm: Database["public"]["Enums"]["evt_stts_enm"]
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          desc_txt?: string | null
          end_dt: string
          evt_id?: string
          evt_nm: string
          evt_type_cd: string
          stt_dt: string
          stts_enm?: Database["public"]["Enums"]["evt_stts_enm"]
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          desc_txt?: string | null
          end_dt?: string
          evt_id?: string
          evt_nm?: string
          evt_type_cd?: string
          stt_dt?: string
          stts_enm?: Database["public"]["Enums"]["evt_stts_enm"]
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_team_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      evt_team_prt_rel: {
        Row: {
          aprv_at: string | null
          aprv_yn: boolean
          created_at: string
          deposit_amt: number
          entry_fee_amt: number
          evt_id: string
          has_singlet_yn: boolean
          init_goal: number
          mem_id: string
          prt_id: string
          singlet_fee_amt: number
          stt_mth: string
          updated_at: string
        }
        Insert: {
          aprv_at?: string | null
          aprv_yn?: boolean
          created_at?: string
          deposit_amt: number
          entry_fee_amt: number
          evt_id: string
          has_singlet_yn?: boolean
          init_goal: number
          mem_id: string
          prt_id?: string
          singlet_fee_amt?: number
          stt_mth: string
          updated_at?: string
        }
        Update: {
          aprv_at?: string | null
          aprv_yn?: boolean
          created_at?: string
          deposit_amt?: number
          entry_fee_amt?: number
          evt_id?: string
          has_singlet_yn?: boolean
          init_goal?: number
          mem_id?: string
          prt_id?: string
          singlet_fee_amt?: number
          stt_mth?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evt_team_prt_rel_evt_id_fkey"
            columns: ["evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
          {
            foreignKeyName: "evt_team_prt_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      fdbk_mst: {
        Row: {
          adm_note_txt: string | null
          cont_txt: string
          crt_at: string
          del_yn: boolean
          fdbk_id: string
          mem_id: string
          rspd_at: string | null
          stts_enm: Database["public"]["Enums"]["fdbk_stts_enm"]
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          adm_note_txt?: string | null
          cont_txt: string
          crt_at?: string
          del_yn?: boolean
          fdbk_id?: string
          mem_id: string
          rspd_at?: string | null
          stts_enm?: Database["public"]["Enums"]["fdbk_stts_enm"]
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          adm_note_txt?: string | null
          cont_txt?: string
          crt_at?: string
          del_yn?: boolean
          fdbk_id?: string
          mem_id?: string
          rspd_at?: string | null
          stts_enm?: Database["public"]["Enums"]["fdbk_stts_enm"]
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fdbk_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fdbk_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_bal_adj_hist: {
        Row: {
          adj_amt: number
          adj_by_mem_id: string
          adj_id: string
          crt_at: string
          del_yn: boolean
          mem_id: string
          rsn_txt: string
          rvt_at: string | null
          rvt_by_mem_id: string | null
          rvt_rsn_txt: string | null
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          adj_amt: number
          adj_by_mem_id: string
          adj_id?: string
          crt_at?: string
          del_yn?: boolean
          mem_id: string
          rsn_txt: string
          rvt_at?: string | null
          rvt_by_mem_id?: string | null
          rvt_rsn_txt?: string | null
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          adj_amt?: number
          adj_by_mem_id?: string
          adj_id?: string
          crt_at?: string
          del_yn?: boolean
          mem_id?: string
          rsn_txt?: string
          rvt_at?: string | null
          rvt_by_mem_id?: string | null
          rvt_rsn_txt?: string | null
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: []
      }
      fee_due_exm_cfg: {
        Row: {
          aply_end_dt: string
          aply_stt_dt: string
          crt_at: string
          del_yn: boolean
          exm_amt: number | null
          exm_cfg_id: string
          exm_tp_enm: Database["public"]["Enums"]["fee_exm_tp_enm"]
          mem_id: string
          reg_by_mem_id: string
          rsn_txt: string
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          aply_end_dt: string
          aply_stt_dt: string
          crt_at?: string
          del_yn?: boolean
          exm_amt?: number | null
          exm_cfg_id?: string
          exm_tp_enm: Database["public"]["Enums"]["fee_exm_tp_enm"]
          mem_id: string
          reg_by_mem_id: string
          rsn_txt: string
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          aply_end_dt?: string
          aply_stt_dt?: string
          crt_at?: string
          del_yn?: boolean
          exm_amt?: number | null
          exm_cfg_id?: string
          exm_tp_enm?: Database["public"]["Enums"]["fee_exm_tp_enm"]
          mem_id?: string
          reg_by_mem_id?: string
          rsn_txt?: string
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_due_exm_cfg__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_due_exm_cfg__reg_mem_mst"
            columns: ["reg_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_due_exm_cfg__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_due_exm_hist: {
        Row: {
          aply_ym: string
          aprv_at: string | null
          aprv_by_mem_id: string | null
          crt_at: string
          del_yn: boolean
          exm_amt: number
          exm_cfg_id: string | null
          exm_hist_id: string
          grant_src_enm: Database["public"]["Enums"]["fee_grant_src_enm"]
          mem_id: string
          rflt_yn: boolean
          rsn_txt: string | null
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          aply_ym: string
          aprv_at?: string | null
          aprv_by_mem_id?: string | null
          crt_at?: string
          del_yn?: boolean
          exm_amt: number
          exm_cfg_id?: string | null
          exm_hist_id?: string
          grant_src_enm: Database["public"]["Enums"]["fee_grant_src_enm"]
          mem_id: string
          rflt_yn?: boolean
          rsn_txt?: string | null
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          aply_ym?: string
          aprv_at?: string | null
          aprv_by_mem_id?: string | null
          crt_at?: string
          del_yn?: boolean
          exm_amt?: number
          exm_cfg_id?: string | null
          exm_hist_id?: string
          grant_src_enm?: Database["public"]["Enums"]["fee_grant_src_enm"]
          mem_id?: string
          rflt_yn?: boolean
          rsn_txt?: string | null
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_due_exm_hist__aprv_mem_mst"
            columns: ["aprv_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_due_exm_hist__exm_cfg"
            columns: ["exm_cfg_id"]
            isOneToOne: false
            referencedRelation: "fee_due_exm_cfg"
            referencedColumns: ["exm_cfg_id"]
          },
          {
            foreignKeyName: "fk_fee_due_exm_hist__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_due_exm_hist__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_due_pay_hist: {
        Row: {
          crt_at: string
          del_yn: boolean
          mem_id: string
          pay_amt: number
          pay_dt: string
          pay_id: string
          pay_st_cd: string
          src_txn_id: string | null
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          mem_id: string
          pay_amt: number
          pay_dt: string
          pay_id?: string
          pay_st_cd: string
          src_txn_id?: string | null
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          mem_id?: string
          pay_amt?: number
          pay_dt?: string
          pay_id?: string
          pay_st_cd?: string
          src_txn_id?: string | null
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_due_pay_hist__fee_txn_hist"
            columns: ["src_txn_id"]
            isOneToOne: false
            referencedRelation: "fee_txn_hist"
            referencedColumns: ["txn_id"]
          },
          {
            foreignKeyName: "fk_fee_due_pay_hist__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_due_pay_hist__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_mem_bal_snap: {
        Row: {
          anchor_yn: boolean
          bal_amt: number
          bal_snap_id: string
          crt_at: string
          del_yn: boolean
          last_calc_at: string
          last_calc_dt: string
          last_ref_exm_hist_id: string | null
          last_ref_pay_id: string | null
          mem_id: string
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          anchor_yn?: boolean
          bal_amt: number
          bal_snap_id?: string
          crt_at?: string
          del_yn?: boolean
          last_calc_at: string
          last_calc_dt: string
          last_ref_exm_hist_id?: string | null
          last_ref_pay_id?: string | null
          mem_id: string
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          anchor_yn?: boolean
          bal_amt?: number
          bal_snap_id?: string
          crt_at?: string
          del_yn?: boolean
          last_calc_at?: string
          last_calc_dt?: string
          last_ref_exm_hist_id?: string | null
          last_ref_pay_id?: string | null
          mem_id?: string
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_mem_bal_snap__exm_hist"
            columns: ["last_ref_exm_hist_id"]
            isOneToOne: false
            referencedRelation: "fee_due_exm_hist"
            referencedColumns: ["exm_hist_id"]
          },
          {
            foreignKeyName: "fk_fee_mem_bal_snap__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_mem_bal_snap__pay"
            columns: ["last_ref_pay_id"]
            isOneToOne: false
            referencedRelation: "fee_due_pay_hist"
            referencedColumns: ["pay_id"]
          },
          {
            foreignKeyName: "fk_fee_mem_bal_snap__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_payer_alias: {
        Row: {
          alias_id: string
          created_by: string | null
          crt_at: string
          del_yn: boolean
          hit_cnt: number
          last_used_at: string | null
          mem_id: string
          raw_name_norm: string
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          alias_id?: string
          created_by?: string | null
          crt_at?: string
          del_yn?: boolean
          hit_cnt?: number
          last_used_at?: string | null
          mem_id: string
          raw_name_norm: string
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          alias_id?: string
          created_by?: string | null
          crt_at?: string
          del_yn?: boolean
          hit_cnt?: number
          last_used_at?: string | null
          mem_id?: string
          raw_name_norm?: string
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_payer_alias__crt_mem_mst"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_payer_alias__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_payer_alias__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_policy_cfg: {
        Row: {
          aply_end_dt: string
          aply_stt_dt: string
          crt_at: string
          del_yn: boolean
          fee_policy_id: string
          monthly_fee_amt: number
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          aply_end_dt: string
          aply_stt_dt: string
          crt_at?: string
          del_yn?: boolean
          fee_policy_id?: string
          monthly_fee_amt: number
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          aply_end_dt?: string
          aply_stt_dt?: string
          crt_at?: string
          del_yn?: boolean
          fee_policy_id?: string
          monthly_fee_amt?: number
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_policy_cfg__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_prj_mst: {
        Row: {
          created_by: string | null
          crt_at: string
          del_yn: boolean
          memo_txt: string | null
          prj_id: string
          prj_nm: string
          st_cd: string
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          created_by?: string | null
          crt_at?: string
          del_yn?: boolean
          memo_txt?: string | null
          prj_id?: string
          prj_nm: string
          st_cd?: string
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          created_by?: string | null
          crt_at?: string
          del_yn?: boolean
          memo_txt?: string | null
          prj_id?: string
          prj_nm?: string
          st_cd?: string
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_prj_mst__crt_mem_mst"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_prj_mst__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_txn_hist: {
        Row: {
          adm_memo_txt: string | null
          cfm_at: string | null
          cfm_by_mem_id: string | null
          crt_at: string
          del_yn: boolean
          fee_item_cd: string | null
          is_cfm_yn: boolean
          match_st_cd: string
          mem_id: string | null
          project_id: string | null
          raw_memo: string | null
          raw_name: string
          split_parent_id: string | null
          split_yn: boolean
          team_id: string
          txn_amt: number
          txn_bal_amt: number | null
          txn_dt: string
          txn_id: string
          txn_io_enm: Database["public"]["Enums"]["fee_txn_io_enm"]
          txn_tm: string | null
          txn_tp_txt: string
          upd_at: string
          upd_id: string
        }
        Insert: {
          adm_memo_txt?: string | null
          cfm_at?: string | null
          cfm_by_mem_id?: string | null
          crt_at?: string
          del_yn?: boolean
          fee_item_cd?: string | null
          is_cfm_yn?: boolean
          match_st_cd: string
          mem_id?: string | null
          project_id?: string | null
          raw_memo?: string | null
          raw_name: string
          split_parent_id?: string | null
          split_yn?: boolean
          team_id: string
          txn_amt: number
          txn_bal_amt?: number | null
          txn_dt: string
          txn_id?: string
          txn_io_enm: Database["public"]["Enums"]["fee_txn_io_enm"]
          txn_tm?: string | null
          txn_tp_txt: string
          upd_at?: string
          upd_id: string
        }
        Update: {
          adm_memo_txt?: string | null
          cfm_at?: string | null
          cfm_by_mem_id?: string | null
          crt_at?: string
          del_yn?: boolean
          fee_item_cd?: string | null
          is_cfm_yn?: boolean
          match_st_cd?: string
          mem_id?: string | null
          project_id?: string | null
          raw_memo?: string | null
          raw_name?: string
          split_parent_id?: string | null
          split_yn?: boolean
          team_id?: string
          txn_amt?: number
          txn_bal_amt?: number | null
          txn_dt?: string
          txn_id?: string
          txn_io_enm?: Database["public"]["Enums"]["fee_txn_io_enm"]
          txn_tm?: string | null
          txn_tp_txt?: string
          upd_at?: string
          upd_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fee_txn_hist_split_parent_id_fkey"
            columns: ["split_parent_id"]
            isOneToOne: false
            referencedRelation: "fee_txn_hist"
            referencedColumns: ["txn_id"]
          },
          {
            foreignKeyName: "fk_fee_txn_hist__cfm_mem_mst"
            columns: ["cfm_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_txn_hist__fee_prj_mst"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "fee_prj_mst"
            referencedColumns: ["prj_id"]
          },
          {
            foreignKeyName: "fk_fee_txn_hist__fee_xlsx_upd_hist"
            columns: ["upd_id"]
            isOneToOne: false
            referencedRelation: "fee_xlsx_upd_hist"
            referencedColumns: ["upd_id"]
          },
          {
            foreignKeyName: "fk_fee_txn_hist__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_txn_hist__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      fee_xlsx_upd_hist: {
        Row: {
          crt_at: string
          del_yn: boolean
          file_hash: string
          file_nm: string
          team_id: string
          upd_at: string
          upd_by_mem_id: string
          upd_id: string
          upd_st_cd: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          file_hash: string
          file_nm: string
          team_id: string
          upd_at?: string
          upd_by_mem_id: string
          upd_id?: string
          upd_st_cd: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          file_hash?: string
          file_nm?: string
          team_id?: string
          upd_at?: string
          upd_by_mem_id?: string
          upd_id?: string
          upd_st_cd?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_fee_xlsx_upd_hist__mem_mst"
            columns: ["upd_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_fee_xlsx_upd_hist__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      gthr_aply_rel: {
        Row: {
          aply_id: string
          aply_memo_txt: string | null
          aply_st_cd: string
          crt_at: string
          gthr_id: string
          mem_id: string
          rvw_at: string | null
          rvw_by: string | null
          rvw_memo_txt: string | null
          upd_at: string
        }
        Insert: {
          aply_id?: string
          aply_memo_txt?: string | null
          aply_st_cd: string
          crt_at?: string
          gthr_id: string
          mem_id: string
          rvw_at?: string | null
          rvw_by?: string | null
          rvw_memo_txt?: string | null
          upd_at?: string
        }
        Update: {
          aply_id?: string
          aply_memo_txt?: string | null
          aply_st_cd?: string
          crt_at?: string
          gthr_id?: string
          mem_id?: string
          rvw_at?: string | null
          rvw_by?: string | null
          rvw_memo_txt?: string | null
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gthr_aply_rel_gthr_id_fkey"
            columns: ["gthr_id"]
            isOneToOne: false
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
          {
            foreignKeyName: "gthr_aply_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "gthr_aply_rel_rvw_by_fkey"
            columns: ["rvw_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      gthr_attd_hist: {
        Row: {
          actor_cd: string
          actor_mem_id: string | null
          evt_at: string
          evt_cd: string
          gthr_id: string
          hist_id: string
          mem_id: string
          noshow_yn: boolean
          reason_txt: string | null
          reg_at: string | null
        }
        Insert: {
          actor_cd: string
          actor_mem_id?: string | null
          evt_at?: string
          evt_cd?: string
          gthr_id: string
          hist_id?: string
          mem_id: string
          noshow_yn?: boolean
          reason_txt?: string | null
          reg_at?: string | null
        }
        Update: {
          actor_cd?: string
          actor_mem_id?: string | null
          evt_at?: string
          evt_cd?: string
          gthr_id?: string
          hist_id?: string
          mem_id?: string
          noshow_yn?: boolean
          reason_txt?: string | null
          reg_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gthr_attd_hist_actor_mem_id_fkey"
            columns: ["actor_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "gthr_attd_hist_gthr_id_fkey"
            columns: ["gthr_id"]
            isOneToOne: false
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
          {
            foreignKeyName: "gthr_attd_hist_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      gthr_attd_rel: {
        Row: {
          attd_id: string
          crt_at: string
          gthr_id: string
          mem_id: string
        }
        Insert: {
          attd_id?: string
          crt_at?: string
          gthr_id: string
          mem_id: string
        }
        Update: {
          attd_id?: string
          crt_at?: string
          gthr_id?: string
          mem_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gthr_attd_rel_gthr_id_fkey"
            columns: ["gthr_id"]
            isOneToOne: false
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
          {
            foreignKeyName: "gthr_attd_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      gthr_mst: {
        Row: {
          aprv_req_yn: boolean
          crt_at: string
          crt_by: string
          del_yn: boolean
          desc_txt: string | null
          end_at: string | null
          exm_evt_id: string | null
          gthr_id: string
          gthr_nm: string
          gthr_type_enm: string
          loc_txt: string | null
          max_prt_cnt: number | null
          req_attd_cnt: number | null
          req_attd_months: number | null
          short_id: string
          sprt_cd: string | null
          stt_at: string
          team_id: string
          upd_at: string
        }
        Insert: {
          aprv_req_yn?: boolean
          crt_at?: string
          crt_by: string
          del_yn?: boolean
          desc_txt?: string | null
          end_at?: string | null
          exm_evt_id?: string | null
          gthr_id?: string
          gthr_nm: string
          gthr_type_enm: string
          loc_txt?: string | null
          max_prt_cnt?: number | null
          req_attd_cnt?: number | null
          req_attd_months?: number | null
          short_id?: string
          sprt_cd?: string | null
          stt_at: string
          team_id: string
          upd_at?: string
        }
        Update: {
          aprv_req_yn?: boolean
          crt_at?: string
          crt_by?: string
          del_yn?: boolean
          desc_txt?: string | null
          end_at?: string | null
          exm_evt_id?: string | null
          gthr_id?: string
          gthr_nm?: string
          gthr_type_enm?: string
          loc_txt?: string | null
          max_prt_cnt?: number | null
          req_attd_cnt?: number | null
          req_attd_months?: number | null
          short_id?: string
          sprt_cd?: string | null
          stt_at?: string
          team_id?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gthr_mst_crt_by_fkey"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "gthr_mst_exm_evt_id_fkey"
            columns: ["exm_evt_id"]
            isOneToOne: false
            referencedRelation: "evt_team_mst"
            referencedColumns: ["evt_id"]
          },
          {
            foreignKeyName: "gthr_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      gthr_wait_rel: {
        Row: {
          crt_at: string
          gthr_id: string
          mem_id: string
          upd_at: string
          wait_at: string
          wait_id: string
          wait_st_cd: string
        }
        Insert: {
          crt_at?: string
          gthr_id: string
          mem_id: string
          upd_at?: string
          wait_at?: string
          wait_id?: string
          wait_st_cd?: string
        }
        Update: {
          crt_at?: string
          gthr_id?: string
          mem_id?: string
          upd_at?: string
          wait_at?: string
          wait_id?: string
          wait_st_cd?: string
        }
        Relationships: [
          {
            foreignKeyName: "gthr_wait_rel_gthr_id_fkey"
            columns: ["gthr_id"]
            isOneToOne: false
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
          {
            foreignKeyName: "gthr_wait_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      kakao_send_hist: {
        Row: {
          crt_at: string
          crt_by: string | null
          err_code: string | null
          err_msg: string | null
          err_name: string | null
          http_status: number | null
          msg_txt: string
          request_id: string | null
          resend_yn: boolean
          retryable: boolean
          room_nm: string
          send_id: string
          src_id: string | null
          src_type: string | null
          status: string
          team_id: string
        }
        Insert: {
          crt_at?: string
          crt_by?: string | null
          err_code?: string | null
          err_msg?: string | null
          err_name?: string | null
          http_status?: number | null
          msg_txt: string
          request_id?: string | null
          resend_yn?: boolean
          retryable?: boolean
          room_nm: string
          send_id?: string
          src_id?: string | null
          src_type?: string | null
          status: string
          team_id: string
        }
        Update: {
          crt_at?: string
          crt_by?: string | null
          err_code?: string | null
          err_msg?: string | null
          err_name?: string | null
          http_status?: number | null
          msg_txt?: string
          request_id?: string | null
          resend_yn?: boolean
          retryable?: boolean
          room_nm?: string
          send_id?: string
          src_id?: string | null
          src_type?: string | null
          status?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kakao_send_hist_crt_by_fkey"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "kakao_send_hist_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      mcp_audit_log: {
        Row: {
          actor_mem_id: string
          audit_id: string
          created_at: string
          params_json: Json | null
          result_summary: string | null
          team_id: string
          tool_nm: string
        }
        Insert: {
          actor_mem_id: string
          audit_id?: string
          created_at?: string
          params_json?: Json | null
          result_summary?: string | null
          team_id: string
          tool_nm: string
        }
        Update: {
          actor_mem_id?: string
          audit_id?: string
          created_at?: string
          params_json?: Json | null
          result_summary?: string | null
          team_id?: string
          tool_nm?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_audit_log_actor_mem_id_fkey"
            columns: ["actor_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      mcp_token_rel: {
        Row: {
          created_at: string
          expires_at: string | null
          label: string | null
          last_used_at: string | null
          mem_id: string
          revoked_at: string | null
          team_id: string
          token_hash: string
          token_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          label?: string | null
          last_used_at?: string | null
          mem_id: string
          revoked_at?: string | null
          team_id: string
          token_hash: string
          token_id?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          label?: string | null
          last_used_at?: string | null
          mem_id?: string
          revoked_at?: string | null
          team_id?: string
          token_hash?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mcp_token_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      mem_mst: {
        Row: {
          avatar_url: string | null
          bank_acct_no: string | null
          bank_nm: string | null
          birth_dt: string | null
          crt_at: string
          del_yn: boolean
          email_addr: string | null
          gdr_enm: Database["public"]["Enums"]["gender"] | null
          mem_id: string
          mem_nm: string
          oauth_google_id: string | null
          oauth_kakao_id: string | null
          phone_no: string | null
          upd_at: string
          vers: number
        }
        Insert: {
          avatar_url?: string | null
          bank_acct_no?: string | null
          bank_nm?: string | null
          birth_dt?: string | null
          crt_at?: string
          del_yn?: boolean
          email_addr?: string | null
          gdr_enm?: Database["public"]["Enums"]["gender"] | null
          mem_id: string
          mem_nm: string
          oauth_google_id?: string | null
          oauth_kakao_id?: string | null
          phone_no?: string | null
          upd_at?: string
          vers?: number
        }
        Update: {
          avatar_url?: string | null
          bank_acct_no?: string | null
          bank_nm?: string | null
          birth_dt?: string | null
          crt_at?: string
          del_yn?: boolean
          email_addr?: string | null
          gdr_enm?: Database["public"]["Enums"]["gender"] | null
          mem_id?: string
          mem_nm?: string
          oauth_google_id?: string | null
          oauth_kakao_id?: string | null
          phone_no?: string | null
          upd_at?: string
          vers?: number
        }
        Relationships: []
      }
      mem_onbd_prf: {
        Row: {
          avg_pace_cd: string | null
          avg_run_dist_km: number | null
          crt_at: string
          mem_id: string
          near_stn_nm: string | null
          run_career_cd: string | null
          start_info_at: string | null
          start_info_src_cd: string | null
          start_info_upd_at: string | null
          start_rec_none_yn: boolean
          upd_at: string
          wkly_dist_cd: string | null
        }
        Insert: {
          avg_pace_cd?: string | null
          avg_run_dist_km?: number | null
          crt_at?: string
          mem_id: string
          near_stn_nm?: string | null
          run_career_cd?: string | null
          start_info_at?: string | null
          start_info_src_cd?: string | null
          start_info_upd_at?: string | null
          start_rec_none_yn?: boolean
          upd_at?: string
          wkly_dist_cd?: string | null
        }
        Update: {
          avg_pace_cd?: string | null
          avg_run_dist_km?: number | null
          crt_at?: string
          mem_id?: string
          near_stn_nm?: string | null
          run_career_cd?: string | null
          start_info_at?: string | null
          start_info_src_cd?: string | null
          start_info_upd_at?: string | null
          start_rec_none_yn?: boolean
          upd_at?: string
          wkly_dist_cd?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_mem_onbd_prf__mem_mst"
            columns: ["mem_id"]
            isOneToOne: true
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      mem_sch_mst: {
        Row: {
          cont_txt: string | null
          crt_at: string
          del_yn: boolean
          end_tm: string | null
          mem_id: string
          mem_sch_id: string
          sch_dt: string
          sch_nm: string
          stt_tm: string | null
          team_id: string
          upd_at: string
        }
        Insert: {
          cont_txt?: string | null
          crt_at?: string
          del_yn?: boolean
          end_tm?: string | null
          mem_id: string
          mem_sch_id?: string
          sch_dt: string
          sch_nm: string
          stt_tm?: string | null
          team_id: string
          upd_at?: string
        }
        Update: {
          cont_txt?: string | null
          crt_at?: string
          del_yn?: boolean
          end_tm?: string | null
          mem_id?: string
          mem_sch_id?: string
          sch_dt?: string
          sch_nm?: string
          stt_tm?: string | null
          team_id?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mem_sch_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "mem_sch_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      mem_ttl_rel: {
        Row: {
          crt_at: string
          del_yn: boolean
          exp_at: string | null
          grnt_at: string
          grnt_by_mem_id: string | null
          grnt_rsn_txt: string | null
          is_prmy_yn: boolean
          mem_ttl_id: string
          team_id: string
          team_mem_id: string
          ttl_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          exp_at?: string | null
          grnt_at?: string
          grnt_by_mem_id?: string | null
          grnt_rsn_txt?: string | null
          is_prmy_yn?: boolean
          mem_ttl_id?: string
          team_id: string
          team_mem_id: string
          ttl_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          exp_at?: string | null
          grnt_at?: string
          grnt_by_mem_id?: string | null
          grnt_rsn_txt?: string | null
          is_prmy_yn?: boolean
          mem_ttl_id?: string
          team_id?: string
          team_mem_id?: string
          ttl_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_mem_ttl_rel__grnt_by"
            columns: ["grnt_by_mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_mem_ttl_rel__team_mem_rel"
            columns: ["team_mem_id"]
            isOneToOne: false
            referencedRelation: "team_mem_rel"
            referencedColumns: ["team_mem_id"]
          },
          {
            foreignKeyName: "fk_mem_ttl_rel__ttl_mst"
            columns: ["team_id", "ttl_id"]
            isOneToOne: false
            referencedRelation: "ttl_mst"
            referencedColumns: ["team_id", "ttl_id"]
          },
        ]
      }
      mem_start_rec_rel: {
        Row: {
          crt_at: string
          dist_cd: string
          mem_id: string
          rec_sec: number
          src_cd: string
          upd_at: string
        }
        Insert: {
          crt_at?: string
          dist_cd: string
          mem_id: string
          rec_sec: number
          src_cd?: string
          upd_at?: string
        }
        Update: {
          crt_at?: string
          dist_cd?: string
          mem_id?: string
          rec_sec?: number
          src_cd?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mem_start_rec_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      mem_utmb_prf: {
        Row: {
          crt_at: string
          del_yn: boolean
          mem_id: string
          rct_race_nm: string | null
          rct_race_rec: string | null
          upd_at: string
          utmb_idx: number
          utmb_prf_id: string
          utmb_prf_url: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          mem_id: string
          rct_race_nm?: string | null
          rct_race_rec?: string | null
          upd_at?: string
          utmb_idx: number
          utmb_prf_id?: string
          utmb_prf_url: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          mem_id?: string
          rct_race_nm?: string | null
          rct_race_rec?: string | null
          upd_at?: string
          utmb_idx?: number
          utmb_prf_id?: string
          utmb_prf_url?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_mem_utmb_prf__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      noti_mst: {
        Row: {
          batch_id: string | null
          crt_at: string | null
          del_yn: boolean | null
          mem_id: string
          noti_cont: string | null
          noti_id: string
          noti_nm: string
          noti_type_enm: string
          read_yn: boolean | null
          ref_id: string | null
          ref_type_enm: string | null
          team_id: string
          vers: number | null
        }
        Insert: {
          batch_id?: string | null
          crt_at?: string | null
          del_yn?: boolean | null
          mem_id: string
          noti_cont?: string | null
          noti_id?: string
          noti_nm: string
          noti_type_enm: string
          read_yn?: boolean | null
          ref_id?: string | null
          ref_type_enm?: string | null
          team_id: string
          vers?: number | null
        }
        Update: {
          batch_id?: string | null
          crt_at?: string | null
          del_yn?: boolean | null
          mem_id?: string
          noti_cont?: string | null
          noti_id?: string
          noti_nm?: string
          noti_type_enm?: string
          read_yn?: boolean | null
          ref_id?: string | null
          ref_type_enm?: string | null
          team_id?: string
          vers?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "noti_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "noti_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      noti_pref_cfg: {
        Row: {
          enabled_yn: boolean | null
          mem_id: string
          noti_type_enm: string
          pref_id: string
          team_id: string
        }
        Insert: {
          enabled_yn?: boolean | null
          mem_id: string
          noti_type_enm: string
          pref_id?: string
          team_id: string
        }
        Update: {
          enabled_yn?: boolean | null
          mem_id?: string
          noti_type_enm?: string
          pref_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "noti_pref_cfg_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "noti_pref_cfg_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      post_mst: {
        Row: {
          act_dt: string | null
          cmnt_txt: string | null
          crt_at: string
          del_yn: boolean
          dst_km: number | null
          mem_id: string
          photo_url: string | null
          post_id: string
          post_type_enm: Database["public"]["Enums"]["post_type_enm"]
          ref_id: string | null
          ref_type_txt: string | null
          sprt_enm: string | null
          src_enm: Database["public"]["Enums"]["post_src_enm"]
          team_id: string
          upd_at: string
        }
        Insert: {
          act_dt?: string | null
          cmnt_txt?: string | null
          crt_at?: string
          del_yn?: boolean
          dst_km?: number | null
          mem_id: string
          photo_url?: string | null
          post_id?: string
          post_type_enm: Database["public"]["Enums"]["post_type_enm"]
          ref_id?: string | null
          ref_type_txt?: string | null
          sprt_enm?: string | null
          src_enm?: Database["public"]["Enums"]["post_src_enm"]
          team_id: string
          upd_at?: string
        }
        Update: {
          act_dt?: string | null
          cmnt_txt?: string | null
          crt_at?: string
          del_yn?: boolean
          dst_km?: number | null
          mem_id?: string
          photo_url?: string | null
          post_id?: string
          post_type_enm?: Database["public"]["Enums"]["post_type_enm"]
          ref_id?: string | null
          ref_type_txt?: string | null
          sprt_enm?: string | null
          src_enm?: Database["public"]["Enums"]["post_src_enm"]
          team_id?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "post_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      pt_txn_hist: {
        Row: {
          actv_type_enm: Database["public"]["Enums"]["pt_actv_type_enm"]
          aply_dt: string
          crt_at: string
          mem_id: string
          pt_amt: number
          pt_txn_id: string
          ref_id: string | null
          ref_type_txt: string | null
          rsn_txt: string | null
          team_id: string
          txn_type_enm: Database["public"]["Enums"]["pt_txn_type_enm"]
        }
        Insert: {
          actv_type_enm: Database["public"]["Enums"]["pt_actv_type_enm"]
          aply_dt: string
          crt_at?: string
          mem_id: string
          pt_amt: number
          pt_txn_id?: string
          ref_id?: string | null
          ref_type_txt?: string | null
          rsn_txt?: string | null
          team_id: string
          txn_type_enm: Database["public"]["Enums"]["pt_txn_type_enm"]
        }
        Update: {
          actv_type_enm?: Database["public"]["Enums"]["pt_actv_type_enm"]
          aply_dt?: string
          crt_at?: string
          mem_id?: string
          pt_amt?: number
          pt_txn_id?: string
          ref_id?: string | null
          ref_type_txt?: string | null
          rsn_txt?: string | null
          team_id?: string
          txn_type_enm?: Database["public"]["Enums"]["pt_txn_type_enm"]
        }
        Relationships: [
          {
            foreignKeyName: "pt_txn_hist_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "pt_txn_hist_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      push_sub_rel: {
        Row: {
          auth: string
          crt_at: string
          endpoint: string
          mem_id: string
          p256dh: string
          sub_id: string
          team_id: string
          user_agent: string | null
        }
        Insert: {
          auth: string
          crt_at?: string
          endpoint: string
          mem_id: string
          p256dh: string
          sub_id?: string
          team_id: string
          user_agent?: string | null
        }
        Update: {
          auth?: string
          crt_at?: string
          endpoint?: string
          mem_id?: string
          p256dh?: string
          sub_id?: string
          team_id?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_sub_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "push_sub_rel_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      rctn_mst: {
        Row: {
          crt_at: string
          entity_id: string
          entity_type: string
          mem_id: string
          rctn_cd: string
          rctn_cnt: number
          rctn_id: string
          team_id: string
        }
        Insert: {
          crt_at?: string
          entity_id: string
          entity_type: string
          mem_id: string
          rctn_cd: string
          rctn_cnt?: number
          rctn_id?: string
          team_id: string
        }
        Update: {
          crt_at?: string
          entity_id?: string
          entity_type?: string
          mem_id?: string
          rctn_cd?: string
          rctn_cnt?: number
          rctn_id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rctn_mst_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "rctn_mst_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      rec_race_hist: {
        Row: {
          bike_time_sec: number | null
          comp_evt_id: string
          comp_id: string
          crt_at: string
          del_yn: boolean
          mem_id: string
          race_dt: string
          race_nm: string
          race_result_id: string
          rec_src_cd: string | null
          rec_time_sec: number
          run_time_sec: number | null
          splits_json: Json | null
          swim_time_sec: number | null
          upd_at: string
          vers: number
        }
        Insert: {
          bike_time_sec?: number | null
          comp_evt_id: string
          comp_id: string
          crt_at?: string
          del_yn?: boolean
          mem_id: string
          race_dt: string
          race_nm: string
          race_result_id?: string
          rec_src_cd?: string | null
          rec_time_sec: number
          run_time_sec?: number | null
          splits_json?: Json | null
          swim_time_sec?: number | null
          upd_at?: string
          vers?: number
        }
        Update: {
          bike_time_sec?: number | null
          comp_evt_id?: string
          comp_id?: string
          crt_at?: string
          del_yn?: boolean
          mem_id?: string
          race_dt?: string
          race_nm?: string
          race_result_id?: string
          rec_src_cd?: string | null
          rec_time_sec?: number
          run_time_sec?: number | null
          splits_json?: Json | null
          swim_time_sec?: number | null
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_rec_race_hist__comp_evt_cfg_pair"
            columns: ["comp_id", "comp_evt_id"]
            isOneToOne: false
            referencedRelation: "comp_evt_cfg"
            referencedColumns: ["comp_id", "comp_evt_id"]
          },
          {
            foreignKeyName: "fk_rec_race_hist__comp_mst"
            columns: ["comp_id"]
            isOneToOne: false
            referencedRelation: "comp_mst"
            referencedColumns: ["comp_id"]
          },
          {
            foreignKeyName: "fk_rec_race_hist__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      sch_post_mst: {
        Row: {
          cont_txt: string | null
          crt_at: string
          crt_by: string
          del_yn: boolean
          evt_end_at: string | null
          evt_stt_at: string
          post_type: string
          sch_nm: string
          sch_post_id: string
          short_id: string | null
          team_id: string
          upd_at: string
          url: string | null
          vers: number
        }
        Insert: {
          cont_txt?: string | null
          crt_at?: string
          crt_by: string
          del_yn?: boolean
          evt_end_at?: string | null
          evt_stt_at: string
          post_type?: string
          sch_nm: string
          sch_post_id?: string
          short_id?: string | null
          team_id: string
          upd_at?: string
          url?: string | null
          vers?: number
        }
        Update: {
          cont_txt?: string | null
          crt_at?: string
          crt_by?: string
          del_yn?: boolean
          evt_end_at?: string | null
          evt_stt_at?: string
          post_type?: string
          sch_nm?: string
          sch_post_id?: string
          short_id?: string | null
          team_id?: string
          upd_at?: string
          url?: string | null
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "sch_post_crt_by_fkey"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "sch_post_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      team_cfg: {
        Row: {
          cfg_cd: string
          cfg_val_json: Json
          crt_at: string
          crt_by: string | null
          del_yn: boolean
          team_cfg_id: string
          team_id: string
          upd_at: string
          upd_by: string | null
          vers: number
        }
        Insert: {
          cfg_cd: string
          cfg_val_json: Json
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          team_cfg_id?: string
          team_id: string
          upd_at?: string
          upd_by?: string | null
          vers?: number
        }
        Update: {
          cfg_cd?: string
          cfg_val_json?: Json
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          team_cfg_id?: string
          team_id?: string
          upd_at?: string
          upd_by?: string | null
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "team_cfg_crt_by_fkey"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "team_cfg_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "team_cfg_upd_by_fkey"
            columns: ["upd_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      team_comp_plan_rel: {
        Row: {
          comp_id: string
          crt_at: string
          del_yn: boolean
          note_txt: string | null
          team_comp_id: string
          team_id: string
          upd_at: string
          vers: number
        }
        Insert: {
          comp_id: string
          crt_at?: string
          del_yn?: boolean
          note_txt?: string | null
          team_comp_id?: string
          team_id: string
          upd_at?: string
          vers?: number
        }
        Update: {
          comp_id?: string
          crt_at?: string
          del_yn?: boolean
          note_txt?: string | null
          team_comp_id?: string
          team_id?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_team_comp_plan_rel__comp_mst"
            columns: ["comp_id"]
            isOneToOne: false
            referencedRelation: "comp_mst"
            referencedColumns: ["comp_id"]
          },
          {
            foreignKeyName: "fk_team_comp_plan_rel__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      team_effect_cfg: {
        Row: {
          effect_cd: string
          rarity_level: number
          team_id: string
          unlock_cond_json: Json | null
          upd_at: string
          upd_by: string | null
          use_yn: boolean
        }
        Insert: {
          effect_cd: string
          rarity_level: number
          team_id: string
          unlock_cond_json?: Json | null
          upd_at?: string
          upd_by?: string | null
          use_yn: boolean
        }
        Update: {
          effect_cd?: string
          rarity_level?: number
          team_id?: string
          unlock_cond_json?: Json | null
          upd_at?: string
          upd_by?: string | null
          use_yn?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "team_effect_cfg_effect_cd_fkey"
            columns: ["effect_cd"]
            isOneToOne: false
            referencedRelation: "effect_mst"
            referencedColumns: ["effect_cd"]
          },
          {
            foreignKeyName: "team_effect_cfg_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "team_effect_cfg_upd_by_fkey"
            columns: ["upd_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
      team_mem_onbd_rel: {
        Row: {
          attd_pldg_at: string | null
          crt_at: string
          join_purp_cds: string[]
          join_purp_txt: string | null
          join_src_cd: string | null
          join_src_txt: string | null
          mem_id: string
          pldg_gthr_id: string | null
          team_id: string
          upd_at: string
        }
        Insert: {
          attd_pldg_at?: string | null
          crt_at?: string
          join_purp_cds?: string[]
          join_purp_txt?: string | null
          join_src_cd?: string | null
          join_src_txt?: string | null
          mem_id: string
          pldg_gthr_id?: string | null
          team_id: string
          upd_at?: string
        }
        Update: {
          attd_pldg_at?: string | null
          crt_at?: string
          join_purp_cds?: string[]
          join_purp_txt?: string | null
          join_src_cd?: string | null
          join_src_txt?: string | null
          mem_id?: string
          pldg_gthr_id?: string | null
          team_id?: string
          upd_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_mem_onbd_rel_mem_id_fkey"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "team_mem_onbd_rel_pldg_gthr_id_fkey"
            columns: ["pldg_gthr_id"]
            isOneToOne: false
            referencedRelation: "gthr_mst"
            referencedColumns: ["gthr_id"]
          },
          {
            foreignKeyName: "team_mem_onbd_rel_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      team_mem_rel: {
        Row: {
          crt_at: string
          del_yn: boolean
          eff_at: string
          inact_rsn_txt: string | null
          intro_txt: string | null
          join_dt: string | null
          leave_dt: string | null
          mem_id: string
          mem_st_cd: string
          selected_badge_effect: string | null
          selected_frame_cd: string | null
          team_id: string
          team_mem_id: string
          team_role_cd: string
          upd_at: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          eff_at?: string
          inact_rsn_txt?: string | null
          intro_txt?: string | null
          join_dt?: string | null
          leave_dt?: string | null
          mem_id: string
          mem_st_cd: string
          selected_badge_effect?: string | null
          selected_frame_cd?: string | null
          team_id: string
          team_mem_id?: string
          team_role_cd: string
          upd_at?: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          eff_at?: string
          inact_rsn_txt?: string | null
          intro_txt?: string | null
          join_dt?: string | null
          leave_dt?: string | null
          mem_id?: string
          mem_st_cd?: string
          selected_badge_effect?: string | null
          selected_frame_cd?: string | null
          team_id?: string
          team_mem_id?: string
          team_role_cd?: string
          upd_at?: string
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_team_mem_rel__mem_mst"
            columns: ["mem_id"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_team_mem_rel__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
        ]
      }
      team_mst: {
        Row: {
          crt_at: string
          del_yn: boolean
          team_cd: string
          team_id: string
          team_nm: string
          upd_at: string
          vers: number
        }
        Insert: {
          crt_at?: string
          del_yn?: boolean
          team_cd: string
          team_id?: string
          team_nm: string
          upd_at?: string
          vers?: number
        }
        Update: {
          crt_at?: string
          del_yn?: boolean
          team_cd?: string
          team_id?: string
          team_nm?: string
          upd_at?: string
          vers?: number
        }
        Relationships: []
      }
      ttl_mst: {
        Row: {
          cond_rule_json: Json | null
          crt_at: string
          crt_by: string | null
          del_yn: boolean
          desc_visibility: string
          eff_stt_dt: string | null
          rarity_level: number
          sort_ord: number
          team_id: string
          ttl_ctgr_cd: string
          ttl_desc: string | null
          ttl_group_cd: number | null
          ttl_id: string
          ttl_kind_enm: Database["public"]["Enums"]["ttl_kind_enm"]
          ttl_nm: string
          upd_at: string
          upd_by: string | null
          use_yn: boolean
          vers: number
        }
        Insert: {
          cond_rule_json?: Json | null
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          desc_visibility?: string
          eff_stt_dt?: string | null
          rarity_level?: number
          sort_ord?: number
          team_id: string
          ttl_ctgr_cd: string
          ttl_desc?: string | null
          ttl_group_cd?: number | null
          ttl_id?: string
          ttl_kind_enm: Database["public"]["Enums"]["ttl_kind_enm"]
          ttl_nm: string
          upd_at?: string
          upd_by?: string | null
          use_yn?: boolean
          vers?: number
        }
        Update: {
          cond_rule_json?: Json | null
          crt_at?: string
          crt_by?: string | null
          del_yn?: boolean
          desc_visibility?: string
          eff_stt_dt?: string | null
          rarity_level?: number
          sort_ord?: number
          team_id?: string
          ttl_ctgr_cd?: string
          ttl_desc?: string | null
          ttl_group_cd?: number | null
          ttl_id?: string
          ttl_kind_enm?: Database["public"]["Enums"]["ttl_kind_enm"]
          ttl_nm?: string
          upd_at?: string
          upd_by?: string | null
          use_yn?: boolean
          vers?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_ttl_mst__crt_by"
            columns: ["crt_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
          {
            foreignKeyName: "fk_ttl_mst__team_mst"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "team_mst"
            referencedColumns: ["team_id"]
          },
          {
            foreignKeyName: "fk_ttl_mst__upd_by"
            columns: ["upd_by"]
            isOneToOne: false
            referencedRelation: "mem_mst"
            referencedColumns: ["mem_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_add_gthr_attendance: {
        Args: {
          p_actor_mem_id: string
          p_gthr_id: string
          p_mem_id: string
          p_team_id: string
        }
        Returns: string
      }
      apply_team_mem_rel_change: {
        Args: { p_changes: Json; p_eff_at?: string; p_team_mem_id: string }
        Returns: undefined
      }
      apply_team_mem_rel_delete: {
        Args: { p_eff_at?: string; p_team_mem_id: string }
        Returns: undefined
      }
      approve_gthr_application: {
        Args: {
          p_actor_mem_id: string
          p_gthr_id: string
          p_mem_id: string
          p_team_id: string
        }
        Returns: string
      }
      backfill_gthr_approvals: {
        Args: { p_actor_mem_id: string; p_gthr_id: string; p_team_id: string }
        Returns: number
      }
      bump_story_rctn: {
        Args: {
          p_delta: number
          p_entity_id: string
          p_entity_type: string
          p_mem_id: string
          p_rctn_cd: string
          p_team_id: string
        }
        Returns: number
      }
      cancel_gthr_application: {
        Args: {
          p_actor_cd: string
          p_actor_mem_id?: string
          p_gthr_id: string
          p_mem_id: string
          p_reason?: string
          p_team_id: string
        }
        Returns: string
      }
      cancel_gthr_attendance: {
        Args: {
          p_actor_cd: string
          p_actor_mem_id?: string
          p_gthr_id: string
          p_mem_id: string
          p_reason?: string
        }
        Returns: Json
      }
      create_noti_for_team:
        | {
            Args: {
              p_noti_cont?: string
              p_noti_nm: string
              p_noti_type_enm: string
              p_ref_id?: string
              p_ref_type_enm?: string
              p_team_id: string
            }
            Returns: undefined
          }
        | {
            Args: {
              p_batch_id?: string
              p_noti_cont?: string
              p_noti_nm: string
              p_noti_type_enm: string
              p_ref_id?: string
              p_ref_type_enm?: string
              p_team_id: string
            }
            Returns: undefined
          }
      generate_nanoid: { Args: { size?: number }; Returns: string }
      get_admin_unpaid_active_count: {
        Args: { p_team_id: string }
        Returns: number
      }
      get_gathering_detail: {
        Args: { p_gthr_id: string; p_team_id: string }
        Returns: Json
      }
      get_member_monthly_activity: {
        Args: { p_mem_id: string; p_team_id: string; p_ym: string }
        Returns: {
          attend_cnt: number
          hosted_cnt: number
          regular_attend_cnt: number
        }[]
      }
      get_public_member_card: {
        Args: { p_mem_id: string; p_team_id: string }
        Returns: Json
      }
      get_public_team_comp_reg_display_counts: {
        Args: { p_comp_id: string; p_team_id: string }
        Returns: {
          cnt: number
          display_key: string
        }[]
      }
      get_public_team_competitions: {
        Args: { p_end?: string; p_start?: string; p_team_id: string }
        Returns: {
          cmnt_count: number
          comp_evt_types: string[]
          comp_id: string
          comp_nm: string
          comp_sprt_cd: string
          crt_by: string
          end_dt: string
          ext_id: string
          loc_nm: string
          reg_count: number
          reg_evt_types: string[]
          short_id: string
          src_url: string
          stt_dt: string
        }[]
      }
      get_public_team_gatherings: {
        Args: {
          p_end?: string
          p_mem_id?: string
          p_start?: string
          p_team_id: string
        }
        Returns: {
          attd_count: number
          cmnt_count: number
          crt_by: string
          crt_by_nm: string
          desc_txt: string
          end_at: string
          gthr_id: string
          gthr_nm: string
          gthr_type_enm: string
          is_attending: boolean
          loc_txt: string
          max_prt_cnt: number
          short_id: string
          sprt_cd: string
          stt_at: string
        }[]
      }
      get_public_team_hyrox_rankings: {
        Args: { p_team_id: string }
        Returns: {
          evt_cd: string
          gdr_enm: Database["public"]["Enums"]["gender"]
          mem_id: string
          mem_nm: string
          race_dt: string
          race_nm: string
          race_result_id: string
          rec_time_sec: number
          splits_json: Json
        }[]
      }
      get_public_team_member_stats: {
        Args: { p_team_id: string }
        Returns: {
          active_count: number
          total_count: number
        }[]
      }
      get_public_team_race_rankings: {
        Args: { p_team_id: string }
        Returns: {
          evt_cd: string
          gdr_enm: Database["public"]["Enums"]["gender"]
          mem_id: string
          mem_nm: string
          race_nm: string
          rec_time_sec: number
        }[]
      }
      get_public_team_recent_records: {
        Args: { p_limit?: number; p_team_id: string }
        Returns: {
          evt_cd: string
          mem_id: string
          mem_nm: string
          race_nm: string
          rec_time_sec: number
          upd_at: string
        }[]
      }
      get_public_team_sch_posts: {
        Args: { p_end?: string; p_start?: string; p_team_id: string }
        Returns: {
          cmnt_count: number
          cont_txt: string
          crt_by: string
          crt_by_nm: string
          evt_end_at: string
          evt_stt_at: string
          post_type: string
          sch_nm: string
          sch_post_id: string
          short_id: string
          url: string
        }[]
      }
      get_public_team_utmb_rankings: {
        Args: { p_team_id: string }
        Returns: {
          mem_id: string
          mem_nm: string
          rct_race_nm: string
          rct_race_rec: string
          utmb_idx: number
          utmb_prf_url: string
        }[]
      }
      get_schedule_paged: {
        Args: {
          p_cursor_date: string
          p_direction: string
          p_mem_id?: string
          p_month_limit?: number
          p_team_id: string
        }
        Returns: {
          cmnt_count: number
          cont_txt: string
          crt_by: string
          crt_by_nm: string
          end_date: string
          evt_end_at: string
          evt_stt_at: string
          item_id: string
          item_nm: string
          item_type: string
          loc_nm: string
          max_prt_cnt: number
          post_type: string
          reg_count: number
          short_id: string
          sprt_cd: string
          start_date: string
          url: string
        }[]
      }
      get_team_ghost_members: {
        Args: { p_seed?: string; p_team_id: string }
        Returns: Json
      }
      get_team_overview: { Args: { p_team_id: string }; Returns: Json }
      get_team_posts: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_post_id?: string
          p_team_id: string
        }
        Returns: Json
      }
      get_team_recent_title_grants: {
        Args: { p_days?: number; p_team_id: string }
        Returns: Json
      }
      get_team_story_feed: {
        Args: { p_mem_id?: string; p_team_id: string }
        Returns: Json
      }
      gthr_open_seat_notice_yn: {
        Args: { p_gthr_id: string; p_team_id: string }
        Returns: boolean
      }
      is_legacy_platform_admin: { Args: never; Returns: boolean }
      join_gthr_or_wait: {
        Args: { p_gthr_id: string; p_mem_id: string; p_team_id: string }
        Returns: string
      }
      kst_day_end_excl: { Args: { d: string }; Returns: string }
      kst_day_start: { Args: { d: string }; Returns: string }
      mem_mst_mem_ids_by_norm_phone: {
        Args: { p_input: string }
        Returns: string[]
      }
      migration_v2_map_evt_cd: { Args: { p_raw: string }; Returns: string }
      migration_v2_map_mem_st_cd: {
        Args: { p_status: Database["public"]["Enums"]["member_status"] }
        Returns: string
      }
      migration_v2_norm_email: { Args: { p_input: string }; Returns: string }
      migration_v2_norm_phone: { Args: { p_input: string }; Returns: string }
      promote_gthr_waitlist: {
        Args: { p_gthr_id: string; p_team_id: string }
        Returns: string[]
      }
      promote_gthr_waitlist_notice: {
        Args: { p_gthr_id: string; p_team_id: string }
        Returns: Json
      }
      pt_earn: {
        Args: {
          p_actv: Database["public"]["Enums"]["pt_actv_type_enm"]
          p_aply_dt: string
          p_mem_id: string
          p_ref_id: string
          p_ref_type: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_earn_mlg_record: {
        Args: {
          p_aply_dt: string
          p_mem_id: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_earn_post_record: {
        Args: {
          p_aply_dt: string
          p_mem_id: string
          p_post_id: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_gthr_actv_type: {
        Args: { p_gthr_type_enm: string }
        Returns: Database["public"]["Enums"]["pt_actv_type_enm"]
      }
      pt_intro_dt: { Args: never; Returns: string }
      pt_net_by_ref:
        | {
            Args: {
              p_actv: Database["public"]["Enums"]["pt_actv_type_enm"]
              p_mem_id: string
              p_ref_id: string
            }
            Returns: number
          }
        | {
            Args: {
              p_actv: Database["public"]["Enums"]["pt_actv_type_enm"]
              p_mem_id: string
              p_ref_id: string
              p_team_id: string
            }
            Returns: number
          }
      pt_net_mlg_record: {
        Args: { p_aply_dt: string; p_mem_id: string; p_team_id: string }
        Returns: number
      }
      pt_net_post_record: { Args: { p_post_id: string }; Returns: number }
      pt_post_record_amt: {
        Args: { p_src: Database["public"]["Enums"]["post_src_enm"] }
        Returns: number
      }
      pt_post_record_amt_for: {
        Args: {
          p_aply_dt: string
          p_mem_id: string
          p_src: Database["public"]["Enums"]["post_src_enm"]
          p_team_id: string
        }
        Returns: number
      }
      pt_post_record_mlg_auto_cnt: {
        Args: { p_aply_dt: string; p_mem_id: string; p_team_id: string }
        Returns: number
      }
      pt_revoke: {
        Args: {
          p_actv: Database["public"]["Enums"]["pt_actv_type_enm"]
          p_aply_dt: string
          p_mem_id: string
          p_ref_id: string
          p_ref_type: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_revoke_mlg_record: {
        Args: {
          p_aply_dt: string
          p_mem_id: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_revoke_post_record: {
        Args: {
          p_aply_dt: string
          p_mem_id: string
          p_post_id: string
          p_rsn_txt: string
          p_team_id: string
        }
        Returns: undefined
      }
      pt_rule_amt: {
        Args: { p_actv: Database["public"]["Enums"]["pt_actv_type_enm"] }
        Returns: number
      }
      recalc_member_balance: {
        Args: {
          p_base_bal: number
          p_last_calc_at: string
          p_last_ref_pay_id?: string
          p_mem_id: string
          p_now: string
          p_team_id: string
          p_total_charged: number
          p_total_paid: number
        }
        Returns: number
      }
      recheck_mlg_goal: { Args: { p_goal_id: string }; Returns: undefined }
      rls_is_team_admin: { Args: { p_team_id: string }; Returns: boolean }
      rls_is_team_comp_admin: {
        Args: { p_team_comp_id: string }
        Returns: boolean
      }
      rls_is_team_comp_member: {
        Args: { p_team_comp_id: string }
        Returns: boolean
      }
      rls_is_team_member: { Args: { p_team_id: string }; Returns: boolean }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      v2_rls_auth_in_team: { Args: { p_team_id: string }; Returns: boolean }
      v2_rls_auth_shares_team_with_mem: {
        Args: { p_peer_mem_id: string }
        Returns: boolean
      }
      v2_rls_auth_team_owner_or_admin: {
        Args: { p_team_id: string }
        Returns: boolean
      }
      v2_rls_resolve_mem_id: { Args: never; Returns: string }
    }
    Enums: {
      evt_mlg_sprt_enm: "RUNNING" | "TRAIL" | "CYCLING" | "SWIMMING"
      evt_stts_enm: "READY" | "ACTIVE" | "CLOSED"
      fdbk_stts_enm: "open" | "in_review" | "resolved" | "closed"
      fee_exm_tp_enm: "full" | "part"
      fee_grant_src_enm: "manual" | "rule_attd" | "rule_attd_quest"
      fee_txn_io_enm: "deposit" | "withdrawal"
      gender: "male" | "female"
      member_status: "active" | "inactive" | "banned" | "pending"
      participation_role: "participant" | "cheering" | "volunteer"
      post_src_enm: "manual" | "mlg_auto"
      post_type_enm: "record_flex"
      pt_actv_type_enm:
        | "regular_attend"
        | "gthr_attend"
        | "evt_attend"
        | "gthr_host"
        | "comp_join"
        | "comp_record"
        | "mlg_record"
        | "mlg_goal"
        | "sch_post"
        | "manual"
        | "post_record"
      pt_txn_type_enm: "earn" | "revoke" | "spend" | "manual_adj"
      ttl_kind_enm: "auto" | "awarded"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      evt_mlg_sprt_enm: ["RUNNING", "TRAIL", "CYCLING", "SWIMMING"],
      evt_stts_enm: ["READY", "ACTIVE", "CLOSED"],
      fdbk_stts_enm: ["open", "in_review", "resolved", "closed"],
      fee_exm_tp_enm: ["full", "part"],
      fee_grant_src_enm: ["manual", "rule_attd", "rule_attd_quest"],
      fee_txn_io_enm: ["deposit", "withdrawal"],
      gender: ["male", "female"],
      member_status: ["active", "inactive", "banned", "pending"],
      participation_role: ["participant", "cheering", "volunteer"],
      post_src_enm: ["manual", "mlg_auto"],
      post_type_enm: ["record_flex"],
      pt_actv_type_enm: [
        "regular_attend",
        "gthr_attend",
        "evt_attend",
        "gthr_host",
        "comp_join",
        "comp_record",
        "mlg_record",
        "mlg_goal",
        "sch_post",
        "manual",
        "post_record",
      ],
      pt_txn_type_enm: ["earn", "revoke", "spend", "manual_adj"],
      ttl_kind_enm: ["auto", "awarded"],
    },
  },
} as const
