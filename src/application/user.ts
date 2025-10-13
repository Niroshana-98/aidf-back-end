import { Request, Response, NextFunction } from "express";
import { clerkClient, getAuth } from "@clerk/express";

export const deleteClerkUserAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const { userId } = getAuth(req);

    if (!userId) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    //check the user matches the session user
    if ((req as any).userId && (req as any).userId !== userId) {
      return res.status(403).json({ message: "Access denied" });
    }

    console.log(`User ${userId} requested account deletion.`);

    await clerkClient.users.deleteUser(userId);

    res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    console.error("Error deleting Clerk account:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};
