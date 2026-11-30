# MCP client configs

Every file points at the public demo endpoint `https://prokura.network/mcp` (Streamable HTTP, no auth, test money only).

| Client | File | Where it goes |
|---|---|---|
| Claude (claude.ai, Claude Desktop with custom connectors) | none, paste the URL | Settings → Connectors → *Add custom connector*, URL `https://prokura.network/mcp` |
| Claude Code | [`claude-code.sh`](claude-code.sh) | Run the command in a terminal |
| Claude Desktop (config file only) | [`claude_desktop_config.json`](claude_desktop_config.json) | `claude_desktop_config.json`, bridged with [`mcp-remote`](https://www.npmjs.com/package/mcp-remote) |
| Cursor | [`cursor-mcp.json`](cursor-mcp.json) | `.cursor/mcp.json` in your project, or `~/.cursor/mcp.json` |
| VS Code | [`vscode-mcp.json`](vscode-mcp.json) | `.vscode/mcp.json` in your workspace |
| Most other clients that take a URL | [`generic-mcp.json`](generic-mcp.json) | Your client's MCP config |
