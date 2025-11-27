import { GoogleGenAI } from "@google/genai";
import { Transaction, AccountSummary } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
};

export const analyzeFinancialReport = async (
  reportName: string,
  data: (Transaction | AccountSummary)[],
  context: string
): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "API Key not configured. Please check your environment settings.";

  // Summarize data to avoid token limits. We send grouped totals.
  const summary = data.reduce((acc, curr) => {
    const key = curr.account;
    if (!acc[key]) acc[key] = { debit: 0, credit: 0, count: 0 };
    acc[key].debit += curr.debit;
    acc[key].credit += curr.credit;
    acc[key].count += 1;
    return acc;
  }, {} as Record<string, { debit: number; credit: number; count: number }>);

  const prompt = `
    You are a senior financial controller and auditor.
    Analyze the following summarized data for the report: "${reportName}".
    Context: ${context}

    Data Summary (JSON):
    ${JSON.stringify(summary, null, 2)}

    Please provide:
    1. An executive summary of the financial health based on these figures.
    2. Identify 3 potential anomalies or areas requiring investigation (e.g., unusually high expenses, imbalances).
    3. Suggest one strategic financial move.

    Format the output in clean Markdown. Keep it professional and concise.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "No analysis generated.";
  } catch (error) {
    console.error("AI Analysis failed:", error);
    return "Failed to generate analysis. Please try again later.";
  }
};