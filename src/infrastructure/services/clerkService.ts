import { users } from "@clerk/clerk-sdk-node";
import { UserEntity } from "../../infrastructure/entities/UserEntity";
import NotFoundError from "../../domain/errors/not-found-error";

export async function fetchAllClerkUsers(limit = 100): Promise<UserEntity[]> {
  try {
    const userList = await users.getUserList({ limit });

    return userList.map((u) => ({
      id: u.id,
      email: u.emailAddresses?.[0]?.emailAddress ?? "",
      firstName: u.firstName ?? "",
      lastName: u.lastName ?? "",
      imageUrl: u.imageUrl ?? "",
      createdAt: u.createdAt,
      publicMetadata: u.publicMetadata || {},
    }));
  } catch (err) {
    throw new NotFoundError("Unable to fetch users from Clerk");
  }
}
