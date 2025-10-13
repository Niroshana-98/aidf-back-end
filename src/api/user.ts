import express from "express";
import { deleteClerkUserAccount } from "../application/user";
import isAuthenticated from "./middleware/authentication-middleware";

const userRouter = express.Router();

userRouter.delete("/delete", isAuthenticated, deleteClerkUserAccount);

export default userRouter;
