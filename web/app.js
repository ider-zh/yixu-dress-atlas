"use strict";
const $=s=>document.querySelector(s);
const markers=[["欧洲",9,51],["北非",28,27],["东非",40,-5],["东亚",137,37],["北美",-99,40],["美洲",-76,8],["北美洲",-110,57],["南美洲",-67,-21],["非洲",22,4],["东亚与东南亚",110,8],["南亚、西亚与高加索",63,24],["亚洲",95,49],["大洋洲",155,-23],["西非",-8,12],["格陵兰与北极",-44,71]];
const chinaChapter="中国历代";
const japanChapter="日本历代";
const frontierChapter="边疆服饰";
const dynastyOptions=["先秦","商","西周","春秋","战国","秦","汉","西汉","东汉","魏晋","南北朝","隋","唐","吐蕃","五代十国","辽","大理","北宋","西夏","金","南宋","元","明","清","晚清至20世纪初","民国","20世纪中叶"];
const chinaRegionOptions=["东北","华北","西北","华东","华中","华南","西南","地点未详"];
const japanPeriodOptions=["绳文","弥生","古坟","飞鸟","奈良","平安","镰仓","室町","安土桃山","江户","明治","大正","昭和","平成","令和","跨时期"];
const views={
 time:{title:"服饰时间线",label:"国家与地区",hint:"从国家或地区进入，再沿时间线查找有史料的穿着。",choices:["全部时期",chinaChapter,frontierChapter,japanChapter,"区域史前","古埃及","近现代","公元前证据","工业革命前"]},
 region:{title:"地区地图",label:"地域与交流",hint:"选择区域，查看服装的制作、穿用、设计或出土记录。地图标记代表区域入口。",choices:["全部地区",...markers.map(([region])=>region)]},
 design:{title:"设计索引",label:"设计与穿着",hint:"从一件衣服的用途、轮廓或结构开始。没有特定年代和地区的穿搭也可在这里找到。",choices:["全部设计","当代穿搭","海滨","通勤","户外","围裹","裙装","皮革","图案","结构","考古与馆藏证据","历史图画","历史照片","出土衣物","馆藏成衣","俑像与雕刻","民族服饰"]}};
const notes={[japanChapter]:"按时期浏览日本列岛的穿着。年代和地点以出土、制作或图像记录为依据。",[chinaChapter]:"朝代和地区可组合筛选。地区按今天的地理位置归类，地点的性质见条目详情。",[frontierChapter]:"从出土衣物、历史图像和馆藏成衣浏览各地的穿着。地区按今天的地理位置索引。","区域史前":"本章包含阿尔卑斯铜石并用时代、丹麦青铜时代和奥地利铁器时代的个案。各地年代独立。","古埃及":"按埃及历史分期浏览成衣、雕像、壁画和档案照片。各件史料的年代与地点见详情。","近现代":"这一章并列不同地区有年代可考的作品、设计交流与穿着风格。","当代穿搭":"衣绪原创搭配示例。按场景与结构浏览，适合与后续接入的衣橱期数并列。"};
const detail=$("#detail");
const state = {
  view: "time", selection: "全部时期", country: "", period: "",
  chinaRegion: "", japanArea: "", indiaRegion: "", denmarkRegion: "", swedenRegion: "", turkeyRegion: "", netherlandsRegion: "", iranRegion: "", franceRegion: "", indonesiaRegion: "", norwayRegion: "", peruRegion: "", cambodiaRegion: "", finlandRegion: "", newZealandRegion: "", greeceRegion: "", spainRegion: "", portugalRegion: "", belgiumRegion: "", czechRegion: "", austriaRegion: "", hungaryRegion: "", polandRegion: "", colombiaRegion: "", vietnamRegion: "", thailandRegion: "", romaniaRegion: "", swissRegion: "", croatiaRegion: "", irelandRegion: "", icelandRegion: "", philippinesRegion: "", ukraineRegion: "", georgiaRegion: "", bulgariaRegion: "", mongoliaRegion: "", uzbekistanRegion: "", armeniaRegion: "", chileRegion: "", moroccoRegion: "", ghanaRegion: "", guatemalaRegion: "", tunisiaRegion: "", sriLankaRegion: "", senegalRegion: "", maliRegion: "", laosRegion: "", algeriaRegion: "", madagascarRegion: "", boliviaRegion: "", malaysiaRegion: "", kenyaRegion: "", estoniaRegion: "", lithuaniaRegion: "", latviaRegion: "", slovakiaRegion: "", serbiaRegion: "", bangladeshRegion: "", panamaRegion: "", bhutanRegion: "", uruguayRegion: "", cyprusRegion: "", sudanRegion: "", vanuatuRegion: "", maltaRegion: "", paraguayRegion: "", albaniaRegion: "", ecuadorRegion: "", sloveniaRegion: "", bosniaRegion: "", macedoniaRegion: "", montenegroRegion: "", moldovaRegion: "", kyrgyzstanRegion: "", kazakhstanRegion: "", turkmenistanRegion: "", tajikistanRegion: "", germanyRegion: "", canadaRegion: "", argentinaRegion: "", omanRegion: "", iraqRegion: "", tongaRegion: "", syriaRegion: "", jordanRegion: "", lebanonRegion: "", yemenRegion: "", afghanistanRegion: "", azerbaijanRegion: "", mozambiqueRegion: "", zimbabweRegion: "", namibiaRegion: "", botswanaRegion: "", angolaRegion: "", usRegion: "", sudanRegion: "", solomonRegion: "", samoaRegion: "", pngRegion: "", tanzaniaRegion: "", rwandaRegion: "", beninRegion: "", ugandaRegion: "", zambiaRegion: "", malawiRegion: "", lesothoRegion: "", eswatiniRegion: "", gambiaRegion: "", sierraLeoneRegion: "", vanuatuRegion: "", dominicanRegion: "", ukRegion: "", pakistanRegion: "", australiaRegion: "", brazilRegion: "", southAfricaRegion: "", nigeriaRegion: "", congoKinshasaRegion: "", cameroonRegion: "", cubaRegion: "", saudiRegion: "", russiaRegion: "", jamaicaRegion: "", fijiRegion: "", myanmarRegion: "", ethiopiaRegion: "", nepalRegion: "", who: "全部人群", q: "",
};
const inJapanChapter = () => state.view === "time" && state.country === "日本";
const inDenmarkTimeline = () => state.view === "time" && state.country === "丹麦";
const inCambodiaTimeline = () => state.view === "time" && state.country === "柬埔寨";
const inFinlandTimeline = () => state.view === "time" && state.country === "芬兰";
const inNewZealandTimeline = () => state.view === "time" && state.country === "新西兰";
const inGreeceTimeline = () => state.view === "time" && state.country === "希腊";
const inSpainTimeline = () => state.view === "time" && state.country === "西班牙";
const inPortugalTimeline = () => state.view === "time" && state.country === "葡萄牙";
const inCzechTimeline = () => state.view === "time" && state.country === "捷克";
const inAustriaTimeline = () => state.view === "time" && state.country === "奥地利";
const inHungaryTimeline = () => state.view === "time" && state.country === "匈牙利";
const inPolandTimeline = () => state.view === "time" && state.country === "波兰";
const inColombiaTimeline = () => state.view === "time" && state.country === "哥伦比亚";
const inVietnamTimeline = () => state.view === "time" && state.country === "越南";
const inThailandTimeline = () => state.view === "time" && state.country === "泰国";
const inRomaniaTimeline = () => state.view === "time" && state.country === "罗马尼亚";
const inSwissTimeline = () => state.view === "time" && state.country === "瑞士";
const inCroatiaTimeline = () => state.view === "time" && state.country === "克罗地亚";
const inIrelandTimeline = () => state.view === "time" && state.country === "爱尔兰";
const inIcelandTimeline = () => state.view === "time" && state.country === "冰岛";
const inPhilippinesTimeline = () => state.view === "time" && state.country === "菲律宾";
const inUkraineTimeline = () => state.view === "time" && state.country === "乌克兰";
const inGeorgiaTimeline = () => state.view === "time" && state.country === "格鲁吉亚";
const inBulgariaTimeline = () => state.view === "time" && state.country === "保加利亚";
const inMongoliaTimeline = () => state.view === "time" && state.country === "蒙古国";
const inUzbekistanTimeline = () => state.view === "time" && state.country === "乌兹别克斯坦";
const inArmeniaTimeline = () => state.view === "time" && state.country === "亚美尼亚";
const inChileTimeline = () => state.view === "time" && state.country === "智利";
const inMoroccoTimeline = () => state.view === "time" && state.country === "摩洛哥";
const inGhanaTimeline = () => state.view === "time" && state.country === "加纳";
const inGuatemalaTimeline = () => state.view === "time" && state.country === "危地马拉";
const inTunisiaTimeline = () => state.view === "time" && state.country === "突尼斯";
const inSriLankaTimeline = () => state.view === "time" && state.country === "斯里兰卡";
const inSenegalTimeline = () => state.view === "time" && state.country === "塞内加尔";
const inMaliTimeline = () => state.view === "time" && state.country === "马里";
const inLaosTimeline = () => state.view === "time" && state.country === "老挝";
const inAlgeriaTimeline = () => state.view === "time" && state.country === "阿尔及利亚";
const inMadagascarTimeline = () => state.view === "time" && state.country === "马达加斯加";
const inBoliviaTimeline = () => state.view === "time" && state.country === "玻利维亚";
const inMalaysiaTimeline = () => state.view === "time" && state.country === "马来西亚";
const inKenyaTimeline = () => state.view === "time" && state.country === "肯尼亚";
const inEstoniaTimeline = () => state.view === "time" && state.country === "爱沙尼亚";
const inLithuaniaTimeline = () => state.view === "time" && state.country === "立陶宛";
const inLatviaTimeline = () => state.view === "time" && state.country === "拉脱维亚";
const inSlovakiaTimeline = () => state.view === "time" && state.country === "斯洛伐克";
const inSerbiaTimeline = () => state.view === "time" && state.country === "塞尔维亚";
const inBangladeshTimeline = () => state.view === "time" && state.country === "孟加拉国";
const inPanamaTimeline = () => state.view === "time" && state.country === "巴拿马";
const inBhutanTimeline = () => state.view === "time" && state.country === "不丹";
const inUruguayTimeline = () => state.view === "time" && state.country === "乌拉圭";
const inCyprusTimeline = () => state.view === "time" && state.country === "塞浦路斯";
const inMaltaTimeline = () => state.view === "time" && state.country === "马耳他";
const inParaguayTimeline = () => state.view === "time" && state.country === "巴拉圭";
const inAlbaniaTimeline = () => state.view === "time" && state.country === "阿尔巴尼亚";
const inEcuadorTimeline = () => state.view === "time" && state.country === "厄瓜多尔";
const inSloveniaTimeline = () => state.view === "time" && state.country === "斯洛文尼亚";
const inBosniaTimeline = () => state.view === "time" && state.country === "波斯尼亚和黑塞哥维那";
const inMacedoniaTimeline = () => state.view === "time" && state.country === "北马其顿";
const inMontenegroTimeline = () => state.view === "time" && state.country === "黑山";
const inMoldovaTimeline = () => state.view === "time" && state.country === "摩尔多瓦";
const inKyrgyzstanTimeline = () => state.view === "time" && state.country === "吉尔吉斯斯坦";
const inKazakhstanTimeline = () => state.view === "time" && state.country === "哈萨克斯坦";
const inTurkmenistanTimeline = () => state.view === "time" && state.country === "土库曼斯坦";
const inTajikistanTimeline = () => state.view === "time" && state.country === "塔吉克斯坦";
const inGermanyTimeline = () => state.view === "time" && state.country === "德国";
const inCanadaTimeline = () => state.view === "time" && state.country === "加拿大";
const inArgentinaTimeline = () => state.view === "time" && state.country === "阿根廷";
const inOmanTimeline = () => state.view === "time" && state.country === "阿曼";
const inIraqTimeline = () => state.view === "time" && state.country === "伊拉克";
const inTongaTimeline = () => state.view === "time" && state.country === "汤加";
const inSyriaTimeline = () => state.view === "time" && state.country === "叙利亚";
const inJordanTimeline = () => state.view === "time" && state.country === "约旦";
const inLebanonTimeline = () => state.view === "time" && state.country === "黎巴嫩";
const inYemenTimeline = () => state.view === "time" && state.country === "也门";
const inAfghanistanTimeline = () => state.view === "time" && state.country === "阿富汗";
const inAzerbaijanTimeline = () => state.view === "time" && state.country === "阿塞拜疆";
const inMozambiqueTimeline = () => state.view === "time" && state.country === "莫桑比克";
const inZimbabweTimeline = () => state.view === "time" && state.country === "津巴布韦";
const inNamibiaTimeline = () => state.view === "time" && state.country === "纳米比亚";
const inBotswanaTimeline = () => state.view === "time" && state.country === "博茨瓦纳";
const inAngolaTimeline = () => state.view === "time" && state.country === "安哥拉";
const inUsTimeline = () => state.view === "time" && state.country === "美国";
const inSudanTimeline = () => state.view === "time" && state.country === "苏丹";
const inSolomonTimeline = () => state.view === "time" && state.country === "所罗门群岛";
const inSamoaTimeline = () => state.view === "time" && state.country === "萨摩亚";
const inPngTimeline = () => state.view === "time" && state.country === "巴布亚新几内亚";
const inTanzaniaTimeline = () => state.view === "time" && state.country === "坦桑尼亚";
const inRwandaTimeline = () => state.view === "time" && state.country === "卢旺达";
const inBeninTimeline = () => state.view === "time" && state.country === "贝宁";
const inUgandaTimeline = () => state.view === "time" && state.country === "乌干达";
const inZambiaTimeline = () => state.view === "time" && state.country === "赞比亚";
const inMalawiTimeline = () => state.view === "time" && state.country === "马拉维";
const inLesothoTimeline = () => state.view === "time" && state.country === "莱索托";
const inEswatiniTimeline = () => state.view === "time" && state.country === "斯威士兰";
const inGambiaTimeline = () => state.view === "time" && state.country === "冈比亚";
const inSierraLeoneTimeline = () => state.view === "time" && state.country === "塞拉利昂";
const inVanuatuTimeline = () => state.view === "time" && state.country === "瓦努阿图";
const inDominicanTimeline = () => state.view === "time" && state.country === "多米尼加";
const inUkTimeline = () => state.view === "time" && state.country === "英国";
const inPakistanTimeline = () => state.view === "time" && state.country === "巴基斯坦";
const inAustraliaTimeline = () => state.view === "time" && state.country === "澳大利亚";
const inBrazilTimeline = () => state.view === "time" && state.country === "巴西";
const inSouthAfricaTimeline = () => state.view === "time" && state.country === "南非";
const inNigeriaTimeline = () => state.view === "time" && state.country === "尼日利亚";
const inCongoKinshasaTimeline = () => state.view === "time" && state.country === "刚果民主共和国";
const inCameroonTimeline = () => state.view === "time" && state.country === "喀麦隆";
const inCubaTimeline = () => state.view === "time" && state.country === "古巴";
const inSaudiTimeline = () => state.view === "time" && state.country === "沙特阿拉伯";
const inRussiaTimeline = () => state.view === "time" && state.country === "俄罗斯";
const inJamaicaTimeline = () => state.view === "time" && state.country === "牙买加";
const inFijiTimeline = () => state.view === "time" && state.country === "斐济";
const inMyanmarTimeline = () => state.view === "time" && state.country === "缅甸";
const inEthiopiaTimeline = () => state.view === "time" && state.country === "埃塞俄比亚";
const inNepalTimeline = () => state.view === "time" && state.country === "尼泊尔";
const inBelgiumTimeline = () => state.view === "time" && state.country === "比利时";
const inPeruTimeline = () => state.view === "time" && state.country === "秘鲁";
const inNorwayTimeline = () => state.view === "time" && state.country === "挪威";
const inIndonesiaTimeline = () => state.view === "time" && state.country === "印度尼西亚";
const inFranceTimeline = () => state.view === "time" && state.country === "法国";
const inIranTimeline = () => state.view === "time" && state.country === "伊朗";
const inNetherlandsTimeline = () => state.view === "time" && state.country === "荷兰";
const inTurkeyTimeline = () => state.view === "time" && state.country === "土耳其";
const inSwedenTimeline = () => state.view === "time" && state.country === "瑞典";
const inIndiaTimeline = () => state.view === "time" && state.country === "印度";
const inChineseCatalog = () => state.view === "time" && state.country === "中国";
const inFrontierChapter = () => inChineseCatalog() && state.selection === frontierChapter;
const defaultChoice = view => views[view].choices[0];
const historicalItems = catalog.filter(item => item.date !== null);
const placeCounts = new Map();
for (const item of historicalItems) {
  const place = timelinePlace(item);
  placeCounts.set(place, (placeCounts.get(place) || 0) + 1);
}
const placeNames = [...placeCounts.keys()].sort((a, b) => a.localeCompare(b, "zh-CN"));
const timelinePlaceNames = [...new Set([...placeNames, "葡萄牙", "比利时", "捷克", "奥地利", "匈牙利", "波兰", "哥伦比亚", "越南", "泰国", "罗马尼亚", "瑞士", "克罗地亚", "爱尔兰", "冰岛", "菲律宾", "乌克兰", "格鲁吉亚", "保加利亚", "蒙古国", "乌兹别克斯坦", "亚美尼亚", "智利", "尼泊尔", "埃塞俄比亚", "摩洛哥", "加纳", "危地马拉", "突尼斯", "斯里兰卡", "塞内加尔", "马里", "老挝", "阿尔及利亚", "马达加斯加", "玻利维亚", "马来西亚", "肯尼亚", "爱沙尼亚", "立陶宛", "拉脱维亚", "斯洛伐克", "塞尔维亚", "孟加拉国", "巴拿马", "不丹", "乌拉圭", "塞浦路斯", "马耳他", "巴拉圭", "阿尔巴尼亚", "厄瓜多尔", "斯洛文尼亚", "波斯尼亚和黑塞哥维那", "北马其顿", "黑山", "摩尔多瓦", "吉尔吉斯斯坦", "哈萨克斯坦", "土库曼斯坦", "塔吉克斯坦", "缅甸", "斐济", "牙买加", "德国", "加拿大", "阿根廷", "阿曼", "伊拉克", "汤加", "叙利亚", "约旦", "黎巴嫩", "也门", "阿富汗", "阿塞拜疆", "莫桑比克", "喀麦隆", "刚果民主共和国", "津巴布韦", "纳米比亚", "博茨瓦纳", "安哥拉", "尼日利亚", "南非", "巴西", "澳大利亚", "巴基斯坦", "英国", "多米尼加", "美国", "瓦努阿图", "苏丹", "所罗门群岛", "萨摩亚", "巴布亚新几内亚", "坦桑尼亚", "卢旺达", "贝宁", "乌干达", "赞比亚", "马拉维", "莱索托", "斯威士兰", "冈比亚", "塞拉利昂", "古巴", "沙特阿拉伯", "俄罗斯"])].sort((a, b) => a.localeCompare(b, "zh-CN"));

