# Retrieval policy

Start at registry/subjects.json. Open only the matching subject's modules.json and the relevant module index. Allow up to 500 tokens for relevant metadata. Retrieve at most five matching concept records for summaries, allowing up to 1,000 tokens. Open only required MDX sections from their explicit paths, allowing up to 1,500 tokens. Keep the cumulative retrieved learning context within 3,000 tokens. Estimate before fetching and request approval before exceeding this budget. Repeated calls count toward the same budget.

Avoid application source unless the lesson work requires it. Resolve cross-subject links through targeted concept IDs and relationships files. These limits govern agent behavior. Local build validation reads registries to check consistency.
