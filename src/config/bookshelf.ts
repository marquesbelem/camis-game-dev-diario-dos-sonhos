import { SITE_CONFIG, isPlaceholderValue } from "./site";

/**
 * Estantes da Guilda (bookShelves) — curadoria de livros com link de afiliado Amazon.
 *
 * Regras (references/ethical-monetization.md):
 * - Só recomende livros que você realmente leu/recomendaria; resenha prática e honesta.
 * - Link: https://www.amazon.com.br/dp/<ASIN>?tag=<SEU-TAG-ASSOCIADO> (ou link curto de afiliado).
 * - Livros com link placeholder NÃO são renderizados.
 * - Ordene por relevância ao contexto, nunca por comissão.
 * - Textos (título da estante, "Por que ajuda aqui", "Ideal para") vêm do dicionário i18n.
 */
export interface ShelfBook {
  id: string;
  title: string;
  author: string;
  affiliateUrl: string;
  /** Chave i18n: "Por que ajuda aqui" (1–2 frases). */
  whyKey: string;
  /** Chave i18n: "Ideal para" (perfil). */
  forKey: string;
}

export interface Bookshelf {
  id: string;
  /** Chave i18n do tema da estante. */
  themeKey: string;
  books: ShelfBook[];
}

export const AMAZON_ASSOCIATE_TAG =
  process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG || "";

/** Monta um link de produto Amazon com a tag de associado (se configurada). */
export function amazonProductUrl(asin: string, domain = "amazon.com.br"): string {
  const base = `https://www.${domain}/dp/${asin}`;
  return AMAZON_ASSOCIATE_TAG ? `${base}?tag=${AMAZON_ASSOCIATE_TAG}` : base;
}

export const BOOKSHELVES: Bookshelf[] = [
  {
    id: "sonhos-espiritualidade",
    themeKey: "shelf.theme_dreams",
    books: [
      {
        id: "sonhos-mediunidade-umbanda",
        title: SITE_CONFIG.book.title,
        author: SITE_CONFIG.book.author,
        affiliateUrl: SITE_CONFIG.book.affiliateUrl,
        whyKey: "shelf.book_sonhos_why",
        forKey: "shelf.book_sonhos_for",
      },
      // Adicione aqui outros livros que você realmente recomenda, por exemplo:
      // {
      //   id: "meu-livro",
      //   title: "Título",
      //   author: "Autor(a)",
      //   affiliateUrl: amazonProductUrl("ASIN_AQUI"),
      //   whyKey: "shelf.book_meu-livro_why",
      //   forKey: "shelf.book_meu-livro_for",
      // },
    ],
  },
];

export function getPublishableShelves(): Bookshelf[] {
  return BOOKSHELVES.map((shelf) => ({
    ...shelf,
    books: shelf.books.filter((book) => !isPlaceholderValue(book.affiliateUrl)),
  })).filter((shelf) => shelf.books.length > 0);
}
