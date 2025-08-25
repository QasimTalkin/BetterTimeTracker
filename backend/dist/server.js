"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = __importDefault(require("./interfaces/http/routes"));
const data_source_1 = require("./infrastructure/data-source");
const CategoryService_1 = require("./application/services/CategoryService");
dotenv_1.default.config();
async function bootstrap() {
    await data_source_1.AppDataSource.initialize();
    // seed default categories
    await new CategoryService_1.CategoryService().seedDefaults();
    const app = (0, express_1.default)();
    app.use((0, cors_1.default)());
    app.use(express_1.default.json());
    app.get('/health', (_req, res) => res.json({ ok: true }));
    app.use('/api', routes_1.default);
    const port = Number(process.env.PORT || 4000);
    app.listen(port, () => {
        console.log(`Server listening on http://localhost:${port}`);
    });
}
bootstrap().catch((err) => {
    console.error('Failed to start server', err);
    process.exit(1);
});
