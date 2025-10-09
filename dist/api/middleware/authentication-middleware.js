"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("@clerk/express");
const unauthorized_error_1 = __importDefault(require("../../domain/errors/unauthorized-error"));
const isAuthenticated = (req, res, next) => {
    const auth = (0, express_1.getAuth)(req);
    if (!auth?.userId) {
        throw new unauthorized_error_1.default("Unauthorized");
    }
    next();
};
exports.default = isAuthenticated;
//# sourceMappingURL=authentication-middleware.js.map