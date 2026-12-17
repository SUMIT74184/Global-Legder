import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Search title and description for each piece (Articles → "Search & sharing" tab). Old slugs
// (previousSlugs) live in the existing articles_texts table, like tags, so need no column.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_locales" ADD COLUMN IF NOT EXISTS "seo_title" varchar;
   ALTER TABLE "articles_locales" ADD COLUMN IF NOT EXISTS "seo_description" varchar;
   ALTER TABLE "_articles_v_locales" ADD COLUMN IF NOT EXISTS "version_seo_title" varchar;
   ALTER TABLE "_articles_v_locales" ADD COLUMN IF NOT EXISTS "version_seo_description" varchar;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "articles_locales" DROP COLUMN IF EXISTS "seo_title";
   ALTER TABLE "articles_locales" DROP COLUMN IF EXISTS "seo_description";
   ALTER TABLE "_articles_v_locales" DROP COLUMN IF EXISTS "version_seo_title";
   ALTER TABLE "_articles_v_locales" DROP COLUMN IF EXISTS "version_seo_description";`)
}
