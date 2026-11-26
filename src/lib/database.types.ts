export type ProfileRole = "owner" | "customer";
export type AppointmentStatus = "confirmed" | "cancelled" | "completed";
export type BookedBy = "customer" | "owner";
/** The two halves of the business. */
export type ServiceLine = "beauty" | "tailoring";
/**
 * How an alteration is handled: worked on during the appointment while the customer waits, or
 * handed over in a short slot and collected once it's finished. Beauty work is always the former.
 */
export type Fulfilment = "appointment" | "dropoff";
/** Whether the customer was sent a confirmation. Null for bookings the owner made herself. */
export type ConfirmationStatus = "sent" | "failed" | "unavailable";
export type NotificationAudience = "owner" | "customer";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: ProfileRole;
          full_name: string;
          phone: string | null;
          email: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          role?: ProfileRole;
          full_name?: string;
          phone?: string | null;
          email?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      services: {
        Row: {
          id: string;
          name: string;
          category: string;
          price: number;
          duration_minutes: number;
          buffer_minutes: number;
          service_line: ServiceLine;
          dropoff_minutes: number | null;
          description: string | null;
          name_da: string | null;
          description_da: string | null;
          category_da: string | null;
          active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          price: number;
          duration_minutes: number;
          buffer_minutes?: number;
          service_line?: ServiceLine;
          dropoff_minutes?: number | null;
          description?: string | null;
          name_da?: string | null;
          description_da?: string | null;
          category_da?: string | null;
          active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["services"]["Insert"]>;
        Relationships: [];
      };
      nail_designs: {
        Row: {
          id: string;
          name: string;
          name_da: string | null;
          category: string;
          category_da: string | null;
          description: string | null;
          description_da: string | null;
          image_path: string;
          colour_hex: string | null;
          service_id: string | null;
          active: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          name_da?: string | null;
          category: string;
          category_da?: string | null;
          description?: string | null;
          description_da?: string | null;
          image_path: string;
          colour_hex?: string | null;
          service_id?: string | null;
          active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["nail_designs"]["Insert"]>;
        Relationships: [];
      };
      business_hours: {
        Row: {
          id: string;
          day_of_week: number;
          open_time: string | null;
          close_time: string | null;
          is_closed: boolean;
        };
        Insert: {
          id?: string;
          day_of_week: number;
          open_time?: string | null;
          close_time?: string | null;
          is_closed?: boolean;
        };
        Update: Partial<Database["public"]["Tables"]["business_hours"]["Insert"]>;
        Relationships: [];
      };
      availability_blocks: {
        Row: {
          id: string;
          start_at: string;
          end_at: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          start_at: string;
          end_at: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["availability_blocks"]["Insert"]>;
        Relationships: [];
      };
      appointments: {
        Row: {
          id: string;
          customer_id: string | null;
          guest_name: string;
          guest_phone: string;
          guest_email: string | null;
          start_at: string;
          end_at: string;
          duration_minutes: number;
          buffer_minutes: number;
          total_price: number;
          reference: string | null;
          status: AppointmentStatus;
          booked_by: BookedBy;
          fulfilment: Fulfilment;
          ready_by: string | null;
          reminder_sent_at: string | null;
          confirmation_status: ConfirmationStatus | null;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          customer_id?: string | null;
          guest_name: string;
          guest_phone: string;
          guest_email?: string | null;
          start_at: string;
          end_at?: string;
          fulfilment?: Fulfilment;
          ready_by?: string | null;
          reminder_sent_at?: string | null;
          confirmation_status?: ConfirmationStatus | null;
          duration_minutes?: number;
          buffer_minutes?: number;
          total_price?: number;
          reference?: string | null;
          status?: AppointmentStatus;
          booked_by?: BookedBy;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["appointments"]["Insert"]>;
        Relationships: [];
      };
      appointment_services: {
        Row: {
          appointment_id: string;
          service_id: string;
        };
        Insert: {
          appointment_id: string;
          service_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["appointment_services"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "appointment_services_appointment_id_fkey";
            columns: ["appointment_id"];
            isOneToOne: false;
            referencedRelation: "appointments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "appointment_services_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "services";
            referencedColumns: ["id"];
          },
        ];
      };
      testimonials: {
        Row: {
          id: string;
          author_name: string;
          quote: string;
          rating: number | null;
          is_published: boolean;
          sort_order: number;
          /** "owner" when added in admin, "website" when a client sent it from the home page. */
          source: "owner" | "website";
          created_at: string;
        };
        Insert: {
          id?: string;
          author_name: string;
          quote: string;
          rating?: number | null;
          is_published?: boolean;
          sort_order?: number;
          source?: "owner" | "website";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["testimonials"]["Insert"]>;
        Relationships: [];
      };
      recurring_time_off: {
        Row: {
          id: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          day_of_week: number;
          start_time: string;
          end_time: string;
          reason?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["recurring_time_off"]["Insert"]>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          profile_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          audience: NotificationAudience;
          customer_id: string | null;
          type: string;
          message: string;
          appointment_id: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          audience: NotificationAudience;
          customer_id?: string | null;
          type: string;
          message: string;
          appointment_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      assistant_chunks: {
        Row: {
          id: string;
          kind: string;
          title: string;
          url: string;
          content: string;
          content_hash: string;
          /** pgvector sends this back as text, "[0.01,-0.02,...]". */
          embedding: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          kind: string;
          title: string;
          url: string;
          content: string;
          content_hash: string;
          embedding: number[] | string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["assistant_chunks"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      busy_intervals: {
        Args: {
          p_from: string;
          p_to: string;
          p_exclude_appointment?: string | null;
        };
        Returns: { busy_start: string; busy_end: string }[];
      };
      create_booking: {
        Args: {
          p_service_ids: string[];
          p_start_at: string;
          p_guest_name: string;
          p_guest_phone: string;
          p_guest_email?: string | null;
          p_notes?: string | null;
          p_booked_by?: BookedBy;
          p_fulfilment?: Fulfilment;
        };
        Returns: { appointment_id: string; reference: string }[];
      };
      find_booking: {
        Args: { p_reference: string; p_phone: string };
        Returns: {
          reference: string;
          guest_name: string;
          start_at: string;
          duration_minutes: number;
          total_price: number;
          status: AppointmentStatus;
          services: string | null;
        }[];
      };
      cancel_booking: {
        Args: { p_reference: string; p_phone: string };
        Returns: boolean;
      };
      anonymise_old_appointments: {
        Args: { p_months?: number };
        Returns: number;
      };
      record_confirmation_status: {
        Args: { p_appointment_id: string; p_reference: string; p_status: ConfirmationStatus };
        Returns: undefined;
      };
      cancel_own_appointment: {
        Args: { p_appointment_id: string };
        Returns: undefined;
      };
      mark_ready_for_collection: {
        Args: { p_appointment_id: string; p_ready_by: string };
        Returns: undefined;
      };
      match_assistant_chunks: {
        Args: {
          p_query_embedding: number[] | string;
          p_query_text: string;
          p_match_count?: number;
        };
        Returns: {
          id: string;
          kind: string;
          title: string;
          url: string;
          content: string;
          similarity: number;
          score: number;
        }[];
      };
      claim_assistant_turn: {
        Args: { p_client_hash: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Service = Database["public"]["Tables"]["services"]["Row"];
export type BusinessHour = Database["public"]["Tables"]["business_hours"]["Row"];
export type AvailabilityBlock = Database["public"]["Tables"]["availability_blocks"]["Row"];
export type Appointment = Database["public"]["Tables"]["appointments"]["Row"];
export type AppointmentNotification = Database["public"]["Tables"]["notifications"]["Row"];
export type Testimonial = Database["public"]["Tables"]["testimonials"]["Row"];
export type NailDesign = Database["public"]["Tables"]["nail_designs"]["Row"];

/** Shape returned by `select("*, appointment_services(service:services(*))")`. */
export type AppointmentWithServices = Appointment & {
  appointment_services: { service: Service }[];
};

export function appointmentServices(appointment: AppointmentWithServices): Service[] {
  return (appointment.appointment_services ?? []).map((row) => row.service).filter(Boolean);
}

export function appointmentServiceNames(appointment: AppointmentWithServices): string {
  return appointmentServices(appointment)
    .map((service) => service.name)
    .join(", ");
}
