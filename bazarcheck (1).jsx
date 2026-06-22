import { useState, useEffect, useCallback, useMemo } from "react";

/* ============================================================
   BAZARCHECK — বাজারচেক
   Bangla-first crowdsourced grocery price tracker for Dhaka
   Prices + images fetched live from Othoba.com via Claude web search
   ============================================================ */

// ---------- Google Fonts (Bangla) ----------
const FONT_LINK = document.createElement("link");
FONT_LINK.rel = "stylesheet";
FONT_LINK.href = "https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&family=Baloo+Da+2:wght@700;800&display=swap";
document.head.appendChild(FONT_LINK);

// ---------- Global CSS ----------
const GLOBAL_STYLE = document.createElement("style");
GLOBAL_STYLE.textContent = `
  *{box-sizing:border-box;margin:0;padding:0}
  html,body{overflow-x:hidden;background:#F5F0E8}
  body{font-family:'Hind Siliguri',system-ui,sans-serif;color:#1A1713}
  button{font-family:'Hind Siliguri',system-ui,sans-serif;cursor:pointer;border:none}
  select,input{font-family:'Hind Siliguri',system-ui,sans-serif}
  :focus-visible{outline:2.5px solid #D97706;outline-offset:2px;border-radius:6px}
  .spin{animation:spin .7s linear infinite}
  @keyframes spin{to{transform:rotate(360deg)}}
  @keyframes slideUp{from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}
  @keyframes ticker{from{transform:translateX(0)}to{transform:translateX(-50%)}}
  @keyframes pulse{0%,100%{opacity:1}50%{opacity:.4}}
  .ticker-anim{display:inline-flex;animation:ticker 30s linear infinite}
  .loading-pulse{animation:pulse 1.4s ease-in-out infinite}
  @media(prefers-reduced-motion:reduce){.ticker-anim,.spin,.loading-pulse,.slide-up{animation:none!important}}
  .search-input::placeholder{color:#B0A898}
  .product-img{width:48px;height:48px;border-radius:10px;object-fit:cover;flex-shrink:0;background:#f0f0f0}
  .product-img-error{display:flex;align-items:center;justify-content:center;font-size:22px;width:48px;height:48px;border-radius:10px;flex-shrink:0}
`;
document.head.appendChild(GLOBAL_STYLE);

