"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const dotenv_1 = __importDefault(require("dotenv"));
const User_1 = require("../interfaces/entities/User");
const Category_1 = require("../interfaces/entities/Category");
const TimeLog_1 = require("../interfaces/entities/TimeLog");
dotenv_1.default.config();
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'mysql',
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3307),
    username: process.env.DB_USER || 'timetracker',
    password: process.env.DB_PASSWORD || 'timetracker',
    database: process.env.DB_NAME || 'timetracker',
    entities: [User_1.User, Category_1.Category, TimeLog_1.TimeLog],
    synchronize: true,
    logging: false,
});
