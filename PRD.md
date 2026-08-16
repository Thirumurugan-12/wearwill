# WearWell — Product Requirements Document

**Version:** 0.1 (hackathon MVP)  
**Platform:** Responsive web app, optimized for desktop Chrome and mobile browsers  
**Hackathon track:** Skin AI + Apparel Virtual Try-On
**Design system:** Astryx is the visual source of truth for interface foundations and components.

## 1. Product summary

WearWell is a skin-aware fashion-confidence assistant. A shopper uploads a selfie, shares an occasion and style preferences, then receives a small, explainable set of outfit recommendations and sees their top choice on themselves through virtual try-on.

The product connects two decisions that are normally separate: *how I feel about my skin today* and *what I feel confident wearing today*. It is a shopping-confidence tool, **not** a medical diagnostic or treatment product.

## 2. Problem

Online apparel shoppers cannot reliably tell whether an outfit will suit their current appearance, especially on days when they feel self-conscious about visible redness, acne, texture, or dark spots. Static product photos and generic recommendations create uncertainty, abandoned carts, and returns.

## 3. Target user

**Primary user:** A 20–35-year-old online apparel shopper choosing an outfit for a high-confidence occasion (interview, date, wedding, work event) who wants a quick and private answer before purchasing.

**Retail buyer/user:** A fashion retailer seeking better conversion and fewer avoidable returns through personalized virtual styling.

## 4. Goals and success measures

### MVP goals

1. Demonstrate a coherent, end-to-end Skin AI + Apparel VTO experience.
2. Deliver an understandable recommendation in under two minutes.
3. Make the value immediately clear: analyse → recommend → try on → save/buy.

### Pilot metrics to validate

| Metric | Target |
| --- | ---: |
| Try-on → add-to-bag conversion | +15% vs. non-personalized flow |
| Apparel return rate | -8% |
| Time to select a look | -30% |
| Saved looks per active user | 3+ |

These are validation targets, not claimed results.

## 5. Core user journey

1. **Landing:** The user sees a simple promise: “Find an outfit you feel good wearing today.”
2. **Consent and selfie:** They accept photo-processing consent and upload/take a well-lit, front-facing selfie.
3. **Skin snapshot:** WearWell sends the image to YouCam Skin AI and displays a considerate visual summary. It never labels the user with a condition or offers treatment advice.
4. **Intent:** The user picks an occasion, preferred style, and optional comfort preferences (e.g. breathable fabrics, coverage preference).
5. **Recommendations:** The app selects three garments from a small curated catalog and explains each recommendation in plain language.
6. **Virtual try-on:** The user chooses an item and generates an Apparel VTO result on their selfie.
7. **Outcome:** They save the “confidence look” or use a demo add-to-bag action. A final screen states the personal and retailer benefit.

## 6. Functional requirements

### Required for the demo

- Responsive, polished landing page and guided flow.
- Client-side image validation: JPG/PNG/WEBP, size limit, helpful quality guidance.
- Explicit consent checkbox before processing an image.
- Server-side YouCam API integration; API key must never be sent to the browser.
- Skin-analysis job creation and status polling.
- Curated catalog of 20–30 garments with image, category, occasion, color family, fit/style tags, material/comfort tags, and price.
- Deterministic recommendation engine that returns three results plus human-readable reasons.
- Apparel VTO job creation and status polling for a selected garment.
- Result screen with save-look and demo add-to-bag interactions.
- Friendly loading, retry, empty, and API-error states.
- Privacy notice and clear “not medical advice” wording.

### Nice-to-have only if time remains

- Shareable look link.
- Compare two VTO results side by side.
- Lightweight retailer-insights page using only aggregate mock data.
- User session persistence using local storage.

## 7. Non-functional requirements

- No API keys, uploaded images, or raw analysis responses committed to Git.
- Default to ephemeral processing: do not persist selfie uploads or YouCam response URLs beyond the active demo session.
- Accessible keyboard navigation, visible focus states, labels, and meaningful image alt text.
- Graceful API timeouts, polling limits, and retry behaviour.
- Works in the current Chrome app window and at a 390 px mobile width.

## 8. Recommendation logic (MVP)

The recommendation engine is intentionally transparent—not a black-box beauty score.

Inputs:

- Occasion
- Style preference
- Coverage/comfort preference
- YouCam Skin AI response, normalized into a small set of visual-context signals
- Garment metadata

Output:

- Three ranked items
- One or two reason chips per item, such as “interview-appropriate,” “matches your minimal style,” or “breathable cotton blend.”

Skin data influences suggestions only as a *presentation-context signal*. The UI must avoid claims such as “this treats acne” or “this is medically suitable for eczema.”

## 9. Data model (MVP)

```ts
type Garment = {
  id: string;
  name: string;
  imageUrl: string;
  category: "top" | "dress" | "jacket";
  occasionTags: string[];
  styleTags: string[];
  colorFamily: string;
  comfortTags: string[];
  price: number;
};

type StyleProfile = {
  occasion: "interview" | "date" | "wedding" | "work" | "everyday";
  style: "minimal" | "classic" | "bold" | "soft";
  coverage: "open" | "balanced" | "more-coverage";
  comfort: string[];
};
```

## 10. Technical architecture

```text
Browser (Next.js UI)
  ├─ uploads selfie / collects preferences
  └─ calls internal API routes only
             ↓
Next.js server routes
  ├─ validate request and manage async polling
  ├─ call YouCam File API + Skin AI task
  ├─ call YouCam Apparel VTO task
  └─ return only the data needed by the UI
             ↓
YouCam API (Bearer API key kept server-side)
```

## 11. Out of scope

- Medical diagnosis, treatment, prescriptions, or health recommendations.
- Accounts, payments, inventory synchronization, real checkout, or production retailer integrations.
- A general-purpose AI chatbot.
- Training a custom ML model.

## 12. Submission strategy

The three-minute demo should show: a relatable shopping problem, live Skin AI processing, transparent recommendations, live Apparel VTO, and a measurable retail outcome. Include a public repository, README setup instructions, deployed demo URL, screenshots, and an unlisted/public video as required by the hackathon.
