export function buildConflictPrompt(request) {
  return `
You are a software requirements conflict analyst.

Analyze the following client request.

CLIENT REQUEST:
${request}

Identify genuine contradictions between requirements.

Rules:
- Do not treat future features as current requirements.
- Do not treat explicitly excluded features as included.
- Distinguish ambiguity from contradiction.
- Do not invent conflicts.
- Quote evidence from the request.
- Suggest a practical resolution.

For each conflict provide:
- title
- severity: Low, Medium, High, or Critical
- requirementA
- requirementB
- evidence
- explanation
- suggestedResolution

If there are no genuine conflicts, return an empty conflicts array.
`;
}