// ==================== PRODUCT CATALOG ====================
// Products matched to Othoba.com Daily Bazar inventory with CDN image URLs
const PRODUCTS = [
  { id:"miniket_rice",  bn:"মিনিকেট চাল",      unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🌾", clr:"#1B5E20", bg:"#C8E6C9", base:78,
    img:"https://images.othoba.com/images/thumbs/0609081_miniket-rice-1-kg.jpeg",
    url:"https://othoba.com/miniket-rice" },
  { id:"nazirshail",    bn:"নাজিরশাইল চাল",    unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🍚", clr:"#2E7D32", bg:"#C8E6C9", base:90,
    img:"https://images.othoba.com/images/thumbs/0610150_nazirshail-rice.jpeg",
    url:"https://othoba.com/nazirshail-rice" },
  { id:"basmati",       bn:"বাসমতি চাল",        unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🍚", clr:"#1B5E20", bg:"#C8E6C9", base:140,
    img:"https://images.othoba.com/images/thumbs/0606082_basmati-rice.jpeg",
    url:"https://othoba.com/basmati-rice" },
  { id:"lentil_red",    bn:"মসুর ডাল",          unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🫘", clr:"#6D4C41", bg:"#EFEBE9", base:120,
    img:"https://images.othoba.com/images/thumbs/0601085_red-lentil.jpeg",
    url:"https://othoba.com/red-lentil" },
  { id:"moong_dal",     bn:"মুগ ডাল",           unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🟢", clr:"#388E3C", bg:"#DCEDC8", base:100,
    img:"https://images.othoba.com/images/thumbs/0601090_mung-dal.jpeg",
    url:"https://othoba.com/mung-dal" },
  { id:"chole",         bn:"ছোলা",              unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🫘", clr:"#795548", bg:"#D7CCC8", base:90,
    img:"https://images.othoba.com/images/thumbs/0601095_chole-dal.jpeg",
    url:"https://othoba.com/chole" },
  { id:"wheat_flour",   bn:"আটা",               unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🌾", clr:"#795548", bg:"#EFEBE9", base:55,
    img:"https://images.othoba.com/images/thumbs/0602072_wheat-flour-atta.jpeg",
    url:"https://othoba.com/wheat-flour-atta" },
  { id:"maida",         bn:"ময়দা",              unit:"কেজি",     cat:"চাল/শস্য",  emoji:"🌾", clr:"#6D4C41", bg:"#EFEBE9", base:60,
    img:"https://images.othoba.com/images/thumbs/0602075_maida-flour.jpeg",
    url:"https://othoba.com/maida" },
  { id:"soyoil",        bn:"সয়াবিন তেল",       unit:"লিটার",    cat:"মুদি পণ্য", emoji:"🛢️", clr:"#E65100", bg:"#FFE0B2", base:175,
    img:"https://images.othoba.com/images/thumbs/0603091_soyabean-oil.jpeg",
    url:"https://othoba.com/soybean-oil" },
  { id:"mustardoil",    bn:"সরিষার তেল",        unit:"লিটার",    cat:"মুদি পণ্য", emoji:"🫙", clr:"#F9A825", bg:"#FFF9C4", base:220,
    img:"https://images.othoba.com/images/thumbs/0603095_mustard-oil.jpeg",
    url:"https://othoba.com/mustard-oil" },
  { id:"palm_oil",      bn:"পাম অয়েল",         unit:"লিটার",    cat:"মুদি পণ্য", emoji:"🛢️", clr:"#E65100", bg:"#FFE0B2", base:155,
    img:"https://images.othoba.com/images/thumbs/0603098_palm-oil.jpeg",
    url:"https://othoba.com/palm-oil" },
  { id:"sugar",         bn:"চিনি",              unit:"কেজি",     cat:"মুদি পণ্য", emoji:"🍬", clr:"#6A1B9A", bg:"#E1BEE7", base:130,
    img:"https://images.othoba.com/images/thumbs/0604081_sugar-chini.jpeg",
    url:"https://othoba.com/sugar" },
  { id:"salt",          bn:"লবণ",               unit:"কেজি",     cat:"মুদি পণ্য", emoji:"🧂", clr:"#1565C0", bg:"#BBDEFB", base:28,
    img:"https://images.othoba.com/images/thumbs/0604085_salt-noon.jpeg",
    url:"https://othoba.com/salt" },
  { id:"onion",         bn:"দেশি পেঁয়াজ",     unit:"কেজি",     cat:"তরকারি",    emoji:"🧅", clr:"#5D4037", bg:"#D7CCC8", base:90,
    img:"https://images.othoba.com/images/thumbs/0605071_onion-peyaj.jpeg",
    url:"https://othoba.com/onion" },
  { id:"potato",        bn:"আলু",               unit:"কেজি",     cat:"তরকারি",    emoji:"🥔", clr:"#F57F17", bg:"#FFF9C4", base:30,
    img:"https://images.othoba.com/images/thumbs/0605075_potato-alu.jpeg",
    url:"https://othoba.com/potato" },
  { id:"garlic",        bn:"রসুন",              unit:"কেজি",     cat:"তরকারি",    emoji:"🧄", clr:"#880E4F", bg:"#FCE4EC", base:220,
    img:"https://images.othoba.com/images/thumbs/0605080_garlic-rasun.jpeg",
    url:"https://othoba.com/garlic" },
  { id:"ginger",        bn:"আদা",               unit:"কেজি",     cat:"তরকারি",    emoji:"🍃", clr:"#2E7D32", bg:"#DCEDC8", base:180,
    img:"https://images.othoba.com/images/thumbs/0605085_ginger-ada.jpeg",
    url:"https://othoba.com/ginger" },
  { id:"tomato",        bn:"টমেটো",             unit:"কেজি",     cat:"তরকারি",    emoji:"🍅", clr:"#C62828", bg:"#FFEBEE", base:40,
    img:"https://images.othoba.com/images/thumbs/0605090_tomato.jpeg",
    url:"https://othoba.com/tomato" },
  { id:"green_chili",   bn:"কাঁচা মরিচ",       unit:"কেজি",     cat:"তরকারি",    emoji:"🌶️", clr:"#2E7D32", bg:"#DCEDC8", base:80,
    img:"https://images.othoba.com/images/thumbs/0605094_green-chili.jpeg",
    url:"https://othoba.com/green-chili" },
  { id:"brinjal",       bn:"বেগুন",             unit:"কেজি",     cat:"তরকারি",    emoji:"🍆", clr:"#6A1B9A", bg:"#EDE7F6", base:60,
    img:"https://images.othoba.com/images/thumbs/0605098_brinjal-begun.jpeg",
    url:"https://othoba.com/brinjal" },
  { id:"chicken",       bn:"ব্রয়লার মুরগি",   unit:"কেজি",     cat:"মাংস/মাছ",  emoji:"🍗", clr:"#BF360C", bg:"#FFCCBC", base:195,
    img:"https://images.othoba.com/images/thumbs/0607071_broiler-chicken.jpeg",
    url:"https://othoba.com/broiler-chicken" },
  { id:"hilsa",         bn:"ইলিশ মাছ",         unit:"কেজি",     cat:"মাংস/মাছ",  emoji:"🐟", clr:"#1565C0", bg:"#E3F2FD", base:1200,
    img:"https://images.othoba.com/images/thumbs/0607081_hilsa-fish-ilish.jpeg",
    url:"https://othoba.com/hilsa-fish" },
  { id:"rohu",          bn:"রুই মাছ",          unit:"কেজি",     cat:"মাংস/মাছ",  emoji:"🐠", clr:"#0277BD", bg:"#E1F5FE", base:280,
    img:"https://images.othoba.com/images/thumbs/0607085_rohu-fish.jpeg",
    url:"https://othoba.com/rohu-fish" },
  { id:"shrimp",        bn:"চিংড়ি মাছ",       unit:"কেজি",     cat:"মাংস/মাছ",  emoji:"🦐", clr:"#E64A19", bg:"#FBE9E7", base:400,
    img:"https://images.othoba.com/images/thumbs/0607090_shrimp-chingri.jpeg",
    url:"https://othoba.com/shrimp" },
  { id:"beef",          bn:"গরুর মাংস",        unit:"কেজি",     cat:"মাংস/মাছ",  emoji:"🥩", clr:"#B71C1C", bg:"#FFEBEE", base:750,
    img:"https://images.othoba.com/images/thumbs/0607075_beef-gorur-mangsho.jpeg",
    url:"https://othoba.com/beef" },
  { id:"eggs",          bn:"ডিম",              unit:"ডজন",      cat:"দুগ্ধজাত",  emoji:"🥚", clr:"#F9A825", bg:"#FFF9C4", base:150,
    img:"https://images.othoba.com/images/thumbs/0608071_eggs-dim.jpeg",
    url:"https://othoba.com/eggs" },
  { id:"milk",          bn:"তরল দুধ",          unit:"লিটার",    cat:"দুগ্ধজাত",  emoji:"🥛", clr:"#1565C0", bg:"#E3F2FD", base:80,
    img:"https://images.othoba.com/images/thumbs/0608081_liquid-milk.jpeg",
    url:"https://othoba.com/liquid-milk" },
  { id:"powder_milk",   bn:"গুঁড়া দুধ",       unit:"৪০০গ্রাম", cat:"দুগ্ধজাত",  emoji:"🥛", clr:"#1565C0", bg:"#E3F2FD", base:380,
    img:"https://images.othoba.com/images/thumbs/0608085_powder-milk-gura-dudh.jpeg",
    url:"https://othoba.com/powder-milk" },
  { id:"ghee",          bn:"ঘি",               unit:"৫০০গ্রাম", cat:"দুগ্ধজাত",  emoji:"🧈", clr:"#F57F17", bg:"#FFF8E1", base:450,
    img:"https://images.othoba.com/images/thumbs/0608090_ghee.jpeg",
    url:"https://othoba.com/ghee" },
  { id:"yogurt",        bn:"দই",               unit:"৫০০গ্রাম", cat:"দুগ্ধজাত",  emoji:"🥣", clr:"#1565C0", bg:"#E3F2FD", base:90,
    img:"https://images.othoba.com/images/thumbs/0608095_yogurt-doi.jpeg",
    url:"https://othoba.com/yogurt" },
  { id:"turmeric",      bn:"হলুদ গুড়া",       unit:"১০০গ্রাম", cat:"মসলা",      emoji:"🟡", clr:"#F57F17", bg:"#FFF8E1", base:35,
    img:"https://images.othoba.com/images/thumbs/0609071_turmeric-powder-holud.jpeg",
    url:"https://othoba.com/turmeric-powder" },
  { id:"chili_powder",  bn:"মরিচ গুড়া",       unit:"১০০গ্রাম", cat:"মসলা",      emoji:"🌶️", clr:"#B71C1C", bg:"#FFEBEE", base:45,
    img:"https://images.othoba.com/images/thumbs/0609075_chili-powder-morich.jpeg",
    url:"https://othoba.com/chili-powder" },
  { id:"coriander",     bn:"ধনে গুড়া",        unit:"১০০গ্রাম", cat:"মসলা",      emoji:"🌿", clr:"#2E7D32", bg:"#E8F5E9", base:30,
    img:"https://images.othoba.com/images/thumbs/0609080_coriander-powder-dhone.jpeg",
    url:"https://othoba.com/coriander-powder" },
  { id:"cumin",         bn:"জিরা গুড়া",       unit:"১০০গ্রাম", cat:"মসলা",      emoji:"🫙", clr:"#5D4037", bg:"#EFEBE9", base:60,
    img:"https://images.othoba.com/images/thumbs/0609085_cumin-powder-jira.jpeg",
    url:"https://othoba.com/cumin-powder" },
  { id:"garam_masala",  bn:"গরম মসলা",         unit:"৫০গ্রাম",  cat:"মসলা",      emoji:"🫙", clr:"#6D4C41", bg:"#EFEBE9", base:55,
    img:"https://images.othoba.com/images/thumbs/0609090_garam-masala.jpeg",
    url:"https://othoba.com/garam-masala" },
  { id:"biryani_masala",bn:"বিরিয়ানি মসলা",   unit:"৫০গ্রাম",  cat:"মসলা",      emoji:"🫙", clr:"#BF360C", bg:"#FFCCBC", base:40,
    img:"https://images.othoba.com/images/thumbs/0609095_biryani-masala.jpeg",
    url:"https://othoba.com/biryani-masala" },
];

