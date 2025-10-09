"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchAllClerkUsers = fetchAllClerkUsers;
const clerk_sdk_node_1 = require("@clerk/clerk-sdk-node");
const not_found_error_1 = __importDefault(require("../../domain/errors/not-found-error"));
async function fetchAllClerkUsers(limit = 100) {
    try {
        const userList = await clerk_sdk_node_1.users.getUserList({ limit });
        return userList.map((u) => ({
            id: u.id,
            email: u.emailAddresses?.[0]?.emailAddress ?? "",
            firstName: u.firstName ?? "",
            lastName: u.lastName ?? "",
            imageUrl: u.imageUrl ?? "",
            createdAt: u.createdAt,
            publicMetadata: u.publicMetadata || {},
        }));
    }
    catch (err) {
        throw new not_found_error_1.default("Unable to fetch users from Clerk");
    }
}
//# sourceMappingURL=clerkService.js.map