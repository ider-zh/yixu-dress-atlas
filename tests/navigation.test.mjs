import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { test } from "node:test";
import { createContext, runInContext } from "node:vm";

const dist = new URL("../dist/", import.meta.url);
const scripts = ["data", "generation", "evidence", "regional-comparisons", "timeline", "app"].map(name =>
  [name, readFileSync(new URL(name + ".js", dist), "utf8")]);

class Element {
  children = [];
  attributes = {};
  dataset = {};
  style = {};
  classList = {add() {}};
  get firstElementChild() { return this.children[0]; }
  set innerHTML(_) { this.replaceChildren(new Element()); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelector() { return this.firstElementChild; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener() {}
  scrollIntoView() {}
  scrollTo({left}) { this.scrollLeft = left; }
  showModal() { this.open = true; }
}

function load(query = "", catalogFixture) {
  const nodes = new Map();
  const node = key => {
    if (!nodes.has(key)) nodes.set(key, new Element());
    return nodes.get(key);
  };
  node("#who").options = ["全部人群", "男性", "女性", "婴幼儿", "儿童", "青少年", "年长者", "未限定"].map(value => ({value}));
  node("#feature-image").append(new Element());
  node("#detail").append(new Element());
  let url;
  const context = createContext({
    URL, URLSearchParams, location: new URL("https://atlas.invalid/" + query),
    history: {replaceState(_state, _unused, next) { url = new URL(next, context.location); }},
    requestAnimationFrame(callback) { callback(); },
    document: {querySelector: node, querySelectorAll: () => [], createElement: () => new Element()},
  });
  context.window = context;
  for (const [name, body] of scripts) {
    if (name === "app" && catalogFixture) runInContext(catalogFixture, context);
    runInContext(body, context, {filename:name + ".js"});
  }
  return {node, evaluate: code => runInContext(code, context), writtenUrl: () => url};
}

test("AI human reconstruction labels require independent image verification", () => {
  const {evaluate} = load();
  assert.equal(evaluate('demonstrationLabel({evidence:true})'), "穿着展示 · 待核验");
  assert.equal(evaluate('demonstrationLabel({evidence:true,imageReview:{status:"needs-regeneration"}})'), "待替换 · 非合格真人试穿");
  assert.equal(evaluate('demonstrationLabel({evidence:true,imageReview:{status:"verified"}})'), "AI 真人穿着复原");
});

test("Period jump and adjacent navigation select stages without dragging the timeline", () => {
  const {node, evaluate, writtenUrl} = load("?view=time&country=西班牙&period=罗马时期");
  assert.equal(node("#period-jump").value, "罗马时期");
  node("#period-jump").onchange({target: {value: "二十世纪以来"}});
  assert.equal(writtenUrl().searchParams.get("period"), "二十世纪以来");
  assert.equal(node("#period-forward").disabled, true);
  node("#period-back").onclick();
  assert.equal(writtenUrl().searchParams.get("period"), "十九世纪王朝与社会变迁");
  assert(evaluate('getItems().every(item => item.spainPeriod === "十九世纪王朝与社会变迁")'));
  const toggle = node("#results").children[0].children[1].children[0].children[1];
  assert.equal(toggle.attributes["aria-pressed"], "false");
  toggle.onclick();
  assert.equal(toggle.attributes["aria-pressed"], "true");
});

test("Spain opens on the cinema landing and film frames use real catalog images", () => {
  const {node, evaluate} = load("?view=time&country=西班牙");
  const rail = node("#period-rail");
  assert.equal(node("#cinema-hero").hidden, false);
  assert.equal(node("#view-heading").hidden, true);
  assert.equal(rail.children[0].children[0].src,
    "assets/worn/es-madrid-velazquez-las-meninas-black-court-dress.webp");
  const roman = rail.children.find(button => button.dataset.period === "罗马时期");
  assert.equal(roman.children[0].src, "assets/worn/es-merida-theatre-ceres-tunic-and-mantle.webp");
  roman.onclick();
  assert.equal(node("#cinema-collection-title").textContent, "罗马时期");
  evaluate('pickView("region")');
  assert.equal(node("#cinema-hero").hidden, true);
  assert.equal(node("#view-heading").hidden, false);
});

test("All dated records are reachable in the timeline and retain their generated images", () => {
  const {evaluate, node} = load();
  assert.equal(evaluate("getItems().length"), evaluate("historicalItems.length"));
  assert.equal(node("#results").children.flatMap(section => section.children[1].children).length,
    evaluate("historicalItems.length"));
  for (const item of evaluate("catalog")) {
    assert(existsSync(new URL("assets/worn/" + item.id + ".webp", dist)), item.id);
    if (item.reference || item.img) assert(existsSync(new URL(item.reference || "assets/" + item.img, dist)), item.id);
  }
  const countries = evaluate("placeNames");
  assert(countries.length >= 40);
  for (const country of countries) {
    evaluate("setCountry(" + JSON.stringify(country) + ")");
    const items = evaluate("getItems()");
    assert(items.length > 0);
    assert(items.every(item => item.country === country));
  }
});

test("Japan's region and period combine, survive in the URL and preserve reference details", () => {
  const {evaluate, node, writtenUrl} = load("?view=time&country=日本&period=昭和");
  assert.equal(node("#japan-area-filter").hidden, false);
  assert.equal(node("#china-region-filter").hidden, true);
  node("#japan-area").onchange({target:{value:"四国"}});
  assert.equal(writtenUrl().searchParams.get("period"), "昭和");
  assert.equal(writtenUrl().searchParams.get("japanRegion"), "四国");
  assert.equal(evaluate("getItems().map(i=>i.id).join()"), "jp-shikoku-tokushima-tafu-1942");
  assert.equal(node("#results").children.length, 1);
  assert.equal(node("#results").children[0].children[0].children[0].children[0].textContent, "昭和");
  const details = load("?view=time&country=日本&japanRegion=中国地方&period=古坟#jp-kofun-shimane-iwayaato-brimmed-cap");
  assert.equal(details.evaluate("getItems().length"), 1);
  assert.equal(details.node("#detail").open, true);
  assert(details.node("#detail-body").children.some(element => element.textContent === "资料出处"));
});

test("Korea groups every record by historical period and supports direct links", () => {
  const {evaluate, node, writtenUrl} = load("?view=time&country=韩国");
  assert.equal(node("#heading").textContent, "韩国服饰时间线");
  assert(node("#featured-places").children.some(button => button.dataset.country === "韩国"));
  const rail = node("#period-rail");
  assert.deepEqual(rail.children.slice(1).map(button => button.dataset.period),
    Array.from(evaluate('Object.keys(historicalStageRanges["韩国"])')));
  assert.equal(node("#results").children.flatMap(section => section.children[1].children).length,
    evaluate("getItems().length"));
  const balhae = rail.children.find(button => button.dataset.period === "渤海");
  balhae.onclick();
  assert.equal(writtenUrl().searchParams.get("period"), "渤海");
  assert.equal(evaluate('getItems().map(item => item.id).join()'), "kr-balhae-jeonghyo-attendant");
  assert(balhae.children.some(child => child.textContent === "公元 698–926 年"));
  const detail = load("?view=time&country=韩国&period=三国时代#pre-east-1");
  assert(detail.node("#detail").open);
  assert(detail.evaluate('getItems().every(item => item.koreaPeriod === "三国时代")'));
  assert(detail.node("#detail-body").children.some(element => element.textContent === "资料出处"));
});

test("Legacy timelines, regional endpoints, design and the evidence dialog still work", () => {
  const japan = load("?view=time&section=日本历代&japanPeriod=令和");
  assert(japan.evaluate("getItems().length >= 2 && getItems().every(item => item.japanPeriod === '令和')"));
  const china = load("?view=time&section=中国历代");
  assert(china.evaluate('getItems().length > 0 && getItems().every(i => i.country === "中国")'));
  assert.equal(china.evaluate("getItems().length"),
    china.evaluate('historicalItems.filter(i => i.country === "中国").length'));
  const frontier = load("?view=time&section=边疆服饰");
  assert(frontier.evaluate("getItems().length > 0 && getItems().every(i=>i.frontier)"));
  const egypt = load("?view=time&section=古埃及");
  assert(egypt.evaluate("getItems().length > 0 && getItems().every(i=>i.era==='古埃及')"));
  const region = load("?view=region&section=欧洲");
  assert(region.evaluate("getItems().every(i=>i.region==='欧洲')"));
  assert.equal(region.node("#timeline-tools").hidden, true);
  const design = load("?view=design&section=当代穿搭");
  assert.equal(design.evaluate("getItems().length"), 3);
  const detail = load("#egypt-pair");
  assert(detail.node("#detail").open);
  assert(existsSync(new URL("assets/map.webp", dist)));
});

test("Period ranges are independent of region filters and distinct from record dates", () => {
  const {node, evaluate} = load("?view=time&country=日本&japanRegion=四国&period=昭和");
  const rail = node("#period-rail");
  const showa = rail.children.find(button => button.dataset.period === "昭和");
  assert.equal(showa.attributes["aria-pressed"], "true");
  assert(showa.children.some(child => child.textContent === "公元 1926–1989 年"));
  const head = node("#results").children[0].children[0];
  assert.equal(head.children[0].children[1].textContent, "公元 1926–1989 年");
  assert.equal(head.children[1].textContent, "本组史料 1942 年 · 1 条");
  assert.equal(evaluate('historicalStageRange("日本", "跨时期")'), "");
  assert(evaluate('japanPeriodOptions.filter(stage => stage !== "跨时期").every(stage => historicalStageRange("日本", stage))'));
  const china = load("?view=time&country=中国&period=西汉");
  assert(china.node("#period-rail").children.some(button =>
    button.children.some(child => child.textContent === "公元前 206 年至公元 9 年")));
  assert(china.evaluate('dynastyOptions.every(stage => historicalStageRange("中国", stage))'));
  const global = load();
  assert.equal(global.node("#period-note").hidden, true);
  assert(global.node("#period-rail").children.some(button => button.dataset.period === "2000 年至今"));
});

test("Population terms are searchable within selected country and period", () => {
  const result = load("?view=time&country=日本&period=江户&q=武家");
  assert(result.evaluate("getItems().some(item => item.id === 'jp-edo-boy-komon-kamishimo')"));
  assert(result.evaluate("getItems().every(item => item.country === '日本' && item.japanPeriod === '江户')"));
  const reiwa = load("?view=time&country=日本&period=令和&q=配送员");
  assert(reiwa.evaluate("getItems().some(item => item.id === 'jp-reiwa-yamato-delivery-uniform-2020')"));
});

test("India's historical stages and regional links expose every Indian record", () => {
  const india = load("?view=time&country=印度");
  assert.equal(india.node("#india-region-filter").hidden, false);
  assert.equal(india.node("#japan-area-filter").hidden, true);
  assert(india.evaluate('getItems().every(item => indiaPeriodOptions.includes(item.indiaPeriod) && indiaRegionsOrder.includes(item.indiaRegion))'));
  assert.equal(india.node("#results").children.flatMap(section => section.children[1].children).length,
    india.evaluate("getItems().length"));
  assert.equal(india.node("#results").children.length, india.evaluate("new Set(getItems().map(item => item.indiaPeriod)).size"));
  assert.equal(india.node("#period-note").hidden, false);

  const northeast = load("?view=time&country=印度&indiaRegion=印度东北部&period=殖民扩张与英属印度#india-nagaland-khiamniungan-shawl");
  assert.equal(northeast.evaluate("getItems().map(item => item.id).join()"), "india-nagaland-khiamniungan-shawl");
  assert.equal(northeast.node("#detail").open, true);
  assert(northeast.node("#detail-body").children.some(element => element.textContent === "资料出处"));
  northeast.node("#india-region").onchange({target:{value:"印度西部"}});
  assert.equal(northeast.writtenUrl().searchParams.get("indiaRegion"), "印度西部");
  assert.equal(northeast.writtenUrl().searchParams.get("period"), "殖民扩张与英属印度");
  northeast.evaluate('setCountry("日本")');
  assert.equal(northeast.node("#india-region-filter").hidden, true);
  assert.equal(northeast.writtenUrl().searchParams.has("indiaRegion"), false);

  const legacy = load("?view=time&country=印度&period=1501–1799 年#shah-jahan-jama");
  assert.equal(legacy.evaluate("state.period"), "莫卧儿及同时期地方政权");
  assert.equal(legacy.node("#detail").open, true);
});

test("Egypt's chronology groups every record and supports year, population, and detail links", () => {
  const egypt = load("?view=time&country=埃及");
  const rail = egypt.node("#period-rail");
  const periods = rail.children.slice(1).map(button => button.dataset.period);
  assert.equal(periods[0], "前王朝晚期");
  assert.equal(periods.at(-1), "共和国时期");
  assert.equal(periods.join(), egypt.evaluate('Object.keys(historicalStageRanges["埃及"]).join()'));
  assert.equal(egypt.node("#results").children.flatMap(section => section.children[1].children).length,
    egypt.evaluate("getItems().length"));
  assert(egypt.evaluate("getItems().every(item => item.evidence && item.sources.length && item.yearRange)"));
  assert.equal(egypt.node("#period-note").hidden, false);

  rail.children.find(button => button.dataset.period === "拜占庭至伊斯兰早期").onclick();
  assert.equal(egypt.writtenUrl().searchParams.get("period"), "拜占庭至伊斯兰早期");
  assert.equal(egypt.evaluate("getItems().map(item => item.id).join()"), "pre-africa-1");

  const child = load("?view=time&country=埃及&period=新王国&who=儿童&q=公元前1460年#egypt-tunic");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "egypt-tunic");
  assert(child.node("#detail").open);
  assert(child.node("#detail-body").children.some(item => item.textContent === "资料出处"));
});

test("Mexico’s local chronology covers all of its catalog records and supports filtering", () => {
  const mexico = load("?view=time&country=墨西哥");
  const rail = mexico.node("#period-rail");
  const periods = rail.children.slice(1).map(button => button.dataset.period);
  assert.equal(periods.join(","), mexico.evaluate('Object.keys(historicalStageRanges["墨西哥"]).join(",")'));
  const sections = mexico.node("#results").children;
  assert.equal(sections.flatMap(section => section.children[1].children).length, mexico.evaluate("getItems().length"));
  assert(mexico.node("#period-note").children.some(link => link.href.includes("inah.gob.mx")));

  const market = load("?view=time&country=墨西哥&period=波菲里奥时期&who=儿童#mx-mexico-city-market-girl-1885");
  assert.equal(market.evaluate("getItems().map(item => item.id).join()"), "mx-mexico-city-market-girl-1885");
  assert(market.node("#detail").open);
  assert(market.node("#detail-body").children.some(element => element.textContent === "资料出处"));

  const search = load("?view=time&country=墨西哥&q=公元前1100");
  assert(search.evaluate('getItems().some(item => item.id === "bce-america-3")'));
  assert(search.evaluate('getItems().every(item => item.mexicoPeriod === "前古典期")'));
});

test("Denmark groups every record by local period and keeps regional and age links usable", () => {
  const dk = load("?view=time&country=丹麦");
  const periods = dk.node("#period-rail").children.slice(1).map(button => button.dataset.period);
  assert.deepEqual(periods, Array.from(dk.evaluate('Object.keys(historicalStageRanges["丹麦"])')));
  const records = dk.evaluate("getItems()");
  assert(records.every(item => item.denmarkRegion && periods.includes(item.denmarkPeriod) &&
    item.evidence && item.sources.length && item.yearRange));
  assert.equal(dk.node("#results").children.flatMap(section => section.children[1].children).length, records.length);
  assert(dk.node("#featured-places").children.some(button => button.dataset.country === "丹麦"));
  assert(dk.node("#period-note").children.some(link => link.href.includes("natmus.dk")));
  const elder = load("?view=time&country=丹麦&denmarkRegion=日德兰半岛&period=青铜时代&who=年长者#bce-west-3");
  assert(elder.evaluate('getItems().some(item => item.id === "bce-west-3")'));
  assert(elder.evaluate('getItems().every(item => item.denmarkRegion === "日德兰半岛" && item.group.includes("年长者"))'));
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#denmark-region-filter").hidden, false);
  elder.node("#denmark-region").onchange({target: {value: "西兰岛"}});
  assert.equal(elder.writtenUrl().searchParams.get("denmarkRegion"), "西兰岛");
  elder.evaluate('setCountry("日本")');
  assert.equal(elder.node("#denmark-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("denmarkRegion"), false);
  assert.equal(load("?view=time&country=丹麦&period=公元前#egtved").evaluate("state.period"), "青铜时代");
});

test("Sweden exposes its full chronology and combines region, period and age filters", () => {
  const sweden = load("?view=time&country=瑞典");
  const stops = sweden.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period),
    Array.from(sweden.evaluate('Object.keys(historicalStageRanges["瑞典"])')));
  const records = sweden.evaluate("getItems()");
  assert(records.every(item => item.swedenRegion && item.swedenPeriod && item.sources.length));
  assert(sweden.node("#featured-places").children.some(button => button.dataset.country === "瑞典"));
  assert(sweden.node("#period-note").children.some(link => link.href.includes("riksdagen.se")));

  const child = load("?view=time&country=瑞典&swedenRegion=乌普兰&period=维京时代&who=儿童#se-birka-child-bj463");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "se-birka-child-bj463");
  assert(child.node("#detail").open);
  assert.equal(child.node("#sweden-region-filter").hidden, false);
  child.node("#sweden-region").onchange({target: {value: "达拉纳"}});
  assert.equal(child.writtenUrl().searchParams.get("swedenRegion"), "达拉纳");
  assert.equal(child.writtenUrl().searchParams.has("period"), false);
  assert(child.node("#period-rail").children.find(button => button.dataset.period === "青铜时代").disabled);
  child.evaluate('setCountry("丹麦")');
  assert.equal(child.node("#sweden-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("swedenRegion"), false);
  assert.equal(load("?view=time&country=瑞典&period=1001–1500 年#bocksten-wool-outfit").evaluate("state.period"), "中世纪");
});

test("Turkey exposes its regional chronology and preserves the Ottoman legacy link", () => {
  const turkey = load("?view=time&country=土耳其");
  const stages = turkey.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(turkey.evaluate('Object.keys(historicalStageRanges["土耳其"])')));
  assert(turkey.evaluate("getItems().every(item => item.turkeyPeriod && item.turkeyRegion && item.evidence)"));
  assert(turkey.node("#featured-places").children.some(button => button.dataset.country === "土耳其"));

  const farmer = load("?view=time&country=土耳其&turkeyRegion=东安纳托利亚&period=奥斯曼晚期&who=年长者#tr-erzurum-farmer-kasak");
  assert.equal(farmer.evaluate("getItems().map(item => item.id).join()"), "tr-erzurum-farmer-kasak");
  assert(farmer.node("#detail").open);
  assert.equal(farmer.node("#turkey-region-filter").hidden, false);
  farmer.node("#turkey-region").onchange({target: {value: "中安纳托利亚"}});
  assert.equal(farmer.writtenUrl().searchParams.get("turkeyRegion"), "中安纳托利亚");
  assert.equal(farmer.writtenUrl().searchParams.has("period"), false);
  assert(farmer.node("#period-rail").children.find(button => button.dataset.period === "奥斯曼晚期").disabled);
  farmer.evaluate('setCountry("瑞典")');
  assert.equal(farmer.node("#turkey-region-filter").hidden, true);
  assert.equal(farmer.writtenUrl().searchParams.has("turkeyRegion"), false);

  const old = load("?view=time&country=土耳其&period=1501–1799 年#pre-west-4");
  assert.equal(old.evaluate("state.period"), "奥斯曼古典时期");
  assert(old.node("#detail").open);
});

test("The Netherlands combines its own chronology, provinces, and age filters", () => {
  const netherlands = load("?view=time&country=荷兰");
  const stages = netherlands.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(netherlands.evaluate('Object.keys(historicalStageRanges["荷兰"])')));
  assert(stages.every(button => !button.disabled));
  assert(netherlands.evaluate("getItems().every(item => item.netherlandsPeriod && item.netherlandsRegion && item.evidence)"));
  assert(netherlands.node("#period-note").children.some(link => link.href.includes("canonvannederland")));

  const elder = load("?view=time&country=荷兰&netherlandsRegion=南荷兰省&period=联省共和国&who=年长者#nl-leiden-elder-high-headdress");
  assert.equal(elder.evaluate("getItems().map(item => item.id).join()"), "nl-leiden-elder-high-headdress");
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#netherlands-region-filter").hidden, false);
  elder.node("#netherlands-region").onchange({target: {value: "泽兰省"}});
  assert.equal(elder.writtenUrl().searchParams.get("netherlandsRegion"), "泽兰省");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "联省共和国").disabled);
  elder.evaluate('setCountry("土耳其")');
  assert.equal(elder.node("#netherlands-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("netherlandsRegion"), false);

  const lowCountries = load("?view=time&country=低地地区#pre-europe-4");
  assert.equal(lowCountries.evaluate("getItems().map(item => item.id).join()"), "pre-europe-4");
  assert(lowCountries.node("#detail").open);
});

test("Iran’s chronology supports regions, ages, and both existing detail links", () => {
  const iran = load("?view=time&country=伊朗");
  const stages = iran.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(iran.evaluate('Object.keys(historicalStageRanges["伊朗"])')));
  assert(stages.every(button => !button.disabled));
  assert(iran.evaluate("getItems().every(item => item.iranRegion && item.iranPeriod && item.evidence)"));
  assert(iran.node("#period-note").children.some(link => link.href.includes("iranicaonline")));

  const children = load("?view=time&country=伊朗&who=儿童");
  assert.deepEqual(Array.from(children.evaluate("getItems().map(item => item.id).sort()")), [
    "ir-northwest-shahsavan-embroidered-dress",
    "ir-qajar-ahmad-shah-youth",
  ]);

  const elder = load("?view=time&country=伊朗&iranRegion=伊斯法罕省&period=萨法维王朝&who=年长者#ir-isfahan-elder-dervish-robe");
  assert.equal(elder.evaluate("getItems().map(item => item.id).join()"), "ir-isfahan-elder-dervish-robe");
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#iran-region-filter").hidden, false);
  elder.node("#iran-region").onchange({target: {value: "胡齐斯坦省"}});
  assert.equal(elder.writtenUrl().searchParams.get("iranRegion"), "胡齐斯坦省");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "萨法维王朝").disabled);
  elder.evaluate('setCountry("荷兰")');
  assert.equal(elder.node("#iran-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("iranRegion"), false);

  for (const id of ["pre-west-1", "pre-west-3"]) {
    const legacy = load("?view=time&country=伊朗&period=1–1000 年#" + id);
    assert(legacy.node("#detail").open);
    assert(legacy.evaluate(`getItems().some(item => item.id === "${id}")`));
  }
});

test("France combines its historical stages, regions, and age filters", () => {
  const france = load("?view=time&country=法国");
  const stages = france.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 12);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(france.evaluate('Object.keys(historicalStageRanges["法国"])')));
  assert(stages.every(button => !button.disabled));
  assert(france.evaluate("getItems().every(item => item.francePeriod && item.franceRegion)"));
  assert(france.node("#period-note").children.some(link => link.href.includes("musee-archeologienationale.fr")));

  const child = load("?view=time&country=法国&who=儿童");
  assert.deepEqual(Array.from(child.evaluate("getItems().map(item => item.id).sort()")), [
    "fr-girl-floral-formal-dress",
    "fr-troyon-farm-boy-clogs",
  ]);

  const older = load("?view=time&country=法国&franceRegion=大东部&period=第三共和国早期&who=年长者#fr-engwiller-older-woman-apron");
  assert.equal(older.evaluate("getItems().map(item => item.id).join()"), "fr-engwiller-older-woman-apron");
  assert(older.node("#detail").open);
  assert.equal(older.node("#france-region-filter").hidden, false);
  older.node("#france-region").onchange({target: {value: "诺曼底"}});
  assert.equal(older.writtenUrl().searchParams.get("franceRegion"), "诺曼底");
  assert.equal(older.writtenUrl().searchParams.has("period"), false);
  assert(older.node("#period-rail").children.find(button => button.dataset.period === "第三共和国早期").disabled);
  older.evaluate('setCountry("伊朗")');
  assert.equal(older.node("#france-region-filter").hidden, true);
  assert.equal(older.writtenUrl().searchParams.has("franceRegion"), false);

  const legacy = load("?view=time&country=法国&period=1–1000 年#pre-europe-2");
  assert(legacy.node("#detail").open);
  assert(legacy.evaluate('getItems().some(item => item.id === "pre-europe-2")'));
});

