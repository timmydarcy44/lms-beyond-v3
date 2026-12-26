import OpenAI from "openai";

let openaiClient: OpenAI | null = null;

export function getOpenAIClient(): OpenAI | null {
  if (openaiClient) {
    return openaiClient;
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.warn("[ai] OPENAI_API_KEY not configured");
    return null;
  }

  openaiClient = new OpenAI({
    apiKey,
  });

  return openaiClient;
}

export async function generateText(prompt: string, options?: { model?: string; maxTokens?: number }): Promise<string | null> {
  const client = getOpenAIClient();
  if (!client) {
    return null;
  }

  try {
    const response = await client.chat.completions.create({
      model: options?.model || "gpt-4o-mini",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      max_tokens: options?.maxTokens || 2000,
      temperature: 0.7,
      store: false,
    } as Parameters<typeof client.chat.completions.create>[0]);

    return response.choices[0]?.message?.content ?? null;
  } catch (error) {
    console.error("[ai] Error generating text", error);
    return null;
  }
}

export async function generateJSON(
  prompt: string, 
  schema?: any,
  systemPrompt?: string
): Promise<any | null> {
  const client = getOpenAIClient();
  if (!client) {
    return null;
  }

  try {
    // Construire le prompt système
    let fullSystemPrompt = systemPrompt || "";
    
    if (schema) {
      const schemaObj = schema.parameters || schema;
      
      // Extraire les propriétés principales du schéma pour créer un exemple concret
      const properties = schemaObj.properties || {};
      const requiredFields = schemaObj.required || [];
      
      // Construire un exemple concret basé sur le schéma
      let exampleJson: any = {};
      for (const [key, value] of Object.entries(properties)) {
        const prop = value as any;
        if (prop.type === "array" && prop.items?.type === "object" && prop.items.properties) {
          const sample: Record<string, unknown> = {};
          for (const [childKey, childValue] of Object.entries(prop.items.properties as Record<string, { type?: string; enum?: unknown[] }>)) {
            if (Array.isArray(childValue.enum) && childValue.enum.length > 0) sample[childKey] = childValue.enum[0];
            else if (childValue.type === "number") sample[childKey] = 0;
            else if (childValue.type === "boolean") sample[childKey] = false;
            else sample[childKey] = `exemple_${childKey}`;
          }
          exampleJson[key] = [sample];
        } else if (prop.type === "array" && prop.items) {
          exampleJson[key] = [];
        } else if (prop.type === "object") {
          exampleJson[key] = {};
        } else if (prop.type === "string") {
          exampleJson[key] = `exemple_${key}`;
        } else if (prop.type === "number") {
          exampleJson[key] = 0;
        } else if (prop.type === "boolean") {
          exampleJson[key] = false;
        }
      }
      
      const exampleStr = JSON.stringify(exampleJson, null, 2);
      const schemaStr = JSON.stringify(schemaObj, null, 2);
      
      // Instructions très explicites pour éviter que l'IA retourne le schéma
      const schemaInstruction = `CRITIQUE : Tu dois générer un OBJET JSON avec des DONNÉES RÉELLES qui respectent ce schéma.

Le schéma décrit la STRUCTURE attendue, mais tu dois retourner des DONNÉES, pas la structure.

Structure attendue (schéma) :
${schemaStr}

Exemple de format de réponse (avec des données réelles) :
${exampleStr}

⚠️ NE RETOURNE PAS le schéma JSON (avec "type", "properties", etc.).
⚠️ RETOURNE un objet JSON avec des valeurs réelles qui correspondent à cette structure.`;
      
      if (fullSystemPrompt) {
        fullSystemPrompt = `${fullSystemPrompt}\n\n${schemaInstruction}`;
      } else {
        fullSystemPrompt = schemaInstruction;
      }
    } else if (!fullSystemPrompt) {
      fullSystemPrompt = "Tu dois répondre UNIQUEMENT avec un JSON valide. Ne réponds avec AUCUN texte avant ou après le JSON.";
    }

    // Utiliser json_object comme format par défaut (plus compatible)
    // json_schema nécessite un modèle spécifique qui pourrait ne pas être disponible
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: fullSystemPrompt,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      max_tokens: 4000,
      temperature: 0.65,
    });

    const content = response.choices[0]?.message?.content;
    if (response.choices[0]?.finish_reason === "length") {
      console.error("[ai] JSON truncated", { max_tokens: 4000, chars: content?.length ?? 0 });
    }
    if (!content) return null;

    try {
      return JSON.parse(content);
    } catch (parseError) {
      console.error("[ai] Error parsing JSON response", parseError, content);
      return null;
    }
  } catch (error) {
    console.error("[ai] Error generating JSON", error);
    return null;
  }
}

type SpeechGenerationOptions = {
  voice?: string;
  format?: "mp3" | "wav" | "ogg" | "flac";
  model?: string;
};

export async function generateSpeech(
  text: string,
  options: SpeechGenerationOptions = {},
): Promise<{ buffer: Buffer; mimeType: string; voice: string } | null> {
  const client = getOpenAIClient();
  if (!client) {
    return null;
  }

  const voice = options.voice ?? "alloy";
  const format = options.format ?? "mp3";
  const model = options.model ?? "gpt-4o-mini-tts";

  try {
    const response = await client.audio.speech.create({
      model,
      voice,
      input: text,
      ...(format !== "mp3" ? { response_format: format } : {}),
    } as any);

    // In Node.js SDK, response is a Web API Response-like object
    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const mimeType =
      format === "wav"
        ? "audio/wav"
        : format === "ogg"
          ? "audio/ogg"
          : format === "flac"
            ? "audio/flac"
            : "audio/mpeg";

    return { buffer, mimeType, voice };
  } catch (error) {
    console.error("[ai] Error generating speech", error);
    return null;
  }
}

/**
 * Extrait le texte d'une image ou d'un PDF en utilisant OpenAI Vision
 */
export async function extractTextWithVision(
  imageBuffer: Buffer,
  mimeType: string = "image/jpeg",
  options?: { prompt?: string; maxTokens?: number },
): Promise<string | null> {
  const client = getOpenAIClient();
  if (!client) {
    console.warn("[openai-vision] OpenAI client not available");
    return null;
  }

  try {
    // Convertir le buffer en base64
    const base64Image = imageBuffer.toString("base64");
    const dataUrl = `data:${mimeType};base64,${base64Image}`;
    const prompt =
      options?.prompt ||
      "Extrais tout le texte visible dans cette image ou ce document. Retourne uniquement le texte extrait, sans commentaires ni explications. Préserve la structure et les sauts de ligne du texte original.";

    const response = await client.chat.completions.create({
      model: "gpt-4o", // gpt-4o supporte les images
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: prompt,
            },
            {
              type: "image_url",
              image_url: {
                url: dataUrl,
              },
            },
          ],
        },
      ],
      max_tokens: options?.maxTokens || 4000,
    });

    const extractedText = response.choices[0]?.message?.content;
    if (!extractedText) {
      console.log("[openai-vision] No text extracted");
      return null;
    }

    console.log("[openai-vision] Text extracted successfully, length:", extractedText.length);
    return extractedText.trim();
  } catch (error) {
    console.error("[openai-vision] Error extracting text:", error);
    return null;
  }
}

