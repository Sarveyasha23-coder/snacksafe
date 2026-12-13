"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type { SnackProduct } from "@/lib/products";

type Props = {
  products: SnackProduct[];
  onSelect: (product: SnackProduct) => void;
  onSearch: (term: string) => void;
};

const moods = [
  { id: "protein", label: "Protein picks", description: "Higher reported protein", icon: "↗" },
  { id: "lighter-sugar", label: "Less sugar", description: "Lower reported sugars", icon: "◒" },
  { id: "fibre", label: "Fibre finds", description: "More reported fibre", icon: "✳" },
  { id: "complete", label: "Richer labels", description: "More nutrition data", icon: "▤" }
] as const;

type Mood = typeof moods[number]["id"];

function amount(value: number | undefined, unit: string) {
  return value === undefined ? "Not reported" : `${value.toFixed(1)} ${unit}`;
}

export default function SnackToolkit({ products, onSelect, onSearch }: Props) {
  const [mood, setMood] = useState<Mood>("protein");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<"discover" | "saved" | "planner">("discover");
  const [plan, setPlan] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("snacksafe:favourites:v1");
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore browser-local favourites after hydration.
          setSavedIds(parsed.filter((id): id is string => typeof id === "string").slice(0, 100));
        }
      }
      const storedPlan = localStorage.getItem("snacksafe:plan:v1");
      if (storedPlan) {
        const parsed: unknown = JSON.parse(storedPlan);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the browser-local snack plan after hydration.
          setPlan(parsed.filter((id): id is string => typeof id === "string").slice(0, 3));
        }
      }
    } catch {
      // Local storage is optional; the tool remains usable for this session.
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem("snacksafe:favourites:v1", JSON.stringify(savedIds));
      localStorage.setItem("snacksafe:plan:v1", JSON.stringify(plan));
    } catch {
      // Private browsing or storage quotas may disable persistence.
    }
  }, [savedIds, plan, ready]);

  const ranked = useMemo(() => {
    const eligible = products.filter(product => product.source === "Open Food Facts");
    const score = (product: SnackProduct) => {
      if (mood === "protein") return product.nutrients.protein ?? -1;
      if (mood === "lighter-sugar") return product.nutrients.sugar === undefined ? -1 : -product.nutrients.sugar;
      if (mood === "fibre") return product.nutrients.fiber ?? -1;
      return product.dataCompleteness === "more-complete" ? 3 : product.dataCompleteness === "partial" ? 2 : 1;
    };
    return [...eligible].filter(product => score(product) >= 0).sort((a, b) => score(b) - score(a)).slice(0, 6);
  }, [products, mood]);

  const saved = products.filter(product => savedIds.includes(product.id));
  const planned = products.filter(product => plan.includes(product.id));

  function toggleSaved(id: string) {
    setSavedIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id].slice(-100));
  }

  function togglePlan(id: string) {
    setPlan(current => current.includes(id) ? current.filter(item => item !== id) : current.length >= 3 ? current : [...current, id]);
  }

  return (
    <section className="snack-studio" aria-labelledby="studio-title">
      <div className="studio-heading">
        <div>
          <span className="studio-kicker">YOUR PERSONAL SNACK SPACE</span>
          <h2 id="studio-title">A smarter way to find your next snack.</h2>
          <p>Explore what the available label data says, keep a shortlist, and plan a snack rotation. No account or database needed.</p>
        </div>
        <div className="studio-stamp"><span>SS</span><small>SNACK<br/>STUDIO</small></div>
      </div>

      <div className="studio-tabs" role="tablist" aria-label="Snack studio views">
        <button type="button" role="tab" aria-selected={tab === "discover"} className={tab === "discover" ? "active" : ""} onClick={() => setTab("discover")}>Discover</button>
        <button type="button" role="tab" aria-selected={tab === "saved"} className={tab === "saved" ? "active" : ""} onClick={() => setTab("saved")}>Saved <span>{savedIds.length}</span></button>
        <button type="button" role="tab" aria-selected={tab === "planner"} className={tab === "planner" ? "active" : ""} onClick={() => setTab("planner")}>Snack planner <span>{plan.length}/3</span></button>
      </div>

      {tab === "discover" && <>
        <div className="studio-moods" aria-label="Discovery focus">
          {moods.map(item => <button type="button" key={item.id} className={mood === item.id ? "studio-mood active" : "studio-mood"} onClick={() => setMood(item.id)} aria-pressed={mood === item.id}><span>{item.icon}</span><strong>{item.label}</strong><small>{item.description}</small></button>)}
        </div>
        {ranked.length ? <div className="studio-products">
          {ranked.map((product, index) => <article className="studio-product" key={product.id}>
            <div className="studio-product-top"><span className="studio-rank">0{index + 1}</span><button type="button" className={savedIds.includes(product.id) ? "studio-save saved" : "studio-save"} onClick={() => toggleSaved(product.id)} aria-label={savedIds.includes(product.id) ? `Remove ${product.name} from saved snacks` : `Save ${product.name}`}>{savedIds.includes(product.id) ? "♥" : "♡"}</button></div>
            <button type="button" className="studio-product-main" onClick={() => onSelect(product)}>
              <span className="studio-product-image">{product.image ? <Image src={product.image} alt="" width={88} height={88} unoptimized /> : <span>🥨</span>}</span>
              <strong>{product.name}</strong><small>{product.brand}</small>
              <span className="studio-metrics"><span>Protein <b>{amount(product.nutrients.protein, "g")}</b></span><span>Sugars <b>{amount(product.nutrients.sugar, "g")}</b></span></span>
            </button>
            <button type="button" className={plan.includes(product.id) ? "studio-plan added" : "studio-plan"} onClick={() => togglePlan(product.id)}>{plan.includes(product.id) ? "✓ In my plan" : "+ Add to snack plan"}</button>
          </article>)}
        </div> : <div className="studio-empty"><strong>No matching catalogue data in this view yet.</strong><p>Search a snack category first. Demo examples are intentionally excluded from data-led discovery.</p><button type="button" onClick={() => onSearch("roasted snacks")}>Explore roasted snacks ↗</button></div>}
        <p className="studio-footnote">These are sorted by reported values only, not health recommendations. Missing values are excluded, not treated as zero. Catalogue availability varies.</p>
      </>}

      {tab === "saved" && <div className="studio-list">
        {saved.length ? saved.map(product => <div className="studio-list-item" key={product.id}><div><strong>{product.name}</strong><small>{product.brand} · {product.source}</small></div><button type="button" onClick={() => onSelect(product)}>Analyse</button><button type="button" className="studio-remove" onClick={() => toggleSaved(product.id)}>Remove</button></div>) : <div className="studio-empty"><strong>Your shortlist starts here.</strong><p>Save products from Snack Studio and they will appear here on this device.</p><button type="button" onClick={() => setTab("discover")}>Discover snacks ↗</button></div>}
      </div>}

      {tab === "planner" && <div className="studio-planner">
        <div><span className="studio-kicker">A LITTLE VARIETY GOES A LONG WAY</span><h3>Build a three-snack rotation.</h3><p>Choose up to three catalogue products. This is a planning list, not a prescribed diet.</p></div>
        {planned.length ? <div className="studio-list">{planned.map(product => <div className="studio-list-item" key={product.id}><div><strong>{product.name}</strong><small>{product.brand}</small></div><button type="button" onClick={() => onSelect(product)}>View label</button><button type="button" className="studio-remove" onClick={() => togglePlan(product.id)}>Remove</button></div>)}</div> : <div className="studio-empty"><strong>Your snack rotation is empty.</strong><p>Add products from Discover to build your shortlist.</p><button type="button" onClick={() => setTab("discover")}>Find snacks ↗</button></div>}
        <div className="studio-planner-note">Saved only in this browser. Your plan is private to this device and is not synced to an account.</div>
      </div>}
    </section>
  );
}
