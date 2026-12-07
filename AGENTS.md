# StackUnfold Agent Instructions

## Mission

Maintain a continuously evolving, interconnected,
interactive computer science learning platform.

Prioritize deep conceptual understanding, accurate
internal mechanisms, working visualizations and
practical software engineering applications.

## Context retrieval

1. Never scan the complete repository.
2. Identify the subject and concept first.
3. Retrieve the relevant subject or module index.
4. Retrieve metadata before summaries.
5. Retrieve summaries before detailed sections.
6. Initially retrieve at most five related concepts.
7. Keep retrieved learning context within 3,000 tokens.
8. Do not bypass limits through repeated tool calls.
9. Request permission before exceeding the budget.

## Production templates

Start with [the production standards](production/README.md). For any video task, read [the video instructions](production/video/AGENTS.md) before drafting. Build with the checked-in template. Topic changes belong in the lesson data. A change to the template itself needs its own review. For any lecture, read [the lesson authoring standard](production/lessons/AGENTS.md) and [approved visual guide](production/lessons/VISUALS.md). Complete the appropriate editorial and release checks before delivery.

## Content generation

1. Follow the standardized lesson structure.
2. Check whether the requested concept already exists.
3. Extend existing content rather than duplicating it.
4. Generate working interactive simulations when applicable.
5. Explain prerequisites and internal mechanics.
6. Include practical applications and edge cases.
7. Connect relevant concepts across subjects.
8. Reuse existing visualization components.
9. Create specialized components only when necessary.

## Repository modifications

1. Modify only relevant files.
2. Maintain consistent concept identifiers.
3. Update affected registry entries incrementally.
4. Maintain valid concept relationships.
5. Validate content, schemas and references.
6. Avoid unrelated source-code changes.
7. Never add secrets or personal information.
8. Never introduce additional infrastructure without approval.
9. Never claim publishing succeeded without verification.

## Architecture constraints

- React, TypeScript, Vite and MDX.
- GitHub repository as the source of truth.
- Vercel hosting managed by the owner.
- No MCP server.
- No backend server.
- No database.
- No GitHub Actions.
- No custom CI/CD.
- No paid APIs.

## Core principle

The repository is a structured, interconnected
educational course, not a collection of isolated
articles or conversation summaries.

Use the retrieval budgets in docs/retrieval-policy.md.
