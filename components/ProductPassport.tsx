"use client";

import { useState } from "react";
import type { SnackProduct } from "@/lib/products";
import { scoreNutrition } from "@/lib/scoring";

export default function ProductPassport({ product }: { product: SnackProduct }) {
  const [message, setMessage] = useState("");
  const score = scoreNutrition(product.nutrients);
  const lines = [
    "SNACKSAFE · PRODUCT NUTRITION PASSPORT",
    product.name,
    `Brand: ${product.brand}`,
    `Source: ${product.source}`,
    `Energy: ${product.nutrients.energy === undefined ? "Not reported" : product.nutrients.energy + " kcal"} per 100 g`,
    `Sugars: ${product.nutrients.sugar === undefined ? "Not reported" : product.nutrients.sugar + " g"} per 100 g`,
    `Protein: ${product.nutrients.protein === undefined ? "Not reported" : product.nutrients.protein + " g"} per 100 g`,
    `Fibre: ${product.nutrients.fiber === undefined ? "Not reported" : product.nutrients.fiber + " g"} per 100 g`,
    `Label coverage: ${product.dataCompleteness ?? "Not specified"}`,
    product.sourceUrl ?? "",
    "Educational summary only. Verify the physical package; missing values are not zero."
  ].filter(Boolean).join("\n");

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: `SnackSafe · ${product.name}`, text: lines, url: product.sourceUrl });
        setMessage("Share sheet opened.");
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(lines);
        setMessage("Nutrition passport copied. Paste it into a message or document.");
      } else {
        setMessage("Sharing is unavailable in this browser. Use Print / Save as PDF.");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") setMessage("Could not open sharing. Try Print / Save as PDF.");
    }
  }

  return (
    <section className="passport-panel" aria-labelledby="passport-title">
      <div className="passport-copy">
        <span className="studio-kicker">TAKE THE LABEL WITH YOU</span>
        <h2 id="passport-title">Your nutrition passport.</h2>
        <p>A compact, shareable snapshot of the label information available for this product. It keeps unknown values visible instead of guessing.</p>
      </div>
      <div className="passport-card" id="nutrition-passport">
        <div className="passport-card-top"><span>SS / SNACKSAFE</span><span>PRODUCT PASSPORT</span></div>
        <h3>{product.name}</h3>
        <p>{product.brand} · {product.source}</p>
        <div className="passport-metrics">
          <div><small>ENERGY</small><strong>{product.nutrients.energy === undefined ? "—" : Math.round(product.nutrients.energy)}<em> kcal</em></strong></div>
          <div><small>SUGARS</small><strong>{product.nutrients.sugar === undefined ? "—" : product.nutrients.sugar.toFixed(1)}<em> g</em></strong></div>
          <div><small>PROTEIN</small><strong>{product.nutrients.protein === undefined ? "—" : product.nutrients.protein.toFixed(1)}<em> g</em></strong></div>
        </div>
        <div className="passport-card-bottom"><span>PER 100 G · LABEL DATA</span><span>{product.dataCompleteness ?? "Coverage unknown"}</span></div>
        {score.score !== null && <small className="passport-experimental">Experimental indicator: {score.score}/100 · not an official rating</small>}
      </div>
      <div className="passport-actions">
        <button type="button" className="primary" onClick={() => void share()}>Share passport ↗</button>
        <button type="button" className="secondary" onClick={() => window.print()}>Print / Save PDF</button>
      </div>
      {message && <p className="passport-message" role="status">{message}</p>}
      <p className="chart-note">A product passport is a summary, not a certification. Always verify the physical package.</p>
    </section>
  );
}
