# Apply schema with Supabase CLI

Once `supabase` CLI is available, preferred paths are:

## Option A: direct SQL if supported by your local CLI workflow
- Use the project DB connection string and apply `scripts/personal_os_schema.sql`

## Option B: migration-oriented workflow
- Initialize/link the Supabase project
- Create a migration from `scripts/personal_os_schema.sql`
- Push/apply the migration

Current workspace validation scripts:
- `npm test`
- `npm run db:smoke`
- `npm run db:roundtrip`
