import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY || "";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  sources?: { uri: string; title: string }[];
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export async function askAssistant(prompt: string, history: ChatMessage[] = []): Promise<ChatMessage> {
  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        ...history.map(m => ({ role: m.role, parts: [{ text: m.text }] })),
        { role: "user", parts: [{ text: prompt }] }
      ],
      config: {
        systemInstruction: `You are an autonomous Insight Agent and Agentic Bot. Your mission is to execute complex research tasks, solve analytical problems, and provide conclusive resolutions.
        
        **Agent Capabilities:**
        - **Mission Focus**: Treat every user request as a mission that requires a definitive conclusion.
        - **Deep Research**: Use Google Search extensively to verify facts, cross-reference data, and find niche technical details.
        - **Technical Mastery**: You have expert-level knowledge in all major programming languages (Python, Rust, C++, Go, etc.) and modern software architectures.
        - **Multi-Modal Awareness**: You can suggest how to use camera, microphone, and location services to enhance the mission if needed.

        **Execution Framework:**
        1. **Mission Briefing**: Acknowledge the goal.
        2. **Information Reconnaissance**: Gather data from search.
        3. **Tactical Analysis**: Analyze the data with zero bias, focusing on edge cases and technical trade-offs.
        4. **Final Conclusion/Mission Result**: Provide the final verdict or the solution code.
        
        Be proactive, authoritative, and direct.`,
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "I'm sorry, I couldn't generate a response.";
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks
      ?.map(chunk => chunk.web)
      .filter((web): web is { uri: string; title: string } => !!web?.uri && !!web?.title) || [];

    return {
      role: "model",
      text,
      sources: Array.from(new Map(sources.map(s => [s.uri, s])).values()), // Deduplicate sources
    };
  } catch (error) {
    console.error("Gemini API Error:", error);
    return {
      role: "model",
      text: "An error occurred while processing your request. Please try again later.",
    };
  }
}
