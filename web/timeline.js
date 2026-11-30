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
  ["韩国", "kr-joseon-yeongjo-dragon-robe"],
  ["埃及", "egypt-pair"],
  ["墨西哥", "tehuantepec-embroidered-ensemble"],
  ["丹麦", "egtved"],
  ["瑞典", "bocksten-wool-outfit"],
  ["土耳其", "pre-west-4"],
];
const calendarStages = [
  ["公元前", -Infinity, -1], ["1–1000 年", 1, 1000], ["1001–1500 年", 1001, 1500],
  ["1501–1799 年", 1501, 1799], ["1800–1899 年", 1800, 1899], ["1900–1945 年", 1900, 1945],
  ["1946–1999 年", 1946, 1999], ["2000 年至今", 2000, Infinity],
];

// Broad chronology for orientation. Catalog dates are stored on the records.
const historicalStageRanges = {
  "印度": indiaTimeline,
  "埃及": {
    "前王朝晚期": "约公元前 3500–3100 年",
    "早王朝": "约公元前 3100–2686 年",
    "古王国": "约公元前 2686–2181 年",
    "第一中间期": "约公元前 2181–2025 年",
    "中王国": "约公元前 2025–1700 年",
    "第二中间期": "约公元前 1700–1550 年",
    "新王国": "约公元前 1550–1069 年",
    "第三中间期": "约公元前 1069–664 年",
    "后期王朝": "约公元前 664–332 年",
    "马其顿与托勒密时期": "公元前 332–30 年",
    "罗马时期": "公元前 30 年至约公元 330 年",
    "拜占庭时期": "约公元 330–641 年",
    "拜占庭至伊斯兰早期": "跨期史料，约公元 4–9 世纪",
    "伊斯兰早期": "约公元 641–969 年",
    "法蒂玛时期": "公元 969–1171 年",
    "阿尤布时期": "公元 1171–1250 年",
    "马穆鲁克时期": "公元 1250–1517 年",
    "奥斯曼时期": "公元 1517–1805 年",
    "穆罕默德·阿里王朝": "公元 1805–1953 年",
    "共和国时期": "公元 1953 年至今",
  },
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
  "韩国": {
    "新石器时代": "约公元前 8000–1500 年",
    "青铜时代": "约公元前 1500–300 年",
    "早期铁器时代": "约公元前 3–1 世纪",
    "三国时代": "约公元前 1 世纪至公元 668 年",
    "统一新罗": "公元 676–935 年",
    "渤海": "公元 698–926 年",
    "高丽": "公元 918–1392 年",
    "朝鲜王朝": "公元 1392–1897 年",
    "大韩帝国": "公元 1897–1910 年",
    "日本殖民统治时期": "公元 1910–1945 年",
    "大韩民国": "公元 1948 年至今",
  },
  "丹麦": {
    "石器时代": "约公元前 12500–1700 年",
    "青铜时代": "约公元前 1700–500 年",
    "铁器时代": "约公元前 500 年至公元 800 年",
    "维京时代": "约公元 800–1050 年",
    "中世纪": "约公元 1051–1535 年",
    "宗教改革与早期王权": "公元 1536–1659 年",
    "绝对王权时期": "公元 1660–1848 年",
    "立宪与工业化": "公元 1849–1913 年",
    "两次世界大战时期": "公元 1914–1945 年",
    "战后与当代": "1945 年战后至今",
  },
  "挪威": {
    "青铜时代": "约公元前 1700–500 年",
    "早期与中期铁器时代": "约公元前 500 年至公元 800 年",
    "维京时代": "约公元 800–1050 年",
    "挪威中世纪": "约公元 1050–1537 年",
    "丹麦统治时期": "公元 1537–1814 年",
    "挪威与瑞典联合时期": "公元 1814–1905 年",
    "独立至二战前": "公元 1905–1940 年",
    "二战与德军占领": "公元 1940–1945 年",
    "战后与当代": "1945 年战后至今",
  },
  "印度尼西亚": {
    "早期群岛与金属器传统": "约公元前 500 年至公元 7 世纪",
    "三佛齐与中爪哇诸王国": "约公元 7–10 世纪",
    "东爪哇诸王国与满者伯夷": "约公元 10 世纪至 16 世纪初",
    "苏丹国与海上贸易": "约公元 15 世纪至 17 世纪初",
    "荷兰东印度公司与地方诸政权": "公元 1602–1799 年",
    "荷属东印度与地方诸政权": "公元 1800–1942 年",
    "日占、独立宣言与独立战争": "公元 1942–1949 年",
    "印度尼西亚共和国": "1949 年底至今",
  },
  "法国": {
    "铁器时代与高卢诸部族": "约公元前 800–52 年",
    "罗马高卢": "约公元前 52 年至公元 5 世纪末",
    "法兰克诸王朝": "约公元 5 世纪末至 987 年",
    "卡佩王朝直系": "公元 987–1328 年",
    "瓦卢瓦与中世纪晚期": "公元 1328 年至 15 世纪末",
    "法国文艺复兴与宗教战争": "约公元 15 世纪末至 1610 年",
    "波旁王朝与旧制度": "公元 1610–1789 年",
    "大革命与第一帝国": "公元 1789–1815 年",
    "复辟王朝至第二帝国": "公元 1815–1870 年",
    "第三共和国早期": "公元 1870–1914 年",
    "两次世界大战时期": "公元 1914–1945 年",
    "战后与当代": "1945 年战后至今",
  },
  "伊朗": {
    "埃兰与早期伊朗": "约公元前 3000–550 年",
    "阿契美尼德王朝": "约公元前 550–330 年",
    "希腊化与帕提亚时期": "约公元前 330 年至公元 224 年",
    "萨珊王朝": "公元 224–651 年",
    "早期伊斯兰诸政权": "约公元 651–1037 年",
    "塞尔柱与同时期诸政权": "约公元 1037–1220 年代",
    "蒙古征服、伊儿汗与后续诸王朝": "约公元 1220 年代至 1501 年",
    "萨法维王朝": "公元 1501–1722 年（王朝余续至 1736 年）",
    "阿夫沙尔与赞德时期": "约公元 1736–1794 年",
    "卡扎尔王朝": "约公元 1794–1925 年",
    "巴列维王朝": "公元 1925–1979 年",
    "伊斯兰共和国时期": "公元 1979 年至今",
  },
  "荷兰": {
    "史前时期": "约公元前 5300 年至公元前 1 世纪",
    "罗马边境时期": "约公元前 1 世纪至公元 5 世纪",
    "中世纪早期": "约公元 5–10 世纪",
    "中世纪城市与诸领地": "约公元 1000–1430 年",
    "勃艮第与哈布斯堡时期": "约公元 1430–1588 年",
    "联省共和国": "公元 1588–1795 年",
    "巴达维亚与法兰西时期": "公元 1795–1813 年",
    "王国与工业化": "公元 1813–1913 年",
    "世界大战与战间期": "公元 1914–1945 年",
    "战后与当代": "1945 年战后至今",
  },
  "土耳其": {
    "新石器与铜石并用时代": "约公元前 10000–3000 年",
    "青铜时代与赫梯": "约公元前 3000–1200 年",
    "铁器时代与弗里吉亚": "约公元前 1200–550 年",
    "波斯与希腊化时期": "约公元前 550 年至公元前 1 世纪",
    "罗马安纳托利亚": "约公元前 1 世纪至公元 4 世纪",
    "拜占庭时期": "公元 4 世纪至 1453 年",
    "安纳托利亚塞尔柱与诸侯国": "约公元 11–15 世纪",
    "奥斯曼古典时期": "约公元 14–18 世纪末",
    "奥斯曼晚期": "公元 19 世纪至 1922 年",
    "共和时期": "公元 1923 年至今",
  },
  "瑞典": {
    "石器时代": "约公元前 12000–1700 年",
    "青铜时代": "约公元前 1700–500 年",
    "铁器时代前段": "约公元前 500 年至公元 800 年",
    "维京时代": "约公元 800–1100 年",
    "中世纪": "约公元 1100–1523 年",
    "瓦萨王朝": "公元 1523–1611 年",
    "大国时代": "公元 1611–1718 年",
    "自由时代与古斯塔夫时代": "公元 1719–1809 年",
    "立宪与工业化": "公元 1809–1913 年",
    "两次世界大战时期": "公元 1914–1945 年",
    "战后与当代": "1945 年战后至今",
  },
  "墨西哥": {
    "史前狩猎采集": "公元前 2500 年以前",
    "前古典期": "约公元前 2500 年至公元 200 年",
    "古典期": "约公元 200–900 年",
    "后古典期": "约公元 900–1521 年",
    "征服与新西班牙": "公元 1521–1810 年",
    "独立战争": "公元 1810–1821 年",
    "独立与建国": "公元 1821–1876 年",
    "波菲里奥时期": "公元 1876–1911 年",
    "墨西哥革命": "约公元 1910–1920 年",
    "革命后重建": "公元 1920–1939 年",
    "20 世纪中后期": "公元 1940–1999 年",
    "当代": "公元 2000 年至今",
  },
};
const chronologyNotes = {
  "挪威": "按现今挪威地理索引，条目分别说明出土、制作、着装或图像地点。史前与中世纪边界为导航约数。萨米服饰按个案所涉社群和地点收录，萨米传统及萨普米文化区跨越现代国界。零条目的时期仍会显示。",
  "印度尼西亚": "按今印度尼西亚的岛屿与群岛索引，历史政权边界、贸易网络与今日国界不同。王国、苏丹国及地方政权长期并存；殖民时期标签只是导航。独立于 1945 年宣告，1949 年荷兰移交主权。零条目的阶段仍会显示。",
  "法国": "本轮按法国欧洲本土的今地理索引。高卢、罗马和法兰克时期的疆域与今法国不同，地方政权、服饰传统与导览分期可以交叠。条目注明地点是制作地、穿用地、出土地还是图像场景。零条目的时期仍会显示。",
  "伊朗": "按今伊朗地理索引。古代政权范围与今国界不同，地方政权和服饰传统可并存。分期用于导览，实际断代及地点性质见条目，零条目的时期仍会显示。",
  "荷兰": "本时间线按今荷兰欧洲本土地理索引。历史政权范围随时期变化，各地纳入勃艮第领地的时间不同。1945 年条目按战时或战后场景归组，零条目的时期仍会显示。",
  "土耳其": "按今土耳其境内地点索引。古代政权范围不同，拜占庭、塞尔柱诸侯国与奥斯曼时期部分重叠。卡片标明出土地、使用地或史料所标地区。零条目的时期仍在时间轴上显示。",
  "瑞典": "按今瑞典地理索引，出土地、穿用地或人物所属地区见条目。维京时代是铁器时代末段，在此单列。工业化为渐进过程，近代边界仅供导航。零条目的时期仍在时间线上显示。",
  "丹麦": "地区按今丹麦本土索引。出土地、图中地点、服饰所属地区或历史旧藏地见各条目。史前分期采用丹麦国家博物馆年表，中世纪起参照《丹麦史一百讲》分期。1945 年依战时或战后场景归组。",
  "印度": "各地政权与服饰传统并行发展，分期可重叠。吠陀时期暂缺有实物或图像支持的穿着条目。",
  "韩国": "收录朝鲜半岛及周边相关政权的服饰史料。各时期可并存，图录地点注明实际出土地或图像所涉地点。",
  "中国": "分期为概略范围，部分朝代与历史时期并存。",
  "日本": "分期为概略范围，考古时期可因地区而异。",
  "埃及": "分期为概略范围，古代分期在不同年表中略有出入。时代标签依据馆藏定年或历史背景，跨期史料另有标注。",
  "墨西哥": "前古典期至后古典期采用中部美洲考古分期，北部个案沿用当地断代。1521 年标记特诺奇蒂特兰陷落。部分时期交叠，条目保留史料原有断代。",
};
const chronologySources = {
  "挪威": [
    ["《挪威大百科全书》· 挪威历史总览", "https://snl.no/Oversikt_over_Norges_historie"],
    ["《挪威大百科全书》· 挪威青铜时代", "https://snl.no/bronsealderen_i_Norge"],
    ["《挪威大百科全书》· 挪威铁器时代", "https://snl.no/Jernalderen_i_Norge"],
    ["《挪威大百科全书》· 1815–1905 年历史", "https://snl.no/Norges_historie_fra_1815_til_1905"],
  ],
  "印度尼西亚": [
    ["大都会艺术博物馆 · 东南亚公元 500–1000 年", "https://www.metmuseum.org/toah/ht/06/sse.html"],
    ["大英百科全书 · 印度尼西亚历史", "https://www.britannica.com/place/Indonesia/History"],
    ["夏威夷大学出版社 · 东印度群岛简明年表", "https://www.degruyterbrill.com/document/doi/10.1515/9780824839116-004/html"],
  ],
  "法国": [
    ["法国国家考古博物馆 · 铁器时代", "https://musee-archeologienationale.fr/collection/periode/ages-du-fer"],
    ["法国国家考古博物馆 · 罗马高卢", "https://musee-archeologienationale.fr/la-gaule-romaine"],
    ["大都会艺术博物馆 · 500–1000 年的法国", "https://www.metmuseum.org/toah/ht/06/euwf.html"],
    ["大都会艺术博物馆 · 1400–1600 年的法国", "https://www.metmuseum.org/toah/ht/08/euwf.html"],
    ["法国国民议会 · 法国历史与议会史", "https://www.assemblee-nationale.fr/dyn/histoire-et-patrimoine"],
  ],
  "伊朗": [
    ["《伊朗百科全书》· 古代伊朗历史年表", "https://www.iranicaonline.org/articles/chronology-of-iranian-history-part-1/"],
    ["大都会艺术博物馆 · 1000–1400 年的伊朗", "https://www.metmuseum.org/toah/ht/07/wai.html"],
    ["大都会艺术博物馆 · 1400–1600 年的伊朗", "https://www.metmuseum.org/toah/ht/08/wai.html"],
    ["大都会艺术博物馆 · 1600–1800 年的伊朗", "https://www.metmuseum.org/toah/ht/09/wai.html"],
    ["《伊朗百科全书》· 萨法维和卡扎尔时期服饰", "https://www.iranicaonline.org/articles/clothing-x/"],
  ],
  "荷兰": [
    ["荷兰文化遗产局 · 史前及历史考古分期", "https://repository.officiele-overheidspublicaties.nl/Datacollecties/2025/dc-2025-20402/1/bijlage/dc-2025-20402.pdf"],
    ["《荷兰历史纲要》· 分期与历史事件", "https://www.canonvannederland.nl/nl/media/attachment/2022/3/8/142040.pdf"],
    ["大都会艺术博物馆 · 勃艮第尼德兰", "https://www.metmuseum.org/en/essays/burgundian-netherlands-court-life-and-patronage"],
    ["剑桥大学出版社 · 近代早期荷兰年表", "https://assets.cambridge.org/97811071/25810/frontmatter/9781107125810_frontmatter.pdf"],
  ],
  "土耳其": [
    ["联合国教科文组织 · 恰塔霍裕克新石器遗址", "https://whc.unesco.org/en/list/1405/"],
    ["联合国教科文组织 · 戈尔迪翁提名档案及安纳托利亚分期", "https://whc.unesco.org/document/186542"],
    ["大都会艺术博物馆 · 安纳托利亚与高加索，1000–1400 年", "https://www.metmuseum.org/toah/ht/07/waa.html"],
  ],
  "瑞典": [
    ["瑞典历史博物馆 · 石器、青铜与铁器时代", "https://historiska.se/en/explore-history/history-hub/the-oldest-metals/"],
    ["瑞典议会 · 1523 年以来的历史年表", "https://www.riksdagen.se/sv/aktuellt/fran-kungamakt-till-folkstyre/besluten-som-forandrade-sverige/"],
  ],
  "丹麦": [
    ["丹麦国家博物馆 · 史前年代与实物", "https://en.natmus.dk/historical-knowledge/denmark/prehistoric-period-until-1050-ad/"],
    ["奥胡斯大学出版社《丹麦史一百讲》年表 · Lex", "https://lex.dk/Tidslinje_for_100_Danmarkshistorier"],
  ],
  "印度": [
    ["联合国教科文组织 · 多拉维拉遗址", "https://whc.unesco.org/en/list/1645/"],
    ["印度英迪拉·甘地国立开放大学 · 吠陀文化", "https://egyankosh.ac.in/bitstream/123456789/115655/3/Unit-3.pdf"],
    ["大都会艺术博物馆 · 南亚历史年表", "https://www.metmuseum.org/toah/chronology"],
    ["维多利亚与阿尔伯特博物馆 · 印度纺织品", "https://www.vam.ac.uk/articles/indian-textiles"],
  ],
  "埃及": [
    ["伦敦大学学院古埃及年表", "https://www.ucl.ac.uk/museums-static/digitalegypt/chronology/index.html"],
    ["芝加哥大学古埃及年表", "https://oi.uchicago.edu/sites/default/files/uploads/shared/docs/oimp39.pdf"],
    ["大都会艺术博物馆埃及年表", "https://www.metmuseum.org/toah/ht/06/afe.html"],
    ["中世纪埃及年表", "https://www.metmuseum.org/toah/ht/07/afe.html"],
    ["奥斯曼时期埃及年表", "https://www.metmuseum.org/toah/ht/09/afe.html"],
    ["埃及旅游与文物部近代分期", "https://egymonuments.gov.eg/en/historical-periods/muhammad-ali-dynasty-khedival-period/"],
  ],
  "日本": [
    ["日本博历史分期", "https://japanculturalexpo.ntj.jac.go.jp/en/article/feature/202509_index/"],
    ["日本国立印刷局年号资料", "https://www.npb.go.jp/en/products/gazette/books/kanpo_history.html"],
  ],
  "中国": [
    ["大都会艺术博物馆中国年表", "https://www.metmuseum.org/toah/hd/chem/hd_chem.htm"],
    ["华盛顿大学出版社中国朝代年表", "https://uw.manifoldapp.org/read/d332dd96-5a42-480b-98c2-5693df4642ef/section/df464c0c-3cc7-4c96-81c5-9df3a1e9e015"],
  ],
  "韩国": [
    ["韩国国立中央博物馆史前与古代展厅", "https://www.museum.go.kr/ENG/contents/E0201030200.do?showHallId=760&showroomCode=DM0003"],
    ["韩国国立大邱博物馆早期铁器时代展厅", "https://daegu.museum.go.kr/eng/sub02_01_01_03.do"],
    ["韩国国立民俗博物馆历史年表", "https://www.nfm.go.kr/k-box/ui/annyeong/history.do?lang=en"],
    ["大都会艺术博物馆《新罗：韩国的黄金王国》年表", "https://resources.metmuseum.org/resources/metpublications/pdf/Silla_Koreas_Golden_Kingdom.pdf"],
  ],
  "墨西哥": [
    ["墨西哥国家人类学与历史研究所考古分期", "https://proyectos2020.inah.gob.mx/Proyectos/data/avancesAdjuntos/11611_Realizado.pdf"],
    ["大都会艺术博物馆征服时期年表", "https://www.metmuseum.org/toah/ht/08/canm"],
    ["墨西哥国家革命史研究所年表", "https://inehrm.gob.mx/es/inehrm/Cronologias"],
    ["美国国会图书馆墨西哥革命年表", "https://loc.gov/exhibits/mexican-revolution-and-the-united-states/timeline-sp.html"],
    ["墨西哥国家革命史研究所革命后年表", "https://www.inehrm.gob.mx/work/models/inehrm/Resource/437/1/images/posrevolucion_estabilidad.pdf"],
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

const periodFields = {
  "中国": "dynasty", "日本": "japanPeriod", "韩国": "koreaPeriod",
  "印度": "indiaPeriod", "埃及": "egyptPeriod", "墨西哥": "mexicoPeriod", "丹麦": "denmarkPeriod", "瑞典": "swedenPeriod", "土耳其": "turkeyPeriod", "荷兰": "netherlandsPeriod", "伊朗": "iranPeriod", "法国": "francePeriod", "印度尼西亚": "indonesiaPeriod", "挪威": "norwayPeriod",
};

function catalogPeriod(item) {
  return item[periodFields[timelinePlace(item)]];
}

function timelineStage(item, country) {
  if (periodFields[country]) return item[periodFields[country]];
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
