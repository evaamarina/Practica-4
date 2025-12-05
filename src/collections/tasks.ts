import { getDb } from "../db/mongo";
import { ObjectId } from "mongodb";

const COLLECTION = "Tasks";

export const createTask = async (projectId: string, data: any) => {
  const db = getDb();

  const result = await db.collection(COLLECTION).insertOne({
    title: data.title,
    priority: data.priority,
    dueDate: new Date(data.dueDate),
    assignedTo: data.assignedTo ? new ObjectId(data.assignedTo) : null,
    status: "PENDING",
    projectId: new ObjectId(projectId)
  });

  return result.insertedId.toString();
};

export const getTasksByProject = async (projectId: string) => {
  const db = getDb();

  return await db.collection(COLLECTION).find({
    projectId: new ObjectId(projectId)
  }).toArray();
};

export const updateTaskStatus = async (taskId: string, status: string) => {
  const db = getDb();

  const result = await db.collection("Tasks").findOneAndUpdate(
  { _id: new ObjectId(taskId) },
  { $set: { status } },
  { returnDocument: "after" }
);

if (!result?.value) {
  throw new Error("La tarea no existe o no se pudo actualizar");
}

return result.value;

};
