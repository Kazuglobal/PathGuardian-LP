import "server-only";

import { QuestionStatus } from "@prisma/client";

import type { Locale } from "@/app/i18n/settings";
import { prisma } from "@/lib/prisma";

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

export async function askQuestion({
  visitorId,
  prompt,
  locale,
  productId,
}: AskQuestionInput): Promise<QuestionPayload> {
  const normalisedPrompt = prompt.trim();
  if (!normalisedPrompt) {
    throw new Error("Prompt cannot be empty");
  }

  const question = await prisma.question.create({
    data: {
      visitorId,
      prompt: normalisedPrompt,
      productId: productId ?? null,
      status: QuestionStatus.OPEN,
    },
  });

  const answer = await generateAnswerStub({
    prompt: normalisedPrompt,
    locale,
  });

  const updated = await prisma.question.update({
    where: { id: question.id },
    data: {
      answer,
      status: QuestionStatus.ANSWERED,
      modelUsed: "stub:fallback",
      answeredAt: new Date(),
    },
  });

  return {
    id: updated.id,
    prompt: updated.prompt,
    answer: updated.answer,
    status: updated.status,
  };
}

export async function listRecentQuestions(visitorId: string, limit = 5) {
  if (!visitorId) {
    return [];
  }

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
  }));
}

async function generateAnswerStub({
  prompt,
  locale,
}: {
  prompt: string;
  locale: Locale;
}) {
  const templates: Record<Locale, string> = {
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
  };

  const template = templates[locale] ?? templates.ja;
  return template.replace("{prompt}", prompt);
}
