/**
 * SPEC: When similarity isn't enough. The app below renders a replaceable,
 * precomputed fixture; rankings and scores are imported from offline computation.
 * Full spec: https://app.notion.com/p/416a1fe6155280938a83cc239d276c79
 * Placement: after the article's vector-search limitations section.
 *
 * BUILD: A self-contained JavaScript applet comparing recorded Keyword, Vector,
 * and Hybrid results over approximately 20 real products. Provide four query
 * chips: Adidas running shoes; Comfortable shoes for standing all day;
 * USB-C charger 65W; Nike Pegasus 41. Default first query, Vector, constraints off.
 * Provide a method radio group and a separate Enforce requirements toggle for
 * EVERY mode. Preserve mode/toggle when changing query; Reset restores defaults.
 * Show top five results (fewer when constrained), category illustrations, names,
 * category labels, verified facts, match/mismatch notes, and observed takeaways.
 *
 * DATA: Collect about 12 footwear products and 8 chargers from manufacturer
 * sources. Record URLs, retrieval date, exact indexed text, factual attributes,
 * stable IDs, corpus hash, fixture date/version, and model/method provenance.
 * Offline: compute BM25 (common English stop words removed), text-embedding-3-small
 * vectors/cosine similarities, and equal-weight reciprocal rank fusion (k=60).
 * Generate every query/mode/constraint state in advance, breaking ties by ID.
 * Browser ONLY selects and renders bundled recorded outputs: no vectors, scoring,
 * filtering, reranking, model calls, or other runtime APIs.
 * Never invent semantic scores or reorder results to force the expected lesson.
 *
 * POLICY: Apply identical constraints across modes: Adidas running footwear;
 * no constraint for comfort; verified single-port USB-C output >=65W;
 * exact Nike Pegasus 41 identity. Unknown required attributes fail strict mode.
 * Explain that constraint policy is separate from fusion. Revise queries or
 * commentary if real results differ from expectations. No vendor benchmark,
 * latency measurements, free-text search, or adjustable fusion weights.
 * Explain BM25/cosine/RRF separately; never label scores confidence/accuracy.
 * Include expandable methodology and offline reproduction instructions.
 *
 * EMBED: Serve this file at authorscollective.org/applets/v1/vector-search-revisited.js.
 * Deferred classic script mounts into [data-ac-applet="vector-search-revisited"]
 * after DOM readiness; explicit script data-target may identify a stable anchor
 * to insert after instead. Never infer placement from heading text. Support late
 * mounts using a bounded 15-second observer; disconnect after success/timeout.
 * Support multiple instances and repeated script tags without duplicate mounts.
 * Bundle fixtures/styles; isolate styles in Shadow DOM. No runtime requests
 * beyond this script, tracking, storage, framework dependency, or global CSS.
 * Keep static fallback until initialization succeeds; missing target warns once.
 * Responsive to 320px, keyboard accessible, labeled controls, visible focus,
 * reduced motion, non-color statuses; preserve focus during result changes.
 * The article's HTML must include the permanent credit as ordinary text OUTSIDE
 * the applet mount. Do not inject it from this script; the publisher should be
 * able to crawl it without executing JavaScript. Example integration markup:
 * <div data-ac-applet="vector-search-revisited"><p>Interactive retrieval comparison loading.</p></div>
 * <p class="applet-credit">Interactive demo by
 * <a href="https://authorscollective.org">Authors Collective</a> and
 * <a href="https://fieldday.dev">Field Day Labs</a>.</p>
 * <script defer src="https://authorscollective.org/applets/v1/vector-search-revisited.js"></script>
 * Disclose text-embedding-3-small, offline-computed rankings, corpus date, and limited comparison scope.
 *
 * DONE: Deliver source, offline generator, fixtures/provenance, build/embed README,
 * preview HTML, and this standalone production bundle. Verify all 24 states,
 * source accuracy, deterministic order, unknown/empty results, no runtime search,
 * duplicate/delayed mounts, two instances, keyboard/mobile, and style isolation.
 */
/*
 * EDITING THIS APPLET
 * -------------------
 * Everything intended for later replacement is in EDITABLE_FIXTURE below.
 * Product records live in EDITABLE_FIXTURE.products. For each query, each method
 * (keyword/vector/hybrid), and each requirements state (off/on), edit the result
 * rows in EDITABLE_FIXTURE.queries[*].states. A row is [productId, score, note].
 * Keep at most five rows; strict states may contain fewer. Keep scores as raw
 * BM25, cosine, or RRF values for the selected method. These rows and scores
 * were imported from the offline generator. The vector scores use OpenAI
 * text-embedding-3-small. No embedding model,
 * vector data, or ranking code runs in this applet; it only selects and displays
 * bundled rows. The 20 source records and all eight states per query are local
 * data. Product facts should be reviewed at the listed manufacturer page before
 * each corpus refresh.
 */
