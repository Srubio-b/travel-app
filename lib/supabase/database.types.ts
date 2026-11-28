export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      bookings: {
        Row: {
          amount_paid_cop: number;
          booking_code: string;
          client_document: string | null;
          client_email: string;
          client_name: string;
          client_phone: string;
          created_at: string;
          created_by: string | null;
          deleted_at: string | null;
          departure_id: string | null;
          deposit_cop: number;
          id: string;
          internal_notes: string | null;
          package_id: string;
          status: string;
          total_cop: number;
          travel_date: string | null;
          travelers_count: number;
          updated_at: string;
          user_id: string | null;
        };
        Insert: {
          amount_paid_cop?: number;
          booking_code: string;
          client_document?: string | null;
          client_email: string;
          client_name: string;
          client_phone: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          departure_id?: string | null;
          deposit_cop: number;
          id?: string;
          internal_notes?: string | null;
          package_id: string;
          status?: string;
          total_cop: number;
          travel_date?: string | null;
          travelers_count?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Update: {
          amount_paid_cop?: number;
          booking_code?: string;
          client_document?: string | null;
          client_email?: string;
          client_name?: string;
          client_phone?: string;
          created_at?: string;
          created_by?: string | null;
          deleted_at?: string | null;
          departure_id?: string | null;
          deposit_cop?: number;
          id?: string;
          internal_notes?: string | null;
          package_id?: string;
          status?: string;
          total_cop?: number;
          travel_date?: string | null;
          travelers_count?: number;
          updated_at?: string;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "bookings_departure_id_fkey";
            columns: ["departure_id"];
            isOneToOne: false;
            referencedRelation: "package_departures";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bookings_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      client_trips: {
        Row: {
          booking_date: string;
          client_id: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          notes: string | null;
          package_id: string;
          status: string;
          trip_end: string | null;
          trip_start: string;
          updated_at: string;
        };
        Insert: {
          booking_date: string;
          client_id: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          notes?: string | null;
          package_id: string;
          status?: string;
          trip_end?: string | null;
          trip_start: string;
          updated_at?: string;
        };
        Update: {
          booking_date?: string;
          client_id?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          notes?: string | null;
          package_id?: string;
          status?: string;
          trip_end?: string | null;
          trip_start?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "client_trips_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "client_trips_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      destinations: {
        Row: {
          country: string;
          created_at: string;
          deleted_at: string | null;
          description: string | null;
          hero_image_url: string | null;
          id: string;
          image_url: string | null;
          is_active: boolean;
          meta_description: string | null;
          meta_title: string | null;
          name: string;
          region: string | null;
          slug: string;
          updated_at: string;
          video_url: string | null;
        };
        Insert: {
          country: string;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          hero_image_url?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          name: string;
          region?: string | null;
          slug: string;
          updated_at?: string;
          video_url?: string | null;
        };
        Update: {
          country?: string;
          created_at?: string;
          deleted_at?: string | null;
          description?: string | null;
          hero_image_url?: string | null;
          id?: string;
          image_url?: string | null;
          is_active?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          name?: string;
          region?: string | null;
          slug?: string;
          updated_at?: string;
          video_url?: string | null;
        };
        Relationships: [];
      };
      package_departures: {
        Row: {
          booked_seats: number;
          created_at: string;
          departure_date: string;
          id: string;
          notes: string | null;
          package_id: string;
          price_override_cop: number | null;
          return_date: string | null;
          status: string;
          total_seats: number;
          updated_at: string;
        };
        Insert: {
          booked_seats?: number;
          created_at?: string;
          departure_date: string;
          id?: string;
          notes?: string | null;
          package_id: string;
          price_override_cop?: number | null;
          return_date?: string | null;
          status?: string;
          total_seats: number;
          updated_at?: string;
        };
        Update: {
          booked_seats?: number;
          created_at?: string;
          departure_date?: string;
          id?: string;
          notes?: string | null;
          package_id?: string;
          price_override_cop?: number | null;
          return_date?: string | null;
          status?: string;
          total_seats?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "package_departures_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      package_destinations: {
        Row: {
          destination_id: string;
          display_order: number;
          package_id: string;
        };
        Insert: {
          destination_id: string;
          display_order?: number;
          package_id: string;
        };
        Update: {
          destination_id?: string;
          display_order?: number;
          package_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "package_destinations_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "package_destinations_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      package_images: {
        Row: {
          alt_text: string | null;
          created_at: string;
          display_order: number;
          id: string;
          is_primary: boolean;
          package_id: string;
          url: string;
        };
        Insert: {
          alt_text?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          is_primary?: boolean;
          package_id: string;
          url: string;
        };
        Update: {
          alt_text?: string | null;
          created_at?: string;
          display_order?: number;
          id?: string;
          is_primary?: boolean;
          package_id?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "package_images_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount_cop: number;
          booking_id: string;
          created_at: string;
          currency: string;
          id: string;
          kind: string;
          paid_at: string | null;
          provider: string;
          provider_reference: string;
          provider_transaction_id: string | null;
          raw_webhook_payload: Json | null;
          status: string;
        };
        Insert: {
          amount_cop: number;
          booking_id: string;
          created_at?: string;
          currency?: string;
          id?: string;
          kind: string;
          paid_at?: string | null;
          provider?: string;
          provider_reference: string;
          provider_transaction_id?: string | null;
          raw_webhook_payload?: Json | null;
          status?: string;
        };
        Update: {
          amount_cop?: number;
          booking_id?: string;
          created_at?: string;
          currency?: string;
          id?: string;
          kind?: string;
          paid_at?: string | null;
          provider?: string;
          provider_reference?: string;
          provider_transaction_id?: string | null;
          raw_webhook_payload?: Json | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_booking_id_fkey";
            columns: ["booking_id"];
            isOneToOne: false;
            referencedRelation: "bookings";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          deleted_at: string | null;
          email: string;
          full_name: string;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          email: string;
          full_name: string;
          id: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          email?: string;
          full_name?: string;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      providers: {
        Row: {
          commission_pct: number | null;
          contact_email: string | null;
          contact_name: string | null;
          contact_phone: string | null;
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_active: boolean;
          name: string;
          notes: string | null;
          updated_at: string;
          website_url: string | null;
        };
        Insert: {
          commission_pct?: number | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          name: string;
          notes?: string | null;
          updated_at?: string;
          website_url?: string | null;
        };
        Update: {
          commission_pct?: number | null;
          contact_email?: string | null;
          contact_name?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          name?: string;
          notes?: string | null;
          updated_at?: string;
          website_url?: string | null;
        };
        Relationships: [];
      };
      referral_codes: {
        Row: {
          client_id: string;
          code: string;
          created_at: string;
          deleted_at: string | null;
          id: string;
          is_active: boolean;
          max_uses: number | null;
          used_count: number;
        };
        Insert: {
          client_id: string;
          code: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_uses?: number | null;
          used_count?: number;
        };
        Update: {
          client_id?: string;
          code?: string;
          created_at?: string;
          deleted_at?: string | null;
          id?: string;
          is_active?: boolean;
          max_uses?: number | null;
          used_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: "referral_codes_client_id_fkey";
            columns: ["client_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      roles: {
        Row: {
          description: string | null;
          id: number;
          name: string;
        };
        Insert: {
          description?: string | null;
          id: number;
          name: string;
        };
        Update: {
          description?: string | null;
          id?: number;
          name?: string;
        };
        Relationships: [];
      };
      travel_guides: {
        Row: {
          content: string;
          cover_image_url: string | null;
          created_at: string;
          deleted_at: string | null;
          destination_id: string | null;
          excerpt: string;
          id: string;
          is_active: boolean;
          meta_description: string | null;
          meta_title: string | null;
          published_at: string | null;
          reading_time_min: number;
          slug: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          content: string;
          cover_image_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          destination_id?: string | null;
          excerpt: string;
          id?: string;
          is_active?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          published_at?: string | null;
          reading_time_min?: number;
          slug: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          content?: string;
          cover_image_url?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          destination_id?: string | null;
          excerpt?: string;
          id?: string;
          is_active?: boolean;
          meta_description?: string | null;
          meta_title?: string | null;
          published_at?: string | null;
          reading_time_min?: number;
          slug?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "travel_guides_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
        ];
      };
      travel_packages: {
        Row: {
          created_at: string;
          deleted_at: string | null;
          departure_city: string | null;
          description: string;
          duration_days: number;
          id: string;
          includes_flights: boolean;
          is_active: boolean;
          is_national: boolean;
          itinerary: Json;
          meta_description: string | null;
          meta_title: string | null;
          min_travelers: number;
          price: number;
          provider_id: string | null;
          published_at: string | null;
          season_label: string | null;
          slug: string;
          tags: string[];
          title: string;
          updated_at: string;
          valid_from: string | null;
          valid_until: string | null;
          video_url: string | null;
          what_excludes: string | null;
          what_includes: string | null;
        };
        Insert: {
          created_at?: string;
          deleted_at?: string | null;
          departure_city?: string | null;
          description: string;
          duration_days: number;
          id?: string;
          includes_flights?: boolean;
          is_active?: boolean;
          is_national: boolean;
          itinerary?: Json;
          meta_description?: string | null;
          meta_title?: string | null;
          min_travelers?: number;
          price: number;
          provider_id?: string | null;
          published_at?: string | null;
          season_label?: string | null;
          slug: string;
          tags?: string[];
          title: string;
          updated_at?: string;
          valid_from?: string | null;
          valid_until?: string | null;
          video_url?: string | null;
          what_excludes?: string | null;
          what_includes?: string | null;
        };
        Update: {
          created_at?: string;
          deleted_at?: string | null;
          departure_city?: string | null;
          description?: string;
          duration_days?: number;
          id?: string;
          includes_flights?: boolean;
          is_active?: boolean;
          is_national?: boolean;
          itinerary?: Json;
          meta_description?: string | null;
          meta_title?: string | null;
          min_travelers?: number;
          price?: number;
          provider_id?: string | null;
          published_at?: string | null;
          season_label?: string | null;
          slug?: string;
          tags?: string[];
          title?: string;
          updated_at?: string;
          valid_from?: string | null;
          valid_until?: string | null;
          video_url?: string | null;
          what_excludes?: string | null;
          what_includes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "travel_packages_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "providers";
            referencedColumns: ["id"];
          },
        ];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          role_id: number;
          user_id: string;
        };
        Insert: {
          assigned_at?: string;
          role_id: number;
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          role_id?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_roles_role_id_fkey";
            columns: ["role_id"];
            isOneToOne: false;
            referencedRelation: "roles";
            referencedColumns: ["id"];
          },
        ];
      };
      whatsapp_events: {
        Row: {
          created_at: string;
          destination_slug: string | null;
          event_type: string;
          id: string;
          locale: string;
          package_id: string | null;
          package_slug: string | null;
          page_path: string | null;
          source: string;
        };
        Insert: {
          created_at?: string;
          destination_slug?: string | null;
          event_type?: string;
          id?: string;
          locale?: string;
          package_id?: string | null;
          package_slug?: string | null;
          page_path?: string | null;
          source: string;
        };
        Update: {
          created_at?: string;
          destination_slug?: string | null;
          event_type?: string;
          id?: string;
          locale?: string;
          package_id?: string | null;
          package_slug?: string | null;
          page_path?: string | null;
          source?: string;
        };
        Relationships: [
          {
            foreignKeyName: "whatsapp_events_package_id_fkey";
            columns: ["package_id"];
            isOneToOne: false;
            referencedRelation: "travel_packages";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      reserve_departure_seats: {
        Args: {
          p_departure_id: string;
          p_seats: number;
        };
        Returns: boolean;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