test("Indonesia exposes each historical stage, eight island groups, and age filters", () => {
  const atlas = load("?view=time&country=印度尼西亚");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["印度尼西亚"])')));
  assert(stages.every(button => !button.disabled));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.indonesiaRegion)).size"), 8);
  assert(atlas.evaluate("getItems().every(item => item.indonesiaPeriod && item.indonesiaRegion)"));
  assert(atlas.node("#period-note").children.some(link => link.href.includes("britannica")));

  const child = load("?view=time&country=印度尼西亚&who=儿童");
  assert.deepEqual(Array.from(child.evaluate("getItems().map(item => item.id).sort()")), [
    "id-mandar-boys-ceremonial-sarong",
    "id-nias-child-waistcloth",
  ]);

  const elder = load("?view=time&country=印度尼西亚&indonesiaRegion=苏门答腊岛&period=荷属东印度与地方诸政权&who=年长者#id-karo-batak-older-woman-headwrap");
  assert.equal(elder.evaluate("getItems().length"), 2);
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#indonesia-region-filter").hidden, false);
  elder.node("#indonesia-region").onchange({target: {value: "苏拉威西岛"}});
  assert.equal(elder.writtenUrl().searchParams.get("indonesiaRegion"), "苏拉威西岛");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "荷属东印度与地方诸政权").disabled);
  elder.evaluate('setCountry("法国")');
  assert.equal(elder.node("#indonesia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("indonesiaRegion"), false);

  const legacy = load("?view=time&country=印度尼西亚&period=1800–1899 年#hist-cephas-java-batik");
  assert(legacy.node("#detail").open);
  assert(legacy.evaluate('getItems().some(item => item.id === "hist-cephas-java-batik")'));
});

test("Norway exposes nine historical stages and combines region and age selections", () => {
  const norway = load("?view=time&country=挪威");
  const stages = norway.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(norway.evaluate('Object.keys(historicalStageRanges["挪威"])')));
  assert(stages.every(button => !button.disabled));
  assert(norway.evaluate("getItems().every(item => item.norwayPeriod && item.norwayRegion)"));
  assert(norway.node("#period-note").children.some(link => link.href.includes("snl.no")));

  const children = load("?view=time&country=挪威&who=儿童");
  assert.deepEqual(Array.from(children.evaluate("getItems().map(item => item.id).sort()")), [
    "no-brevik-kaja-baptism-cap",
    "no-kautokeino-sami-boys-banded-gakti",
    "no-sandnes-sami-child-winter-coat",
  ]);

  const elder = load("?view=time&country=挪威&norwayRegion=芬马克郡&period=挪威与瑞典联合时期&who=年长者#no-finnmark-wessel-older-woman-blouse");
  assert.equal(elder.evaluate("getItems().map(item => item.id).join()"), "no-finnmark-wessel-older-woman-blouse");
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#norway-region-filter").hidden, false);
  elder.node("#norway-region").onchange({target: {value: "诺尔兰郡"}});
  assert.equal(elder.writtenUrl().searchParams.get("norwayRegion"), "诺尔兰郡");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "挪威与瑞典联合时期").disabled);
  elder.evaluate('setCountry("印度尼西亚")');
  assert.equal(elder.node("#norway-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("norwayRegion"), false);

  for (const id of ["no-lendbreen-wool-tunic", "no-skjoldehamn-wool-hood"]) {
    const legacy = load("?view=time&country=挪威&period=1–1000 年#" + id);
    assert(legacy.node("#detail").open);
    assert(legacy.evaluate(`getItems().some(item => item.id === "${id}")`));
  }
});

test("Peru combines nine historical stages with region and age filters", () => {
  const peru = load("?view=time&country=秘鲁");
  const stages = peru.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(peru.evaluate('Object.keys(historicalStageRanges["秘鲁"])')));
  assert(stages.every(button => !button.disabled));
  assert.equal(peru.evaluate("new Set(getItems().map(item => item.peruRegion)).size"), 6);

  const children = load("?view=time&country=秘鲁&who=儿童");
  assert.deepEqual(Array.from(children.evaluate("getItems().map(item => item.id).sort()")), [
    "pe-aspero-bird-pin",
    "pe-coastal-child-red-fringed-tunic",
  ]);
  const elder = load("?view=time&country=秘鲁&peruRegion=南部高地&period=二十世纪以来&who=年长者#pe-chinchero-older-woman-montera");
  assert.equal(elder.evaluate("getItems().map(item => item.id).join()"), "pe-chinchero-older-woman-montera");
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#peru-region-filter").hidden, false);
  elder.node("#peru-region").onchange({target: {value: "北部海岸"}});
  assert.equal(elder.writtenUrl().searchParams.get("peruRegion"), "北部海岸");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "二十世纪以来").disabled);
  elder.evaluate('setCountry("挪威")');
  assert.equal(elder.node("#peru-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("peruRegion"), false);

  for (const id of ["bce-extra-2", "pre-cahuachi-nasca-dress", "pre-america-2", "chimu-feather-tunic"]) {
    const legacy = load("?view=time&country=秘鲁#" + id);
    assert(legacy.node("#detail").open);
    assert(legacy.evaluate(`getItems().some(item => item.id === "${id}")`));
  }
});

test("Cambodia historical stages combine with provincial and age filters", () => {
  const atlas = load("?view=time&country=柬埔寨");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["柬埔寨"])')));
  assert.equal(stages.length, 9);
  assert(stages.every(button => !button.disabled));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.cambodiaRegion)).size"), 7);
  assert(atlas.node("#period-note").children.some(link => link.href.includes("ncdd.gov.kh")));

  const child = load("?view=time&country=柬埔寨&cambodiaRegion=磅湛省&period=独立初期&who=儿童#kh-kampong-cham-1959-school-age-portrait");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "kh-kampong-cham-1959-school-age-portrait");
  assert(child.node("#detail").open);
  assert.equal(child.node("#cambodia-region-filter").hidden, false);
  child.node("#cambodia-region").onchange({target: {value: "波罗勉省"}});
  assert.equal(child.writtenUrl().searchParams.get("cambodiaRegion"), "波罗勉省");
  assert.equal(child.writtenUrl().searchParams.has("period"), false);
  assert(child.node("#period-rail").children.find(button => button.dataset.period === "独立初期").disabled);
  child.evaluate('setCountry("秘鲁")');
  assert.equal(child.node("#cambodia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("cambodiaRegion"), false);

  const elder = load("?view=time&country=柬埔寨&who=年长者");
  assert(elder.evaluate('getItems().some(item => item.id === "kh-dieulefils-older-woman-wrap")'));

  const legacy = load("?view=time&country=柬埔寨#pre-east-3");
  assert(legacy.node("#detail").open);
  assert(legacy.evaluate('getItems().some(item => item.id === "pre-east-3")'));
});

test("Finland stages, areas and population filters support direct detail links", () => {
  const atlas = load("?view=time&country=芬兰");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["芬兰"])')));
  assert.equal(stages.length, 9);
  assert(stages.every(button => !button.disabled));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.finlandRegion)).size"), 9);
  assert(atlas.node("#period-note").children.some(link => link.href.includes("finland.fi")));

  const child = load("?view=time&country=芬兰&finlandRegion=奥兰群岛&period=独立初期与战争年代&who=儿童#fi-asterholma-child-sailor-collar");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "fi-asterholma-child-sailor-collar");
  assert(child.node("#detail").open);
  assert.equal(child.node("#finland-region-filter").hidden, false);
  child.node("#finland-region").onchange({target: {value: "北萨沃区"}});
  assert.equal(child.writtenUrl().searchParams.get("finlandRegion"), "北萨沃区");
  assert.equal(child.writtenUrl().searchParams.has("period"), false);
  assert(child.node("#period-rail").children.find(button => button.dataset.period === "独立初期与战争年代").disabled);
  child.evaluate('setCountry("瑞典")');
  assert.equal(child.node("#finland-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("finlandRegion"), false);

  const elders = load("?view=time&country=芬兰&finlandRegion=皮尔坎马区&who=年长者");
  assert.deepEqual(Array.from(elders.evaluate("getItems().map(item => item.id).sort()")), [
    "fi-tampere-elder-double-breasted-winter-coat",
    "fi-tampere-elder-woman-striped-apron",
  ]);
});

test("New Zealand timeline links islands, populations and legacy records", () => {
  const atlas = load("?view=time&country=新西兰");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["新西兰"])')));
  assert.equal(stages.length, 7);
  assert(stages.every(button => !button.disabled));
  assert(atlas.node("#period-note").children.some(link => link.href.includes("archives.govt.nz")));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.newZealandRegion)).size"), 10);

  const child = load("?view=time&country=新西兰&newZealandRegion=雷科胡%20·%20查塔姆群岛&period=殖民地时期&who=儿童#nz-manukau-pakura-teretiu-checked-shawl");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "nz-manukau-pakura-teretiu-checked-shawl");
  assert(child.node("#detail").open);
  assert.equal(child.node("#new-zealand-region-filter").hidden, false);
  child.node("#new-zealand-region").onchange({target: {value: "南地 · 拉基乌拉"}});
  assert.equal(child.writtenUrl().searchParams.get("newZealandRegion"), "南地 · 拉基乌拉");
  assert.equal(child.writtenUrl().searchParams.has("period"), false);
  assert(child.node("#period-rail").children.find(button => button.dataset.period === "殖民地时期").disabled);
  child.evaluate('setCountry("芬兰")');
  assert.equal(child.node("#new-zealand-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("newZealandRegion"), false);

  for (const id of ["pre-pacific-2", "hist-wi-tako-kahukuri"]) {
    const old = load("?view=time&country=新西兰#" + id);
    assert(old.node("#detail").open);
    assert(old.evaluate(`getItems().some(item => item.id === "${id}")`));
  }
});

test("Greece combines ten historical stages with regions and populations", () => {
  const atlas = load("?view=time&country=希腊");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["希腊"])')));
  assert.equal(stages.length, 10);
  assert(stages.every(button => !button.disabled));
  assert(atlas.node("#period-note").children.some(link => link.href.includes("namuseum.gr")));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.greeceRegion)).size"), 10);

  const elder = load("?view=time&country=希腊&greeceRegion=斯波拉泽斯群岛&period=独立建国以来&who=年长者#gr-sporades-1936-elder-spinners-headscarf");
  assert.equal(elder.evaluate("getItems().map(item => item.id).join()"), "gr-sporades-1936-elder-spinners-headscarf");
  assert(elder.node("#detail").open);
  assert.equal(elder.node("#greece-region-filter").hidden, false);
  elder.node("#greece-region").onchange({target: {value: "维奥蒂亚"}});
  assert.equal(elder.writtenUrl().searchParams.get("greeceRegion"), "维奥蒂亚");
  assert.equal(elder.writtenUrl().searchParams.has("period"), false);
  assert(elder.node("#period-rail").children.find(button => button.dataset.period === "独立建国以来").disabled);
  elder.evaluate('setCountry("新西兰")');
  assert.equal(elder.node("#greece-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("greeceRegion"), false);

  const children = load("?view=time&country=希腊&greeceRegion=多德卡尼斯群岛&who=儿童");
  assert.deepEqual(Array.from(children.evaluate("getItems().map(item => item.id).sort()")), [
    "gr-karpathos-diafani-child-monopitsimo",
    "gr-rhodes-augustan-boy-himation",
  ]);
});

test("Spain links nine stages to regions, ages and case details", () => {
  const atlas = load("?view=time&country=西班牙");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period),
    Array.from(atlas.evaluate('Object.keys(historicalStageRanges["西班牙"])')));
  assert.equal(stages.length, 9);
  assert(stages.every(button => !button.disabled));
  assert(atlas.node("#period-note").children.some(link => link.href.includes("lamoncloa.gob.es")));
  assert.equal(atlas.evaluate("new Set(getItems().map(item => item.spainRegion)).size"), 13);

  const child = load("?view=time&country=西班牙&spainRegion=加利西亚&period=二十世纪以来&who=儿童#es-pontevedra-boy-coroza-rain-cape");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "es-pontevedra-boy-coroza-rain-cape");
  assert(child.node("#detail").open);
  assert.equal(child.node("#spain-region-filter").hidden, false);
  child.node("#spain-region").onchange({target: {value: "穆尔西亚"}});
  assert.equal(child.writtenUrl().searchParams.get("spainRegion"), "穆尔西亚");
  assert.equal(child.writtenUrl().searchParams.has("period"), false);
  assert(child.node("#period-rail").children.find(button => button.dataset.period === "二十世纪以来").disabled);
  child.evaluate('setCountry("希腊")');
  assert.equal(child.node("#spain-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("spainRegion"), false);

  const elders = load("?view=time&country=西班牙&who=年长者");
  assert.equal(elders.evaluate("getItems().map(item => item.id).join()"), "es-anso-1911-older-woman-green-wrap");
});

test("Portugal shows the full timeline and combines periods with regions", () => {
  const removePortugal = `for (let index = catalog.length - 1; index >= 0; index -= 1) {
    if (catalog[index].country === "葡萄牙") catalog.splice(index, 1);
  }`;
  const empty = load("?view=time&country=葡萄牙", removePortugal);
  assert.equal(empty.node("#heading").textContent, "葡萄牙服饰时间线");
  const stages = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stages.map(button => button.dataset.period), [
    "史前与罗马以前", "罗马与晚期古代", "阿尔安达卢斯与王国形成", "葡萄牙王国中晚期",
    "海洋扩张与近世王国", "复辟与布拉干萨王朝", "十九世纪立宪王国", "共和国时期与当代",
  ]);
  assert(stages.every(button => button.disabled));
  assert.equal(empty.node("#portugal-region-filter").hidden, true);
  assert(empty.node("#period-note").children.some(link => link.href.includes("parlamento.pt")));

  const populated = load("?view=time&country=葡萄牙&portugalRegion=亚速尔群岛&period=十九世纪立宪王国", removePortugal + `
    const sample = {country: "葡萄牙", title: "测试条目", group: ["未限定"], tags: [], region: "欧洲"};
    catalog.push(
      {...sample, id: "azores-fixture", date: 1880, portugalRegion: "亚速尔群岛", portugalPeriod: "十九世纪立宪王国"},
      {...sample, id: "madeira-fixture", date: 1915, portugalRegion: "马德拉群岛", portugalPeriod: "共和国时期与当代"}
    );
  `);
  assert.equal(populated.node("#portugal-region-filter").hidden, false);
  assert.equal(populated.evaluate("getItems().map(item => item.id).join()"), "azores-fixture");
  populated.node("#portugal-region").onchange({target: {value: "马德拉群岛"}});
  assert.equal(populated.writtenUrl().searchParams.get("portugalRegion"), "马德拉群岛");
  assert.equal(populated.writtenUrl().searchParams.has("period"), false);
  assert.equal(populated.evaluate("getItems().map(item => item.id).join()"), "madeira-fixture");
  populated.evaluate('setCountry("西班牙")');
  assert.equal(populated.node("#portugal-region-filter").hidden, true);
  assert.equal(populated.writtenUrl().searchParams.has("portugalRegion"), false);
});

test("Portuguese catalog reaches its eight stages, mainland and island locations, and ages", () => {
  const portugal = load("?view=time&country=葡萄牙");
  assert(portugal.evaluate("getItems().length >= 14"));
  assert.equal(portugal.evaluate("new Set(getItems().map(item => item.portugalPeriod)).size"), 8);
  for (const region of ["北部", "中部", "里斯本地区", "阿连特茹", "马德拉群岛", "亚速尔群岛"]) {
    portugal.node("#portugal-region").onchange({target: {value: region}});
    assert(portugal.evaluate("getItems().length > 0"));
    assert(portugal.evaluate("getItems()").every(item => item.portugalRegion === region));
  }
  const child = load("?view=time&country=葡萄牙&portugalRegion=马德拉群岛&who=儿童#pt-madeira-1842-boy-blue-carapuca");
  assert.equal(child.evaluate("getItems().map(item => item.id).join()"), "pt-madeira-1842-boy-blue-carapuca");
  assert.equal(child.node("#detail").open, true);
});

test("Belgium's timeline remains complete and uses modern regions for combined filtering", () => {
  const removeBelgium = `for (let index = catalog.length - 1; index >= 0; index--) {
    if (catalog[index].country === "比利时") catalog.splice(index, 1);
  }`;
  const empty = load("?view=time&country=比利时", removeBelgium);
  assert.equal(empty.node("#country").value, "比利时");
  assert.equal(empty.node("#heading").textContent, "比利时服饰时间线");
  const stops = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period), [
    "史前与罗马征服前", "罗马时期", "法兰克与早期中世纪", "中世纪诸领地", "勃艮第与哈布斯堡时期",
    "奥地利属尼德兰与革命时期", "比利时王国早期", "两次世界大战与战间期", "战后与当代",
  ]);
  assert(stops.every(button => button.disabled));
  assert.equal(empty.node("#period-note").hidden, false);
  assert.equal(empty.node("#belgium-region-filter").hidden, true);

  const populated = load("?view=time&country=比利时&belgiumRegion=瓦隆地区&period=罗马时期", removeBelgium + `
    const sample = {country: "比利时", title: "测试条目", group: ["未限定"], tags: [], region: "欧洲"};
    catalog.push(
      {...sample, id: "wallonia-fixture", date: 150, belgiumRegion: "瓦隆地区", belgiumPeriod: "罗马时期"},
      {...sample, id: "flanders-fixture", date: 1880, belgiumRegion: "弗拉芒地区", belgiumPeriod: "比利时王国早期"}
    );
  `);
  assert.equal(populated.node("#belgium-region-filter").hidden, false);
  assert.equal(populated.evaluate("getItems().map(item => item.id).join()"), "wallonia-fixture");
  populated.node("#belgium-region").onchange({target: {value: "弗拉芒地区"}});
  assert.equal(populated.writtenUrl().searchParams.get("belgiumRegion"), "弗拉芒地区");
  assert.equal(populated.writtenUrl().searchParams.has("period"), false);
  assert.equal(populated.evaluate("getItems().map(item => item.id).join()"), "flanders-fixture");
  populated.evaluate('setCountry("西班牙")');
  assert.equal(populated.node("#belgium-region-filter").hidden, true);
  assert.equal(populated.writtenUrl().searchParams.has("belgiumRegion"), false);

  const actual = load("?view=time&country=比利时");
  assert(actual.evaluate(`getItems().every(item =>
    belgiumRegionsOrder.includes(item.belgiumRegion) && historicalStageRange("比利时", item.belgiumPeriod))`));
});

test("Belgium's catalog exposes representative dress, the three regions and age groups", () => {
  const atlas = load("?view=time&country=比利时");
  const records = atlas.evaluate("getItems()");
  assert(records.length >= 9);
  assert.equal(new Set(records.map(item => item.belgiumPeriod)).size, 9);
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/be-bruges-1439-margareta-van-eyck-red-overgown.webp");
  for (const region of ["弗拉芒地区", "瓦隆地区", "布鲁塞尔首都地区"]) {
    atlas.node("#belgium-region").onchange({target: {value: region}});
    assert(atlas.evaluate("getItems().length > 0"));
    assert(atlas.evaluate("getItems()").every(item => item.belgiumRegion === region));
  }
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=比利时&belgiumRegion=弗拉芒地区&who=年长者#be-bruges-sophie-linzeele-lace-maker-apron");
  assert(elder.evaluate("getItems().some(item => item.id === 'be-bruges-sophie-linzeele-lace-maker-apron')"));
  assert.equal(elder.node("#detail").open, true);
});

test("Czech chronology remains visible before records arrive and supports region and era links", () => {
  const removeCzech = `for (let index = catalog.length - 1; index >= 0; index--) {
    if (catalog[index].country === "捷克") catalog.splice(index, 1);
  }`;
  const empty = load("?view=time&country=捷克", removeCzech);
  assert.equal(empty.node("#country").value, "捷克");
  assert.equal(empty.node("#heading").textContent, "捷克服饰时间线");
  const stops = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period), [
    "史前时代", "凯尔特与罗马时代", "斯拉夫定居与大摩拉维亚", "波希米亚公国与王国",
    "胡斯运动与晚期中世纪", "哈布斯堡王朝", "捷克斯洛伐克与二战", "战后捷克斯洛伐克", "捷克共和国",
  ]);
  assert(stops.every(button => button.disabled));
  assert.equal(empty.node("#period-note").hidden, false);
  assert.equal(empty.node("#czech-region-filter").hidden, true);

  const sample = load("?view=time&country=捷克&czechRegion=摩拉维亚&period=斯拉夫定居与大摩拉维亚", removeCzech + `
    const czechSample = {country: "捷克", title: "测试条目", group: ["未限定"], tags: [], region: "欧洲"};
    catalog.push(
      {...czechSample, id: "moravia-fixture", date: 870, czechRegion: "摩拉维亚", czechPeriod: "斯拉夫定居与大摩拉维亚"},
      {...czechSample, id: "bohemia-fixture", date: 1880, czechRegion: "波希米亚", czechPeriod: "哈布斯堡王朝"},
      {...czechSample, id: "silesia-fixture", date: 1926, czechRegion: "捷克西里西亚", czechPeriod: "捷克斯洛伐克与二战"}
    );
  `);
  assert.equal(sample.node("#czech-region-filter").hidden, false);
  assert.equal(sample.node("#czech-region").value, "摩拉维亚");
  assert.equal(sample.evaluate("getItems().map(item => item.id).join()"), "moravia-fixture");
  sample.node("#czech-region").onchange({target: {value: "捷克西里西亚"}});
  assert.equal(sample.writtenUrl().searchParams.get("czechRegion"), "捷克西里西亚");
  assert.equal(sample.writtenUrl().searchParams.has("period"), false);
  assert.equal(sample.evaluate("getItems().map(item => item.id).join()"), "silesia-fixture");
  sample.evaluate('setCountry("比利时")');
  assert.equal(sample.node("#czech-region-filter").hidden, true);
  assert.equal(sample.writtenUrl().searchParams.has("czechRegion"), false);

  const actual = load("?view=time&country=捷克");
  assert(actual.evaluate(`getItems().every(item =>
    czechRegionsOrder.includes(item.czechRegion) && historicalStageRange("捷克", item.czechPeriod))`));
});

