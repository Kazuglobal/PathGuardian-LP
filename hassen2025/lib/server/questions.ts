import "server-only";

import { QuestionStatus } from "@prisma/client";

import type { Locale } from "@/app/i18n/settings";
import { prisma } from "@/lib/prisma";
import { findKnowledgeSnippets } from "@/lib/server/knowledge";
import {
  searchProducts,
  type ProductSearchResult,
} from "@/lib/server/products";

type AskQuestionInput = {
  visitorId: string;
  prompt: string;
  locale: Locale;
  productId?: string | null;
};

export type QuestionPayload = {
  id: string;
  prompt: string;
  answer: string | null;
  status: QuestionStatus;
};

export type AskQuestionResult = {
  question: QuestionPayload;
  recommendations: ProductSearchResult[];
};

type GeneratedAnswer = {
  text: string;
  source: "knowledge" | "fallback";
};

const knowledgeIntro: Record<Locale, string> = {
  ja: "",
  en: "",
  "zh-hans": "",
  "zh-hant": "",
  ko: "",
  th: "",
  fr: "",
  es: "",
  de: "",
  it: "",
};

const knowledgeOutro: Record<Locale, string> = {
  ja: "\n\nほかにも気になることがあれば、お気軽にお尋ねください。",
  en: "\n\nFeel free to ask if you have any other questions!",
  "zh-hans": "\n\n如有其他问题，欢迎随时询问。",
  "zh-hant": "\n\n如有其他問題，歡迎隨時詢問。",
  ko: "\n\n다른 궁금한 점이 있으시면 언제든 물어보세요.",
  th: "\n\nหากมีคำถามอื่นๆ สอบถามได้ตลอดเวลาครับ",
  fr: "\n\nN'hésitez pas si vous avez d'autres questions !",
  es: "\n\n¡No dudes en preguntar si tienes otras dudas!",
  de: "\n\nWenn du weitere Fragen hast, frag gerne nach!",
  it: "\n\nSe hai altre domande, chiedi pure!",
};

export async function askQuestion({
  visitorId,
  prompt,
  locale,
  productId,
}: AskQuestionInput): Promise<AskQuestionResult> {
  const normalisedPrompt = prompt.trim();
  if (!normalisedPrompt) {
    throw new Error("Prompt cannot be empty");
  }

  let questionId = crypto.randomUUID();
  let persisted = true;

  try {
    const question = await prisma.question.create({
      data: {
        visitorId,
        prompt: normalisedPrompt,
        productId: productId ?? null,
        status: QuestionStatus.OPEN,
      },
    });
    questionId = question.id;
  } catch (error) {
    persisted = false;
    console.warn("[questions] Failed to persist question, using fallback id", error);
  }

  const generated = await generateAnswerStub({
    prompt: normalisedPrompt,
    locale,
  });

  let recommendations: ProductSearchResult[] = [];
  try {
    recommendations = await searchProducts(locale, normalisedPrompt, 1);
  } catch (error) {
    console.warn("[questions] Failed to build product recommendations", error);
  }

  const finalAnswerText =
    recommendations.length > 0
      ? `${generated.text}\n\n${formatRecommendationSummary(locale, recommendations)}`
      : generated.text;

  if (persisted) {
    try {
      const updated = await prisma.question.update({
        where: { id: questionId },
        data: {
          answer: finalAnswerText,
          status: QuestionStatus.ANSWERED,
          modelUsed:
            generated.source === "knowledge" ? "stub:knowledge" : "stub:fallback",
          answeredAt: new Date(),
        },
      });

      return {
        question: {
          id: updated.id,
          prompt: updated.prompt,
          answer: updated.answer,
          status: updated.status,
        },
        recommendations,
      };
    } catch (error) {
      console.warn("[questions] Failed to update persisted question", error);
    }
  }

  return {
    question: {
      id: questionId,
      prompt: normalisedPrompt,
      answer: finalAnswerText,
      status: QuestionStatus.ANSWERED,
    },
    recommendations,
  };
}

