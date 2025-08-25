import { AppDataSource } from '../../infrastructure/data-source';
import { User } from '../../interfaces/entities/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export class AuthService {
  private userRepo = AppDataSource.getRepository(User);

  async signup(username: string, email: string, password: string) {
    const existing = await this.userRepo.findOne({ where: [{ username }, { email }] });
    if (existing) throw new Error('User already exists');
    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepo.create({ username, email, passwordHash });
    await this.userRepo.save(user);
    return this.issueToken(user);
  }

  async login(identifier: string, password: string) {
    const user = await this.userRepo.findOne({ where: [{ username: identifier }, { email: identifier }] });
    if (!user) throw new Error('Invalid credentials');
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) throw new Error('Invalid credentials');
    return this.issueToken(user);
  }

  private issueToken(user: User) {
    const token = jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET || 'changeme', {
      expiresIn: '7d',
    });
    return { token, user: { id: user.id, username: user.username, email: user.email } };
  }
}
