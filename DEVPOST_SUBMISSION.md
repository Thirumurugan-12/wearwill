# WearWell

## Inspiration

Buying clothes online is already uncertain. On days when a shopper feels self-conscious about visible skin texture, redness, or a breakout, the decision is emotional too: *Will I feel like myself in this today?* WearWell turns that uncertain moment into a private, informed styling flow.

## What it does

WearWell is a skin-aware fashion-confidence web app. It:

1. Uses **YouCam Skin AI** to create a respectful visual styling snapshot from a close, face-forward selfie.
2. Combines occasion, style, coverage, and comfort preferences to rank outfit options with visible explanations.
3. Uses **YouCam Apparel Virtual Try-On** to show a selected garment on a separate, front-facing upper-body photo.
4. Lets the shopper save a confidence look or add it to a demo bag.

WearWell is not a medical product: it does not diagnose, score beauty, or recommend treatment. Skin analysis is presented only as presentation context in a fashion decision.

## Why it matters

For shoppers, WearWell reduces the uncertainty between “I like this product photo” and “I feel confident wearing this today.” For retailers, the hypothesis is more informed purchase intent, stronger try-on-to-bag conversion, and fewer avoidable returns. Those are pilot metrics to validate, not claimed results.

## How we built it

- **Frontend:** Next.js, React, TypeScript, responsive Astryx-inspired design system.
- **Backend:** Python FastAPI, HTTPX, server-side configuration and CORS allow-listing.
- **Skin AI integration:** YouCam file-upload API → pre-signed image upload → asynchronous Skin AI task → bounded polling.
- **Apparel VTO integration:** YouCam AI Clothes v3 file-upload API for source and garment reference images → asynchronous VTO task → bounded polling → rendered result.
- **Catalog/recommendations:** Original synthetic garment assets with deterministic, explainable ranking in TypeScript.

The backend never exposes the YouCam API key to the browser and WearWell does not persist uploaded images in its own database.

## Challenges we ran into

The two AI experiences have different photo constraints. Skin AI needs a close, face-forward image, while Apparel VTO needs a clear front-facing upper-body image and a separate garment reference. Rather than hide that mismatch, WearWell asks for the right photo at each moment. This makes the experience more reliable and gives users clear guidance before a request consumes API units.

## Accomplishments we are proud of

- A complete working journey from consented selfie to live Skin AI response to live Apparel VTO result.
- A deliberately non-medical, confidence-first presentation of skin data.
- Explainable recommendations instead of a generic “AI picked this” list.
- Original synthetic demo imagery that lets judges test the workflow without processing a real person’s photo.

## What’s next

- Pilot with a retailer using real catalog metadata and approved product images.
- Validate conversion, save-look rate, and return-rate hypotheses with opt-in analytics.
- Add accessibility-reviewed camera capture guidance and multilingual support.
- Add a privacy dashboard that explains external processor retention and lets users delete any retained session data.