const coverIds = new Map([
  ...featuredPlaces,
  ["西班牙", "es-madrid-velazquez-las-meninas-black-court-dress"],
  ["葡萄牙", "pt-geraz-do-lima-green-lavradeira"],
  ["比利时", "be-bruges-1439-margareta-van-eyck-red-overgown"],
  ["捷克", "cz-bohemia-1643-hollar-peasant-fur-trimmed-cloak"],
  ["奥地利", "at-vienna-1770-maria-theresa-mourning"],
  ["匈牙利", "hu-esterhazy-mid-1600s-coral-velvet-ensemble"],
  ["波兰", "pl-wilanow-c1690-jan-iii-sobieski-delia"],
  ["哥伦比亚", "co-orinoco-1972-joropo-floral-skirt"],
  ["越南", "vn-hue-c1920-guimet-long-bao"],
  ["泰国", "th-ayutthaya-1686-kosa-pan-lomphok"],
  ["罗马尼亚", "ro-horezu-c1700-marica-gold-caftan"],
  ["瑞士", "ch-schwyz-c1905-jungferntracht"],
  ["克罗地亚", "hr-konavle-19c-festive-hondelj"],
  ["爱尔兰", "ie-galway-c1904-mrs-heany-plaid-shawl"],
  ["冰岛", "is-hegranes-1860-sigurlaug-skautbuningur"],
  ["菲律宾", "ph-1956-edith-nakpil-rabat-salvacion-lim-terno"],
  ["乌克兰", "ua-kyiv-1884-lesya-ukrainka-floral-wreath-and-beads"],
  ["格鲁吉亚", "ge-alpana-1912-akaki-and-gogutsa"],
  ["保加利亚", "bg-boyana-1259-desislava-brocade"],
  ["蒙古国", "pre-mongolia-nartiin-khad-gold-robe"],
  ["乌兹别克斯坦", "uz-samarkand-c1910-elder-winter-coat"],
  ["亚美尼亚", "am-gyumri-1897-chained-forehead-ornament"],
  ["智利", "cl-valdivia-c1870-mapuche-woman-wrapped-mantle"],
  ["摩洛哥", "mo-maasuda-keswa-el-kbira"],
  ["加纳", "gh-asante-1817-adinkra"],
  ["危地马拉", "gt-waka-kabel-stela"],
  ["突尼斯", "tn-mahdia-fatimid-ruler"],
  ["斯里兰卡", "lk-sigiriya-wall-painting"],
  ["塞内加尔", "sn-saint-louis-1889-portrait"],
  ["马里", "ml-timbuktu-girl-1906"],
  ["老挝", "la-luang-prabang-children-1930"],
  ["阿尔及利亚", "dz-touggourt-child"],
  ["马达加斯加", "mg-merina-textile-tselatra"],
  ["玻利维亚", "bo-la-paz-gismondi-elder"],
  ["马来西亚", "my-sabah-lipatan-elder"],
  ["肯尼亚", "ke-lamu-kofia"],
  ["爱沙尼亚", "ee-muhu-women-1906"],
  ["立陶宛", "lt-pazaislis-woman"],
  ["拉脱维亚", "lv-riga-market-woman"],
  ["斯洛伐克", "sk-helpa-woman-1932"],
  ["塞尔维亚", "rs-mileseva-vladislav"],
  ["孟加拉国", "bd-dhaka-jamdani-gold"],
  ["巴拿马", "pa-las-tablas-pollera"],
  ["不丹", "bt-eastern-aikapur-1900"],
  ["乌拉圭", "uy-blanes-poncho-1875"],
  ["塞浦路斯", "cy-karpas-sayia"],
  ["马耳他", "mt-gozo-hood-1900"],
  ["巴拉圭", "py-poncho-2022"],
  ["阿尔巴尼亚", "al-shkoder-gold-coat"],
  ["厄瓜多尔", "ec-esmeraldas-francisco"],
  ["斯洛文尼亚", "si-hrastovlje-merchant"],
  ["波斯尼亚和黑塞哥维那", "ba-sarajevo-city-man"],
  ["北马其顿", "mk-galicnik-bride"],
  ["黑山", "me-kotor-bay-lady"],
  ["摩尔多瓦", "md-taraclia-bulgarian-dress"],
  ["吉尔吉斯斯坦", "kg-modern-kalpak"],
  ["哈萨克斯坦", "kz-shilikty-gold"],
  ["土库曼斯坦", "tm-tekke-fish"],
  ["塔吉克斯坦", "tj-hulbuk-lute-garment"],
  ["德国", "de-saxon-elector"],
  ["加拿大", "ca-yukon-ice-patch-moccasin"],
  ["阿根廷", "ar-buenos-aires-immigrant-infant-1912"],
  ["阿曼", "om-muscat-said-turban-1855"],
  ["伊拉克", "iq-ur-puabi-gold-leaf-headdress"],
  ["汤加", "to-nukualofa-leaf-and-loop-festive-dress-1884"],
  ["叙利亚", "sy-mari-iddin-ilum-fringed-robe"],
  ["古巴", "cu-maisi-big-wall-shell-pendant"],
  ["沙特阿拉伯", "sa-dadan-double-belt-tunic"],
  ["俄罗斯", "ru-moscow-infant-1906"],
  ["牙买加", "jm-bandana-lou"],
  ["斐济", "fj-nayau-woman"],
  ["缅甸", "mm-bagan-vest"],
  ["埃塞俄比亚", "ethiopia-terunesh-blue-kabba"],
  ["尼泊尔", "np-rara-1975-coin-necklace-and-waist-wrap"],
]);
const countryCovers = new Map();
for (const item of historicalItems) {
  const country = timelinePlace(item);
  const current = countryCovers.get(country);
  if (!current || item.id === coverIds.get(country) ||
      (!current.evidence && item.evidence && current.id !== coverIds.get(country))) {
    countryCovers.set(country, item);
  }
}
const worldCover = catalog.find(item => item.id === "egypt-pair");

function matchesTimelinePlace(item) {
  if (state.country && timelinePlace(item) !== state.country) return false;
  if (inFrontierChapter() && !item.frontier) return false;
  if (inChineseCatalog() && state.chinaRegion && item.chinaRegion !== state.chinaRegion) return false;
  if (inJapanChapter() && state.japanArea && japanArea(item) !== state.japanArea) return false;
  if (inDenmarkTimeline() && state.denmarkRegion && item.denmarkRegion !== state.denmarkRegion) return false;
  if (inCambodiaTimeline() && state.cambodiaRegion && item.cambodiaRegion !== state.cambodiaRegion) return false;
  if (inFinlandTimeline() && state.finlandRegion && item.finlandRegion !== state.finlandRegion) return false;
  if (inNewZealandTimeline() && state.newZealandRegion && item.newZealandRegion !== state.newZealandRegion) return false;
  if (inGreeceTimeline() && state.greeceRegion && item.greeceRegion !== state.greeceRegion) return false;
  if (inSpainTimeline() && state.spainRegion && item.spainRegion !== state.spainRegion) return false;
  if (inPortugalTimeline() && state.portugalRegion && item.portugalRegion !== state.portugalRegion) return false;
  if (inBelgiumTimeline() && state.belgiumRegion && item.belgiumRegion !== state.belgiumRegion) return false;
  if (inCzechTimeline() && state.czechRegion && item.czechRegion !== state.czechRegion) return false;
  if (inAustriaTimeline() && state.austriaRegion && item.austriaRegion !== state.austriaRegion) return false;
  if (inHungaryTimeline() && state.hungaryRegion && item.hungaryRegion !== state.hungaryRegion) return false;
  if (inPolandTimeline() && state.polandRegion && item.polandRegion !== state.polandRegion) return false;
  if (inColombiaTimeline() && state.colombiaRegion && item.colombiaRegion !== state.colombiaRegion) return false;
  if (inVietnamTimeline() && state.vietnamRegion && item.vietnamRegion !== state.vietnamRegion) return false;
  if (inThailandTimeline() && state.thailandRegion && item.thailandRegion !== state.thailandRegion) return false;
  if (inRomaniaTimeline() && state.romaniaRegion && item.romaniaRegion !== state.romaniaRegion) return false;
  if (inSwissTimeline() && state.swissRegion && item.swissRegion !== state.swissRegion) return false;
  if (inCroatiaTimeline() && state.croatiaRegion && item.croatiaRegion !== state.croatiaRegion) return false;
  if (inIrelandTimeline() && state.irelandRegion && item.irelandRegion !== state.irelandRegion) return false;
  if (inIcelandTimeline() && state.icelandRegion && item.icelandRegion !== state.icelandRegion) return false;
  if (inPhilippinesTimeline() && state.philippinesRegion && item.philippinesRegion !== state.philippinesRegion) return false;
  if (inUkraineTimeline() && state.ukraineRegion && item.ukraineRegion !== state.ukraineRegion) return false;
  if (inGeorgiaTimeline() && state.georgiaRegion && item.georgiaRegion !== state.georgiaRegion) return false;
  if (inBulgariaTimeline() && state.bulgariaRegion && item.bulgariaRegion !== state.bulgariaRegion) return false;
  if (inMongoliaTimeline() && state.mongoliaRegion && item.mongoliaRegion !== state.mongoliaRegion) return false;
  if (inUzbekistanTimeline() && state.uzbekistanRegion && item.uzbekistanRegion !== state.uzbekistanRegion) return false;
  if (inArmeniaTimeline() && state.armeniaRegion && item.armeniaRegion !== state.armeniaRegion) return false;
  if (inChileTimeline() && state.chileRegion && item.chileRegion !== state.chileRegion) return false;
  if (inMoroccoTimeline() && state.moroccoRegion && item.moroccoRegion !== state.moroccoRegion) return false;
  if (inGhanaTimeline() && state.ghanaRegion && item.ghanaRegion !== state.ghanaRegion) return false;
  if (inGuatemalaTimeline() && state.guatemalaRegion && item.guatemalaRegion !== state.guatemalaRegion) return false;
  if (inTunisiaTimeline() && state.tunisiaRegion && item.tunisiaRegion !== state.tunisiaRegion) return false;
  if (inSriLankaTimeline() && state.sriLankaRegion && item.sriLankaRegion !== state.sriLankaRegion) return false;
  if (inSenegalTimeline() && state.senegalRegion && item.senegalRegion !== state.senegalRegion) return false;
  if (inMaliTimeline() && state.maliRegion && item.maliRegion !== state.maliRegion) return false;
  if (inLaosTimeline() && state.laosRegion && item.laosRegion !== state.laosRegion) return false;
  if (inAlgeriaTimeline() && state.algeriaRegion && item.algeriaRegion !== state.algeriaRegion) return false;
  if (inMadagascarTimeline() && state.madagascarRegion && item.madagascarRegion !== state.madagascarRegion) return false;
  if (inBoliviaTimeline() && state.boliviaRegion && item.boliviaRegion !== state.boliviaRegion) return false;
  if (inMalaysiaTimeline() && state.malaysiaRegion && item.malaysiaRegion !== state.malaysiaRegion) return false;
  if (inKenyaTimeline() && state.kenyaRegion && item.kenyaRegion !== state.kenyaRegion) return false;
  if (inEstoniaTimeline() && state.estoniaRegion && item.estoniaRegion !== state.estoniaRegion) return false;
  if (inLithuaniaTimeline() && state.lithuaniaRegion && item.lithuaniaRegion !== state.lithuaniaRegion) return false;
  if (inLatviaTimeline() && state.latviaRegion && item.latviaRegion !== state.latviaRegion) return false;
  if (inSlovakiaTimeline() && state.slovakiaRegion && item.slovakiaRegion !== state.slovakiaRegion) return false;
  if (inSerbiaTimeline() && state.serbiaRegion && item.serbiaRegion !== state.serbiaRegion) return false;
  if (inBangladeshTimeline() && state.bangladeshRegion && item.bangladeshRegion !== state.bangladeshRegion) return false;
  if (inPanamaTimeline() && state.panamaRegion && item.panamaRegion !== state.panamaRegion) return false;
  if (inBhutanTimeline() && state.bhutanRegion && item.bhutanRegion !== state.bhutanRegion) return false;
  if (inUruguayTimeline() && state.uruguayRegion && item.uruguayRegion !== state.uruguayRegion) return false;
  if (inCyprusTimeline() && state.cyprusRegion && item.cyprusRegion !== state.cyprusRegion) return false;
  if (inMaltaTimeline() && state.maltaRegion && item.maltaRegion !== state.maltaRegion) return false;
  if (inParaguayTimeline() && state.paraguayRegion && item.paraguayRegion !== state.paraguayRegion) return false;
  if (inAlbaniaTimeline() && state.albaniaRegion && item.albaniaRegion !== state.albaniaRegion) return false;
  if (inEcuadorTimeline() && state.ecuadorRegion && item.ecuadorRegion !== state.ecuadorRegion) return false;
  if (inSloveniaTimeline() && state.sloveniaRegion && item.sloveniaRegion !== state.sloveniaRegion) return false;
  if (inBosniaTimeline() && state.bosniaRegion && item.bosniaRegion !== state.bosniaRegion) return false;
  if (inMacedoniaTimeline() && state.macedoniaRegion && item.macedoniaRegion !== state.macedoniaRegion) return false;
  if (inMontenegroTimeline() && state.montenegroRegion && item.montenegroRegion !== state.montenegroRegion) return false;
  if (inMoldovaTimeline() && state.moldovaRegion && item.moldovaRegion !== state.moldovaRegion) return false;
  if (inKyrgyzstanTimeline() && state.kyrgyzstanRegion && item.kyrgyzstanRegion !== state.kyrgyzstanRegion) return false;
  if (inKazakhstanTimeline() && state.kazakhstanRegion && item.kazakhstanRegion !== state.kazakhstanRegion) return false;
  if (inTurkmenistanTimeline() && state.turkmenistanRegion && item.turkmenistanRegion !== state.turkmenistanRegion) return false;
  if (inTajikistanTimeline() && state.tajikistanRegion && item.tajikistanRegion !== state.tajikistanRegion) return false;
  if (inGermanyTimeline() && state.germanyRegion && item.germanyRegion !== state.germanyRegion) return false;
  if (inCanadaTimeline() && state.canadaRegion && item.canadaRegion !== state.canadaRegion) return false;
  if (inArgentinaTimeline() && state.argentinaRegion && item.argentinaRegion !== state.argentinaRegion) return false;
  if (inOmanTimeline() && state.omanRegion && item.omanRegion !== state.omanRegion) return false;
  if (inIraqTimeline() && state.iraqRegion && item.iraqRegion !== state.iraqRegion) return false;
  if (inTongaTimeline() && state.tongaRegion && item.tongaRegion !== state.tongaRegion) return false;
  if (inSyriaTimeline() && state.syriaRegion && item.syriaRegion !== state.syriaRegion) return false;
  if (inJordanTimeline() && state.jordanRegion && item.jordanRegion !== state.jordanRegion) return false;
  if (inLebanonTimeline() && state.lebanonRegion && item.lebanonRegion !== state.lebanonRegion) return false;
  if (inYemenTimeline() && state.yemenRegion && item.yemenRegion !== state.yemenRegion) return false;
  if (inAfghanistanTimeline() && state.afghanistanRegion && item.afghanistanRegion !== state.afghanistanRegion) return false;
  if (inAzerbaijanTimeline() && state.azerbaijanRegion && item.azerbaijanRegion !== state.azerbaijanRegion) return false;
  if (inMozambiqueTimeline() && state.mozambiqueRegion && item.mozambiqueRegion !== state.mozambiqueRegion) return false;
  if (inZimbabweTimeline() && state.zimbabweRegion && item.zimbabweRegion !== state.zimbabweRegion) return false;
  if (inNamibiaTimeline() && state.namibiaRegion && item.namibiaRegion !== state.namibiaRegion) return false;
  if (inBotswanaTimeline() && state.botswanaRegion && item.botswanaRegion !== state.botswanaRegion) return false;
  if (inAngolaTimeline() && state.angolaRegion && item.angolaRegion !== state.angolaRegion) return false;
  if (inUsTimeline() && state.usRegion && item.usRegion !== state.usRegion) return false;
  if (inSudanTimeline() && state.sudanRegion && item.sudanRegion !== state.sudanRegion) return false;
  if (inSolomonTimeline() && state.solomonRegion && item.solomonRegion !== state.solomonRegion) return false;
  if (inSamoaTimeline() && state.samoaRegion && item.samoaRegion !== state.samoaRegion) return false;
  if (inPngTimeline() && state.pngRegion && item.pngRegion !== state.pngRegion) return false;
  if (inTanzaniaTimeline() && state.tanzaniaRegion && item.tanzaniaRegion !== state.tanzaniaRegion) return false;
  if (inRwandaTimeline() && state.rwandaRegion && item.rwandaRegion !== state.rwandaRegion) return false;
  if (inBeninTimeline() && state.beninRegion && item.beninRegion !== state.beninRegion) return false;
  if (inUgandaTimeline() && state.ugandaRegion && item.ugandaRegion !== state.ugandaRegion) return false;
  if (inZambiaTimeline() && state.zambiaRegion && item.zambiaRegion !== state.zambiaRegion) return false;
  if (inMalawiTimeline() && state.malawiRegion && item.malawiRegion !== state.malawiRegion) return false;
  if (inLesothoTimeline() && state.lesothoRegion && item.lesothoRegion !== state.lesothoRegion) return false;
  if (inEswatiniTimeline() && state.eswatiniRegion && item.eswatiniRegion !== state.eswatiniRegion) return false;
  if (inGambiaTimeline() && state.gambiaRegion && item.gambiaRegion !== state.gambiaRegion) return false;
  if (inSierraLeoneTimeline() && state.sierraLeoneRegion && item.sierraLeoneRegion !== state.sierraLeoneRegion) return false;
  if (inVanuatuTimeline() && state.vanuatuRegion && item.vanuatuRegion !== state.vanuatuRegion) return false;
  if (inDominicanTimeline() && state.dominicanRegion && item.dominicanRegion !== state.dominicanRegion) return false;
  if (inUkTimeline() && state.ukRegion && item.ukRegion !== state.ukRegion) return false;
  if (inPakistanTimeline() && state.pakistanRegion && item.pakistanRegion !== state.pakistanRegion) return false;
  if (inAustraliaTimeline() && state.australiaRegion && item.australiaRegion !== state.australiaRegion) return false;
  if (inBrazilTimeline() && state.brazilRegion && item.brazilRegion !== state.brazilRegion) return false;
  if (inSouthAfricaTimeline() && state.southAfricaRegion && item.southAfricaRegion !== state.southAfricaRegion) return false;
  if (inNigeriaTimeline() && state.nigeriaRegion && item.nigeriaRegion !== state.nigeriaRegion) return false;
  if (inCongoKinshasaTimeline() && state.congoKinshasaRegion && item.congoKinshasaRegion !== state.congoKinshasaRegion) return false;
  if (inCameroonTimeline() && state.cameroonRegion && item.cameroonRegion !== state.cameroonRegion) return false;
  if (inCubaTimeline() && state.cubaRegion && item.cubaRegion !== state.cubaRegion) return false;
  if (inSaudiTimeline() && state.saudiRegion && item.saudiRegion !== state.saudiRegion) return false;
  if (inRussiaTimeline() && state.russiaRegion && item.russiaRegion !== state.russiaRegion) return false;
  if (inJamaicaTimeline() && state.jamaicaRegion && item.jamaicaRegion !== state.jamaicaRegion) return false;
  if (inFijiTimeline() && state.fijiRegion && item.fijiRegion !== state.fijiRegion) return false;
  if (inMyanmarTimeline() && state.myanmarRegion && item.myanmarRegion !== state.myanmarRegion) return false;
  if (inEthiopiaTimeline() && state.ethiopiaRegion && item.ethiopiaRegion !== state.ethiopiaRegion) return false;
  if (inNepalTimeline() && state.nepalRegion && item.nepalRegion !== state.nepalRegion) return false;
  if (inPeruTimeline() && state.peruRegion && item.peruRegion !== state.peruRegion) return false;
  if (inNorwayTimeline() && state.norwayRegion && item.norwayRegion !== state.norwayRegion) return false;
  if (inIndonesiaTimeline() && state.indonesiaRegion && item.indonesiaRegion !== state.indonesiaRegion) return false;
  if (inFranceTimeline() && state.franceRegion && item.franceRegion !== state.franceRegion) return false;
  if (inIranTimeline() && state.iranRegion && item.iranRegion !== state.iranRegion) return false;
  if (inNetherlandsTimeline() && state.netherlandsRegion && item.netherlandsRegion !== state.netherlandsRegion) return false;
  if (inTurkeyTimeline() && state.turkeyRegion && item.turkeyRegion !== state.turkeyRegion) return false;
  if (inSwedenTimeline() && state.swedenRegion && item.swedenRegion !== state.swedenRegion) return false;
  if (inIndiaTimeline() && state.indiaRegion && item.indiaRegion !== state.indiaRegion) return false;
  return state.selection === defaultChoice("time") ||
    [chinaChapter, japanChapter, frontierChapter].includes(state.selection) ||
    item.era === state.selection;
}

