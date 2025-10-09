import { Request, Response, NextFunction } from "express";
import { fetchAllClerkUsers } from "../infrastructure/services/clerkService";

export const getAllClerkUsers = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const users = await fetchAllClerkUsers(100);
    res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};
