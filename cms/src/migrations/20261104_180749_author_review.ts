import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_articles_review_state" AS ENUM('draft', 'checking', 'changes', 'review', 'approved', 'rejected');
  CREATE TYPE "public"."enum_articles_review_ai_verdict" AS ENUM('pass', 'changes', 'escalate', 'unavailable');
  CREATE TYPE "public"."enum__articles_v_version_review_state" AS ENUM('draft', 'checking', 'changes', 'review', 'approved', 'rejected');
  CREATE TYPE "public"."enum__articles_v_version_review_ai_verdict" AS ENUM('pass', 'changes', 'escalate', 'unavailable');
  CREATE TYPE "public"."enum_users_author_application_topics" AS ENUM('geopolitics', 'finance', 'war-military', 'sports', 'tech');
  CREATE TYPE "public"."enum_users_author_application_status" AS ENUM('pending', 'approved', 'rejected');
  ALTER TYPE "public"."enum_users_role" ADD VALUE 'author' BEFORE 'reader';
  CREATE TABLE "users_author_application_topics" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_author_application_topics",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "articles" ADD COLUMN "author_id" integer;
  ALTER TABLE "articles" ADD COLUMN "byline" varchar;
  ALTER TABLE "articles" ADD COLUMN "review_state" "enum_articles_review_state";
  ALTER TABLE "articles" ADD COLUMN "review_note" varchar;
  ALTER TABLE "articles" ADD COLUMN "review_submitted_at" timestamp(3) with time zone;
  ALTER TABLE "articles" ADD COLUMN "review_decided_at" timestamp(3) with time zone;
  ALTER TABLE "articles" ADD COLUMN "review_ai_verdict" "enum_articles_review_ai_verdict";
  ALTER TABLE "articles" ADD COLUMN "review_ai_summary" varchar;
  ALTER TABLE "articles" ADD COLUMN "review_ai_issues" varchar;
  ALTER TABLE "articles" ADD COLUMN "review_ai_checked_at" timestamp(3) with time zone;
  ALTER TABLE "_articles_v" ADD COLUMN "version_author_id" integer;
  ALTER TABLE "_articles_v" ADD COLUMN "version_byline" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_state" "enum__articles_v_version_review_state";
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_note" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_submitted_at" timestamp(3) with time zone;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_decided_at" timestamp(3) with time zone;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_ai_verdict" "enum__articles_v_version_review_ai_verdict";
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_ai_summary" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_ai_issues" varchar;
  ALTER TABLE "_articles_v" ADD COLUMN "version_review_ai_checked_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "trusted" boolean;
  ALTER TABLE "users" ADD COLUMN "author_application_status" "enum_users_author_application_status";
  ALTER TABLE "users" ADD COLUMN "author_application_review_note" varchar;
  ALTER TABLE "users" ADD COLUMN "author_application_bio" varchar;
  ALTER TABLE "users" ADD COLUMN "author_application_samples" varchar;
  ALTER TABLE "users" ADD COLUMN "author_application_pitch" varchar;
  ALTER TABLE "users" ADD COLUMN "author_application_applied_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "author_application_decided_at" timestamp(3) with time zone;
  ALTER TABLE "users_author_application_topics" ADD CONSTRAINT "users_author_application_topics_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_author_application_topics_order_idx" ON "users_author_application_topics" USING btree ("order");
  CREATE INDEX "users_author_application_topics_parent_idx" ON "users_author_application_topics" USING btree ("parent_id");
  ALTER TABLE "articles" ADD CONSTRAINT "articles_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_articles_v" ADD CONSTRAINT "_articles_v_version_author_id_users_id_fk" FOREIGN KEY ("version_author_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "articles_author_idx" ON "articles" USING btree ("author_id");
  CREATE INDEX "_articles_v_version_version_author_idx" ON "_articles_v" USING btree ("version_author_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users_author_application_topics" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "users_author_application_topics" CASCADE;
  ALTER TABLE "articles" DROP CONSTRAINT "articles_author_id_users_id_fk";
  
  ALTER TABLE "_articles_v" DROP CONSTRAINT "_articles_v_version_author_id_users_id_fk";
  
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'reader'::text;
  DROP TYPE "public"."enum_users_role";
  CREATE TYPE "public"."enum_users_role" AS ENUM('admin', 'editor', 'reader');
  ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'reader'::"public"."enum_users_role";
  ALTER TABLE "users" ALTER COLUMN "role" SET DATA TYPE "public"."enum_users_role" USING "role"::"public"."enum_users_role";
  DROP INDEX "articles_author_idx";
  DROP INDEX "_articles_v_version_version_author_idx";
  ALTER TABLE "articles" DROP COLUMN "author_id";
  ALTER TABLE "articles" DROP COLUMN "byline";
  ALTER TABLE "articles" DROP COLUMN "review_state";
  ALTER TABLE "articles" DROP COLUMN "review_note";
  ALTER TABLE "articles" DROP COLUMN "review_submitted_at";
  ALTER TABLE "articles" DROP COLUMN "review_decided_at";
  ALTER TABLE "articles" DROP COLUMN "review_ai_verdict";
  ALTER TABLE "articles" DROP COLUMN "review_ai_summary";
  ALTER TABLE "articles" DROP COLUMN "review_ai_issues";
  ALTER TABLE "articles" DROP COLUMN "review_ai_checked_at";
  ALTER TABLE "_articles_v" DROP COLUMN "version_author_id";
  ALTER TABLE "_articles_v" DROP COLUMN "version_byline";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_state";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_note";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_submitted_at";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_decided_at";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_ai_verdict";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_ai_summary";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_ai_issues";
  ALTER TABLE "_articles_v" DROP COLUMN "version_review_ai_checked_at";
  ALTER TABLE "users" DROP COLUMN "trusted";
  ALTER TABLE "users" DROP COLUMN "author_application_status";
  ALTER TABLE "users" DROP COLUMN "author_application_review_note";
  ALTER TABLE "users" DROP COLUMN "author_application_bio";
  ALTER TABLE "users" DROP COLUMN "author_application_samples";
  ALTER TABLE "users" DROP COLUMN "author_application_pitch";
  ALTER TABLE "users" DROP COLUMN "author_application_applied_at";
  ALTER TABLE "users" DROP COLUMN "author_application_decided_at";
  DROP TYPE "public"."enum_articles_review_state";
  DROP TYPE "public"."enum_articles_review_ai_verdict";
  DROP TYPE "public"."enum__articles_v_version_review_state";
  DROP TYPE "public"."enum__articles_v_version_review_ai_verdict";
  DROP TYPE "public"."enum_users_author_application_topics";
  DROP TYPE "public"."enum_users_author_application_status";`)
}
