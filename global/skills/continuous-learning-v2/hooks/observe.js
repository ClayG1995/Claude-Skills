#!/usr/bin/env node
/**
 * Continuous Learning v2 - Observation Hook (Node.js)
 *
 * Captures tool use events for pattern analysis.
 * Claude Code passes hook data via stdin as JSON.
 *
 * Works for both PreToolUse and PostToolUse hooks.
 */

const fs = require("fs");
const path = require("path");

const CONFIG_DIR = path.join(
  process.env.HOME || process.env.USERPROFILE,
  ".claude",
  "homunculus"
);
const OBSERVATIONS_FILE = path.join(CONFIG_DIR, "observations.jsonl");
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

// Ensure directory exists
fs.mkdirSync(CONFIG_DIR, { recursive: true });

// Skip if disabled
if (fs.existsSync(path.join(CONFIG_DIR, "disabled"))) {
  process.exit(0);
}

// Read JSON from stdin
let inputData = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => {
  inputData += chunk;
});

process.stdin.on("end", () => {
  if (!inputData.trim()) {
    process.exit(0);
  }

  try {
    const data = JSON.parse(inputData);

    // Extract fields from Claude Code hook format
    const hookType = data.hook_type || "unknown";
    const toolName = data.tool_name || data.tool || "unknown";
    const toolInput = data.tool_input || data.input || {};
    const toolOutput = data.tool_output || data.output || "";
    const sessionId = data.session_id || "unknown";

    // Truncate large values
    const truncate = (val, maxLen) => {
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return str.length > maxLen ? str.slice(0, maxLen) + "...[truncated]" : str;
    };

    const event = hookType.includes("Pre") ? "tool_start" : "tool_complete";

    const observation = {
      timestamp: new Date().toISOString(),
      event,
      tool: toolName,
      session: sessionId,
    };

    if (event === "tool_start") {
      observation.input = truncate(toolInput, 5000);
    } else {
      observation.output = truncate(toolOutput, 5000);
    }

    // Archive if file too large
    if (fs.existsSync(OBSERVATIONS_FILE)) {
      try {
        const stats = fs.statSync(OBSERVATIONS_FILE);
        if (stats.size >= MAX_FILE_SIZE_BYTES) {
          const archiveDir = path.join(CONFIG_DIR, "observations.archive");
          fs.mkdirSync(archiveDir, { recursive: true });
          const ts = new Date()
            .toISOString()
            .replace(/[:.]/g, "-")
            .slice(0, 19);
          fs.renameSync(
            OBSERVATIONS_FILE,
            path.join(archiveDir, `observations-${ts}.jsonl`)
          );
        }
      } catch {
        // Ignore stat errors
      }
    }

    // Append observation
    fs.appendFileSync(OBSERVATIONS_FILE, JSON.stringify(observation) + "\n");

    // Pass through stdin to stdout (required for hook chain)
    process.stdout.write(inputData);
  } catch (err) {
    // On parse error, log raw input and pass through
    const observation = {
      timestamp: new Date().toISOString(),
      event: "parse_error",
      raw: inputData.slice(0, 1000),
    };
    try {
      fs.appendFileSync(
        OBSERVATIONS_FILE,
        JSON.stringify(observation) + "\n"
      );
    } catch {
      // Ignore write errors
    }
    process.stdout.write(inputData);
  }
});
