// 定制哥特鎏金双色矢量 SVG 图标库（彻底替换原生彩色系统 Emoji，统一商业手游美术质感）

const SVG_PATHS = {
  // 证物道具
  brass_key: `
    <circle cx="8" cy="12" r="4.2" fill="none" stroke="#FAD27A" stroke-width="2"/>
    <circle cx="8" cy="12" r="1.5" fill="#FAD27A"/>
    <path d="M12.2 12H21M17.5 12V15.5M20.2 12V16.2" stroke="#FFF1C9" stroke-width="2" stroke-linecap="round"/>
  `,
  pepper_vial: `
    <path d="M9.5 4H14.5M10.5 4V7.5L7 13.5C6.2 14.9 7.2 19 9.5 19H14.5C16.8 19 17.8 14.9 17 13.5L13.5 7.5V4" fill="rgba(226,85,85,0.28)" stroke="#FAD27A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M7.6 14.5H16.4" stroke="#FF8E8E" stroke-width="1.6"/>
  `,
  torn_ledger: `
    <path d="M6 4H15L18 7V20L15.5 18.5L13 20L10.5 18.5L8 20L6 18.8V4Z" fill="rgba(250,210,122,0.16)" stroke="#FAD27A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M9 9.5H15M9 13H13.5" stroke="#FFF1C9" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="14.5" cy="15.2" r="1.7" fill="#D94848"/>
  `,
  stained_draft: `
    <path d="M7 5.5C7 4.4 7.9 3.5 9 3.5H17.5C18.6 3.5 19.5 4.4 19.5 5.5V17.5C19.5 19.2 18.2 20.5 16.5 20.5H7.5C6.1 20.5 5 19.4 5 18V16.5H15.5" fill="rgba(250,210,122,0.16)" stroke="#FAD27A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="13" cy="11.5" r="2.2" fill="#E04F4F" stroke="#FFF1C9" stroke-width="1"/>
  `,
  slot_key_empty: `
    <circle cx="9" cy="12" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <path d="M12.4 12H19M16.5 12V14.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
  `,

  // 诡计塔罗卡
  scapegoat_doll: `
    <circle cx="12" cy="8.2" r="3.6" fill="rgba(204,166,255,0.22)" stroke="#E3CEFF" stroke-width="1.8"/>
    <path d="M7 19.5L9.2 12.5H14.8L17 19.5M6.5 14L17.5 14" stroke="#FAD27A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M10.6 7.8L11.4 8.6M13.4 7.8L12.6 8.6" stroke="#FFF" stroke-width="1.3" stroke-linecap="round"/>
  `,
  magnet_claw: `
    <path d="M7 6V12.5C7 15.5 9.2 18 12 18C14.8 18 17 15.5 17 12.5V6" fill="none" stroke="#E3CEFF" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M5.6 6H8.4M15.6 6H18.4" stroke="#FAD27A" stroke-width="2.4" stroke-linecap="round"/>
  `,
  stink_bomb: `
    <circle cx="11.5" cy="13.8" r="5.5" fill="rgba(196,152,255,0.24)" stroke="#E3CEFF" stroke-width="1.8"/>
    <path d="M14.8 9.2L17 6.8M17 6.8L19.5 7.2M17 6.8L17.5 4.3" stroke="#FAD27A" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="9.8" cy="12.4" r="1.1" fill="#FFF1C9"/>
  `,
  loaded_dice: `
    <path d="M12 3.8L19.5 8V16L12 20.2L4.5 16V8L12 3.8Z" fill="rgba(196,152,255,0.22)" stroke="#E3CEFF" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M4.5 8L12 12.2L19.5 8M12 12.2V20.2" stroke="#FAD27A" stroke-width="1.5"/>
    <circle cx="12" cy="8" r="1.1" fill="#FFF"/>
    <circle cx="8.5" cy="14" r="1" fill="#FFF"/>
    <circle cx="15.5" cy="14.5" r="1" fill="#FFF"/>
  `,
  slot_card_empty: `
    <path d="M12 5L14.2 9.8L19 12L14.2 14.2L12 19L9.8 14.2L5 12L9.8 9.8L12 5Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>
  `,

  // 房间线索物件
  duty_book: `
    <path d="M5.5 4.5H17.5C18.3 4.5 19 5.2 19 6V18.5C19 19.3 18.3 20 17.5 20H5.5V4.5Z" fill="rgba(250,210,122,0.16)" stroke="#FAD27A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M8.5 4.5V20M11.5 9H15.8M11.5 12.5H15" stroke="#FFF1C9" stroke-width="1.6" stroke-linecap="round"/>
  `,
  candlestick: `
    <path d="M12 4C13.2 5.6 13.2 7.2 12 8.2C10.8 7.2 10.8 5.6 12 4Z" fill="#FFE28A" stroke="#FAD27A" stroke-width="1.2"/>
    <path d="M12 8.5V19.5M8 19.5H16M7 11.5C7 13.5 9 14.5 12 14.5C15 14.5 17 13.5 17 11.5" fill="none" stroke="#FAD27A" stroke-width="1.9" stroke-linecap="round"/>
    <path d="M7 9.2C7.7 10.1 7.7 11 7 11.5C6.3 11 6.3 10.1 7 9.2ZM17 9.2C17.7 10.1 17.7 11 17 11.5C16.3 11 16.3 10.1 17 9.2Z" fill="#FFE28A"/>
  `,
  red_wine: `
    <path d="M8 4.5H16L15 10.8C14.7 12.9 13.5 14.2 12 14.2C10.5 14.2 9.3 12.9 9 10.8L8 4.5Z" fill="rgba(210,55,75,0.42)" stroke="#FAD27A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M12 14.2V19.5M8.8 19.5H15.2M8.7 9.2H15.3" stroke="#FFF1C9" stroke-width="1.7" stroke-linecap="round"/>
  `,
  guest_menu: `
    <rect x="4.5" y="6" width="15" height="12" rx="2" fill="rgba(250,210,122,0.15)" stroke="#FAD27A" stroke-width="1.8"/>
    <path d="M5.5 7L12 12.2L18.5 7" fill="none" stroke="#FFF1C9" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="12" cy="12.2" r="1.8" fill="#D94848"/>
  `,
  locked_drawer: `
    <rect x="4.5" y="5.5" width="15" height="13" rx="2" fill="rgba(250,210,122,0.14)" stroke="#FAD27A" stroke-width="1.8"/>
    <path d="M4.5 11.5H19.5" stroke="#FAD27A" stroke-width="1.5"/>
    <circle cx="12" cy="8.5" r="1.1" fill="#FFF1C9"/>
    <circle cx="12" cy="14.8" r="1.3" fill="#FFF1C9"/>
    <path d="M12 15.8V17.2" stroke="#FFF1C9" stroke-width="1.5" stroke-linecap="round"/>
  `,
  will_draft: `
    <path d="M7 4.5H15.5L18.5 7.5V19.5H7V4.5Z" fill="rgba(250,210,122,0.14)" stroke="#FAD27A" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M10 10H15.5M10 13.5H15.5M10 16.8H13.2" stroke="#FFF1C9" stroke-width="1.6" stroke-linecap="round"/>
  `,

  // HUD 与技能矢量图标
  bolt: `
    <path d="M13.2 3.5L6.5 13H12L10.8 20.5L17.5 11H12L13.2 3.5Z" fill="#9BE7FF" stroke="#E6F9FF" stroke-width="1.5" stroke-linejoin="round"/>
  `,
  horn: `
    <path d="M5 10.2V13.8H8.4L14.8 17.8V6.2L8.4 10.2H5Z" fill="#FAD27A" stroke="#FFF3CF" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M17.5 9.2C18.7 10.6 18.7 13.4 17.5 14.8" fill="none" stroke="#FFF3CF" stroke-width="1.7" stroke-linecap="round"/>
  `,
  sound_on: `
    <path d="M5 9.8V14.2H8.2L13.2 18V6L8.2 9.8H5Z" fill="currentColor"/>
    <path d="M16 9C17.4 10.6 17.4 13.4 16 15M18.4 6.8C20.7 9.7 20.7 14.3 18.4 17.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  sound_off: `
    <path d="M5 9.8V14.2H8.2L13.2 18V6L8.2 9.8H5Z" fill="currentColor" opacity="0.55"/>
    <path d="M16 9.5L20 14.5M20 9.5L16 14.5" stroke="#FF8A8A" stroke-width="2" stroke-linecap="round"/>
  `,
  fullscreen: `
    <path d="M5 9V5H9M15 5H19V9M19 15V19H15M9 19H5V15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  skip: `
    <path d="M5.5 6.5L12.5 12L5.5 17.5V6.5ZM13 6.5L19 12L13 17.5V6.5Z" fill="currentColor"/>
  `,
  mic: `
    <rect x="9" y="4" width="6" height="10" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <path d="M6.5 11.5C6.5 14.5 9 17 12 17C15 17 17.5 14.5 17.5 11.5M12 17V20M9 20H15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  `,
  eye: `
    <path d="M3.5 12C5.6 7.8 8.6 5.8 12 5.8C15.4 5.8 18.4 7.8 20.5 12C18.4 16.2 15.4 18.2 12 18.2C8.6 18.2 5.6 16.2 3.5 12Z" fill="none" stroke="currentColor" stroke-width="1.8"/>
    <circle cx="12" cy="12" r="2.8" fill="currentColor"/>
  `,
  sword: `
    <path d="M5 19L10 14M6.5 14.5L9.5 17.5M18.5 5.5L9 15L7.5 13.5L17 4L18.5 5.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
  `,
  crown: `
    <path d="M4.5 17.5L6 8.5L10 12L12 6.5L14 12L18 8.5L19.5 17.5H4.5Z" fill="rgba(250,210,122,0.35)" stroke="#FAD27A" stroke-width="1.8" stroke-linejoin="round"/>
  `,
  chains: `
    <rect x="6.5" y="11" width="11" height="8.5" rx="2" fill="rgba(125,215,255,0.22)" stroke="currentColor" stroke-width="1.8"/>
    <path d="M8.8 11V8.2C8.8 6.4 10.2 5 12 5C13.8 5 15.2 6.4 15.2 8.2V11" fill="none" stroke="currentColor" stroke-width="1.8"/>
  `
};

