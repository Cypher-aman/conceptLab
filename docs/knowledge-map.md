# Knowledge map

A learner should be able to answer three different questions: what is this topic connected to, what happens next in an example, and where will I use this in another subject?

## Where the map lives

The Map navigation item opens a topic explorer centered on TCP. The studio links to it. Every published lesson has a “How this connects” section, linked from the introduction and the outline. The section shows a few nearby topics, includes a cross-subject example when available, and links to the full neighborhood.

## Three ways to explore

- Explore a topic to read a definition and follow a labeled relationship in either direction. Every authored arrow has a sentence explaining the mechanism. The subject picker filters the directory. The “Include other subjects” checkbox controls the neighborhood.
- Follow a flow to see an ordered, illustrated example. The packet journey distinguishes the TCP segment, the IP packet and the local frame. The message-reader journey connects networking, component design and array storage. Every stop can be opened directly.
- Across subjects shows the subject-level graph and the concrete topic pairs behind it. Choose a subject to filter the explanations. Add a bridge when there is a precise mechanism, implementation decision or useful comparison. Sharing a keyword is insufficient.

## Extend the course

Published concept records appear automatically. Existing lesson relationships also appear in the map. For a smaller idea, add an entry to its subject partition in registry/map. Give it an ID, plain-language title and definition, and a published lesson and section for further reading. Its home subject may differ from the worked example's subject. This allows a low-level design idea to cite the Java reader in the networking course before there is a dedicated design lesson.

Define each semantic connection once with a source, target, forward verb, reverse verb and concrete reason. Incoming links and subject bridges are derived. Register guided flows separately in journeys.json, with connected stops and an illustration state for each. Keep a coherent example throughout a flow. Build validation checks IDs, subjects, reading destinations, duplicate edges, adjacent stops and illustration states.

A subject with no mapped connections stays out of the subject diagram until a real bridge exists. A published lesson without connections remains accessible in the directory. New diagrams and flows can be added independently as the curriculum grows.
