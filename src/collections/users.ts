import { getDb } from "../db/mongo";
import bcrypt from "bcryptjs";
import { ObjectId } from "mongodb";

const COLLECTION = "Users";

export const createUser = async (username: string, email: string, password: string) => {
  const db = getDb();
  const hashed = await bcrypt.hash(password, 10);

  const result = await db.collection(COLLECTION).insertOne({
    username,
    email,
    password: hashed,
    createdAt: new Date()
  });

  return result.insertedId.toString();
};

export const validateUser = async (email: string, password: string) => {
  const db = getDb();

  const user = await db.collection(COLLECTION).findOne({ email });
  if (!user) return null;

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return null;

  return user;
};

export const findUserById = async (id: string) => {
  const db = getDb();
  return await db.collection(COLLECTION).findOne({
    _id: new ObjectId(id)
  });
};

export const getAllUsers = async () => {
  const db = getDb();
  return await db.collection(COLLECTION).find().toArray();
};
