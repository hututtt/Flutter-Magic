export interface EnhanceRequest {
  apiKey: string;
  baseUrl: string;
  model: string;
  prompt: string;
  base64Image: string; // without data:image/jpeg;base64,
  mimeType: string;
}

export async function enhanceImage({ apiKey, baseUrl, model, prompt, base64Image, mimeType }: EnhanceRequest): Promise<string> {
  const url = `${baseUrl}/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ["IMAGE"],
      },
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `API Error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  const inlineData = data?.candidates?.[0]?.content?.parts?.find((p: any) => p.inlineData?.data)?.inlineData;
  
  if (!inlineData?.data) {
    throw new Error("API did not return an image. Ensure the model supports image generation.");
  }

  return `data:${inlineData.mimeType || "image/jpeg"};base64,${inlineData.data}`;
}

export async function getAvailableModels(apiKey: string, baseUrl: string) {
  const url = `${baseUrl}/v1beta/models?key=${apiKey}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("获取模型失败，请检查 API Key 和 Base URL。");
  }
  const data = await response.json();
  return data.models || [];
}
