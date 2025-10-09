import express from "express";
import { getAllClerkUsers } from "../application/clerk";
import isAuthenticated from "./middleware/authentication-middleware";
import isAdmin from "./middleware/authorization-middleware";

const clerkRouter = express.Router();

// Only admins can view all users
clerkRouter.get("/users", isAuthenticated, isAdmin, getAllClerkUsers);

export default clerkRouter;
