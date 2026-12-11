/**
 * ASHOKCORE JOB UPDATES - Secure Single-Admin Setup Script
 *
 * Usage:
 *   1. Ensure .env (or environment variables) contains:
 *      VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME
 *   2. Run SQL migrations 001, 002, and 003 in your Supabase SQL Editor first.
 *   3. Execute: npm run setup:admin
 *
 * Security:
 *   - Uses SUPABASE_SERVICE_ROLE_KEY strictly on the CLI/server (never in frontend code).
 *   - Enforces the single-admin constraint in `public.admin_users`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

function loadDotEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim().replace(/^["']|["']$/g, '');
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadDotEnv();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;
const adminName = process.env.ADMIN_NAME || 'Ashokcore Admin';

if (!supabaseUrl || !serviceRoleKey || !adminEmail || !adminPassword) {
  console.error(
    'Missing required environment variables: VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD'
  );
  process.exit(1);
}

if (adminPassword.length < 10) {
  console.error('ADMIN_PASSWORD must be at least 10 characters long.');
  process.exit(1);
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  console.log('Checking existing admin_users...');
  const { data: existingAdmins, error: checkError } = await supabaseAdmin
    .from('admin_users')
    .select('id, email, is_active');

  if (checkError) {
    console.error('Failed to query admin_users. Did you run SQL migrations first?', checkError.message);
    process.exit(1);
  }

  if (existingAdmins && existingAdmins.length > 0) {
    const existing = existingAdmins[0];
    console.log(`An administrator account already exists (${existing.email}).`);
    console.log('ASHOKCORE JOB UPDATES permits ONLY ONE administrator account.');
    process.exit(0);
  }

  console.log(`Creating single authorized admin user: ${adminEmail}`);
  const { data: createdUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email: adminEmail,
    password: adminPassword,
    email_confirm: true,
    user_metadata: {
      full_name: adminName,
      role: 'admin',
    },
  });

  if (authError || !createdUser.user) {
    console.error('Failed to create Supabase Auth user:', authError?.message);
    process.exit(1);
  }

  const { error: insertError } = await supabaseAdmin.from('admin_users').insert({
    id: createdUser.user.id,
    email: adminEmail,
    full_name: adminName,
    is_active: true,
    singleton_guard: true,
  });

  if (insertError) {
    console.error('Failed to insert into admin_users:', insertError.message);
    await supabaseAdmin.auth.admin.deleteUser(createdUser.user.id);
    process.exit(1);
  }

  console.log('Success! Single administrator created and linked to admin_users.');
  console.log(`Login URL: /admin/login`);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
