# KExport Supabase setup

This folder contains the Supabase schema for company-scoped AI credentials and
usage logging.

## Apply schema

1. Create a Supabase project.
2. Open Supabase SQL Editor.
3. Paste and run `infra/supabase/schema.sql`.

## Server variables

Configure these on the server or deployment platform. Do not expose the service
role key to the browser.

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `KEXPORT_CREDENTIAL_SECRET`
- Optional: `SUPABASE_DB_SCHEMA` if you use a schema other than `public`

`KEXPORT_CREDENTIAL_SECRET` should be a long random value. It is used to encrypt
OpenAI API keys before writing them to `ai_credentials`.

## Runtime behavior

- If Supabase variables are present, `/api/admin/ai-key` stores each company
  workspace key in `ai_credentials`.
- If Supabase variables are missing, local development falls back to the old
  encrypted HttpOnly cookie storage.
- `/api/ai-images` records success and failure rows in `ai_usage_logs` when
  Supabase is connected.
