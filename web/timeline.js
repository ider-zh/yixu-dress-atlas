"use strict";

const japanAreasOrder = ["北海道", "东北", "关东", "中部", "近畿", "中国地方", "四国", "九州", "冲绳・琉球", "地点未详"];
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

function timelinePlace(item) {
  return item.country || item.region;
}

function japanArea(item) {
  return item.japanRegion || "地点未详";
}

function timelineStage(item, country) {
  if (country === "中国") return item.dynasty;
  if (country === "日本") return item.japanPeriod;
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