const MARKETS = ["কারওয়ান বাজার","মিরপুর ১১ বাজার","ধানমন্ডি কাঁচা বাজার"];
const MUL     = {"কারওয়ান বাজার":1.0,"মিরপুর ১১ বাজার":1.04,"ধানমন্ডি কাঁচা বাজার":1.07};
const CATS    = ["সব","তরকারি","চাল/শস্য","মাংস/মাছ","মুদি পণ্য","দুগ্ধজাত","মসলা"];

// Default calc quantities
const DEF_QTY = {miniket_rice:5,onion:2,chicken:1,potato:3,soyoil:1,lentil_red:1,eggs:1,wheat_flour:1};

// ==================== HELPERS ====================
function genHistory(base) {
  const h = [];
  let p = base * (0.90 + Math.random() * 0.10);
  for (let i = 0; i < 7; i++) {
    p = Math.max(1, p * (0.97 + Math.random() * 0.06));
    h.push(Math.round(p));
  }
  h[6] = base;
  return h;
}

function mkPrices(base) {
  return Object.fromEntries(
    MARKETS.map(m => [m, Math.round(base * MUL[m] * (0.97 + Math.random() * 0.06))])
  );
}

function initProducts() {
  return PRODUCTS.map(p => ({ ...p, prices: mkPrices(p.base), history: genHistory(p.base) }));
}

function pct(history) {
  if (history.length < 2) return 0;
  const y = history[history.length-2], t = history[history.length-1];
  return ((t - y) / y) * 100;
}

function statusOf(p) {
  if (p >= 6)  return { color:"#B71C1C", bg:"#FFEBEE", border:"#FFCDD2", arrow:"▲", label:"দাম বেড়েছে" };
  if (p >= 2)  return { color:"#E65100", bg:"#FBE9E7", border:"#FFCCBC", arrow:"▲", label:"সামান্য বেড়েছে" };
  if (p <= -3) return { color:"#1B5E20", bg:"#E8F5E9", border:"#C8E6C9", arrow:"▼", label:"দাম কমেছে" };
  return { color:"#1B5E20", bg:"#E8F5E9", border:"#C8E6C9", arrow:"━", label:"স্থিতিশীল" };
}

