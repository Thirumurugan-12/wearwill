"use client";

import { ChangeEvent, useMemo, useState } from "react";
import { Garment, recommendationReasons, recommendLooks } from "../lib/recommendations";

type Step = "welcome" | "selfie" | "profile" | "looks" | "tryon" | "saved";

type SkinSnapshot = {
  summary: string;
  context_tags: string[];
};

const usesSameOriginApi = process.env.NEXT_PUBLIC_SAME_ORIGIN_API === "true";
const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL
  || (usesSameOriginApi || process.env.NEXT_PUBLIC_GITHUB_PAGES === "true" ? "" : "http://localhost:8000");

export default function Home() {
  const [step, setStep] = useState<Step>("welcome");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [consented, setConsented] = useState(false);
  const [occasion, setOccasion] = useState("Interview");
  const [style, setStyle] = useState("Minimal");
  const [coverage, setCoverage] = useState("balanced");
  const [comfort, setComfort] = useState("no-preference");
  const [selected, setSelected] = useState<Garment | null>(null);
  const [snapshot, setSnapshot] = useState<SkinSnapshot | null>(null);
  const [tryOnPhoto, setTryOnPhoto] = useState<File | null>(null);
  const [tryOnPhotoUrl, setTryOnPhotoUrl] = useState<string | null>(null);
  const [tryOnResultUrl, setTryOnResultUrl] = useState<string | null>(null);
  const [tryOnError, setTryOnError] = useState<string | null>(null);
  const [tryOnLoading, setTryOnLoading] = useState(false);
  const [addedToBag, setAddedToBag] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const progress = useMemo(() => ["selfie", "profile", "looks", "tryon", "saved"].indexOf(step), [step]);
  const recommendations = useMemo(() => recommendLooks(occasion, style, coverage, comfort), [occasion, style, coverage, comfort]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("Please choose an image smaller than 8 MB.");
      return;
    }
    setError(null);
    setPhotoFile(file);
    setPhotoUrl(URL.createObjectURL(file));
  }

  async function analyseSkin() {
    if (!photoFile || !consented) return;
    setLoading(true);
    setError(null);
    try {
      const body = new FormData();
      body.append("photo", photoFile);
      if (!apiBase && process.env.NEXT_PUBLIC_GITHUB_PAGES === "true") {
        throw new Error("The live AI service is not connected to this Pages preview yet.");
      }
      const response = await fetch(`${apiBase}/api/skin-analysis`, { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "We could not create your skin snapshot.");
      setSnapshot({ summary: result.summary, context_tags: result.context_tags ?? [] });
      setStep("profile");
    } catch (caughtError) {
      const message = caughtError instanceof Error ? caughtError.message : "The WearWell service is not running yet. Start the FastAPI backend and try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function chooseLook(item: Garment) {
    setSelected(item);
    setTryOnResultUrl(null);
    setTryOnError(null);
    setStep("tryon");
  }

  function chooseTryOnPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/jpg", "image/png"].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setTryOnError("Use a JPG or PNG image smaller than 10 MB.");
      return;
    }
    setTryOnError(null);
    setTryOnPhoto(file);
    setTryOnPhotoUrl(URL.createObjectURL(file));
  }

  async function generateTryOn() {
    if (!tryOnPhoto || !selected) return;
    setTryOnLoading(true);
    setTryOnError(null);
    try {
      const garmentResponse = await fetch(selected.imageUrl);
      if (!garmentResponse.ok) throw new Error("The selected garment reference could not be loaded.");
      const garmentBlob = await garmentResponse.blob();
      const body = new FormData();
      body.append("selfie", tryOnPhoto);
      body.append("garment", garmentBlob, `${selected.id}.png`);
      body.append("garment_category", selected.garmentCategory);
      if (!apiBase && process.env.NEXT_PUBLIC_GITHUB_PAGES === "true") {
        throw new Error("The live AI service is not connected to this Pages preview yet.");
      }
      const response = await fetch(`${apiBase}/api/virtual-try-on`, { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "We could not create your virtual try-on.");
      setTryOnResultUrl(result.result_url);
    } catch (caughtError) {
      setTryOnError(caughtError instanceof Error ? caughtError.message : "We could not create your virtual try-on.");
    } finally {
      setTryOnLoading(false);
    }
  }

  return (
    <main>
      <nav className="nav"><span className="logo">wearwell</span><span className="nav-note">Skin-aware style confidence</span></nav>
      {step !== "welcome" && <div className="progress" aria-label="Your progress">{["Selfie", "Style", "Looks", "Try-on", "Saved"].map((label, index) => <span className={index <= progress ? "active" : ""} key={label}>{index + 1}. {label}</span>)}</div>}

      {step === "welcome" && <section className="hero">
        <p className="eyebrow">A more personal way to shop</p>
        <h1>Find an outfit you feel good wearing today.</h1>
        <p className="lead">WearWell connects your visual skin context with thoughtful fashion recommendations, then lets you try the look on before you decide.</p>
        <button className="button" onClick={() => setStep("selfie")}>Find my look <span>→</span></button>
        <p className="microcopy">Private by design. WearWell does not persist images in its own database and is not a medical service.</p>
      </section>}

      {step === "selfie" && <section className="panel">
        <p className="eyebrow">Step 1</p><h2>Start with a clear selfie.</h2>
        <p className="muted">Use a well-lit, front-facing photo with your face fully visible. We process it only to personalize this styling session.</p>
        <label className="upload">{photoUrl ? <img src={photoUrl} alt="Selected selfie preview" /> : <><strong>Upload a selfie</strong><span>JPG, PNG, or WEBP · up to 8 MB</span></>}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={choosePhoto} /></label>
        <label className="consent"><input type="checkbox" checked={consented} onChange={(event) => setConsented(event.target.checked)} /> I consent to my image being processed for this styling session.</label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button" disabled={!photoUrl || !consented || loading} onClick={analyseSkin}>{loading ? "Preparing…" : "Create my skin snapshot"} <span>→</span></button>
      </section>}

      {step === "profile" && <section className="panel">
        <p className="eyebrow">Step 2</p><h2>What are you dressing for?</h2>
        <div className="snapshot"><strong>{snapshot?.summary ?? "Your visual snapshot is ready."}</strong><span>We will use it as gentle presentation context—not a beauty score or medical diagnosis.</span>{snapshot?.context_tags.map((tag) => <em key={tag}>{tag}</em>)}</div>
        <div className="fields"><label>Occasion<select value={occasion} onChange={(event) => setOccasion(event.target.value)}><option>Interview</option><option>Date night</option><option>Wedding guest</option><option>Work</option><option>Everyday</option></select></label><label>Style<select value={style} onChange={(event) => setStyle(event.target.value)}><option>Minimal</option><option>Classic</option><option>Soft</option><option>Bold</option></select></label><label>Coverage<select value={coverage} onChange={(event) => setCoverage(event.target.value)}><option value="open">Open</option><option value="balanced">Balanced</option><option value="more-coverage">More coverage</option></select></label><label>Comfort<select value={comfort} onChange={(event) => setComfort(event.target.value)}><option value="no-preference">No preference</option><option value="breathable">Breathable</option><option value="structured">Structured</option></select></label></div>
        <button className="button" onClick={() => setStep("looks")}>Show my looks <span>→</span></button>
      </section>}

      {step === "looks" && <section className="panel wide">
        <p className="eyebrow">Step 3 · {occasion} · {style}</p><h2>Three looks, thoughtfully chosen.</h2>
        <p className="muted">Clear recommendations—no black-box score.</p>
        <div className="cards">{recommendations.map((item) => <article className="card" key={item.id}><img src={item.imageUrl} alt={item.name} /><p className="card-tag">{item.occasionTags[0]}</p><h3>{item.name}</h3><p className="price">{item.price}</p><p>{item.reason}</p><div className="reason-chips">{recommendationReasons(item, occasion, style, coverage, comfort).map((reason) => <span key={reason}>{reason}</span>)}</div><button className="text-button" onClick={() => chooseLook(item)}>Try this look on →</button></article>)}</div>
        <details className="why-looks"><summary>Why these looks?</summary><p>WearWell ranks the catalog using your occasion, style, coverage, and comfort choices. Your completed Skin AI snapshot is used only as presentation context; it does not create a beauty score or medical recommendation.</p></details>
      </section>}

      {step === "tryon" && selected && <section className="panel tryon">
        <p className="eyebrow">Step 4</p><h2>See the {selected.name} on you.</h2>
        {!tryOnResultUrl && <><p className="muted">Upload a separate front-facing upper-body photo. Keep your face and shoulders fully visible, and use a simple background.</p><label className="upload compact">{tryOnPhotoUrl ? <img src={tryOnPhotoUrl} alt="Selected try-on photo preview" /> : <><strong>Upload a try-on photo</strong><span>JPG or PNG · under 10 MB</span></>}<input type="file" accept="image/png,image/jpeg" onChange={chooseTryOnPhoto} /></label>{tryOnError && <p className="error" role="alert">{tryOnError}</p>}<button className="button" disabled={!tryOnPhoto || tryOnLoading} onClick={generateTryOn}>{tryOnLoading ? "Generating your look…" : "Generate virtual try-on"} <span>→</span></button></>}
        {tryOnResultUrl && <><div className="tryon-frame"><img src={tryOnResultUrl} alt={`Virtual try-on result wearing ${selected.name}`} /><div className="garment-overlay"><span>{selected.name}</span></div></div><p className="muted">Your YouCam Apparel VTO result is ready.</p><div><button className="button" onClick={() => setStep("saved")}>Save this confidence look <span>→</span></button><button className="text-button secondary-action" onClick={() => setStep("looks")}>Try another look</button></div></>}
      </section>}

      {step === "saved" && <section className="panel centered"><p className="eyebrow">Your look is saved</p><h2>One less thing to second-guess.</h2><p className="lead">Your {selected?.name} is ready to revisit when you are ready to buy.</p><div className="impact-grid"><div><strong>1 confidence look</strong><span>saved for this session</span></div><div><strong>Less purchase guesswork</strong><span>for the shopper</span></div><div><strong>More informed intent</strong><span>for the retailer</span></div></div><p className="muted saved-note">WearWell does not store images in its own database. These are product hypotheses to validate in a retail pilot—not claimed results.</p><div><button className="button" onClick={() => setAddedToBag(true)}>{addedToBag ? "Added to demo bag" : "Add to demo bag"} <span>→</span></button><button className="text-button secondary-action" onClick={() => { setAddedToBag(false); setStep("welcome"); }}>Start another look</button></div></section>}
      <footer>WearWell does not store your image in its own database. It does not provide medical advice.</footer>
    </main>
  );
}
