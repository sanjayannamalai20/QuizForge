
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

// Connect to MongoDB before starting the server
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`QuizForge server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start QuizForge server:", error);
    process.exit(1);
  }
};

startServer();
