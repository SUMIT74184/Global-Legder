import * as migration_20261031_101459_initial from './20261031_101459_initial';
import * as migration_20261104_180749_author_review from './20261104_180749_author_review';
import * as migration_20261122_063021_newsletter from './20261122_063021_newsletter';
import * as migration_20261210_080200_mcp from './20261210_080200_mcp';
import * as migration_20261217_120000_mcp_upload_csv from './20261217_120000_mcp_upload_csv';
import * as migration_20261217_170000_seo_fields from './20261217_170000_seo_fields';

export const migrations = [
  {
    up: migration_20261031_101459_initial.up,
    down: migration_20261031_101459_initial.down,
    name: '20261031_101459_initial',
  },
  {
    up: migration_20261104_180749_author_review.up,
    down: migration_20261104_180749_author_review.down,
    name: '20261104_180749_author_review',
  },
  {
    up: migration_20261122_063021_newsletter.up,
    down: migration_20261122_063021_newsletter.down,
    name: '20261122_063021_newsletter',
  },
  {
    up: migration_20261210_080200_mcp.up,
    down: migration_20261210_080200_mcp.down,
    name: '20261210_080200_mcp'
  },
  {
    up: migration_20261217_120000_mcp_upload_csv.up,
    down: migration_20261217_120000_mcp_upload_csv.down,
    name: '20261217_120000_mcp_upload_csv',
  },
  {
    up: migration_20261217_170000_seo_fields.up,
    down: migration_20261217_170000_seo_fields.down,
    name: '20261217_170000_seo_fields',
  },
];
