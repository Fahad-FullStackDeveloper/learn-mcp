// DELIBERATELY BAD — for comparison only. This file is never imported by
// src/index.ts, so it is not part of the deployed server. Read it next to
// the real get_note in src/index.ts and compare.
//
// The bad version is a single tool with a vague name, no description and a
// loose schema. A model reading only this definition has to guess:
//   - What does "handle" mean — create, read, update or delete?
//   - Is "x" an ID, a search term, or the note's text?
//   - Nothing says this reads a note, so the model may call it hoping it
//     also creates one, or skip it entirely for a plain "show my notes".
// It also mixes reading and writing in one tool, so a host cannot tell a
// harmless lookup from a destructive change — every call looks the same.

import { z } from "zod";

export const badTool = {
  name: "handle_notes",
  description: "", // no description at all
  inputSchema: z.object({
    // One optional, untyped-by-intent string for everything.
    x: z.string().optional(),
  }),
  // No outputSchema, no annotations: the host must assume the worst case
  // (unknown side effects) and the model gets no typed result to read.
  handler: async (args: { x?: string }) => {
    // Pretends to "handle" whatever it was given.
    return { content: [{ type: "text", text: JSON.stringify(args ?? {}) }] };
  },
};
