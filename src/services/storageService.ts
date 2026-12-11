import { supabase } from '@/lib/supabase';

const MAX_PDF_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

function sanitizeFileName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').slice(0, 80);
}

export async function uploadNotificationPdf(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  if (file.type !== 'application/pdf') {
    throw new Error('Only PDF files are allowed for official notifications.');
  }
  if (file.size > MAX_PDF_BYTES) {
    throw new Error('PDF file size must be 15 MB or smaller.');
  }

  const filePath = `${new Date().getFullYear()}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from('job-notifications')
    .upload(filePath, file, { contentType: 'application/pdf', upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('job-notifications').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function uploadJobThumbnail(file: File): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Only JPG, PNG, WebP, or AVIF images are allowed.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Thumbnail image size must be 5 MB or smaller.');
  }

  const filePath = `${new Date().getFullYear()}/${Date.now()}-${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage
    .from('job-thumbnails')
    .upload(filePath, file, { contentType: file.type, upsert: false });

  if (error) throw new Error(error.message);

  const { data } = supabase.storage.from('job-thumbnails').getPublicUrl(filePath);
  return data.publicUrl;
}
