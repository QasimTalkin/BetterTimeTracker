"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const data_source_1 = require("../../infrastructure/data-source");
const User_1 = require("../../interfaces/entities/User");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
class AuthService {
    constructor() {
        this.userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    }
    async signup(username, email, password) {
        const existing = await this.userRepo.findOne({ where: [{ username }, { email }] });
        if (existing)
            throw new Error('User already exists');
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        const user = this.userRepo.create({ username, email, passwordHash });
        await this.userRepo.save(user);
        return this.issueToken(user);
    }
    async login(identifier, password) {
        const user = await this.userRepo.findOne({ where: [{ username: identifier }, { email: identifier }] });
        if (!user)
            throw new Error('Invalid credentials');
        const ok = await bcryptjs_1.default.compare(password, user.passwordHash);
        if (!ok)
            throw new Error('Invalid credentials');
        return this.issueToken(user);
    }
    issueToken(user) {
        const token = jsonwebtoken_1.default.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'changeme', {
            expiresIn: '7d',
        });
        return { token, user: { id: user.id, username: user.username, email: user.email } };
    }
}
exports.AuthService = AuthService;
