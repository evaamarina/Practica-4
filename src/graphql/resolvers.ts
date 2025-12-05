import { IResolvers } from "@graphql-tools/utils";
import { ObjectId } from "mongodb";
import { getDb } from "../db/mongo";
import { signToken } from "../auth";
import bcrypt from "bcryptjs";

export const resolvers: IResolvers = {
  Query: {
    users: async (_, __, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      return db.collection("Users").find().toArray();
    },

    myProjects: async (_, __, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      const userId = new ObjectId(user._id);

      return db.collection("Projects")
        .find({
          $or: [
            { owner: userId },
            { members: userId }
          ]
        })
        .toArray();
    },

    projectDetails: async (_, { projectId }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      const project = await db.collection("Projects").findOne({
        _id: new ObjectId(projectId)
      });

      if (!project) throw new Error("Proyecto no encontrado");

      const myId = user._id.toString();
      const isMember =
        project.owner.toString() === myId ||
        (project.members ?? []).some((m: any) => m.toString() === myId);

      if (!isMember) throw new Error("No perteneces al proyecto");

      return project;
    }
  },

  Mutation: {
    register: async (_, { input }) => {
      const db = getDb();

      const exists = await db.collection("Users").findOne({
        $or: [{ email: input.email }, { username: input.username }]
      });
      if (exists) throw new Error("El usuario ya existe");

      const hashed = await bcrypt.hash(input.password, 10);

      const created = await db.collection("Users").insertOne({
        username: input.username,
        email: input.email,
        password: hashed,
        createdAt: new Date()
      });

      return { token: signToken(created.insertedId.toString()) };
    },

    login: async (_, { input }) => {
      const db = getDb();

      const user = await db.collection("Users").findOne({
        email: input.email
      });

      if (!user) throw new Error("Credenciales inválidas");

      const ok = await bcrypt.compare(input.password, user.password);
      if (!ok) throw new Error("Credenciales inválidas");

      return { token: signToken(user._id.toString()) };
    },

    createProject: async (_, { input }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();

      const result = await db.collection("Projects").insertOne({
        name: input.name,
        description: input.description ?? "",
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        owner: new ObjectId(user._id),
        members: []
      });

      return db.collection("Projects").findOne({ _id: result.insertedId });
    },

    updateProject: async (_, { id, input }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      const project = await db.collection("Projects").findOne({
        _id: new ObjectId(id)
      });

      if (!project) throw new Error("Proyecto no existe");
      if (project.owner.toString() !== user._id)
        throw new Error("No autorizado");

      const result = await db.collection("Projects").findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: input },
        { returnDocument: "after" }
      );

      if (!result || !result.value) {
        throw new Error("No se pudo actualizar");
      }

      return result.value;
    },

    addMember: async (_, { projectId, userId }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      const project = await db.collection("Projects").findOne({
        _id: new ObjectId(projectId)
      });

      if (!project) throw new Error("Proyecto no existe");
      if (project.owner.toString() !== user._id)
        throw new Error("No autorizado");

      await db.collection("Projects").updateOne(
        { _id: new ObjectId(projectId) },
        { $addToSet: { members: new ObjectId(userId) } }
      );

      return db.collection("Projects").findOne({
        _id: new ObjectId(projectId)
      });
    },

    createTask: async (_, { projectId, input }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();
      const project = await db.collection("Projects").findOne({
        _id: new ObjectId(projectId)
      });

      if (!project) throw new Error("Proyecto no existe");

      const myId = user._id.toString();
      const allowed =
        project.owner.toString() === myId ||
        project.members.some((m: any) => m.toString() === myId);

      if (!allowed) throw new Error("No autorizado");

      const result = await db.collection("Tasks").insertOne({
        title: input.title,
        priority: input.priority,
        dueDate: new Date(input.dueDate),
        assignedTo: input.assignedTo ? new ObjectId(input.assignedTo) : null,
        status: "PENDING",
        projectId: new ObjectId(projectId)
      });

      return db.collection("Tasks").findOne({ _id: result.insertedId });
    },

    updateTaskStatus: async (_, { taskId, status }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();

      const result = await db.collection("Tasks").findOneAndUpdate(
        { _id: new ObjectId(taskId) },
        { $set: { status } },
        { returnDocument: "after" }
      );

      if (!result || !result.value)
        throw new Error("Tarea no encontrada");

      return result.value;
    },

    deleteProject: async (_, { id }, { user }) => {
      if (!user) throw new Error("No estás autenticado");

      const db = getDb();

      const project = await db.collection("Projects").findOne({
        _id: new ObjectId(id)
      });

      if (!project) throw new Error("Proyecto no encontrado");
      if (project.owner.toString() !== user._id)
        throw new Error("No autorizado");

      await db.collection("Tasks").deleteMany({
        projectId: new ObjectId(id)
      });

      const deletion = await db.collection("Projects").deleteOne({
        _id: new ObjectId(id)
      });

      if (deletion.deletedCount === 0)
        throw new Error("No se pudo eliminar");

      return true;
    }
  },

  // ================================
  // SUB-RESOLVERS
  // ================================
  Project: {
    owner: async (parent) => {
      const db = getDb();
      return db.collection("Users").findOne({
        _id: new ObjectId(parent.owner)
      });
    },

    members: async (parent) => {
      const db = getDb();
      if (!parent.members || parent.members.length === 0) return [];

      return db.collection("Users").find({
        _id: { $in: parent.members.map((id: any) => new ObjectId(id)) }
      }).toArray();
    },

    tasks: async (parent) => {
      const db = getDb();

      return db.collection("Tasks").find({
        projectId: new ObjectId(parent._id)
      }).toArray();
    }
  },

  Task: {
    assignedTo: async (parent) => {
      if (!parent.assignedTo) return null;

      const db = getDb();
      return db.collection("Users").findOne({
        _id: new ObjectId(parent.assignedTo)
      });
    }
  }
};
