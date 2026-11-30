"use strict";

const japanAreasOrder = ["北海道", "东北", "关东", "中部", "近畿", "中国地方", "四国", "九州", "冲绳・琉球", "地点未详"];
const indiaRegionsOrder = ["印度北部", "印度西部", "印度中部", "印度东部", "印度东北部", "印度南部", "德干高原", "地点未详"];
const indiaTimeline = {
  "印度河文明": "约公元前 3300–1300 年",
  "吠陀时期": "约公元前 1500–600 年",
  "早期国家与孔雀、巽伽时代": "约公元前 600 年至公元 1 世纪",
  "贵霜与南部早期王国": "约公元前 1 世纪至公元 4 世纪",
  "笈多及同时期诸王国": "约公元 4–7 世纪",
  "区域王国与早期中世纪": "约公元 7–13 世纪",
  "苏丹国与毗奢耶那伽": "约公元 13–16 世纪",
  "莫卧儿及同时期地方政权": "约公元 16–19 世纪中叶",
  "殖民扩张与英属印度": "约公元 18 世纪中叶至 1947 年",
  "独立后与当代": "公元 1947 年至今",
};
const indiaPeriodOptions = Object.keys(indiaTimeline);

const featuredPlaces = [
  ["中国", "china-tang-dunhuang-lady-wang"],
  ["日本", "japan-heian-genji-takekawa-layered-robes"],
  ["埃及", "egypt-pair"],
  ["墨西哥", "tehuantepec-embroidered-ensemble"],
];
const calendarStages = [
  ["公元前", -Infinity, -1], ["1–1000 年", 1, 1000], ["1001–1500 年", 1001, 1500],
  ["1501–1799 年", 1501, 1799], ["1800–1899 年", 1800, 1899], ["1900–1945 年", 1900, 1945],
  ["1946–1999 年", 1946, 1999], ["2000 年至今", 2000, Infinity],
];

// Broad chronology for orientation. Catalog dates are stored on the records.
const historicalStageRanges = {
  "印度": indiaTimeline,
  "日本": {
    "绳文": "约公元前 13000–900 年",
    "弥生": "约公元前 900 年至公元 300 年",
    "古坟": "约公元 250–700 年",
    "飞鸟": "约公元 538–710 年",
    "奈良": "公元 710–794 年",
    "平安": "公元 794–1185 年",
    "镰仓": "约公元 1185–1333 年",
    "室町": "约公元 1336–1573 年",
    "安土桃山": "约公元 1573–1603 年",
    "江户": "公元 1603–1868 年",
    "明治": "公元 1868–1912 年",
    "大正": "公元 1912–1926 年",
    "昭和": "公元 1926–1989 年",
    "平成": "公元 1989–2019 年",
    "令和": "公元 2019 年至今",
  },
  "中国": {
    "先秦": "公元前 221 年以前",
    "商": "约公元前 1600–1046 年",
    "西周": "约公元前 1046–771 年",
    "春秋": "公元前 770–476 年",
    "战国": "公元前 475–221 年",
    "秦": "公元前 221–207 年",
    "汉": "公元前 206 年至公元 220 年",
    "西汉": "公元前 206 年至公元 9 年",
    "东汉": "公元 25–220 年",
    "魏晋": "公元 220–420 年",
    "南北朝": "公元 420–589 年",
    "隋": "公元 581–618 年",
    "唐": "公元 618–907 年",
    "吐蕃": "约公元 7–9 世纪",
    "五代十国": "约公元 907–979 年",
    "辽": "公元 907–1125 年",
    "北宋": "公元 960–1127 年",
    "西夏": "公元 1038–1227 年",
    "大理": "公元 937–1253 年",
    "南宋": "公元 1127–1279 年",
    "金": "公元 1115–1234 年",
    "元": "公元 1271–1368 年",
    "明": "公元 1368–1644 年",
    "清": "公元 1644–1912 年",
    "晚清至20世纪初": "约公元 19 世纪后期至 20 世纪初",
    "民国": "公元 1912–1949 年",
    "20世纪中叶": "约公元 20 世纪中叶",
  },
};
const chronologySources = {
  "印度": [
    ["联合国教科文组织 · 多拉维拉遗址", "https://whc.unesco.org/en/list/1645/"],
    ["印度英迪拉·甘地国立开放大学 · 吠陀文化", "https://egyankosh.ac.in/bitstream/123456789/115655/3/Unit-3.pdf"],
    ["大都会艺术博物馆 · 南亚历史年表", "https://www.metmuseum.org/toah/chronology"],
    ["维多利亚与阿尔伯特博物馆 · 印度纺织品", "https://www.vam.ac.uk/articles/indian-textiles"],
  ],
  "日本": [
    ["日本博历史分期", "https://japanculturalexpo.ntj.jac.go.jp/en/article/feature/202509_index/"],
    ["日本国立印刷局年号资料", "https://www.npb.go.jp/en/products/gazette/books/kanpo_history.html"],
  ],
  "中国": [
    ["大都会艺术博物馆中国年表", "https://www.metmuseum.org/toah/hd/chem/hd_chem.htm"],
    ["华盛顿大学出版社中国朝代年表", "https://uw.manifoldapp.org/read/d332dd96-5a42-480b-98c2-5693df4642ef/section/df464c0c-3cc7-4c96-81c5-9df3a1e9e015"],
  ],
};

function historicalStageRange(country, period) {
  return historicalStageRanges[country]?.[period] || "";
}

function timelinePlace(item) {
  return item.country || item.region;
}

function japanArea(item) {
  return item.japanRegion || "地点未详";
}

function timelineStage(item, country) {
  if (country === "中国") return item.dynasty;
  if (country === "日本") return item.japanPeriod;
  if (country === "印度") return item.indiaPeriod;
  return calendarStages.find(([, from, to]) => item.date >= from && item.date <= to)?.[0];
}

function showYear(year) {
  return year < 0 ? "前 " + Math.abs(year) + " 年" : year + " 年";
}

function timeRange(items) {
  const start = Math.min(...items.map(item => item.yearRange?.[0] ?? item.date));
  const end = Math.max(...items.map(item => item.yearRange?.[1] ?? item.date));
  return start === end ? showYear(start) : showYear(start) + " – " + showYear(end);
}
