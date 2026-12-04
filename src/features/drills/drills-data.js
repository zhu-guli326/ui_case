// Built-in A/B taste drills for drills.html.
// Each drill shows the same small screen twice; the two versions differ in one
// principle. render(good, language) returns the body HTML of one version,
// drawn with inline styles inside a sandboxed iframe (see FRAME_CSS).
// `principle` matches the Taste coach dimensions; `term` is a UI Dictionary id.

export const PRINCIPLES = ["hierarchy", "spacing", "typography", "color", "alignment", "consistency"];

export const FRAME_CSS = `*{box-sizing:border-box}html,body{height:100%}
body{margin:0;display:grid;place-items:center;padding:16px;background:#f1f1f3;color:#18181b;
font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased}
p,h1,h2,h3,h4{margin:0}.c{width:100%;max-width:300px;background:#fff;border-radius:14px;box-shadow:0 1px 2px rgba(0,0,0,.06),0 6px 20px rgba(0,0,0,.06)}
.row{display:flex;align-items:center;justify-content:space-between}.btn{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 16px;border-radius:9px;font-size:14px;font-weight:600}`;

const pick = (language, zh, en) => (language === "en" ? en : zh);
const icon = (size, color) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/></svg>`;

export const DRILLS = [
  {
    id: "proximity",
    principle: "spacing",
    term: "list",
    zh: { title: "分组靠距离说话", question: "哪个设置页更容易看出分组？", why: "好的版本里，组内行与行紧挨着，组与组之间留出明显更大的空白，小标题也贴近它管的那一组。另一版所有元素间距都一样，眼睛只能一行一行读，看不出哪些是一伙的。", rule: "组间距至少是组内距的 2 倍；标题离自己的内容近，离上一组远。" },
    en: { title: "Let distance do the grouping", question: "Which settings screen shows its groups more clearly?", why: "In the better version, rows inside a group sit close together, groups are separated by clearly larger gaps, and each label hugs the group it names. In the other one every gap is the same, so you read row by row without seeing what belongs together.", rule: "Make the gap between groups at least twice the gap inside them; keep a heading close to its content and far from the group above." },
    render(good, language) {
      const label = (text, first) => `<p style="font-size:12px;font-weight:600;color:#71717a;${good ? `margin:${first ? 0 : 26}px 0 6px` : `margin:${first ? 0 : 14}px 0 14px`}">${text}</p>`;
      const row = (a, b) => `<div class="row" style="font-size:14px;${good ? "padding:10px 0;border-bottom:1px solid #f0f0f2" : "padding:0;margin-bottom:14px"}"><span>${a}</span><span style="color:#71717a">${b}</span></div>`;
      return `<div class="c" style="padding:18px">${label(pick(language, "账户", "Account"), true)}${row(pick(language, "昵称", "Name"), pick(language, "林小满", "Lin Xiaoman"))}${row(pick(language, "手机号", "Phone"), "138 •••• 2046")}${label(pick(language, "通知", "Notifications"))}${row(pick(language, "订单提醒", "Order updates"), pick(language, "开启", "On"))}${row(pick(language, "活动推荐", "Promotions"), pick(language, "关闭", "Off"))}</div>`;
    },
  },
  {
    id: "one-primary",
    principle: "hierarchy",
    term: "button",
    zh: { title: "一个界面只有一个主角", question: "哪个弹窗更清楚该点哪个按钮？", why: "主要操作用实心深色按钮，次要操作退成文字按钮，用户一眼就知道「保存」是推荐动作。两个按钮一样重时，用户得停下来读字才能决定，还更容易点错。", rule: "每个区域只放一个实心主按钮，其他操作降级为描边或文字按钮。" },
    en: { title: "One primary action per view", question: "Which dialog makes the next step more obvious?", why: "The main action is a solid dark button and the secondary one steps back to a text button, so Save reads as the recommended move at a glance. When both buttons weigh the same, people have to stop and read, and they misclick more often.", rule: "Give each area one solid primary button; demote the rest to outline or text buttons." },
    render(good, language) {
      const cancel = good ? `<span class="btn" style="color:#52525b">${pick(language, "取消", "Cancel")}</span>` : `<span class="btn" style="background:#18181b;color:#fff">${pick(language, "取消", "Cancel")}</span>`;
      return `<div class="c" style="padding:20px"><h3 style="font-size:17px;font-weight:600">${pick(language, "保存修改？", "Save changes?")}</h3><p style="margin-top:8px;font-size:14px;line-height:1.6;color:#52525b">${pick(language, "你修改了个人资料，离开前要保存吗？", "You edited your profile. Save before leaving?")}</p><div class="row" style="justify-content:flex-end;gap:8px;margin-top:20px">${cancel}<span class="btn" style="background:#18181b;color:#fff">${pick(language, "保存", "Save")}</span></div></div>`;
    },
  },
  {
    id: "line-height",
    principle: "typography",
    term: "typography",
    zh: { title: "正文要有呼吸感", question: "哪段文字读起来更轻松？", why: "正文行高约 1.7 时，行与行之间有足够的空白，眼睛换行时不容易串行。行高 1.15 适合大标题，用在多行正文上就会挤成一团。", rule: "中文正文行高 1.6–1.8，标题 1.2–1.3；字越小、行越长，行高越要大。" },
    en: { title: "Give body text room to breathe", question: "Which paragraph is easier to read?", why: "With a line height around 1.7, there's enough space between lines that your eye doesn't slip to the wrong line. A 1.15 line height suits large headings, but it crushes multi-line body text.", rule: "Use 1.5–1.8 line height for body text and 1.2–1.3 for headings; the smaller the text and the longer the line, the more it needs." },
    render(good, language) {
      return `<div class="c" style="padding:20px"><p style="font-size:12px;color:#a1a1aa">${pick(language, "设计笔记 · 3 分钟", "Design notes · 3 min")}</p><h3 style="margin-top:6px;font-size:18px;font-weight:600;line-height:1.3">${pick(language, "为什么留白不是浪费", "Why white space isn't wasted")}</h3><p style="margin-top:10px;font-size:14px;color:#3f3f46;line-height:${good ? 1.75 : 1.15}">${pick(language, "留白让内容有主次，也给眼睛休息的地方。把元素塞满屏幕看起来信息多，其实用户更难找到重点。适当的空白能让每一块内容都被看见。", "White space creates priority and gives the eye somewhere to rest. Filling the screen looks like more information, but it makes the important parts harder to find. The right amount of space lets each block be seen.")}</p></div>`;
    },
  },
  {
    id: "contrast",
    principle: "color",
    term: "button",
    zh: { title: "灰色也要看得清", question: "哪张卡片的文字和按钮更容易看清？", why: "浅灰文字（#C8C8CC）在白底上的对比度只有约 1.7:1，远低于 WCAG 要求的 4.5:1，户外或老年用户基本读不出来；浅灰按钮还会被误认为「不可点」。好的版本用 #52525B 做次要文字，对比度约 7.7:1。", rule: "正文对比度至少 4.5:1；次要信息靠字号和灰度区分，但不要浅到看不清。" },
    en: { title: "Gray still has to be readable", question: "Which card's text and button are easier to see?", why: "Light gray text (#C8C8CC) on white has a contrast of about 1.7:1, far below the 4.5:1 WCAG asks for, so it's nearly unreadable outdoors or for older eyes; a pale button also looks disabled. The better version uses #52525B for secondary text, about 7.7:1.", rule: "Keep body text at 4.5:1 contrast or more; separate secondary info with size and tone, not by fading it out." },
    render(good, language) {
      const meta = good ? "#52525b" : "#c8c8cc";
      const button = good ? "background:#18181b;color:#fff" : "background:#ececee;color:#b4b4b8";
      return `<div class="c" style="padding:18px"><div class="row" style="justify-content:flex-start;gap:12px"><div style="width:44px;height:44px;border-radius:10px;background:linear-gradient(135deg,#fde68a,#f97316)"></div><div><h3 style="font-size:15px;font-weight:600">${pick(language, "你的订单已发货", "Your order has shipped")}</h3><p style="margin-top:4px;font-size:13px;color:${meta}">${pick(language, "预计 12 月 4 日送达 · 顺丰速运", "Arrives Dec 4 · Express")}</p></div></div><p style="margin-top:14px;font-size:13px;line-height:1.6;color:${meta}">${pick(language, "包裹已离开杭州转运中心，正在发往你所在的城市。", "The parcel has left the Hangzhou hub and is on its way to your city.")}</p><span class="btn" style="margin-top:14px;width:100%;${button}">${pick(language, "查看物流", "Track parcel")}</span></div>`;
    },
  },
  {
    id: "form-alignment",
    principle: "alignment",
    term: "form",
    zh: { title: "表单靠一条左边线", question: "哪个表单看起来更整齐、填起来更顺？", why: "好的版本里标签、输入框和按钮都对齐同一条左边线，宽度一致，视线从上往下一条直线就能扫完。另一版标签居中、输入框宽窄不一，眼睛每一行都要重新找起点。", rule: "表单用一条左对齐的边线；输入框宽度统一，标签放在输入框正上方。" },
    en: { title: "Forms hang from one left edge", question: "Which form looks tidier and is quicker to fill in?", why: "In the better version labels, fields and the button share one left edge and one width, so your eye scans straight down. In the other the labels are centered and fields vary in width, so every row makes you find a new starting point.", rule: "Align a form to a single left edge; keep field widths consistent and put labels directly above their fields." },
    render(good, language) {
      const field = (label, value, width) => `<div style="margin-top:12px;${good ? "" : "text-align:center"}"><p style="font-size:12px;color:#52525b;margin-bottom:6px">${label}</p><div style="height:38px;border:1px solid #e4e4e7;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:14px;color:#a1a1aa;${good ? "width:100%" : `width:${width}%;margin:0 auto`}">${value}</div></div>`;
      return `<div class="c" style="padding:20px"><h3 style="font-size:17px;font-weight:600;${good ? "" : "text-align:center"}">${pick(language, "创建账户", "Create account")}</h3>${field(pick(language, "姓名", "Name"), pick(language, "请输入姓名", "Your name"), 70)}${field(pick(language, "邮箱", "Email"), "name@mail.com", 100)}${field(pick(language, "密码", "Password"), "••••••••", 84)}<span class="btn" style="margin-top:18px;background:#18181b;color:#fff;${good ? "width:100%" : "width:60%;margin-left:20%"}">${pick(language, "注册", "Sign up")}</span></div>`;
    },
  },
  {
    id: "radius",
    principle: "consistency",
    term: "card",
    zh: { title: "圆角是一家人", question: "哪张卡片的形状更协调？", why: "好的版本圆角成套：卡片 14px、图片 10px（比外层略小，让内外边缘平行）、按钮 10px、标签全圆角。另一版直角图片、2px 标签和胶囊按钮混在一起，每个元素像来自不同的产品。", rule: "定 2–3 档圆角并一直用它们；内层圆角 = 外层圆角 − 内边距，边缘才会平行。" },
    en: { title: "Corner radii are a family", question: "Which card's shapes feel more coherent?", why: "The better version uses one set of radii: 14px card, 10px image (a bit smaller than the card so the edges run parallel), 10px button and a fully round tag. The other mixes a sharp image, a 2px tag and a pill button, as if each piece came from a different product.", rule: "Pick 2–3 radius steps and stick to them; inner radius = outer radius − padding keeps edges parallel." },
    render(good, language) {
      const r = good ? { image: 10, tag: 999, button: 10 } : { image: 0, tag: 2, button: 24 };
      return `<div class="c" style="padding:12px"><div style="height:120px;border-radius:${r.image}px;background:linear-gradient(135deg,#a5b4fc,#6366f1)"></div><div style="padding:12px 4px 4px"><span style="display:inline-block;padding:2px 10px;border-radius:${r.tag}px;background:#eef2ff;color:#4f46e5;font-size:12px">${pick(language, "新课程", "New course")}</span><h3 style="margin-top:8px;font-size:16px;font-weight:600">${pick(language, "从零开始学配色", "Color from scratch")}</h3><p style="margin-top:4px;font-size:13px;color:#71717a">${pick(language, "12 节课 · 2 小时", "12 lessons · 2 hours")}</p><span class="btn" style="margin-top:12px;width:100%;border-radius:${r.button}px;background:#4f46e5;color:#fff">${pick(language, "开始学习", "Start learning")}</span></div></div>`;
    },
  },
  {
    id: "price",
    principle: "hierarchy",
    term: "card",
    zh: { title: "最重要的信息最大", question: "哪张商品卡更快能看到价格？", why: "购物时用户最关心价格。好的版本把价格放大加粗，标题次之，销量最弱，三层一眼分开。另一版所有文字同样大小同样颜色，用户只能逐字读。", rule: "先排出信息的重要程度，再用字号、粗细、颜色拉开 2–3 个层级。" },
    en: { title: "Make the most important thing biggest", question: "On which product card do you find the price faster?", why: "When shopping, people look for the price first. The better version makes it big and bold, the title second and the sales count quietest, so the three levels separate at a glance. In the other everything is the same size and color, so you read word by word.", rule: "Rank the information first, then separate 2–3 levels with size, weight and color." },
    render(good, language) {
      const title = good ? "font-size:14px;color:#3f3f46" : "font-size:14px;color:#3f3f46";
      const price = good ? "font-size:22px;font-weight:700;color:#18181b" : "font-size:14px;color:#3f3f46";
      const meta = good ? "font-size:12px;color:#a1a1aa" : "font-size:14px;color:#3f3f46";
      return `<div class="c" style="padding:12px;max-width:220px"><div style="height:150px;border-radius:10px;background:linear-gradient(160deg,#f5f5f4,#d6d3d1);display:grid;place-items:center"><div style="width:70px;height:90px;border-radius:12px 12px 20px 20px;background:#78716c"></div></div><p style="margin-top:10px;${title};line-height:1.4">${pick(language, "羊毛混纺圆领毛衣", "Wool-blend crew sweater")}</p><p style="margin-top:6px;${price}">¥ 329</p><p style="margin-top:4px;${meta}">${pick(language, "已售 2.1 万件", "21k sold")}</p></div>`;
    },
  },
  {
    id: "padding",
    principle: "spacing",
    term: "card",
    zh: { title: "卡片里要留够内边距", question: "哪张卡片看起来更舒服、更高级？", why: "内边距太小时，文字几乎贴着卡片边缘，看起来局促又廉价。20px 左右的内边距让内容和边框之间有一圈安全区，卡片的形状才成立。", rule: "卡片内边距通常 16–24px；内边距应大于内容块之间的间距。" },
    en: { title: "Give cards enough padding", question: "Which card feels more comfortable and polished?", why: "With tiny padding the text nearly touches the card edge, which feels cramped and cheap. Around 20px gives the content a safe zone inside the border, and the card shape starts to work.", rule: "Card padding is usually 16–24px, and it should be larger than the gaps between blocks inside the card." },
    render(good, language) {
      return `<div class="c" style="padding:${good ? 20 : 6}px"><div class="row"><h3 style="font-size:16px;font-weight:600">${pick(language, "本月预算", "Monthly budget")}</h3><span style="font-size:12px;color:#16a34a">${pick(language, "剩余 32%", "32% left")}</span></div><p style="margin-top:${good ? 12 : 4}px;font-size:26px;font-weight:700">¥ 2,180</p><div style="margin-top:${good ? 12 : 4}px;height:6px;border-radius:9px;background:#f0f0f2"><div style="width:68%;height:100%;border-radius:9px;background:#18181b"></div></div><p style="margin-top:${good ? 12 : 4}px;font-size:13px;color:#71717a">${pick(language, "已用 ¥4,620 / 预算 ¥6,800", "Spent ¥4,620 of ¥6,800")}</p></div>`;
    },
  },
  {
    id: "accent",
    principle: "color",
    term: "layout-dashboard",
    zh: { title: "强调色要省着用", question: "哪个数据面板更快看出重点？", why: "好的版本只有一个数字用了强调色（绿色上涨），其余保持中性，重点自己跳出来。另一版每块都是不同的饱和色，颜色不再代表「重要」，反而互相抢眼。", rule: "强调色只占画面一小部分（约 10%），用来标记最需要注意的那一处。" },
    en: { title: "Spend accent color sparingly", question: "On which dashboard do you spot what matters faster?", why: "The better version uses its accent on one number only (green, going up) and keeps the rest neutral, so the key point jumps out. In the other every tile is a different saturated color, so color no longer means important and the tiles fight for attention.", rule: "Keep accent color to a small share of the screen (about 10%) and use it to mark the one thing that needs attention." },
    render(good, language) {
      const tiles = [[pick(language, "访客", "Visitors"), "8,240", "#ef4444"], [pick(language, "转化率", "Conversion"), "3.8%", "#3b82f6"], [pick(language, "收入", "Revenue"), "¥ 12.4w", "#eab308"], [pick(language, "退款", "Refunds"), "12", "#a855f7"]];
      const tile = ([label, value, color], index) => good
        ? `<div style="padding:12px;border-radius:10px;background:#f4f4f5"><p style="font-size:12px;color:#71717a">${label}</p><p style="margin-top:6px;font-size:20px;font-weight:700;color:${index === 2 ? "#16a34a" : "#18181b"}">${value}${index === 2 ? '<span style="font-size:12px;font-weight:600"> ↑18%</span>' : ""}</p></div>`
        : `<div style="padding:12px;border-radius:10px;background:${color};color:#fff"><p style="font-size:12px;opacity:.9">${label}</p><p style="margin-top:6px;font-size:20px;font-weight:700">${value}${index === 2 ? '<span style="font-size:12px;font-weight:600"> ↑18%</span>' : ""}</p></div>`;
      return `<div class="c" style="padding:16px"><h3 style="font-size:15px;font-weight:600;margin-bottom:12px">${pick(language, "今日概览", "Today")}</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${tiles.map(tile).join("")}</div></div>`;
    },
  },
  {
    id: "type-styles",
    principle: "typography",
    term: "typography",
    zh: { title: "字体样式越少越好", question: "哪张资料卡的文字更统一？", why: "好的版本只用了三种文字样式：名字（18px 半粗）、辅助信息（13px 灰色）、正文（14px 常规）。另一版有斜体、下划线、全大写、衬线、极细和极粗，样式多到没有规律，看起来很乱。", rule: "一个界面控制在 3–4 种文字样式；用字号和灰度区分层级，少用斜体、下划线和全大写。" },
    en: { title: "Fewer text styles, more order", question: "Which profile card has more consistent text?", why: "The better version uses three text styles: the name (18px semibold), meta info (13px gray) and body (14px regular). The other mixes italic, underline, all caps, a serif, ultra-light and extra-bold, so there's no pattern and it looks messy.", rule: "Keep a screen to 3–4 text styles; separate levels with size and tone, and go easy on italics, underlines and all caps." },
    render(good, language) {
      const name = good ? "font-size:18px;font-weight:600" : "font-size:20px;font-weight:800;font-style:italic;text-decoration:underline";
      const handle = good ? "font-size:13px;color:#71717a" : "font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#71717a";
      const bio = good ? "font-size:14px;line-height:1.6;color:#3f3f46" : "font-size:15px;line-height:1.5;font-family:Georgia,'Songti SC',serif;color:#3f3f46";
      const stat = (value, label, index) => good
        ? `<div><p style="font-size:16px;font-weight:600">${value}</p><p style="font-size:12px;color:#71717a">${label}</p></div>`
        : `<div><p style="font-size:${[17, 13, 21][index]}px;font-weight:${[300, 800, 500][index]}">${value}</p><p style="font-size:${[12, 10, 13][index]}px;color:#71717a;${index === 1 ? "font-style:italic" : ""}">${label}</p></div>`;
      return `<div class="c" style="padding:20px"><div class="row" style="justify-content:flex-start;gap:12px"><div style="width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#fbcfe8,#db2777)"></div><div><p style="${name}">${pick(language, "陈一禾", "Chen Yihe")}</p><p style="margin-top:2px;${handle}">@yihe · ${pick(language, "产品设计师", "Product designer")}</p></div></div><p style="margin-top:12px;${bio}">${pick(language, "做过电商和金融产品，喜欢把复杂流程变简单。", "Designed for retail and fintech; likes making complex flows simple.")}</p><div class="row" style="margin-top:14px">${[["128", pick(language, "作品", "Works")], ["3.2k", pick(language, "关注者", "Followers")], ["86", pick(language, "关注", "Following")]].map(([v, l], i) => stat(v, l, i)).join("")}</div></div>`;
    },
  },
  {
    id: "icon-alignment",
    principle: "alignment",
    term: "list",
    zh: { title: "图标和文字要对齐", question: "哪个菜单列表看起来更精致？", why: "好的版本图标统一 20px，放在同样大小的位置里，并和文字垂直居中，文字因此也对齐在同一条竖线上。另一版图标大小不一、上下错位，文字的起点跟着左右跳动。", rule: "图标统一尺寸，放进固定宽度的容器；图标和文字垂直居中对齐。" },
    en: { title: "Line icons up with their text", question: "Which menu list looks more refined?", why: "The better version uses 20px icons in same-size slots, vertically centered with the text, so the labels also line up on one vertical edge. In the other the icons vary in size and sit at different heights, and the labels' starting points jump around.", rule: "Use one icon size inside a fixed-width slot, and center icons vertically with their text." },
    render(good, language) {
      const items = [[pick(language, "我的订单", "My orders"), "#f97316", 16, 0], [pick(language, "收货地址", "Addresses"), "#3b82f6", 26, 6], [pick(language, "优惠券", "Coupons"), "#ec4899", 19, 3], [pick(language, "帮助中心", "Help center"), "#22c55e", 22, 9]];
      const row = ([label, color, size, offset]) => good
        ? `<div style="display:flex;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #f4f4f5"><span style="width:20px;display:grid;place-items:center">${icon(20, color)}</span><span style="flex:1;font-size:14px">${label}</span><span style="color:#d4d4d8">›</span></div>`
        : `<div style="display:flex;align-items:flex-start;gap:${8 + offset}px;padding:12px 0;border-bottom:1px solid #f4f4f5"><span style="margin-top:${offset - 4}px">${icon(size, color)}</span><span style="flex:1;font-size:14px">${label}</span><span style="color:#d4d4d8;margin-top:${offset / 2}px">›</span></div>`;
      return `<div class="c" style="padding:6px 18px">${items.map(row).join("")}</div>`;
    },
  },
  {
    id: "destructive",
    principle: "color",
    term: "modal",
    zh: { title: "危险操作要看起来危险", question: "哪个弹窗更不容易误删账户？", why: "删除无法撤销，好的版本用红色标出危险，并把「取消」放在同样显眼的位置，让用户停一下再决定。另一版「删除」用普通的蓝色主按钮，看起来像推荐动作，用户很容易顺手点下去。", rule: "不可撤销的操作用红色并写清后果；不要把它做成默认的主按钮。" },
    en: { title: "Make dangerous actions look dangerous", question: "Which dialog makes deleting an account by mistake less likely?", why: "Deleting can't be undone. The better version marks the danger in red and gives Cancel equal standing, so people pause before deciding. In the other, Delete is an ordinary blue primary button, so it reads as the recommended action and is easy to tap on autopilot.", rule: "Show irreversible actions in red and spell out the consequence; never make them the default primary button." },
    render(good, language) {
      const cancel = good ? `<span class="btn" style="flex:1;border:1px solid #e4e4e7;color:#18181b">${pick(language, "取消", "Cancel")}</span>` : `<span class="btn" style="flex:1;color:#71717a">${pick(language, "取消", "Cancel")}</span>`;
      const remove = good ? `<span class="btn" style="flex:1;background:#dc2626;color:#fff">${pick(language, "永久删除", "Delete forever")}</span>` : `<span class="btn" style="flex:1;background:#2563eb;color:#fff">${pick(language, "删除", "Delete")}</span>`;
      return `<div class="c" style="padding:20px">${good ? `<div style="width:36px;height:36px;border-radius:50%;background:#fee2e2;display:grid;place-items:center;color:#dc2626;font-weight:700;margin-bottom:12px">!</div>` : ""}<h3 style="font-size:17px;font-weight:600">${pick(language, "删除账户？", "Delete account?")}</h3><p style="margin-top:8px;font-size:14px;line-height:1.6;color:#52525b">${good ? pick(language, "你的作品、订单和关注者会被永久删除，无法恢复。", "Your work, orders and followers will be deleted permanently and can't be recovered.") : pick(language, "确定要删除吗？", "Are you sure?")}</p><div class="row" style="gap:8px;margin-top:18px">${cancel}${remove}</div></div>`;
    },
  },
];
