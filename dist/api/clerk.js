"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const clerk_1 = require("../application/clerk");
const authentication_middleware_1 = __importDefault(require("./middleware/authentication-middleware"));
const authorization_middleware_1 = __importDefault(require("./middleware/authorization-middleware"));
const clerkRouter = express_1.default.Router();
// Only admins can view all users
clerkRouter.get("/users", authentication_middleware_1.default, authorization_middleware_1.default, clerk_1.getAllClerkUsers);
exports.default = clerkRouter;
//# sourceMappingURL=clerk.js.map