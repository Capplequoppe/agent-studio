import * as fs from 'node:fs/promises';
import * as path from 'node:path';

export interface JsonEntity {
  id: string;
}

export abstract class BaseJsonRepository<TEntity extends JsonEntity> {
  protected readonly filePath: string;
  private dataCache: Map<string, TEntity> | null = null;

  constructor(basePath: string, fileName: string) {
    this.filePath = path.join(basePath, fileName);
  }

  protected async ensureDirectoryExists(): Promise<void> {
    const dir = path.dirname(this.filePath);
    await fs.mkdir(dir, { recursive: true });
  }

  protected async loadData(): Promise<Map<string, TEntity>> {
    if (this.dataCache !== null) {
      return this.dataCache;
    }

    try {
      const content = await fs.readFile(this.filePath, 'utf-8');
      const entities: TEntity[] = JSON.parse(content);
      this.dataCache = new Map(entities.map((entity) => [entity.id, entity]));
      return this.dataCache;
    } catch (error) {
      if (this.isFileNotFoundError(error)) {
        this.dataCache = new Map();
        return this.dataCache;
      }
      throw error;
    }
  }

  protected async saveData(data: Map<string, TEntity>): Promise<void> {
    await this.ensureDirectoryExists();
    const entities = Array.from(data.values());
    await fs.writeFile(
      this.filePath,
      JSON.stringify(entities, null, 2),
      'utf-8',
    );
    this.dataCache = data;
  }

  protected async findEntityById(id: string): Promise<TEntity | null> {
    const data = await this.loadData();
    return data.get(id) ?? null;
  }

  protected async findEntityByPredicate(
    predicate: (entity: TEntity) => boolean,
  ): Promise<TEntity | null> {
    const data = await this.loadData();
    for (const entity of data.values()) {
      if (predicate(entity)) {
        return entity;
      }
    }
    return null;
  }

  protected async saveEntity(entity: TEntity): Promise<void> {
    const data = await this.loadData();
    data.set(entity.id, entity);
    await this.saveData(data);
  }

  protected async deleteEntity(id: string): Promise<void> {
    const data = await this.loadData();
    data.delete(id);
    await this.saveData(data);
  }

  protected async getAllEntities(): Promise<TEntity[]> {
    const data = await this.loadData();
    return Array.from(data.values());
  }

  protected clearCache(): void {
    this.dataCache = null;
  }

  private isFileNotFoundError(error: unknown): boolean {
    return (
      error !== null &&
      typeof error === 'object' &&
      'code' in error &&
      error.code === 'ENOENT'
    );
  }
}