test("Czechia's catalog fills its nine periods, has region and generation coverage, and links artwork", () => {
  const atlas = load("?view=time&country=捷克");
  const records = atlas.evaluate("getItems()");
  assert(records.length >= 10);
  assert.equal(new Set(records.map(item => item.czechPeriod)).size, 9);
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/cz-bohemia-1643-hollar-peasant-fur-trimmed-cloak.webp");
  for (const region of ["波希米亚", "摩拉维亚", "捷克西里西亚"]) {
    atlas.node("#czech-region").onchange({target: {value: region}});
    assert(atlas.evaluate("getItems().length > 0"));
    assert(atlas.evaluate("getItems().every(item => item.czechRegion === " + JSON.stringify(region) + ")"));
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const cloak = load("?view=time&country=捷克&czechRegion=波希米亚&period=哈布斯堡王朝#cz-bohemia-1643-hollar-peasant-fur-trimmed-cloak");
  assert(cloak.evaluate("getItems().some(item => item.id === 'cz-bohemia-1643-hollar-peasant-fur-trimmed-cloak')"));
  assert.equal(cloak.node("#detail").open, true);
});

test("Austria's chronology preserves the legacy shoe and combines province, period and age", () => {
  const austria = load("?view=time&country=奥地利&austriaRegion=萨尔茨堡州&period=拉泰讷与罗马时代&who=儿童#shoe");
  assert.equal(austria.node("#heading").textContent, "奥地利服饰时间线");
  const stops = austria.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period), [
    "史前至哈尔施塔特时代", "拉泰讷与罗马时代", "中世纪早期与巴本堡王朝", "哈布斯堡王朝早期",
    "哈布斯堡君主国", "奥地利帝国", "奥匈帝国", "第一共和国至二战", "第二共和国",
  ]);
  assert.equal(austria.node("#austria-region-filter").hidden, false);
  assert.equal(austria.node("#austria-region").value, "萨尔茨堡州");
  assert.equal(austria.node("#period-note").hidden, false);
  assert.equal(austria.node("#detail").open, true);
  assert(austria.evaluate('getItems().some(item => item.id === "shoe")'));
  assert(austria.evaluate(`getItems().every(item => item.austriaRegion === "萨尔茨堡州" &&
    item.austriaPeriod === "拉泰讷与罗马时代" && item.group.includes("儿童"))`));
  austria.node("#austria-region").onchange({target: {value: ""}});
  assert.equal(austria.writtenUrl().searchParams.has("austriaRegion"), false);
  assert.equal(austria.writtenUrl().searchParams.get("period"), "拉泰讷与罗马时代");
  austria.evaluate('setCountry("捷克")');
  assert.equal(austria.node("#austria-region-filter").hidden, true);

  const all = load("?view=time&country=奥地利");
  assert(all.evaluate(`getItems().every(item => austriaRegionsOrder.includes(item.austriaRegion) &&
    historicalStageRange("奥地利", item.austriaPeriod))`));
});

test("Austria's published catalog represents all nine periods and age filters", () => {
  const atlas = load("?view=time&country=奥地利");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.austriaPeriod)).size, 9);
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/at-vienna-1770-maria-theresa-mourning.webp");
  const portrait = load("?view=time&country=奥地利&austriaRegion=维也纳&period=哈布斯堡君主国#at-vienna-1770-maria-theresa-mourning");
  assert.equal(portrait.node("#detail").open, true);
});

test("Hungary's nine-stop chronology supports empty periods and combines region, period and population", () => {
  const emptyHungary = `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "匈牙利") catalog.splice(index, 1);
    }
  `;
  const empty = load("?view=time&country=匈牙利", emptyHungary);
  assert.equal(empty.node("#heading").textContent, "匈牙利服饰时间线");
  assert.equal(empty.node("#country").value, "匈牙利");
  assert.equal(empty.node("#period-note").hidden, false);
  assert.equal(empty.node("#hungary-region-filter").hidden, true);
  const stops = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period), [
    "史前时代", "罗马时期", "民族迁徙与征服时期", "匈牙利王国", "奥斯曼与哈布斯堡时期",
    "哈布斯堡君主国", "奥匈帝国", "两次大战之间与二战", "战后至今",
  ]);
  assert(stops.every(button => button.disabled));

  const example = load("?view=time&country=匈牙利&hungaryRegion=大平原&period=匈牙利王国&who=儿童", emptyHungary + `
    const hungaryFixture = {country: "匈牙利", region: "欧洲", title: "测试条目", tags: []};
    catalog.push(
      {...hungaryFixture, id: "plain-child", date: 1200, hungaryRegion: "大平原",
        hungaryPeriod: "匈牙利王国", group: ["儿童"]},
      {...hungaryFixture, id: "plain-adult", date: 1200, hungaryRegion: "大平原",
        hungaryPeriod: "匈牙利王国", group: ["男性"]},
      {...hungaryFixture, id: "plain-later-child", date: 1800, hungaryRegion: "大平原",
        hungaryPeriod: "哈布斯堡君主国", group: ["儿童"]},
      {...hungaryFixture, id: "northern-child", date: 1930, hungaryRegion: "北部",
        hungaryPeriod: "两次大战之间与二战", group: ["儿童"]}
    );
  `);
  assert.equal(example.node("#hungary-region-filter").hidden, false);
  assert.equal(example.node("#hungary-region").value, "大平原");
  assert.equal(example.node("#period-jump").value, "匈牙利王国");
  assert.equal(example.evaluate("getItems().map(item => item.id).join()"), "plain-child");

  example.node("#hungary-region").onchange({target: {value: "北部"}});
  assert.equal(example.writtenUrl().searchParams.get("hungaryRegion"), "北部");
  assert.equal(example.writtenUrl().searchParams.has("period"), false);
  assert.equal(example.evaluate("getItems().map(item => item.id).join()"), "northern-child");
  example.evaluate('setCountry("奥地利")');
  assert.equal(example.node("#hungary-region-filter").hidden, true);
  assert.equal(example.writtenUrl().searchParams.has("hungaryRegion"), false);

  const actual = load("?view=time&country=匈牙利");
  assert(actual.evaluate(`getItems().every(item => hungaryRegionsOrder.includes(item.hungaryRegion) &&
    historicalStageRange("匈牙利", item.hungaryPeriod))`));
});

test("Hungary's catalog covers nine periods, four regions and multiple generations", () => {
  const atlas = load("?view=time&country=匈牙利");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.hungaryPeriod)).size, 9);
  for (const region of ["布达佩斯及中部", "多瑙河西部", "北部", "大平原"]) {
    atlas.node("#hungary-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0);
    assert(filtered.every(item => item.hungaryRegion === region));
  }
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/hu-esterhazy-mid-1600s-coral-velvet-ensemble.webp");
  const spinner = load("?view=time&country=匈牙利&hungaryRegion=北部&period=战后至今&who=年长者#hu-gagy-bator-1951-elder-spinner-apron");
  assert.equal(spinner.node("#detail").open, true);
});

test("Poland's chronology shows all eight periods and combines region, period and population", () => {
  const removePoland = `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "波兰") catalog.splice(index, 1);
    }
  `;
  const empty = load("?view=time&country=波兰", removePoland);
  assert.equal(empty.node("#heading").textContent, "波兰服饰时间线");
  assert.equal(empty.node("#country").value, "波兰");
  assert.equal(empty.node("#poland-region-filter").hidden, true);
  const stops = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(button => button.dataset.period), [
    "史前与古代", "斯拉夫定居与早期国家", "皮亚斯特与雅盖隆王朝", "波兰立陶宛联邦",
    "瓜分时期", "第二共和国与二战", "战后重建与人民共和国", "第三共和国",
  ]);
  assert(stops.every(button => button.disabled));

  const example = load("?view=time&country=波兰&polandRegion=南部&period=瓜分时期&who=儿童", removePoland + `
    const polishFixture = {country: "波兰", region: "欧洲", title: "测试条目", tags: []};
    catalog.push(
      {...polishFixture, id: "south-child", date: 1875, polandRegion: "南部",
        polandPeriod: "瓜分时期", group: ["儿童"]},
      {...polishFixture, id: "south-adult", date: 1880, polandRegion: "南部",
        polandPeriod: "瓜分时期", group: ["女性"]},
      {...polishFixture, id: "south-later-child", date: 1960, polandRegion: "南部",
        polandPeriod: "战后重建与人民共和国", group: ["儿童"]},
      {...polishFixture, id: "east-child", date: 1930, polandRegion: "东部",
        polandPeriod: "第二共和国与二战", group: ["儿童"]}
    );
  `);
  assert.equal(example.node("#poland-region-filter").hidden, false);
  assert.equal(example.node("#poland-region").value, "南部");
  assert.equal(example.node("#period-jump").value, "瓜分时期");
  assert.equal(example.evaluate("getItems().map(item => item.id).join()"), "south-child");

  example.node("#poland-region").onchange({target: {value: "东部"}});
  assert.equal(example.writtenUrl().searchParams.get("polandRegion"), "东部");
  assert.equal(example.writtenUrl().searchParams.has("period"), false);
  assert.equal(example.evaluate("getItems().map(item => item.id).join()"), "east-child");
  example.evaluate('setCountry("匈牙利")');
  assert.equal(example.node("#poland-region-filter").hidden, true);
  assert.equal(example.writtenUrl().searchParams.has("polandRegion"), false);

  const actual = load("?view=time&country=波兰");
  assert(actual.evaluate(`getItems().every(item => polandRegionsOrder.includes(item.polandRegion) &&
    historicalStageRange("波兰", item.polandPeriod))`));
});

test("Polish records populate the eight periods, five regions and all five named groups", () => {
  const atlas = load("?view=time&country=波兰");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.polandPeriod)).size, 8);
  assert(atlas.node("#period-rail").children.slice(1).every(button => !button.disabled));
  for (const region of ["北部", "西部", "中部", "南部", "东部"]) {
    atlas.node("#poland-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.polandRegion === region));
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/pl-wilanow-c1690-jan-iii-sobieski-delia.webp");
  const gown = load("?view=time&country=波兰&polandRegion=中部&period=波兰立陶宛联邦&who=青少年#pl-wilanow-c1690-teresa-kunegunda-court-gown");
  assert.equal(gown.node("#detail").open, true);
});

