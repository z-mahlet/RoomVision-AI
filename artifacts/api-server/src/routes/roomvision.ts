import { GoogleGenAI, Modality } from "@google/genai";
import { GenerateRoomDesignBody, GenerateRoomDesignResponse } from "@workspace/api-zod";
import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();
const model = "gemini-2.5-flash-image";
const generationLimit = 6;
const generationWindowMs = 10 * 60 * 1000;
const generationRequests = new Map<string, number[]>();

function consumeGenerationSlot(req: Request, res: Response): boolean {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || "unknown";
  const recent = (generationRequests.get(key) ?? []).filter(
    (timestamp) => now - timestamp < generationWindowMs,
  );

  if (recent.length >= generationLimit) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((recent[0] + generationWindowMs - now) / 1000),
    );
    res.setHeader("Retry-After", String(retryAfterSeconds));
    res.status(429).json({
      error: "You’ve reached the short-term design limit. Please try again in a few minutes.",
    });
    return false;
  }

  recent.push(now);
  generationRequests.set(key, recent);
  if (generationRequests.size > 1000) {
    for (const [client, timestamps] of generationRequests) {
      if (timestamps.every((timestamp) => now - timestamp >= generationWindowMs)) {
        generationRequests.delete(client);
      }
    }
  }
  return true;
}

function buildDesignPrompt(input: {
  roomType: string;
  transformationMode: string;
  style: string;
  instructions?: string;
  budgetAmount?: number;
  currency?: string;
}): string {
  const modeInstruction =
    input.transformationMode === "room-improvement"
      ? "Improve this exact room while keeping its existing furniture and major room elements recognizable. Make only thoughtful, achievable changes."
      : "Create a complete redesign of this exact room. Furniture and decor may change, but preserve the room's recognizable architecture.";

  const budgetInstruction =
    input.budgetAmount === undefined
      ? ""
      : `Treat ${input.currency ?? "USD"} ${input.budgetAmount} as a design-direction budget, favoring choices that feel appropriate to that constraint. It is not a shopping quote.`;

  return [
    "Edit the attached photograph into a photorealistic interior design concept. This must remain the user's actual room, not a different room.",
    `Room type: ${input.roomType.replaceAll("-", " ")}.`,
    modeInstruction,
    `Interior design style: ${input.style}.`,
    "Preserve the room's camera viewpoint, dimensions, walls, windows, doors, ceiling, and architectural structure. Keep the same room type. Do not add people, text, labels, watermarks, or unrelated objects.",
    input.instructions ? `User preferences: ${input.instructions}` : "",
    budgetInstruction,
    "Return a single realistic edited image. Any accompanying text should be a brief, optional design note only.",
  ]
    .filter(Boolean)
    .join("\n");
}

router.post("/roomvision/generate", async (req, res) => {
  const parsed = GenerateRoomDesignBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Add a supported room photo and complete the design choices." });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: "Image generation is not configured yet." });
    return;
  }

  const input = parsed.data;
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(input.imageBase64)) {
    res.status(400).json({ error: "That photo could not be read. Choose a JPEG, PNG, or WebP image and try again." });
    return;
  }
  if (!consumeGenerationSlot(req, res)) return;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: "user",
          parts: [
            { text: buildDesignPrompt(input) },
            { inlineData: { mimeType: input.mimeType, data: input.imageBase64 } },
          ],
        },
      ],
      config: { responseModalities: [Modality.TEXT, Modality.IMAGE] },
    });

    const parts = response.candidates?.[0]?.content?.parts ?? [];
    const imagePart = parts.find((part) => part.inlineData?.data);
    if (!imagePart?.inlineData?.data) {
      res.status(502).json({ error: "The image service did not return a redesign. Please try again." });
      return;
    }

    const result = GenerateRoomDesignResponse.parse({
      imageBase64: imagePart.inlineData.data,
      mimeType: imagePart.inlineData.mimeType ?? "image/png",
      note: "AI-generated visual concept. Actual materials and costs may differ.",
    });
    res.json(result);
  } catch (error) {
    req.log.warn(
      { errorType: error instanceof Error ? error.name : "UnknownError" },
      "Room redesign generation failed",
    );
    res.status(502).json({ error: "We couldn't create that redesign just now. Please try again." });
  }
});

export default router;
