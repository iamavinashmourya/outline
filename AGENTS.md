## graphify

This project has a graphify knowledge graph at graphify-out/.

Rules:
- Before answering architecture or codebase questions, read graphify-out/GRAPH_REPORT.md for god nodes and community structure
- If graphify-out/wiki/index.md exists, navigate it instead of reading raw files
- After modifying code files in this session, run `graphify update .` to keep the graph current (AST-only, no API cost)

## Elephant-Goldfish Model (EGM)

Always follow the Elephant-Goldfish Model workflow for design, architecture, and feature planning:
- **Elephant (Context & Drafting)**: Retain project context, discuss trade-offs, and draft specifications (`/egm:egm-brainstorm`, `/egm:egm-draft`).
- **Goldfish (Unbiased Review)**: Review specifications using fresh subagent contexts with zero prior conversational bias to expose blind spots, unstated assumptions, and edge cases (`/egm:egm-review`).
- **Resolution**: Use `/egm:egm-resolve` to evaluate findings and agree on changes before proceeding.
- **Implementation**: Do not proceed to code implementation until the design/spec has passed review and is approved by the user.
- **Drift Monitoring**: Periodically run `/egm:egm-drift-report docs/designs/` to verify synchronization between design docs and implementation.
