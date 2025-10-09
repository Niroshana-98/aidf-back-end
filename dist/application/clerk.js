"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAllClerkUsers = void 0;
const clerkService_1 = require("../infrastructure/services/clerkService");
const getAllClerkUsers = async (req, res, next) => {
    try {
        const users = await (0, clerkService_1.fetchAllClerkUsers)(100);
        res.status(200).json(users);
    }
    catch (error) {
        next(error);
    }
};
exports.getAllClerkUsers = getAllClerkUsers;
//# sourceMappingURL=clerk.js.map