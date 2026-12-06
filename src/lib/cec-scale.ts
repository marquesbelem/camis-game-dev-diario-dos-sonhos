import type { Language } from "@/i18n/I18nProvider";
import type {
  CecClassification,
  CecLevelOption,
  ClarityScore,
  ConfirmationScore,
  EmotionScore,
} from "./types";

export const CLARITY_OPTIONS: CecLevelOption<ClarityScore>[] = [
  {
    value: 1,
    label: "Fragmentos soltos",
    description: "Lembranças breves ou imagens desconexas ao acordar.",
  },
  {
    value: 2,
    label: "Sequência difusa",
    description: "Possui início, meio e fim, porém com cenários embaralhados.",
  },
  {
    value: 3,
    label: "Nitidez moderada",
    description: "Cenas reconhecíveis e boa retenção dos elementos centrais.",
  },
  {
    value: 4,
    label: "Narrativa definida",
    description: "Fluxo coerente com diálogos, símbolos ou orientações claras.",
  },
  {
    value: 5,
    label: "Vivacidade plena",
    description:
      "Riqueza sensorial (visão, som ou percepção) e sentido compreensível.",
  },
];

const CLARITY_OPTIONS_EN: CecLevelOption<ClarityScore>[] = [
  {
    value: 1,
    label: "Loose fragments",
    description: "Brief memories or disconnected images upon waking.",
  },
  {
    value: 2,
    label: "Hazy sequence",
    description: "Has a beginning, middle, and end, though with shifting scenes.",
  },
  {
    value: 3,
    label: "Moderate sharpness",
    description: "Recognizable scenes and good retention of core elements.",
  },
  {
    value: 4,
    label: "Defined narrative",
    description: "Coherent flow with clear dialogues, symbols, or guidance.",
  },
  {
    value: 5,
    label: "Full vividness",
    description:
      "Sensory richness (sight, sound, or perception) and clear meaning.",
  },
];

export const EMOTION_OPTIONS: CecLevelOption<EmotionScore>[] = [
  {
    value: 1,
    label: "Neutra",
    description: "Despertar tranquilo, sem carga emocional marcante.",
  },
  {
    value: 2,
    label: "Sutil",
    description: "Impressão afetiva leve que logo se dissipa.",
  },
  {
    value: 3,
    label: "Moderada",
    description: "Sensação clara de paz, alegria, alerta ou apreensão.",
  },
  {
    value: 4,
    label: "Intensa",
    description: "Impacto profundo ao acordar, com choro, arrepio ou comoção.",
  },
  {
    value: 5,
    label: "Duradoura",
    description: "Ressoa fortemente no corpo e na mente por várias horas.",
  },
];

const EMOTION_OPTIONS_EN: CecLevelOption<EmotionScore>[] = [
  {
    value: 1,
    label: "Neutral",
    description: "Calm awakening with no noticeable emotional weight.",
  },
  {
    value: 2,
    label: "Subtle",
    description: "Light affective impression that fades quickly.",
  },
  {
    value: 3,
    label: "Moderate",
    description: "Clear feeling of peace, joy, alertness, or apprehension.",
  },
  {
    value: 4,
    label: "Intense",
    description: "Deep impact upon waking, with tears, chills, or emotion.",
  },
  {
    value: 5,
    label: "Lasting",
    description: "Resonates strongly in body and mind for several hours.",
  },
];

export const CONFIRMATION_OPTIONS: CecLevelOption<ConfirmationScore>[] = [
  {
    value: 0,
    label: "Sem confirmação ainda",
    description: "Recém-registrado ou sem convergência observada até agora.",
  },
  {
    value: 1,
    label: "Símbolo significativo",
    description: "Um elemento pessoal marcante voltou a chamar atenção.",
  },
  {
    value: 2,
    label: "Leve convergência",
    description: "Pequena repetição onírica ou sincronia no cotidiano.",
  },
  {
    value: 3,
    label: "Múltiplas pistas",
    description: "Dois ou mais sinais apontando na mesma direção.",
  },
  {
    value: 4,
    label: "Validação em terreiro",
    description:
      "Confirmação objetiva junto à casa, dirigente ou orientação espiritual.",
  },
  {
    value: 5,
    label: "Resultado prático",
    description:
      "Desdobramento concreto que trouxe paz, ordem ou solução real.",
  },
];

const CONFIRMATION_OPTIONS_EN: CecLevelOption<ConfirmationScore>[] = [
  {
    value: 0,
    label: "No confirmation yet",
    description: "Newly logged or no convergence observed so far.",
  },
  {
    value: 1,
    label: "Meaningful symbol",
    description: "A personally significant element stood out again.",
  },
  {
    value: 2,
    label: "Slight convergence",
    description: "Minor dream repetition or everyday synchronicity.",
  },
  {
    value: 3,
    label: "Multiple clues",
    description: "Two or more signs pointing in the same direction.",
  },
  {
    value: 4,
    label: "Terreiro validation",
    description:
      "Objective confirmation with your spiritual house, elder, or guide.",
  },
  {
    value: 5,
    label: "Practical outcome",
    description:
      "Concrete unfolding that brought peace, order, or real resolution.",
  },
];

export const PRE_SLEEP_SUGGESTIONS = [
  "Sereno(a)",
  "Em prece / firmeza",
  "Preocupado(a)",
  "Ansioso(a)",
  "Agitado(a)",
  "Mente dispersa",
] as const;