function getItems(){
 const {view, selection, country, period, who, q} = state;
 const terms=q.trim().toLowerCase().replace(/(公元前?)\s+(?=\d)/g,"$1").split(/\s+/).filter(Boolean);
 return catalog.filter(i=>{
 if(view!=="design"&&i.date===null)return false;
 if (view === "time" && (!matchesTimelinePlace(i) || (period && timelineStage(i, country) !== period))) return false;
 if (view === "region" && selection !== defaultChoice(view) && i.region !== selection) return false;
 if (view === "design" && selection !== defaultChoice(view) &&
     !(selection === "当代穿搭" ? i.date === null : i.tags.includes(selection))) return false;
 const searchable=[i.title,timelinePlace(i),i.japanPeriod && japanArea(i),i.era,i.frontier?frontierChapter:"",i.dynasty,i.dynasty&&(i.dynasty+"代 "+i.dynasty+"朝"),i.japanPeriod,i.japanPeriod&&i.japanPeriod+"时代",catalogPeriod(i),i.indiaRegion,i.denmarkRegion,i.swedenRegion,i.turkeyRegion,i.netherlandsRegion,i.iranRegion,i.franceRegion,i.indonesiaRegion,i.norwayRegion,i.peruRegion,i.cambodiaRegion,i.finlandRegion,i.newZealandRegion,i.greeceRegion,i.spainRegion,i.portugalRegion,i.belgiumRegion,i.czechRegion,i.austriaRegion,i.hungaryRegion,i.polandRegion,i.colombiaRegion,i.vietnamRegion,i.thailandRegion,i.romaniaRegion,i.swissRegion,i.croatiaRegion,i.irelandRegion,i.icelandRegion,i.philippinesRegion,i.ukraineRegion,i.georgiaRegion,i.bulgariaRegion,i.mongoliaRegion,i.uzbekistanRegion,i.armeniaRegion,i.chileRegion,i.moroccoRegion,i.ghanaRegion,i.guatemalaRegion,i.tunisiaRegion,i.sriLankaRegion,i.senegalRegion,i.maliRegion,i.laosRegion,i.algeriaRegion,i.madagascarRegion,i.boliviaRegion,i.malaysiaRegion, i.kenyaRegion,i.estoniaRegion,i.lithuaniaRegion,i.latviaRegion,i.slovakiaRegion,i.serbiaRegion,i.bangladeshRegion,i.panamaRegion,i.bhutanRegion,i.uruguayRegion,i.cyprusRegion,i.maltaRegion,i.paraguayRegion,i.albaniaRegion,i.ecuadorRegion,i.sloveniaRegion,i.bosniaRegion,i.macedoniaRegion,i.montenegroRegion,i.moldovaRegion,i.kyrgyzstanRegion,i.kazakhstanRegion,i.turkmenistanRegion,i.tajikistanRegion,i.germanyRegion,i.canadaRegion,i.argentinaRegion,i.omanRegion,i.iraqRegion,i.tongaRegion,i.syriaRegion,i.jordanRegion,i.lebanonRegion,i.yemenRegion,i.afghanistanRegion,i.azerbaijanRegion,i.mozambiqueRegion,i.cameroonRegion,i.congoKinshasaRegion,i.zimbabweRegion,i.namibiaRegion,i.botswanaRegion,i.angolaRegion,i.nigeriaRegion,i.southAfricaRegion,i.brazilRegion,i.australiaRegion,i.pakistanRegion,i.ukRegion,i.dominicanRegion,i.usRegion,i.vanuatuRegion,i.sudanRegion,i.solomonRegion,i.samoaRegion,i.pngRegion,i.tanzaniaRegion,i.rwandaRegion,i.beninRegion,i.ugandaRegion,i.zambiaRegion,i.malawiRegion,i.lesothoRegion,i.eswatiniRegion,i.gambiaRegion,i.sierraLeoneRegion,i.cubaRegion,i.saudiRegion,i.russiaRegion,i.jamaicaRegion,i.fijiRegion,i.myanmarRegion,i.ethiopiaRegion,i.nepalRegion,i.when,i.place,i.indexPlace,i.chinaRegion,i.region,i.short,i.material,i.evidenceType,i.background,...(i.geography || []),...i.group,...i.tags,i.id].join(" ").toLowerCase();
 return (who==="全部人群"||i.group.includes(who))&&terms.every(term=>{
   const year=/^(公元前?)?([0-9]{1,4})(年)?$/.exec(term);
   if (!year || !i.yearRange || (!year[1] && !year[3] && year[2].length<3)) return searchable.includes(term);
   const value=Number(year[2])*(year[1]==="公元前"?-1:1);
   return value>=i.yearRange[0]&&value<=i.yearRange[1];
 });
 }).sort((a,b)=>view==="design"?Number(a.date!==null)-Number(b.date!==null):a.date-b.date);
}
function make(tag,cls,txt){const el=document.createElement(tag); if(cls)el.className=cls;if(txt!==undefined)el.textContent=txt;return el;}
function wornPath(item) {
  return "assets/worn/" + item.id + ".webp";
}
function demonstrationLabel(item) {
  // Only independently reviewed images may claim AI human try-on.
  if (item.imageReview?.status === "verified") {
    return item.evidence ? "AI 真人穿着复原" : "AI 穿着演示";
  }
  if (item.imageReview?.status === "needs-regeneration") return "待替换 · 非合格真人试穿";
  return "穿着展示 · 待核验";
}
function demonstrationAlt(item) {
  if (item.id === "shoe") return "儿童皮鞋的脚部近照，展示鞋面和系带的位置";
  if (item.id === "egypt-pair") return "古埃及双人穿着示意，同图比较男子的流苏围裹与女子的系结";
  return item.title + " · " + demonstrationLabel(item);
}
function cardFor(item) {
  const article = make("article", "col gallery-card");
  const button = make("button", "card-open");
  button.type = "button";
  button.onclick = () => openDetail(item.id);
  const thumb = make("div", "thumb");
  const image = make("img");
  image.src = wornPath(item);
  image.alt = "";
  image.loading = "lazy";
  const label = make("span", "image-label", demonstrationLabel(item));
  image.addEventListener("error", () => {
    label.textContent = "穿着图暂未载入";
    image.remove();
  }, {once: true});
  const fullImage = make("img", "gallery-full-image");
  fullImage.src = image.src;
  fullImage.alt = "";
  fullImage.loading = "lazy";
  fullImage.setAttribute("aria-hidden", "true");
  thumb.append(image, fullImage, label);
  const copy = make("div", "card-copy");
  copy.append(make("small", "", [catalogPeriod(item), item.when, item.indexPlace || item.place].filter(Boolean).join(" · ")), make("h3", "", item.title), make("p", "", item.short));
  button.append(thumb, copy);
  const full = make("button", "gallery-full-toggle", "看全图");
  full.type = "button";
  full.setAttribute("aria-pressed", "false");
  full.setAttribute("aria-label", "看全图：" + item.title);
  let expanded = false;
  full.onclick = () => {
    expanded = !expanded;
    full.setAttribute("aria-pressed", String(expanded));
    full.textContent = expanded ? "收起全图" : "看全图";
    full.setAttribute("aria-label", full.textContent + "：" + item.title);
  };
  image.addEventListener("error", () => { full.hidden = true; fullImage.remove(); }, {once: true});
  article.append(button, full);
  return article;
}
function earliestLook(items) {
  return items.reduce((first, item) => {
    const start = item.yearRange?.[0] ?? item.date;
    return !first || start < (first.yearRange?.[0] ?? first.date) ? item : first;
  }, undefined);
}

function detailFigure(title, path, alt, caption) {
  const figure = make("figure", "compare-figure");
  const heading = make("h3", "figure-label", title);
  const link = make("a", "image-original");
  link.href = path;
  link.target = "_blank";
  link.rel = "noopener";
  link.setAttribute("aria-label", "打开原图：" + title + "，" + alt);
  const image = make("img");
  image.src = path;
  image.alt = alt;
  link.append(image, make("span", "expand-image", "查看原图 ↗"));
  image.addEventListener("error", () => {
    link.replaceWith(make("p", "image-unavailable", "此图暂未载入"));
  }, {once: true});
  figure.append(heading, link, make("figcaption", "", caption));
  return figure;
}
function setChoice(choice) {
  state.selection = choice;
  sync();
  render();
}

function setCountry(country) {
  if (country === state.country && state.selection === defaultChoice("time")) return;
  Object.assign(state, {country, selection: defaultChoice("time"), period: "", chinaRegion: "", japanArea: "", indiaRegion: "", denmarkRegion: "", swedenRegion: "", turkeyRegion: "", netherlandsRegion: "", iranRegion: "", franceRegion: "", indonesiaRegion: "", norwayRegion: "", peruRegion: "", cambodiaRegion: "", finlandRegion: "", newZealandRegion: "", greeceRegion: "", spainRegion: "", portugalRegion: "", belgiumRegion: "", czechRegion: "", austriaRegion: "", hungaryRegion: "", polandRegion: "", colombiaRegion: "", vietnamRegion: "", thailandRegion: "", romaniaRegion: "", swissRegion: "", croatiaRegion: "", irelandRegion: "", icelandRegion: "", philippinesRegion: "", ukraineRegion: "", georgiaRegion: "", bulgariaRegion: "", mongoliaRegion: "", uzbekistanRegion: "", armeniaRegion: "", chileRegion: "", moroccoRegion: "", ghanaRegion: "", guatemalaRegion: "", tunisiaRegion: "", sriLankaRegion: "", senegalRegion: "", maliRegion: "", laosRegion: "", algeriaRegion: "", madagascarRegion: "", boliviaRegion: "", malaysiaRegion: "", kenyaRegion: "", estoniaRegion: "", lithuaniaRegion: "", latviaRegion: "", slovakiaRegion: "", serbiaRegion: "", bangladeshRegion: "", panamaRegion: "", bhutanRegion: "", uruguayRegion: "", cyprusRegion: "", sudanRegion: "", vanuatuRegion: "", maltaRegion: "", paraguayRegion: "", albaniaRegion: "", ecuadorRegion: "", sloveniaRegion: "", bosniaRegion: "", macedoniaRegion: "", montenegroRegion: "", moldovaRegion: "", kyrgyzstanRegion: "", kazakhstanRegion: "", turkmenistanRegion: "", tajikistanRegion: "", germanyRegion: "", canadaRegion: "", argentinaRegion: "", omanRegion: "", iraqRegion: "", tongaRegion: "", syriaRegion: "", jordanRegion: "", lebanonRegion: "", yemenRegion: "", afghanistanRegion: "", azerbaijanRegion: "", mozambiqueRegion: "", zimbabweRegion: "", namibiaRegion: "", botswanaRegion: "", angolaRegion: "", usRegion: "", sudanRegion: "", solomonRegion: "", samoaRegion: "", pngRegion: "", tanzaniaRegion: "", rwandaRegion: "", beninRegion: "", ugandaRegion: "", zambiaRegion: "", malawiRegion: "", lesothoRegion: "", eswatiniRegion: "", gambiaRegion: "", sierraLeoneRegion: "", vanuatuRegion: "", dominicanRegion: "", ukRegion: "", pakistanRegion: "", australiaRegion: "", brazilRegion: "", southAfricaRegion: "", nigeriaRegion: "", congoKinshasaRegion: "", cameroonRegion: "", cubaRegion: "", saudiRegion: "", russiaRegion: "", jamaicaRegion: "", fijiRegion: "", myanmarRegion: "", ethiopiaRegion: "", nepalRegion: ""});
  sync();
  render();
}

function pickView(view) {
  Object.assign(state, {
    view, selection: defaultChoice(view), country: "", period: "",
    chinaRegion: "", japanArea: "", indiaRegion: "", denmarkRegion: "", swedenRegion: "", turkeyRegion: "", netherlandsRegion: "", iranRegion: "", franceRegion: "", indonesiaRegion: "", norwayRegion: "", peruRegion: "", cambodiaRegion: "", finlandRegion: "", newZealandRegion: "", greeceRegion: "", spainRegion: "", portugalRegion: "", belgiumRegion: "", czechRegion: "", austriaRegion: "", hungaryRegion: "", polandRegion: "", colombiaRegion: "", vietnamRegion: "", thailandRegion: "", romaniaRegion: "", swissRegion: "", croatiaRegion: "", irelandRegion: "", icelandRegion: "", philippinesRegion: "", ukraineRegion: "", georgiaRegion: "", bulgariaRegion: "", mongoliaRegion: "", uzbekistanRegion: "", armeniaRegion: "", chileRegion: "", moroccoRegion: "", ghanaRegion: "", guatemalaRegion: "", tunisiaRegion: "", sriLankaRegion: "", senegalRegion: "", maliRegion: "", laosRegion: "", algeriaRegion: "", madagascarRegion: "", boliviaRegion: "", malaysiaRegion: "", kenyaRegion: "", estoniaRegion: "", lithuaniaRegion: "", latviaRegion: "", slovakiaRegion: "", serbiaRegion: "", bangladeshRegion: "", panamaRegion: "", bhutanRegion: "", uruguayRegion: "", cyprusRegion: "", sudanRegion: "", vanuatuRegion: "", maltaRegion: "", paraguayRegion: "", albaniaRegion: "", ecuadorRegion: "", sloveniaRegion: "", bosniaRegion: "", macedoniaRegion: "", montenegroRegion: "", moldovaRegion: "", kyrgyzstanRegion: "", kazakhstanRegion: "", turkmenistanRegion: "", tajikistanRegion: "", germanyRegion: "", canadaRegion: "", argentinaRegion: "", omanRegion: "", iraqRegion: "", tongaRegion: "", syriaRegion: "", jordanRegion: "", lebanonRegion: "", yemenRegion: "", afghanistanRegion: "", azerbaijanRegion: "", mozambiqueRegion: "", zimbabweRegion: "", namibiaRegion: "", botswanaRegion: "", angolaRegion: "", usRegion: "", sudanRegion: "", solomonRegion: "", samoaRegion: "", pngRegion: "", tanzaniaRegion: "", rwandaRegion: "", beninRegion: "", ugandaRegion: "", zambiaRegion: "", malawiRegion: "", lesothoRegion: "", eswatiniRegion: "", gambiaRegion: "", sierraLeoneRegion: "", vanuatuRegion: "", dominicanRegion: "", ukRegion: "", pakistanRegion: "", australiaRegion: "", brazilRegion: "", southAfricaRegion: "", nigeriaRegion: "", congoKinshasaRegion: "", cameroonRegion: "", cubaRegion: "", saudiRegion: "", russiaRegion: "", jamaicaRegion: "", fijiRegion: "", myanmarRegion: "", ethiopiaRegion: "", nepalRegion: "", who: "全部人群", q: "",
  });
  sync();
  render();
  $(view === "time" ? "#page-top" : "#explore").scrollIntoView({block:"start"});
}