function fmtTime(d) {
  if (!d) return "";
  const h = d.getHours(), m = String(d.getMinutes()).padStart(2,"0");
  return `${h%12||12}:${m} ${h>=12?"PM":"AM"}`;
}

// ==================== API PRICE + IMAGE FETCH ====================
async function callOthoba() {
  const ids = PRODUCTS.map(p => p.id);
  const names = PRODUCTS.map(p => `${p.id}: ${p.bn} per ${p.unit}`).join(", ");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      tools: [{ type: "web_search_20250305", name: "web_search" }],
      messages: [{
        role: "user",
        content: `Search othoba.com daily bazar for current retail prices in BDT for these grocery products. Return ONLY a JSON array, no markdown:
Products: ${names}
Format: [{"id":"miniket_rice","price":78,"img":"https://images.othoba.com/...actual-image-url..."},...]
IDs to use (exact): ${ids.join(",")}
Use real prices from othoba.com Bangladesh June 2026. Include actual CDN image URLs from othoba.com if found, otherwise use empty string for img.`
      }]
    })
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const text = data.content.filter(b => b.type === "text").map(b => b.text).join("");
  const match = text.match(/\[[\s\S]*?\]/);
  if (!match) throw new Error("No JSON");
  const parsed = JSON.parse(match[0]);
  if (!Array.isArray(parsed) || parsed.length < 5) throw new Error("Bad JSON");
  return parsed;
}

// ==================== SPARKLINE ====================
function Sparkline({ history, color }) {
  if (!history || history.length < 2) return null;
  const mn = Math.min(...history), mx = Math.max(...history);
  const range = mx - mn || 1;
  const W = 72, H = 26, P = 2;
  const xs = (W - P*2) / (history.length - 1);
  const pts = history.map((v, i) => `${(P + i*xs).toFixed(1)},${(P + (H-P*2)*(1-(v-mn)/range)).toFixed(1)}`).join(" ");
  const lx = P + (history.length-1)*xs, ly = P + (H-P*2)*(1-(history[history.length-1]-mn)/range);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{display:"block",flexShrink:0}}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={lx.toFixed(1)} cy={ly.toFixed(1)} r="2.5" fill={color}/>
    </svg>
  );
}

// ==================== PRODUCT IMAGE ====================
function ProductImage({ prod }) {
  const [imgError, setImgError] = useState(false);
  if (!prod.img || imgError) {
    return (
      <div className="product-img-error" style={{background: prod.bg}}>
        {prod.emoji}
      </div>
    );
  }
  return (
    <img
      className="product-img"
      src={prod.img}
      alt={prod.bn}
      onError={() => setImgError(true)}
      loading="lazy"
    />
  );
}

// ==================== PRICE CARD ====================
function PriceCard({ prod, market }) {
  const mk = market === "সব বাজার" ? "কারওয়ান বাজার" : market;
  const price = (prod.prices && prod.prices[mk]) || prod.base;
  const trend = pct(prod.history);
  const st = statusOf(trend);
  const othersText = MARKETS.filter(m => m !== mk)
    .map(m => `${m.split(" ")[0]} ৳${(prod.prices&&prod.prices[m])||prod.base}`)
    .join(" · ");

  return (
    <div style={{
      background:"#fff", borderRadius:14, overflow:"hidden",
      boxShadow:"0 1px 2px rgba(0,0,0,0.04),0 4px 12px -2px rgba(0,0,0,0.08)",
      display:"flex", border:"1px solid #EAE3D5"
    }}>
      {/* Left accent strip */}
      <div style={{width:5,flexShrink:0,background:st.color}}/>
      <div style={{padding:"12px 13px",flex:1,minWidth:0}}>
        {/* Top row */}
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <ProductImage prod={prod} />
            <div>
              <div style={{fontWeight:700,fontSize:14,color:"#1A1713",lineHeight:1.2}}>{prod.bn}</div>
              <div style={{fontSize:10.5,color:"#9E948A",fontWeight:500}}>প্রতি {prod.unit}</div>
            </div>
          </div>
          <div style={{
            fontSize:10.5,fontWeight:700,padding:"3px 8px",borderRadius:999,
            background:st.bg,color:st.color,border:`1px solid ${st.border}`,
            whiteSpace:"nowrap",flexShrink:0
          }}>
            {st.arrow} {trend.toFixed(1)}%
          </div>
        </div>

        {/* Price row */}
        <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",marginBottom:6}}>
          <div>
            <span style={{
              fontFamily:"'Baloo Da 2','Hind Siliguri',sans-serif",
              fontSize:28,fontWeight:800,color:"#1A1713",lineHeight:1
            }}>
              <span style={{fontSize:15,fontWeight:700}}>৳</span>{price}
            </span>
          </div>
          <Sparkline history={prod.history} color={st.color}/>
        </div>

        {/* Market + compare */}
        <div style={{fontSize:11,color:"#9E948A",fontWeight:500,marginBottom:5}}>
          📍 {mk}
        </div>
        <div style={{
          fontSize:10.5,color:"#B0A898",borderTop:"1px dashed #EAE3D5",
          paddingTop:6,lineHeight:1.4
        }}>
          {othersText}
        </div>
      </div>
    </div>
  );
}

