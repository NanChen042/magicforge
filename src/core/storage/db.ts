import Dexie, { type EntityTable } from 'dexie';
import type { AssetRecord, CanvasRecord, ProjectRecord, ThreadRecord } from './types';

export const DEFAULT_PROJECT_ID = 'default';
export const DEFAULT_CANVAS_ID = 'canvas_default';

export class MagicForgeDB extends Dexie {
  projects!: EntityTable<ProjectRecord, 'id'>;
  threads!: EntityTable<ThreadRecord, 'id'>;
  canvases!: EntityTable<CanvasRecord, 'id'>;
  assets!: EntityTable<AssetRecord, 'id'>;

  constructor() {
    super('magicforge_db');
    this.version(1).stores({
      projects: 'id, updatedAt',
      threads: 'id, projectId, updatedAt',
      canvases: 'id, projectId, updatedAt',
      assets: 'id, projectId, kind, createdAt',
    });
  }
}

export const magicForgeDb = new MagicForgeDB();
