import { spawn } from "node:child_process";
import { createServer } from "node:net";

const port = 3000;
const portCheck = createServer();

portCheck.once("error", (error) => {
  if (error.code === "EADDRINUSE") {
    console.error(`Port ${port} is already in use. Stop the existing frontend before starting another.`);
  } else {
    console.error(`Could not check port ${port}: ${error.message}`);
  }
  process.exitCode = 1;
});

portCheck.listen(port, "0.0.0.0", () => {
  portCheck.close((error) => {
    if (error) {
      console.error(`Could not release the port ${port} check: ${error.message}`);
      process.exitCode = 1;
      return;
    }

    const nextDev = spawn("next", ["dev", "--port", String(port)], {
      stdio: "inherit",
    });

    nextDev.once("error", (spawnError) => {
      console.error(`Could not start Next.js: ${spawnError.message}`);
      process.exitCode = 1;
    });

    nextDev.once("exit", (code) => {
      process.exitCode = code ?? 1;
    });
  });
});