function sync() {
  const url = new URL(location.href);
  url.search = "";
  url.searchParams.set("view", state.view);
  if (state.selection !== defaultChoice(state.view) && ![chinaChapter, japanChapter].includes(state.selection)) {
    url.searchParams.set("section", state.selection);
  }
  if (state.view === "time" && state.country) url.searchParams.set("country", state.country);
  if (state.view === "time" && state.period) url.searchParams.set("period", state.period);
  if (inChineseCatalog() && state.chinaRegion) url.searchParams.set("chinaRegion", state.chinaRegion);
  if (inJapanChapter() && state.japanArea) url.searchParams.set("japanRegion", state.japanArea);
  if (inDenmarkTimeline() && state.denmarkRegion) url.searchParams.set("denmarkRegion", state.denmarkRegion);
  if (inCambodiaTimeline() && state.cambodiaRegion) url.searchParams.set("cambodiaRegion", state.cambodiaRegion);
  if (inFinlandTimeline() && state.finlandRegion) url.searchParams.set("finlandRegion", state.finlandRegion);
  if (inNewZealandTimeline() && state.newZealandRegion) url.searchParams.set("newZealandRegion", state.newZealandRegion);
  if (inGreeceTimeline() && state.greeceRegion) url.searchParams.set("greeceRegion", state.greeceRegion);
  if (inSpainTimeline() && state.spainRegion) url.searchParams.set("spainRegion", state.spainRegion);
  if (inPortugalTimeline() && state.portugalRegion) url.searchParams.set("portugalRegion", state.portugalRegion);
  if (inBelgiumTimeline() && state.belgiumRegion) url.searchParams.set("belgiumRegion", state.belgiumRegion);
  if (inCzechTimeline() && state.czechRegion) url.searchParams.set("czechRegion", state.czechRegion);
  if (inAustriaTimeline() && state.austriaRegion) url.searchParams.set("austriaRegion", state.austriaRegion);
  if (inHungaryTimeline() && state.hungaryRegion) url.searchParams.set("hungaryRegion", state.hungaryRegion);
  if (inPolandTimeline() && state.polandRegion) url.searchParams.set("polandRegion", state.polandRegion);
  if (inColombiaTimeline() && state.colombiaRegion) url.searchParams.set("colombiaRegion", state.colombiaRegion);
  if (inVietnamTimeline() && state.vietnamRegion) url.searchParams.set("vietnamRegion", state.vietnamRegion);
  if (inThailandTimeline() && state.thailandRegion) url.searchParams.set("thailandRegion", state.thailandRegion);
  if (inRomaniaTimeline() && state.romaniaRegion) url.searchParams.set("romaniaRegion", state.romaniaRegion);
  if (inSwissTimeline() && state.swissRegion) url.searchParams.set("swissRegion", state.swissRegion);
  if (inCroatiaTimeline() && state.croatiaRegion) url.searchParams.set("croatiaRegion", state.croatiaRegion);
  if (inIrelandTimeline() && state.irelandRegion) url.searchParams.set("irelandRegion", state.irelandRegion);
  if (inIcelandTimeline() && state.icelandRegion) url.searchParams.set("icelandRegion", state.icelandRegion);
  if (inPhilippinesTimeline() && state.philippinesRegion) url.searchParams.set("philippinesRegion", state.philippinesRegion);
  if (inUkraineTimeline() && state.ukraineRegion) url.searchParams.set("ukraineRegion", state.ukraineRegion);
  if (inGeorgiaTimeline() && state.georgiaRegion) url.searchParams.set("georgiaRegion", state.georgiaRegion);
  if (inBulgariaTimeline() && state.bulgariaRegion) url.searchParams.set("bulgariaRegion", state.bulgariaRegion);
  if (inMongoliaTimeline() && state.mongoliaRegion) url.searchParams.set("mongoliaRegion", state.mongoliaRegion);
  if (inUzbekistanTimeline() && state.uzbekistanRegion) url.searchParams.set("uzbekistanRegion", state.uzbekistanRegion);
  if (inArmeniaTimeline() && state.armeniaRegion) url.searchParams.set("armeniaRegion", state.armeniaRegion);
  if (inChileTimeline() && state.chileRegion) url.searchParams.set("chileRegion", state.chileRegion);
  if (inMoroccoTimeline() && state.moroccoRegion) url.searchParams.set("moroccoRegion", state.moroccoRegion);
  if (inGhanaTimeline() && state.ghanaRegion) url.searchParams.set("ghanaRegion", state.ghanaRegion);
  if (inGuatemalaTimeline() && state.guatemalaRegion) url.searchParams.set("guatemalaRegion", state.guatemalaRegion);
  if (inTunisiaTimeline() && state.tunisiaRegion) url.searchParams.set("tunisiaRegion", state.tunisiaRegion);
  if (inSriLankaTimeline() && state.sriLankaRegion) url.searchParams.set("sriLankaRegion", state.sriLankaRegion);
  if (inSenegalTimeline() && state.senegalRegion) url.searchParams.set("senegalRegion", state.senegalRegion);
  if (inMaliTimeline() && state.maliRegion) url.searchParams.set("maliRegion", state.maliRegion);
  if (inLaosTimeline() && state.laosRegion) url.searchParams.set("laosRegion", state.laosRegion);
  if (inAlgeriaTimeline() && state.algeriaRegion) url.searchParams.set("algeriaRegion", state.algeriaRegion);
  if (inMadagascarTimeline() && state.madagascarRegion) url.searchParams.set("madagascarRegion", state.madagascarRegion);
  if (inBoliviaTimeline() && state.boliviaRegion) url.searchParams.set("boliviaRegion", state.boliviaRegion);
  if (inMalaysiaTimeline() && state.malaysiaRegion) url.searchParams.set("malaysiaRegion", state.malaysiaRegion);
  if (inKenyaTimeline() && state.kenyaRegion) url.searchParams.set("kenyaRegion", state.kenyaRegion);
  if (inEstoniaTimeline() && state.estoniaRegion) url.searchParams.set("estoniaRegion", state.estoniaRegion);
  if (inLithuaniaTimeline() && state.lithuaniaRegion) url.searchParams.set("lithuaniaRegion", state.lithuaniaRegion);
  if (inLatviaTimeline() && state.latviaRegion) url.searchParams.set("latviaRegion", state.latviaRegion);
  if (inSlovakiaTimeline() && state.slovakiaRegion) url.searchParams.set("slovakiaRegion", state.slovakiaRegion);
  if (inSerbiaTimeline() && state.serbiaRegion) url.searchParams.set("serbiaRegion", state.serbiaRegion);
  if (inBangladeshTimeline() && state.bangladeshRegion) url.searchParams.set("bangladeshRegion", state.bangladeshRegion);
  if (inPanamaTimeline() && state.panamaRegion) url.searchParams.set("panamaRegion", state.panamaRegion);
  if (inBhutanTimeline() && state.bhutanRegion) url.searchParams.set("bhutanRegion", state.bhutanRegion);
  if (inUruguayTimeline() && state.uruguayRegion) url.searchParams.set("uruguayRegion", state.uruguayRegion);
  if (inCyprusTimeline() && state.cyprusRegion) url.searchParams.set("cyprusRegion", state.cyprusRegion);
  if (inMaltaTimeline() && state.maltaRegion) url.searchParams.set("maltaRegion", state.maltaRegion);
  if (inParaguayTimeline() && state.paraguayRegion) url.searchParams.set("paraguayRegion", state.paraguayRegion);
  if (inAlbaniaTimeline() && state.albaniaRegion) url.searchParams.set("albaniaRegion", state.albaniaRegion);
  if (inEcuadorTimeline() && state.ecuadorRegion) url.searchParams.set("ecuadorRegion", state.ecuadorRegion);
  if (inSloveniaTimeline() && state.sloveniaRegion) url.searchParams.set("sloveniaRegion", state.sloveniaRegion);
  if (inBosniaTimeline() && state.bosniaRegion) url.searchParams.set("bosniaRegion", state.bosniaRegion);
  if (inMacedoniaTimeline() && state.macedoniaRegion) url.searchParams.set("macedoniaRegion", state.macedoniaRegion);
  if (inMontenegroTimeline() && state.montenegroRegion) url.searchParams.set("montenegroRegion", state.montenegroRegion);
  if (inMoldovaTimeline() && state.moldovaRegion) url.searchParams.set("moldovaRegion", state.moldovaRegion);
  if (inKyrgyzstanTimeline() && state.kyrgyzstanRegion) url.searchParams.set("kyrgyzstanRegion", state.kyrgyzstanRegion);
  if (inKazakhstanTimeline() && state.kazakhstanRegion) url.searchParams.set("kazakhstanRegion", state.kazakhstanRegion);
  if (inTurkmenistanTimeline() && state.turkmenistanRegion) url.searchParams.set("turkmenistanRegion", state.turkmenistanRegion);
  if (inTajikistanTimeline() && state.tajikistanRegion) url.searchParams.set("tajikistanRegion", state.tajikistanRegion);
  if (inGermanyTimeline() && state.germanyRegion) url.searchParams.set("germanyRegion", state.germanyRegion);
  if (inCanadaTimeline() && state.canadaRegion) url.searchParams.set("canadaRegion", state.canadaRegion);
  if (inArgentinaTimeline() && state.argentinaRegion) url.searchParams.set("argentinaRegion", state.argentinaRegion);
  if (inOmanTimeline() && state.omanRegion) url.searchParams.set("omanRegion", state.omanRegion);
  if (inIraqTimeline() && state.iraqRegion) url.searchParams.set("iraqRegion", state.iraqRegion);
  if (inTongaTimeline() && state.tongaRegion) url.searchParams.set("tongaRegion", state.tongaRegion);
  if (inSyriaTimeline() && state.syriaRegion) url.searchParams.set("syriaRegion", state.syriaRegion);
  if (inJordanTimeline() && state.jordanRegion) url.searchParams.set("jordanRegion", state.jordanRegion);
  if (inLebanonTimeline() && state.lebanonRegion) url.searchParams.set("lebanonRegion", state.lebanonRegion);
  if (inYemenTimeline() && state.yemenRegion) url.searchParams.set("yemenRegion", state.yemenRegion);
  if (inAfghanistanTimeline() && state.afghanistanRegion) url.searchParams.set("afghanistanRegion", state.afghanistanRegion);
  if (inAzerbaijanTimeline() && state.azerbaijanRegion) url.searchParams.set("azerbaijanRegion", state.azerbaijanRegion);
  if (inMozambiqueTimeline() && state.mozambiqueRegion) url.searchParams.set("mozambiqueRegion", state.mozambiqueRegion);
  if (inZimbabweTimeline() && state.zimbabweRegion) url.searchParams.set("zimbabweRegion", state.zimbabweRegion);
  if (inNamibiaTimeline() && state.namibiaRegion) url.searchParams.set("namibiaRegion", state.namibiaRegion);
  if (inBotswanaTimeline() && state.botswanaRegion) url.searchParams.set("botswanaRegion", state.botswanaRegion);
  if (inAngolaTimeline() && state.angolaRegion) url.searchParams.set("angolaRegion", state.angolaRegion);
  if (inUsTimeline() && state.usRegion) url.searchParams.set("usRegion", state.usRegion);
  if (inSudanTimeline() && state.sudanRegion) url.searchParams.set("sudanRegion", state.sudanRegion);
  if (inSolomonTimeline() && state.solomonRegion) url.searchParams.set("solomonRegion", state.solomonRegion);
  if (inSamoaTimeline() && state.samoaRegion) url.searchParams.set("samoaRegion", state.samoaRegion);
  if (inPngTimeline() && state.pngRegion) url.searchParams.set("pngRegion", state.pngRegion);
  if (inTanzaniaTimeline() && state.tanzaniaRegion) url.searchParams.set("tanzaniaRegion", state.tanzaniaRegion);
  if (inRwandaTimeline() && state.rwandaRegion) url.searchParams.set("rwandaRegion", state.rwandaRegion);
  if (inBeninTimeline() && state.beninRegion) url.searchParams.set("beninRegion", state.beninRegion);
  if (inUgandaTimeline() && state.ugandaRegion) url.searchParams.set("ugandaRegion", state.ugandaRegion);
  if (inZambiaTimeline() && state.zambiaRegion) url.searchParams.set("zambiaRegion", state.zambiaRegion);
  if (inMalawiTimeline() && state.malawiRegion) url.searchParams.set("malawiRegion", state.malawiRegion);
  if (inLesothoTimeline() && state.lesothoRegion) url.searchParams.set("lesothoRegion", state.lesothoRegion);
  if (inEswatiniTimeline() && state.eswatiniRegion) url.searchParams.set("eswatiniRegion", state.eswatiniRegion);
  if (inGambiaTimeline() && state.gambiaRegion) url.searchParams.set("gambiaRegion", state.gambiaRegion);
  if (inSierraLeoneTimeline() && state.sierraLeoneRegion) url.searchParams.set("sierraLeoneRegion", state.sierraLeoneRegion);
  if (inVanuatuTimeline() && state.vanuatuRegion) url.searchParams.set("vanuatuRegion", state.vanuatuRegion);
  if (inDominicanTimeline() && state.dominicanRegion) url.searchParams.set("dominicanRegion", state.dominicanRegion);
  if (inUkTimeline() && state.ukRegion) url.searchParams.set("ukRegion", state.ukRegion);
  if (inPakistanTimeline() && state.pakistanRegion) url.searchParams.set("pakistanRegion", state.pakistanRegion);
  if (inAustraliaTimeline() && state.australiaRegion) url.searchParams.set("australiaRegion", state.australiaRegion);
  if (inBrazilTimeline() && state.brazilRegion) url.searchParams.set("brazilRegion", state.brazilRegion);
  if (inSouthAfricaTimeline() && state.southAfricaRegion) url.searchParams.set("southAfricaRegion", state.southAfricaRegion);
  if (inNigeriaTimeline() && state.nigeriaRegion) url.searchParams.set("nigeriaRegion", state.nigeriaRegion);
  if (inCongoKinshasaTimeline() && state.congoKinshasaRegion) url.searchParams.set("congoKinshasaRegion", state.congoKinshasaRegion);
  if (inCameroonTimeline() && state.cameroonRegion) url.searchParams.set("cameroonRegion", state.cameroonRegion);
  if (inCubaTimeline() && state.cubaRegion) url.searchParams.set("cubaRegion", state.cubaRegion);
  if (inSaudiTimeline() && state.saudiRegion) url.searchParams.set("saudiRegion", state.saudiRegion);
  if (inRussiaTimeline() && state.russiaRegion) url.searchParams.set("russiaRegion", state.russiaRegion);
  if (inJamaicaTimeline() && state.jamaicaRegion) url.searchParams.set("jamaicaRegion", state.jamaicaRegion);
  if (inFijiTimeline() && state.fijiRegion) url.searchParams.set("fijiRegion", state.fijiRegion);
  if (inMyanmarTimeline() && state.myanmarRegion) url.searchParams.set("myanmarRegion", state.myanmarRegion);
  if (inEthiopiaTimeline() && state.ethiopiaRegion) url.searchParams.set("ethiopiaRegion", state.ethiopiaRegion);
  if (inNepalTimeline() && state.nepalRegion) url.searchParams.set("nepalRegion", state.nepalRegion);
  if (inPeruTimeline() && state.peruRegion) url.searchParams.set("peruRegion", state.peruRegion);
  if (inNorwayTimeline() && state.norwayRegion) url.searchParams.set("norwayRegion", state.norwayRegion);
  if (inIndonesiaTimeline() && state.indonesiaRegion) url.searchParams.set("indonesiaRegion", state.indonesiaRegion);
  if (inFranceTimeline() && state.franceRegion) url.searchParams.set("franceRegion", state.franceRegion);
  if (inIranTimeline() && state.iranRegion) url.searchParams.set("iranRegion", state.iranRegion);
  if (inNetherlandsTimeline() && state.netherlandsRegion) url.searchParams.set("netherlandsRegion", state.netherlandsRegion);
  if (inTurkeyTimeline() && state.turkeyRegion) url.searchParams.set("turkeyRegion", state.turkeyRegion);
  if (inSwedenTimeline() && state.swedenRegion) url.searchParams.set("swedenRegion", state.swedenRegion);
  if (inIndiaTimeline() && state.indiaRegion) url.searchParams.set("indiaRegion", state.indiaRegion);
  if (state.who !== "全部人群") url.searchParams.set("who", state.who);
  if (state.q) url.searchParams.set("q", state.q);
  history.replaceState(null, "", url);
}

function availableStages() {
  const order = timelineStageOrder();
  const groups = new Map();
  for (const item of historicalItems.filter(matchesTimelinePlace)) {
    const period = timelineStage(item, state.country);
    if (!groups.has(period)) groups.set(period, []);
    groups.get(period).push(item);
  }
  return order.filter(period => groups.has(period)).map(period => [period, groups.get(period)]);
}

function timelineStageOrder() {
  if (inJapanChapter()) return japanPeriodOptions;
  if (inIndiaTimeline()) return indiaPeriodOptions;
  if (inChineseCatalog()) return dynastyOptions;
  if (historicalStageRanges[state.country]) return Object.keys(historicalStageRanges[state.country]);
  return calendarStages.map(([period]) => period);
}