export async function listRecentQuestions(visitorId: string, limit = 5) {
  if (!visitorId) {
    return [];
  }

  try {
    const questions = await prisma.question.findMany({
      where: { visitorId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });

    return questions.map((item) => ({
      id: item.id,
      prompt: item.prompt,
      answer: item.answer,
      status: item.status,
      audioSrc: null,
      audioMimeType: null,
    }));
  } catch (error) {
    console.warn("[questions] Failed to load recent questions, returning empty list", error);
    return [];
  }
}

async function generateAnswerStub({
  prompt,
  locale,
}: {
  prompt: string;
  locale: Locale;
}): Promise<GeneratedAnswer> {
  const knowledgeSnippets = await findKnowledgeSnippets(prompt, 1, locale);
  if (knowledgeSnippets.length > 0) {
    return {
      text: formatKnowledgeAnswer(locale, knowledgeSnippets),
      source: "knowledge",
    };
  }

  const templates: Record<Locale, string> & Record<"vi", string> = {
    ja: "ご質問ありがとうございます。「{prompt}」についての詳細な回答は開発中ですが、順次AI応答を実装予定です。公式サイトやスタッフまでお気軽にお問い合わせください。",
    en: "Thanks for asking! We're still training our AI for the question \"{prompt}\". In the meantime, please consult the tasting notes or reach out to our team.",
    "zh-hans": "感谢你的提问！针对“{prompt}”的AI答复仍在训练中，建议先参考品饮笔记或联系工作人员。",
    "zh-hant": "感謝你的提問！針對「{prompt}」的 AI 回應仍在調校中，建議先參考品飲筆記或洽詢工作人員。",
    ko: "\"{prompt}\" 질문을 남겨 주셔서 감사합니다. AI 답변 기능은 준비 중이니, 우선 테이스팅 노트나 스태프 안내를 참고해 주세요.",
    th: "ขอบคุณสำหรับคำถาม “{prompt}” ระบบ AI ยังอยู่ระหว่างการพัฒนา กรุณาอ้างอิงบันทึกรสชาติหรือสอบถามทีมงานได้เลยครับ",
    fr: "Merci pour votre question « {prompt} ». Notre réponse automatisée est encore en préparation ; n’hésitez pas à consulter les notes de dégustation ou à contacter notre équipe.",
    es: "¡Gracias por tu pregunta “{prompt}”! El asistente inteligente todavía se está entrenando; consulta las notas de cata o contáctanos directamente.",
    de: "Danke für deine Frage „{prompt}“. Die KI-Antwort wird noch trainiert – sieh dir vorerst die Verkostungsnotizen an oder kontaktiere unser Team.",
    it: "Grazie per la domanda \"{prompt}\". Stiamo ancora perfezionando la risposta AI; consulta intanto le note di degustazione o contatta il nostro team.",
    vi: "Cảm ơn bạn đã đặt câu hỏi “{prompt}”. Trí tuệ nhân tạo vẫn đang được hoàn thiện; vui lòng tham khảo ghi chú thử nếm hoặc liên hệ đội ngũ của chúng tôi.",
  };

  const template = templates[locale] ?? templates.en;
  return {
    text: template.replace("{prompt}", prompt),
    source: "fallback",
  };
}

function formatKnowledgeAnswer(locale: Locale, snippets: string[]): string {
  const intro = knowledgeIntro[locale] ?? knowledgeIntro.en;
  const outro = knowledgeOutro[locale] ?? knowledgeOutro.en;

  // スニペットをより自然な形式に整形
  const formatted = snippets
    .map((snippet) => {
      // タイトル行と本文を分離
      const lines = snippet
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => {
          // 追加フィルター：HTMLタグを含む行を除外
          if (/<[^>]+>/.test(line)) return false;
          // プレースホルダーや画像関連を除外
          if (line.includes('placehold') || line.includes('※画像')) return false;
          // 価格情報を除外
          if (/\d+ml\s+\d+.*円/.test(line)) return false;
          return line.length > 0;
        });
      
      if (lines.length === 0) return "";
      
      // タイトル行（最初の行）は太字マーカーを削除してそのまま使用
      const title = lines[0].replace(/\*\*/g, "").replace(/^###?\s*/, "");
      const content = lines.slice(1);
      
      // より会話的なフォーマットに変換
      if (content.length === 0) {
        return title;
      }
      
      // 箇条書きをより自然な形式に
      const formattedContent = content
        .map((line) => {
          // Markdown記号を削除
          line = line.replace(/^[-*•]\s+/, "").trim();
          line = line.replace(/\*\*/g, "");
          return line;
        })
        .filter((line) => line.length > 0)
        .join("\n");
      
      return `${title}\n\n${formattedContent}`;
    })
    .filter(Boolean)
    .join("\n\n");

  // イントロがある場合のみ改行を追加
  const parts = [intro, formatted, outro].filter(Boolean);
  return parts.join(intro ? "\n\n" : "");
}

const recommendationHeading: Record<Locale, string> = {
  ja: "\n\nこちらの商品もおすすめです：",
  en: "\n\nYou might also like:",
  "zh-hans": "\n\n您可能也喜欢：",
  "zh-hant": "\n\n您可能也喜歡：",
  ko: "\n\n이런 제품도 추천드립니다:",
  th: "\n\nคุณอาจสนใจ:",
  fr: "\n\nVous pourriez aussi aimer :",
  es: "\n\nTambién te puede gustar:",
  de: "\n\nDas könnte dir auch gefallen:",
  it: "\n\nPotrebbero interessarti anche:",
};

function formatRecommendationSummary(
  locale: Locale,
  recommendations: ProductSearchResult[],
): string {
  if (recommendations.length === 0) {
    return "";
  }

  const heading = recommendationHeading[locale] ?? recommendationHeading.en;
  const bullet = locale === "ja" || locale.startsWith("zh") ? "・" : "- ";

  const lines = recommendations.map(
    (item) => `${bullet}${item.name} — ${item.shortDescription}`,
  );

  return [heading, ...lines].join("\n");
}
