import { getDb } from "../db/mongo";
import { ObjectId } from "mongodb";

const COLLECTION = "Projects";

export const createProject = async (data: any, ownerId: string) => {
  const db = getDb();

  const result = await db.collection(COLLECTION).insertOne({
    name: data.name,
    description: data.description || "",
    startDate: new Date(data.startDate),
    endDate: new Date(data.endDate),
    owner: new ObjectId(ownerId),
    members: []
  });

  return result.insertedId.toString();
};

export const findProjectById = async (projectId: string) => {
  const db = getDb();

  return db.collection(COLLECTION).findOne({
    _id: new ObjectId(projectId)
  });
};

export const findProjectsOfUser = async (userId: string) => {
  const db = getDb();
  const uid = new ObjectId(userId);

  return db.collection(COLLECTION).find({
    $or: [
      { owner: uid },
      { members: uid }
    ]
  }).toArray();
};

export const addMemberToProject = async (projectId: string, userId: string) => {
  const db = getDb();

  await db.collection(COLLECTION).updateOne(
    { _id: new ObjectId(projectId) },
    { $addToSet: { members: new ObjectId(userId) } }
  );

  return findProjectById(projectId);
};

export const updateProject = async (projectId: string, data: any) => {
  const db = getDb();

  const result = await db.collection(COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(projectId) },
    { $set: data! },
    { returnDocument: "after" }
  );

  return result?.value || null;
};


export const deleteProjectAndTasks = async (projectId: string) => {
  const db = getDb();

  await db.collection("Tasks").deleteMany({
    projectId: new ObjectId(projectId)
  });

  await db.collection(COLLECTION).deleteOne({
    _id: new ObjectId(projectId)
  });

  return true;
};
