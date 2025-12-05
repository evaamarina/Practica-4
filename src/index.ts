import { ApolloServer } from "apollo-server";
import { connectToMongo } from "./db/mongo";
import { typeDefs } from "./graphql/schema";
import { resolvers } from "./graphql/resolvers";
import { getUserFromToken } from "./auth";
import dotenv from "dotenv";

dotenv.config();

const start = async () => {
  await connectToMongo();

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    context: async ({ req }) => {
      const authHeader = req.headers.authorization || "";
      const token = authHeader.replace("Bearer ", "");
      const user = token ? await getUserFromToken(token) : null;
      return { user };
    }
  });

  await server.listen({ port: process.env.PORT || 4000 });
  console.log("GraphQL funcionando como un cohete");
};

//start();
start().catch(err => {
    console.error("Apollo server error: ", err)
})
