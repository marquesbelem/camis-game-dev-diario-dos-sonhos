import type { Metadata } from "next";
import { CecGuideContent } from "@/components/CecGuideContent";
import { SITE_CONFIG } from "@/config/site";

export const metadata: Metadata = {
  title: "Guia da Escala CEC (Clareza, Emoção e Confirmação)",
  description:
    "Entenda como funciona a Escala CEC, a Bússola dos 3 Cs e o registro matinal de sonhos inspirados no livro Sonhos e Mediunidade na Umbanda, de Rodrigo Queiroz.",
  alternates: {
    canonical: "/guia-escala-cec",
  },
  openGraph: {
    type: "article",
    locale: SITE_CONFIG.locale,
    url: `${SITE_CONFIG.url}/guia-escala-cec`,
    siteName: SITE_CONFIG.shortName,
    title: "Guia da Escala CEC — Diário dos Sonhos",
    description:
      "Entenda como funciona a Escala CEC, a Bússola dos 3 Cs e o registro matinal de sonhos inspirados no livro Sonhos e Mediunidade na Umbanda, de Rodrigo Queiroz.",
    images: [
      {
        url: "/og-banner.png",
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Diário dos Sonhos — Escala CEC | Desenvolvido por Camis GameDev",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Guia da Escala CEC — Diário dos Sonhos",
    description:
      "Entenda como funciona a Escala CEC, a Bússola dos 3 Cs e o registro matinal de sonhos inspirados no livro Sonhos e Mediunidade na Umbanda, de Rodrigo Queiroz.",
    images: [
      {
        url: "/og-banner.png",
        width: 1200,
        height: 630,
        alt: "Diário dos Sonhos — Escala CEC | Desenvolvido por Camis GameDev",
      },
    ],
  },
};

const FAQ_ITEMS = [
  {
    q: "Para que serve a Escala CEC no Diário dos Sonhos?",
    a: "A Escala CEC (Clareza, Emoção e Confirmação) oferece um critério estruturado de 0 a 15 pontos para ajudar o sonhador a diferenciar sonhos comuns do processamento cotidiano de possíveis vivências ou comunicações espirituais.",
  },
  {
    q: "Um sonho isolado com pontuação alta já confirma uma orientação espiritual?",
    a: "Não necessariamente. A maturidade espiritual recomenda observar recorrências ao longo de 3 a 7 dias e buscar confirmação prática ou orientação junto à liderança do terreiro antes de tomar decisões importantes.",
  },
  {
    q: "Meus registros ficam salvos na internet ou em algum servidor?",
    a: "Não. Todos os seus sonhos são armazenados exclusivamente no seu próprio navegador, com opção de exportar e importar backup em JSON a qualquer momento.",
  },
  {
    q: "A plataforma tem alguma relação comercial com a obra original?",
    a: "Esta é uma ferramenta gratuita, independente e sem fins lucrativos, criada como apoio prático de estudo inspirada no livro Sonhos e Mediunidade na Umbanda, de Rodrigo Queiroz.",
  },
];

export default function GuiaEscalaCecPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <CecGuideContent />
    </>
  );
}