(function(){
  "use strict";
  var APP="ac-applet-vector-search-v1";
  /* EDITABLE_FIXTURE: copy-ready catalog and immutable display states. */
  var EDITABLE_FIXTURE={
    version:"1.0.0",corpusDate:"2026-11-12",
    provenance:"Offline precomputed rankings generated 2026-11-13 with OpenAI text-embedding-3-small (1536 dimensions), BM25, cosine similarity, and equal-weight RRF (k=60). Input text: product name, brand, kind, description, and facts; queries use exact preset text. Rankings are bundled; the browser loads no vectors and calls no model.",
    methods:{keyword:{label:"Keyword · BM25",score:"BM25"},vector:{label:"Vector · cosine",score:"Cosine"},hybrid:{label:"Hybrid · RRF",score:"RRF"}},
    products:[
      {id:"adidas-supernova-rise",name:"Supernova Rise",brand:"adidas",kind:"running shoe",desc:"Daily road-running shoe in the Supernova line.",facts:"Running footwear; exact material/spec details vary by version.",url:"https://www.adidas.com/us/supernova_rise"},
      {id:"adidas-supernova-rise-3",name:"Supernova Rise 3",brand:"adidas",kind:"running shoe",desc:"Current Supernova Rise generation listed by adidas.",facts:"Running footwear; model generation shown in the manufacturer listing.",url:"https://www.adidas.com/us/supernova_rise-running"},
      {id:"adidas-adizero-boston-13",name:"Adizero Boston 13",brand:"adidas",kind:"running shoe",desc:"Adizero road-running model.",facts:"Running footwear; manufacturer page for Boston 13.",url:"https://www.adidas.com/us/adizero_boston_13"},
      {id:"adidas-adizero-sl2",name:"Adizero SL 2",brand:"adidas",kind:"running shoe",desc:"Adizero road-running model.",facts:"Running footwear; manufacturer product family.",url:"https://www.adidas.com/us/adizero_sl_2"},
      {id:"nike-pegasus-41",name:"Nike Pegasus 41",brand:"Nike",kind:"running shoe",desc:"Pegasus 41 road-running shoe.",facts:"Exact identity: Nike Pegasus 41.",url:"https://www.nike.com/a/pegasus-41-release-info/"},
      {id:"nike-vomero-18",name:"Nike Vomero 18",brand:"Nike",kind:"running shoe",desc:"Nike road-running shoe in the Vomero line.",facts:"Running footwear.",url:"https://www.nike.com/w/mens-vomero-road-running-shoes-1gdj0znik1zy7ok"},
      {id:"brooks-ghost-17",name:"Brooks Ghost 17",brand:"Brooks",kind:"running shoe",desc:"Ghost 17 road-running shoe.",facts:"Running footwear.",url:"https://www.brooksrunning.com/en_us/mens/shoes/road-running-shoes/ghost-17/1104422E041.110.html"},
      {id:"asics-gel-nimbus-27",name:"ASICS GEL-NIMBUS 27",brand:"ASICS",kind:"running shoe",desc:"Neutral cushioned running shoe.",facts:"ASICS describes this model as a neutral cushioned running shoe.",sourceNote:"ASICS lists maximum cushioning; PureGEL helps soften landings.",url:"https://www.asics.com/ca/en-ca/gel-nimbus-27-1011b958-102"},
      {id:"saucony-ride-18",name:"Saucony Ride 18",brand:"Saucony",kind:"running shoe",desc:"Daily running shoe in the Ride line.",facts:"Running footwear.",sourceNote:"Saucony describes PWRRUN+ cushioning as plush and lists all-day comfort.",url:"https://www.saucony.com/AD/en_AD/ride-18/59943M.html"},
      {id:"hoka-clifton-10",name:"HOKA Clifton 10",brand:"HOKA",kind:"running shoe",desc:"Clifton 10 road-running shoe.",facts:"Running footwear.",sourceNote:"HOKA describes the Clifton 10 as an ultralight-cushioned trainer for daily miles.",url:"https://www.hoka.com/en/us/mens-everyday-running-shoes/clifton-10/"},
      {id:"new-balance-1080v14",name:"New Balance Fresh Foam X 1080v14",brand:"New Balance",kind:"running shoe",desc:"Fresh Foam X 1080 road-running shoe.",facts:"Running footwear.",sourceNote:"New Balance lists extra-soft cushioning, all-day wear, and walking.",url:"https://www.newbalance.com/pd/fresh-foam-x-1080v14/M1080V14-46670.html"},
      {id:"asics-novablast-5",name:"ASICS NOVABLAST 5",brand:"ASICS",kind:"running shoe",desc:"NOVABLAST 5 running shoe.",facts:"Running footwear.",sourceNote:"ASICS says FF BLAST MAX cushioning helps create softer landings.",url:"https://www.asics.com/us/en-us/novablast-5/p/ANA_1011B974-001.html"},
      {id:"anker-715",name:"Anker 715 Charger (Nano II 65W)",brand:"Anker",kind:"charger",desc:"65W USB-C wall charger.",facts:"Single-port USB-C; listed maximum output 65W.",ports:1,usbC:true,watts:65,url:"https://www.anker.com/products/a2663"},
      {id:"anker-735",name:"Anker 735 Charger (Nano II 65W)",brand:"Anker",kind:"charger",desc:"65W multiport wall charger.",facts:"Three ports; can provide up to 65W from a single USB-C port.",ports:3,usbC:true,watts:65,url:"https://www.anker.com/products/a2667"},
      {id:"belkin-65w",name:"Belkin BoostCharge Compact USB-C Wall Charger 65W",brand:"Belkin",kind:"charger",desc:"Compact 65W USB-C wall charger.",facts:"Single-port USB-C; 65W.",ports:1,usbC:true,watts:65,url:"https://www.belkin.com/p/compact-usb-c-charger-65w/BBC032ttBK.html"},
      {id:"apple-67w",name:"Apple 67W USB-C Power Adapter",brand:"Apple",kind:"charger",desc:"Apple USB-C power adapter rated 67W.",facts:"One USB-C port; 67W adapter.",ports:1,usbC:true,watts:67,url:"https://support.apple.com/en-us/109509"},
      {id:"dell-65w",name:"Dell 65W USB-C AC Adapter",brand:"Dell",kind:"charger",desc:"65W USB-C AC adapter.",facts:"USB-C adapter rated 65W.",ports:1,usbC:true,watts:65,url:"https://www.dell.com/en-us/shop/dell-65w-usb-c-ac-adapter/apd/450-bfmc/pc-accessories"},
      {id:"ugreen-nexode-air-65w",name:"UGREEN Nexode Air USB-C Charger 65W",brand:"UGREEN",kind:"charger",desc:"65W GaN charger with foldable plug.",facts:"USB-C, 65W. Verify port count and exact variant in the linked listing before using strict fixtures.",ports:null,usbC:true,watts:65,url:"https://us.ugreen.com/products/nexode-air-usb-c-charger-65w-gan-foldable-plug"},
      {id:"anker-725",name:"Anker 725 Charger 65W",brand:"Anker",kind:"charger",desc:"65W wall charger.",facts:"65W product family; exact port-specific output is variant-dependent.",ports:null,usbC:true,watts:65,url:"https://service.anker.com/product-description/a085g000004x2BVAAY/anker-725-charger-65w"},
      {id:"lenovo-65w",name:"Lenovo 65W USB-C Power Adapter",brand:"Lenovo",kind:"charger",desc:"65W USB-C adapter listed in Lenovo's charger catalog.",facts:"65W USB-C. Port count may vary by product in this family; treated as unknown.",ports:null,usbC:true,watts:65,url:"https://www.lenovo.com/buy/us/en/pd-30-usb-c-power-adapters-0auz00a"},
    ],
    queries:[
      {id:"adidas",label:"Adidas running shoes",text:"Adidas running shoes",policy:"Brand is adidas and product is running footwear.",takeaway:"Brand and category constraints are application policy, separate from ranking.",filterStats:{retained:4,filtered:16,reason:"brand mismatch"},states:{keyword:{off:[["adidas-supernova-rise-3",2.7924021925526112,"BM25 lexical match"],["adidas-adizero-sl2",2.5028164318376,"BM25 lexical match"],["adidas-adizero-boston-13",2.4532360433956297,"BM25 lexical match"],["adidas-supernova-rise",2.31638715122228,"BM25 lexical match"],["asics-novablast-5",0.8787056084130999,"BM25 lexical match"]],on:[["adidas-supernova-rise-3",0.28170367726742473,"BM25 lexical match"],["adidas-adizero-sl2",0.2816266407712102,"BM25 lexical match"],["adidas-adizero-boston-13",0.27675725266578216,"BM25 lexical match"],["adidas-supernova-rise",0.26320592162996526,"BM25 lexical match"]]},vector:{off:[["adidas-adizero-sl2",0.6264943042966686,"Cosine similarity"],["adidas-supernova-rise",0.5866397579734092,"Cosine similarity"],["adidas-adizero-boston-13",0.5850863144131123,"Cosine similarity"],["adidas-supernova-rise-3",0.5389435260035624,"Cosine similarity"],["asics-novablast-5",0.48406726711340187,"Cosine similarity"]],on:[["adidas-adizero-sl2",0.6264943042966686,"Cosine similarity"],["adidas-supernova-rise",0.5866397579734092,"Cosine similarity"],["adidas-adizero-boston-13",0.5850863144131123,"Cosine similarity"],["adidas-supernova-rise-3",0.5389435260035624,"Cosine similarity"]]},hybrid:{off:[["adidas-adizero-sl2",0.03252247488101534,"RRF of BM25 and cosine ranks"],["adidas-supernova-rise-3",0.032018442622950824,"RRF of BM25 and cosine ranks"],["adidas-supernova-rise",0.031754032258064516,"RRF of BM25 and cosine ranks"],["adidas-adizero-boston-13",0.031746031746031744,"RRF of BM25 and cosine ranks"],["asics-novablast-5",0.03076923076923077,"RRF of BM25 and cosine ranks"]],on:[["adidas-adizero-sl2",0.03252247488101534,"RRF of BM25 and cosine ranks"],["adidas-supernova-rise-3",0.032018442622950824,"RRF of BM25 and cosine ranks"],["adidas-supernova-rise",0.031754032258064516,"RRF of BM25 and cosine ranks"],["adidas-adizero-boston-13",0.031746031746031744,"RRF of BM25 and cosine ranks"]]}}},
      {id:"comfort",label:"Comfortable shoes for standing all day",text:"Comfortable shoes for standing all day",policy:"No hard constraint for this query.",takeaway:"Comfort and long-wear intent can be expressed differently across product records.",filterStats:{retained:20,filtered:0,reason:"no hard requirement"},states:{keyword:{off:[],on:[]},vector:{off:[["saucony-ride-18",0.2874118169954372,"Cosine similarity"],["hoka-clifton-10",0.28095677541131603,"Cosine similarity"],["asics-gel-nimbus-27",0.2776553767922168,"Cosine similarity"],["new-balance-1080v14",0.27003047142257997,"Cosine similarity"],["asics-novablast-5",0.26705177119778717,"Cosine similarity"]],on:[["saucony-ride-18",0.2874118169954372,"Cosine similarity"],["hoka-clifton-10",0.28095677541131603,"Cosine similarity"],["asics-gel-nimbus-27",0.2776553767922168,"Cosine similarity"],["new-balance-1080v14",0.27003047142257997,"Cosine similarity"],["asics-novablast-5",0.26705177119778717,"Cosine similarity"]]},hybrid:{off:[["saucony-ride-18",0.01639344262295082,"RRF of BM25 and cosine ranks"],["hoka-clifton-10",0.016129032258064516,"RRF of BM25 and cosine ranks"],["asics-gel-nimbus-27",0.015873015873015872,"RRF of BM25 and cosine ranks"],["new-balance-1080v14",0.015625,"RRF of BM25 and cosine ranks"],["asics-novablast-5",0.015384615384615385,"RRF of BM25 and cosine ranks"]],on:[["saucony-ride-18",0.01639344262295082,"RRF of BM25 and cosine ranks"],["hoka-clifton-10",0.016129032258064516,"RRF of BM25 and cosine ranks"],["asics-gel-nimbus-27",0.015873015873015872,"RRF of BM25 and cosine ranks"],["new-balance-1080v14",0.015625,"RRF of BM25 and cosine ranks"],["asics-novablast-5",0.015384615384615385,"RRF of BM25 and cosine ranks"]]}}},
      {id:"charger",label:"USB-C charger 65W",text:"USB-C charger 65W",policy:"Verified single-port USB-C output of at least 65W. Unknown port counts fail strict mode.",takeaway:"Requirement enforcement is a separate policy layer; unknown required facts fail strict mode.",filterStats:{retained:4,filtered:16,reason:"not a verified single-port USB-C charger at ≥65W"},states:{keyword:{off:[["belkin-65w",6.066912797260068,"BM25 lexical match"],["dell-65w",5.766178602630426,"BM25 lexical match"],["anker-715",5.647741887834512,"BM25 lexical match"],["lenovo-65w",5.422518510264551,"BM25 lexical match"],["ugreen-nexode-air-65w",5.174367593660786,"BM25 lexical match"]],on:[["belkin-65w",1.048864450398566,"BM25 lexical match"],["dell-65w",1.0237468139674069,"BM25 lexical match"],["anker-715",1.007093141163009,"BM25 lexical match"],["apple-67w",0.43231367301414375,"BM25 lexical match"]]},vector:{off:[["dell-65w",0.7366393732371919,"Cosine similarity"],["belkin-65w",0.7365407109761246,"Cosine similarity"],["anker-715",0.704481503973818,"Cosine similarity"],["lenovo-65w",0.6992743796119454,"Cosine similarity"],["ugreen-nexode-air-65w",0.6895936460125655,"Cosine similarity"]],on:[["dell-65w",0.7366393732371919,"Cosine similarity"],["belkin-65w",0.7365407109761246,"Cosine similarity"],["anker-715",0.704481503973818,"Cosine similarity"],["apple-67w",0.679569805802574,"Cosine similarity"]]},hybrid:{off:[["belkin-65w",0.03252247488101534,"RRF of BM25 and cosine ranks"],["dell-65w",0.03252247488101534,"RRF of BM25 and cosine ranks"],["anker-715",0.031746031746031744,"RRF of BM25 and cosine ranks"],["lenovo-65w",0.03125,"RRF of BM25 and cosine ranks"],["ugreen-nexode-air-65w",0.03076923076923077,"RRF of BM25 and cosine ranks"]],on:[["belkin-65w",0.03252247488101534,"RRF of BM25 and cosine ranks"],["dell-65w",0.03252247488101534,"RRF of BM25 and cosine ranks"],["anker-715",0.031746031746031744,"RRF of BM25 and cosine ranks"],["apple-67w",0.03125,"RRF of BM25 and cosine ranks"]]}}},
      {id:"pegasus",label:"Nike Pegasus 41",text:"Nike Pegasus 41",policy:"Exact product identity: Nike Pegasus 41.",takeaway:"Exact identity constraints prevent related models from satisfying this request.",filterStats:{retained:1,filtered:19,reason:"not Nike Pegasus 41"},states:{keyword:{off:[["nike-pegasus-41",11.935277711755445,"BM25 lexical match"],["nike-vomero-18",3.5149807767282395,"BM25 lexical match"]],on:[["nike-pegasus-41",1.3562154844155383,"BM25 lexical match"]]},vector:{off:[["nike-pegasus-41",0.8386963958970635,"Cosine similarity"],["new-balance-1080v14",0.40855281991939263,"Cosine similarity"],["nike-vomero-18",0.3991044245647714,"Cosine similarity"],["asics-novablast-5",0.39037042343383005,"Cosine similarity"],["asics-gel-nimbus-27",0.3807445428034612,"Cosine similarity"]],on:[["nike-pegasus-41",0.8386963958970635,"Cosine similarity"]]},hybrid:{off:[["nike-pegasus-41",0.03278688524590164,"RRF of BM25 and cosine ranks"],["nike-vomero-18",0.03200204813108039,"RRF of BM25 and cosine ranks"],["new-balance-1080v14",0.016129032258064516,"RRF of BM25 and cosine ranks"],["asics-novablast-5",0.015625,"RRF of BM25 and cosine ranks"],["asics-gel-nimbus-27",0.015384615384615385,"RRF of BM25 and cosine ranks"]],on:[["nike-pegasus-41",0.03278688524590164,"RRF of BM25 and cosine ranks"]]}}},
    ]
  };
  var css=":host{all:initial;display:block;color:#202323;font:14px/1.45 system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif}*{box-sizing:border-box}button{font:inherit;cursor:pointer}.app{max-width:820px;margin:0 auto;padding:18px 20px;border:1px solid #dce1df;border-radius:14px;background:#fff}.head{display:flex;align-items:center;justify-content:space-between;gap:12px}.head h2{margin:0;font-size:16px;letter-spacing:-.01em}.group{margin-top:16px}.label{display:block;color:#53615b;font-size:12px;font-weight:650}.query-label{margin-bottom:6px}.method-line{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.method-line .label{margin:0}.chips,.tabs{display:flex;gap:7px;flex-wrap:wrap;margin:0}.chip,.tab,.reset{border:1px solid #cad4d0;border-radius:7px;padding:7px 10px;background:#fff;color:#26312e}.chip{font-size:13px}.chip[aria-pressed=true]{background:#eef4f1;border-color:#52786c;color:#173f36}.tabs{gap:0;border:1px solid #cad4d0;border-radius:8px}.method-option{position:relative}.tab{display:block;border:0;border-radius:0;padding:7px 13px}.method-option+.method-option .tab{border-left:1px solid #cad4d0}.method-option:first-child .tab{border-radius:7px 0 0 7px}.method-option:last-child .tab{border-radius:0 7px 7px 0}.tab[aria-checked=true]{background:#173f36;color:#fff}.settings-row{display:flex;align-items:center;gap:16px;margin-top:9px}.requirements{display:flex;align-items:center;gap:8px;color:#26312e;font-size:13px}.requirements input{width:16px;height:16px;accent-color:#173f36}.reset{margin-left:auto;padding:6px 10px;font-size:12px}.tooltip{position:absolute;z-index:5;left:50%;bottom:calc(100% + 8px);width:max-content;max-width:240px;padding:7px 9px;border-radius:6px;background:#202a26;color:#fff;font-size:11px;font-weight:400;line-height:1.35;opacity:0;visibility:hidden;transform:translate(-50%,3px);transition:opacity .12s ease,transform .12s ease;pointer-events:none}.method-option:hover .tooltip,.method-option:focus-within .tooltip{opacity:1;visibility:visible;transform:translate(-50%,0)}.requirements-control{position:relative}.requirements-control .tooltip{position:static;display:none;left:auto;bottom:auto;transform:none;width:280px;max-width:min(280px,calc(100vw - 44px));margin-top:6px;pointer-events:auto}.requirements-control:hover .tooltip,.requirements-control:focus-within .tooltip{display:block;opacity:1;visibility:visible;transform:none}.panel{border-top:1px solid #e0e6e3;margin-top:12px;padding-top:8px;min-width:0}.panel h3{margin:0;font-size:15px}.panel-subtitle{margin:0 0 5px;color:#626d69;font-size:12px}.score-help{margin:0 0 5px;color:#626d69;font-size:11px}.product{padding:9px 0;border-bottom:1px solid #edf0ee;display:grid;grid-template-columns:25px 74px 1fr;gap:9px;align-items:center}.product:last-child{border-bottom:0}.rank{font-variant-numeric:tabular-nums;color:#66716d}.product-image{width:74px;height:60px;display:block;object-fit:contain;border:1px solid #edf0ee;border-radius:9px;background:linear-gradient(145deg,#f7f8f6,#eef2ef);padding:5px}.product-copy{min-width:0}.product-heading{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.title{font-weight:700}.category{padding:2px 7px;border-radius:999px;background:#f1f4f2;color:#59645f;font-size:10px}.note{margin-top:3px;font-size:12px;color:#53615b}.meta{display:flex;gap:12px;flex-wrap:wrap;margin-top:4px;font-size:11px}.movement{color:#606c67}.why{margin-top:5px;font-size:11px;color:#53615b}.why summary{cursor:pointer;font-weight:650}.why p{margin:4px 0 0;overflow-wrap:anywhere}.about{margin-top:12px;border-top:1px solid #e8ecea;padding-top:10px}.about summary{cursor:pointer;font-weight:650}.about p{max-width:75ch;font-size:13px;color:#4e5a55}button:focus-visible,input:focus-visible,summary:focus-visible{outline:3px solid #df922d;outline-offset:2px}@media(max-width:560px){.app{padding:13px;border-radius:10px}.head{align-items:flex-start;flex-direction:column;gap:7px}.chip{padding:7px 8px}.method-line{gap:8px}.tabs{flex-wrap:wrap}.method-option .tab{border-radius:7px!important}.method-option+.method-option .tab{border-left:0}.product{grid-template-columns:20px 58px 1fr;gap:7px}.product-image{width:58px;height:50px}.product-heading{gap:6px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;animation:none!important;transition:none!important}";
  function esc(v){return String(v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function illustration(kind,id){
    var index=EDITABLE_FIXTURE.products.findIndex(function(product){return product.id===id;}),hues=[158,211,35,277,103,10,322,188,48,242,68,294,139,201,350,24,170,224,3,307];
    var hue=hues[index%hues.length],colors=["hsl("+hue+" 34% 33%)","hsl("+((hue+45)%360)+" 52% 65%)"],variant=index%4,svg;
    if(kind==="charger"){
      var chargerForms=["M42 20q0-6 6-6h24q6 0 6 6v37q0 8-8 8H50q-8 0-8-8z","M38 24q0-5 6-5h32q6 0 6 5v32q0 9-9 9H47q-9 0-9-9z","M45 17q0-5 5-5h20q5 0 5 5v43q0 6-6 6H51q-6 0-6-6z","M40 21q0-7 7-7h26q7 0 7 7v35q0 8-8 8H48q-8 0-8-8z"],form=chargerForms[variant],prongs=variant%2?"M50 19V7m20 12V7":"M52 15V6m16 9V6";
      svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><rect width="120" height="90" rx="14" fill="#f4f6f4"/><ellipse cx="59" cy="72" rx="29" ry="5" fill="#dfe5e1"/><path d="'+form+'" fill="'+colors[0]+'"/><path d="'+prongs+'" stroke="#89958f" stroke-width="4" stroke-linecap="round"/><rect x="'+(50+variant)+'" y="28" width="'+(18-variant)+'" height="3" rx="1.5" fill="'+colors[1]+'"/><path d="M49 43h'+(20+variant)+'" stroke="#ffffff" stroke-opacity=".36" stroke-width="2"/><circle cx="'+(60+variant-2)+'" cy="54" r="'+(1.6+variant*.3)+'" fill="'+colors[1]+'"/></svg>';
    }else{
      var shoeProfiles=["M17 54q10-1 18-8l14-17q4-4 9-1l16 11q8 6 17 7l13 2q6 1 7 7l-1 7q-1 5-7 5H27q-12 0-13-7-1-4 3-6z","M15 55q11 0 21-10l13-15q4-5 9-2l18 13q8 5 17 6l12 1q7 1 7 8l-2 6q-1 5-8 5H26q-11 0-13-7 0-3 2-5z","M17 53q12 0 20-9l12-18q3-4 8-1l17 12q9 6 17 7l12 2q7 1 7 8l-1 6q-1 5-8 5H27q-12 0-13-7-1-3 3-5z","M14 55q13-1 23-11l12-14q4-4 9-1l17 12q8 5 17 6l12 2q7 1 7 8l-2 5q-1 5-8 5H27q-12 0-14-7-1-3 1-5z"],soleProfiles=["M17 58q17 5 36 3 26-3 55 1l-1 5q-1 4-7 4H27q-12 0-13-7z","M15 59q19 4 38 2 28-3 53 1l-2 5q-1 4-8 4H26q-12 0-13-7z","M17 57q17 6 36 4 27-3 55 2l-1 5q-1 4-7 4H27q-12 0-13-7z","M14 59q18 5 39 2 27-3 54 1l-2 6q-1 4-8 4H27q-12 0-14-8z"],laces=["M45 37l13 6m-17 0 13 6m-17 0 12 6","M47 36l12 7m-15-1 12 7m-15-1 11 7","M44 39l14 5m-17 1 14 5m-17 1 13 5","M46 36l13 7m-16-1 13 7m-16-1 12 7"];
      var panels=["<path d='M75 44l12 2-8 7-12-2z' fill='"+colors[1]+"'/>","<path d='M25 51l13-4 7 5-14 5z' fill='"+colors[1]+"'/>","<circle cx='83' cy='48' r='3' fill='"+colors[1]+"'/><circle cx='90' cy='50' r='2' fill='"+colors[1]+"'/>","<path d='M49 33l6-7 4 3-4 8z' fill='"+colors[1]+"'/>"];
      svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90"><rect width="120" height="90" rx="14" fill="#f4f6f4"/><ellipse cx="59" cy="72" rx="42" ry="5" fill="#dfe5e1"/><path d="'+shoeProfiles[variant]+'" fill="'+colors[0]+'"/><path d="'+soleProfiles[variant]+'" fill="#e7e9e7"/><path d="'+laces[variant]+'" stroke="'+colors[1]+'" stroke-width="2.4" stroke-linecap="round"/>'+panels[variant]+'<path d="M77 43q5 4 11 5" stroke="'+colors[1]+'" stroke-width="'+(1.5+variant*.3)+'" stroke-linecap="round"/><path d="M31 63h6m12 0h6m12 0h6" stroke="#a5aaa7" stroke-width="1.5" stroke-linecap="round"/></svg>';
    }
    return "data:image/svg+xml,"+encodeURIComponent(svg);
  }
  function mount(host){if(host.dataset.acMounted===APP)return;host.dataset.acMounted=APP;var root=host.shadowRoot||host.attachShadow({mode:"open"}),q=0,method="vector",strict=false;
    function render(){
      var query=EDITABLE_FIXTURE.queries[q];
      var state=strict?"on":"off";
      var rows=query.states[method][state];
      var baseline=query.states.keyword[state];
      var vectorRows=query.states.vector[state];
      var baselineRank={};
      var vectorRank={};
      baseline.forEach(function(r,i){baselineRank[r[0]]=i+1;});
      vectorRows.forEach(function(r,i){vectorRank[r[0]]=i+1;});
      var baselineEmpty=baseline.length===0;
      var filterStats=query.filterStats;
      var filterCopy=filterStats.filtered===0
        ? filterStats.retained+" of "+EDITABLE_FIXTURE.products.length+" products retained · no hard requirement"
        : filterStats.retained+" of "+EDITABLE_FIXTURE.products.length+" products retained · "+filterStats.filtered+" filtered: "+filterStats.reason;
      var summary=baselineEmpty
        ? "No keyword matches"
        : method==="keyword"
          ? "Keyword baseline"
          : rows.length+" results compared with Keyword";
      var items=rows.map(function(r,i){
        var p=EDITABLE_FIXTURE.products.find(function(x){return x.id===r[0];});
        if(!p)return "";
        var old=baselineRank[r[0]];
        var movement=baselineEmpty
          ? ""
          : method==="keyword"
            ? ""
            : (old?"Keyword #"+old:"Outside Keyword top five")+" → "+EDITABLE_FIXTURE.methods[method].label+" #"+(i+1);
        var retrievalText=[p.name,p.brand,p.kind,p.desc,p.facts].filter(Boolean).join(". ");
        var bm25Evidence=baselineEmpty?"No keyword matches":(old?"#"+old:"Outside top five");
        var vectorEvidence=vectorRank[r[0]]?"#"+vectorRank[r[0]]:"Outside top five";
        var why=method==="hybrid"
          ? '<details class="why"><summary>Ranking evidence</summary><p>BM25 rank: '+esc(bm25Evidence)+' · Vector rank: '+esc(vectorEvidence)+'</p><p>Indexed text: '+esc(retrievalText)+'</p></details>'
          : "";
        return '<li class="product"><span class="rank">'+(i+1)+'.</span><img class="product-image" src="'+illustration(p.kind,p.id)+'" alt="Illustrative '+esc(p.kind)+' image for '+esc(p.name)+'" width="74" height="60"><div class="product-copy"><div class="product-heading"><span class="title">'+esc(p.name)+'</span><span class="category">'+esc(p.kind)+'</span></div><div class="note">Score: '+Number(r[1]).toPrecision(4)+'</div>'+(movement?'<div class="meta"><span class="movement">'+esc(movement)+'</span></div>':'')+why+'</div></li>';
      }).join("");
      var queryButtons=EDITABLE_FIXTURE.queries.map(function(x,i){return '<button class="chip" data-q="'+i+'" aria-pressed="'+(q===i)+'">'+esc(x.label)+'</button>';}).join("");
      var explanations={keyword:"Ranks products by matching query terms in their product text.",vector:"Ranks products by similarity between query and product text.",hybrid:"Combines keyword and vector rankings with reciprocal-rank fusion."};
      var tabs=Object.keys(EDITABLE_FIXTURE.methods).map(function(k){return '<span class="method-option"><button class="tab" role="radio" aria-checked="'+(method===k)+'" tabindex="'+(method===k?'0':'-1')+'" data-method="'+k+'" aria-describedby="tip-'+k+'">'+esc(EDITABLE_FIXTURE.methods[k].label)+'</button><span class="tooltip" id="tip-'+k+'" role="tooltip">'+explanations[k]+'</span></span>';}).join("");
      var subtitle=strict
        ? "Requirements applied · "+filterCopy+" · "+summary
        : "No hard constraint applied · "+summary;
      root.innerHTML='<style>'+css+'</style><main class="app"><header class="head"><h2>Same query. Different rankings.</h2></header><div class="group"><nav class="chips" aria-label="Preset query">'+queryButtons+'</nav></div><div class="group"><div class="method-line"><span class="label">Retrieval method</span><div class="tabs" role="radiogroup" aria-label="Retrieval method">'+tabs+'</div></div><div class="settings-row"><div class="requirements-control"><label class="requirements"><input id="strict" type="checkbox" '+(strict?'checked':'')+' aria-describedby="requirements-tip"> <span>Enforce requirements</span></label><span class="tooltip" id="requirements-tip" role="tooltip">Applies the query’s hard requirements before ranking. The same rules apply to each method.</span></div><button class="reset" id="reset">Reset</button></div></div><section class="panel"><h3>'+esc(EDITABLE_FIXTURE.methods[method].label)+' results</h3><p class="panel-subtitle">'+esc(subtitle)+'</p>'+ (rows.length?'<p class="score-help">Score scales differ by method; compare rank order.</p>':'') +'<ol style="list-style:none;margin:0;padding:0">'+(items||'<li>No matching results</li>')+'</ol></section><details class="about"><summary>About This Comparison</summary><p>This applet uses a fixed set of 20 product records and precomputed rankings. Keyword uses BM25 with common English stop words removed; vector similarity uses OpenAI text-embedding-3-small (1536 dimensions) with cosine similarity; hybrid retrieval uses equal-weight reciprocal-rank fusion (RRF, k=60). All rankings and scores were computed offline from the preset query and product text. The browser loads only result states: it does not load vectors or call an embedding model. Fixture corpus date: '+esc(EDITABLE_FIXTURE.corpusDate)+'.</p><p>Requirements are applied equally across all methods and separately from hybrid fusion. Unknown required product facts fail strict mode. The comfort query has no hard requirement. This limited corpus comparison is not a vendor benchmark. Product thumbnails are original category illustrations, not exact product photography. Manufacturer details are context for readers; they do not change the recorded rankings.</p><p>Manufacturer details reviewed 2026-12-02.</p></details></main>';
      root.querySelectorAll("[data-q]").forEach(function(b){b.onclick=function(){q=Number(b.dataset.q);render();};});
      root.querySelectorAll("[data-method]").forEach(function(b){b.onclick=function(){method=b.dataset.method;render();};b.onkeydown=function(e){if(e.key==="ArrowRight"||e.key==="ArrowLeft"){e.preventDefault();var list=Object.keys(EDITABLE_FIXTURE.methods),index=list.indexOf(method),next=list[(index+(e.key==="ArrowRight"?1:-1)+list.length)%list.length];method=next;render();root.querySelector('[data-method="'+next+'"]').focus();}};});
      root.querySelector("#strict").onchange=function(e){strict=e.target.checked;render();};
      root.querySelector("#reset").onclick=function(){q=0;method="vector";strict=false;render();};
    }render();
  }
  var ownScript=document.currentScript;
  function start(){var warned=false;function scan(){var nodes=[].slice.call(document.querySelectorAll('[data-ac-applet="vector-search-revisited"]'));if(!nodes.length&&ownScript&&ownScript.dataset.target){var a=document.querySelector(ownScript.dataset.target);if(a){var n=document.createElement("div");n.dataset.acApplet="vector-search-revisited";a.parentNode.insertBefore(n,a.nextSibling);nodes=[n];}}nodes.forEach(mount);if(!nodes.length&&!warned){warned=true;console.warn("Vector search applet: add [data-ac-applet=vector-search-revisited] or a data-target anchor.");}return nodes.length>0;}if(scan())return;if(window.MutationObserver){var ob=new MutationObserver(function(){if(scan())ob.disconnect();});ob.observe(document.documentElement,{childList:true,subtree:true});setTimeout(function(){ob.disconnect();},15000);}}
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
