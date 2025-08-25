"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CategoryService = void 0;
const data_source_1 = require("../../infrastructure/data-source");
const Category_1 = require("../../interfaces/entities/Category");
const User_1 = require("../../interfaces/entities/User");
const typeorm_1 = require("typeorm");
const DEFAULT_CATEGORIES = ['Work', 'Learn', 'Build', 'Fun'];
class CategoryService {
    constructor() {
        this.repo = data_source_1.AppDataSource.getRepository(Category_1.Category);
        this.userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    }
    async seedDefaults() {
        // ensure global default categories exist (user = null)
        for (const name of DEFAULT_CATEGORIES) {
            const exists = await this.repo.findOne({ where: { name, user: null } });
            if (!exists) {
                const c = this.repo.create({ name, user: null });
                await this.repo.save(c);
            }
        }
    }
    async listForUser(userId) {
        // global + user-specific
        return this.repo.find({ where: [{ user: (0, typeorm_1.IsNull)() }, { user: { id: userId } }] });
    }
    async createForUser(userId, name) {
        const user = await this.userRepo.findOneByOrFail({ id: userId });
        const exists = await this.repo.findOne({ where: { name, user } });
        if (exists)
            throw new Error('Category already exists');
        const cat = this.repo.create({ name, user });
        return this.repo.save(cat);
    }
}
exports.CategoryService = CategoryService;
