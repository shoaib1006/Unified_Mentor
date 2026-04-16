import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const getCommercialInsights = async (stats: any) => {
  if (!process.env.GEMINI_API_KEY) {
    return "API Key not configured. Insights disabled.";
  }

  try {
    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `
        You are a Senior Supply Chain Consultant for APL Logistics. 
        Analyze these performance metrics for customer/product analysis:
        - Total Revenue: $${(stats.totalRevenue / 1000000).toFixed(2)}M
        - Profit Margin: ${stats.avgProfitMargin.toFixed(2)}%
        - Discount Impact: ${stats.discountImpact.toFixed(2)}%

        Provide 3 short, punchy strategic recommendations (max 12 words each).
        Format as clear bullet points.
      `,
    });
    
    return result.text || "No insights available.";
  } catch (error) {
    console.error("Gemini Insight Error:", error);
    return "Error generating insights. System check required.";
  }
};