function timelineOptions(stages) {
  $("#country").value = state.country;
  $("#china-region-filter").hidden = !inChineseCatalog();
  $("#china-region").value = state.chinaRegion;
  $("#japan-area-filter").hidden = !inJapanChapter();
  $("#japan-area").value = state.japanArea;
  $("#denmark-region-filter").hidden = !inDenmarkTimeline();
  $("#denmark-region").value = state.denmarkRegion;
  $("#cambodia-region-filter").hidden = !inCambodiaTimeline();
  $("#finland-region-filter").hidden = !inFinlandTimeline();
  $("#new-zealand-region-filter").hidden = !inNewZealandTimeline();
  $("#greece-region-filter").hidden = !inGreeceTimeline();
  $("#spain-region-filter").hidden = !inSpainTimeline();
  $("#portugal-region-filter").hidden = !inPortugalTimeline() || !portugalRegions.length;
  $("#belgium-region-filter").hidden = !inBelgiumTimeline() || !belgiumRegions.length;
  $("#czech-region-filter").hidden = !inCzechTimeline() || !czechRegions.length;
  $("#austria-region-filter").hidden = !inAustriaTimeline() || !austriaRegions.length;
  $("#hungary-region-filter").hidden = !inHungaryTimeline() || !hungaryRegions.length;
  $("#poland-region-filter").hidden = !inPolandTimeline() || !polandRegions.length;
  $("#colombia-region-filter").hidden = !inColombiaTimeline() || !colombiaRegions.length;
  $("#vietnam-region-filter").hidden = !inVietnamTimeline() || !vietnamRegions.length;
  $("#thailand-region-filter").hidden = !inThailandTimeline() || !thailandRegions.length;
  $("#romania-region-filter").hidden = !inRomaniaTimeline() || !romaniaRegions.length;
  $("#swiss-region-filter").hidden = !inSwissTimeline() || !swissRegions.length;
  $("#croatia-region-filter").hidden = !inCroatiaTimeline() || !croatiaRegions.length;
  $("#ireland-region-filter").hidden = !inIrelandTimeline() || !irelandRegions.length;
  $("#iceland-region-filter").hidden = !inIcelandTimeline() || !icelandRegions.length;
  $("#philippines-region-filter").hidden = !inPhilippinesTimeline() || !philippinesRegions.length;
  $("#ukraine-region-filter").hidden = !inUkraineTimeline() || !ukraineRegions.length;
  $("#georgia-region-filter").hidden = !inGeorgiaTimeline() || !georgiaRegions.length;
  $("#bulgaria-region-filter").hidden = !inBulgariaTimeline() || !bulgariaRegions.length;
  $("#mongolia-region-filter").hidden = !inMongoliaTimeline() || !mongoliaRegions.length;
  $("#uzbekistan-region-filter").hidden = !inUzbekistanTimeline() || !uzbekistanRegions.length;
  $("#armenia-region-filter").hidden = !inArmeniaTimeline() || !armeniaRegions.length;
  $("#chile-region-filter").hidden = !inChileTimeline() || !chileRegions.length;
  $("#morocco-region-filter").hidden = !inMoroccoTimeline() || !moroccoRegions.length;
  $("#ghana-region-filter").hidden = !inGhanaTimeline() || !ghanaRegions.length;
  $("#guatemala-region-filter").hidden = !inGuatemalaTimeline() || !guatemalaRegions.length;
  $("#tunisia-region-filter").hidden = !inTunisiaTimeline() || !tunisiaRegions.length;
  $("#sri-lanka-region-filter").hidden = !inSriLankaTimeline() || !sriLankaRegions.length;
  $("#senegal-region-filter").hidden = !inSenegalTimeline() || !senegalRegions.length;
  $("#mali-region-filter").hidden = !inMaliTimeline() || !maliRegions.length;
  $("#laos-region-filter").hidden = !inLaosTimeline() || !laosRegions.length;
  $("#algeria-region-filter").hidden = !inAlgeriaTimeline() || !algeriaRegions.length;
  $("#madagascar-region-filter").hidden = !inMadagascarTimeline() || !madagascarRegions.length;
  $("#bolivia-region-filter").hidden = !inBoliviaTimeline() || !boliviaRegions.length;
  $("#malaysia-region-filter").hidden = !inMalaysiaTimeline() || !malaysiaRegions.length;
  $("#kenya-region-filter").hidden = !inKenyaTimeline() || !kenyaRegions.length;
  $("#estonia-region-filter").hidden = !inEstoniaTimeline() || !estoniaRegions.length;
  $("#lithuania-region-filter").hidden = !inLithuaniaTimeline() || !lithuaniaRegions.length;
  $("#latvia-region-filter").hidden = !inLatviaTimeline() || !latviaRegions.length;
  $("#slovakia-region-filter").hidden = !inSlovakiaTimeline() || !slovakiaRegions.length;
  $("#serbia-region-filter").hidden = !inSerbiaTimeline() || !serbiaRegions.length;
  $("#bangladesh-region-filter").hidden = !inBangladeshTimeline() || !bangladeshRegions.length;
  $("#panama-region-filter").hidden = !inPanamaTimeline() || !panamaRegions.length;
  $("#bhutan-region-filter").hidden = !inBhutanTimeline() || !bhutanRegions.length;
  $("#uruguay-region-filter").hidden = !inUruguayTimeline() || !uruguayRegions.length;
  $("#cyprus-region-filter").hidden = !inCyprusTimeline() || !cyprusRegions.length;
  $("#malta-region-filter").hidden = !inMaltaTimeline() || !maltaRegions.length;
  $("#paraguay-region-filter").hidden = !inParaguayTimeline() || !paraguayRegions.length;
  $("#albania-region-filter").hidden = !inAlbaniaTimeline() || !albaniaRegions.length;
  $("#ecuador-region-filter").hidden = !inEcuadorTimeline() || !ecuadorRegions.length;
  $("#slovenia-region-filter").hidden = !inSloveniaTimeline() || !sloveniaRegions.length;
  $("#bosnia-region-filter").hidden = !inBosniaTimeline() || !bosniaRegions.length;
  $("#macedonia-region-filter").hidden = !inMacedoniaTimeline() || !macedoniaRegions.length;
  $("#montenegro-region-filter").hidden = !inMontenegroTimeline() || !montenegroRegions.length;
  $("#moldova-region-filter").hidden = !inMoldovaTimeline() || !moldovaRegions.length;
  $("#kyrgyzstan-region-filter").hidden = !inKyrgyzstanTimeline() || !kyrgyzstanRegions.length;
  $("#kazakhstan-region-filter").hidden = !inKazakhstanTimeline() || !kazakhstanRegions.length;
  $("#turkmenistan-region-filter").hidden = !inTurkmenistanTimeline() || !turkmenistanRegions.length;
  $("#tajikistan-region-filter").hidden = !inTajikistanTimeline() || !tajikistanRegions.length;
  $("#germany-region-filter").hidden = !inGermanyTimeline() || !germanyRegions.length;
  $("#canada-region-filter").hidden = !inCanadaTimeline() || !canadaRegions.length;
  $("#argentina-region-filter").hidden = !inArgentinaTimeline() || !argentinaRegions.length;
  $("#oman-region-filter").hidden = !inOmanTimeline() || !omanRegions.length;
  $("#iraq-region-filter").hidden = !inIraqTimeline() || !iraqRegions.length;
  $("#tonga-region-filter").hidden = !inTongaTimeline() || !tongaRegions.length;
  $("#syria-region-filter").hidden = !inSyriaTimeline() || !syriaRegions.length;
  $("#jordan-region-filter").hidden = !inJordanTimeline() || !jordanRegions.length;
  $("#lebanon-region-filter").hidden = !inLebanonTimeline() || !lebanonRegions.length;
  $("#yemen-region-filter").hidden = !inYemenTimeline() || !yemenRegions.length;
  $("#afghanistan-region-filter").hidden = !inAfghanistanTimeline() || !afghanistanRegions.length;
  $("#azerbaijan-region-filter").hidden = !inAzerbaijanTimeline() || !azerbaijanRegions.length;
  $("#mozambique-region-filter").hidden = !inMozambiqueTimeline() || !mozambiqueRegions.length;
  $("#zimbabwe-region-filter").hidden = !inZimbabweTimeline() || !zimbabweRegions.length;
  $("#namibia-region-filter").hidden = !inNamibiaTimeline() || !namibiaRegions.length;
  $("#botswana-region-filter").hidden = !inBotswanaTimeline() || !botswanaRegions.length;
  $("#angola-region-filter").hidden = !inAngolaTimeline() || !angolaRegions.length;
  $("#united-states-region-filter").hidden = !inUsTimeline() || !usRegions.length;
  $("#sudan-region-filter").hidden = !inSudanTimeline() || !sudanRegions.length;
  $("#solomon-islands-region-filter").hidden = !inSolomonTimeline() || !solomonRegions.length;
  $("#samoa-region-filter").hidden = !inSamoaTimeline() || !samoaRegions.length;
  $("#papua-new-guinea-region-filter").hidden = !inPngTimeline() || !pngRegions.length;
  $("#tanzania-region-filter").hidden = !inTanzaniaTimeline() || !tanzaniaRegions.length;
  $("#rwanda-region-filter").hidden = !inRwandaTimeline() || !rwandaRegions.length;
  $("#benin-region-filter").hidden = !inBeninTimeline() || !beninRegions.length;
  $("#uganda-region-filter").hidden = !inUgandaTimeline() || !ugandaRegions.length;
  $("#zambia-region-filter").hidden = !inZambiaTimeline() || !zambiaRegions.length;
  $("#malawi-region-filter").hidden = !inMalawiTimeline() || !malawiRegions.length;
  $("#lesotho-region-filter").hidden = !inLesothoTimeline() || !lesothoRegions.length;
  $("#eswatini-region-filter").hidden = !inEswatiniTimeline() || !eswatiniRegions.length;
  $("#gambia-region-filter").hidden = !inGambiaTimeline() || !gambiaRegions.length;
  $("#sierra-leone-region-filter").hidden = !inSierraLeoneTimeline() || !sierraLeoneRegions.length;
  $("#vanuatu-region-filter").hidden = !inVanuatuTimeline() || !vanuatuRegions.length;
  $("#dominican-republic-region-filter").hidden = !inDominicanTimeline() || !dominicanRegions.length;
  $("#united-kingdom-region-filter").hidden = !inUkTimeline() || !ukRegions.length;
  $("#pakistan-region-filter").hidden = !inPakistanTimeline() || !pakistanRegions.length;
  $("#australia-region-filter").hidden = !inAustraliaTimeline() || !australiaRegions.length;
  $("#brazil-region-filter").hidden = !inBrazilTimeline() || !brazilRegions.length;
  $("#south-africa-region-filter").hidden = !inSouthAfricaTimeline() || !southAfricaRegions.length;
  $("#nigeria-region-filter").hidden = !inNigeriaTimeline() || !nigeriaRegions.length;
  $("#congo-kinshasa-region-filter").hidden = !inCongoKinshasaTimeline() || !congoKinshasaRegions.length;
  $("#cameroon-region-filter").hidden = !inCameroonTimeline() || !cameroonRegions.length;
  $("#cuba-region-filter").hidden = !inCubaTimeline() || !cubaRegions.length;
  $("#saudi-region-filter").hidden = !inSaudiTimeline() || !saudiRegions.length;
  $("#russia-region-filter").hidden = !inRussiaTimeline() || !russiaRegions.length;
  $("#jamaica-region-filter").hidden = !inJamaicaTimeline() || !jamaicaRegions.length;
  $("#fiji-region-filter").hidden = !inFijiTimeline() || !fijiRegions.length;
  $("#myanmar-region-filter").hidden = !inMyanmarTimeline() || !myanmarRegions.length;
  $("#ethiopia-region-filter").hidden = !inEthiopiaTimeline() || !ethiopiaRegions.length;
  $("#nepal-region-filter").hidden = !inNepalTimeline() || !nepalRegions.length;
  $("#peru-region-filter").hidden = !inPeruTimeline();
  $("#norway-region-filter").hidden = !inNorwayTimeline();
  $("#indonesia-region-filter").hidden = !inIndonesiaTimeline();
  $("#france-region-filter").hidden = !inFranceTimeline();
  $("#iran-region-filter").hidden = !inIranTimeline();
  $("#cambodia-region").value = state.cambodiaRegion;
  $("#finland-region").value = state.finlandRegion;
  $("#new-zealand-region").value = state.newZealandRegion;
  $("#greece-region").value = state.greeceRegion;
  $("#spain-region").value = state.spainRegion;
  $("#portugal-region").value = state.portugalRegion;
  $("#belgium-region").value = state.belgiumRegion;
  $("#czech-region").value = state.czechRegion;
  $("#austria-region").value = state.austriaRegion;
  $("#hungary-region").value = state.hungaryRegion;
  $("#poland-region").value = state.polandRegion;
  $("#colombia-region").value = state.colombiaRegion;
  $("#vietnam-region").value = state.vietnamRegion;
  $("#thailand-region").value = state.thailandRegion;
  $("#romania-region").value = state.romaniaRegion;
  $("#swiss-region").value = state.swissRegion;
  $("#croatia-region").value = state.croatiaRegion;
  $("#ireland-region").value = state.irelandRegion;
  $("#iceland-region").value = state.icelandRegion;
  $("#philippines-region").value = state.philippinesRegion;
  $("#ukraine-region").value = state.ukraineRegion;
  $("#georgia-region").value = state.georgiaRegion;
  $("#bulgaria-region").value = state.bulgariaRegion;
  $("#mongolia-region").value = state.mongoliaRegion;
  $("#uzbekistan-region").value = state.uzbekistanRegion;
  $("#armenia-region").value = state.armeniaRegion;
  $("#chile-region").value = state.chileRegion;
  $("#morocco-region").value = state.moroccoRegion;
  $("#ghana-region").value = state.ghanaRegion;
  $("#guatemala-region").value = state.guatemalaRegion;
  $("#tunisia-region").value = state.tunisiaRegion;
  $("#sri-lanka-region").value = state.sriLankaRegion;
  $("#senegal-region").value = state.senegalRegion;
  $("#mali-region").value = state.maliRegion;
  $("#laos-region").value = state.laosRegion;
  $("#algeria-region").value = state.algeriaRegion;
  $("#madagascar-region").value = state.madagascarRegion;
  $("#bolivia-region").value = state.boliviaRegion;
  $("#malaysia-region").value = state.malaysiaRegion;
  $("#kenya-region").value = state.kenyaRegion;
  $("#estonia-region").value = state.estoniaRegion;
  $("#lithuania-region").value = state.lithuaniaRegion;
  $("#latvia-region").value = state.latviaRegion;
  $("#slovakia-region").value = state.slovakiaRegion;
  $("#serbia-region").value = state.serbiaRegion;
  $("#bangladesh-region").value = state.bangladeshRegion;
  $("#panama-region").value = state.panamaRegion;
  $("#bhutan-region").value = state.bhutanRegion;
  $("#uruguay-region").value = state.uruguayRegion;
  $("#cyprus-region").value = state.cyprusRegion;
  $("#malta-region").value = state.maltaRegion;
  $("#paraguay-region").value = state.paraguayRegion;
  $("#albania-region").value = state.albaniaRegion;
  $("#ecuador-region").value = state.ecuadorRegion;
  $("#slovenia-region").value = state.sloveniaRegion;
  $("#bosnia-region").value = state.bosniaRegion;
  $("#macedonia-region").value = state.macedoniaRegion;
  $("#montenegro-region").value = state.montenegroRegion;
  $("#moldova-region").value = state.moldovaRegion;
  $("#kyrgyzstan-region").value = state.kyrgyzstanRegion;
  $("#kazakhstan-region").value = state.kazakhstanRegion;
  $("#turkmenistan-region").value = state.turkmenistanRegion;
  $("#tajikistan-region").value = state.tajikistanRegion;
  $("#germany-region").value = state.germanyRegion;
  $("#canada-region").value = state.canadaRegion;
  $("#argentina-region").value = state.argentinaRegion;
  $("#oman-region").value = state.omanRegion;
  $("#iraq-region").value = state.iraqRegion;
  $("#tonga-region").value = state.tongaRegion;
  $("#syria-region").value = state.syriaRegion;
  $("#jordan-region").value = state.jordanRegion;
  $("#lebanon-region").value = state.lebanonRegion;
  $("#yemen-region").value = state.yemenRegion;
  $("#afghanistan-region").value = state.afghanistanRegion;
  $("#azerbaijan-region").value = state.azerbaijanRegion;
  $("#mozambique-region").value = state.mozambiqueRegion;
  $("#zimbabwe-region").value = state.zimbabweRegion;
  $("#namibia-region").value = state.namibiaRegion;
  $("#botswana-region").value = state.botswanaRegion;
  $("#angola-region").value = state.angolaRegion;
  $("#united-states-region").value = state.usRegion;
  $("#sudan-region").value = state.sudanRegion;
  $("#solomon-islands-region").value = state.solomonRegion;
  $("#samoa-region").value = state.samoaRegion;
  $("#papua-new-guinea-region").value = state.pngRegion;
  $("#tanzania-region").value = state.tanzaniaRegion;
  $("#rwanda-region").value = state.rwandaRegion;
  $("#benin-region").value = state.beninRegion;
  $("#uganda-region").value = state.ugandaRegion;
  $("#zambia-region").value = state.zambiaRegion;
  $("#malawi-region").value = state.malawiRegion;
  $("#lesotho-region").value = state.lesothoRegion;
  $("#eswatini-region").value = state.eswatiniRegion;
  $("#gambia-region").value = state.gambiaRegion;
  $("#sierra-leone-region").value = state.sierraLeoneRegion;
  $("#vanuatu-region").value = state.vanuatuRegion;
  $("#dominican-republic-region").value = state.dominicanRegion;
  $("#united-kingdom-region").value = state.ukRegion;
  $("#pakistan-region").value = state.pakistanRegion;
  $("#australia-region").value = state.australiaRegion;
  $("#brazil-region").value = state.brazilRegion;
  $("#south-africa-region").value = state.southAfricaRegion;
  $("#nigeria-region").value = state.nigeriaRegion;
  $("#congo-kinshasa-region").value = state.congoKinshasaRegion;
  $("#cameroon-region").value = state.cameroonRegion;
  $("#cuba-region").value = state.cubaRegion;
  $("#saudi-region").value = state.saudiRegion;
  $("#russia-region").value = state.russiaRegion;
  $("#jamaica-region").value = state.jamaicaRegion;
  $("#fiji-region").value = state.fijiRegion;
  $("#myanmar-region").value = state.myanmarRegion;
  $("#ethiopia-region").value = state.ethiopiaRegion;
  $("#nepal-region").value = state.nepalRegion;
  $("#peru-region").value = state.peruRegion;
  $("#norway-region").value = state.norwayRegion;
  $("#indonesia-region").value = state.indonesiaRegion;
  $("#france-region").value = state.franceRegion;
  $("#iran-region").value = state.iranRegion;
  $("#netherlands-region-filter").hidden = !inNetherlandsTimeline();
  $("#netherlands-region").value = state.netherlandsRegion;
  $("#turkey-region-filter").hidden = !inTurkeyTimeline();
  $("#turkey-region").value = state.turkeyRegion;
  $("#sweden-region-filter").hidden = !inSwedenTimeline();
  $("#sweden-region").value = state.swedenRegion;
  $("#india-region-filter").hidden = !inIndiaTimeline();
  $("#india-region").value = state.indiaRegion;
  const frontier = $("#frontier-toggle");
  frontier.hidden = !inChineseCatalog();
  frontier.setAttribute("aria-pressed", String(inFrontierChapter()));
  const previousScope = $("#legacy-scope");
  previousScope.hidden = [defaultChoice("time"), chinaChapter, japanChapter, frontierChapter].includes(state.selection);
  previousScope.textContent = previousScope.hidden ? "" : state.selection + " ×";
  document.querySelectorAll(".place-card").forEach(card =>
    card.setAttribute("aria-pressed", String(card.dataset.country === state.country)));

  const rail = $("#period-rail");
  const buttons = [
    ["", stages.reduce((total, [, entries]) => total + entries.length, 0)],
    ...((inSwedenTimeline() || inTurkeyTimeline() || inNetherlandsTimeline() || inIranTimeline() || inFranceTimeline() || inIndonesiaTimeline() || inNorwayTimeline() || inPeruTimeline() || inCambodiaTimeline() || inFinlandTimeline() || inNewZealandTimeline() || inGreeceTimeline() || inSpainTimeline() || inPortugalTimeline() || inBelgiumTimeline() || inCzechTimeline() || inAustriaTimeline() || inHungaryTimeline() || inPolandTimeline() || inColombiaTimeline() || inVietnamTimeline() || inThailandTimeline() || inRomaniaTimeline() || inSwissTimeline() || inCroatiaTimeline() || inIrelandTimeline() || inIcelandTimeline() || inPhilippinesTimeline() || inUkraineTimeline() || inGeorgiaTimeline() || inBulgariaTimeline() || inMongoliaTimeline() || inUzbekistanTimeline() || inArmeniaTimeline() || inChileTimeline() || inNepalTimeline() || inEthiopiaTimeline() || inMoroccoTimeline() || inGhanaTimeline() || inGuatemalaTimeline() || inTunisiaTimeline() || inSriLankaTimeline() || inSenegalTimeline() || inMaliTimeline() || inLaosTimeline() || inAlgeriaTimeline() || inMadagascarTimeline() || inBoliviaTimeline() || inMalaysiaTimeline() || inKenyaTimeline() || inEstoniaTimeline() || inLithuaniaTimeline() || inLatviaTimeline() || inSlovakiaTimeline() || inSerbiaTimeline() || inBangladeshTimeline() || inPanamaTimeline() || inParaguayTimeline() || inAlbaniaTimeline() || inEcuadorTimeline() || inSloveniaTimeline() || inBosniaTimeline() || inMacedoniaTimeline() || inMontenegroTimeline() || inMoldovaTimeline() || inKyrgyzstanTimeline() || inKazakhstanTimeline() || inTurkmenistanTimeline() || inTajikistanTimeline() || inMyanmarTimeline() || inFijiTimeline() || inJamaicaTimeline() || inGermanyTimeline() || inCanadaTimeline() || inArgentinaTimeline() || inRussiaTimeline() || inSaudiTimeline() || inCubaTimeline() || inOmanTimeline() || inIraqTimeline() || inTongaTimeline() || inSyriaTimeline() || inJordanTimeline() || inLebanonTimeline() || inYemenTimeline() || inAfghanistanTimeline() || inAzerbaijanTimeline() || inMozambiqueTimeline() || inCameroonTimeline() || inCongoKinshasaTimeline() || inZimbabweTimeline() || inNamibiaTimeline() || inBotswanaTimeline() || inAngolaTimeline() || inNigeriaTimeline() || inSouthAfricaTimeline() || inBrazilTimeline() || inAustraliaTimeline() || inPakistanTimeline() || inUkTimeline() || inDominicanTimeline() || inUsTimeline() || inVanuatuTimeline() || inSudanTimeline() || inSolomonTimeline() || inSamoaTimeline() || inPngTimeline() || inTanzaniaTimeline() || inRwandaTimeline() || inBeninTimeline() || inUgandaTimeline() || inZambiaTimeline() || inMalawiTimeline() || inLesothoTimeline() || inEswatiniTimeline() || inGambiaTimeline() || inSierraLeoneTimeline())
      ? timelineStageOrder().map(period => [period, stages.find(([stage]) => stage === period)?.[1].length ?? 0])
      : stages.map(([label, items]) => [label, items.length])),
  ];
  const samples = new Map(stages.map(([period, entries]) => [period, earliestLook(entries)]));
  samples.set("", countryCovers.get(state.country) || worldCover);
  $("#film-period-count").textContent = stages.length + " 个有记录的时期";
  const signature = JSON.stringify([state.country, buttons, [...samples].map(([period, item]) => [period, item?.id])]);
  const buttonsChanged = rail.dataset.periods !== signature;
  if (buttonsChanged) {
    rail.dataset.periods = signature;
    rail.replaceChildren(...buttons.map(([period, count]) => {
      const button = make("button", "period-stop cinema-chapter");
      button.type = "button";
      button.dataset.period = period;
      button.disabled = Boolean(period && count === 0);
      const sample = samples.get(period);
      if (sample) {
        const image = make("img", "cinema-chapter-image");
        image.src = wornPath(sample);
        image.alt = "";
        image.loading = "lazy";
        image.decoding = "async";
        button.append(image);
      }
      const shade = make("span", "cinema-film-shade");
      shade.setAttribute("aria-hidden", "true");
      const years = historicalStageRange(state.country, period);
      const name = period || "全部时期";
      button.append(shade, make("strong", "period-name", name));
      if (years) button.append(make("small", "period-years", years));
      else if (period === "跨时期") button.append(make("small", "period-years", "按条目断代"));
      if (!years && period !== "跨时期") button.append(make("small", "period-count", count + " 条服饰记录"));
      button.onclick = () => selectPeriod(period);
      return button;
    }));
    $("#period-jump").replaceChildren(...buttons.map(([period, count]) => {
      const years = historicalStageRange(state.country, period);
      const option = make("option", "", [period || "全部时期", years, count + " 条"].filter(Boolean).join(" · "));
      option.value = period;
      option.disabled = Boolean(period && !count);
      return option;
    }));
    rail.scrollTo({left: 0, behavior: "instant"});
  }
  $("#period-jump").value = state.period;
  const selectionChanged = rail.dataset.activePeriod !== state.period;
  rail.dataset.activePeriod = state.period;
  for (const button of rail.children) {
    button.setAttribute("aria-pressed", String(button.dataset.period === state.period));
  }
  if (buttonsChanged || selectionChanged) revealActivePeriod(rail, !buttonsChanged);
  updatePeriodControls();
  const note = $("#period-note");
  const sources = chronologySources[state.country];
  note.hidden = !sources;
  if (sources && note.dataset.country !== state.country) {
    note.dataset.country = state.country;
    note.textContent = chronologyNotes[state.country];
    for (const [label, url] of sources) {
      const link = make("a", "", label + " ↗");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      note.append(link);
    }
  }
}

function selectPeriod(period) {
  if (state.period === period) return;
  state.period = period;
  sync();
  render();
}