test("Colombia's explicit chronology is available before it has any records", () => {
  const withoutColombia = `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "哥伦比亚") catalog.splice(index, 1);
    }
  `;
  const atlas = load("?view=time&country=哥伦比亚", withoutColombia);
  assert.equal(atlas.node("#heading").textContent, "哥伦比亚服饰时间线");
  assert.equal(atlas.node("#colombia-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "前殖民时期", "殖民时期", "独立与共和国建立", "十九世纪共和国",
    "二十世纪前半叶", "暴力时期与民族阵线", "当代哥伦比亚",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Colombia's populated timeline supports all seven periods, six regions and direct detail links", () => {
  const atlas = load("?view=time&country=哥伦比亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.colombiaPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => colombiaRegionsOrder.includes(item.colombiaRegion)
    && historicalStageRange("哥伦比亚", item.colombiaPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/co-orinoco-1972-joropo-floral-skirt.webp");
  for (const region of ["安第斯地区", "加勒比地区", "太平洋地区", "奥里诺科地区", "亚马孙地区", "岛屿地区"]) {
    atlas.node("#colombia-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.colombiaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("colombiaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const child = load("?view=time&country=哥伦比亚&colombiaRegion=安第斯地区&period=当代哥伦比亚&who=儿童#co-silvia-2005-wedding-child-blue-shawl");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#colombia-region").value, "安第斯地区");
  assert.equal(child.node("#period-jump").value, "当代哥伦比亚");
  child.evaluate('setCountry("波兰")');
  assert.equal(child.node("#colombia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("colombiaRegion"), false);
});

test("Vietnam's seven historical stages remain navigable when the catalog is empty", () => {
  const atlas = load("?view=time&country=越南", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "越南") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "越南服饰时间线");
  assert.equal(atlas.node("#vietnam-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与早期诸国", "自主王朝与区域诸国", "莫黎对峙与郑阮分治",
    "西山与阮朝前期", "殖民扩张与阮朝末期", "独立、战争与分治", "统一与革新",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Vietnam's records support the complete timeline and region, period and age filters", () => {
  const atlas = load("?view=time&country=越南");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.vietnamPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => vietnamRegionsOrder.includes(item.vietnamRegion)
    && historicalStageRange("越南", item.vietnamPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/vn-hue-c1920-guimet-long-bao.webp");
  for (const region of ["北部", "中部沿海", "西原", "南部"]) {
    atlas.node("#vietnam-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.vietnamRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("vietnamRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const skirt = load("?view=time&country=越南&vietnamRegion=北部&period=独立、战争与分治&who=青少年#vn-hmong-1964-ma-thi-mai-pleated-skirt");
  assert.equal(skirt.node("#detail").open, true);
  assert.equal(skirt.node("#vietnam-region").value, "北部");
  assert.equal(skirt.node("#period-jump").value, "独立、战争与分治");
  skirt.evaluate('setCountry("哥伦比亚")');
  assert.equal(skirt.node("#vietnam-region-filter").hidden, true);
  assert.equal(skirt.writtenUrl().searchParams.has("vietnamRegion"), false);
});

test("Thailand's eight timeline stages are listed even before record coverage", () => {
  const atlas = load("?view=time&country=泰国", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "泰国") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "泰国服饰时间线");
  assert.equal(atlas.node("#thailand-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与早期诸国", "素可泰与兰纳", "阿瑜陀耶与地区王国", "吞武里时期",
    "曼谷王朝前期", "改革与近代暹罗", "立宪、战争与战后", "当代泰国",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Thailand's catalog fills eight stages and supports region, period and population filtering", () => {
  const atlas = load("?view=time&country=泰国");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.thailandPeriod)).size, 8);
  assert(atlas.evaluate(`getItems().every(item => thailandRegionsOrder.includes(item.thailandRegion)
    && historicalStageRange("泰国", item.thailandPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/th-ayutthaya-1686-kosa-pan-lomphok.webp");
  for (const region of ["北部", "东北部", "中部", "东部", "西部", "南部"]) {
    atlas.node("#thailand-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.thailandRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("thailandRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=泰国&thailandRegion=北部&period=当代泰国&who=年长者#th-chiang-mai-2018-tai-yong-weaver-headwrap");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#thailand-region").value, "北部");
  assert.equal(elder.node("#period-jump").value, "当代泰国");
  elder.evaluate('setCountry("越南")');
  assert.equal(elder.node("#thailand-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("thailandRegion"), false);
});

test("Romania shows eight historical stages even with no catalog records", () => {
  const atlas = load("?view=time&country=罗马尼亚", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "罗马尼亚") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "罗马尼亚服饰时间线");
  assert.equal(atlas.node("#romania-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前、达契亚与罗马", "迁徙时代与早期中世纪", "中世纪诸公国", "近世诸公国",
    "联合公国与罗马尼亚王国", "大罗马尼亚、战间与二战", "社会主义时期", "当代罗马尼亚",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Romania's catalog covers the chronology and combines its regional and age filters", () => {
  const atlas = load("?view=time&country=罗马尼亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.romaniaPeriod)).size, 8);
  assert(atlas.evaluate(`getItems().every(item => romaniaRegionsOrder.includes(item.romaniaRegion)
    && historicalStageRange("罗马尼亚", item.romaniaPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ro-horezu-c1700-marica-gold-caftan.webp");
  for (const region of ["特兰西瓦尼亚及西北部", "摩尔达维亚与布科维纳", "蒙特尼亚", "奥尔特尼亚", "多布罗加", "巴纳特"]) {
    atlas.node("#romania-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.romaniaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("romaniaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const child = load("?view=time&country=罗马尼亚&romaniaRegion=蒙特尼亚&period=社会主义时期&who=儿童#ro-bucharest-1975-pioneer-scarf");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#romania-region").value, "蒙特尼亚");
  assert.equal(child.node("#period-jump").value, "社会主义时期");
  child.evaluate('setCountry("泰国")');
  assert.equal(child.node("#romania-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("romaniaRegion"), false);
});

test("Switzerland's chronology is listed even without catalog entries", () => {
  const empty = load("?view=time&country=瑞士", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "瑞士") catalog.splice(index, 1);
    }
  `);
  assert.equal(empty.node("#heading").textContent, "瑞士服饰时间线");
  assert.equal(empty.node("#swiss-region-filter").hidden, true);
  const stops = empty.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前、凯尔特与罗马", "中世纪与早期诸领地", "旧邦联与地方诸政权", "共和国、调停与复辟",
    "联邦国家与工业化", "两次世界大战之间及战时", "战后与社会转型", "当代瑞士",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Switzerland has all eight periods and seven regions, with age and detail links", () => {
  const atlas = load("?view=time&country=瑞士");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.swissPeriod)).size, 8);
  assert(atlas.evaluate(`getItems().every(item => swissRegionsOrder.includes(item.swissRegion)
    && historicalStageRange("瑞士", item.swissPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ch-schwyz-c1905-jungferntracht.webp");
  for (const region of ["日内瓦湖区", "米特兰", "西北部", "苏黎世", "东部", "中部", "提契诺"]) {
    atlas.node("#swiss-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.swissRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("swissRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const student = load("?view=time&country=瑞士&swissRegion=苏黎世&period=战后与社会转型&who=青少年#ch-uster-1951-schoolgirl-ring-print-dress");
  assert.equal(student.node("#detail").open, true);
  assert.equal(student.node("#swiss-region").value, "苏黎世");
  assert.equal(student.node("#period-jump").value, "战后与社会转型");
  student.evaluate('setCountry("罗马尼亚")');
  assert.equal(student.node("#swiss-region-filter").hidden, true);
  assert.equal(student.writtenUrl().searchParams.has("swissRegion"), false);
});

test("Croatia shows its seven historical periods when the catalog has no records", () => {
  const atlas = load("?view=time&country=克罗地亚", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "克罗地亚") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "克罗地亚服饰时间线");
  assert.equal(atlas.node("#croatia-region-filter").hidden, true);
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(periods.map(stop => stop.dataset.period), [
    "史前与古典时代", "中世纪王国与诸领地", "哈布斯堡、威尼斯与拉古萨",
    "帝国重组与近代民族运动", "王国、两次大战之间及战时", "社会主义南斯拉夫时期", "独立与当代",
  ]);
  assert(periods.every(stop => stop.disabled));
});

test("Croatia combines its periods, regions and age groups with direct links", () => {
  const atlas = load("?view=time&country=克罗地亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.croatiaPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => croatiaRegionsOrder.includes(item.croatiaRegion)
    && historicalStageRange("克罗地亚", item.croatiaPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/hr-konavle-19c-festive-hondelj.webp");
  for (const region of ["亚得里亚海北部", "达尔马提亚", "中部与西北部", "斯拉沃尼亚与巴拉尼亚", "利卡与山区"]) {
    atlas.node("#croatia-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.croatiaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("croatiaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const teen = load("?view=time&country=克罗地亚&croatiaRegion=中部与西北部&period=帝国重组与近代民族运动&who=青少年#hr-zagreb-1912-schoolgirl-geometric-yoke");
  assert.equal(teen.node("#detail").open, true);
  assert.equal(teen.node("#croatia-region").value, "中部与西北部");
  assert.equal(teen.node("#period-jump").value, "帝国重组与近代民族运动");
  assert(teen.evaluate(`getItems().every(item => item.group.includes("青少年"))`));
  teen.evaluate('setCountry("瑞士")');
  assert.equal(teen.node("#croatia-region-filter").hidden, true);
  assert.equal(teen.writtenUrl().searchParams.has("croatiaRegion"), false);
});

test("Ireland lists seven periods with an empty catalog", () => {
  const atlas = load("?view=time&country=爱尔兰", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "爱尔兰") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "爱尔兰服饰时间线");
  assert.equal(atlas.node("#ireland-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与铁器时代", "早期基督教与维京时代", "盎格鲁-诺曼与中世纪诸领",
    "都铎征服、移民殖垦与王国", "联合王国与独立运动", "自由邦、共和国与社会转型", "欧洲一体化与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Ireland supports its four regions, periods, age groups and direct details", () => {
  const atlas = load("?view=time&country=爱尔兰");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.irelandPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => irelandRegionsOrder.includes(item.irelandRegion)
    && historicalStageRange("爱尔兰", item.irelandPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ie-galway-c1904-mrs-heany-plaid-shawl.webp");
  for (const region of ["伦斯特", "芒斯特", "康诺特", "阿尔斯特南部"]) {
    atlas.node("#ireland-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.irelandRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("irelandRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const teen = load("?view=time&country=爱尔兰&irelandRegion=芒斯特&period=欧洲一体化与当代&who=青少年#ie-cork-1991-dave-lordan-teen-casualwear");
  assert.equal(teen.node("#detail").open, true);
  assert.equal(teen.node("#ireland-region").value, "芒斯特");
  assert.equal(teen.node("#period-jump").value, "欧洲一体化与当代");
  teen.evaluate('setCountry("克罗地亚")');
  assert.equal(teen.node("#ireland-region-filter").hidden, true);
  assert.equal(teen.writtenUrl().searchParams.has("irelandRegion"), false);
});

test("Iceland lists all seven periods even with no records", () => {
  const atlas = load("?view=time&country=冰岛", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "冰岛") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "冰岛服饰时间线");
  assert.equal(atlas.node("#iceland-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "定居与自由邦", "挪威王权与中世纪晚期", "宗教改革与丹麦统治", "民族复兴与自治诉求",
    "宪政与自治", "主权王国", "共和国与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Iceland combines region, period, age and direct detail links", () => {
  const atlas = load("?view=time&country=冰岛");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.icelandPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => icelandRegionsOrder.includes(item.icelandRegion)
    && historicalStageRange("冰岛", item.icelandPeriod))`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/is-hegranes-1860-sigurlaug-skautbuningur.webp");
  for (const region of ["首都区与西南部", "西部", "西峡湾", "北部", "东部", "南部"]) {
    atlas.node("#iceland-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.icelandRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("icelandRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const teen = load("?view=time&country=冰岛&icelandRegion=首都区与西南部&period=主权王国&who=青少年#is-laxness-c1919-rounded-collar-and-bow");
  assert.equal(teen.node("#detail").open, true);
  assert.equal(teen.node("#iceland-region").value, "首都区与西南部");
  assert.equal(teen.node("#period-jump").value, "主权王国");
  teen.evaluate('setCountry("爱尔兰")');
  assert.equal(teen.node("#iceland-region-filter").hidden, true);
  assert.equal(teen.writtenUrl().searchParams.has("icelandRegion"), false);
});

test("The Philippines lists its seven stages even without catalog entries", () => {
  const atlas = load("?view=time&country=菲律宾", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "菲律宾") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "菲律宾服饰时间线");
  assert.equal(atlas.node("#philippines-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "殖民前诸社群与海上贸易", "西班牙殖民前中期", "西班牙殖民后期", "革命、美国统治与自治邦",
    "战时占领与独立过渡", "共和国与战后社会", "民主转型与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("The Philippines combines its regional, historical and age filters with direct details", () => {
  const atlas = load("?view=time&country=菲律宾");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.philippinesPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => philippinesRegionsOrder.includes(item.philippinesRegion)
    && historicalStageRange("菲律宾", item.philippinesPeriod)
    && item.region === "东亚与东南亚")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ph-1956-edith-nakpil-rabat-salvacion-lim-terno.webp");
  for (const region of ["吕宋北部与科迪勒拉", "吕宋中南部", "大马尼拉", "维萨亚斯", "棉兰老与苏禄", "民马罗巴"]) {
    atlas.node("#philippines-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.philippinesRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("philippinesRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=菲律宾&philippinesRegion=吕宋北部与科迪勒拉&period=民主转型与当代&who=年长者#ph-buscalan-2023-whang-od-cover-bead-necklaces");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#philippines-region").value, "吕宋北部与科迪勒拉");
  assert.equal(elder.node("#period-jump").value, "民主转型与当代");
  assert(elder.evaluate(`getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("冰岛")');
  assert.equal(elder.node("#philippines-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("philippinesRegion"), false);
});

test("Ukraine lists its seven stages even without catalog entries", () => {
  const atlas = load("?view=time&country=乌克兰", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "乌克兰") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "乌克兰服饰时间线");
  assert.equal(atlas.node("#ukraine-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与古典时代", "罗斯诸公国", "立陶宛、波兰与克里米亚汗国", "哥萨克国家与诸政权",
    "帝国统治与民族复兴", "革命、战间与苏维埃时期", "独立与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Ukraine combines its regions, chronology and ages with direct details", () => {
  const atlas = load("?view=time&country=乌克兰");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.ukrainePeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => ukraineRegionsOrder.includes(item.ukraineRegion)
    && historicalStageRange("乌克兰", item.ukrainePeriod) && item.region === "欧洲")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ua-kyiv-1884-lesya-ukrainka-floral-wreath-and-beads.webp");
  for (const region of ["基辅与第聂伯河中游", "西部与喀尔巴阡", "北部与波利西亚", "东部与斯洛博达", "南部与黑海沿岸", "克里米亚"]) {
    atlas.node("#ukraine-region").onchange({target: {value: region}});
    const records = atlas.evaluate("getItems()");
    assert(records.length > 0, region);
    assert(records.every(item => item.ukraineRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("ukraineRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=乌克兰&ukraineRegion=克里米亚&period=革命、战间与苏维埃时期&who=年长者#ua-crimea-1924-25-tatar-elder-fez-and-scarf");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#ukraine-region").value, "克里米亚");
  assert.equal(elder.node("#period-jump").value, "革命、战间与苏维埃时期");
  assert(elder.evaluate(`getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("菲律宾")');
  assert.equal(elder.node("#ukraine-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("ukraineRegion"), false);
});

test("Georgia lists seven historical stages before catalog entries are available", () => {
  const atlas = load("?view=time&country=格鲁吉亚", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "格鲁吉亚") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "格鲁吉亚服饰时间线");
  assert.equal(atlas.node("#georgia-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前、科尔基斯与伊比利亚", "基督教王国与统一时代", "王国分立与帝国之间",
    "帝俄统治与民族复兴", "民主共和国与苏维埃初期", "战后苏维埃时期", "独立与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Georgia combines its regions, chronology and ages with direct details", () => {
  const atlas = load("?view=time&country=格鲁吉亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.georgiaPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => georgiaRegionsOrder.includes(item.georgiaRegion)
    && historicalStageRange("格鲁吉亚", item.georgiaPeriod) && item.region === "南亚、西亚与高加索")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/ge-alpana-1912-akaki-and-gogutsa.webp");
  for (const region of ["第比利斯与卡尔特利", "卡赫季", "中西部与黑海沿岸", "大高加索山地", "南部与梅斯赫季"]) {
    atlas.node("#georgia-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.georgiaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("georgiaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=格鲁吉亚&georgiaRegion=中西部与黑海沿岸&period=帝俄统治与民族复兴&who=年长者#ge-alpana-1912-akaki-and-gogutsa");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#georgia-region").value, "中西部与黑海沿岸");
  assert.equal(elder.node("#period-jump").value, "帝俄统治与民族复兴");
  assert(elder.evaluate(`getItems().some(item => item.id === "ge-alpana-1912-akaki-and-gogutsa")
    && getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("乌克兰")');
  assert.equal(elder.node("#georgia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("georgiaRegion"), false);
});

test("Georgia combines its infant filter with region, period and a direct detail", () => {
  const params = new URLSearchParams({ view: "time", country: "格鲁吉亚",
    georgiaRegion: "第比利斯与卡尔特利", period: "独立与当代", who: "婴幼儿" });
  const atlas = load("?" + params + "#ge-tbilisi-2016-infant-denim-overalls");
  assert.equal(atlas.node("#detail").open, true);
  const entries = atlas.evaluate("getItems()");
  assert(entries.some(item => item.id === "ge-tbilisi-2016-infant-denim-overalls"
    && item.imageReview?.status === "verified"));
  assert(entries.every(item => item.group.includes("婴幼儿")
    && item.georgiaRegion === "第比利斯与卡尔特利" && item.georgiaPeriod === "独立与当代"));
});

test("Bulgaria lists its seven historical stages before catalog entries are available", () => {
  const atlas = load("?view=time&country=保加利亚", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "保加利亚") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "保加利亚服饰时间线");
  assert.equal(atlas.node("#bulgaria-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与色雷斯", "罗马与早期拜占庭", "保加利亚帝国与中世纪诸政权", "奥斯曼统治与民族复兴",
    "公国、王国与两次大战", "人民共和国时期", "民主转型与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Bulgaria combines region, period and age filtering with exact deep links", () => {
  const atlas = load("?view=time&country=保加利亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.bulgariaPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => bulgariaRegionsOrder.includes(item.bulgariaRegion)
    && historicalStageRange("保加利亚", item.bulgariaPeriod) && item.region === "欧洲")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/bg-boyana-1259-desislava-brocade.webp");
  for (const region of ["索菲亚与西部", "多瑙河平原与巴尔干山脉", "色雷斯平原与中南部", "罗多彼山与西南山地", "黑海沿岸与多布罗加", "地点未详"]) {
    atlas.node("#bulgaria-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.bulgariaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("bulgariaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const child = load("?view=time&country=保加利亚&bulgariaRegion=色雷斯平原与中南部&period=公国、王国与两次大战&who=儿童#bg-yambol-c1930-anzhel-purim-paper-hat");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#bulgaria-region").value, "色雷斯平原与中南部");
  assert.equal(child.node("#period-jump").value, "公国、王国与两次大战");
  assert(child.evaluate(`getItems().some(item => item.id === "bg-yambol-c1930-anzhel-purim-paper-hat")
    && getItems().every(item => item.group.includes("儿童"))`));
  child.evaluate('setCountry("格鲁吉亚")');
  assert.equal(child.node("#bulgaria-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("bulgariaRegion"), false);
});

test("Mongolia lists seven historical stages even without clothing records", () => {
  const atlas = load("?view=time&country=蒙古国", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "蒙古国") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "蒙古国服饰时间线");
  assert.equal(atlas.node("#mongolia-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与早期草原诸政权", "蒙古帝国与元代", "北元与诸部并立", "清代蒙古",
    "博克多汗国与政权转型", "蒙古人民共和国", "民主转型与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Mongolia combines six regions and age groups and preserves its existing robe deep link", () => {
  const atlas = load("?view=time&country=蒙古国");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.mongoliaPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => mongoliaRegionsOrder.includes(item.mongoliaRegion)
    && historicalStageRange("蒙古国", item.mongoliaPeriod) && item.region === "东亚")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/pre-mongolia-nartiin-khad-gold-robe.webp");
  for (const region of ["乌兰巴托与中部", "北部与库苏古尔", "东部草原", "南部戈壁", "西部与阿尔泰", "杭爱山与中西部"]) {
    atlas.node("#mongolia-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.mongoliaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("mongoliaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=蒙古国&mongoliaRegion=南部戈壁&period=蒙古帝国与元代&who=年长者#pre-mongolia-nartiin-khad-gold-robe");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#mongolia-region").value, "南部戈壁");
  assert.equal(elder.node("#period-jump").value, "蒙古帝国与元代");
  assert(elder.evaluate(`getItems().some(item => item.id === "pre-mongolia-nartiin-khad-gold-robe")
    && getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("保加利亚")');
  assert.equal(elder.node("#mongolia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("mongoliaRegion"), false);
});

test("Uzbekistan lists its seven stages before catalog records are available", () => {
  const atlas = load("?view=time&country=乌兹别克斯坦", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "乌兹别克斯坦") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "乌兹别克斯坦服饰时间线");
  assert.equal(atlas.node("#uzbekistan-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前、古代绿洲与贵霜", "粟特绿洲与突厥诸政权", "伊斯兰王朝与蒙古诸政权",
    "帖木儿王朝与河中诸汗国", "帝俄扩张、地方汗国与政权转型", "苏维埃时期", "独立与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Uzbekistan combines period, region and age filters with a direct link to a record", () => {
  const atlas = load("?view=time&country=乌兹别克斯坦");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.uzbekistanPeriod)).size, 7);
  assert(atlas.evaluate(`getItems().every(item => uzbekistanRegionsOrder.includes(item.uzbekistanRegion)
    && historicalStageRange("乌兹别克斯坦", item.uzbekistanPeriod) && item.region === "亚洲")`));
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/uz-samarkand-c1910-elder-winter-coat.webp");
  for (const region of [
    "塔什干与东北部", "费尔干纳盆地", "撒马尔罕与中部", "布哈拉与泽拉夫尚河下游",
    "花剌子模、卡拉卡尔帕克与咸海", "南部与苏尔汉河流域",
  ]) {
    atlas.node("#uzbekistan-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.uzbekistanRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("uzbekistanRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const elder = load("?view=time&country=乌兹别克斯坦&uzbekistanRegion=撒马尔罕与中部&period=帝俄扩张、地方汗国与政权转型&who=年长者#uz-samarkand-c1910-elder-winter-coat");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#uzbekistan-region").value, "撒马尔罕与中部");
  assert.equal(elder.node("#period-jump").value, "帝俄扩张、地方汗国与政权转型");
  assert(elder.evaluate(`getItems().some(item => item.id === "uz-samarkand-c1910-elder-winter-coat")
    && getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("蒙古国")');
  assert.equal(elder.node("#uzbekistan-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("uzbekistanRegion"), false);
});

test("Armenia lists historical stages independently from its clothing records", () => {
  const atlas = load("?view=time&country=亚美尼亚", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "亚美尼亚") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "亚美尼亚服饰时间线");
  assert.equal(atlas.node("#armenia-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与青铜时代", "乌拉尔图与古典诸王国", "基督教化与中世纪诸王国", "近世诸帝国",
    "俄罗斯帝国时期", "第一共和国与苏维埃时期", "独立与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Armenia links its six regions, periods and ages and keeps the Areni shoe detail URL", () => {
  const atlas = load("?view=time&country=亚美尼亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/am-gyumri-1897-chained-forehead-ornament.webp");
  assert.equal(new Set(records.map(item => item.armeniaPeriod)).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert(atlas.evaluate(`getItems().every(item => armeniaRegionsOrder.includes(item.armeniaRegion)
    && historicalStageRange("亚美尼亚", item.armeniaPeriod))`));
  for (const region of [
    "埃里温与阿拉拉特平原", "希拉克与西北部", "洛里与塔武什北部山地", "塞凡湖与东部",
    "瓦约茨佐尔与休尼克南部", "阿拉加措特与科泰克中部",
  ]) {
    atlas.node("#armenia-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.armeniaRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("armeniaRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const prehistoric = load("?view=time&country=亚美尼亚&armeniaRegion=瓦约茨佐尔与休尼克南部&period=史前与青铜时代#bce-west-1");
  assert.equal(prehistoric.node("#detail").open, true);
  assert.equal(prehistoric.node("#period-jump").value, "史前与青铜时代");
  assert(prehistoric.evaluate('getItems().some(item => item.id === "bce-west-1")'));
  assert.equal(load("#bce-west-1").node("#detail").open, true);

  const elder = load("?view=time&country=亚美尼亚&armeniaRegion=塞凡湖与东部&period=独立与当代&who=年长者#am-sevanavank-2014-older-musician");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#armenia-region").value, "塞凡湖与东部");
  assert(elder.evaluate(`getItems().some(item => item.id === "am-sevanavank-2014-older-musician")
    && getItems().every(item => item.group.includes("年长者"))`));
  elder.evaluate('setCountry("乌兹别克斯坦")');
  assert.equal(elder.node("#armenia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("armeniaRegion"), false);
});

test("Chile shows eight historical stages before clothing records arrive", () => {
  const atlas = load("?view=time&country=智利", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "智利") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "智利服饰时间线");
  assert.equal(atlas.node("#chile-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "史前与早期定居", "安第斯区域文化与印加扩张", "西班牙殖民与边疆", "独立与早期共和国",
    "领土变迁与共和国转型", "大众社会与工业化", "军事统治时期", "民主转型与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Chile combines seven regions, historical stages and ages and links to island records", () => {
  const atlas = load("?view=time&country=智利");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.chilePeriod)).size, 8);
  assert.equal(atlas.node("#period-rail").children[0].children[0].src,
    "assets/worn/cl-valdivia-c1870-mapuche-woman-wrapped-mantle.webp");
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert(atlas.evaluate(`getItems().every(item => chileRegionsOrder.includes(item.chileRegion)
    && item.region === "南美洲" && historicalStageRange("智利", item.chilePeriod))`));
  for (const region of [
    "大北部与阿塔卡马沙漠", "小北部与半干旱谷地", "中部与中央谷地", "南部与湖区",
    "巴塔哥尼亚与火地岛", "拉帕努伊", "胡安费尔南德斯群岛",
  ]) {
    atlas.node("#chile-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.chileRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("chileRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const boy = load("?view=time&country=智利&chileRegion=胡安费尔南德斯群岛&period=领土变迁与共和国转型&who=儿童#cl-juan-fernandez-1914-boy-striped-suit");
  assert.equal(boy.node("#detail").open, true);
  assert.equal(boy.node("#chile-region").value, "胡安费尔南德斯群岛");
  assert.equal(boy.node("#period-jump").value, "领土变迁与共和国转型");
  assert(boy.evaluate(`getItems().some(item => item.id === "cl-juan-fernandez-1914-boy-striped-suit")
    && getItems().every(item => item.group.includes("儿童"))`));
  boy.evaluate('setCountry("亚美尼亚")');
  assert.equal(boy.node("#chile-region-filter").hidden, true);
  assert.equal(boy.writtenUrl().searchParams.has("chileRegion"), false);
});

test("Chile indexes one MChAP 2737 record and preserves its legacy BCE detail link", () => {
  const atlas = load("?view=time&country=智利&chileRegion=大北部与阿塔卡马沙漠&period=史前与早期定居#bce-america-2");
  assert.equal(atlas.node("#detail").open, true);
  const pieces = atlas.evaluate('catalog.filter(item => [item.evidenceType, item.short, item.background].some(text => text?.includes("2737")) || item.id === "cl-chinchorro-c3500bce-camelid-cord-skirt")');
  assert.deepEqual(Array.from(pieces, item => item.id), ["bce-america-2"]);
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-america-2")'));
  assert.equal(load("?view=time&section=公元前证据#bce-america-2").node("#detail").open, true);
});

test("Nepal lists its seven historical stages before records are added", () => {
  const atlas = load("?view=time&country=尼泊尔", `
    for (let index = catalog.length - 1; index >= 0; index--) {
      if (catalog[index].country === "尼泊尔") catalog.splice(index, 1);
    }
  `);
  assert.equal(atlas.node("#heading").textContent, "尼泊尔服饰时间线");
  assert.equal(atlas.node("#nepal-region-filter").hidden, true);
  const stops = atlas.node("#period-rail").children.slice(1);
  assert.deepEqual(stops.map(stop => stop.dataset.period), [
    "古代诸政权与李查维时期", "马拉王朝与地方诸国", "沙阿王朝扩张与早期统治", "拉纳家族执政时期",
    "王政恢复与潘查亚特时期", "多党制王国与政治转型", "联邦共和国与当代",
  ]);
  assert(stops.every(stop => stop.disabled));
});

test("Nepal links historical stages, region and age filters to catalog details", () => {
  const atlas = load("?view=time&country=尼泊尔");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.nepalPeriod)).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert(atlas.evaluate(`getItems().every(item => nepalRegionsOrder.includes(item.nepalRegion)
    && item.region === "南亚、西亚与高加索" && historicalStageRange("尼泊尔", item.nepalPeriod))`));
  for (const region of [
    "加德满都谷地", "东部山地与喜马拉雅", "中部山地与喜马拉雅", "西部与远西部山地",
    "特莱东部与中部平原", "特莱西部平原",
  ]) {
    atlas.node("#nepal-region").onchange({target: {value: region}});
    const filtered = atlas.evaluate("getItems()");
    assert(filtered.length > 0, region);
    assert(filtered.every(item => item.nepalRegion === region));
    assert.equal(atlas.writtenUrl().searchParams.get("nepalRegion"), region);
  }
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const elder = records.find(item => item.group.includes("年长者"));
  const filters = new URLSearchParams({
    view: "time", country: "尼泊尔", nepalRegion: elder.nepalRegion, period: elder.nepalPeriod, who: "年长者",
  });
  const link = load(`?${filters}#${elder.id}`);
  assert.equal(link.node("#detail").open, true);
  assert.equal(link.node("#nepal-region").value, elder.nepalRegion);
  assert.equal(link.node("#period-jump").value, elder.nepalPeriod);
  const filtered = link.evaluate("getItems()");
  assert(filtered.some(item => item.id === elder.id));
  assert(filtered.every(item => item.nepalRegion === elder.nepalRegion
    && item.nepalPeriod === elder.nepalPeriod && item.group.includes("年长者")));
  link.evaluate('setCountry("智利")');
  assert.equal(link.node("#nepal-region-filter").hidden, true);
  assert.equal(link.writtenUrl().searchParams.has("nepalRegion"), false);
});

test("Ethiopia links its chronology, eight surveyed regions and legacy jewelry record", () => {
  const atlas = load("?view=time&country=埃塞俄比亚");
  assert.equal(atlas.node("#heading").textContent, "埃塞俄比亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert(stages.every(stop => !stop.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.ethiopiaRegion)).size, 9);
  assert(records.every(item => item.ethiopiaRegion && item.ethiopiaPeriod));
  for (const group of ["女性", "男性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const filters = new URLSearchParams({
    view: "time", country: "埃塞俄比亚", ethiopiaRegion: "西部与西南部",
    period: "意大利占领与帝制恢复", who: "年长者",
  });
  const elder = load(`?${filters}#ethiopia-dizi-dami-kyaz`);
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#ethiopia-region").value, "西部与西南部");
  assert.deepEqual(Array.from(elder.evaluate("getItems()"), item => item.id), ["ethiopia-dizi-dami-kyaz"]);
  elder.evaluate('setCountry("尼泊尔")');
  assert.equal(elder.node("#ethiopia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("ethiopiaRegion"), false);

  assert.equal(load("?view=time&country=埃塞俄比亚&period=贡德尔时期与诸侯时代#pre-africa-6")
    .node("#detail").open, true);
});

test("Morocco retains its complete chronology and combines region, period and population filters", () => {
  const atlas = load("?view=time&country=摩洛哥");
  assert.equal(atlas.node("#heading").textContent, "摩洛哥服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert.deepEqual(stages.filter(stop => stop.disabled).map(stop => stop.dataset.period), ["穆拉比特与穆瓦希德时期"]);
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.moroccoRegion)).size, 8);
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const filters = new URLSearchParams({
    view: "time", country: "摩洛哥", moroccoRegion: "费斯、梅克内斯与中阿特拉斯",
    period: "独立后与当代", who: "年长者",
  });
  const link = load(`?${filters}#mo-tounfite-2010-elder`);
  assert.equal(link.node("#detail").open, true);
  assert.equal(link.node("#morocco-region").value, filters.get("moroccoRegion"));
  assert.deepEqual(Array.from(link.evaluate("getItems()"), item => item.id), ["mo-tounfite-2010-elder"]);

  link.evaluate('setCountry("埃塞俄比亚")');
  assert.equal(link.node("#morocco-region-filter").hidden, true);
  assert.equal(link.writtenUrl().searchParams.has("moroccoRegion"), false);
});

test("Ghana connects seven periods and seven regional groups to population and detail filters", () => {
  const atlas = load("?view=time&country=加纳");
  assert.equal(atlas.node("#heading").textContent, "加纳服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stop => !stop.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.ghanaRegion)).size, 8);
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const filters = new URLSearchParams({
    view: "time", country: "加纳", ghanaRegion: "沃尔特地区",
    period: "阿散蒂兴起与沿海诸邦", who: "儿童",
  });
  const child = load(`?${filters}#gh-ewe-child-1860s`);
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#ghana-region").value, filters.get("ghanaRegion"));
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["gh-ewe-child-1860s"]);
  child.evaluate('setCountry("摩洛哥")');
  assert.equal(child.node("#ghana-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("ghanaRegion"), false);
});

test("Guatemala connects all eight periods and regional and age filters to sourced records", () => {
  const atlas = load("?view=time&country=危地马拉");
  assert.equal(atlas.node("#heading").textContent, "危地马拉服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert(stages.every(stop => !stop.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.guatemalaRegion)).size, 8);
  for (const group of ["女性", "男性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  const filters = new URLSearchParams({
    view: "time", country: "危地马拉", guatemalaRegion: "韦拉帕斯与北部山地",
    period: "自由改革与近代国家", who: "儿童",
  });
  const child = load(`?${filters}#gt-alta-verapaz-child-huipil`);
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#guatemala-region").value, filters.get("guatemalaRegion"));
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["gt-alta-verapaz-child-huipil"]);
  child.evaluate('setCountry("加纳")');
  assert.equal(child.node("#guatemala-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("guatemalaRegion"), false);
});

test("Tunisia exposes eight periods and the regional and population filters on detail links", () => {
  const atlas = load("?view=time&country=突尼斯");
  assert.equal(atlas.node("#heading").textContent, "突尼斯服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.tunisiaRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "突尼斯", tunisiaRegion: "加贝斯、杰尔巴与东南",
    period: "独立与当代", who: "儿童",
  }) + "#tn-gabes-medenine-1965-girl");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#tunisia-region").value, "加贝斯、杰尔巴与东南");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["tn-gabes-medenine-1965-girl"]);
  child.evaluate('setCountry("危地马拉")');
  assert.equal(child.node("#tunisia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("tunisiaRegion"), false);
});

test("Sri Lanka shows seven periods and combines region, age and detail filters", () => {
  const atlas = load("?view=time&country=斯里兰卡");
  assert.equal(atlas.node("#heading").textContent, "斯里兰卡服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.sriLankaRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "斯里兰卡", sriLankaRegion: "西部与西北海岸",
    period: "英属锡兰时期", who: "儿童",
  }) + "#lk-colombo-tamil-child");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#sri-lanka-region").value, "西部与西北海岸");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["lk-colombo-tamil-child"]);
  child.evaluate('setCountry("突尼斯")');
  assert.equal(child.node("#sri-lanka-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("sriLankaRegion"), false);
});

test("Senegal combines six periods with regional, age and detail filters", () => {
  const atlas = load("?view=time&country=塞内加尔");
  assert.equal(atlas.node("#heading").textContent, "塞内加尔服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 6);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.senegalRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "塞内加尔", senegalRegion: "达喀尔、佛得角半岛与戈雷岛",
    period: "法属西非时期", who: "儿童",
  }) + "#sn-dakar-fortier-boys");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#senegal-region").value, "达喀尔、佛得角半岛与戈雷岛");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["sn-dakar-fortier-boys"]);
  child.evaluate('setCountry("斯里兰卡")');
  assert.equal(child.node("#senegal-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("senegalRegion"), false);
});

test("Mali keeps the Tellem link and combines new period, regional and population controls", () => {
  const atlas = load("?view=time&country=马里");
  assert.equal(atlas.node("#heading").textContent, "马里服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.maliRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "马里", maliRegion: "廷巴克图与北部", period: "法国殖民时期", who: "儿童",
  }) + "#ml-timbuktu-girl-1906");
  assert.equal(child.node("#detail").open, true);
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["ml-timbuktu-girl-1906"]);
  child.evaluate('setCountry("塞内加尔")');
  assert.equal(child.node("#mali-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("maliRegion"), false);

  const legacy = load("?view=time&country=马里#pre-africa-3");
  assert.equal(legacy.node("#detail").open, true);
  assert.equal(legacy.evaluate('historicalItems.find(item => item.id === "pre-africa-3").maliPeriod'), "早期城镇与瓦加杜");
});

test("Laos combines six periods and regional filters with children's detail links", () => {
  const atlas = load("?view=time&country=老挝");
  assert.equal(atlas.node("#heading").textContent, "老挝服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 6);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.laosRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "老挝", laosRegion: "琅勃拉邦与湄公河上游", period: "法国保护国至独立", who: "儿童",
  }) + "#la-luang-prabang-children-1930");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#laos-region").value, "琅勃拉邦与湄公河上游");
  const childIds = Array.from(child.evaluate("getItems()"), item => item.id).sort();
  assert.deepEqual(childIds, ["la-luang-prabang-cap-child", "la-luang-prabang-children-1930"]);
  child.evaluate('setCountry("马里")');
  assert.equal(child.node("#laos-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("laosRegion"), false);
});

test("Algeria combines seven periods with regional and population filters", () => {
  const atlas = load("?view=time&country=阿尔及利亚");
  assert.equal(atlas.node("#heading").textContent, "阿尔及利亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.algeriaRegion)).size, 9);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "阿尔及利亚", algeriaRegion: "奥雷斯、比斯克拉与撒哈拉北缘", period: "法国征服与殖民统治", who: "儿童",
  }) + "#dz-touggourt-child");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#algeria-region").value, "奥雷斯、比斯克拉与撒哈拉北缘");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["dz-touggourt-child"]);
  child.evaluate('setCountry("老挝")');
  assert.equal(child.node("#algeria-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("algeriaRegion"), false);
});

test("Madagascar combines period, region and population with a carrier detail link", () => {
  const atlas = load("?view=time&country=马达加斯加");
  assert.equal(atlas.node("#heading").textContent, "马达加斯加服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 6);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.madagascarRegion)).size, 9);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }

  const carrier = load("?" + new URLSearchParams({
    view: "time", country: "马达加斯加", madagascarRegion: "东部沿海与森林地带",
    period: "梅里纳王国扩张与诸地政权", who: "儿童",
  }) + "#mg-east-betsimisaraka-carrier");
  assert.equal(carrier.node("#detail").open, true);
  assert.equal(carrier.node("#madagascar-region").value, "东部沿海与森林地带");
  assert.deepEqual(Array.from(carrier.evaluate("getItems()"), item => item.id), ["mg-east-betsimisaraka-carrier"]);
  carrier.evaluate('setCountry("阿尔及利亚")');
  assert.equal(carrier.node("#madagascar-region-filter").hidden, true);
  assert.equal(carrier.writtenUrl().searchParams.has("madagascarRegion"), false);
});

test("Bolivia exposes seven periods and combines highland region and children's detail", () => {
  const atlas = load("?view=time&country=玻利维亚");
  assert.equal(atlas.node("#heading").textContent, "玻利维亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.boliviaRegion)).size, 8);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "玻利维亚", boliviaRegion: "拉巴斯与的的喀喀湖",
    period: "共和国建立至全国革命前", who: "儿童",
  }) + "#bo-la-paz-child-sailor");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#bolivia-region").value, "拉巴斯与的的喀喀湖");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id).sort(),
    ["bo-la-paz-child-sailor", "bo-murillo-child-ruffled-cap"]);
  child.evaluate('setCountry("马达加斯加")');
  assert.equal(child.node("#bolivia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("boliviaRegion"), false);
});

test("Malaysia combines five periods, seven regions and documented age groups", () => {
  const atlas = load("?view=time&country=马来西亚");
  assert.equal(atlas.node("#heading").textContent, "马来西亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 5);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.malaysiaRegion)).size, 7);
  for (const population of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "马来西亚", malaysiaRegion: "沙巴",
    period: "英属据点、半岛诸邦与北婆罗洲政权", who: "儿童",
  }) + "#my-sabah-bajau-child");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#malaysia-region").value, "沙巴");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["my-sabah-bajau-child"]);
  child.evaluate('setCountry("玻利维亚")');
  assert.equal(child.node("#malaysia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("malaysiaRegion"), false);
});

test("Kenya retains six timeline stages and combines region and children's detail links", () => {
  const atlas = load("?view=time&country=肯尼亚");
  assert.equal(atlas.node("#heading").textContent, "肯尼亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 6);
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.kenyaRegion)).size, 6);
  for (const population of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(population)), population);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "肯尼亚", kenyaRegion: "西部与维多利亚湖",
    period: "独立与共和国时期", who: "儿童",
  }) + "#ke-budalangi-school-child");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#kenya-region").value, "西部与维多利亚湖");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["ke-budalangi-school-child"]);
  child.evaluate('setCountry("马来西亚")');
  assert.equal(child.node("#kenya-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("kenyaRegion"), false);
});

test("Estonia shows seven stages and combines island and children filters with detail links", () => {
  const atlas = load("?view=time&country=爱沙尼亚");
  assert.equal(atlas.node("#heading").textContent, "爱沙尼亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.estoniaRegion)).size, 6);
  assert(!items.some(item => item.estoniaRegion === "南部与塔尔图"));
  for (const role of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "爱沙尼亚", estoniaRegion: "西部沿海及岛屿", period: "共和国初期", who: "儿童",
  }) + "#ee-ruhnu-child");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#estonia-region").value, "西部沿海及岛屿");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["ee-ruhnu-child"]);
  child.evaluate('setCountry("肯尼亚")');
  assert.equal(child.node("#estonia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("estoniaRegion"), false);
});

test("Lithuania exposes all seven stages and combines its regional and children filters", () => {
  const atlas = load("?view=time&country=立陶宛");
  assert.equal(atlas.node("#heading").textContent, "立陶宛服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert.deepEqual(stages.filter(stage => stage.disabled).map(stage => stage.dataset.period).sort(), ["史前聚落与波罗的海诸社群"]);
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.lithuaniaRegion)).size, 7);
  for (const role of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }
  const child = load("?" + new URLSearchParams({
    view: "time", country: "立陶宛", lithuaniaRegion: "奥克什泰蒂亚与中北部",
    period: "共和国初期", who: "儿童",
  }) + "#lt-kedainiai-child-1930");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#lithuania-region").value, "奥克什泰蒂亚与中北部");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id).sort(),
    ["lt-kedainiai-boy-1930", "lt-kedainiai-child-1930"]);
  child.evaluate('setCountry("爱沙尼亚")');
  assert.equal(child.node("#lithuania-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("lithuaniaRegion"), false);
});

test("Latvia exposes all seven periods and preserves its region and youth deep links", () => {
  const atlas = load("?view=time&country=拉脱维亚");
  assert.equal(atlas.node("#heading").textContent, "拉脱维亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.latviaRegion)).size, 6);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "拉脱维亚", latviaRegion: "拉特加莱与东部",
    period: "俄罗斯帝国与民族复兴", who: "儿童",
  }) + "#lv-krustpils-girl-1866");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#latvia-region").value, "拉特加莱与东部");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["lv-krustpils-girl-1866"]);
  child.evaluate('setCountry("立陶宛")');
  assert.equal(child.node("#latvia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("latviaRegion"), false);
});

test("Slovakia exposes seven dress periods and supports regional age filters and deep links", () => {
  const atlas = load("?view=time&country=斯洛伐克");
  assert.equal(atlas.node("#heading").textContent, "斯洛伐克服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.slovakiaRegion)).size, 8);
  for (const role of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const elder = load("?" + new URLSearchParams({
    view: "time", country: "斯洛伐克", slovakiaRegion: "利普托夫与北部",
    period: "捷克斯洛伐克共和国初期", who: "年长者",
  }) + "#sk-orava-elder-1928");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#slovakia-region").value, "利普托夫与北部");
  assert.deepEqual(Array.from(elder.evaluate("getItems()"), item => item.id), ["sk-orava-elder-1928"]);
  elder.evaluate('setCountry("拉脱维亚")');
  assert.equal(elder.node("#slovakia-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("slovakiaRegion"), false);
});

test("Serbia combines its seven periods, regions and population filters", () => {
  const atlas = load("?view=time&country=塞尔维亚");
  assert.equal(atlas.node("#heading").textContent, "塞尔维亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.serbiaRegion)).size, 7);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "塞尔维亚", serbiaRegion: "东部山地与蒂莫克河谷",
    period: "南斯拉夫王国与战争", who: "儿童",
  }) + "#rs-pozarevac-sailor-1925");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#serbia-region").value, "东部山地与蒂莫克河谷");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id).sort(),
    ["rs-pozarevac-sailor-1925", "rs-pozarevac-shorts-1927"]);
  child.evaluate('setCountry("斯洛伐克")');
  assert.equal(child.node("#serbia-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("serbiaRegion"), false);
});

test("Bangladesh exposes seven periods and supports regional and age filters", () => {
  const atlas = load("?view=time&country=孟加拉国");
  assert.equal(atlas.node("#heading").textContent, "孟加拉国服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert.deepEqual(stages.filter(stage => stage.disabled).map(stage => stage.dataset.period).sort(), ["早期聚落与古代孟加拉", "莫卧儿与纳瓦布时期"]);
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.bangladeshRegion)).size, 7);
  for (const role of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "孟加拉国", bangladeshRegion: "锡尔赫特与东北湿地",
    period: "东印度公司与英属时期", who: "儿童",
  }) + "#bd-sylhet-koreshi-1926");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#bangladesh-region").value, "锡尔赫特与东北湿地");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["bd-sylhet-koreshi-1926"]);
  child.evaluate('setCountry("塞尔维亚")');
  assert.equal(child.node("#bangladesh-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("bangladeshRegion"), false);
});

test("Panama exposes seven periods and supports regional and age filters", () => {
  const atlas = load("?view=time&country=巴拿马");
  assert.equal(atlas.node("#heading").textContent, "巴拿马服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.panamaRegion)).size, 9);
  for (const role of ["男性", "女性", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "巴拿马", panamaRegion: "科隆与加勒比海岸",
    period: "共和国发展与运河主权运动", who: "儿童",
  }) + "#pa-colon-charlene-1957");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#panama-region").value, "科隆与加勒比海岸");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["pa-colon-charlene-1957"]);
  child.evaluate('setCountry("孟加拉国")');
  assert.equal(child.node("#panama-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("panamaRegion"), false);
});

test("Bhutan exposes five periods and combines region, population and detail links", () => {
  const atlas = load("?view=time&country=不丹");
  assert.equal(atlas.node("#heading").textContent, "不丹服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 5);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.bhutanRegion)).size, 8);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "不丹", bhutanRegion: "伦孜与东北部",
    period: "宪政时期与当代", who: "儿童",
  }) + "#bt-yangtse-school-2013");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#bhutan-region").value, "伦孜与东北部");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["bt-yangtse-school-2013"]);
  child.evaluate('setCountry("巴拿马")');
  assert.equal(child.node("#bhutan-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("bhutanRegion"), false);
});

test("Uruguay exposes seven periods and combines region, age and detail links", () => {
  const atlas = load("?view=time&country=乌拉圭");
  assert.equal(atlas.node("#heading").textContent, "乌拉圭服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.uruguayRegion)).size, 7);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  const child = load("?" + new URLSearchParams({
    view: "time", country: "乌拉圭", uruguayRegion: "中部内陆",
    period: "民主恢复以来", who: "儿童",
  }) + "#uy-durazno-drummer-2024");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#uruguay-region").value, "中部内陆");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["uy-durazno-drummer-2024"]);
  child.evaluate('setCountry("不丹")');
  assert.equal(child.node("#uruguay-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("uruguayRegion"), false);
});
test("Cyprus exposes seven periods and combines region, age and detail links", () => {
  const atlas = load("?view=time&country=塞浦路斯");
  assert.equal(atlas.node("#heading").textContent, "塞浦路斯服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.cyprusRegion)).size, 8);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  assert(items.some(item => item.group.includes("男性") && item.group.includes("年长者")));

  const child = load("?" + new URLSearchParams({
    view: "time", country: "塞浦路斯", cyprusRegion: "帕福斯与西部",
    period: "英国管理与殖民时期", who: "儿童",
  }) + "#cy-paphos-girl-1940s");
  assert.equal(child.node("#detail").open, true);
  assert.equal(child.node("#cyprus-region").value, "帕福斯与西部");
  assert.deepEqual(Array.from(child.evaluate("getItems()"), item => item.id), ["cy-paphos-girl-1940s"]);
  child.evaluate('setCountry("不丹")');
  assert.equal(child.node("#cyprus-region-filter").hidden, true);
  assert.equal(child.writtenUrl().searchParams.has("cyprusRegion"), false);
});

test("Malta exposes seven periods and combines region, age and detail links", () => {
  const atlas = load("?view=time&country=马耳他");
  assert.equal(atlas.node("#heading").textContent, "马耳他服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.maltaRegion)).size, 6);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  assert(items.some(item => item.group.includes("男性") && item.group.includes("年长者")));

  const elder = load("?" + new URLSearchParams({
    view: "time", country: "马耳他", maltaRegion: "瓦莱塔与大港",
    period: "英国管治时期", who: "年长者",
  }) + "#mt-valletta-ellis-1900");
  assert.equal(elder.node("#detail").open, true);
  assert.equal(elder.node("#malta-region").value, "瓦莱塔与大港");
  assert.deepEqual(Array.from(elder.evaluate("getItems()"), item => item.id), ["mt-valletta-ellis-1900"]);
  elder.evaluate('setCountry("不丹")');
  assert.equal(elder.node("#malta-region-filter").hidden, true);
  assert.equal(elder.writtenUrl().searchParams.has("maltaRegion"), false);
});

test("Paraguay exposes seven periods and combines region, age and detail links", () => {
  const atlas = load("?view=time&country=巴拉圭");
  assert.equal(atlas.node("#heading").textContent, "巴拉圭服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 7);
  assert.equal(stages[0].disabled, true);
  assert(stages.slice(1).every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.paraguayRegion)).size, 7);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }

  assert(items.some(item => item.group.includes("男性") && item.group.includes("年长者")));

  const youth = load("?" + new URLSearchParams({
    view: "time", country: "巴拉圭", paraguayRegion: "东部省份与巴拉那河沿岸",
    period: "民主转型以来", who: "青少年",
  }) + "#py-ache-birthday-2022");
  assert.equal(youth.node("#detail").open, true);
  assert.equal(youth.node("#paraguay-region").value, "东部省份与巴拉那河沿岸");
  assert.deepEqual(Array.from(youth.evaluate("getItems()"), item => item.id), ["py-ache-birthday-2022"]);
  youth.evaluate('setCountry("不丹")');
  assert.equal(youth.node("#paraguay-region-filter").hidden, true);
  assert.equal(youth.writtenUrl().searchParams.has("paraguayRegion"), false);
});

test("Albania shows eight periods and combines regional, age and detail navigation", () => {
  const atlas = load("?view=time&country=阿尔巴尼亚");
  assert.equal(atlas.node("#heading").textContent, "阿尔巴尼亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 8);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.albaniaRegion)).size, 9);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }
  assert(items.some(item => item.group.includes("男性") && item.group.includes("年长者")));
  assert(items.some(item => item.group.includes("女性") && item.group.includes("年长者")));

  const youth = load("?" + new URLSearchParams({
    view: "time", country: "阿尔巴尼亚", albaniaRegion: "东北部与迪勃拉",
    period: "多党转型与工艺传承", who: "青少年",
  }) + "#al-bicaj-schoolgirl");
  assert.equal(youth.node("#detail").open, true);
  assert.equal(youth.node("#albania-region").value, "东北部与迪勃拉");
  assert.deepEqual(Array.from(youth.evaluate("getItems()"), item => item.id), ["al-bicaj-schoolgirl"]);
  youth.evaluate('setCountry("马耳他")');
  assert.equal(youth.node("#albania-region-filter").hidden, true);
  assert.equal(youth.writtenUrl().searchParams.has("albaniaRegion"), false);
});

test("Ecuador connects nine periods, regional and age filters, and detail links", () => {
  const atlas = load("?view=time&country=厄瓜多尔");
  assert.equal(atlas.node("#heading").textContent, "厄瓜多尔服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert(stages.every(stage => !stage.disabled));
  const items = atlas.evaluate("getItems()");
  assert.equal(new Set(items.map(item => item.ecuadorRegion)).size, 10);
  for (const role of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(role)), role);
  }
  for (const sex of ["男性", "女性"]) {
    for (const age of ["儿童", "青少年", "年长者"]) {
      assert(items.some(item => item.group.includes(sex) && item.group.includes(age)), `${sex} ${age}`);
    }
  }

  const youth = load("?" + new URLSearchParams({
    view: "time", country: "厄瓜多尔", ecuadorRegion: "埃斯梅拉达斯、北部海岸与西侧山麓",
    period: "当代社会与服饰传承", who: "青少年",
  }) + "#ec-esmeraldas-school");
  assert.equal(youth.node("#detail").open, true);
  assert.equal(youth.node("#ecuador-region").value, "埃斯梅拉达斯、北部海岸与西侧山麓");
  assert.deepEqual(Array.from(youth.evaluate("getItems()"), item => item.id), ["ec-esmeraldas-school"]);
  youth.evaluate('setCountry("阿尔巴尼亚")');
  assert.equal(youth.node("#ecuador-region-filter").hidden, true);
  assert.equal(youth.writtenUrl().searchParams.has("ecuadorRegion"), false);
});

test("Slovenia exposes nine periods and links its region and age filters to evidence", () => {
  const atlas = load("?view=time&country=斯洛文尼亚");
  assert.equal(atlas.node("#heading").textContent, "斯洛文尼亚服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert(stages.every(stage => !stage.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.sloveniaRegion)).size, 10);
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const filtered = load("?" + new URLSearchParams({
    view: "time", country: "斯洛文尼亚", sloveniaRegion: "滨海地区、伊斯特拉与索查河谷",
    period: "社会主义南斯拉夫时期", who: "青少年",
  }) + "#si-soca-girls-dress");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#slovenia-region").value, "滨海地区、伊斯特拉与索查河谷");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["si-soca-girls-dress"]);
  filtered.evaluate('setCountry("厄瓜多尔")');
  assert.equal(filtered.node("#slovenia-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("sloveniaRegion"), false);
});

test("Bosnia and Herzegovina combines nine periods, regional and age filters, and linked evidence", () => {
  const atlas = load("?view=time&country=波斯尼亚和黑塞哥维那");
  assert.equal(atlas.node("#heading").textContent, "波斯尼亚和黑塞哥维那服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert.deepEqual(stages.filter(stage => stage.disabled).map(stage => stage.dataset.period).sort(), ["波斯尼亚领地与王国"]);
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.bosniaRegion)).size, 9);
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const filtered = load("?" + new URLSearchParams({
    view: "time", country: "波斯尼亚和黑塞哥维那", bosniaRegion: "波萨维纳与萨瓦河平原",
    period: "奥匈行政与帝国末期", who: "儿童",
  }) + "#ba-posavina-girl-1910");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#bosnia-region").value, "波萨维纳与萨瓦河平原");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["ba-posavina-girl-1910"]);
  assert.equal(filtered.writtenUrl().searchParams.get("who"), "儿童");

  filtered.evaluate('setCountry("斯洛文尼亚")');
  assert.equal(filtered.node("#bosnia-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("bosniaRegion"), false);
});

test("North Macedonia combines nine periods, regional and age filters, and linked evidence", () => {
  const atlas = load("?view=time&country=北马其顿");
  assert.equal(atlas.node("#heading").textContent, "北马其顿服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert(stages.every(stage => !stage.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.macedoniaRegion)).size, 9);
  for (const group of ["男性", "女性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const filtered = load("?" + new URLSearchParams({
    view: "time", country: "北马其顿", macedoniaRegion: "斯特鲁米察与东南谷地",
    period: "独立与当代", who: "儿童",
  }) + "#mk-radovis-yoruk-girl");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#macedonia-region").value, "斯特鲁米察与东南谷地");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["mk-radovis-yoruk-girl"]);

  filtered.evaluate('setCountry("波斯尼亚和黑塞哥维那")');
  assert.equal(filtered.node("#macedonia-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("macedoniaRegion"), false);
});

test("Montenegro combines nine periods, regional and age filters, and linked evidence", () => {
  const atlas = load("?view=time&country=黑山");
  assert.equal(atlas.node("#heading").textContent, "黑山服饰时间线");
  const stages = atlas.node("#period-rail").children.slice(1);
  assert.equal(stages.length, 9);
  assert(stages.every(stage => !stage.disabled));
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.montenegroRegion)).size, 8);
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const filtered = load("?" + new URLSearchParams({
    view: "time", country: "黑山", montenegroRegion: "科托尔湾与西岸",
    period: "联邦转型与当代黑山", who: "青少年",
  }) + "#me-little-admiral");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#montenegro-region").value, "科托尔湾与西岸");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["me-little-admiral"]);

  filtered.evaluate('setCountry("北马其顿")');
  assert.equal(filtered.node("#montenegro-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("montenegroRegion"), false);
});

test("Moldova exposes all eight historical periods before dress records are available", () => {
  const atlas = load("?view=time&country=摩尔多瓦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "摩尔多瓦"))');
  assert.equal(atlas.node("#heading").textContent, "摩尔多瓦服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
});

test("Moldova combines regional, historical and age filters with a verified detail link", () => {
  const atlas = load("?view=time&country=摩尔多瓦");
  const records = atlas.evaluate("getItems()");
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert.equal(new Set(records.map(item => item.moldovaRegion)).size, 6);
  for (const group of ["男性", "女性", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified" &&
    item.imageReview.reviewer && item.imageReview.generatedAt &&
    item.imageReview.method && item.imageReview.promptSummary));

  const child = records.find(item => item.group.includes("儿童") &&
    item.moldovaPeriod === "独立前后与当代摩尔多瓦");
  assert(child);
  const params = new URLSearchParams({
    view: "time", country: "摩尔多瓦", moldovaRegion: child.moldovaRegion,
    period: child.moldovaPeriod, who: "儿童",
  });
  const filtered = load("?" + params + "#" + child.id);
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#moldova-region").value, child.moldovaRegion);
  const results = filtered.evaluate("getItems()");
  assert(results.some(item => item.id === child.id));
  assert(results.every(item => item.moldovaRegion === child.moldovaRegion &&
    item.moldovaPeriod === child.moldovaPeriod && item.group.includes("儿童")));
  filtered.evaluate('setCountry("黑山")');
  assert.equal(filtered.node("#moldova-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("moldovaRegion"), false);
});

test("Kyrgyzstan exposes all eight periods before any clothing records are loaded", () => {
  const atlas = load("?view=time&country=吉尔吉斯斯坦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "吉尔吉斯斯坦"))');
  assert.equal(atlas.node("#heading").textContent, "吉尔吉斯斯坦服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#kyrgyzstan-region-filter").hidden, true);
});

test("Kyrgyzstan links its historical periods, regions and ages to reviewed portraits", () => {
  const atlas = load("?view=time&country=吉尔吉斯斯坦");
  const records = atlas.evaluate("getItems()");
  const namedRegions = records.map(item => item.kyrgyzstanRegion).filter(region => region !== "地点未详");
  assert.equal(new Set(namedRegions).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified" &&
    item.imageReview.reviewer && item.imageReview.generatedAt &&
    item.imageReview.method && item.imageReview.promptSummary));

  const params = new URLSearchParams({view: "time", country: "吉尔吉斯斯坦",
    kyrgyzstanRegion: "巴特肯与费尔干纳谷地西缘", period: "苏维埃时期", who: "儿童"});
  const filtered = load("?" + params + "#kg-batken-1952-kindergarten");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#kyrgyzstan-region").value, "巴特肯与费尔干纳谷地西缘");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["kg-batken-1952-kindergarten"]);
  filtered.evaluate('setCountry("摩尔多瓦")');
  assert.equal(filtered.node("#kyrgyzstan-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("kyrgyzstanRegion"), false);
});

test("Kazakhstan keeps seven historical stages available before dress records are loaded", () => {
  const atlas = load("?view=time&country=哈萨克斯坦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "哈萨克斯坦"))');
  assert.equal(atlas.node("#heading").textContent, "哈萨克斯坦服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#kazakhstan-region-filter").hidden, true);
});

test("Kazakhstan combines place, period and age with reviewed catalogue detail links", () => {
  const atlas = load("?view=time&country=哈萨克斯坦");
  const records = atlas.evaluate("getItems()");
  const namedRegions = records.map(item => item.kazakhstanRegion).filter(region => region !== "地点未详");
  assert.equal(new Set(namedRegions).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified" &&
    item.imageReview.reviewer && item.imageReview.generatedAt &&
    item.imageReview.method && item.imageReview.promptSummary));

  const params = new URLSearchParams({view: "time", country: "哈萨克斯坦",
    kazakhstanRegion: "突厥斯坦与南部绿洲", period: "独立后与当代哈萨克斯坦", who: "儿童"});
  const filtered = load("?" + params + "#kz-shymkent-boy");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#kazakhstan-region").value, "突厥斯坦与南部绿洲");
  const results = filtered.evaluate("getItems()");
  assert(results.some(item => item.id === "kz-shymkent-boy"));
  assert(results.every(item => item.kazakhstanRegion === "突厥斯坦与南部绿洲" &&
    item.kazakhstanPeriod === "独立后与当代哈萨克斯坦" && item.group.includes("儿童")));
  filtered.evaluate('setCountry("吉尔吉斯斯坦")');
  assert.equal(filtered.node("#kazakhstan-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("kazakhstanRegion"), false);
});

test("Turkmenistan keeps all seven historical stages without records", () => {
  const atlas = load("?view=time&country=土库曼斯坦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "土库曼斯坦"))');
  assert.equal(atlas.node("#heading").textContent, "土库曼斯坦服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#turkmenistan-region-filter").hidden, true);
});

test("Turkmenistan combines place, era and age with verified clothing details", () => {
  const atlas = load("?view=time&country=土库曼斯坦");
  const records = atlas.evaluate("getItems()");
  const named = records.map(item => item.turkmenistanRegion).filter(region => region !== "地点未详");
  assert.equal(new Set(named).size, 5);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified" &&
    item.imageReview.reviewer && item.imageReview.generatedAt &&
    item.imageReview.method && item.imageReview.promptSummary));

  const params = new URLSearchParams({view: "time", country: "土库曼斯坦",
    turkmenistanRegion: "阿哈尔与科佩特山北麓", period: "独立后与当代土库曼斯坦", who: "儿童"});
  const result = load("?" + params + "#tm-ashgabat-stage-girl");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#turkmenistan-region").value, "阿哈尔与科佩特山北麓");
  assert.deepEqual(Array.from(result.evaluate("getItems()"), item => item.id), ["tm-ashgabat-stage-girl"]);
  result.evaluate('setCountry("哈萨克斯坦")');
  assert.equal(result.node("#turkmenistan-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("turkmenistanRegion"), false);
});

test("Tajikistan retains seven historical stages even before records are loaded", () => {
  const atlas = load("?view=time&country=塔吉克斯坦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "塔吉克斯坦"))');
  assert.equal(atlas.node("#heading").textContent, "塔吉克斯坦服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#tajikistan-region-filter").hidden, true);
});

test("Tajikistan combines era, region and age with reviewed catalogue detail links", () => {
  const atlas = load("?view=time&country=塔吉克斯坦");
  const records = atlas.evaluate("getItems()");
  const named = records.map(item => item.tajikistanRegion).filter(region => region !== "地点未详");
  assert.equal(new Set(named).size, 5);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified" &&
    item.imageReview.reviewer && item.imageReview.generatedAt &&
    item.imageReview.method && item.imageReview.promptSummary));

  const params = new URLSearchParams({view: "time", country: "塔吉克斯坦",
    tajikistanRegion: "帕米尔与达尔瓦兹", period: "苏维埃时期", who: "儿童"});
  const filtered = load("?" + params + "#tj-khorog-children-boy");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#tajikistan-region").value, "帕米尔与达尔瓦兹");
  const matches = filtered.evaluate("getItems()");
  assert(matches.some(item => item.id === "tj-khorog-children-boy"));
  assert(matches.every(item => item.tajikistanRegion === "帕米尔与达尔瓦兹" &&
    item.tajikistanPeriod === "苏维埃时期" && item.group.includes("儿童")));
  filtered.evaluate('setCountry("土库曼斯坦")');
  assert.equal(filtered.node("#tajikistan-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("tajikistanRegion"), false);
});

test("Non-wearable archival records are excluded from the try-on site", () => {
  const {evaluate} = load();
  for (const id of ["ba-mirko-shroud", "bd-dinajpur-kantaji-panel", "bd-paharpur-dancer", "ee-tartu-buttonhole", "lt-sventoji-amber-button", "mk-neolithic-prilep-whorls", "mk-scupi-child", "mk-trebenishta-gold-mask", "mk-trebenishta-sandal"]) {
    assert.equal(evaluate("catalog.some(item => item.id === " + JSON.stringify(id) + ")"), false, id);
    assert.equal(existsSync(new URL("assets/worn/" + id + ".webp", dist)), false, id);
    assert.equal(existsSync(new URL("assets/research/" + id + ".webp", dist)), false, id);
    assert.equal(evaluate("regionalComparisons.some(group => group.ids.includes(" + JSON.stringify(id) + "))"), false, id);
  }
});

test("Myanmar keeps seven historical stages without catalogue records", () => {
  const atlas = load("?view=time&country=缅甸",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "缅甸"))');
  assert.equal(atlas.node("#heading").textContent, "缅甸服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#myanmar-region-filter").hidden, true);
});

test("Myanmar combines period, region and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=缅甸");
  const records = atlas.evaluate("getItems()");
  const namedRegions = records.map(item => item.myanmarRegion).filter(region => region !== "地点未详");
  assert.equal(new Set(namedRegions).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));

  const query = new URLSearchParams({view: "time", country: "缅甸",
    myanmarRegion: "伊洛瓦底江中游与曼德勒", period: "独立后与当代缅甸", who: "儿童"});
  const filtered = load("?" + query + "#mm-mandalay-schoolboy");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#myanmar-region").value, "伊洛瓦底江中游与曼德勒");
  assert.deepEqual(Array.from(filtered.evaluate("getItems()"), item => item.id), ["mm-mandalay-schoolboy"]);
  filtered.evaluate('setCountry("老挝")');
  assert.equal(filtered.node("#myanmar-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("myanmarRegion"), false);
});

test("Fiji retains the six historical stages before records are loaded", () => {
  const atlas = load("?view=time&country=斐济",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "斐济"))');
  assert.equal(atlas.node("#heading").textContent, "斐济服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 6);
  assert.equal(atlas.node("#fiji-region-filter").hidden, true);
});

test("Fiji combines island region, period and age with stable details", () => {
  const atlas = load("?view=time&country=斐济");
  const records = atlas.evaluate("getItems()");
  const named = new Set(records.map(item => item.fijiRegion).filter(region => region !== "地点未详"));
  assert.equal(named.size, 7);
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
  assert.equal(atlas.node("#period-rail").children[1].disabled, true);
  assert(atlas.node("#period-rail").children.slice(2).every(stage => !stage.disabled));

  const params = new URLSearchParams({view: "time", country: "斐济", fijiRegion: "坎达武与南部岛屿",
    period: "英属殖民后期", who: "儿童"});
  const filtered = load("?" + params + "#fj-kadavu-1962");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#fiji-region").value, "坎达武与南部岛屿");
  const matches = filtered.evaluate("getItems()");
  assert(matches.some(item => item.id === "fj-kadavu-1962"));
  assert(matches.every(item => item.fijiRegion === "坎达武与南部岛屿" &&
    item.fijiPeriod === "英属殖民后期" && item.group.includes("儿童")));
  filtered.evaluate('setCountry("缅甸")');
  assert.equal(filtered.node("#fiji-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("fijiRegion"), false);
});

test("Jamaica retains its seven historical stages before records are loaded", () => {
  const atlas = load("?view=time&country=牙买加",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "牙买加"))');
  assert.equal(atlas.node("#heading").textContent, "牙买加服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#jamaica-region-filter").hidden, true);
});

test("Jamaica combines geographic, historical and age filters with a stable detail link", () => {
  const atlas = load("?view=time&country=牙买加");
  const records = atlas.evaluate("getItems()");
  const named = new Set(records.map(item => item.jamaicaRegion).filter(region => region !== "地点未详"));
  assert.equal(named.size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));

  const params = new URLSearchParams({view: "time", country: "牙买加", jamaicaRegion: "圣凯瑟琳与克拉伦登",
    period: "独立后的牙买加", who: "儿童"});
  const result = load("?" + params + "#jm-may-pen-infant");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#jamaica-region").value, "圣凯瑟琳与克拉伦登");
  assert.deepEqual(Array.from(result.evaluate("getItems()"), item => item.id), ["jm-may-pen-infant"]);
  result.evaluate('setCountry("斐济")');
  assert.equal(result.node("#jamaica-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("jamaicaRegion"), false);
});

test("Germany retains all eight periods before catalog records are loaded", () => {
  const atlas = load("?view=time&country=德国",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "德国"))');
  assert.equal(atlas.node("#heading").textContent, "德国服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#germany-region-filter").hidden, true);
});

test("Germany combines regions, periods and age with a stable detail link", () => {
  const atlas = load("?view=time&country=德国");
  const records = atlas.evaluate("getItems()");
  const named = new Set(records.map(item => item.germanyRegion).filter(region => region !== "地点未详"));
  assert.equal(named.size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));

  const params = new URLSearchParams({view: "time", country: "德国",
    germanyRegion: "萨克森、萨克森－安哈尔特与图林根", period: "宗教改革与近世诸邦", who: "儿童"});
  const result = load("?" + params + "#de-saxon-child");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#germany-region").value, "萨克森、萨克森－安哈尔特与图林根");
  assert.deepEqual(Array.from(result.evaluate("getItems()"), item => item.id), ["de-saxon-child"]);
  result.evaluate('setCountry("牙买加")');
  assert.equal(result.node("#germany-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("germanyRegion"), false);
});

test("Canada retains seven historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=加拿大",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "加拿大"))');
  assert.equal(atlas.node("#heading").textContent, "加拿大服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#canada-region-filter").hidden, true);
});

test("Canada combines geographic, historical and wearers' filters with stable detail links", () => {
  const atlas = load("?view=time&country=加拿大");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.canadaRegion)).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({view: "time", country: "加拿大",
    canadaRegion: "北极与因纽特地区", period: "原住民考古与早期跨洋接触", who: "儿童"});
  const result = load("?" + params + "#ca-baffin-1577-amauti");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#canada-region").value, "北极与因纽特地区");
  assert.deepEqual(Array.from(result.evaluate("getItems()"), item => item.id), ["ca-baffin-1577-amauti"]);
  result.evaluate('setCountry("德国")');
  assert.equal(result.node("#canada-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("canadaRegion"), false);
});

test("Argentina retains all eight historical periods before records are loaded", () => {
  const atlas = load("?view=time&country=阿根廷",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "阿根廷"))');
  assert.equal(atlas.node("#heading").textContent, "阿根廷服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#argentina-region-filter").hidden, true);
});

test("Argentina combines region, period and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=阿根廷");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.argentinaRegion)).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));

  const params = new URLSearchParams({view: "time", country: "阿根廷",
    argentinaRegion: "布宜诺斯艾利斯市", period: "外贸、移民与城市扩张", who: "儿童"});
  const result = load("?" + params + "#ar-buenos-aires-immigrant-infant-1912");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#argentina-region").value, "布宜诺斯艾利斯市");
  assert.deepEqual(Array.from(result.evaluate("getItems()"), item => item.id),
    ["ar-buenos-aires-immigrant-infant-1912"]);
  result.evaluate('setCountry("加拿大")');
  assert.equal(result.node("#argentina-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("argentinaRegion"), false);
});

test("Russia retains eight historical periods before records are loaded", () => {
  const atlas = load("?view=time&country=俄罗斯",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "俄罗斯"))');
  assert.equal(atlas.node("#heading").textContent, "俄罗斯服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#russia-region-filter").hidden, true);
});

test("Russia combines region, period and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=俄罗斯");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.russiaRegion)).size, 7);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));

  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "俄罗斯",
    russiaRegion: "莫斯科与欧洲中部", period: "帝国晚期与工业化", who: "儿童" });
  const result = load("?" + params + "#ru-moscow-infant-1906");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#russia-region").value, "莫斯科与欧洲中部");
  const filtered = result.evaluate("getItems()");
  assert(filtered.some(item => item.id === "ru-moscow-infant-1906"));
  assert(filtered.every(item => item.russiaRegion === "莫斯科与欧洲中部"
    && item.russiaPeriod === "帝国晚期与工业化" && item.group.includes("儿童")));
  result.evaluate('setCountry("阿根廷")');
  assert.equal(result.node("#russia-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("russiaRegion"), false);
});

test("Saudi Arabia retains eight historical periods before records are loaded", () => {
  const atlas = load("?view=time&country=沙特阿拉伯",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "沙特阿拉伯"))');
  assert.equal(atlas.node("#heading").textContent, "沙特阿拉伯服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#saudi-region-filter").hidden, true);
});

test("Saudi Arabia combines region, period and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=沙特阿拉伯");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.saudiRegion)).size, 5);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));

  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "沙特阿拉伯",
    saudiRegion: "汉志与红海沿岸", period: "十九世纪与地方政权更迭", who: "儿童" });
  const result = load("?" + params + "#sa-hijaz-infant-cloth-1880s");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#saudi-region").value, "汉志与红海沿岸");
  const filtered = result.evaluate("getItems()");
  assert(filtered.some(item => item.id === "sa-hijaz-infant-cloth-1880s"));
  assert(filtered.every(item => item.saudiRegion === "汉志与红海沿岸"
    && item.saudiPeriod === "十九世纪与地方政权更迭" && item.group.includes("儿童")));
  result.evaluate('setCountry("俄罗斯")');
  assert.equal(result.node("#saudi-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("saudiRegion"), false);
});

test("Cuba retains eight historical periods before records are loaded", () => {
  const atlas = load("?view=time&country=古巴",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "古巴"))');
  assert.equal(atlas.node("#heading").textContent, "古巴服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
  assert.equal(atlas.node("#cuba-region-filter").hidden, true);
});

test("Cuba combines region, period and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=古巴");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.cubaRegion)).size, 4);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));

  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "古巴",
    cubaRegion: "哈瓦那都会区", period: "特殊时期以来", who: "儿童" });
  const result = load("?" + params + "#cu-havana-infant-knit-2025");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#cuba-region").value, "哈瓦那都会区");
  const filtered = result.evaluate("getItems()");
  assert(filtered.some(item => item.id === "cu-havana-infant-knit-2025"));
  assert(filtered.every(item => item.cubaRegion === "哈瓦那都会区"
    && item.cubaPeriod === "特殊时期以来" && item.group.includes("儿童")));
  result.evaluate('setCountry("沙特阿拉伯")');
  assert.equal(result.node("#cuba-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("cubaRegion"), false);
});

test("Oman retains seven historical periods before records are loaded", () => {
  const atlas = load("?view=time&country=阿曼",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "阿曼"))');
  assert.equal(atlas.node("#heading").textContent, "阿曼服饰时间线");
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
  assert.equal(atlas.node("#oman-region-filter").hidden, true);
});

test("Oman combines region, period and age with a reviewed detail link", () => {
  const atlas = load("?view=time&country=阿曼");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.omanRegion)).size, 4);
  assert(atlas.node("#period-rail").children.slice(1).every(stage => !stage.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));

  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "阿曼",
    omanRegion: "马斯喀特、巴提奈与穆桑代姆", period: "1970 年以来的阿曼", who: "儿童" });
  const result = load("?" + params + "#om-muscat-newborn-cap-2021");
  assert.equal(result.node("#detail").open, true);
  assert.equal(result.node("#oman-region").value, "马斯喀特、巴提奈与穆桑代姆");
  const filtered = result.evaluate("getItems()");
  assert(filtered.some(item => item.id === "om-muscat-newborn-cap-2021"));
  assert(filtered.every(item => item.omanRegion === "马斯喀特、巴提奈与穆桑代姆"
    && item.omanPeriod === "1970 年以来的阿曼" && item.group.includes("儿童")));
  result.evaluate('setCountry("古巴")');
  assert.equal(result.node("#oman-region-filter").hidden, true);
  assert.equal(result.writtenUrl().searchParams.has("omanRegion"), false);
});

test("Iraq's eight timeline periods remain navigable before catalog records are loaded", () => {
  const atlas = load("?view=time&country=伊拉克",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "伊拉克"))');
  assert.equal(atlas.node("#heading").textContent, "伊拉克服饰时间线");
  const periodStops = atlas.node("#period-rail").children.slice(1);
  assert.equal(periodStops.length, 8);
  assert(periodStops.every(stop => stop.disabled));
  assert.equal(atlas.node("#iraq-region-filter").hidden, true);
});

test("Iraq combines region, period and infant filters with a stable detail link", () => {
  const catalogPage = load("?view=time&country=伊拉克");
  const records = catalogPage.evaluate("getItems()");
  assert(records.some(item => item.id === "bce-west-2" && item.iraqPeriod === "古代两河诸王国"));
  assert.equal(new Set(records.map(item => item.iraqPeriod)).size, 8);
  assert.equal(new Set(records.map(item => item.iraqRegion)).size, 4);
  assert(catalogPage.node("#period-rail").children.slice(1).every(stop => !stop.disabled));
  assert(records.filter(item => item.id.startsWith("iq-") && item.evidence)
    .every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const query = new URLSearchParams({ view: "time", country: "伊拉克",
    iraqRegion: "北部平原与库尔德山地", period: "2003 年以来的伊拉克", who: "婴幼儿" });
  const infantPage = load("?" + query + "#iq-mosul-newborn-printed-top-2019");
  assert.equal(infantPage.node("#detail").open, true);
  assert.equal(infantPage.node("#iraq-region").value, "北部平原与库尔德山地");
  assert.equal(infantPage.node("#who").value, "婴幼儿");
  const filtered = infantPage.evaluate("getItems()");
  assert(filtered.some(item => item.id === "iq-mosul-newborn-printed-top-2019"
    && item.imageReview.status === "verified"));
  assert(filtered.every(item => item.iraqRegion === "北部平原与库尔德山地"
    && item.iraqPeriod === "2003 年以来的伊拉克" && item.group.includes("婴幼儿")));
  infantPage.evaluate('setCountry("格鲁吉亚")');
  assert.equal(infantPage.node("#iraq-region-filter").hidden, true);
  assert.equal(infantPage.writtenUrl().searchParams.has("iraqRegion"), false);
});

test("Tonga renders its seven periods even before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=汤加",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "汤加"))');
  assert.equal(atlas.node("#heading").textContent, "汤加服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#tonga-region-filter").hidden, true);
});

test("Tonga combines island, period and infant filters with a stable detail link", () => {
  const countryPage = load("?view=time&country=汤加");
  const records = countryPage.evaluate("getItems()");
  assert(records.some(item => item.id === "pre-pacific-4" && item.tongaRegion === "汤加塔布岛群"));
  assert.equal(new Set(records.map(item => item.tongaRegion)).size, 6);
  assert(records.filter(item => item.id.startsWith("to-") && item.evidence)
    .every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "汤加",
    tongaRegion: "岛屿未详", period: "1970 年以来的汤加", who: "婴幼儿" });
  const infantPage = load("?" + params + "#to-newborn-pink-cream-wrap-report-2019");
  assert.equal(infantPage.node("#detail").open, true);
  assert.equal(infantPage.node("#tonga-region").value, "岛屿未详");
  assert.equal(infantPage.node("#who").value, "婴幼儿");
  const filtered = infantPage.evaluate("getItems()");
  assert(filtered.some(item => item.id === "to-newborn-pink-cream-wrap-report-2019"
    && item.imageReview.status === "verified"));
  assert(filtered.every(item => item.tongaRegion === "岛屿未详"
    && item.tongaPeriod === "1970 年以来的汤加" && item.group.includes("婴幼儿")));
  infantPage.evaluate('setCountry("伊拉克")');
  assert.equal(infantPage.node("#tonga-region-filter").hidden, true);
  assert.equal(infantPage.writtenUrl().searchParams.has("tongaRegion"), false);
});

test("Syria renders nine historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=叙利亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "叙利亚"))');
  assert.equal(atlas.node("#heading").textContent, "叙利亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 9);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#syria-region-filter").hidden, true);
});

test("Syria combines region, period and infant filters with a stable detail link", () => {
  const countryPage = load("?view=time&country=叙利亚");
  const records = countryPage.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.syriaPeriod)).size, 9);
  assert.equal(new Set(records.map(item => item.syriaRegion)).size, 6);
  assert(countryPage.node("#period-rail").children.slice(1).every(period => !period.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "叙利亚",
    syriaRegion: "幼发拉底河流域与东北部", period: "2011 年以来的叙利亚", who: "婴幼儿" });
  const atlas = load("?" + params + "#sy-deir-toddler-cream-pile-2023");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#syria-region").value, "幼发拉底河流域与东北部");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  const filtered = atlas.evaluate("getItems()");
  assert(filtered.some(item => item.id === "sy-deir-toddler-cream-pile-2023"
    && item.imageReview.status === "verified"));
  assert(filtered.every(item => item.syriaRegion === "幼发拉底河流域与东北部"
    && item.syriaPeriod === "2011 年以来的叙利亚" && item.group.includes("婴幼儿")));
  atlas.evaluate('setCountry("汤加")');
  assert.equal(atlas.node("#syria-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("syriaRegion"), false);
});

test("Jordan shows its eight historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=约旦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "约旦"))');
  assert.equal(atlas.node("#heading").textContent, "约旦服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#jordan-region-filter").hidden, true);
});

test("Jordan combines region, period and infant filters with a stable detail link", () => {
  const countryPage = load("?view=time&country=约旦");
  const records = countryPage.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.jordanPeriod)).size, 8);
  assert.equal(new Set(records.map(item => item.jordanRegion)
    .filter(region => region !== "地点未详")).size, 4);
  assert(countryPage.node("#period-rail").children.slice(1).every(period => !period.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "约旦",
    jordanRegion: "中部高地、安曼与死海沿岸", period: "独立初期与约旦两岸", who: "婴幼儿" });
  const atlas = load("?" + params + "#jo-iraqal-amir-infant-patchwork-cap-1961");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#jordan-region").value, "中部高地、安曼与死海沿岸");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  const filtered = atlas.evaluate("getItems()");
  assert(filtered.some(item => item.id === "jo-iraqal-amir-infant-patchwork-cap-1961"));
  assert(filtered.every(item => item.jordanRegion === "中部高地、安曼与死海沿岸"
    && item.jordanPeriod === "独立初期与约旦两岸" && item.group.includes("婴幼儿")));
  atlas.evaluate('setCountry("叙利亚")');
  assert.equal(atlas.node("#jordan-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("jordanRegion"), false);
});

test("Lebanon shows nine historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=黎巴嫩",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "黎巴嫩"))');
  assert.equal(atlas.node("#heading").textContent, "黎巴嫩服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 9);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#lebanon-region-filter").hidden, true);
});

test("Lebanon combines region, period and infant filters with a stable detail link", () => {
  const countryPage = load("?view=time&country=黎巴嫩");
  const records = countryPage.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.lebanonPeriod)).size, 9);
  assert.equal(new Set(records.map(item => item.lebanonRegion)
    .filter(region => region !== "地点未详")).size, 4);
  assert(countryPage.node("#period-rail").children.slice(1).every(period => !period.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "黎巴嫩",
    lebanonRegion: "北部山地、的黎波里与阿卡尔", period: "1991 年以来的黎巴嫩", who: "婴幼儿" });
  const atlas = load("?" + params + "#lb-akkar-newborn-pink-wrap-2024");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#lebanon-region").value, "北部山地、的黎波里与阿卡尔");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  const filtered = atlas.evaluate("getItems()");
  assert(filtered.some(item => item.id === "lb-akkar-newborn-pink-wrap-2024"));
  assert(filtered.every(item => item.lebanonRegion === "北部山地、的黎波里与阿卡尔"
    && item.lebanonPeriod === "1991 年以来的黎巴嫩" && item.group.includes("婴幼儿")));
  atlas.evaluate('setCountry("约旦")');
  assert.equal(atlas.node("#lebanon-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("lebanonRegion"), false);
});

test("Yemen shows its eight historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=也门",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "也门"))');
  assert.equal(atlas.node("#heading").textContent, "也门服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#yemen-region-filter").hidden, true);
});

test("Yemen combines region, period and infant filters with a stable detail link", () => {
  const countryPage = load("?view=time&country=也门");
  const records = countryPage.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.yemenPeriod)).size, 8);
  assert.equal(new Set(records.map(item => item.yemenRegion)
    .filter(region => region !== "地点未详")).size, 6);
  assert(countryPage.node("#period-rail").children.slice(1).every(period => !period.disabled));
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "也门",
    yemenRegion: "萨那、扎马尔与中南部高地", period: "1990 年以来的也门", who: "婴幼儿" });
  const atlas = load("?" + params + "#ye-sanaa-infant-lavender-knit-cap-2019");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#yemen-region").value, "萨那、扎马尔与中南部高地");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  const filtered = atlas.evaluate("getItems()");
  assert(filtered.some(item => item.id === "ye-sanaa-infant-lavender-knit-cap-2019"));
  assert(filtered.every(item => item.yemenRegion === "萨那、扎马尔与中南部高地"
    && item.yemenPeriod === "1990 年以来的也门" && item.group.includes("婴幼儿")));
  atlas.evaluate('setCountry("黎巴嫩")');
  assert.equal(atlas.node("#yemen-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("yemenRegion"), false);
});

test("Afghanistan shows ten historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=阿富汗",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "阿富汗"))');
  assert.equal(atlas.node("#heading").textContent, "阿富汗服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 10);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#afghanistan-region-filter").hidden, true);
});

test("Afghanistan combines region, period and age filters with a stable detail link", () => {
  const atlas = load("?view=time&country=阿富汗");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.afghanistanPeriod)).size, 10);
  assert.equal(new Set(records.map(item => item.afghanistanRegion)
    .filter(region => region !== "地点未详")).size, 6);
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "阿富汗",
    afghanistanRegion: "巴达赫尚与帕米尔", period: "2021 年以来的阿富汗", who: "儿童" });
  const filtered = load("?" + params + "#af-faizabad-school-black-shirt-dress");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#afghanistan-region").value, "巴达赫尚与帕米尔");
  assert.equal(filtered.node("#who").value, "儿童");
  assert.deepEqual(Array.from(filtered.evaluate("getItems().map(item => item.id)")),
    ["af-faizabad-school-black-shirt-dress"]);
  filtered.evaluate('setCountry("也门")');
  assert.equal(filtered.node("#afghanistan-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("afghanistanRegion"), false);
});

