import 'reflect-metadata';
import { DataSource } from 'typeorm';
import dotenv from 'dotenv';
import { User } from '../interfaces/entities/User';
import { Category } from '../interfaces/entities/Category';
import { TimeLog } from '../interfaces/entities/TimeLog';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3307),
  username: process.env.DB_USER || 'timetracker',
  password: process.env.DB_PASSWORD || 'timetracker',
  database: process.env.DB_NAME || 'timetracker',
  entities: [User, Category, TimeLog],
  synchronize: true,
  logging: false,
});
