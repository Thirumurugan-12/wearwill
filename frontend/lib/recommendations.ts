export type Garment = {
  id: string;
  name: string;
  price: string;
  imageUrl: string;
  garmentCategory: "upper_body" | "full_body";
  occasionTags: string[];
  styleTags: string[];
  comfortTags: string[];
  coverageTags: string[];
  reason: string;
};

const assetUrl = (path: string) => `${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ""}${path}`;

export const catalog: Garment[] = [
  {
    id: "navy-blazer", name: "Navy Tailored Blazer", price: "$84", imageUrl: assetUrl("/demo/navy-blazer.png"), garmentCategory: "upper_body",
    occasionTags: ["Interview", "Work"], styleTags: ["Minimal", "Classic"], comfortTags: ["structured"], coverageTags: ["balanced", "more-coverage"],
    reason: "A composed layer for a clear, professional first impression.",
  },
  {
    id: "oat-wrap-dress", name: "Oat Linen Wrap Dress", price: "$76", imageUrl: assetUrl("/demo/oat-wrap-dress.png"), garmentCategory: "full_body",
    occasionTags: ["Date night", "Wedding guest", "Everyday"], styleTags: ["Soft", "Classic"], comfortTags: ["breathable"], coverageTags: ["balanced"],
    reason: "Soft drape and breathable linen for an easy, refined look.",
  },
  {
    id: "sage-shirt", name: "Sage Cotton Shirt", price: "$52", imageUrl: assetUrl("/demo/sage-cotton-shirt.png"), garmentCategory: "upper_body",
    occasionTags: ["Work", "Everyday"], styleTags: ["Minimal", "Soft"], comfortTags: ["breathable"], coverageTags: ["balanced", "more-coverage"],
    reason: "A calm colour and lightweight cotton for comfortable layering.",
  },
];

export function recommendLooks(occasion: string, style: string, coverage: string, comfort: string): Garment[] {
  return [...catalog].sort((a, b) => score(b) - score(a));

  function score(garment: Garment): number {
    return Number(garment.occasionTags.includes(occasion)) * 3
      + Number(garment.styleTags.includes(style)) * 2
      + Number(garment.coverageTags.includes(coverage))
      + Number(comfort === "no-preference" || garment.comfortTags.includes(comfort));
  }
}

export function recommendationReasons(garment: Garment, occasion: string, style: string, coverage: string, comfort: string): string[] {
  const reasons = [
    garment.occasionTags.includes(occasion) ? `${occasion.toLowerCase()}-ready` : "versatile alternative",
    garment.styleTags.includes(style) ? `${style.toLowerCase()} style` : "considered contrast",
  ];
  if (coverage !== "no-preference" && garment.coverageTags.includes(coverage)) reasons.push(`${coverage.replace("-", " ")} fit`);
  if (comfort !== "no-preference" && garment.comfortTags.includes(comfort)) reasons.push(comfort);
  return reasons.slice(0, 3);
}
