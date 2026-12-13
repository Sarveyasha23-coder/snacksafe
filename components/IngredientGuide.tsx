"use client";

import { useMemo, useState } from "react";

const terms = [
  { keys: ["maltodextrin"], hi: "माल्टोडेक्स्ट्रिन", simple: "A carbohydrate made from starch, often used for texture or as a carrier.", note: "Its presence alone does not tell you how much sugar or energy is in a serving." },
  { keys: ["emulsifier", "lecithin", "soy lecithin"], hi: "इमल्सीफायर / लेसिथिन", simple: "Helps ingredients such as oil and water stay mixed.", note: "Check the allergen declaration if soy is relevant to you." },
  { keys: ["monosodium glutamate", "msg", "e621"], hi: "मोनोसोडियम ग्लूटामेट (MSG)", simple: "A flavour enhancer used to add savoury or umami taste.", note: "Its presence alone is not a safety verdict." },
  { keys: ["sodium bicarbonate", "baking soda", "e500"], hi: "सोडियम बाइकार्बोनेट", simple: "A raising agent that can help dough or batter rise.", note: "The ingredient name does not reveal the amount used." },
  { keys: ["citric acid", "e330"], hi: "सिट्रिक एसिड", simple: "An acidulant used to add tartness and help control acidity.", note: "It occurs naturally in citrus fruits and is also manufactured for food use." },
  { keys: ["ascorbic acid", "vitamin c", "e300"], hi: "एस्कॉर्बिक एसिड (विटामिन C)", simple: "Vitamin C; in foods it can also act as an antioxidant.", note: "The ingredient list alone does not establish the vitamin amount in a serving." },
  { keys: ["tbhq", "e319"], hi: "टीबीएचक्यू", simple: "An antioxidant used to help protect fats and oils from oxidation.", note: "Permitted uses and limits depend on local food regulations." },
  { keys: ["tartrazine", "e102"], hi: "टार्ट्राज़ीन", simple: "A synthetic yellow food colour.", note: "Check applicable local label declarations and warnings." },
  { keys: ["sodium metabisulfite", "e223"], hi: "सोडियम मेटाबाइसल्फाइट", simple: "A preservative and antioxidant used in some foods.", note: "Sulphites can matter to some sensitive individuals; check the package declaration." },
  { keys: ["palm oil", "palmolein"], hi: "पाम ऑयल / पामोलीन", simple: "Vegetable oils used for texture, cooking stability or mouthfeel.", note: "Check the saturated-fat value; the ingredient name alone does not tell you the amount." }
] as const;

export default function IngredientGuide({ ingredients }: { ingredients?: string }) {
  const [expanded, setExpanded] = useState(false);
  const found = useMemo(() => {
    const source = (ingredients ?? "").toLowerCase();
    return terms.filter(term => term.keys.some(key => source.includes(key))).slice(0, 8);
  }, [ingredients]);
  return (
    <section className="ingredient-guide">
      <div className="ingredient-guide-head"><div><span className="studio-kicker">PLAIN LANGUAGE · ENGLISH + HINDI</span><h3>Ingredient translator</h3><p>Understand some common label terms without needing a chemistry dictionary.</p></div><button type="button" className="secondary" onClick={() => setExpanded(value => !value)}>{expanded ? "Show less" : "Open guide"}</button></div>
      {expanded && (found.length ? <div className="ingredient-guide-grid">{found.map(term => <article key={term.keys[0]}><strong>{term.keys[0]}</strong><span>{term.hi}</span><p>{term.simple}</p><small>{term.note}</small></article>)}</div> : <p className="muted">No terms from this starter glossary were detected in the available ingredient text. This is not a complete ingredient dictionary.</p>)}
      <p className="chart-note">Starter glossary only. It does not identify every additive, establish safety, or replace official label and allergen information.</p>
    </section>
  );
}
