#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import { createServer } from "./server";

const server = createServer({ baseUrl: process.env.SPANRAIL_UI_URL ?? "https://spanrail-ui.vercel.app" });
await server.connect(new StdioServerTransport());
// stdout carries the protocol; anything human-readable goes to stderr.
console.error("spanrail-mcp ready (stdio)");