export function iconSvg(name, size = 18, extraClass = "") {
  const inner = SVG_PATHS[name] || SVG_PATHS.slot_card_empty;
  return `<svg class="g-ico ${extraClass}" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}

// 在 2.5D Canvas 地面圆章内绘制精致哥特鎏金矢量徽记（彻底不用模糊 Emoji）
export function drawCanvasEmblem(ctx, key, cx, cy, scale = 1, strokeCol = "#fad27a") {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = strokeCol;
  ctx.fillStyle = strokeCol;
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (key === "candlestick") {
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 6);
    ctx.moveTo(-4, 6);
    ctx.lineTo(4, 6);
    ctx.moveTo(-5, -1);
    ctx.quadraticCurveTo(0, 3, 5, -1);
    ctx.stroke();
    ctx.fillStyle = "#ffe89e";
    ctx.beginPath();
    ctx.arc(0, -5.5, 1.7, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === "duty_book" || key === "will_draft") {
    ctx.strokeRect(-4.5, -5.5, 9, 11);
    ctx.beginPath();
    ctx.moveTo(-2, -2);
    ctx.lineTo(2.5, -2);
    ctx.moveTo(-2, 1.5);
    ctx.lineTo(2, 1.5);
    ctx.stroke();
  } else if (key === "red_wine") {
    ctx.beginPath();
    ctx.moveTo(-3.8, -5.5);
    ctx.lineTo(3.8, -5.5);
    ctx.lineTo(2.6, 0.5);
    ctx.quadraticCurveTo(0, 3, -2.6, 0.5);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 2.2);
    ctx.lineTo(0, 6);
    ctx.moveTo(-3, 6);
    ctx.lineTo(3, 6);
    ctx.stroke();
  } else if (key === "guest_menu") {
    ctx.strokeRect(-5.2, -3.8, 10.4, 7.6);
    ctx.beginPath();
    ctx.moveTo(-4.8, -3.4);
    ctx.lineTo(0, 0.8);
    ctx.lineTo(4.8, -3.4);
    ctx.stroke();
  } else if (key === "locked_drawer") {
    ctx.strokeRect(-5, -4.5, 10, 9);
    ctx.beginPath();
    ctx.moveTo(-5, 0);
    ctx.lineTo(5, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 2.3, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 四芒星通用徽章
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(1.6, -1.6);
    ctx.lineTo(5, 0);
    ctx.lineTo(1.6, 1.6);
    ctx.lineTo(0, 5);
    ctx.lineTo(-1.6, 1.6);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-1.6, -1.6);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}
