# Lesson standard

Start with prerequisites and intuition. Explain the problem, fundamentals and step-by-step internal mechanics. Add a working interactive model where applicable, then cover implementation, practical uses, failure cases and trade-offs. Close with interview questions, related concepts and a revision exercise. Give each section a stable ID and keep its summary and estimated token count in the concept record.

## Design an experiment before choosing an animation

Give the lesson one question a learner can answer with evidence. Use a concrete input that persists across diagrams, document sections and experiments. Show the current state, invite a prediction, let the learner change one condition, and explain the observed difference. Label every field needed to interpret the result. Use stable diagrams and meaningful transitions, descriptive action buttons, keyboard access, and text equivalents. Follow the demonstration with a transfer problem using different values or a new failure. Identify model assumptions. A player can supplement the experiment where timing matters.

Use the concept registry for links, section navigation, lab discovery and prerequisites. For a tailored opening question and revision prompt, add the optional teaching object to the concept record. Lessons without an entry use their registered title and summary.

## A first visit by a complete beginner

Start with a visible, familiar example and one question someone can answer without knowing the vocabulary. Let the learner change one thing and see the consequence. Introduce each technical name beside its visible referent. Use the same objects, positions and values while moving from the everyday view to the computer's notation. Show a location label separately from the contents at that location.

Give each small scene a before-state, a learner action and an explained after-state. Offer a combined replay with pause and manual advancement. End with a fresh input that tests the same principle. Keep advanced controls available separately. Add small manipulable figures to relevant document sections when code or terminology introduces another mechanism.

These choices draw on the Institute of Education Sciences practice guide [Organizing Instruction and Study to Improve Student Learning](https://ies.ed.gov/ncee/wwc/PracticeGuide/1) and Mayer and Fiorella's [Principles for Managing Essential Processing in Multimedia Learning](https://www.cambridge.org/core/books/abs/cambridge-handbook-of-multimedia-learning/principles-for-managing-essential-processing-in-multimedia-learning/A9E77D0172F905AC957689D1771E2888).

## Add an in-lesson lab

Use the lab model in `src/labs/model.ts` when a learner needs to diagnose or tune a system. Register the case by lesson slug in `src/labs/network.ts` or add a model that computes results from learner inputs. `LessonLab` handles controls, replay, trace inspection, evidence selection, and verification.

1. State the learner’s task and give them a reproducible starting condition.
2. Record the evidence they would inspect in a real tool, such as request timings, a routing decision, or a protocol response.
3. Give the learner a control that affects the model. Let them rerun the exact same case with that one change.
4. Require evidence for the diagnosis and explain why an incorrect diagnosis does not fit the trace.
5. Verify the outcome against the original run. Label simulated evidence and separate measured timings from steps that merely show ordering.

For HTTP experiments, use the browser lab and its scoped fixture service worker. The Network panel measures browser fetches to the fixture. Scenarios model response delay, stream size, failure, and revalidation. Keep cache and throttle controls scoped to the lab. The panel cannot inspect traffic belonging to other pages or devices.

For packet-level experiments, use a deterministic model such as `src/labs/packetEngine.ts`. Send learner-controlled inputs through the model, derive state changes and capture events, then render the outputs. Grow the model when a lesson needs another capability rather than authoring a new before-and-after trace for it.
