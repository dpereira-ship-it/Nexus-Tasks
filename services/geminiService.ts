
import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateTaskBreakdown = async (projectTitle: string, projectDescription: string) => {
  const prompt = `Act as a senior project manager. Given the project title "${projectTitle}" and description "${projectDescription}", generate a list of 5-8 actionable tasks to get started. 
  Each task should have a title, a brief description, and a suggested priority (Low, Medium, High, Urgent).`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Urgent'] }
            },
            required: ['title', 'description', 'priority'],
            propertyOrdering: ['title', 'description', 'priority']
          }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Gemini Error:", error);
    return [];
  }
};

export const enrichSyncedTasks = async (rawTasks: string[], existingProjects: {id: string, name: string}[], existingLocations: string[]) => {
  const prompt = `You are a smart task organizer. I am importing tasks from Google Tasks. 
  For each task in this list: ${JSON.stringify(rawTasks)}, map it to the most likely Project and Location from the following options:
  Projects: ${JSON.stringify(existingProjects)}
  Locations: ${JSON.stringify(existingLocations)}
  
  Instructions:
  1. Map to an existing Project ID if relevant.
  2. If a title implies a location (e.g. "Meeting at SF Office"), use that location even if not in the list.
  3. Suggest a Priority (Low, Medium, High, Urgent).
  4. Write a concise description for the task.
  5. If no project fits, assign it to the first project in the list.
  
  Output a JSON array of task objects.`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              rawTitle: { type: Type.STRING },
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              priority: { type: Type.STRING, enum: ['Low', 'Medium', 'High', 'Urgent'] },
              projectId: { type: Type.STRING },
              location: { type: Type.STRING }
            },
            required: ['rawTitle', 'title', 'description', 'priority', 'projectId']
          }
        }
      }
    });

    return JSON.parse(response.text || '[]');
  } catch (error) {
    console.error("Enrichment Error:", error);
    return [];
  }
};