export const NOTABLE_MARKER_SUGGESTIONS = [
  "Presença de Guia/Entidade",
  "Presença de Orixá",
  "Mensagem ou conselho",
  "Consciência no sonho (lúcido)",
  "Sensação física ao acordar",
  "Paralisia do sono",
  "Receio ou sobressalto",
  "Tema sensível (requer validação)",
] as const;

export const WAKE_FEELING_SUGGESTIONS = [
  "Paz",
  "Alegria",
  "Alívio",
  "Gratidão",
  "Confusão",
  "Saudade",
  "Receio",
  "Angústia",
  "Emocionado(a)",
] as const;

const TAG_EN_MAP: Record<string, string> = {
  "Sereno(a)": "Serene",
  "Em prece / firmeza": "In prayer / grounding",
  "Preocupado(a)": "Worried",
  "Ansioso(a)": "Anxious",
  "Agitado(a)": "Restless",
  "Mente dispersa": "Scattered mind",
  "Presença de Guia/Entidade": "Presence of Guide/Entity",
  "Presença de Orixá": "Presence of Orixá",
  "Mensagem ou conselho": "Message or counsel",
  "Consciência no sonho (lúcido)": "Lucid awareness",
  "Sensação física ao acordar": "Physical sensation on waking",
  "Paralisia do sono": "Sleep paralysis",
  "Receio ou sobressalto": "Fear or startle",
  "Tema sensível (requer validação)": "Sensitive topic (needs validation)",
  Paz: "Peace",
  Alegria: "Joy",
  Alívio: "Relief",
  Gratidão: "Gratitude",
  Confusão: "Confusion",
  Saudade: "Longing",
  Receio: "Apprehension",
  Angústia: "Distress",
  "Emocionado(a)": "Moved / emotional",
};

export function translateSuggestionTag(tag: string, lang: Language): string {
  if (lang === "pt") return tag;
  return TAG_EN_MAP[tag] ?? tag;
}

export function getClarityOptions(lang: Language): CecLevelOption<ClarityScore>[] {
  return lang === "en" ? CLARITY_OPTIONS_EN : CLARITY_OPTIONS;
}

export function getEmotionOptions(lang: Language): CecLevelOption<EmotionScore>[] {
  return lang === "en" ? EMOTION_OPTIONS_EN : EMOTION_OPTIONS;
}

export function getConfirmationOptions(
  lang: Language
): CecLevelOption<ConfirmationScore>[] {
  return lang === "en" ? CONFIRMATION_OPTIONS_EN : CONFIRMATION_OPTIONS;
}

export function calculateCecTotal(
  clarity: ClarityScore,
  emotion: EmotionScore,
  confirmation: ConfirmationScore
): number {
  return clarity + emotion + confirmation;
}

export function classifyCecScore(
  total: number,
  lang: Language = "pt"
): CecClassification {
  if (total <= 6) {
    return lang === "en"
      ? {
          category: "comum",
          title: "Ordinary Dream",
          rangeLabel: "0 to 6 points",
          summary:
            "Tends to reflect everyday mental processing, recent memories, and personal symbolism.",
          guidance:
            "Observe without anxiety which personal feelings and symbols appeared. If intense emotional patterns recur, consider speaking with a therapist.",
        }
      : {
          category: "comum",
          title: "Sonho Comum",
          rangeLabel: "0 a 6 pontos",
          summary:
            "Tende a refletir processamento psíquico cotidiano, memórias recentes e simbologia pessoal.",
          guidance:
            "Observe sem ansiedade quais sentimentos e símbolos pessoais apareceram. Caso padrões emocionais intensos se repitam, considere dialogar com apoio terapêutico.",
        };
  }

  if (total <= 10) {
    return lang === "en"
      ? {
          category: "observacao",
          title: "Under Observation",
          rangeLabel: "7 to 10 points",
          summary:
            "Intermediate signal: not yet enough to confirm an isolated spiritual message, but worth tracking.",
          guidance:
            "Revisit this entry in 3 to 7 days. If the theme repeats or converges in daily life or at the terreiro, update the Confirmation score.",
        }
      : {
          category: "observacao",
          title: "Em Observação",
          rangeLabel: "7 a 10 pontos",
          summary:
            "Sinal intermediário: ainda não basta para afirmar comunicação espiritual isolada, mas merece acompanhamento.",
          guidance:
            "Releia este registro entre 3 e 7 dias. Se o tema se repetir ou houver convergência na vida prática ou no terreiro, atualize a nota de Confirmação.",
        };
  }

  return lang === "en"
    ? {
        category: "espiritual",
        title: "Strong Spiritual Sign",
        rangeLabel: "11 to 15 points",
        summary:
          "High convergence across narrative clarity, emotional resonance, and confirmation signs.",
        guidance:
          "Cultivate discernment with humility: validate impressions in community or with your spiritual leadership before making major decisions.",
      }
    : {
        category: "espiritual",
        title: "Forte Indicativo Espiritual",
        rangeLabel: "11 a 15 pontos",
        summary:
          "Alta combinação entre nitidez narrativa, ressonância emocional e sinais de confirmação.",
        guidance:
          "Cultive discernimento com humildade: valide impressões em comunidade ou com sua liderança espiritual antes de tomar decisões importantes.",
      };
}
