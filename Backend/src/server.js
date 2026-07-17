import dotenv from "dotenv";
dotenv.config();

import app from "./app.js";
import { testSupabaseConnection } from "./config/supabase.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await testSupabaseConnection();
  const server = app.listen(PORT, () => {
    console.log(`CareerNest API running on port ${PORT}`);
  });

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE") {
      console.error(`Port ${PORT} is already in use. Stop the existing CareerNest backend process or set a different PORT.`);
      process.exit(1);
    }

    console.error(`Server failed to start: ${error.message}`);
    process.exit(1);
  });
};

startServer();
