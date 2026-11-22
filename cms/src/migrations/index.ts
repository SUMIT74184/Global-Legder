import * as migration_20261031_101459_initial from './20261031_101459_initial';
import * as migration_20261104_180749_author_review from './20261104_180749_author_review';

export const migrations = [
  {
    up: migration_20261031_101459_initial.up,
    down: migration_20261031_101459_initial.down,
    name: '20261031_101459_initial',
  },
  {
    up: migration_20261104_180749_author_review.up,
    down: migration_20261104_180749_author_review.down,
    name: '20261104_180749_author_review'
  },
];
