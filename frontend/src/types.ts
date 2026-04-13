export type CompetitionStatus = 'draft' | 'published';

export interface Competition {
  id: string;
  title: string;
  short_description: string;
  full_description: string;
  cover_image_url: string | null;
  gallery_image_urls: string[];
  /** Decimal string from the API, e.g. "9.99" */
  ticket_price: string;
  total_tickets: number;
  tickets_sold: number;
  start_date: string;
  end_date: string;
  status: CompetitionStatus;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface CompetitionCreate {
  title: string;
  short_description: string;
  full_description: string;
  cover_image_url?: string | null;
  gallery_image_urls?: string[];
  ticket_price: number;
  total_tickets: number;
  start_date: string;
  end_date: string;
  status?: CompetitionStatus;
}

export interface CompetitionUpdate {
  title?: string;
  short_description?: string;
  full_description?: string;
  cover_image_url?: string | null;
  gallery_image_urls?: string[];
  ticket_price?: number;
  total_tickets?: number;
  start_date?: string;
  end_date?: string;
  status?: CompetitionStatus;
}

export interface Entry {
  id: string;
  competition_id: string;
  user_name: string;
  user_email: string;
  ticket_number: number;
  purchased_at: string;
}

export interface EntryCreate {
  user_name: string;
  user_email: string;
}

export interface Winner {
  id: string;
  competition_id: string;
  entry_id: string;
  winning_ticket_number: number;
  announced_at: string;
  entry: Entry;
}

export interface ImageUploadResponse {
  url: string;
  filename: string;
}