function motionAllowed() {
  return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

function revealActivePeriod(rail, animate = false) {
  const button = rail.querySelector('[aria-pressed="true"]');
  if (!button) return;
  const center = button.offsetLeft + button.offsetWidth / 2 - rail.clientWidth / 2;
  rail.scrollTo({left: Math.max(0, center), behavior: animate && motionAllowed() ? "smooth" : "instant"});
}

function periodNavigation() {
  const stops = [...$("#period-rail").children].filter(button => !button.disabled);
  return {stops, index: stops.findIndex(button => button.dataset.period === state.period)};
}

function updatePeriodControls() {
  const {stops, index} = periodNavigation();
  $("#period-controls").hidden = stops.length <= 1;
  $("#period-back").disabled = index <= 0;
  $("#period-forward").disabled = index >= stops.length - 1;
  const label = stops[index]?.dataset.period;
  $("#period-position").textContent = label ? label + " · " + index + " / " + (stops.length - 1) : "";
}

const periodRail = $("#period-rail");
if (typeof ResizeObserver !== "undefined") {
  new ResizeObserver(() => revealActivePeriod(periodRail)).observe(periodRail);
}
function stepPeriod(direction, from) {
  const {stops, index} = periodNavigation();
  const focusedIndex = from ? stops.indexOf(from) : -1;
  const nextIndex = (focusedIndex === -1 ? index : focusedIndex) + direction;
  const target = direction === "first" ? stops[0] : direction === "last" ? stops.at(-1) : stops[nextIndex];
  if (!target) return;
  if (state.period === target.dataset.period) revealActivePeriod(periodRail, true);
  else selectPeriod(target.dataset.period);
  if (from) target.focus({preventScroll: true});
}
$("#period-jump").onchange = event => selectPeriod(event.target.value);
$("#period-back").onclick = () => stepPeriod(-1);
$("#period-forward").onclick = () => stepPeriod(1);
periodRail.addEventListener("keydown", event => {
  const commands = {ArrowLeft: -1, ArrowRight: 1, Home: "first", End: "last"};
  if (!Object.hasOwn(commands, event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  stepPeriod(commands[event.key], event.target);
});

const galleryGrid = "row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-4";

function renderTimelineResults(results, items, stages) {
  const sections = new Map();
  for (const item of items) {
    const stage = timelineStage(item, state.country);
    if (!sections.has(stage)) sections.set(stage, []);
    sections.get(stage).push(item);
  }
  results.replaceChildren(...stages.filter(([stage]) => sections.has(stage)).map(([stage]) => {
    const entries = sections.get(stage);
    const section = make("section", "timeline-era");
    const head = make("div", "timeline-era-head");
    const title = make("h3", "", stage);
    title.id = "timeline-era-" + timelineStageOrder().indexOf(stage);
    section.setAttribute("aria-labelledby", title.id);
    const caption = make("div", "timeline-era-title");
    caption.append(title);
    const years = historicalStageRange(state.country, stage);
    if (years) caption.append(make("span", "era-calendar-range", years));
    head.append(caption, make("span", "era-records-range", "本组史料 " + timeRange(entries) + " · " + entries.length + " 条"));
    const cards = make("div", galleryGrid);
    cards.append(...entries.map(cardFor));
    section.append(head, cards);
    return section;
  }));
}

function render() {
  const v = views[state.view];
  const isTimeline = state.view === "time";
  $("#heading").textContent = isTimeline && state.country ? state.country + "服饰时间线" : v.title;
  $("#eyebrow").textContent = v.label;
  $("#intro").textContent = inJapanChapter()
    ? "从绳文到令和，按日本各地的实物、图像与档案浏览穿着。"
    : inIndiaTimeline()
      ? "从印度河文明到当代，按年代和地区浏览服饰实物、图像与文献。"
      : v.hint;
  $("#context").textContent = inJapanChapter()
    ? "地区用今地名索引。具体是出土地、制作地或穿用地，可在条目详情查看。"
    : inIndiaTimeline()
      ? "地区以今地名索引。德干高原单列，出土地、制作地及图绘地点见条目详情。"
      : notes[state.selection] || "";
  $("#timeline-tools").hidden = !isTimeline;
  $("#cinema-hero").hidden = !isTimeline;
  $("#view-heading").hidden = isTimeline;
  $("#cinema-collection-title").textContent = isTimeline && state.period ? state.period : "服饰图录";
  const chapters = $("#chapters");
  chapters.hidden = isTimeline;
  if (!isTimeline) chapters.replaceChildren(...v.choices.map(choice => {
    const button = make("button", "", choice);
    button.setAttribute("aria-pressed", String(choice === state.selection));
    button.onclick = () => setChoice(choice);
    return button;
  }));
  $("#who").value = state.who;
  $("#query").value = state.q;
  document.querySelectorAll("[data-view]").forEach(button =>
    button.setAttribute("aria-pressed", String(button.dataset.view === state.view)));
  const map = $("#map");
  map.hidden = state.view !== "region";
  if (!map.hidden) {
    map.innerHTML = '<div class="map-surface"><img src="assets/map.webp" alt="世界陆地轮廓"></div><small>区域入口 · 底图来自 Natural Earth</small>';
    for (const [region, longitude, latitude] of markers) {
      const button = make("button", "map-marker", region);
      button.style.left = ((longitude + 180) / 360 * 100) + "%";
      button.style.top = ((85 - latitude) / 145 * 100) + "%";
      button.setAttribute("aria-pressed", String(region === state.selection));
      button.onclick = () => setChoice(region);
      map.firstElementChild.append(button);
    }
  }
  const stages = isTimeline ? availableStages() : [];
  if (isTimeline) timelineOptions(stages);
  const items = getItems();
  $("#count").textContent = items.length + " 条服饰记录";
  const results = $("#results");
  results.className = isTimeline ? "timeline-results cinema-record-grid" : galleryGrid;
  if (isTimeline) renderTimelineResults(results, items, stages);
  else results.replaceChildren(...items.map(cardFor));
  if (!items.length) {
    const empty = make("div", "no-results");
    const reset = make("button", "reset", "清除筛选");
    reset.onclick = () => {
      Object.assign(state, {selection: defaultChoice(state.view), period: "", japanArea: "", chinaRegion: "", indiaRegion: "", denmarkRegion: "", swedenRegion: "", turkeyRegion: "", netherlandsRegion: "", iranRegion: "", franceRegion: "", indonesiaRegion: "", norwayRegion: "", peruRegion: "", cambodiaRegion: "", finlandRegion: "", newZealandRegion: "", greeceRegion: "", spainRegion: "", portugalRegion: "", belgiumRegion: "", czechRegion: "", austriaRegion: "", hungaryRegion: "", polandRegion: "", colombiaRegion: "", vietnamRegion: "", thailandRegion: "", romaniaRegion: "", swissRegion: "", croatiaRegion: "", irelandRegion: "", icelandRegion: "", philippinesRegion: "", ukraineRegion: "", georgiaRegion: "", bulgariaRegion: "", mongoliaRegion: "", uzbekistanRegion: "", armeniaRegion: "", chileRegion: "", moroccoRegion: "", ghanaRegion: "", guatemalaRegion: "", tunisiaRegion: "", sriLankaRegion: "", senegalRegion: "", maliRegion: "", laosRegion: "", algeriaRegion: "", madagascarRegion: "", boliviaRegion: "", malaysiaRegion: "", kenyaRegion: "", estoniaRegion: "", lithuaniaRegion: "", latviaRegion: "", slovakiaRegion: "", serbiaRegion: "", bangladeshRegion: "", panamaRegion: "", bhutanRegion: "", uruguayRegion: "", cyprusRegion: "", sudanRegion: "", vanuatuRegion: "", maltaRegion: "", paraguayRegion: "", albaniaRegion: "", ecuadorRegion: "", sloveniaRegion: "", bosniaRegion: "", macedoniaRegion: "", montenegroRegion: "", moldovaRegion: "", kyrgyzstanRegion: "", kazakhstanRegion: "", turkmenistanRegion: "", tajikistanRegion: "", germanyRegion: "", canadaRegion: "", argentinaRegion: "", omanRegion: "", iraqRegion: "", tongaRegion: "", syriaRegion: "", jordanRegion: "", lebanonRegion: "", yemenRegion: "", afghanistanRegion: "", azerbaijanRegion: "", mozambiqueRegion: "", zimbabweRegion: "", namibiaRegion: "", botswanaRegion: "", angolaRegion: "", usRegion: "", sudanRegion: "", solomonRegion: "", samoaRegion: "", pngRegion: "", tanzaniaRegion: "", rwandaRegion: "", beninRegion: "", ugandaRegion: "", zambiaRegion: "", malawiRegion: "", lesothoRegion: "", eswatiniRegion: "", gambiaRegion: "", sierraLeoneRegion: "", vanuatuRegion: "", dominicanRegion: "", ukRegion: "", pakistanRegion: "", australiaRegion: "", brazilRegion: "", southAfricaRegion: "", nigeriaRegion: "", congoKinshasaRegion: "", cameroonRegion: "", cubaRegion: "", saudiRegion: "", russiaRegion: "", jamaicaRegion: "", fijiRegion: "", myanmarRegion: "", ethiopiaRegion: "", nepalRegion: "", q: "", who: "全部人群"});
      sync();
      render();
    };
    empty.append(make("p", "", "这个组合尚未收录条目。"), reset);
    results.append(empty);
  }
  window.cinemaExperience?.update(state, items, stages);
}

function openDetail(id){
 const i=catalog.find(x=>x.id===id);if(!i)return;
 const wrap=$("#detail-body");wrap.replaceChildren();const h=make("h2","",i.title);h.id="dtitle";
 wrap.append(make("span","eyebrow",(catalogPeriod(i) || i.era)+"　／　"+i.when),h);
 const generated = window.wornNotes?.[id] || {};
 const comparison = make("div", "image-comparison");
 const caption = i.imageReview?.status === "verified"
   ? (i.evidence
     ? "AI 生成的真人穿着复原。画面中超出文献与馆藏记录的细节属于演绎。"
     : "AI 生成的穿着情境。具体断代与结构依据见参考图和资料说明。")
   : i.imageReview?.status === "needs-regeneration"
     ? "此主图未通过 AI 真人试穿审核，等待重新生成。"
       + (i.imageReview.reason ? "原因：" + i.imageReview.reason : "")
     : "此主图尚未完成人工真实性核验，不能视作已确认的 AI 真人穿着复原。";
 comparison.append(detailFigure(demonstrationLabel(i), wornPath(i), demonstrationAlt(i),
   [i.when, i.indexPlace || i.place, caption].filter(Boolean).join(" · ")));
 const reference = i.evidence ? i.reference : "assets/" + i.img;
 if (reference) {
   const referenceType = i.referenceKind || "证据参考图";
   comparison.append(detailFigure(referenceType, reference, i.title, i.caption));
 } else {
   comparison.classList.add("single-image");
 }
 wrap.append(comparison, make("small","place",[i.place, i.evidenceType, i.group.join(" / ")].filter(Boolean).join("　·　")));
 if (i.background) wrap.append(make("h3", "", "历史背景"), make("p", "", i.background));
 if (i.evidence) wrap.append(make("p", "", i.short));
 if (i.body) wrap.append(make("p", "", i.body));
 if (i.geography?.length) wrap.append(make("p", "place", i.geography.join("　·　")));
 if (generated.brief || generated.prompt) {
   const info = make("section", "generation-info");
   if (generated.brief) info.append(make("h3", "", "生成依据"), make("p", "", generated.brief));
   if (generated.prompt) {
     const disclosure = make("details", "generation-prompt");
     disclosure.append(make("summary", "", "查看生成提示词"), make("p", "", generated.prompt));
     info.append(disclosure);
   }
   wrap.append(info);
 }
 wrap.append(make("h3", "", "资料说明"), make("p", "", i.caveat));
 if(i.sources.length){wrap.append(make("h3","","资料出处"));const list=make("ul","source");for(const [title,url] of i.sources){const l=make("li"),a=make("a","",title+" ↗");a.href=url;a.target="_blank";a.rel="noopener noreferrer";l.append(a);list.append(l);}wrap.append(list);}
 addRegionalComparison(wrap, id);
 const related=catalog.filter(x=>x.id!==id&&((i.japanPeriod ? x.japanPeriod===i.japanPeriod : x.era===i.era||x.tags.includes(i.tags[0])))).slice(0,3);if(related.length){wrap.append(make("h3","","关联阅读"));const div=make("div","era-buttons");for(const x of related){const b=make("button","",x.title);b.onclick=()=>openDetail(x.id);div.append(b);}wrap.append(div);}
 history.replaceState(null,"","#"+id);if(!detail.open)detail.showModal();detail.scrollTop=0;
}
function addRegionalComparison(wrap, id) {
 const comparison = regionalComparisons.find(group=>group.ids.includes(id));
 if (!comparison) return;
 const links=make("div","era-buttons");
 for (const otherId of comparison.ids) {
   if (otherId===id) continue;
   const item=catalog.find(entry=>entry.id===otherId);
   const button=make("button","",item.title);
   button.type="button";
   button.onclick=()=>openDetail(otherId);
   links.append(button);
 }
 wrap.append(make("h3","",comparison.heading || "区域对照"),make("p","",comparison.text),links);
}
detail.querySelector(".close").onclick=()=>detail.close();
detail.addEventListener("click",e=>{if(e.target===detail){const r=detail.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)detail.close();}});
detail.addEventListener("close",()=>{const u=new URL(location.href);u.hash="";history.replaceState(null,"",u);});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>pickView(b.dataset.view));
function addOptions(select, values) {
  select.append(...values.map(value => {
    const option = make("option", "", value);
    option.value = value;
    return option;
  }));
}
const chinaRegions = chinaRegionOptions.filter(region => historicalItems.some(item => item.chinaRegion === region));
const japanAreas = japanAreasOrder.filter(region =>
  historicalItems.some(item => item.japanPeriod && japanArea(item) === region));
const denmarkRegions = [...new Set(historicalItems.filter(item => item.country === "丹麦").map(item => item.denmarkRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const portugalRegions = portugalRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "葡萄牙" && item.portugalRegion === region));
const czechRegions = czechRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "捷克" && item.czechRegion === region));
const austriaRegions = austriaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "奥地利" && item.austriaRegion === region));
const hungaryRegions = hungaryRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "匈牙利" && item.hungaryRegion === region));
const polandRegions = polandRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "波兰" && item.polandRegion === region));
const colombiaRegions = colombiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "哥伦比亚" && item.colombiaRegion === region));
const vietnamRegions = vietnamRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "越南" && item.vietnamRegion === region));
const thailandRegions = thailandRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "泰国" && item.thailandRegion === region));
const romaniaRegions = romaniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "罗马尼亚" && item.romaniaRegion === region));
const swissRegions = swissRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "瑞士" && item.swissRegion === region));
const croatiaRegions = croatiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "克罗地亚" && item.croatiaRegion === region));
const irelandRegions = irelandRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "爱尔兰" && item.irelandRegion === region));
const icelandRegions = icelandRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "冰岛" && item.icelandRegion === region));
const philippinesRegions = philippinesRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "菲律宾" && item.philippinesRegion === region));
const ukraineRegions = ukraineRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "乌克兰" && item.ukraineRegion === region));
const georgiaRegions = georgiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "格鲁吉亚" && item.georgiaRegion === region));
const bulgariaRegions = bulgariaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "保加利亚" && item.bulgariaRegion === region));
const mongoliaRegions = mongoliaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "蒙古国" && item.mongoliaRegion === region));
const uzbekistanRegions = uzbekistanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "乌兹别克斯坦" && item.uzbekistanRegion === region));
const armeniaRegions = armeniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "亚美尼亚" && item.armeniaRegion === region));
const chileRegions = chileRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "智利" && item.chileRegion === region));
const moroccoRegions = moroccoRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "摩洛哥" && item.moroccoRegion === region));

const ghanaRegions = ghanaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "加纳" && item.ghanaRegion === region));

const guatemalaRegions = guatemalaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "危地马拉" && item.guatemalaRegion === region));

const tunisiaRegions = tunisiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "突尼斯" && item.tunisiaRegion === region));

const sriLankaRegions = sriLankaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "斯里兰卡" && item.sriLankaRegion === region));

const senegalRegions = senegalRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "塞内加尔" && item.senegalRegion === region));

const maliRegions = maliRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "马里" && item.maliRegion === region));

const laosRegions = laosRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "老挝" && item.laosRegion === region));
const algeriaRegions = algeriaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿尔及利亚" && item.algeriaRegion === region));
const madagascarRegions = madagascarRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "马达加斯加" && item.madagascarRegion === region));
const boliviaRegions = boliviaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "玻利维亚" && item.boliviaRegion === region));
const malaysiaRegions = malaysiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "马来西亚" && item.malaysiaRegion === region));
const kenyaRegions = kenyaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "肯尼亚" && item.kenyaRegion === region));
const estoniaRegions = estoniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "爱沙尼亚" && item.estoniaRegion === region));
const lithuaniaRegions = lithuaniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "立陶宛" && item.lithuaniaRegion === region));
const latviaRegions = latviaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "拉脱维亚" && item.latviaRegion === region));
const slovakiaRegions = slovakiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "斯洛伐克" && item.slovakiaRegion === region));
const serbiaRegions = serbiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "塞尔维亚" && item.serbiaRegion === region));
const bangladeshRegions = bangladeshRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "孟加拉国" && item.bangladeshRegion === region));
const panamaRegions = panamaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "巴拿马" && item.panamaRegion === region));
const bhutanRegions = bhutanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "不丹" && item.bhutanRegion === region));
const uruguayRegions = uruguayRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "乌拉圭" && item.uruguayRegion === region));
const cyprusRegions = cyprusRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "塞浦路斯" && item.cyprusRegion === region));
const maltaRegions = maltaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "马耳他" && item.maltaRegion === region));
const paraguayRegions = paraguayRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "巴拉圭" && item.paraguayRegion === region));
const albaniaRegions = albaniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿尔巴尼亚" && item.albaniaRegion === region));
const ecuadorRegions = ecuadorRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "厄瓜多尔" && item.ecuadorRegion === region));
const sloveniaRegions = sloveniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "斯洛文尼亚" && item.sloveniaRegion === region));
const bosniaRegions = bosniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "波斯尼亚和黑塞哥维那" && item.bosniaRegion === region));
const macedoniaRegions = macedoniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "北马其顿" && item.macedoniaRegion === region));
const montenegroRegions = montenegroRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "黑山" && item.montenegroRegion === region));
const moldovaRegions = moldovaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "摩尔多瓦" && item.moldovaRegion === region));
const kyrgyzstanRegions = kyrgyzstanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "吉尔吉斯斯坦" && item.kyrgyzstanRegion === region));
const kazakhstanRegions = kazakhstanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "哈萨克斯坦" && item.kazakhstanRegion === region));
const turkmenistanRegions = turkmenistanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "土库曼斯坦" && item.turkmenistanRegion === region));
const tajikistanRegions = tajikistanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "塔吉克斯坦" && item.tajikistanRegion === region));
const germanyRegions = germanyRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "德国" && item.germanyRegion === region));
const canadaRegions = canadaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "加拿大" && item.canadaRegion === region));
const argentinaRegions = argentinaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿根廷" && item.argentinaRegion === region));
const omanRegions = omanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿曼" && item.omanRegion === region));
const iraqRegions = iraqRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "伊拉克" && item.iraqRegion === region));
const tongaRegions = tongaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "汤加" && item.tongaRegion === region));
const syriaRegions = syriaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "叙利亚" && item.syriaRegion === region));
const jordanRegions = jordanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "约旦" && item.jordanRegion === region));
const lebanonRegions = lebanonRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "黎巴嫩" && item.lebanonRegion === region));
const yemenRegions = yemenRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "也门" && item.yemenRegion === region));
const afghanistanRegions = afghanistanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿富汗" && item.afghanistanRegion === region));
const azerbaijanRegions = azerbaijanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "阿塞拜疆" && item.azerbaijanRegion === region));
const mozambiqueRegions = mozambiqueRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "莫桑比克" && item.mozambiqueRegion === region));
const zimbabweRegions = zimbabweRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "津巴布韦" && item.zimbabweRegion === region));
const namibiaRegions = namibiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "纳米比亚" && item.namibiaRegion === region));
const botswanaRegions = botswanaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "博茨瓦纳" && item.botswanaRegion === region));
const angolaRegions = angolaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "安哥拉" && item.angolaRegion === region));
const usRegions = usRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "美国" && item.usRegion === region));
const sudanRegions = sudanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "苏丹" && item.sudanRegion === region));
const solomonRegions = solomonRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "所罗门群岛" && item.solomonRegion === region));
const samoaRegions = samoaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "萨摩亚" && item.samoaRegion === region));
const pngRegions = pngRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "巴布亚新几内亚" && item.pngRegion === region));
const tanzaniaRegions = tanzaniaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "坦桑尼亚" && item.tanzaniaRegion === region));
const rwandaRegions = rwandaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "卢旺达" && item.rwandaRegion === region));
const beninRegions = beninRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "贝宁" && item.beninRegion === region));
const ugandaRegions = ugandaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "乌干达" && item.ugandaRegion === region));
const zambiaRegions = zambiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "赞比亚" && item.zambiaRegion === region));
const malawiRegions = malawiRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "马拉维" && item.malawiRegion === region));
const lesothoRegions = lesothoRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "莱索托" && item.lesothoRegion === region));
const eswatiniRegions = eswatiniRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "斯威士兰" && item.eswatiniRegion === region));
const gambiaRegions = gambiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "冈比亚" && item.gambiaRegion === region));
const sierraLeoneRegions = sierraLeoneRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "塞拉利昂" && item.sierraLeoneRegion === region));
const vanuatuRegions = vanuatuRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "瓦努阿图" && item.vanuatuRegion === region));
const dominicanRegions = dominicanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "多米尼加" && item.dominicanRegion === region));
const ukRegions = ukRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "英国" && item.ukRegion === region));
const pakistanRegions = pakistanRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "巴基斯坦" && item.pakistanRegion === region));
const australiaRegions = australiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "澳大利亚" && item.australiaRegion === region));
const brazilRegions = brazilRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "巴西" && item.brazilRegion === region));
const southAfricaRegions = southAfricaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "南非" && item.southAfricaRegion === region));
const nigeriaRegions = nigeriaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "尼日利亚" && item.nigeriaRegion === region));
const congoKinshasaRegions = congoKinshasaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "刚果民主共和国" && item.congoKinshasaRegion === region));
const cameroonRegions = cameroonRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "喀麦隆" && item.cameroonRegion === region));
const cubaRegions = cubaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "古巴" && item.cubaRegion === region));
const saudiRegions = saudiRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "沙特阿拉伯" && item.saudiRegion === region));
const russiaRegions = russiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "俄罗斯" && item.russiaRegion === region));
const jamaicaRegions = jamaicaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "牙买加" && item.jamaicaRegion === region));
const fijiRegions = fijiRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "斐济" && item.fijiRegion === region));
const myanmarRegions = myanmarRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "缅甸" && item.myanmarRegion === region));

const ethiopiaRegions = ethiopiaRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "埃塞俄比亚" && item.ethiopiaRegion === region));

const nepalRegions = nepalRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "尼泊尔" && item.nepalRegion === region));
const belgiumRegions = belgiumRegionsOrder.filter(region =>
  historicalItems.some(item => item.country === "比利时" && item.belgiumRegion === region));
