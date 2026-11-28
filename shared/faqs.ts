export interface Faq {
  question: string;
  answer: string;
  /** Optional internal link rendered after the answer. Anchor text should be
   *  an exact-match keyword (e.g. an artist's full name) — that is the point
   *  of adding it (#539). */
  link?: {
    text: string;
    href: string;
  };
}

export const FAQS: Faq[] = [
  {
    question: "O que é o Alem Dart?",
    answer:
      "OAlem Dart é uma galeria de arte virtual e mercado onde pode explorar obras originais num museu 3D imersivo e ligar-se directamente aos artistas por trás delas.",
  },
  {
    question: "Quem pode vender arte no Alem Dart?",
    answer:
      "Qualquer artista com um perfil verificado pode listar obras originais, gravuras e edições. Os artistas mantêm controlo total do seu catálogo e dos seus preços.",
  },
  {
    question: "OAlem Dart cobra comissão?",
    answer:
      "Não. OAlem Dart não cobra comissão sobre as vendas \u2014 os artistas ficam com 100% do preço de venda.",
  },
  {
    question: "Como compro uma obra?",
    answer:
      "OAlem Dart não intermedeia vendas. Quando encontrar uma peça do seu interesse, contacte o artista através da plataforma \u2014 ele combina consigo o pagamento e o envio directamente.",
  },
  {
    question: "Como é feito o envio da obra?",
    answer:
      "O envio é combinado entre si e o artista. O artista embala e despacha a obra e partilha directamente quaisquer detalhes de seguimento.",
  },
  {
    question: "Quem é Alexandra Constantin?",
    answer:
      "Alexandra Constantin é uma pintora em vidro reverso em exposição no Alem Dart, a trabalhar a partir dos Países Baixos. Explore as suas obras originais e leia a sua história no perfil de artista:",
    link: {
      text: "Alexandra Constantin",
      href: "/artists/alexandra-constantin-4493f600",
    },
  },
];