test("Azerbaijan shows eight historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=阿塞拜疆",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "阿塞拜疆"))');
  assert.equal(atlas.node("#heading").textContent, "阿塞拜疆服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#azerbaijan-region-filter").hidden, true);
});

test("Azerbaijan combines its region, period and infant filters with a stable detail link", () => {
  const atlas = load("?view=time&country=阿塞拜疆");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.azerbaijanPeriod)).size, 8);
  assert.equal(new Set(records.map(item => item.azerbaijanRegion)
    .filter(region => region !== "地点未详")).size, 6);
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "阿塞拜疆",
    azerbaijanRegion: "巴库与阿布歇隆半岛", period: "1991 年以来的阿塞拜疆", who: "婴幼儿" });
  const filtered = load("?" + params + "#az-baku-newborn-folded-cap-2024");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#azerbaijan-region").value, "巴库与阿布歇隆半岛");
  assert.equal(filtered.node("#who").value, "婴幼儿");
  assert.deepEqual(Array.from(filtered.evaluate("getItems().map(item => item.id)")),
    ["az-baku-newborn-folded-cap-2024"]);
  filtered.evaluate('setCountry("阿富汗")');
  assert.equal(filtered.node("#azerbaijan-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("azerbaijanRegion"), false);
});

test("Mozambique shows seven historical periods before catalogue records are loaded", () => {
  const atlas = load("?view=time&country=莫桑比克",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "莫桑比克"))');
  assert.equal(atlas.node("#heading").textContent, "莫桑比克服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#mozambique-region-filter").hidden, true);
});

