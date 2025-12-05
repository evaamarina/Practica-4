import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { getDb } from "./db/mongo";
import { ObjectId } from "mongodb";

dotenv.config();

const SUPER_SECRET = process.env.SUPER_SECRET!;

export type TokenPayload = {
  userId: string;
};

export const signToken = (userId: string) => {
  return jwt.sign({ userId }, SUPER_SECRET, { expiresIn: "1h" });
};

export const verifyToken = (token: string): TokenPayload | null => {
  try {
    return jwt.verify(token, SUPER_SECRET) as TokenPayload;
  } catch {
    return null;
  }
};

export const getUserFromToken = async (token: string) => {
  const payload = verifyToken(token);
  if (!payload) return null;

  const db = getDb();
  return await db.collection("Users").findOne({
    _id: new ObjectId(payload.userId)
  });
};
