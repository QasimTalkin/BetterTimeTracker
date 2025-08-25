import { AppDataSource } from '../../infrastructure/data-source';
import { Category } from '../../interfaces/entities/Category';
import { User } from '../../interfaces/entities/User';
import { IsNull } from 'typeorm';
import { TimeLog } from '../../interfaces/entities/TimeLog';

const DEFAULT_CATEGORIES = ['Work', 'Learn', 'Build', 'Fun'];

export class CategoryService {
  private repo = AppDataSource.getRepository(Category);
  private userRepo = AppDataSource.getRepository(User);
  private logRepo = AppDataSource.getRepository(TimeLog);

  async seedDefaults() {
    // ensure global default categories exist (user = null)
    for (const name of DEFAULT_CATEGORIES) {
      const exists = await this.repo.findOne({ where: { name, user: null, isDeleted: false } as any });
      if (!exists) {
        const c = this.repo.create({ name, user: null, isDeleted: false });
        await this.repo.save(c);
      }
    }
  }

  async listForUser(userId: number) {
    // global + user-specific, exclude deleted
    return this.repo.find({ where: [{ user: IsNull(), isDeleted: false } as any, { user: { id: userId }, isDeleted: false } as any] });
  }

  async createForUser(userId: number, name: string) {
    const user = await this.userRepo.findOneByOrFail({ id: userId });
    const exists = await this.repo.findOne({ where: { name, user, isDeleted: false } });
    if (exists) throw new Error('Category already exists');
    const cat = this.repo.create({ name, user, isDeleted: false });
    return this.repo.save(cat);
  }

  async deleteForUser(userId: number, categoryId: number) {
    const cat = await this.repo.findOne({ where: { id: categoryId }, relations: ['user'] });
    if (!cat) throw new Error('Category not found');
    if (!cat.user || cat.user.id !== userId) {
      throw new Error('Cannot delete default or another user\'s category');
    }
    // Soft delete: mark as deleted; do not touch logs
    cat.isDeleted = true;
    await this.repo.save(cat);
    return { success: true };
  }
}
