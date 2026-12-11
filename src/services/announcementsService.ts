import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { announcementFormSchema } from '@/lib/validation';
import type { Announcement, AnnouncementType } from '@/types/database';

export interface AnnouncementInput {
  title: string;
  message: string;
  announcement_type: AnnouncementType;
  link_url: string;
  is_active: boolean;
  priority: number;
  expires_at: string;
}

export async function fetchActiveAnnouncements(): Promise<Announcement[]> {
  if (!isSupabaseConfigured || !supabase) return [];

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .eq('is_active', true)
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) return [];
  return (data ?? []) as Announcement[];
}

export async function fetchAdminAnnouncements(): Promise<Announcement[]> {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('announcements')
    .select('*')
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as Announcement[];
}

export async function createAnnouncement(input: AnnouncementInput): Promise<Announcement> {
  if (!supabase) throw new Error('Supabase is not configured');
  const parsed = announcementFormSchema.parse(input);
  const { data, error } = await supabase
    .from('announcements')
    .insert({
      title: parsed.title,
      message: parsed.message,
      announcement_type: parsed.announcement_type,
      link_url: parsed.link_url || null,
      is_active: parsed.is_active,
      priority: parsed.priority,
      expires_at: parsed.expires_at ? new Date(parsed.expires_at).toISOString() : null,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function updateAnnouncement(id: string, input: AnnouncementInput): Promise<Announcement> {
  if (!supabase) throw new Error('Supabase is not configured');
  const parsed = announcementFormSchema.parse(input);
  const { data, error } = await supabase
    .from('announcements')
    .update({
      title: parsed.title,
      message: parsed.message,
      announcement_type: parsed.announcement_type,
      link_url: parsed.link_url || null,
      is_active: parsed.is_active,
      priority: parsed.priority,
      expires_at: parsed.expires_at ? new Date(parsed.expires_at).toISOString() : null,
    })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function toggleAnnouncementActive(id: string, isActive: boolean): Promise<Announcement> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('announcements')
    .update({ is_active: isActive })
    .eq('id', id)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Announcement;
}

export async function deleteAnnouncement(id: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { error } = await supabase.from('announcements').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