test("Mozambique combines its region, period and infant filters with a stable detail link", () => {
  const atlas = load("?view=time&country=莫桑比克");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.mozambiquePeriod)).size, 7);
  assert.equal(new Set(records.map(item => item.mozambiqueRegion)
    .filter(region => region !== "地点未详")).size, 6);
  assert(records.every(item => item.imageReview?.status === "verified"));
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }

  const params = new URLSearchParams({ view: "time", country: "莫桑比克",
    mozambiqueRegion: "太特与马尼卡", period: "1992 年以来的莫桑比克", who: "婴幼儿" });
  const filtered = load("?" + params + "#mz-tete-infant-blue-shirt-crossbody-cloth-2022");
  assert.equal(filtered.node("#detail").open, true);
  assert.equal(filtered.node("#mozambique-region").value, "太特与马尼卡");
  assert.equal(filtered.node("#who").value, "婴幼儿");
  assert.deepEqual(Array.from(filtered.evaluate("getItems().map(item => item.id)")),
    ["mz-tete-infant-blue-shirt-crossbody-cloth-2022"]);
  filtered.evaluate('setCountry("阿塞拜疆")');
  assert.equal(filtered.node("#mozambique-region-filter").hidden, true);
  assert.equal(filtered.writtenUrl().searchParams.has("mozambiqueRegion"), false);
});

