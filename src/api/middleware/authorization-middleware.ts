import { getAuth } from "@clerk/express";
import { NextFunction, Request, Response } from "express";
import ForbiddenError from "../../domain/errors/forbidden-error";

type CustomJwtMetadata = {
  role?: string;
};

const isAdmin = (req: Request, res: Response, next: NextFunction) => {
  const auth = getAuth(req);

  const metadata = (auth?.sessionClaims?.metadata || {}) as CustomJwtMetadata;

  if (metadata.role !== "admin") {
    throw new ForbiddenError("Forbidden");
  }

  next();
};

export default isAdmin;

