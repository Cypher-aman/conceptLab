# StackUnfold lesson standard

The lesson explains the mechanism end to end and links to separate practice when readers need to operate a full simulation. It must work for a reader encountering the topic for the first time. Apply [the mandatory authoring rules](AGENTS.md) and choose from [the 19 approved visual patterns](VISUALS.md).

## Reference lessons

| Reference | Reuse its approach when |
| --- | --- |
| [HTTP/2 vs. HTTP/3](../../public/lesson-visuals/examples/http2-vs-http3.html) | A hidden transport mechanism explains two different outcomes for the same received bytes. |
| [Payment retries](../../public/lesson-visuals/examples/payment-idempotency.html) | One visible symptom can hide multiple server outcomes. |
| [Database isolation](../../public/lesson-visuals/examples/database-isolation.html) | A repair needs runnable code, exact outcomes, and a repeatable setup. |
| [Cache stampede](../../public/lesson-visuals/examples/cache-stampede.html#shared-refresh) | The fix creates temporary state, coordinates multiple callers, and needs a failure and cleanup explanation. |

The gallery and its sources ship with the repository. To browse the approved examples, run the app and open `/lesson-visuals/`. The HTML examples are the design reference. Follow the app’s existing MDX and component conventions when writing a course lesson. Reuse compatible component styles, including the shared refresh comparison, rather than copying an entire sample into a new lesson. Practice exercises belong on their own course routes. The reference pages demonstrate those handoffs.

## Release check

Use a review record matching [the example](examples/cache-stampede.review.json). Set `sourceSha256` to the exact lesson file SHA-256. Alongside the real artifact, record short excerpts that establish the starting action, normal path, turning point, internals, worked result, and boundary case. A failure record also needs evidence for the repair and the behavior of a failed repair. List any inline visual IDs from the approved gallery, and cite the learner question each answers. Record the observed desktop, phone, and keyboard checks when applicable. Perform those checks before recording them.

Run from the repository root.

```sh
node production/lessons/bin/check-lesson.mjs path/to/lesson.mdx path/to/review.json
```

The check ties review evidence and the chosen patterns to the exact source text. It rejects missing evidence, unresolved blockers, and unapproved visual IDs. A separate editorial pass still has to judge accuracy and clarity, and the browser checks apply to the rendered lesson.