test("Cameroon keeps its eight periods browsable before regional records are loaded", () => {
  const atlas = load("?view=time&country=喀麦隆",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "喀麦隆"))');
  assert.equal(atlas.node("#heading").textContent, "喀麦隆服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#cameroon-region-filter").hidden, true);
});

test("Cameroon combines period, region, and age filters and preserves its detail route", () => {
  const params = new URLSearchParams({ view: "time", country: "喀麦隆",
    cameroonRegion: "东部雨林", period: "1990 年以来的喀麦隆", who: "婴幼儿" });
  const atlas = load("?" + params + "#cm-gado-badzere-toddler-shirt");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#cameroon-region-filter").hidden, false);
  assert.equal(atlas.node("#cameroon-region").value, "东部雨林");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  assert.deepEqual(Array.from(atlas.evaluate("getItems().map(item => item.id)")),
    ["cm-gado-badzere-toddler-shirt"]);
  atlas.evaluate('setCountry("莫桑比克")');
  assert.equal(atlas.node("#cameroon-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("cameroonRegion"), false);
});

test("Cameroon's regional catalogue includes eight documented areas and six age or sex labels", () => {
  const atlas = load("?view=time&country=喀麦隆");
  const records = atlas.evaluate("getItems()");
  const regions = new Set(records.map(item => item.cameroonRegion));
  for (const region of ["极北区", "北部区", "阿达马瓦", "西部草原高地", "西北草原高地",
    "滨海与西南", "中部与南部", "东部雨林"]) {
    assert(regions.has(region), region);
  }
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("DR Congo lists eight historical periods before its catalogue is loaded", () => {
  const atlas = load("?view=time&country=刚果民主共和国",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "刚果民主共和国"))');
  assert.equal(atlas.node("#heading").textContent, "刚果民主共和国服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#congo-kinshasa-region-filter").hidden, true);
});

test("DR Congo combines its eastern highlands, period, and infant filters", () => {
  const query = new URLSearchParams({ view: "time", country: "刚果民主共和国",
    congoKinshasaRegion: "基伍与东部高地", period: "1997 年以来的刚果民主共和国", who: "婴幼儿" });
  const atlas = load("?" + query + "#cd-goma-newborn-wrap");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#congo-kinshasa-region").value, "基伍与东部高地");
  assert.equal(atlas.node("#who").value, "婴幼儿");
  const items = Array.from(atlas.evaluate("getItems().map(item => item.id)"));
  assert(items.includes("cd-goma-newborn-wrap"));
  assert(items.every(id => id.startsWith("cd-")));
  atlas.evaluate('setCountry("喀麦隆")');
  assert.equal(atlas.node("#congo-kinshasa-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("congoKinshasaRegion"), false);
});

test("DR Congo's documented regions and age and sex filters use verified records", () => {
  const atlas = load("?view=time&country=刚果民主共和国");
  const records = atlas.evaluate("getItems()");
  const regions = new Set(records.map(item => item.congoKinshasaRegion));
  for (const region of ["下刚果", "金沙萨与西部内陆", "卡赛", "加丹加与上洛马米", "坦噶尼喀湖西岸",
    "赤道森林与中刚果河流域", "东北与伊图里", "基伍与东部高地"]) {
    assert(regions.has(region), region);
  }
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("Zimbabwe lists its eight historical periods before record data is loaded", () => {
  const atlas = load("?view=time&country=津巴布韦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "津巴布韦"))');
  assert.equal(atlas.node("#heading").textContent, "津巴布韦服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#zimbabwe-region-filter").hidden, true);
});

test("Zimbabwe combines locality and period on a direct record link", () => {
  const query = new URLSearchParams({ view: "time", country: "津巴布韦",
    zimbabweRegion: "哈拉雷", period: "单方面独立宣言与建国前夕" });
  const atlas = load("?" + query + "#zw-harare-street-white-shift-1977");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#zimbabwe-region").value, "哈拉雷");
  const items = Array.from(atlas.evaluate("getItems().map(item => item.id)"));
  assert(items.includes("zw-harare-street-white-shift-1977"));
  assert(items.includes("zw-salisbury-township-1977"));
  assert.equal(items.length, 2);
  atlas.evaluate('setCountry("刚果民主共和国")');
  assert.equal(atlas.node("#zimbabwe-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("zimbabweRegion"), false);
});

test("Zimbabwe's dress evidence spans regions and ages", () => {
  const atlas = load("?view=time&country=津巴布韦");
  const records = atlas.evaluate("getItems()");
  for (const region of ["布拉瓦约", "北马塔贝莱兰", "南马塔贝莱兰", "马绍纳兰",
    "哈拉雷", "马斯温戈与南部高原", "马尼卡兰与东部高地"]) {
    assert(records.some(item => item.zimbabweRegion === region), region);
  }
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("Namibia shows all eight periods even without records", () => {
  const atlas = load("?view=time&country=纳米比亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "纳米比亚"))');
  assert.equal(atlas.node("#heading").textContent, "纳米比亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#namibia-region-filter").hidden, true);
});

test("Namibia deep links combine the northern region and independence transition", () => {
  const query = new URLSearchParams({ view: "time", country: "纳米比亚",
    namibiaRegion: "奥万博与北部平原", period: "独立运动与过渡" });
  const atlas = load("?" + query + "#na-ondangwa-election-red-top");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#namibia-region").value, "奥万博与北部平原");
  assert(atlas.evaluate('getItems().some(item => item.id === "na-ondangwa-election-red-top")'));
  atlas.evaluate('setCountry("津巴布韦")');
  assert.equal(atlas.node("#namibia-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("namibiaRegion"), false);
});

test("Namibia has reviewed dress evidence for different age groups and both adult sexes", () => {
  const atlas = load("?view=time&country=纳米比亚");
  const records = atlas.evaluate("getItems()");
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("Namibia keeps evidence across all eight periods and nine named regions", () => {
  const atlas = load("?view=time&country=纳米比亚");
  const records = atlas.evaluate("getItems()");
  assert.equal(new Set(records.map(item => item.namibiaPeriod)).size, 8);
  assert.equal(new Set(records.map(item => item.namibiaRegion).filter(region => region !== "地点未详")).size, 9);
  assert(records.some(item => item.id === "na-erongo-ostrich-eggshell-bead" && item.yearRange[1] < 0));
});

test("Botswana shows its eight historical periods before records load", () => {
  const atlas = load("?view=time&country=博茨瓦纳",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "博茨瓦纳"))');
  assert.equal(atlas.node("#heading").textContent, "博茨瓦纳服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#botswana-region-filter").hidden, true);
});

test("Botswana direct links combine the northwestern region and premodern archaeological periods", () => {
  const query = new URLSearchParams({ view: "time", country: "博茨瓦纳",
    botswanaRegion: "恩加米兰与奥卡万戈", period: "早期聚落与石器时代" });
  const atlas = load("?" + query + "#bw-tsodilo-white-paintings-eggshell-beads");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#botswana-region").value, "恩加米兰与奥卡万戈");
  assert(atlas.evaluate('getItems().some(item => item.id === "bw-tsodilo-white-paintings-eggshell-beads")'));
  atlas.evaluate('setCountry("纳米比亚")');
  assert.equal(atlas.node("#botswana-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("botswanaRegion"), false);
});

test("Botswana dress evidence covers ten regions as well as children, adults, and elders", () => {
  const atlas = load("?view=time&country=博茨瓦纳");
  const records = atlas.evaluate("getItems()");
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(records.map(item => item.botswanaRegion)).size, 10);
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("Angola shows eight timeline periods before its catalogue is present", () => {
  const atlas = load("?view=time&country=安哥拉",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "安哥拉"))');
  assert.equal(atlas.node("#heading").textContent, "安哥拉服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#angola-region-filter").hidden, true);
});

test("Angola combines Kwanza region and the Ndongo-Matamba period", () => {
  const query = new URLSearchParams({ view: "time", country: "安哥拉",
    angolaRegion: "宽扎河流域", period: "恩东戈、马坦巴与罗安达" });
  const atlas = load("?" + query + "#ao-matamba-njinga-blue-wrap");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#angola-region").value, "宽扎河流域");
  assert(atlas.evaluate('getItems().some(item => item.id === "ao-matamba-njinga-blue-wrap")'));
  atlas.evaluate('setCountry("博茨瓦纳")');
  assert.equal(atlas.node("#angola-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("angolaRegion"), false);
});

test("Angola has verified dress from the coast, northern enclaves, and eastern and southern regions", () => {
  const atlas = load("?view=time&country=安哥拉");
  const records = atlas.evaluate("getItems()");
  for (const region of ["卡宾达飞地", "扎伊尔与北部刚果", "宽扎河流域", "罗安达与近郊",
    "隆达地区", "莫希科与东部高地", "本格拉与中部海岸", "纳米贝沿岸", "库内内与南部边境"]) {
    assert(records.some(item => item.angolaRegion === region), region);
  }
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(records.some(item => item.group.includes(group)), group);
  }
  assert(records.every(item => item.imageReview?.status === "verified"));
});

test("Nigeria retains its eight-period timeline when no catalogue entries are present", () => {
  const atlas = load("?view=time&country=尼日利亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "尼日利亚"))');
  assert.equal(atlas.node("#heading").textContent, "尼日利亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#nigeria-region-filter").hidden, true);
});

test("Nigeria deep links combine its geographic filter and historical period with legacy records", () => {
  const query = new URLSearchParams({ view: "time", country: "尼日利亚",
    nigeriaRegion: "贝宁城与埃多腹地", period: "区域王国与跨域贸易" });
  const atlas = load("?" + query + "#ng-edo-iyoba-beaded-crown");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#nigeria-region").value, "贝宁城与埃多腹地");
  assert(atlas.evaluate('getItems().some(item => item.id === "pre-africa-4")'));
  assert(atlas.evaluate('getItems().every(item => item.nigeriaRegion === "贝宁城与埃多腹地")'));
  atlas.evaluate('setCountry("安哥拉")');
  assert.equal(atlas.node("#nigeria-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("nigeriaRegion"), false);
});

test("Nigeria adds reviewed dress across regions and ages while retaining both original entries", () => {
  const atlas = load("?view=time&country=尼日利亚");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("ng-"));
  for (const zone of ["索科托与西北", "博尔诺与乍得湖", "乔斯高原与贝努埃河谷",
    "约鲁巴内陆", "拉各斯与西南沿海", "尼日尔河三角洲沿海", "伊博东南腹地", "卡拉巴尔与克罗斯河"]) {
    assert(added.some(item => item.nigeriaRegion === zone), zone);
  }
  for (const group of ["女性", "男性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert(added.every(item => item.imageReview?.status === "verified"));
  assert(all.some(item => item.id === "hist-ovonramwen-calabar-wrap" && item.nigeriaRegion === "卡拉巴尔与克罗斯河"));
});

test("South Africa shows eight timeline periods even without catalogue entries", () => {
  const atlas = load("?view=time&country=南非",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "南非"))');
  assert.equal(atlas.node("#heading").textContent, "南非服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#south-africa-region-filter").hidden, true);
});

test("South Africa combines a historical period and location while retaining an existing dress entry", () => {
  const query = new URLSearchParams({ view: "time", country: "南非",
    southAfricaRegion: "西开普与开普半岛", period: "石器时代与早期农牧社会" });
  const atlas = load("?" + query + "#bce-africa-3");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#south-africa-region").value, "西开普与开普半岛");
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-africa-3")'));
  atlas.evaluate('setCountry("尼日利亚")');
  assert.equal(atlas.node("#south-africa-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("southAfricaRegion"), false);
});

test("South Africa adds independently reviewed examples across ages and regions", () => {
  const atlas = load("?view=time&country=南非");
  const added = atlas.evaluate("getItems()").filter(item => item.id.startsWith("za-"));
  for (const zone of ["西开普与开普半岛", "东开普与沿海", "北开普与卡拉哈里", "夸祖鲁－纳塔尔",
    "自由邦与中部高原", "豪登与兰德矿区", "西北与高地草原", "姆普马兰加与东部低地", "林波波与北部边境"]) {
    assert(added.some(item => item.southAfricaRegion === zone), zone);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert(added.every(item => item.imageReview?.status === "verified"));
});

test("Brazil shows eight timeline periods even without catalogue records", () => {
  const atlas = load("?view=time&country=巴西",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "巴西"))');
  assert.equal(atlas.node("#heading").textContent, "巴西服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#brazil-region-filter").hidden, true);
});

test("Brazil combines the court period with its Southeast filter and restores ordinary navigation", () => {
  const query = new URLSearchParams({ view: "time", country: "巴西",
    brazilRegion: "东南部与里约－圣保罗地区", period: "葡萄牙王室迁驻与联合王国" });
  const atlas = load("?" + query + "#br-rio-chamberlain-straw-hat-1820");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#brazil-region").value, "东南部与里约－圣保罗地区");
  assert(atlas.evaluate('getItems().some(item => item.id === "br-rio-chamberlain-straw-hat-1820")'));
  atlas.evaluate('setCountry("南非")');
  assert.equal(atlas.node("#brazil-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("brazilRegion"), false);
});

test("Brazil indexes both original entries and new reviewed dress across its five macro-regions", () => {
  const atlas = load("?view=time&country=巴西");
  const all = atlas.evaluate("getItems()");
  for (const id of ["pre-america-5", "sao-paulo-2007-beaded-jumpsuit"]) {
    assert(all.some(item => item.id === id && item.brazilRegion && item.brazilPeriod), id);
  }
  const added = all.filter(item => item.id.startsWith("br-"));
  for (const zone of ["北部与亚马孙流域", "东北部与大西洋沿岸", "中西部与内陆高原",
    "东南部与里约－圣保罗地区", "南部与南方高原"]) {
    assert(added.some(item => item.brazilRegion === zone), zone);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(all.map(item => item.brazilPeriod)).size, 8);
  assert(added.every(item => item.brazilPeriod && item.imageReview?.status === "verified"));
});

test("Australia shows eight timeline periods even when the catalogue is empty", () => {
  const atlas = load("?view=time&country=澳大利亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "澳大利亚"))');
  assert.equal(atlas.node("#heading").textContent, "澳大利亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#australia-region-filter").hidden, true);
});

test("Australia combines historical period and location for the existing shell bead record", () => {
  const query = new URLSearchParams({ view: "time", country: "澳大利亚",
    australiaRegion: "西澳大利亚州与西部沿海", period: "原住民与托雷斯海峡岛民的历史" });
  const atlas = load("?" + query + "#bce-pacific-1");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#australia-region").value, "西澳大利亚州与西部沿海");
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-pacific-1")'));
  atlas.evaluate('setCountry("巴西")');
  assert.equal(atlas.node("#australia-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("australiaRegion"), false);
});

test("Australia has independently reviewed additions across its regions and age groups", () => {
  const atlas = load("?view=time&country=澳大利亚");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("au-"));
  for (const zone of ["西澳大利亚州与西部沿海", "北领地与中部内陆", "昆士兰州与东北部", "托雷斯海峡群岛",
    "南澳大利亚州与南部内陆", "新南威尔士州与东部沿海", "维多利亚州与东南部", "塔斯马尼亚州", "首都领地"]) {
    assert(added.some(item => item.australiaRegion === zone), zone);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(all.map(item => item.australiaPeriod)).size, 8);
  assert(added.every(item => item.australiaPeriod && item.imageReview?.status === "verified"));
});

test("Pakistan shows its eight historical periods even without catalogue records", () => {
  const atlas = load("?view=time&country=巴基斯坦",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "巴基斯坦"))');
  assert.equal(atlas.node("#heading").textContent, "巴基斯坦服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#pakistan-region-filter").hidden, true);
});

test("Pakistan combines a period and a region on the original Harappa record", () => {
  const query = new URLSearchParams({ view: "time", country: "巴基斯坦",
    pakistanRegion: "旁遮普与印度河东部平原", period: "早期聚落与印度河文明" });
  const atlas = load("?" + query + "#bce-asia-3");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#pakistan-region").value, "旁遮普与印度河东部平原");
  assert.equal(atlas.node("#period-jump").value, "早期聚落与印度河文明");
  assert.deepEqual(Array.from(atlas.evaluate("getItems().map(item => item.id)")), ["bce-asia-3"]);
  atlas.evaluate('setCountry("澳大利亚")');
  assert.equal(atlas.node("#pakistan-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("pakistanRegion"), false);
});

test("Pakistan retains both archaeological records and indexes reviewed examples by age and region", () => {
  const atlas = load("?view=time&country=巴基斯坦");
  const all = atlas.evaluate("getItems()");
  for (const id of ["bce-asia-2", "bce-asia-3"]) {
    assert(all.some(item => item.id === id && item.pakistanRegion && item.pakistanPeriod), id);
  }
  const added = all.filter(item => item.id.startsWith("pk-"));
  for (const zone of ["信德与印度河下游", "旁遮普与印度河东部平原", "俾路支斯坦与西南海岸",
    "开伯尔－普什图省与西北山麓", "吉尔吉特－巴尔蒂斯坦", "巴控阿扎德查谟和克什米尔", "伊斯兰堡首都区"]) {
    assert(added.some(item => item.pakistanRegion === zone), zone);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert(added.every(item => item.pakistanPeriod && item.imageReview?.status === "verified"));
});

test("United Kingdom displays nine periods before any records are available", () => {
  const atlas = load("?view=time&country=英国",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "英国"))');
  assert.equal(atlas.node("#heading").textContent, "英国服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 9);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#united-kingdom-region-filter").hidden, true);
});

test("United Kingdom filters the original embroidered chasuble by period and region", () => {
  const query = new URLSearchParams({ view: "time", country: "英国",
    ukRegion: "英格兰", period: "中世纪中后期" });
  const atlas = load("?" + query + "#pre-europe-3");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#united-kingdom-region").value, "英格兰");
  assert.equal(atlas.node("#period-jump").value, "中世纪中后期");
  assert(atlas.evaluate('getItems().some(item => item.id === "pre-europe-3")'));
  atlas.evaluate('setCountry("巴基斯坦")');
  assert.equal(atlas.node("#united-kingdom-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("ukRegion"), false);
});

test("United Kingdom catalog has reviewed additions across age groups and the four nations", () => {
  const atlas = load("?view=time&country=英国");
  const all = atlas.evaluate("getItems()");
  for (const id of ["pre-europe-3", "pre-europe-6"]) {
    assert(all.some(item => item.id === id && item.ukRegion && item.ukPeriod), id);
  }
  const added = all.filter(item => item.id.startsWith("gb-"));
  for (const region of ["英格兰", "苏格兰", "威尔士", "北爱尔兰"]) {
    assert(added.some(item => item.ukRegion === region), region);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(all.map(item => item.ukPeriod)).size, 9);
  assert(added.every(item => item.ukPeriod && item.imageReview?.status === "verified"));
});

test("Dominican Republic shows eight historical periods even when the catalogue is empty", () => {
  const atlas = load("?view=time&country=多米尼加",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "多米尼加"))');
  assert.equal(atlas.node("#heading").textContent, "多米尼加服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#dominican-republic-region-filter").hidden, true);
});

test("Dominican Republic opens the original Taíno necklace from a period and geography deep link", () => {
  const query = new URLSearchParams({ view: "time", country: "多米尼加",
    dominicanRegion: "地点未详或跨岛关联", period: "前殖民时期与泰诺文化" });
  const atlas = load("?" + query + "#pre-america-3");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#dominican-republic-region").value, "地点未详或跨岛关联");
  assert.equal(atlas.node("#period-jump").value, "前殖民时期与泰诺文化");
  assert(atlas.evaluate('getItems().some(item => item.id === "pre-america-3" && item.imageReview.status === "verified")'));
  atlas.evaluate('setCountry("英国")');
  assert.equal(atlas.node("#dominican-republic-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("dominicanRegion"), false);
});

test("Dominican Republic supplies reviewed images across its four named regions and age groups", () => {
  const atlas = load("?view=time&country=多米尼加");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("do-"));
  for (const region of ["锡瓦奥与北部海岸", "南部与西南边境", "东部与萨马纳半岛", "大圣多明各"]) {
    assert(added.some(item => item.dominicanRegion === region), region);
  }
  for (const group of ["男性", "女性", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(all.map(item => item.dominicanPeriod)).size, 8);
  assert(added.every(item => item.dominicanPeriod && item.imageReview?.status === "verified"));
});

test("United States has a separate nine-period timeline even without records", () => {
  const atlas = load("?view=time&country=美国",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "美国"))');
  assert.equal(atlas.node("#heading").textContent, "美国服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 9);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#united-states-region-filter").hidden, true);
});

test("United States deep links retain the original Fort Rock record and regional filter", () => {
  const query = new URLSearchParams({ view: "time", country: "美国",
    usRegion: "落基山、大盆地与西南", period: "早期聚落与原住民社会" });
  const atlas = load("?" + query + "#bce-america-1");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#united-states-region").value, "落基山、大盆地与西南");
  assert.equal(atlas.node("#period-jump").value, "早期聚落与原住民社会");
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-america-1")'));
  atlas.evaluate('setCountry("多米尼加")');
  assert.equal(atlas.node("#united-states-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("usRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
});

test("United States indexes reviewed additions across nine named regions, periods and ages", () => {
  const atlas = load("?view=time&country=美国");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("us-"));
  for (const region of ["东北部与大西洋中部", "东南部", "中西部与五大湖", "墨西哥湾沿岸与南部内陆",
    "大平原", "落基山、大盆地与西南", "太平洋沿岸", "阿拉斯加", "夏威夷群岛"]) {
    assert(added.some(item => item.usRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(added.map(item => item.usPeriod)).size, 9);
  assert(added.every(item => item.usPeriod && item.imageReview?.status === "verified"));
});

test("Vanuatu shows eight periods independently of current catalogue coverage", () => {
  const atlas = load("?view=time&country=瓦努阿图",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "瓦努阿图"))');
  assert.equal(atlas.node("#heading").textContent, "瓦努阿图服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#vanuatu-region-filter").hidden, true);
});

test("Vanuatu opens the original Teouma record with a period and island-group filter", () => {
  const query = new URLSearchParams({ view: "time", country: "瓦努阿图",
    vanuatuRegion: "中部群岛与埃法特", period: "拉皮塔时代与早期定居" });
  const atlas = load("?" + query + "#bce-pacific-2");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#vanuatu-region").value, "中部群岛与埃法特");
  assert.equal(atlas.node("#period-jump").value, "拉皮塔时代与早期定居");
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-pacific-2")'));
  atlas.evaluate('setCountry("美国")');
  assert.equal(atlas.node("#vanuatu-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("vanuatuRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 9);
});

test("Vanuatu has reviewed clothing records across four island groups and documented ages", () => {
  const atlas = load("?view=time&country=瓦努阿图");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("vu-"));
  for (const region of ["北部群岛与彭特科斯特", "桑托岛与马洛岛", "中部群岛与埃法特", "南部塔费阿群岛"]) {
    assert(added.some(item => item.vanuatuRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  for (const id of ["bce-pacific-2", "vu-tongoa-elders-collared-shirts-1945", "vu-erromango-natgo-aelan-dres-2009"]) {
    assert(all.some(item => item.id === id && item.vanuatuPeriod && item.imageReview?.status === "verified"), id);
  }
  assert(added.every(item => item.imageReview?.status === "verified"));
});

test("Sudan displays eleven historical periods before any records are available", () => {
  const atlas = load("?view=time&country=苏丹",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "苏丹"))');
  assert.equal(atlas.node("#heading").textContent, "苏丹服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 11);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#sudan-region-filter").hidden, true);
});

test("Sudan deep links keep the Kerma record and its regional filter", () => {
  const query = new URLSearchParams({ view: "time", country: "苏丹",
    sudanRegion: "北部尼罗河谷与沙漠", period: "克尔玛与早期尼罗河社会" });
  const atlas = load("?" + query + "#bce-africa-2");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#sudan-region").value, "北部尼罗河谷与沙漠");
  assert.equal(atlas.node("#period-jump").value, "克尔玛与早期尼罗河社会");
  assert(atlas.evaluate('getItems().some(item => item.id === "bce-africa-2")'));
  atlas.evaluate('setCountry("瓦努阿图")');
  assert.equal(atlas.node("#sudan-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("sudanRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
});

test("Sudan indexes reviewed additions across five regions and documented age groups", () => {
  const atlas = load("?view=time&country=苏丹");
  const all = atlas.evaluate("getItems()");
  const added = all.filter(item => item.id.startsWith("sd-"));
  for (const region of ["北部尼罗河谷与沙漠", "中部尼罗河与杰济拉", "东部红海沿岸与卡萨拉", "西部达尔富尔与科尔多凡", "南部蓝尼罗河与努巴山区"]) {
    assert(added.some(item => item.sudanRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "年长者"]) {
    assert(added.some(item => item.group.includes(group)), group);
  }
  assert(added.every(item => item.sudanPeriod && item.imageReview?.status === "verified"));
});

test("Solomon Islands displays its seven periods even without catalogue records", () => {
  const atlas = load("?view=time&country=所罗门群岛",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "所罗门群岛"))');
  assert.equal(atlas.node("#heading").textContent, "所罗门群岛服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#solomon-islands-region-filter").hidden, true);
});

test("Solomon Islands deep links restore date, island group and detail", () => {
  const query = new URLSearchParams({ view: "time", country: "所罗门群岛",
    solomonRegion: "拉纳尔与贝罗纳", period: "战后社会与自治进程" });
  const atlas = load("?" + query + "#sb-rennell-family-1950s");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#solomon-islands-region").value, "拉纳尔与贝罗纳");
  assert.equal(atlas.node("#period-jump").value, "战后社会与自治进程");
  atlas.evaluate('setCountry("苏丹")');
  assert.equal(atlas.node("#solomon-islands-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("solomonRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 11);
});

test("Solomon Islands groups independently reviewed records by geography and documented ages", () => {
  const atlas = load("?view=time&country=所罗门群岛");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("sb-"));
  for (const region of ["西部群岛与舒瓦瑟尔", "瓜达尔卡纳尔、中部诸岛与伊莎贝尔",
    "马莱塔与近海诸岛", "马基拉、乌拉瓦与泰莫图", "拉纳尔与贝罗纳"]) {
    assert(items.some(item => item.solomonRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.solomonPeriod)).size, 6);
  assert(items.every(item => item.solomonPeriod && item.imageReview?.status === "verified"));
});

test("Samoa exposes seven periods before any clothing records are available", () => {
  const atlas = load("?view=time&country=萨摩亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "萨摩亚"))');
  assert.equal(atlas.node("#heading").textContent, "萨摩亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#samoa-region-filter").hidden, true);
});

test("Samoa deep links restore the island filter, date and individual record", () => {
  const query = new URLSearchParams({ view: "time", country: "萨摩亚",
    samoaRegion: "乌波卢岛与阿皮亚", period: "联合国托管与走向独立" });
  const atlas = load("?" + query + "#ws-apia-hospital-infant-romper");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#samoa-region").value, "乌波卢岛与阿皮亚");
  assert.equal(atlas.node("#period-jump").value, "联合国托管与走向独立");
  atlas.evaluate('setCountry("所罗门群岛")');
  assert.equal(atlas.node("#samoa-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("samoaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Samoa has independently reviewed records across documented ages and island groups", () => {
  const atlas = load("?view=time&country=萨摩亚");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("ws-"));
  for (const region of ["乌波卢岛与阿皮亚", "萨瓦伊岛", "马诺诺岛与阿波利马海峡"]) {
    assert(items.some(item => item.samoaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.samoaPeriod)).size, 6);
  assert(items.every(item => item.samoaPeriod && item.imageReview?.status === "verified"));
});

test("Papua New Guinea exposes seven periods before catalogue records are available", () => {
  const atlas = load("?view=time&country=巴布亚新几内亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "巴布亚新几内亚"))');
  assert.equal(atlas.node("#heading").textContent, "巴布亚新几内亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#papua-new-guinea-region-filter").hidden, true);
});

test("Papua New Guinea deep links restore the record, regional and period filters", () => {
  const query = new URLSearchParams({ view: "time", country: "巴布亚新几内亚",
    pngRegion: "塞皮克河流域与马当北岸", period: "独立后的巴布亚新几内亚" });
  const atlas = load("?" + query + "#pg-angoram-gingham-infant-2001");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#papua-new-guinea-region").value, "塞皮克河流域与马当北岸");
  assert.equal(atlas.node("#period-jump").value, "独立后的巴布亚新几内亚");
  atlas.evaluate('setCountry("萨摩亚")');
  assert.equal(atlas.node("#papua-new-guinea-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("pngRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Papua New Guinea indexes reviewed entries by all periods, regions and documented ages", () => {
  const atlas = load("?view=time&country=巴布亚新几内亚");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("pg-"));
  for (const region of ["大陆中部高地", "塞皮克河流域与马当北岸", "巴布亚湾、中央省与西部低地",
    "莫罗贝、奥罗与米尔恩湾", "俾斯麦群岛、马努斯与布干维尔"]) {
    assert(items.some(item => item.pngRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.pngPeriod)).size, 7);
  assert(items.every(item => item.pngPeriod && item.imageReview?.status === "verified"));
});

test("Tanzania exposes seven periods before catalogue records are available", () => {
  const atlas = load("?view=time&country=坦桑尼亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "坦桑尼亚"))');
  assert.equal(atlas.node("#heading").textContent, "坦桑尼亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#tanzania-region-filter").hidden, true);
});

test("Tanzania deep links restore the record, region and period filters", () => {
  const query = new URLSearchParams({ view: "time", country: "坦桑尼亚",
    tanzaniaRegion: "大陆海岸与达累斯萨拉姆", period: "坦噶尼喀委任统治与托管" });
  const atlas = load("?" + query + "#tz-dar-school-white-green-1958-1960");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#tanzania-region").value, "大陆海岸与达累斯萨拉姆");
  assert.equal(atlas.node("#period-jump").value, "坦噶尼喀委任统治与托管");
  atlas.evaluate('setCountry("巴布亚新几内亚")');
  assert.equal(atlas.node("#tanzania-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("tanzaniaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Tanzania indexes reviewed records by region, period and documented ages", () => {
  const atlas = load("?view=time&country=坦桑尼亚");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("tz-"));
  for (const region of ["大陆海岸与达累斯萨拉姆", "桑给巴尔群岛", "北部高原、乞力马扎罗与坦噶",
    "大湖区与西部", "中部高原与南部高地"]) {
    assert(items.some(item => item.tanzaniaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.tanzaniaPeriod)).size, 7);
  assert(items.every(item => item.tanzaniaPeriod && item.imageReview?.status === "verified"));
});

test("Rwanda shows its seven historical stages independently of available records", () => {
  const atlas = load("?view=time&country=卢旺达",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "卢旺达"))');
  assert.equal(atlas.node("#heading").textContent, "卢旺达服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#rwanda-region-filter").hidden, true);
});

test("Rwanda restores the record, geographic filter and historical stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "卢旺达",
    rwandaRegion: "基加利", period: "独立与第一共和国" });
  const atlas = load("?" + query + "#rw-kigali-independence-student-shirts-1962");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#rwanda-region").value, "基加利");
  assert.equal(atlas.node("#period-jump").value, "独立与第一共和国");
  atlas.evaluate('setCountry("坦桑尼亚")');
  assert.equal(atlas.node("#rwanda-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("rwandaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Rwanda indexes reviewed evidence across regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=卢旺达");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("rw-"));
  for (const region of ["基加利", "中部丘陵", "南部高地与尼扬扎", "西部与基伍湖沿岸",
    "北部火山区与高地", "东部丘陵与阿卡盖拉"]) {
    assert(items.some(item => item.rwandaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.rwandaPeriod)).size, 7);
  assert(items.every(item => item.rwandaPeriod && item.imageReview?.status === "verified"));
});

test("Benin shows all seven stages without clothing records", () => {
  const atlas = load("?view=time&country=贝宁",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "贝宁"))');
  assert.equal(atlas.node("#heading").textContent, "贝宁服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#benin-region-filter").hidden, true);
});

test("Benin restores the archaeological record, region and stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "贝宁",
    beninRegion: "东北部博尔古、阿利博里与登迪", period: "早期聚落与区域王国" });
  const atlas = load("?" + query + "#bj-birnin-lafiya-neck-waist-beads-300s-500s");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#benin-region").value, "东北部博尔古、阿利博里与登迪");
  assert.equal(atlas.node("#period-jump").value, "早期聚落与区域王国");
  atlas.evaluate('setCountry("卢旺达")');
  assert.equal(atlas.node("#benin-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("beninRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Benin indexes vetted evidence from regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=贝宁");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("bj-"));
  for (const region of ["维达与西部沿海", "科托努、波多诺伏与诺库埃湖", "阿波美与祖省",
    "中部丘陵", "西北部阿塔科拉与东加", "东北部博尔古、阿利博里与登迪"]) {
    assert(items.some(item => item.beninRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.beninPeriod)).size, 7);
  assert(items.every(item => item.beninPeriod && item.imageReview?.status === "verified"));
});

test("Uganda shows seven stages independently of available clothing records", () => {
  const atlas = load("?view=time&country=乌干达",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "乌干达"))');
  assert.equal(atlas.node("#heading").textContent, "乌干达服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#uganda-region-filter").hidden, true);
});

test("Uganda restores a Busoga record, region and stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "乌干达",
    ugandaRegion: "东部布索加与埃尔贡山地", period: "两次世界大战之间与二战时期" });
  const atlas = load("?" + query + "#ug-busoga-kanzu-dark-jacket-1919");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#uganda-region").value, "东部布索加与埃尔贡山地");
  assert.equal(atlas.node("#period-jump").value, "两次世界大战之间与二战时期");
  atlas.evaluate('setCountry("贝宁")');
  assert.equal(atlas.node("#uganda-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("ugandaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Uganda indexes reviewed records across regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=乌干达");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("ug-"));
  for (const region of ["布干达、坎帕拉与中部湖岸", "东部布索加与埃尔贡山地", "西部布尼奥罗与托罗",
    "西南部安科莱与高地", "北部尼罗河流域与西尼罗", "东北部卡拉莫贾"]) {
    assert(items.some(item => item.ugandaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.ugandaPeriod)).size, 7);
  assert(items.every(item => item.ugandaPeriod && item.imageReview?.status === "verified"));
});

test("Zambia shows seven stages independently of available clothing records", () => {
  const atlas = load("?view=time&country=赞比亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "赞比亚"))');
  assert.equal(atlas.node("#heading").textContent, "赞比亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#zambia-region-filter").hidden, true);
});

test("Zambia restores a Pemba record, region and stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "赞比亚",
    zambiaRegion: "南部通加高地与赞比西河谷", period: "第三共和国时期" });
  const atlas = load("?" + query + "#zm-pemba-green-school-dress-2023");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#zambia-region").value, "南部通加高地与赞比西河谷");
  assert.equal(atlas.node("#period-jump").value, "第三共和国时期");
  atlas.evaluate('setCountry("乌干达")');
  assert.equal(atlas.node("#zambia-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("zambiaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Zambia indexes reviewed records across regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=赞比亚");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("zm-"));
  for (const region of ["西部赞比西河上游与巴罗策兰", "西北部与卡邦波河流域", "北部高地、卢阿普拉与大湖区",
    "铜带与卡富埃上游", "卢萨卡与中部高原", "东部卢安瓜河谷与高地", "南部通加高地与赞比西河谷"]) {
    assert(items.some(item => item.zambiaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.zambiaPeriod)).size, 7);
  assert(items.every(item => item.zambiaPeriod && item.imageReview?.status === "verified"));
});

test("Malawi renders seven historical stages without clothing records", () => {
  const atlas = load("?view=time&country=马拉维",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "马拉维"))');
  assert.equal(atlas.node("#heading").textContent, "马拉维服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#malawi-region-filter").hidden, true);
});

test("Malawi restores the rock-shelter record, region and stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "马拉维",
    malawiRegion: "北部高地与马拉维湖北岸", period: "早期社会与区域王国" });
  const atlas = load("?" + query + "#mw-kadawonda-cut-cowrie-600s");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#malawi-region").value, "北部高地与马拉维湖北岸");
  assert.equal(atlas.node("#period-jump").value, "早期社会与区域王国");
  atlas.evaluate('setCountry("赞比亚")');
  assert.equal(atlas.node("#malawi-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("malawiRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Malawi indexes reviewed records across regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=马拉维");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("mw-"));
  for (const region of ["北部高地与马拉维湖北岸", "马拉维湖中南岸与岛屿", "利隆圭与中部高原",
    "希雷高地、布兰太尔与松巴", "希雷河下游与南部低地", "希雷高地以东与奇尔瓦湖"]) {
    assert(items.some(item => item.malawiRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.malawiPeriod)).size, 7);
  assert(items.every(item => item.malawiPeriod && item.imageReview?.status === "verified"));
});

test("Lesotho renders seven historical stages without clothing records", () => {
  const atlas = load("?view=time&country=莱索托",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "莱索托"))');
  assert.equal(atlas.node("#heading").textContent, "莱索托服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 7);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#lesotho-region-filter").hidden, true);
});

test("Lesotho restores a highland record, region and stage from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "莱索托",
    lesothoRegion: "东部高地与塞洪洪", period: "早期聚落与高地社会" });
  const atlas = load("?" + query + "#ls-lesotho-highlands-eggshell-disc-beads");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#lesotho-region").value, "东部高地与塞洪洪");
  assert.equal(atlas.node("#period-jump").value, "早期聚落与高地社会");
  atlas.evaluate('setCountry("马拉维")');
  assert.equal(atlas.node("#lesotho-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("lesothoRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Lesotho indexes reviewed records across regions, stages and documented ages", () => {
  const atlas = load("?view=time&country=莱索托");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("ls-"));
  for (const region of ["西部低地、马塞卢与莫里贾", "西部山麓与贝雷亚", "北部山地与布塔布泰",
    "东部高地与塞洪洪", "南部低地与塞恩古河谷"]) {
    assert(items.some(item => item.lesothoRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.lesothoPeriod)).size, 7);
  assert(items.every(item => item.lesothoPeriod && item.imageReview?.status === "verified"));
});

test("Eswatini shows the eight-stage timeline without clothing records", () => {
  const atlas = load("?view=time&country=斯威士兰",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "斯威士兰"))');
  assert.equal(atlas.node("#heading").textContent, "斯威士兰服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#eswatini-region-filter").hidden, true);
});

test("Eswatini restores the Siphiso record and geographic and timeline filters", () => {
  const query = new URLSearchParams({ view: "time", country: "斯威士兰",
    eswatiniRegion: "卢邦博东部低地与山地", period: "早期聚落与史前社会" });
  const atlas = load("?" + query + "#sz-siphiso-eggshell-beads");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#eswatini-region").value, "卢邦博东部低地与山地");
  assert.equal(atlas.node("#period-jump").value, "早期聚落与史前社会");
  atlas.evaluate('setCountry("莱索托")');
  assert.equal(atlas.node("#eswatini-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("eswatiniRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 7);
});

test("Eswatini indexes independently reviewed clothes across regions and life stages", () => {
  const atlas = load("?view=time&country=斯威士兰");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("sz-"));
  for (const region of ["霍霍北部山地", "姆巴巴内、洛班巴与曼齐尼", "希塞卢韦尼南部", "卢邦博东部低地与山地"]) {
    assert(items.some(item => item.eswatiniRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.eswatiniPeriod)).size, 8);
  assert(items.every(item => item.eswatiniPeriod && item.imageReview?.status === "verified"));
});

test("Gambia shows eight historical periods without clothing records", () => {
  const atlas = load("?view=time&country=冈比亚",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "冈比亚"))');
  assert.equal(atlas.node("#heading").textContent, "冈比亚服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#gambia-region-filter").hidden, true);
});

test("Gambia restores the Wassu record and filters from a link", () => {
  const query = new URLSearchParams({ view: "time", country: "冈比亚",
    gambiaRegion: "中游河谷与詹詹布雷", period: "早期河谷社会与区域王国" });
  const atlas = load("?" + query + "#gm-wassu-vi-copper-bracelet");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#gambia-region").value, "中游河谷与詹詹布雷");
  assert.equal(atlas.node("#period-jump").value, "早期河谷社会与区域王国");
  atlas.evaluate('setCountry("斯威士兰")');
  assert.equal(atlas.node("#gambia-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("gambiaRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
});

test("Gambia indexes reviewed records across river regions, periods and documented ages", () => {
  const atlas = load("?view=time&country=冈比亚");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("gm-"));
  for (const region of ["大西洋沿岸、班珠尔与孔博", "下游河谷、北岸与下河区", "中游河谷与詹詹布雷", "上游河谷与巴塞"]) {
    assert(items.some(item => item.gambiaRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.gambiaPeriod)).size, 8);
  assert(items.every(item => item.gambiaPeriod && item.imageReview?.status === "verified"));
});

test("Sierra Leone shows eight historical periods before records exist", () => {
  const atlas = load("?view=time&country=塞拉利昂",
    'catalog.splice(0, catalog.length, ...catalog.filter(item => item.country !== "塞拉利昂"))');
  assert.equal(atlas.node("#heading").textContent, "塞拉利昂服饰时间线");
  const periods = atlas.node("#period-rail").children.slice(1);
  assert.equal(periods.length, 8);
  assert(periods.every(period => period.disabled));
  assert.equal(atlas.node("#sierra-leone-region-filter").hidden, true);
});

test("Sierra Leone deep links restore record, region and historical period", () => {
  const query = new URLSearchParams({
    view: "time", country: "塞拉利昂", sierraLeoneRegion: "地点未详或跨境记录", period: "早期社会与石雕传统",
  });
  const atlas = load("?" + query + "#sl-nomoli-rounded-cap");
  assert.equal(atlas.node("#detail").open, true);
  assert.equal(atlas.node("#sierra-leone-region").value, "地点未详或跨境记录");
  assert.equal(atlas.node("#period-jump").value, "早期社会与石雕传统");
  atlas.evaluate('setCountry("冈比亚")');
  assert.equal(atlas.node("#sierra-leone-region-filter").hidden, true);
  assert.equal(atlas.writtenUrl().searchParams.has("sierraLeoneRegion"), false);
  assert.equal(atlas.node("#period-rail").children.slice(1).length, 8);
});

test("Sierra Leone indexes reviewed clothes across regions, periods and ages", () => {
  const atlas = load("?view=time&country=塞拉利昂");
  const items = atlas.evaluate("getItems()").filter(item => item.id.startsWith("sl-"));
  const regions = ["西部半岛与弗里敦", "北部沿海、罗克尔河谷与高地", "南部博城、莫扬巴与舍布罗", "东部凯内马、科诺与凯拉洪"];
  for (const region of regions) {
    assert(items.some(item => item.sierraLeoneRegion === region), region);
  }
  for (const group of ["男性", "女性", "成人", "婴幼儿", "儿童", "青少年", "年长者"]) {
    assert(items.some(item => item.group.includes(group)), group);
  }
  assert.equal(new Set(items.map(item => item.sierraLeonePeriod)).size, 8);
  assert(items.every(item => item.sierraLeonePeriod && item.imageReview?.status === "verified"));
});
