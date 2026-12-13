"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import BarcodeScanner from "@/components/BarcodeScanner";
import SnackToolkit from "@/components/SnackToolkit";
import ProductPassport from "@/components/ProductPassport";
import IngredientGuide from "@/components/IngredientGuide";
import { demos, inspectIngredients, SnackProduct } from "@/lib/products";
import { scoreNutrition } from "@/lib/scoring";
import { buildComparisonRows, comparisonScore, isStoredSnackProduct } from "@/lib/comparison";
import { forPortion, macroShare } from "@/lib/analytics";

function concernClass(score: number | null) {
  if (score === null) return "pill unknown";
  return score <= 40 ? "pill good" : "pill";
}

function alternatives(product: SnackProduct, catalogue: SnackProduct[]) {
  const tokens = (product.category || product.name).toLowerCase().split(/[^a-z0-9]+/).filter(token => token.length > 3);
  const candidates = catalogue.filter(candidate =>
    candidate.source === "Open Food Facts" &&
    candidate.id !== product.id &&
    (candidate.category || candidate.name).toLowerCase().split(/[^a-z0-9]+/).some(token => tokens.includes(token)) &&
    candidate.nutrients.energy !== undefined
  );
  return candidates
    .sort((a, b) => (a.nutrients.sugar ?? Number.POSITIVE_INFINITY) - (b.nutrients.sugar ?? Number.POSITIVE_INFINITY))
    .slice(0, 4);
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [products, setProducts] = useState<SnackProduct[]>(demos);
  const [selected, setSelected] = useState<SnackProduct>(demos[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [barcodeBusy, setBarcodeBusy] = useState(false);
  const [barcodeMessage, setBarcodeMessage] = useState("");
  const [compareProducts, setCompareProducts] = useState<SnackProduct[]>([]);
  const [storageReady, setStorageReady] = useState(false);
  const [compareMessage, setCompareMessage] = useState("");
  const [catalogFilter, setCatalogFilter] = useState("all");
  const [sortBy, setSortBy] = useState("default");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [portionGrams, setPortionGrams] = useState(30);
  const [nutritionView, setNutritionView] = useState<"portion" | "100g">("portion");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("snacksafe:compare:v1");
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore the user's persisted comparison after browser hydration.
          setCompareProducts(parsed.filter(isStoredSnackProduct).slice(0, 3));
        }
      }
    } catch {
      // Storage may be unavailable or contain invalid JSON; start with an empty comparison.
    } finally {
      setStorageReady(true);
    }
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      window.localStorage.setItem("snacksafe:compare:v1", JSON.stringify(compareProducts));
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Surface a storage failure after a persistence attempt.
      setCompareMessage("This browser could not save your comparison. It will remain available until you close this page.");
    }
  }, [compareProducts, storageReady]);

  const analysis = useMemo(() => scoreNutrition(selected.nutrients), [selected]);
  const portionNutrients = useMemo(() => forPortion(selected.nutrients, portionGrams), [selected, portionGrams]);
  const macroDistribution = useMemo(() => macroShare(selected.nutrients), [selected]);
  const ingredientFindings = useMemo(() => inspectIngredients(selected), [selected]);
  const comparisonRows = useMemo(() => buildComparisonRows(compareProducts), [compareProducts]);
  const visibleProducts = useMemo(() => {
    const rank: Record<string, number> = { "more-complete": 3, partial: 2, limited: 1 };
    const filtered = products.filter(product => catalogFilter === "all" || product.dataCompleteness === catalogFilter);
    return [...filtered].sort((a, b) => {
      if (sortBy === "coverage") return (rank[b.dataCompleteness ?? "limited"] ?? 0) - (rank[a.dataCompleteness ?? "limited"] ?? 0);
      if (sortBy === "sugar") return (a.nutrients.sugar ?? Number.POSITIVE_INFINITY) - (b.nutrients.sugar ?? Number.POSITIVE_INFINITY);
      if (sortBy === "protein") return (b.nutrients.protein ?? -1) - (a.nutrients.protein ?? -1);
      return 0;
    });
  }, [products, catalogFilter, sortBy]);

  const toggleComparison = useCallback((product: SnackProduct) => {
    const alreadyAdded = compareProducts.some(item => item.id === product.id);
    if (alreadyAdded) {
      setCompareProducts(current => current.filter(item => item.id !== product.id));
      setCompareMessage(`${product.name} removed from comparison.`);
      return;
    }
    if (compareProducts.length >= 3) {
      setCompareMessage("Compare up to three products at a time. Remove one before adding another.");
      return;
    }
    setCompareProducts(current => [...current.filter(item => item.id !== product.id), product]);
    setCompareMessage(`${product.name} added to comparison.`);
  }, [compareProducts]);

  const lookupBarcode = useCallback(async (code: string) => {
    setScannerOpen(false);
    setBarcodeBusy(true);
    setBarcodeMessage("");
    setError("");
    try {
      const response = await fetch(`/api/barcode?code=${encodeURIComponent(code)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Barcode lookup failed.");
      setSelected(data.product);
      setProducts(current => [data.product, ...current.filter(product => product.id !== data.product.id)]);
      setSearched(true);
      setBarcodeMessage(`Barcode ${code} identified from Open Food Facts.`);
    } catch (err) {
      setBarcodeMessage(err instanceof Error ? err.message : "Could not look up this barcode.");
    } finally {
      setBarcodeBusy(false);
    }
  }, []);

  const snackCategories = [
    { id: "namkeen", title: "Namkeen & bhujia", subtitle: "Sev, mixtures and savoury blends", query: "namkeen", icon: "🥣", tone: "mint" },
    { id: "chips", title: "Chips & crisps", subtitle: "Potato, banana and masala chips", query: "potato chips", icon: "🥔", tone: "peach" },
    { id: "biscuits", title: "Biscuits & cookies", subtitle: "Everyday biscuits and sweet treats", query: "Indian biscuits", icon: "🍪", tone: "cream" },
    { id: "traditional", title: "Traditional sweets", subtitle: "Ladoo, chikki and Indian mithai", query: "Indian sweets", icon: "🍬", tone: "rose" },
    { id: "roasted", title: "Roasted snacks", subtitle: "Makhana, chana and peanuts", query: "roasted chana", icon: "🥜", tone: "sage" },
    { id: "instant", title: "Instant favourites", subtitle: "Noodles and quick snack cups", query: "instant noodles", icon: "🍜", tone: "lavender" },
    { id: "bars", title: "Energy & cereal bars", subtitle: "Granola, muesli and snack bars", query: "cereal bars", icon: "🍫", tone: "sand" },
    { id: "drinks", title: "Packaged drinks", subtitle: "Juices and ready-to-drink beverages", query: "packaged fruit juice", icon: "🧃", tone: "blue" }
  ];

  async function searchProducts(term: string) {
    const cleaned = term.trim();
    if (cleaned.length < 2) {
      setError("Enter at least two characters to search.");
      return;
    }
    setQuery(cleaned);
    setActiveCategory(snackCategories.find(category => category.query === cleaned)?.id ?? null);
    setBusy(true);
    setError("");
    setSearched(true);
    setCatalogFilter("all");
    setSortBy("default");
    try {
      const response = await fetch(`/api/search?q=${encodeURIComponent(cleaned)}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Search failed.");
      if (Array.isArray(data.products) && data.products.length) {
        setProducts(data.products);
        setSelected(data.products[0]);
      } else {
        setProducts([]);
        setError("No catalogue matches found. Try another spelling or search a broader snack category.");
      }
    } catch (err) {
      setProducts([]);
      setError(err instanceof Error ? err.message : "Could not search right now. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function search(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await searchProducts(query);
  }

  return (
    <main className="shell">
      <header className="nav">
        <Link href="/" className="brand-lockup" aria-label="SnackSafe home">
          <span className="brand-mark">S<span>✓</span></span>
          <span><span className="logo">Snack<span>Safe</span></span><small>BUILT BY SARVEYASHA SODHIYA</small></span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#explore">Explore</a>
          <a href="#compare-title">Compare</a>
          <a href="#analysis">How it works</a>
        </nav>
        <span className="navtag"><i className="status-dot" /> NUTRITION, MADE CLEAR</span>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">FOOD LABELS, FINALLY MADE HUMAN</div>
          <h1>Look closer.<br/><span>Choose clearer.</span></h1>
          <p>Scan the packet. Understand the ingredients. Compare the numbers. SnackSafe turns confusing food labels into clear, useful information.</p>
          <form className={`searchbox ${busy ? "loading" : ""}`} onSubmit={search}>
            <input aria-label="Search snacks" placeholder="Search chips, biscuits or namkeen…" value={query} onChange={event => setQuery(event.target.value)} />
            <button className="primary" disabled={busy}>{busy ? "Searching…" : "Analyse snack →"}</button>
          </form>
          <div className="scan-actions">
            <button className="secondary scan-button" onClick={() => setScannerOpen(true)} disabled={barcodeBusy}><span aria-hidden="true">▦</span> Scan a barcode</button>
            {barcodeBusy && <span className="muted" role="status">Looking up product…</span>}
            {barcodeMessage && <span className="muted" role="status">{barcodeMessage}</span>}
          </div>
          <div className="quick-searches" aria-label="Popular searches">
            <span>Try:</span>
            {["Namkeen", "Bhujia", "Masala chips", "Indian biscuits", "Makhana", "Instant noodles"].map(term => <button key={term} type="button" disabled={busy} onClick={() => void searchProducts(term)}>{term}</button>)}
          </div>
          {error && <div className="error" role="alert">{error}</div>}
        </div>
        <div className="hero-art signature-art" aria-label="SnackSafe product intelligence preview">
          <div className="signature-art-top"><span>THE LABEL, DECODED</span><span className="live-dot">● LIVE PREVIEW</span></div>
          <div className="label-preview">
            <div className="label-preview-head"><span className="label-symbol">S.</span><span><strong>SNACK INTELLIGENCE</strong><small>Know more than the front of the pack.</small></span></div>
            <div className="label-preview-rule"/>
            <div className="label-preview-title">A clearer look<br/>at what you eat.</div>
            <div className="label-preview-metrics"><div><small>PORTION</small><strong>30<span>g</span></strong></div><div><small>ENERGY</small><strong>—<span>kcal</span></strong></div><div><small>LABEL DATA</small><strong>01<span>/03</span></strong></div></div>
            <div className="label-preview-foot"><span>01&nbsp; SCAN</span><i/><span>02&nbsp; UNDERSTAND</span><i/><span>03&nbsp; COMPARE</span></div>
          </div>
          <div className="floating-note floating-note-a"><span>✳</span><div><strong>Ingredient clarity</strong><small>Read every detail</small></div></div>
          <div className="floating-note floating-note-b"><span>↗</span><div><strong>Smarter comparisons</strong><small>Make data make sense</small></div></div>
        </div>
      </section>

      <section className="discovery-section" aria-labelledby="discovery-title">
        <div className="discovery-heading">
          <div>
            <div className="eyebrow">A taste of India</div>
            <h2 id="discovery-title">Explore snack categories</h2>
            <p>Start with a familiar favourite. Choose a category to search the product catalogue.</p>
          </div>
          <span className="discovery-count">08 CATEGORIES</span>
        </div>
        <div className="category-grid">
          {snackCategories.map(category => (
            <button
              className={`category-card ${category.tone} ${activeCategory === category.id ? "category-active" : ""}`}
              key={category.id}
              type="button"
              disabled={busy}
              aria-pressed={activeCategory === category.id}
              onClick={() => { setActiveCategory(category.id); void searchProducts(category.query); }}
            >
              <span className="category-icon" aria-hidden="true">{category.icon}</span>
              <span className="category-copy"><strong>{category.title}</strong><small>{category.subtitle}</small></span>
              <span className="category-arrow" aria-hidden="true">↗</span>
            </button>
          ))}
        </div>
        <p className="discovery-footnote">Catalogue coverage varies by product and region. A category search may return limited results; it does not imply every Indian brand is listed.</p>
      </section>

      <section id="explore">
        <div className="sectionhead">
          <div>
            <h2>{searched ? "Search results" : "Explore illustrative examples"}</h2>
            <p>{searched ? "Choose a product to inspect its nutrition." : "Explore Indian snack categories or search the Open Food Facts catalogue."}</p>
          </div>
          <span className="muted">{visibleProducts.length} of {products.length} products</span>
        </div>
        <div className="catalog-controls" aria-label="Filter and sort product results">
          <div className="catalog-filters">
            <span>Data coverage</span>
            {[
              { value: "all", label: "All" },
              { value: "more-complete", label: "More complete" },
              { value: "partial", label: "Partial" },
              { value: "limited", label: "Limited" }
            ].map(filter => <button key={filter.value} type="button" className={catalogFilter === filter.value ? "filter-chip active" : "filter-chip"} aria-pressed={catalogFilter === filter.value} onClick={() => setCatalogFilter(filter.value)}>{filter.label}</button>)}
          </div>
          <label className="sort-control">Sort by
            <select value={sortBy} onChange={event => setSortBy(event.target.value)}>
              <option value="default">Relevance</option>
              <option value="coverage">Data coverage</option>
              <option value="sugar">Lower reported sugar</option>
              <option value="protein">Higher reported protein</option>
            </select>
          </label>
        </div>
        {visibleProducts.length === 0 ? (
          <div className="catalog-empty"><strong>No products match this view.</strong><p>Change the data-coverage filter or search another product. Missing values are never treated as zero.</p><button className="secondary" type="button" onClick={() => setCatalogFilter("all")}>Show all products</button></div>
        ) : <div className="grid">
          {visibleProducts.map(product => {
            const result = scoreNutrition(product.nutrients);
            const inComparison = compareProducts.some(item => item.id === product.id);
            return (
              <article key={product.id} className={`product ${selected.id === product.id ? "selected-product" : ""}`}>
                <button className="product-main" onClick={() => setSelected(product)} aria-label={`Analyse ${product.name}`}>
                  <div className="producttop">
                    <div className="thumb">{product.image ? <Image src={product.image} alt={`${product.name} package`} width={72} height={72} unoptimized /> : "🥨"}</div>
                    <div>
                      <h3>{product.name}</h3>
                      <div className="muted">{product.brand}</div>
                      <div className="muted">{product.source}</div>
                    </div>
                  </div>
                  <div className="productbottom">
                    <div>
                      <div className="score">{product.nutrients.energy === undefined ? "—" : Math.round(product.nutrients.energy)}<small>{product.nutrients.energy === undefined ? "" : " kcal"}</small></div>
                      <div className="muted">{product.nutrients.energy === undefined ? "Energy not reported" : "Reported energy · per 100 g"}</div>
                    </div>
                    <span className={concernClass(result.score)}>{result.band}</span>
                  </div>
                </button>
                <button className={`compare-toggle ${inComparison ? "active" : ""}`} onClick={() => toggleComparison(product)} aria-pressed={inComparison}>
                  {inComparison ? "✓ Added to compare" : "+ Compare product"}
                </button>
              </article>
            );
          })}
        </div>}
      </section>


      <SnackToolkit products={products} onSelect={product => { setSelected(product); document.getElementById("analysis")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} onSearch={term => { void searchProducts(term); document.getElementById("explore")?.scrollIntoView({ behavior: "smooth", block: "start" }); }} />

      <section className="compare-panel" aria-labelledby="compare-title">
        <div className="sectionhead compare-sectionhead">
          <div>
            <div className="eyebrow">Side-by-side nutrition</div>
            <h2 id="compare-title">Compare products <span className="compare-count">{compareProducts.length}/3</span></h2>
            <p>Values are compared per 100 g only. Missing label values are shown as not reported.</p>
          </div>
          {compareProducts.length > 0 && <button className="text-button" onClick={() => { setCompareProducts([]); setCompareMessage("Comparison cleared."); }}>Clear comparison</button>}
        </div>
        {compareMessage && <p className="compare-status" role="status">{compareMessage}</p>}
        {compareProducts.length < 2 ? (
          <div className="compare-empty">
            <strong>{compareProducts.length === 0 ? "Choose two or three snacks to compare." : "Add one more product to see the comparison."}</strong>
            <p>Select “Compare product” on any product card above. Your selection is saved on this device only.</p>
          </div>
        ) : (
          <div className="comparison-scroll">
            <table className="comparison-table">
              <thead>
                <tr>
                  <th scope="col">Nutrition · per 100 g</th>
                  {compareProducts.map(product => (
                    <th scope="col" key={product.id}>
                      <div className="compare-product-heading">
                        <span>{product.name}</span>
                        <small>{product.brand} · {product.source}</small>
                        <button className="remove-compare" onClick={() => toggleComparison(product)} aria-label={`Remove ${product.name} from comparison`}>Remove</button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparisonRows.map(row => (
                  <tr key={row.key}>
                    <th scope="row">
                      {row.label}
                      <small>{row.note}</small>
                    </th>
                    {compareProducts.map((product, index) => {
                      const value = row.values[index];
                      const leads = row.leadingProductIds.includes(product.id);
                      return (
                        <td key={product.id} className={leads ? "metric-leader" : ""}>
                          {value === undefined ? <span className="not-reported">Not reported</span> : <><strong>{value.toFixed(row.key === "energy" ? 0 : 2)}</strong> <small>{row.unit}</small>{leads && <span className="metric-tag">{row.direction === "lower" ? "Lowest reported" : "Highest reported"}</span>}</>}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                <tr className="score-row">
                  <th scope="row">Experimental concern indicator<small>Prototype score only; not an overall health ranking.</small></th>
                  {compareProducts.map(product => {
                    const score = comparisonScore(product);
                    return <td key={product.id}><strong>{score === null ? "Not enough data" : `${score}/100`}</strong></td>;
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        )}
        <p className="compare-disclaimer">A metric leader is highlighted only when every selected product has that nutrient reported. “Lowest” or “highest” applies to that one nutrient only; it does not mean the product is healthiest overall. Demo products contain illustrative values.</p>
      </section>

      <section className="panel analysis-panel" id="analysis">
        <div className="analysis-kicker"><span className="analysis-icon">✳</span><span><strong>THE SNACK INTELLIGENCE REPORT</strong><small>Label facts first. Helpful context second.</small></span></div>
        <div className="analysishead">
          <div>
            <div className="eyebrow">YOUR SELECTED PRODUCT</div>
            <h2>{selected.name}</h2>
            <div className="muted">{selected.brand} · {selected.source}</div>
          </div>
          <div className="report-status"><span className="report-status-dot"/><strong>LABEL REPORT</strong><small>{selected.dataCompleteness || "Demo data"}</small></div>
        </div>
        <div className="report-intro"><span>WHAT THE LABEL TELLS US</span><p>{analysis.summary} <small>Data confidence: {analysis.confidence}.</small></p></div>
        <details className="experimental-score-details"><summary>View experimental concern indicator <span>{analysis.score === null ? "Not available" : `${analysis.score}/100`}</span></summary><p>This prototype indicator is not an official FSSAI rating, medical assessment or overall health ranking. Review individual nutrient values below instead of relying on one number.</p></details>

        {selected.source === "Demo" && <div className="demo-warning">Illustrative demo data only — these are not verified values from a real manufacturer&apos;s package.</div>}
        <div className="data-chips">
          {selected.barcode && <span>Barcode: {selected.barcode}</span>}
          {selected.quantity && <span>Pack: {selected.quantity}</span>}
          {selected.nutriScoreGrade && <span>Nutri-Score label: {selected.nutriScoreGrade}</span>}
          <span>Data coverage: {selected.dataCompleteness || "illustrative demo"}</span>
          {selected.sourceUrl && <a href={selected.sourceUrl} target="_blank" rel="noreferrer">View Open Food Facts record ↗</a>}
        </div>

        <div style={{ marginTop: 18 }}>
          {analysis.factors.filter(factor => factor.available).map(factor => (
            <div className="factor" key={factor.key}>
              <strong>{factor.label}{factor.value !== undefined ? ` · ${factor.value} ${factor.unit}` : ""}</strong>
              <span className="muted">{Math.round(factor.score)} / 100 factor indicator</span>
              <p>{factor.detail}</p>
            </div>
          ))}
        </div>
        {analysis.missing.length > 0 && <p className="muted">Missing label data: {analysis.missing.join(", ")}.</p>}

        <div className="nutrition-chart advanced-analytics">
          <div className="sectionhead">
            <div><h2>Advanced nutrition analytics</h2><p>Explore the label per 100 g or estimate what a portion contains.</p></div>
            <span className="analytics-tag">LABEL INSIGHTS</span>
          </div>
          <div className="analytics-controls">
            <label>Portion size
              <select value={portionGrams} onChange={event => setPortionGrams(Number(event.target.value))}>
                <option value={15}>15 g · small handful</option>
                <option value={25}>25 g · light snack</option>
                <option value={30}>30 g · snack portion</option>
                <option value={40}>40 g · larger portion</option>
                <option value={50}>50 g · half pack example</option>
                <option value={100}>100 g · label reference</option>
              </select>
            </label>
            <div className="analytics-toggle" role="group" aria-label="Nutrition display basis">
              <button type="button" className={nutritionView === "portion" ? "active" : ""} aria-pressed={nutritionView === "portion"} onClick={() => setNutritionView("portion")}>My portion</button>
              <button type="button" className={nutritionView === "100g" ? "active" : ""} aria-pressed={nutritionView === "100g"} onClick={() => setNutritionView("100g")}>Per 100 g</button>
            </div>
          </div>
          <div className="analytics-summary">
            <div><span>Energy</span><strong>{(nutritionView === "portion" ? portionNutrients.energy : selected.nutrients.energy) === undefined ? "—" : `${Math.round((nutritionView === "portion" ? portionNutrients.energy! : selected.nutrients.energy!))}`}<small> kcal</small></strong><em>{nutritionView === "portion" ? `in ${portionGrams} g` : "per 100 g"}</em></div>
            <div><span>Sugars</span><strong>{(nutritionView === "portion" ? portionNutrients.sugar : selected.nutrients.sugar) === undefined ? "—" : (nutritionView === "portion" ? portionNutrients.sugar! : selected.nutrients.sugar!).toFixed(1)}<small> g</small></strong><em>reported value</em></div>
            <div><span>Protein</span><strong>{(nutritionView === "portion" ? portionNutrients.protein : selected.nutrients.protein) === undefined ? "—" : (nutritionView === "portion" ? portionNutrients.protein! : selected.nutrients.protein!).toFixed(1)}<small> g</small></strong><em>reported value</em></div>
          </div>
          <div className="sectionhead analytics-subhead"><div><h3>Nutrition breakdown</h3><p>{nutritionView === "portion" ? `Estimated amounts in a ${portionGrams} g portion` : "Reported amounts per 100 g"}</p></div></div>
          {([
            { key: "energy", label: "Energy", unit: "kcal", max: 600 },
            { key: "carbohydrate", label: "Carbohydrate", unit: "g", max: 100 },
            { key: "sugar", label: "Total sugars", unit: "g", max: 30 },
            { key: "fat", label: "Total fat", unit: "g", max: 100 },
            { key: "saturatedFat", label: "Saturated fat", unit: "g", max: 15 },
            { key: "salt", label: "Salt", unit: "g", max: 3 },
            { key: "fiber", label: "Fibre", unit: "g", max: 15 },
            { key: "protein", label: "Protein", unit: "g", max: 30 }
          ] as const).map(item => {
            const values = nutritionView === "portion" ? portionNutrients : selected.nutrients;
            const value = values[item.key];
            return <div className="nutrient-row" key={item.key}>
              <div className="nutrient-label"><strong>{item.label}</strong><span>{value === undefined ? "Not reported" : `${value.toFixed(1)} ${item.unit}`}</span></div>
              <div className="nutrient-track" role="progressbar" aria-label={item.label} aria-valuemin={0} aria-valuemax={item.max} aria-valuenow={value === undefined ? 0 : Math.min(value, item.max)}><span style={{ width: value === undefined ? "0%" : `${Math.min(100, (value / item.max) * 100)}%` }} /></div>
            </div>;
          })}
          <div className="macro-panel">
            <div><h3>Macronutrient energy split</h3><p>Estimated share of energy from carbohydrate, fat and protein.</p></div>
            {macroDistribution ? <><div className="macro-stack" role="img" aria-label={`Carbohydrate ${macroDistribution.carbohydrate} percent, fat ${macroDistribution.fat} percent, protein ${macroDistribution.protein} percent`}><span style={{width:`${macroDistribution.carbohydrate}%`}}/><span style={{width:`${macroDistribution.fat}%`}}/><span style={{width:`${macroDistribution.protein}%`}}/></div><div className="macro-legend"><span>Carbs <strong>{macroDistribution.carbohydrate}%</strong></span><span>Fat <strong>{macroDistribution.fat}%</strong></span><span>Protein <strong>{macroDistribution.protein}%</strong></span></div></> : <p className="macro-missing">Not enough reported carbohydrate, fat and protein data to calculate a macro split.</p>}
          </div>
          <p className="chart-note">Portion figures are mathematical estimates scaled from per-100 g label data, not measured serving values. Bar lengths are display aids, not recommended limits. Missing values remain unknown and are never treated as zero.</p>
        </div>

        <div className="ingredient-panel">
          <div className="sectionhead">
            <div>
              <h2>Ingredient & allergen notes</h2>
              <p>Rule-based label observations, not an AI safety verdict.</p>
            </div>
          </div>
          <div className="ingredient-coverage">
            <span className={selected.ingredients ? "coverage-dot available" : "coverage-dot"} />
            <span>{selected.ingredients ? "Ingredient list available" : "Ingredient list not supplied by catalogue"}</span>
            <span className="coverage-separator">·</span>
            <span>{selected.allergens ? "Allergen declaration available" : "No allergen declaration supplied"}</span>
          </div>
          {selected.ingredients ? <p className="ingredient-text">{selected.ingredients}</p> : <p className="muted">Ingredient text is not available in the source record. This is unknown information, not an ingredient-free product.</p>}
          {selected.allergens && <div className="declared-allergens"><strong>Source-declared allergens:</strong><p>{selected.allergens}</p></div>}
          {selected.additives && selected.additives.length > 0 && <p className="muted"><strong>Database additive tags:</strong> {selected.additives.join(", ")}</p>}
          {ingredientFindings.length ? ingredientFindings.map((finding, index) => (
            <div className="finding" key={`${finding.category}-${finding.ingredient}-${index}`}>
              <span className={`finding-tag ${finding.category}`}>{finding.category}</span>
              <div>
                <strong>{finding.ingredient}: {finding.note}</strong>
                <p>{finding.context}</p>
                <span className="finding-source">Matched in {finding.source}</span>
              </div>
            </div>
          )) : <p className="muted">No matching ingredient notes were identified by the current rules. This does not mean the product is risk-free.</p>}
        </div>

        <IngredientGuide ingredients={selected.ingredients} />

        <ProductPassport product={selected} />

        <div className="sectionhead" style={{ marginTop: 24 }}>
          <div><h2>Similar products in the catalogue</h2><p>Real products from the available catalogue, matched by category and sorted by reported sugar where possible.</p></div>
        </div>
        {alternatives(selected, products).length ? <div className="related-products">{alternatives(selected, products).map(item => <button type="button" className="related-product" key={item.id} onClick={() => { setSelected(item); document.getElementById("analysis")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}><strong>{item.name}</strong><small>{item.brand}</small><span>{item.nutrients.sugar === undefined ? "Sugar not reported" : `${item.nutrients.sugar.toFixed(1)} g sugars / 100 g`}</span></button>)}</div> : <p className="muted">No sufficiently similar real catalogue products are currently available in this search. Try another category; we do not invent alternatives.</p>}

        <div className="notice"><strong>Important:</strong> SnackSafe’s score is an experimental, educational nutrition indicator using per-100 g values and prototype thresholds. It is not an official FSSAI rating, medical diagnosis, or probability of harm. A numerical score is withheld when fewer than 3 of 6 factors are available. Missing values are not treated as zero. Serving size, frequency, dietary needs and the full diet matter. Product data is community-contributed and may be incomplete or incorrect. Verify the physical package before making decisions.</div>
      </section>

      <footer className="site-footer">
        <div className="footer-brand"><span className="brand-mark">S<span>✓</span></span><div><strong>SnackSafe</strong><small>Make every label a little clearer.</small></div></div>
        <div className="footer-meta"><span>Product data: Open Food Facts</span><span>Built with care by Sarveyasha Sodhiya</span><span><Link href="/privacy">Privacy</Link> · <Link href="/terms">Terms</Link></span></div>
        <p>SnackSafe is an educational prototype. Product and ingredient data may be incomplete; always verify the physical package. Its experimental indicator is not an official FSSAI or medical rating.</p>
      </footer>
      {scannerOpen && <BarcodeScanner onDetected={lookupBarcode} onClose={() => setScannerOpen(false)} />}
    </main>
  );
}