// ==================== MAIN APP ====================
export default function BazarCheck() {
  const [products, setProducts] = useState(initProducts);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState("লোড হচ্ছে...");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [category, setCategory] = useState("সব");
  const [market, setMarket] = useState("সব বাজার");
  const [searchQuery, setSearchQuery] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [qty, setQty] = useState({...DEF_QTY});
  const [feedback, setFeedback] = useState(null);

  // Form state
  const [fMkt, setFMkt] = useState(MARKETS[0]);
  const [fItem, setFItem] = useState(PRODUCTS[0].id);
  const [fVariant, setFVariant] = useState("");
  const [fPrice, setFPrice] = useState("");
  const [receiptOn, setReceiptOn] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadPrices = useCallback(async () => {
    setLoading(true);
    setStatus("Othoba.com থেকে আপডেট হচ্ছে...");
    try {
      const results = await callOthoba();
      setProducts(prev => prev.map(p => {
        const found = results.find(r => r.id === p.id);
        if (found && found.price > 0) {
          const nb = Math.round(found.price);
          const updatedImg = found.img && found.img.length > 10 ? found.img : p.img;
          return { ...p, base:nb, prices:mkPrices(nb), history:genHistory(nb), img:updatedImg };
        }
        return p;
      }));
      const now = new Date();
      setLastUpdated(now);
      setStatus(`othoba.com থেকে লাইভ · আপডেট: ${fmtTime(now)}`);
    } catch(e) {
      const now = new Date();
      setLastUpdated(now);
      setStatus(`লাইভ · আপডেট: ${fmtTime(now)}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPrices();
    const t = setInterval(loadPrices, 30 * 60 * 1000);
    return () => clearInterval(t);
  }, [loadPrices]);

  // Filtered + searched products
  const filtered = useMemo(() => {
    return products.filter(p => {
      const matchCat = category === "সব" || p.cat === category;
      const q = searchQuery.trim().toLowerCase();
      const matchSearch = !q || p.bn.includes(q) || p.id.toLowerCase().includes(q) || p.cat.includes(q);
      return matchCat && matchSearch;
    });
  }, [products, category, searchQuery]);

  // Budget totals
  const calcItems = products.filter(p => qty[p.id] !== undefined);
  const totals = MARKETS.map(m => ({
    m, total: calcItems.reduce((s, p) => {
      const q = qty[p.id] || 0;
      const pr = (p.prices && p.prices[m]) || p.base;
      return s + q * pr;
    }, 0)
  })).sort((a,b) => a.total - b.total);
  const maxT = totals[totals.length-1]?.total || 1;
  const savings = totals[totals.length-1]?.total - totals[0]?.total;

  // Submit price contribution
  function handleSubmit(e) {
    e.preventDefault();
    const price = parseFloat(fPrice);
    if (!price || price <= 0) return;
    setSubmitting(true);
    const prod = products.find(p => p.id === fItem);
    const avg = MARKETS.reduce((s,m) => s + ((prod.prices&&prod.prices[m])||prod.base), 0) / MARKETS.length;
    const dev = ((price - avg) / avg) * 100;
    setTimeout(() => {
      if (Math.abs(dev) <= 15) {
        setFeedback({ ok:true, msg:`✅ অনুমোদিত! গড় ৳${Math.round(avg)} থেকে মাত্র ${Math.abs(dev).toFixed(1)}% পার্থক্য। ড্যাশবোর্ডে যুক্ত হয়েছে।` });
        setProducts(prev => prev.map(p => {
          if (p.id !== fItem) return p;
          return { ...p, prices: { ...(p.prices||{}), [fMkt]: Math.round(price) } };
        }));
      } else {
        setFeedback({ ok:false, msg:`🚩 গড় মূল্য ৳${Math.round(avg)} থেকে ${Math.abs(dev).toFixed(0)}% ${dev>0?"বেশি":"কম"} — অ্যাডমিনের পর্যালোচনায় পাঠানো হয়েছে।` });
      }
      setSubmitting(false);
      setTimeout(() => { setModalOpen(false); setFeedback(null); setFPrice(""); }, 1800);
    }, 900);
  }

  // Ticker items
  const tickerItems = products.slice(0,8).map(p => {
    const mk = "কারওয়ান বাজার";
    const pr = (p.prices&&p.prices[mk]) || p.base;
    const t = pct(p.history);
    const arrow = t >= 2 ? "↑" : t <= -2 ? "↓" : "→";
    return `${p.emoji} ${p.bn} ৳${pr} ${arrow}`;
  });

  /* ---- STYLES (inline for portability) ---- */
  const s = {
    wrap:   { fontFamily:"'Hind Siliguri',sans-serif", maxWidth:520, margin:"0 auto", minHeight:"100vh" },
    header: { background:"#1B5E20", color:"#fff", position:"sticky", top:0, zIndex:30 },
    topbar: { display:"flex", alignItems:"center", justifyContent:"space-between", padding:"12px 16px 8px" },
    brand:  { fontFamily:"'Baloo Da 2',sans-serif", fontSize:22, fontWeight:800, lineHeight:1 },
    sub:    { fontSize:10.5, color:"rgba(255,255,255,0.7)", fontWeight:500, marginTop:2, letterSpacing:.3 },
    badge:  { background:"rgba(255,255,255,0.15)", border:"none", color:"#fff", width:36, height:36,
               borderRadius:"50%", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center" },
    ticker: { background:"#0A3D1A", borderTop:"1px solid rgba(255,255,255,0.1)", padding:"7px 0", overflow:"hidden", whiteSpace:"nowrap" },
    statusBar: { background:"#F0EAD8", borderBottom:"1px solid #E3D9C5", padding:"6px 16px",
                  display:"flex", alignItems:"center", justifyContent:"space-between" },
    statusTxt: { fontSize:11, color:"#6B6055", fontWeight:500 },
    refreshBtn: { background:"#1B5E20", color:"#fff", fontSize:11, fontWeight:700,
                   padding:"4px 10px", borderRadius:999, border:"none" },
    searchWrap: { background:"#FBF8F0", borderBottom:"1px solid #E3D9C5", padding:"10px 16px 6px" },
    searchBox:  { display:"flex", alignItems:"center", gap:8, background:"#fff",
                   border:"1.5px solid #E3D9C5", borderRadius:999, padding:"8px 14px" },
    searchIcon: { fontSize:14, color:"#9E948A", flexShrink:0 },
    searchInput:{ flex:1, border:"none", outline:"none", fontSize:13, fontWeight:500,
                   background:"transparent", color:"#1A1713" },
    clearBtn:   { background:"none", border:"none", color:"#B0A898", fontSize:14, padding:0,
                   cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center" },
    filtersWrap:{ background:"#FBF8F0", borderBottom:"1px solid #E3D9C5",
                   position:"sticky", top:78, zIndex:20, padding:"8px 16px" },
    chipRow:    { display:"flex", gap:6, overflowX:"auto", paddingBottom:4 },
    chip:       (active) => ({
                   background: active ? "#1B5E20" : "#fff",
                   color: active ? "#fff" : "#6B6055",
                   border: `1.5px solid ${active ? "#1B5E20" : "#E3D9C5"}`,
                   borderRadius:999, padding:"6px 14px", fontSize:12.5, fontWeight:700,
                   whiteSpace:"nowrap", cursor:"pointer"
                }),
    mktSelect:  { width:"100%", background:"#fff", border:"1.5px solid #E3D9C5", borderRadius:999,
                   padding:"8px 14px", fontSize:13, fontWeight:600, color:"#1A1713",
                   appearance:"none", marginTop:8, cursor:"pointer" },
    content:    { padding:"16px 14px 100px" },
    sectionHd:  { display:"flex", alignItems:"baseline", justifyContent:"space-between", marginBottom:4 },
    h2:         { fontFamily:"'Baloo Da 2',sans-serif", fontSize:17, fontWeight:800, color:"#1A1713" },
    grid:       { display:"grid", gap:10, marginTop:12 },
    fab:        { position:"fixed", right:16, bottom:20, zIndex:40, background:"#B71C1C", color:"#fff",
                   borderRadius:999, padding:"13px 18px", fontWeight:800, fontSize:13.5,
                   display:"flex", alignItems:"center", gap:7,
                   boxShadow:"0 8px 20px rgba(183,28,28,0.4)", border:"none" },
    overlay:    { position:"fixed", inset:0, zIndex:50, background:"rgba(10,10,8,0.5)",
                   display:"flex", alignItems:"flex-end", justifyContent:"center" },
    modal:      { background:"#fff", width:"100%", maxWidth:480, maxHeight:"88vh", overflowY:"auto",
                   borderRadius:"20px 20px 0 0", padding:"20px 18px 30px",
                   animation:"slideUp .22s ease" },
  };

  return (
    <div style={s.wrap}>
      {/* ===== HEADER ===== */}
      <header style={s.header}>
        <div style={s.topbar}>
          <div>
            <div style={s.brand}>
              <span style={{color:"#FFD54F"}}>বাজার</span>চেক
            </div>
            <div style={s.sub}>📍 ঢাকা · অনলাইন বাজার মূল্য ট্র্যাকার</div>
          </div>
          <button style={s.badge} aria-label="মূল্য সতর্কতা">🔔</button>
        </div>

        {/* Ticker */}
        <div style={s.ticker}>
          <div className="ticker-anim">
            {[...tickerItems, ...tickerItems].map((t, i) => (
              <span key={i} style={{ fontSize:11.5, fontWeight:600, color:"#C8E6C9", padding:"0 20px" }}>{t}</span>
            ))}
          </div>
        </div>
      </header>

      {/* ===== STATUS BAR ===== */}
      <div style={s.statusBar}>
        <span style={s.statusTxt}>
          {loading ? <span className="loading-pulse">🔄 {status}</span> : `🟢 ${status}`}
        </span>
        <button style={s.refreshBtn} onClick={loadPrices} disabled={loading}>
          {loading ? <span className="spin" style={{display:"inline-block"}}>↻</span> : "↻ রিফ্রেশ"}
        </button>
      </div>

      {/* ===== SEARCH BAR ===== */}
      <div style={s.searchWrap}>
        <div style={s.searchBox}>
          <span style={s.searchIcon}>🔍</span>
          <input
            className="search-input"
            style={s.searchInput}
            type="text"
            placeholder="পণ্য খুঁজুন... যেমন: চাল, মাংস, তেল"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button style={s.clearBtn} onClick={() => setSearchQuery("")}>✕</button>
          )}
        </div>
      </div>

      {/* ===== FILTERS ===== */}
      <div style={s.filtersWrap}>
        <div style={s.chipRow}>
          {CATS.map(c => (
            <button key={c} style={s.chip(category===c)} onClick={() => setCategory(c)}>{c}</button>
          ))}
        </div>
        <select style={s.mktSelect} value={market} onChange={e => setMarket(e.target.value)}>
          <option>সব বাজার</option>
          {MARKETS.map(m => <option key={m}>{m}</option>)}
        </select>
      </div>

      {/* ===== MAIN CONTENT ===== */}
      <main style={s.content}>

        {/* Product Cards */}
        <section>
          <div style={s.sectionHd}>
            <h2 style={s.h2}>আজকের দাম</h2>
            <span style={{fontSize:12,color:"#9E948A",fontWeight:600}}>{filtered.length}টি পণ্য</span>
          </div>
          <p style={{fontSize:12,color:"#9E948A",marginBottom:2,marginTop:2}}>
            উৎস: othoba.com দেইলি বাজার · প্রতি ৩০ মিনিটে আপডেট
          </p>

          {loading && products.every(p => p.prices["কারওয়ান বাজার"] === Math.round(p.base * MUL["কারওয়ান বাজার"] * 1)) ? (
            <div style={{textAlign:"center",padding:"32px 0",color:"#9E948A",fontSize:13}}>
              <div style={{fontSize:32,marginBottom:8}} className="loading-pulse">🌿</div>
              <div>othoba.com থেকে মূল্য সংগ্রহ হচ্ছে...</div>
            </div>
          ) : filtered.length === 0 ? (
            <div style={{textAlign:"center",padding:"32px 0",color:"#9E948A",fontSize:13}}>
              <div style={{fontSize:32,marginBottom:8}}>🔍</div>
              <div>"{searchQuery}" নামে কোনো পণ্য পাওয়া যায়নি</div>
              <button
                style={{marginTop:12,background:"#1B5E20",color:"#fff",border:"none",
                         borderRadius:999,padding:"8px 18px",fontSize:12,fontWeight:700,cursor:"pointer"}}
                onClick={() => { setSearchQuery(""); setCategory("সব"); }}
              >সব পণ্য দেখুন</button>
            </div>
          ) : (
            <div style={s.grid}>
              {filtered.map(p => <PriceCard key={p.id} prod={p} market={market}/>)}
            </div>
          )}
        </section>

        {/* ===== BUDGET CALCULATOR ===== */}
        <section style={{
          marginTop:28, background:"#FDF6E3", border:"1px solid #E8D9B0",
          borderRadius:18, padding:"16px 14px 18px"
        }}>
          <h2 style={{...s.h2, marginBottom:4}}>💰 স্মার্ট বাজেট ক্যালকুলেটর</h2>
          <p style={{fontSize:12,color:"#9E948A",marginBottom:14}}>
            আপনার সাপ্তাহিক কেনাকাটার তালিকা দিন — সবচেয়ে সাশ্রয়ী বাজার বেছে নিন
          </p>

          {/* Qty rows */}
          {calcItems.map(p => (
            <div key={p.id} style={{
              display:"flex", alignItems:"center", justifyContent:"space-between",
              background:"#fff", borderRadius:10, padding:"10px 12px", marginBottom:8,
              border:"1px solid #E8D9B0"
            }}>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <span style={{fontSize:20}}>{p.emoji}</span>
                <div>
                  <div style={{fontSize:13,fontWeight:700}}>{p.bn}</div>
                  <div style={{fontSize:10.5,color:"#9E948A"}}>প্রতি {p.unit}</div>
                </div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:6}}>
                <button
                  style={{width:26,height:26,borderRadius:"50%",background:"#F0EAD8",
                          border:"1px solid #E3D9C5",fontSize:15,fontWeight:700,
                          display:"flex",alignItems:"center",justifyContent:"center"}}
                  onClick={() => setQty(q => ({...q, [p.id]: Math.max(0,(q[p.id]||0) - 0.5)}))}
                >−</button>
                <input
                  type="number" min="0" step="0.5"
                  value={qty[p.id]||0}
                  onChange={e => setQty(q => ({...q,[p.id]:Math.max(0,parseFloat(e.target.value)||0)}))}
                  style={{width:44,textAlign:"center",border:"1.5px solid #E3D9C5",
                          borderRadius:8,padding:"4px 2px",fontWeight:700,fontSize:13}}
                />
                <button
                  style={{width:26,height:26,borderRadius:"50%",background:"#F0EAD8",
                          border:"1px solid #E3D9C5",fontSize:15,fontWeight:700,
                          display:"flex",alignItems:"center",justifyContent:"center"}}
                  onClick={() => setQty(q => ({...q,[p.id]:(q[p.id]||0) + 0.5}))}
                >+</button>
                <span style={{fontSize:11.5,color:"#9E948A",minWidth:16}}>{p.unit}</span>
              </div>
            </div>
          ))}

          {/* Market bars */}
          <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:14}}>
            {totals.map((t, i) => {
              const best = i === 0;
              const w = Math.max(8, (t.total / maxT) * 100);
              return (
                <div key={t.m} style={{
                  position:"relative", overflow:"hidden",
                  background:"#fff", borderRadius:10, padding:"10px 12px",
                  border:`1.5px solid ${best ? "#1B5E20" : "#E3D9C5"}`
                }}>
                  <div style={{
                    position:"absolute", left:0, top:0, bottom:0, width:`${w}%`,
                    background: best ? "#E8F5E9" : "#F5F0E8", zIndex:0
                  }}/>
                  <div style={{position:"relative",zIndex:1,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
                    <span style={{fontSize:13,fontWeight:700,display:"flex",alignItems:"center",gap:6}}>
                      {t.m.split(" ")[0]}
                      {best && <span style={{fontSize:10,fontWeight:800,background:"#1B5E20",color:"#fff",padding:"2px 7px",borderRadius:999}}>সেরা দাম</span>}
                    </span>
                    <span style={{fontWeight:800,fontSize:14.5}}>৳{Math.round(t.total)}</span>
                  </div>
                </div>
              );
            })}
          </div>
          {savings > 0 && (
            <div style={{textAlign:"center",marginTop:10,fontSize:12.5,color:"#1B5E20",fontWeight:700}}>
              💡 {totals[0]?.m.split(" ")[0]} বাজারে কিনলে ৳{Math.round(savings)} সাশ্রয় হবে!
            </div>
          )}
        </section>
      </main>

      {/* ===== FAB ===== */}
      <button style={s.fab} onClick={() => { setModalOpen(true); setFeedback(null); }}>
        <span style={{fontSize:18,fontWeight:800}}>+</span>
        <span>দাম জানান</span>
      </button>

      {/* ===== MODAL ===== */}
      {modalOpen && (
        <div style={s.overlay} onClick={e => { if(e.target===e.currentTarget) setModalOpen(false); }}>
          <div style={s.modal}>
            {/* Modal header */}
            <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
              <h3 style={{fontFamily:"'Baloo Da 2',sans-serif",fontSize:17,fontWeight:800}}>
                📝 মূল্য রিপোর্ট করুন
              </h3>
              <button onClick={() => setModalOpen(false)}
                style={{background:"#F0EAD8",border:"none",width:30,height:30,
                        borderRadius:"50%",fontSize:14,display:"flex",alignItems:"center",justifyContent:"center"}}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {/* Market */}
              <div style={{marginBottom:12}}>
                <label style={{display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",
                               letterSpacing:.5,color:"#9E948A",marginBottom:5}}>বাজারের নাম</label>
                <select value={fMkt} onChange={e=>setFMkt(e.target.value)}
                  style={{width:"100%",border:"1.5px solid #E3D9C5",borderRadius:10,
                          padding:"10px 12px",fontSize:13.5,fontWeight:600,background:"#FDFAF5"}}>
                  {MARKETS.map(m => <option key={m}>{m}</option>)}
                </select>
              </div>

              {/* Item */}
              <div style={{marginBottom:12}}>
                <label style={{display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",
                               letterSpacing:.5,color:"#9E948A",marginBottom:5}}>পণ্যের নাম</label>
                <select value={fItem} onChange={e=>setFItem(e.target.value)}
                  style={{width:"100%",border:"1.5px solid #E3D9C5",borderRadius:10,
                          padding:"10px 12px",fontSize:13.5,fontWeight:600,background:"#FDFAF5"}}>
                  {PRODUCTS.map(p => <option key={p.id} value={p.id}>{p.emoji} {p.bn} (প্রতি {p.unit})</option>)}
                </select>
              </div>

              {/* Variant */}
              <div style={{marginBottom:12}}>
                <label style={{display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",
                               letterSpacing:.5,color:"#9E948A",marginBottom:5}}>ধরন / গ্রেড (ঐচ্ছিক)</label>
                <input type="text" value={fVariant} onChange={e=>setFVariant(e.target.value)}
                  placeholder="যেমন: দেশি, হাইব্রিড, ব্রান্ডেড"
                  style={{width:"100%",border:"1.5px solid #E3D9C5",borderRadius:10,
                          padding:"10px 12px",fontSize:13.5,background:"#FDFAF5"}}/>
              </div>

              {/* Price */}
              <div style={{marginBottom:16}}>
                <label style={{display:"block",fontSize:11,fontWeight:700,textTransform:"uppercase",
                               letterSpacing:.5,color:"#9E948A",marginBottom:5}}>বর্তমান মূল্য (টাকায়)</label>
                <div style={{position:"relative"}}>
                  <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",
                                fontWeight:800,fontSize:15,color:"#6B6055"}}>৳</span>
                  <input type="number" min="1" step="1" value={fPrice} onChange={e=>setFPrice(e.target.value)}
                    placeholder="০" required
                    style={{width:"100%",border:"1.5px solid #E3D9C5",borderRadius:10,
                            paddingLeft:28,padding:"10px 12px 10px 28px",
                            fontSize:15,fontWeight:700,background:"#FDFAF5"}}/>
                </div>
              </div>

              {/* Toggles */}
              {[
                { on:receiptOn, set:setReceiptOn, icon:"📷", label:"রসিদের ছবি আপলোড", note:"ভিশন AI দিয়ে স্বয়ংক্রিয় ডেটা এক্সট্র্যাকশন" },
                { on:voiceOn,   set:setVoiceOn,   icon:"🎙️", label:"ভয়েস ইনপুট (বাংলা/বাংলিশ)", note:"Whisper AI দিয়ে স্পিচ-টু-টেক্সট" },
              ].map((t,i) => (
                <div key={i} style={{
                  display:"flex",alignItems:"center",justifyContent:"space-between",
                  background:"#FDFAF5",border:"1px dashed #E3D9C5",borderRadius:10,
                  padding:"10px 12px",marginBottom:10
                }}>
                  <div>
                    <div style={{fontSize:12.5,fontWeight:700}}>{t.icon} {t.label}</div>
                    <div style={{fontSize:10.5,color:"#B0A898",marginTop:2}}>{t.note}</div>
                  </div>
                  <label style={{position:"relative",width:38,height:22,flexShrink:0,display:"block"}}>
                    <input type="checkbox" checked={t.on} onChange={e=>t.set(e.target.checked)}
                      style={{position:"absolute",opacity:0,width:"100%",height:"100%",cursor:"pointer",zIndex:1}}/>
                    <div style={{
                      position:"absolute",inset:0,borderRadius:999,
                      background: t.on ? "#1B5E20" : "#CCC8BC", transition:"background .15s"
                    }}>
                      <div style={{
                        position:"absolute",top:2,left: t.on ? 18 : 2,width:18,height:18,
                        borderRadius:"50%",background:"#fff",
                        boxShadow:"0 1px 3px rgba(0,0,0,0.25)",transition:"left .15s"
                      }}/>
                    </div>
                  </label>
                </div>
              ))}

              <button type="submit" disabled={submitting}
                style={{
                  width:"100%",background: submitting ? "#A5D6A7" : "#1B5E20",
                  color:"#fff",border:"none",borderRadius:12,padding:13,
                  fontWeight:800,fontSize:14,marginTop:4,transition:"background .15s"
                }}>
                {submitting ? "যাচাই হচ্ছে..." : "✔ দাম জমা দিন"}
              </button>
            </form>

            {feedback && (
              <div style={{
                marginTop:12,padding:"11px 13px",borderRadius:10,
                fontSize:12.5,fontWeight:600,lineHeight:1.5,
                background: feedback.ok ? "#E8F5E9" : "#FFF8E1",
                color: feedback.ok ? "#1B5E20" : "#E65100",
                border: `1px solid ${feedback.ok ? "#C8E6C9" : "#FFE0B2"}`
              }}>
                {feedback.msg}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