const spainRegions = [...new Set(historicalItems.filter(item => item.country === "西班牙").map(item => item.spainRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const greeceRegions = [...new Set(historicalItems.filter(item => item.country === "希腊").map(item => item.greeceRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const newZealandRegions = [...new Set(historicalItems.filter(item => item.country === "新西兰").map(item => item.newZealandRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const finlandRegions = [...new Set(historicalItems.filter(item => item.country === "芬兰").map(item => item.finlandRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const cambodiaRegions = [...new Set(historicalItems.filter(item => item.country === "柬埔寨").map(item => item.cambodiaRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const peruRegions = [...new Set(historicalItems.filter(item => item.country === "秘鲁").map(item => item.peruRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const norwayRegions = [...new Set(historicalItems.filter(item => item.country === "挪威").map(item => item.norwayRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const indonesiaRegions = [...new Set(historicalItems.filter(item => item.country === "印度尼西亚").map(item => item.indonesiaRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const franceRegions = [...new Set(historicalItems.filter(item => item.country === "法国").map(item => item.franceRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const iranRegions = [...new Set(historicalItems.filter(item => item.country === "伊朗").map(item => item.iranRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const netherlandsRegions = [...new Set(historicalItems.filter(item => item.country === "荷兰").map(item => item.netherlandsRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const turkeyRegions = [...new Set(historicalItems.filter(item => item.country === "土耳其").map(item => item.turkeyRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const swedenRegions = [...new Set(historicalItems.filter(item => item.country === "瑞典").map(item => item.swedenRegion).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, "zh-CN"));
const indiaRegions = indiaRegionsOrder.filter(region => historicalItems.some(item => item.indiaRegion === region));
addOptions($("#country"), timelinePlaceNames);
addOptions($("#china-region"), chinaRegions);
addOptions($("#japan-area"), japanAreas);
addOptions($("#denmark-region"), denmarkRegions);
addOptions($("#cambodia-region"), cambodiaRegions);
addOptions($("#finland-region"), finlandRegions);
addOptions($("#new-zealand-region"), newZealandRegions);
addOptions($("#greece-region"), greeceRegions);
addOptions($("#spain-region"), spainRegions);
addOptions($("#portugal-region"), portugalRegions);
addOptions($("#belgium-region"), belgiumRegions);
addOptions($("#czech-region"), czechRegions);
addOptions($("#austria-region"), austriaRegions);
addOptions($("#hungary-region"), hungaryRegions);
addOptions($("#poland-region"), polandRegions);
addOptions($("#colombia-region"), colombiaRegions);
addOptions($("#vietnam-region"), vietnamRegions);
addOptions($("#thailand-region"), thailandRegions);
addOptions($("#romania-region"), romaniaRegions);
addOptions($("#swiss-region"), swissRegions);
addOptions($("#croatia-region"), croatiaRegions);
addOptions($("#ireland-region"), irelandRegions);
addOptions($("#iceland-region"), icelandRegions);
addOptions($("#philippines-region"), philippinesRegions);
addOptions($("#ukraine-region"), ukraineRegions);
addOptions($("#georgia-region"), georgiaRegions);
addOptions($("#bulgaria-region"), bulgariaRegions);
addOptions($("#mongolia-region"), mongoliaRegions);
addOptions($("#uzbekistan-region"), uzbekistanRegions);
addOptions($("#armenia-region"), armeniaRegions);
addOptions($("#chile-region"), chileRegions);
addOptions($("#morocco-region"), moroccoRegions);
addOptions($("#ghana-region"), ghanaRegions);
addOptions($("#guatemala-region"), guatemalaRegions);
addOptions($("#tunisia-region"), tunisiaRegions);
addOptions($("#sri-lanka-region"), sriLankaRegions);
addOptions($("#senegal-region"), senegalRegions);
addOptions($("#mali-region"), maliRegions);
addOptions($("#laos-region"), laosRegions);
addOptions($("#algeria-region"), algeriaRegions);
addOptions($("#madagascar-region"), madagascarRegions);
addOptions($("#bolivia-region"), boliviaRegions);
addOptions($("#malaysia-region"), malaysiaRegions);
addOptions($("#kenya-region"), kenyaRegions);
addOptions($("#estonia-region"), estoniaRegions);
addOptions($("#lithuania-region"), lithuaniaRegions);
addOptions($("#latvia-region"), latviaRegions);
addOptions($("#slovakia-region"), slovakiaRegions);
addOptions($("#serbia-region"), serbiaRegions);
addOptions($("#bangladesh-region"), bangladeshRegions);
addOptions($("#panama-region"), panamaRegions);
addOptions($("#bhutan-region"), bhutanRegions);
addOptions($("#uruguay-region"), uruguayRegions);
addOptions($("#cyprus-region"), cyprusRegions);
addOptions($("#malta-region"), maltaRegions);
addOptions($("#paraguay-region"), paraguayRegions);
addOptions($("#albania-region"), albaniaRegions);
addOptions($("#ecuador-region"), ecuadorRegions);
addOptions($("#slovenia-region"), sloveniaRegions);
addOptions($("#bosnia-region"), bosniaRegions);
addOptions($("#macedonia-region"), macedoniaRegions);
addOptions($("#montenegro-region"), montenegroRegions);
addOptions($("#moldova-region"), moldovaRegions);
addOptions($("#kyrgyzstan-region"), kyrgyzstanRegions);
addOptions($("#kazakhstan-region"), kazakhstanRegions);
addOptions($("#turkmenistan-region"), turkmenistanRegions);
addOptions($("#tajikistan-region"), tajikistanRegions);
addOptions($("#germany-region"), germanyRegions);
addOptions($("#canada-region"), canadaRegions);
addOptions($("#argentina-region"), argentinaRegions);
addOptions($("#oman-region"), omanRegions);
addOptions($("#iraq-region"), iraqRegions);
addOptions($("#tonga-region"), tongaRegions);
addOptions($("#syria-region"), syriaRegions);
addOptions($("#jordan-region"), jordanRegions);
addOptions($("#lebanon-region"), lebanonRegions);
addOptions($("#yemen-region"), yemenRegions);
addOptions($("#afghanistan-region"), afghanistanRegions);
addOptions($("#azerbaijan-region"), azerbaijanRegions);
addOptions($("#mozambique-region"), mozambiqueRegions);
addOptions($("#zimbabwe-region"), zimbabweRegions);
addOptions($("#namibia-region"), namibiaRegions);
addOptions($("#botswana-region"), botswanaRegions);
addOptions($("#angola-region"), angolaRegions);
addOptions($("#united-states-region"), usRegions);
addOptions($("#sudan-region"), sudanRegions);
addOptions($("#solomon-islands-region"), solomonRegions);
addOptions($("#samoa-region"), samoaRegions);
addOptions($("#papua-new-guinea-region"), pngRegions);
addOptions($("#tanzania-region"), tanzaniaRegions);
addOptions($("#rwanda-region"), rwandaRegions);
addOptions($("#benin-region"), beninRegions);
addOptions($("#uganda-region"), ugandaRegions);
addOptions($("#zambia-region"), zambiaRegions);
addOptions($("#malawi-region"), malawiRegions);
addOptions($("#lesotho-region"), lesothoRegions);
addOptions($("#eswatini-region"), eswatiniRegions);
addOptions($("#gambia-region"), gambiaRegions);
addOptions($("#sierra-leone-region"), sierraLeoneRegions);
addOptions($("#vanuatu-region"), vanuatuRegions);
addOptions($("#dominican-republic-region"), dominicanRegions);
addOptions($("#united-kingdom-region"), ukRegions);
addOptions($("#pakistan-region"), pakistanRegions);
addOptions($("#australia-region"), australiaRegions);
addOptions($("#brazil-region"), brazilRegions);
addOptions($("#south-africa-region"), southAfricaRegions);
addOptions($("#nigeria-region"), nigeriaRegions);
addOptions($("#congo-kinshasa-region"), congoKinshasaRegions);
addOptions($("#cameroon-region"), cameroonRegions);
addOptions($("#cuba-region"), cubaRegions);
addOptions($("#saudi-region"), saudiRegions);
addOptions($("#russia-region"), russiaRegions);
addOptions($("#jamaica-region"), jamaicaRegions);
addOptions($("#fiji-region"), fijiRegions);
addOptions($("#myanmar-region"), myanmarRegions);
addOptions($("#ethiopia-region"), ethiopiaRegions);
addOptions($("#nepal-region"), nepalRegions);
addOptions($("#peru-region"), peruRegions);
addOptions($("#norway-region"), norwayRegions);
addOptions($("#indonesia-region"), indonesiaRegions);
addOptions($("#france-region"), franceRegions);
addOptions($("#iran-region"), iranRegions);
addOptions($("#netherlands-region"), netherlandsRegions);
addOptions($("#turkey-region"), turkeyRegions);
addOptions($("#sweden-region"), swedenRegions);
addOptions($("#india-region"), indiaRegions);
$("#featured-places").append(...featuredPlaces.map(([place, imageId]) => {
  const button = make("button", "place-card");
  button.type = "button";
  button.dataset.country = place;
  const image = make("img");
  image.src = wornPath({id: imageId});
  image.alt = "";
  image.loading = "lazy";
  const label = make("span", "place-card-label");
  label.append(make("strong", "", place), make("small", "", placeCounts.get(place) + " 条"));
  button.append(image, label);
  button.onclick = () => setCountry(place);
  return button;
}));
$("#country").onchange = event => setCountry(event.target.value);
$("#china-region").onchange = event => {
  state.chinaRegion = event.target.value;
  updateLocationFilter();
};
$("#japan-area").onchange = event => {
  state.japanArea = event.target.value;
  updateLocationFilter();
};
$("#denmark-region").onchange = event => {
  state.denmarkRegion = event.target.value;
  updateLocationFilter();
};
$("#portugal-region").onchange = event => {
  state.portugalRegion = event.target.value;
  updateLocationFilter();
};
$("#czech-region").onchange = event => {
  state.czechRegion = event.target.value;
  updateLocationFilter();
};
$("#austria-region").onchange = event => {
  state.austriaRegion = event.target.value;
  updateLocationFilter();
};
$("#hungary-region").onchange = event => {
  state.hungaryRegion = event.target.value;
  updateLocationFilter();
};
$("#poland-region").onchange = event => {
  state.polandRegion = event.target.value;
  updateLocationFilter();
};
$("#colombia-region").onchange = event => {
  state.colombiaRegion = event.target.value;
  updateLocationFilter();
};
$("#vietnam-region").onchange = event => {
  state.vietnamRegion = event.target.value;
  updateLocationFilter();
};
$("#thailand-region").onchange = event => {
  state.thailandRegion = event.target.value;
  updateLocationFilter();
};
$("#romania-region").onchange = event => {
  state.romaniaRegion = event.target.value;
  updateLocationFilter();
};
$("#swiss-region").onchange = event => {
  state.swissRegion = event.target.value;
  updateLocationFilter();
};
$("#croatia-region").onchange = event => {
  state.croatiaRegion = event.target.value;
  updateLocationFilter();
};
$("#ireland-region").onchange = event => {
  state.irelandRegion = event.target.value;
  updateLocationFilter();
};
$("#iceland-region").onchange = event => {
  state.icelandRegion = event.target.value;
  updateLocationFilter();
};
$("#philippines-region").onchange = event => {
  state.philippinesRegion = event.target.value;
  updateLocationFilter();
};
$("#ukraine-region").onchange = event => {
  state.ukraineRegion = event.target.value;
  updateLocationFilter();
};
$("#georgia-region").onchange = event => {
  state.georgiaRegion = event.target.value;
  updateLocationFilter();
};
$("#bulgaria-region").onchange = event => {
  state.bulgariaRegion = event.target.value;
  updateLocationFilter();
};
$("#mongolia-region").onchange = event => {
  state.mongoliaRegion = event.target.value;
  updateLocationFilter();
};
$("#uzbekistan-region").onchange = event => {
  state.uzbekistanRegion = event.target.value;
  updateLocationFilter();
};
$("#armenia-region").onchange = event => {
  state.armeniaRegion = event.target.value;
  updateLocationFilter();
};
$("#chile-region").onchange = event => {
  state.chileRegion = event.target.value;
  updateLocationFilter();
};
$("#morocco-region").onchange = event => {
  state.moroccoRegion = event.target.value;
  updateLocationFilter();
};
$("#ghana-region").onchange = event => {
  state.ghanaRegion = event.target.value;
  updateLocationFilter();
};
$("#guatemala-region").onchange = event => {
  state.guatemalaRegion = event.target.value;
  updateLocationFilter();
};
$("#tunisia-region").onchange = event => {
  state.tunisiaRegion = event.target.value;
  updateLocationFilter();
};
$("#sri-lanka-region").onchange = event => {
  state.sriLankaRegion = event.target.value;
  updateLocationFilter();
};
$("#senegal-region").onchange = event => {
  state.senegalRegion = event.target.value;
  updateLocationFilter();
};
$("#mali-region").onchange = event => {
  state.maliRegion = event.target.value;
  updateLocationFilter();
};
$("#laos-region").onchange = event => {
  state.laosRegion = event.target.value;
  updateLocationFilter();
};
$("#algeria-region").onchange = event => {
  state.algeriaRegion = event.target.value;
  updateLocationFilter();
};
$("#madagascar-region").onchange = event => {
  state.madagascarRegion = event.target.value;
  updateLocationFilter();
};
$("#bolivia-region").onchange = event => {
  state.boliviaRegion = event.target.value;
  updateLocationFilter();
};
$("#malaysia-region").onchange = event => {
  state.malaysiaRegion = event.target.value;
  updateLocationFilter();
};
$("#kenya-region").onchange = event => {
  state.kenyaRegion = event.target.value;
  updateLocationFilter();
};
$("#estonia-region").onchange = event => {
  state.estoniaRegion = event.target.value;
  updateLocationFilter();
};
$("#lithuania-region").onchange = event => {
  state.lithuaniaRegion = event.target.value;
  updateLocationFilter();
};
$("#latvia-region").onchange = event => {
  state.latviaRegion = event.target.value;
  updateLocationFilter();
};
$("#slovakia-region").onchange = event => {
  state.slovakiaRegion = event.target.value;
  updateLocationFilter();
};
$("#serbia-region").onchange = event => {
  state.serbiaRegion = event.target.value;
  updateLocationFilter();
};
$("#bangladesh-region").onchange = event => {
  state.bangladeshRegion = event.target.value;
  updateLocationFilter();
};
$("#panama-region").onchange = event => {
  state.panamaRegion = event.target.value;
  updateLocationFilter();
};
$("#bhutan-region").onchange = event => {
  state.bhutanRegion = event.target.value;
  updateLocationFilter();
};
$("#uruguay-region").onchange = event => {
  state.uruguayRegion = event.target.value;
  updateLocationFilter();
};
$("#cyprus-region").onchange = event => {
  state.cyprusRegion = event.target.value;
  updateLocationFilter();
};
$("#malta-region").onchange = event => {
  state.maltaRegion = event.target.value;
  updateLocationFilter();
};
$("#paraguay-region").onchange = event => {
  state.paraguayRegion = event.target.value;
  updateLocationFilter();
};
$("#albania-region").onchange = event => {
  state.albaniaRegion = event.target.value;
  updateLocationFilter();
};
$("#ecuador-region").onchange = event => {
  state.ecuadorRegion = event.target.value;
  updateLocationFilter();
};
$("#slovenia-region").onchange = event => {
  state.sloveniaRegion = event.target.value;
  updateLocationFilter();
};
$("#bosnia-region").onchange = event => {
  state.bosniaRegion = event.target.value;
  updateLocationFilter();
};
$("#macedonia-region").onchange = event => {
  state.macedoniaRegion = event.target.value;
  updateLocationFilter();
};
$("#montenegro-region").onchange = event => {
  state.montenegroRegion = event.target.value;
  updateLocationFilter();
};
$("#moldova-region").onchange = event => {
  state.moldovaRegion = event.target.value;
  updateLocationFilter();
};
$("#kyrgyzstan-region").onchange = event => {
  state.kyrgyzstanRegion = event.target.value;
  updateLocationFilter();
};
$("#kazakhstan-region").onchange = event => {
  state.kazakhstanRegion = event.target.value;
  updateLocationFilter();
};
$("#turkmenistan-region").onchange = event => {
  state.turkmenistanRegion = event.target.value;
  updateLocationFilter();
};
$("#tajikistan-region").onchange = event => {
  state.tajikistanRegion = event.target.value;
  updateLocationFilter();
};
$("#germany-region").onchange = event => {
  state.germanyRegion = event.target.value;
  updateLocationFilter();
};
$("#canada-region").onchange = event => {
  state.canadaRegion = event.target.value;
  updateLocationFilter();
};
$("#argentina-region").onchange = event => {
  state.argentinaRegion = event.target.value;
  updateLocationFilter();
};
$("#oman-region").onchange = event => {
  state.omanRegion = event.target.value;
  updateLocationFilter();
};
$("#iraq-region").onchange = event => {
  state.iraqRegion = event.target.value;
  updateLocationFilter();
};
$("#tonga-region").onchange = event => {
  state.tongaRegion = event.target.value;
  updateLocationFilter();
};
$("#syria-region").onchange = event => {
  state.syriaRegion = event.target.value;
  updateLocationFilter();
};
$("#jordan-region").onchange = event => {
  state.jordanRegion = event.target.value;
  updateLocationFilter();
};
$("#lebanon-region").onchange = event => {
  state.lebanonRegion = event.target.value;
  updateLocationFilter();
};
$("#yemen-region").onchange = event => {
  state.yemenRegion = event.target.value;
  updateLocationFilter();
};
$("#afghanistan-region").onchange = event => {
  state.afghanistanRegion = event.target.value;
  updateLocationFilter();
};
$("#azerbaijan-region").onchange = event => {
  state.azerbaijanRegion = event.target.value;
  updateLocationFilter();
};
$("#mozambique-region").onchange = event => {
  state.mozambiqueRegion = event.target.value;
  updateLocationFilter();
};
$("#zimbabwe-region").onchange = event => {
  state.zimbabweRegion = event.target.value;
  updateLocationFilter();
};
$("#namibia-region").onchange = event => {
  state.namibiaRegion = event.target.value;
  updateLocationFilter();
};
$("#botswana-region").onchange = event => {
  state.botswanaRegion = event.target.value;
  updateLocationFilter();
};
$("#angola-region").onchange = event => {
  state.angolaRegion = event.target.value;
  updateLocationFilter();
};
$("#united-states-region").onchange = event => {
  state.usRegion = event.target.value;
  updateLocationFilter();
};
$("#sudan-region").onchange = event => {
  state.sudanRegion = event.target.value;
  updateLocationFilter();
};
$("#solomon-islands-region").onchange = event => {
  state.solomonRegion = event.target.value;
  updateLocationFilter();
};
$("#samoa-region").onchange = event => {
  state.samoaRegion = event.target.value;
  updateLocationFilter();
};
$("#papua-new-guinea-region").onchange = event => {
  state.pngRegion = event.target.value;
  updateLocationFilter();
};
$("#tanzania-region").onchange = event => {
  state.tanzaniaRegion = event.target.value;
  updateLocationFilter();
};
$("#rwanda-region").onchange = event => {
  state.rwandaRegion = event.target.value;
  updateLocationFilter();
};
$("#benin-region").onchange = event => {
  state.beninRegion = event.target.value;
  updateLocationFilter();
};
$("#uganda-region").onchange = event => {
  state.ugandaRegion = event.target.value;
  updateLocationFilter();
};
$("#zambia-region").onchange = event => {
  state.zambiaRegion = event.target.value;
  updateLocationFilter();
};
$("#malawi-region").onchange = event => {
  state.malawiRegion = event.target.value;
  updateLocationFilter();
};
$("#lesotho-region").onchange = event => {
  state.lesothoRegion = event.target.value;
  updateLocationFilter();
};
$("#eswatini-region").onchange = event => {
  state.eswatiniRegion = event.target.value;
  updateLocationFilter();
};
$("#gambia-region").onchange = event => {
  state.gambiaRegion = event.target.value;
  updateLocationFilter();
};
$("#sierra-leone-region").onchange = event => {
  state.sierraLeoneRegion = event.target.value;
  updateLocationFilter();
};
$("#vanuatu-region").onchange = event => {
  state.vanuatuRegion = event.target.value;
  updateLocationFilter();
};
$("#dominican-republic-region").onchange = event => {
  state.dominicanRegion = event.target.value;
  updateLocationFilter();
};
$("#united-kingdom-region").onchange = event => {
  state.ukRegion = event.target.value;
  updateLocationFilter();
};
$("#pakistan-region").onchange = event => {
  state.pakistanRegion = event.target.value;
  updateLocationFilter();
};
$("#australia-region").onchange = event => {
  state.australiaRegion = event.target.value;
  updateLocationFilter();
};
$("#brazil-region").onchange = event => {
  state.brazilRegion = event.target.value;
  updateLocationFilter();
};
$("#south-africa-region").onchange = event => {
  state.southAfricaRegion = event.target.value;
  updateLocationFilter();
};
$("#nigeria-region").onchange = event => {
  state.nigeriaRegion = event.target.value;
  updateLocationFilter();
};
$("#congo-kinshasa-region").onchange = event => {
  state.congoKinshasaRegion = event.target.value;
  updateLocationFilter();
};
$("#cameroon-region").onchange = event => {
  state.cameroonRegion = event.target.value;
  updateLocationFilter();
};
$("#cuba-region").onchange = event => {
  state.cubaRegion = event.target.value;
  updateLocationFilter();
};
$("#saudi-region").onchange = event => {
  state.saudiRegion = event.target.value;
  updateLocationFilter();
};
$("#russia-region").onchange = event => {
  state.russiaRegion = event.target.value;
  updateLocationFilter();
};
$("#jamaica-region").onchange = event => {
  state.jamaicaRegion = event.target.value;
  updateLocationFilter();
};
$("#fiji-region").onchange = event => {
  state.fijiRegion = event.target.value;
  updateLocationFilter();
};
$("#myanmar-region").onchange = event => {
  state.myanmarRegion = event.target.value;
  updateLocationFilter();
};
$("#ethiopia-region").onchange = event => {
  state.ethiopiaRegion = event.target.value;
  updateLocationFilter();
};
$("#nepal-region").onchange = event => {
  state.nepalRegion = event.target.value;
  updateLocationFilter();
};
$("#belgium-region").onchange = event => {
  state.belgiumRegion = event.target.value;
  updateLocationFilter();
};
$("#spain-region").onchange = event => {
  state.spainRegion = event.target.value;
  updateLocationFilter();
};
$("#greece-region").onchange = event => {
  state.greeceRegion = event.target.value;
  updateLocationFilter();
};
$("#new-zealand-region").onchange = event => {
  state.newZealandRegion = event.target.value;
  updateLocationFilter();
};
$("#finland-region").onchange = event => {
  state.finlandRegion = event.target.value;
  updateLocationFilter();
};
$("#cambodia-region").onchange = event => {
  state.cambodiaRegion = event.target.value;
  updateLocationFilter();
};
$("#peru-region").onchange = event => {
  state.peruRegion = event.target.value;
  updateLocationFilter();
};
$("#norway-region").onchange = event => {
  state.norwayRegion = event.target.value;
  updateLocationFilter();
};
$("#indonesia-region").onchange = event => {
  state.indonesiaRegion = event.target.value;
  updateLocationFilter();
};
$("#france-region").onchange = event => {
  state.franceRegion = event.target.value;
  updateLocationFilter();
};
$("#iran-region").onchange = event => {
  state.iranRegion = event.target.value;
  updateLocationFilter();
};
$("#netherlands-region").onchange = event => {
  state.netherlandsRegion = event.target.value;
  updateLocationFilter();
};
$("#turkey-region").onchange = event => {
  state.turkeyRegion = event.target.value;
  updateLocationFilter();
};
$("#sweden-region").onchange = event => {
  state.swedenRegion = event.target.value;
  updateLocationFilter();
};
$("#india-region").onchange = event => {
  state.indiaRegion = event.target.value;
  updateLocationFilter();
};
function updateLocationFilter() {
  if (state.period && !availableStages().some(([stage]) => stage === state.period)) state.period = "";
  sync();
  render();
}
$("#frontier-toggle").onclick = () => {
  Object.assign(state, {selection: inFrontierChapter() ? defaultChoice("time") : frontierChapter, period: ""});
  sync();
  render();
};
$("#legacy-scope").onclick = () => setChoice(defaultChoice("time"));
$("#browse-timeline").onclick = () => {
  const chronology = $("#cinema-chronology");
  chronology.focus({preventScroll: true});
  chronology.scrollIntoView({behavior: motionAllowed() ? "smooth" : "instant", block: "start"});
};
$("#who").onchange=e=>{state.who=e.target.value;sync();render();};
$("#query").oninput=e=>{state.q=e.target.value;sync();render();};
const params = new URLSearchParams(location.search);
if (Object.hasOwn(views, params.get("view"))) state.view = params.get("view");
const section = params.get("section");
state.selection = views[state.view].choices.includes(section) ? section : defaultChoice(state.view);
if (state.view === "time") {
  const legacyCountries = {[chinaChapter]: "中国", [frontierChapter]: "中国", [japanChapter]: "日本", "古埃及": "埃及"};
  state.country = timelinePlaceNames.includes(params.get("country")) ? params.get("country") : (Object.hasOwn(legacyCountries, section) ? legacyCountries[section] : "");
  if (inChineseCatalog() && chinaRegions.includes(params.get("chinaRegion"))) state.chinaRegion = params.get("chinaRegion");
  if (inJapanChapter() && japanAreas.includes(params.get("japanRegion"))) state.japanArea = params.get("japanRegion");
  if (inDenmarkTimeline() && denmarkRegions.includes(params.get("denmarkRegion"))) state.denmarkRegion = params.get("denmarkRegion");
  if (inCambodiaTimeline() && cambodiaRegions.includes(params.get("cambodiaRegion"))) state.cambodiaRegion = params.get("cambodiaRegion");
  if (inFinlandTimeline() && finlandRegions.includes(params.get("finlandRegion"))) state.finlandRegion = params.get("finlandRegion");
  if (inNewZealandTimeline() && newZealandRegions.includes(params.get("newZealandRegion"))) state.newZealandRegion = params.get("newZealandRegion");
  if (inGreeceTimeline() && greeceRegions.includes(params.get("greeceRegion"))) state.greeceRegion = params.get("greeceRegion");
  if (inSpainTimeline() && spainRegions.includes(params.get("spainRegion"))) state.spainRegion = params.get("spainRegion");
  if (inPortugalTimeline() && portugalRegions.includes(params.get("portugalRegion"))) state.portugalRegion = params.get("portugalRegion");
  if (inBelgiumTimeline() && belgiumRegions.includes(params.get("belgiumRegion"))) state.belgiumRegion = params.get("belgiumRegion");
  if (inCzechTimeline() && czechRegions.includes(params.get("czechRegion"))) state.czechRegion = params.get("czechRegion");
  if (inAustriaTimeline() && austriaRegions.includes(params.get("austriaRegion"))) state.austriaRegion = params.get("austriaRegion");
  if (inHungaryTimeline() && hungaryRegions.includes(params.get("hungaryRegion"))) state.hungaryRegion = params.get("hungaryRegion");
  if (inPolandTimeline() && polandRegions.includes(params.get("polandRegion"))) state.polandRegion = params.get("polandRegion");
  if (inColombiaTimeline() && colombiaRegions.includes(params.get("colombiaRegion"))) state.colombiaRegion = params.get("colombiaRegion");
  if (inVietnamTimeline() && vietnamRegions.includes(params.get("vietnamRegion"))) state.vietnamRegion = params.get("vietnamRegion");
  if (inThailandTimeline() && thailandRegions.includes(params.get("thailandRegion"))) state.thailandRegion = params.get("thailandRegion");
  if (inRomaniaTimeline() && romaniaRegions.includes(params.get("romaniaRegion"))) state.romaniaRegion = params.get("romaniaRegion");
  if (inSwissTimeline() && swissRegions.includes(params.get("swissRegion"))) state.swissRegion = params.get("swissRegion");
  if (inCroatiaTimeline() && croatiaRegions.includes(params.get("croatiaRegion"))) state.croatiaRegion = params.get("croatiaRegion");
  if (inIrelandTimeline() && irelandRegions.includes(params.get("irelandRegion"))) state.irelandRegion = params.get("irelandRegion");
  if (inIcelandTimeline() && icelandRegions.includes(params.get("icelandRegion"))) state.icelandRegion = params.get("icelandRegion");
  if (inPhilippinesTimeline() && philippinesRegions.includes(params.get("philippinesRegion"))) state.philippinesRegion = params.get("philippinesRegion");
  if (inUkraineTimeline() && ukraineRegions.includes(params.get("ukraineRegion"))) state.ukraineRegion = params.get("ukraineRegion");
  if (inGeorgiaTimeline() && georgiaRegions.includes(params.get("georgiaRegion"))) state.georgiaRegion = params.get("georgiaRegion");
  if (inBulgariaTimeline() && bulgariaRegions.includes(params.get("bulgariaRegion"))) state.bulgariaRegion = params.get("bulgariaRegion");
  if (inMongoliaTimeline() && mongoliaRegions.includes(params.get("mongoliaRegion"))) state.mongoliaRegion = params.get("mongoliaRegion");
  if (inUzbekistanTimeline() && uzbekistanRegions.includes(params.get("uzbekistanRegion"))) state.uzbekistanRegion = params.get("uzbekistanRegion");
  if (inArmeniaTimeline() && armeniaRegions.includes(params.get("armeniaRegion"))) state.armeniaRegion = params.get("armeniaRegion");
  if (inChileTimeline() && chileRegions.includes(params.get("chileRegion"))) state.chileRegion = params.get("chileRegion");
  if (inMoroccoTimeline() && moroccoRegions.includes(params.get("moroccoRegion"))) state.moroccoRegion = params.get("moroccoRegion");
  if (inGhanaTimeline() && ghanaRegions.includes(params.get("ghanaRegion"))) state.ghanaRegion = params.get("ghanaRegion");
  if (inGuatemalaTimeline() && guatemalaRegions.includes(params.get("guatemalaRegion"))) state.guatemalaRegion = params.get("guatemalaRegion");
  if (inTunisiaTimeline() && tunisiaRegions.includes(params.get("tunisiaRegion"))) state.tunisiaRegion = params.get("tunisiaRegion");
  if (inSriLankaTimeline() && sriLankaRegions.includes(params.get("sriLankaRegion"))) state.sriLankaRegion = params.get("sriLankaRegion");
  if (inSenegalTimeline() && senegalRegions.includes(params.get("senegalRegion"))) state.senegalRegion = params.get("senegalRegion");
  if (inMaliTimeline() && maliRegions.includes(params.get("maliRegion"))) state.maliRegion = params.get("maliRegion");
  if (inLaosTimeline() && laosRegions.includes(params.get("laosRegion"))) state.laosRegion = params.get("laosRegion");
  if (inAlgeriaTimeline() && algeriaRegions.includes(params.get("algeriaRegion"))) state.algeriaRegion = params.get("algeriaRegion");
  if (inMadagascarTimeline() && madagascarRegions.includes(params.get("madagascarRegion"))) state.madagascarRegion = params.get("madagascarRegion");
  if (inBoliviaTimeline() && boliviaRegions.includes(params.get("boliviaRegion"))) state.boliviaRegion = params.get("boliviaRegion");
  if (inMalaysiaTimeline() && malaysiaRegions.includes(params.get("malaysiaRegion"))) state.malaysiaRegion = params.get("malaysiaRegion");
  if (inKenyaTimeline() && kenyaRegions.includes(params.get("kenyaRegion"))) state.kenyaRegion = params.get("kenyaRegion");
  if (inEstoniaTimeline() && estoniaRegions.includes(params.get("estoniaRegion"))) state.estoniaRegion = params.get("estoniaRegion");
  if (inLithuaniaTimeline() && lithuaniaRegions.includes(params.get("lithuaniaRegion"))) state.lithuaniaRegion = params.get("lithuaniaRegion");
  if (inLatviaTimeline() && latviaRegions.includes(params.get("latviaRegion"))) state.latviaRegion = params.get("latviaRegion");
  if (inSlovakiaTimeline() && slovakiaRegions.includes(params.get("slovakiaRegion"))) state.slovakiaRegion = params.get("slovakiaRegion");
  if (inSerbiaTimeline() && serbiaRegions.includes(params.get("serbiaRegion"))) state.serbiaRegion = params.get("serbiaRegion");
  if (inBangladeshTimeline() && bangladeshRegions.includes(params.get("bangladeshRegion"))) state.bangladeshRegion = params.get("bangladeshRegion");
  if (inPanamaTimeline() && panamaRegions.includes(params.get("panamaRegion"))) state.panamaRegion = params.get("panamaRegion");
  if (inBhutanTimeline() && bhutanRegions.includes(params.get("bhutanRegion"))) state.bhutanRegion = params.get("bhutanRegion");
  if (inUruguayTimeline() && uruguayRegions.includes(params.get("uruguayRegion"))) state.uruguayRegion = params.get("uruguayRegion");
  if (inCyprusTimeline() && cyprusRegions.includes(params.get("cyprusRegion"))) state.cyprusRegion = params.get("cyprusRegion");
  if (inMaltaTimeline() && maltaRegions.includes(params.get("maltaRegion"))) state.maltaRegion = params.get("maltaRegion");
  if (inParaguayTimeline() && paraguayRegions.includes(params.get("paraguayRegion"))) state.paraguayRegion = params.get("paraguayRegion");
  if (inAlbaniaTimeline() && albaniaRegions.includes(params.get("albaniaRegion"))) state.albaniaRegion = params.get("albaniaRegion");
  if (inEcuadorTimeline() && ecuadorRegions.includes(params.get("ecuadorRegion"))) state.ecuadorRegion = params.get("ecuadorRegion");
  if (inSloveniaTimeline() && sloveniaRegions.includes(params.get("sloveniaRegion"))) state.sloveniaRegion = params.get("sloveniaRegion");
  if (inBosniaTimeline() && bosniaRegions.includes(params.get("bosniaRegion"))) state.bosniaRegion = params.get("bosniaRegion");
  if (inMacedoniaTimeline() && macedoniaRegions.includes(params.get("macedoniaRegion"))) state.macedoniaRegion = params.get("macedoniaRegion");
  if (inMontenegroTimeline() && montenegroRegions.includes(params.get("montenegroRegion"))) state.montenegroRegion = params.get("montenegroRegion");
  if (inMoldovaTimeline() && moldovaRegions.includes(params.get("moldovaRegion"))) state.moldovaRegion = params.get("moldovaRegion");
  if (inKyrgyzstanTimeline() && kyrgyzstanRegions.includes(params.get("kyrgyzstanRegion"))) state.kyrgyzstanRegion = params.get("kyrgyzstanRegion");
  if (inKazakhstanTimeline() && kazakhstanRegions.includes(params.get("kazakhstanRegion"))) state.kazakhstanRegion = params.get("kazakhstanRegion");
  if (inTurkmenistanTimeline() && turkmenistanRegions.includes(params.get("turkmenistanRegion"))) state.turkmenistanRegion = params.get("turkmenistanRegion");
  if (inTajikistanTimeline() && tajikistanRegions.includes(params.get("tajikistanRegion"))) state.tajikistanRegion = params.get("tajikistanRegion");
  if (inGermanyTimeline() && germanyRegions.includes(params.get("germanyRegion"))) state.germanyRegion = params.get("germanyRegion");
  if (inCanadaTimeline() && canadaRegions.includes(params.get("canadaRegion"))) state.canadaRegion = params.get("canadaRegion");
  if (inArgentinaTimeline() && argentinaRegions.includes(params.get("argentinaRegion"))) state.argentinaRegion = params.get("argentinaRegion");
  if (inOmanTimeline() && omanRegions.includes(params.get("omanRegion"))) state.omanRegion = params.get("omanRegion");
  if (inIraqTimeline() && iraqRegions.includes(params.get("iraqRegion"))) state.iraqRegion = params.get("iraqRegion");
  if (inTongaTimeline() && tongaRegions.includes(params.get("tongaRegion"))) state.tongaRegion = params.get("tongaRegion");
  if (inSyriaTimeline() && syriaRegions.includes(params.get("syriaRegion"))) state.syriaRegion = params.get("syriaRegion");
  if (inJordanTimeline() && jordanRegions.includes(params.get("jordanRegion"))) state.jordanRegion = params.get("jordanRegion");
  if (inLebanonTimeline() && lebanonRegions.includes(params.get("lebanonRegion"))) state.lebanonRegion = params.get("lebanonRegion");
  if (inYemenTimeline() && yemenRegions.includes(params.get("yemenRegion"))) state.yemenRegion = params.get("yemenRegion");
  if (inAfghanistanTimeline() && afghanistanRegions.includes(params.get("afghanistanRegion"))) state.afghanistanRegion = params.get("afghanistanRegion");
  if (inAzerbaijanTimeline() && azerbaijanRegions.includes(params.get("azerbaijanRegion"))) state.azerbaijanRegion = params.get("azerbaijanRegion");
  if (inMozambiqueTimeline() && mozambiqueRegions.includes(params.get("mozambiqueRegion"))) state.mozambiqueRegion = params.get("mozambiqueRegion");
  if (inZimbabweTimeline() && zimbabweRegions.includes(params.get("zimbabweRegion"))) state.zimbabweRegion = params.get("zimbabweRegion");
  if (inNamibiaTimeline() && namibiaRegions.includes(params.get("namibiaRegion"))) state.namibiaRegion = params.get("namibiaRegion");
  if (inBotswanaTimeline() && botswanaRegions.includes(params.get("botswanaRegion"))) state.botswanaRegion = params.get("botswanaRegion");
  if (inAngolaTimeline() && angolaRegions.includes(params.get("angolaRegion"))) state.angolaRegion = params.get("angolaRegion");
  if (inUsTimeline() && usRegions.includes(params.get("usRegion"))) state.usRegion = params.get("usRegion");
  if (inSudanTimeline() && sudanRegions.includes(params.get("sudanRegion"))) state.sudanRegion = params.get("sudanRegion");
  if (inSolomonTimeline() && solomonRegions.includes(params.get("solomonRegion"))) state.solomonRegion = params.get("solomonRegion");
  if (inSamoaTimeline() && samoaRegions.includes(params.get("samoaRegion"))) state.samoaRegion = params.get("samoaRegion");
  if (inPngTimeline() && pngRegions.includes(params.get("pngRegion"))) state.pngRegion = params.get("pngRegion");
  if (inTanzaniaTimeline() && tanzaniaRegions.includes(params.get("tanzaniaRegion"))) state.tanzaniaRegion = params.get("tanzaniaRegion");
  if (inRwandaTimeline() && rwandaRegions.includes(params.get("rwandaRegion"))) state.rwandaRegion = params.get("rwandaRegion");
  if (inBeninTimeline() && beninRegions.includes(params.get("beninRegion"))) state.beninRegion = params.get("beninRegion");
  if (inUgandaTimeline() && ugandaRegions.includes(params.get("ugandaRegion"))) state.ugandaRegion = params.get("ugandaRegion");
  if (inZambiaTimeline() && zambiaRegions.includes(params.get("zambiaRegion"))) state.zambiaRegion = params.get("zambiaRegion");
  if (inMalawiTimeline() && malawiRegions.includes(params.get("malawiRegion"))) state.malawiRegion = params.get("malawiRegion");
  if (inLesothoTimeline() && lesothoRegions.includes(params.get("lesothoRegion"))) state.lesothoRegion = params.get("lesothoRegion");
  if (inEswatiniTimeline() && eswatiniRegions.includes(params.get("eswatiniRegion"))) state.eswatiniRegion = params.get("eswatiniRegion");
  if (inGambiaTimeline() && gambiaRegions.includes(params.get("gambiaRegion"))) state.gambiaRegion = params.get("gambiaRegion");
  if (inSierraLeoneTimeline() && sierraLeoneRegions.includes(params.get("sierraLeoneRegion"))) state.sierraLeoneRegion = params.get("sierraLeoneRegion");
  if (inVanuatuTimeline() && vanuatuRegions.includes(params.get("vanuatuRegion"))) state.vanuatuRegion = params.get("vanuatuRegion");
  if (inDominicanTimeline() && dominicanRegions.includes(params.get("dominicanRegion"))) state.dominicanRegion = params.get("dominicanRegion");
  if (inUkTimeline() && ukRegions.includes(params.get("ukRegion"))) state.ukRegion = params.get("ukRegion");
  if (inPakistanTimeline() && pakistanRegions.includes(params.get("pakistanRegion"))) state.pakistanRegion = params.get("pakistanRegion");
  if (inAustraliaTimeline() && australiaRegions.includes(params.get("australiaRegion"))) state.australiaRegion = params.get("australiaRegion");
  if (inBrazilTimeline() && brazilRegions.includes(params.get("brazilRegion"))) state.brazilRegion = params.get("brazilRegion");
  if (inSouthAfricaTimeline() && southAfricaRegions.includes(params.get("southAfricaRegion"))) state.southAfricaRegion = params.get("southAfricaRegion");
  if (inNigeriaTimeline() && nigeriaRegions.includes(params.get("nigeriaRegion"))) state.nigeriaRegion = params.get("nigeriaRegion");
  if (inCongoKinshasaTimeline() && congoKinshasaRegions.includes(params.get("congoKinshasaRegion"))) state.congoKinshasaRegion = params.get("congoKinshasaRegion");
  if (inCameroonTimeline() && cameroonRegions.includes(params.get("cameroonRegion"))) state.cameroonRegion = params.get("cameroonRegion");
  if (inCubaTimeline() && cubaRegions.includes(params.get("cubaRegion"))) state.cubaRegion = params.get("cubaRegion");
  if (inSaudiTimeline() && saudiRegions.includes(params.get("saudiRegion"))) state.saudiRegion = params.get("saudiRegion");
  if (inRussiaTimeline() && russiaRegions.includes(params.get("russiaRegion"))) state.russiaRegion = params.get("russiaRegion");
  if (inJamaicaTimeline() && jamaicaRegions.includes(params.get("jamaicaRegion"))) state.jamaicaRegion = params.get("jamaicaRegion");
  if (inFijiTimeline() && fijiRegions.includes(params.get("fijiRegion"))) state.fijiRegion = params.get("fijiRegion");
  if (inMyanmarTimeline() && myanmarRegions.includes(params.get("myanmarRegion"))) state.myanmarRegion = params.get("myanmarRegion");
  if (inEthiopiaTimeline() && ethiopiaRegions.includes(params.get("ethiopiaRegion"))) state.ethiopiaRegion = params.get("ethiopiaRegion");
  if (inNepalTimeline() && nepalRegions.includes(params.get("nepalRegion"))) state.nepalRegion = params.get("nepalRegion");
  if (inPeruTimeline() && peruRegions.includes(params.get("peruRegion"))) state.peruRegion = params.get("peruRegion");
  if (inNorwayTimeline() && norwayRegions.includes(params.get("norwayRegion"))) state.norwayRegion = params.get("norwayRegion");
  if (inIndonesiaTimeline() && indonesiaRegions.includes(params.get("indonesiaRegion"))) state.indonesiaRegion = params.get("indonesiaRegion");
  if (inFranceTimeline() && franceRegions.includes(params.get("franceRegion"))) state.franceRegion = params.get("franceRegion");
  if (inIranTimeline() && iranRegions.includes(params.get("iranRegion"))) state.iranRegion = params.get("iranRegion");
  if (inNetherlandsTimeline() && netherlandsRegions.includes(params.get("netherlandsRegion"))) state.netherlandsRegion = params.get("netherlandsRegion");
  if (inTurkeyTimeline() && turkeyRegions.includes(params.get("turkeyRegion"))) state.turkeyRegion = params.get("turkeyRegion");
  if (inSwedenTimeline() && swedenRegions.includes(params.get("swedenRegion"))) state.swedenRegion = params.get("swedenRegion");
  if (inIndiaTimeline() && indiaRegions.includes(params.get("indiaRegion"))) state.indiaRegion = params.get("indiaRegion");
  const legacyPeriod = inChineseCatalog() ? params.get("dynasty") : inJapanChapter() ? params.get("japanPeriod") : "";
  const period = params.get("period") || legacyPeriod;
  if (availableStages().some(([stage]) => stage === period)) state.period = period;
  else if (inDenmarkTimeline() && period === "公元前" &&
    availableStages().some(([stage]) => stage === "青铜时代")) {
    // Both Danish records reachable through the original BCE link are Bronze Age finds.
    state.period = "青铜时代";
  }
  else if (inTurkeyTimeline() && period === "1501–1799 年" &&
    availableStages().some(([stage]) => stage === "奥斯曼古典时期")) {
    state.period = "奥斯曼古典时期";
  }
  else if (inSwedenTimeline() && period === "1001–1500 年" &&
    availableStages().some(([stage]) => stage === "中世纪")) {
    state.period = "中世纪";
  }
  else if (inIndiaTimeline() && period === "1501–1799 年" &&
    availableStages().some(([stage]) => stage === "莫卧儿及同时期地方政权")) {
    state.period = "莫卧儿及同时期地方政权";
  }
}
if ([...$("#who").options].some(option => option.value === params.get("who"))) state.who = params.get("who");
state.q = params.get("q") || "";
render();
if (location.hash) openDetail(location.hash.slice(1));
else if (params.has("view") && state.view !== "time") requestAnimationFrame(() => $("#explore").scrollIntoView());
