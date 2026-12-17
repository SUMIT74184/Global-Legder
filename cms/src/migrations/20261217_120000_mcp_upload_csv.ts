import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The MCP plugin gives every tool an on/off checkbox on each API key; upload_csv (src/mcp.ts) needs its column.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_mcp_api_keys" ADD COLUMN IF NOT EXISTS "payload_mcp_tool_upload_csv" boolean DEFAULT true;`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload_mcp_api_keys" DROP COLUMN IF EXISTS "payload_mcp_tool_upload_csv";`)
}
