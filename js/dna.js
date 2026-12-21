// 픽셀 유전자(DNA) 생성 및 교배 합성 엔진 v2
// 일반·희귀·영웅·전설 등급 + 수십만 가지 조합의 3단계 픽셀 펫을 즉석 생성합니다!

(function () {
const BODY_SHAPES = [
  { id: "round", label: "동글몸통", tier: "common" },
  { id: "pear", label: "물방울몸통", tier: "common" },
  { id: "chubby", label: "네모폭신", tier: "common" },
  { id: "cloud", label: "구름몸통", tier: "common" },
  { id: "star", label: "별빛몸통", tier: "rare" },
  { id: "dino", label: "공룡몸통", tier: "common" },
  { id: "catbean", label: "모찌몸통", tier: "common" },
  { id: "ghost", label: "유령몸통", tier: "rare" },
  { id: "crystal", label: "수정몸통", tier: "epic" },
  { id: "galaxy", label: "은하수몸통", tier: "legendary" },
];

const EAR_TYPES = [
  { id: "bunny", label: "토끼귀", tier: "common" },
  { id: "cat", label: "고양이귀", tier: "common" },
  { id: "bear", label: "곰돌이귀", tier: "common" },
  { id: "horns", label: "아기뿔", tier: "common" },
  { id: "dragon", label: "용뿔", tier: "rare" },
  { id: "antenna", label: "별더듬이", tier: "common" },
  { id: "sprout", label: "새싹머리", tier: "common" },
  { id: "fox", label: "여우귀", tier: "common" },
  { id: "fin_ear", label: "인어지느러미귀", tier: "rare" },
  { id: "flame", label: "불꽃머리", tier: "epic" },
  { id: "unicorn", label: "유니콘뿔", tier: "epic" },
  { id: "crownhorn", label: "왕관뿔", tier: "legendary" },
];

const EYE_STYLES = [
  { id: "sparkle", label: "반짝눈", tier: "common" },
  { id: "happy", label: "웃는눈", tier: "common" },
  { id: "cat", label: "고양이눈", tier: "common" },
  { id: "star", label: "별눈", tier: "rare" },
  { id: "sleepy", label: "졸린눈", tier: "common" },
  { id: "big", label: "큰눈망울", tier: "common" },
  { id: "heart", label: "하트눈", tier: "rare" },
  { id: "cosmic", label: "우주눈", tier: "epic" },
];

const MOUTH_STYLES = [
  { id: "smile", label: "미소", tier: "common" },
  { id: "cat", label: "고양이입", tier: "common" },
  { id: "beak", label: "부리", tier: "common" },
  { id: "fang", label: "아기송곳니", tier: "common" },
  { id: "dot", label: "동그란입", tier: "common" },
];

const TAIL_TYPES = [
  { id: "stub", label: "꼬마꼬리", tier: "common" },
  { id: "fox", label: "폭신여우꼬리", tier: "common" },
  { id: "dragon", label: "용꼬리", tier: "rare" },
  { id: "star", label: "별꼬리", tier: "rare" },
  { id: "fin", label: "지느러미꼬리", tier: "common" },
  { id: "flower", label: "꽃봉오리꼬리", tier: "common" },
  { id: "devil", label: "하트꼬리", tier: "rare" },
  { id: "lightning", label: "번개꼬리", tier: "epic" },
  { id: "comet", label: "혜성꼬리", tier: "epic" },
  { id: "phoenix_tail", label: "불사조꼬리", tier: "legendary" },
];

const BACK_TRAITS = [
  { id: "none", label: "매끈등", tier: "common" },
  { id: "angel", label: "천사날개", tier: "rare" },
  { id: "bat", label: "용날개", tier: "rare" },
  { id: "shell", label: "등껍질", tier: "common" },
  { id: "spikes", label: "등가시", tier: "common" },
  { id: "halo", label: "별빛고리", tier: "epic" },
  { id: "butterfly", label: "나비날개", tier: "rare" },
  { id: "fairy", label: "요정날개", tier: "epic" },
  { id: "cape", label: "별빛망토", tier: "epic" },
  { id: "crystal_back", label: "수정가시", tier: "epic" },
  { id: "phoenix_wings", label: "불사조날개", tier: "legendary" },
];

const PATTERNS = [
  { id: "belly", label: "배하이라이트", tier: "common" },
  { id: "stripes", label: "줄무늬", tier: "common" },
  { id: "spots", label: "물방울무늬", tier: "common" },
  { id: "star", label: "별무늬", tier: "rare" },
  { id: "heart", label: "하트무늬", tier: "rare" },
  { id: "moon", label: "초승달무늬", tier: "rare" },
  { id: "diamond", label: "보석무늬", tier: "epic" },
  { id: "galaxy_dots", label: "은하별점", tier: "epic" },
  { id: "rainbow_stripe", label: "무지개무늬", tier: "legendary" },
];

const AURA_TYPES = [
  { id: "sparkle", label: "반짝오라", tier: "common" },
  { id: "heart", label: "하트오라", tier: "common" },
  { id: "flame", label: "불꽃오라", tier: "rare" },
  { id: "bubble", label: "물방울오라", tier: "common" },
  { id: "petals", label: "꽃잎오라", tier: "rare" },
  { id: "lightning", label: "번개오라", tier: "epic" },
  { id: "rainbow", label: "무지개오라", tier: "legendary" },
];

const COLOR_PALETTES = [
  { id: "peach", label: "복숭아빛", tier: "common", main: "#ff9e80", light: "#ffd0bd", dark: "#d6684b", accent: "#ffe066", cheek: "#ff6b8b" },
  { id: "sky", label: "하늘빛", tier: "common", main: "#74c7ff", light: "#bce5ff", dark: "#3b8bc9", accent: "#fff07c", cheek: "#ff8fb1" },
  { id: "mint", label: "민트빛", tier: "common", main: "#6ee7b7", light: "#b9f8de", dark: "#2b9e78", accent: "#fde047", cheek: "#ff85a1" },
  { id: "lavender", label: "라벤더빛", tier: "common", main: "#b794f4", light: "#dfd0ff", dark: "#7a54c7", accent: "#ffd6e8", cheek: "#ff7aa2" },
  { id: "lemon", label: "레몬빛", tier: "common", main: "#ffd866", light: "#fff0b3", dark: "#d49a1a", accent: "#ff8fa3", cheek: "#ff7f7f" },
  { id: "berry", label: "딸기빛", tier: "common", main: "#ff85b3", light: "#ffc2da", dark: "#cf487d", accent: "#a5f3fc", cheek: "#ff4d79" },
  { id: "sprout", label: "연두빛", tier: "common", main: "#a3e635", light: "#d9f99d", dark: "#5c9e15", accent: "#ffb703", cheek: "#ff8fa3" },
  { id: "coral", label: "산호빛", tier: "common", main: "#ff7b7b", light: "#ffc1c1", dark: "#c94444", accent: "#9bf6ff", cheek: "#ff5c8a" },
  { id: "cream", label: "크림빛", tier: "common", main: "#f6e5c3", light: "#fff7e6", dark: "#c4a875", accent: "#ff9ebb", cheek: "#ff8899" },
  { id: "ocean", label: "바다빛", tier: "common", main: "#4dd0e1", light: "#a7f0fa", dark: "#1d8ea0", accent: "#ffb4a2", cheek: "#ff7ea5" },
  { id: "sunset", label: "노을빛", tier: "rare", main: "#ffa95e", light: "#ffd6ad", dark: "#c96d24", accent: "#c084fc", cheek: "#ff6b81" },
  { id: "midnight", label: "밤하늘빛", tier: "rare", main: "#6b7fd7", light: "#bac6ff", dark: "#3b4999", accent: "#ffe66d", cheek: "#ff8fb8" },
  { id: "sakura", label: "벚꽃빛", tier: "rare", main: "#ffb3d9", light: "#ffe0f0", dark: "#d96b9f", accent: "#fff3a3", cheek: "#ff5c93" },
  { id: "aurora", label: "오로라빛", tier: "epic", main: "#64dfdf", light: "#c8f7f7", dark: "#5e60ce", accent: "#ff85e1", cheek: "#ff85b3" },
  { id: "prism", label: "프리즘빛", tier: "epic", main: "#9b87ff", light: "#e5dcff", dark: "#5338b8", accent: "#5eead4", cheek: "#ff7eb6" },
  { id: "gold", label: "황금빛", tier: "legendary", main: "#ffd147", light: "#fff5b8", dark: "#c98200", accent: "#ff6b9d", cheek: "#ff7a59" },
];

const RARITY_META = {
  common: { id: "common", label: "일반", badge: "일반", rank: 1 },
  rare: { id: "rare", label: "희귀", badge: "💎 희귀", rank: 2 },
  epic: { id: "epic", label: "영웅", badge: "🔮 영웅", rank: 3 },
  legendary: { id: "legendary", label: "전설", badge: "👑 전설", rank: 4 },
};

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16),
  };
}

function rgbToHex(r, g, b) {
  const toHex = (n) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function blendHex(hexA, hexB, ratio = 0.5) {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return rgbToHex(
    a.r * (1 - ratio) + b.r * ratio,
    a.g * (1 - ratio) + b.g * ratio,
    a.b * (1 - ratio) + b.b * ratio
  );
}

// 가중치 랜덤 선택 (luckBoost가 높을수록 희귀·영웅·전설 파츠 확률 상승!)
function pickWeighted(list, luckBoost = 0) {
  const weights = list.map((item) => {
    if (item.tier === "legendary") return 0.35 + luckBoost * 3.0;
    if (item.tier === "epic") return 1.1 + luckBoost * 4.2;
    if (item.tier === "rare") return 2.8 + luckBoost * 3.5;
    return 6.0;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < list.length; i++) {
    r -= weights[i];
    if (r <= 0) return list[i];
  }
  return list[0];
}

function getTraitTier(list, id) {
  return list.find((item) => item.id === id)?.tier || "common";
}

// 유전자 조합을 보고 최종 희귀도(일반 / 희귀 / 영웅 / 전설) 자동 계산!
function calculateRarity(dna) {
  if (!dna) return "common";
  const tiers = [
    getTraitTier(BODY_SHAPES, dna.bodyShape),
    getTraitTier(EAR_TYPES, dna.earType),
    getTraitTier(EYE_STYLES, dna.eyeStyle),
    getTraitTier(TAIL_TYPES, dna.tailType),
    getTraitTier(BACK_TRAITS, dna.backTrait),
    getTraitTier(PATTERNS, dna.pattern),
    getTraitTier(AURA_TYPES, dna.auraType),
  ];

  const legCount = tiers.filter((t) => t === "legendary").length;
  const epicCount = tiers.filter((t) => t === "epic").length;
  const rareCount = tiers.filter((t) => t === "rare").length;

  let score = legCount * 5 + epicCount * 2.6 + rareCount * 1.1;
  if (dna.shiny) score += 3;
  if (dna.mutated) score += 1.2;
  if ((dna.generation || 1) >= 3) score += 1.5;

  if (legCount >= 1 || score >= 9.5) return "legendary";
  if (epicCount >= 2 || score >= 5.2) return "epic";
  if (epicCount >= 1 || rareCount >= 2 || score >= 2.2) return "rare";
  return "common";
}

function getRarityMeta(dnaOrRarity) {
  const key = typeof dnaOrRarity === "string" ? dnaOrRarity : (dnaOrRarity?.rarity || calculateRarity(dnaOrRarity));
  return RARITY_META[key] || RARITY_META.common;
}

function getSpeciesKey(dna) {
  return [
    dna.bodyShape,
    dna.earType,
    dna.tailType,
    dna.backTrait,
    dna.pattern,
    dna.paletteId,
    dna.shiny ? "shiny" : "std",
  ].join("|");
}

// 완전 랜덤 유전자 생성 (비밀 알용: 가끔 희귀/영웅/전설도 등장!)
function generateRandomDNA(excludeKeys = new Set(), luckBoost = 0.08) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const pal = pickWeighted(COLOR_PALETTES, luckBoost);
    const shiny = Math.random() < (0.04 + luckBoost * 0.12);
    const dna = {
      bodyShape: pickWeighted(BODY_SHAPES, luckBoost).id,
      earType: pickWeighted(EAR_TYPES, luckBoost).id,
      eyeStyle: pickWeighted(EYE_STYLES, luckBoost).id,
      mouthStyle: pickWeighted(MOUTH_STYLES, luckBoost).id,
      tailType: pickWeighted(TAIL_TYPES, luckBoost).id,
      backTrait: pickWeighted(BACK_TRAITS, luckBoost).id,
      pattern: pickWeighted(PATTERNS, luckBoost).id,
      auraType: pickWeighted(AURA_TYPES, luckBoost).id,
      paletteId: pal.id,
      colors: {
        main: pal.main,
        light: pal.light,
        dark: pal.dark,
        accent: pal.accent,
        cheek: pal.cheek,
      },
      shiny,
      generation: 1,
      mutated: false,
      parentSpeciesNames: [],
    };
    dna.rarity = calculateRarity(dna);
    if (!excludeKeys.has(getSpeciesKey(dna))) {
      return dna;
    }
  }

  const pal = COLOR_PALETTES[0];
  const fallback = {
    bodyShape: "round",
    earType: "bunny",
    eyeStyle: "sparkle",
    mouthStyle: "smile",
    tailType: "fox",
    backTrait: "angel",
    pattern: "star",
    auraType: "sparkle",
    paletteId: pal.id,
    colors: { main: pal.main, light: pal.light, dark: pal.dark, accent: pal.accent, cheek: pal.cheek },
    shiny: false,
    generation: 1,
    mutated: false,
    parentSpeciesNames: [],
  };
  fallback.rarity = calculateRarity(fallback);
  return fallback;
}

// 두 부모의 유대감·등급에 따른 희귀/전설 보너스 확률 계산 (교배실 UI 표시용)
function estimateBreedOdds(parentAPet, parentBPet) {
  if (!parentAPet || !parentBPet) return { rarePlus: 25, legendary: 5, luckBoost: 0.2 };
  const avgBond = ((parentAPet.bond || 0) + (parentBPet.bond || 0)) / 2;
  const rA = getRarityMeta(parentAPet.dna).rank;
  const rB = getRarityMeta(parentBPet.dna).rank;
  const gen = Math.max(parentAPet.dna.generation || 1, parentBPet.dna.generation || 1);

  const luckBoost = clamp(0.25 + (avgBond / 100) * 0.45 + (rA + rB - 2) * 0.1 + (gen - 1) * 0.08, 0.2, 1.0);
  const rarePlus = Math.min(95, Math.round(45 + luckBoost * 45));
  const legendary = Math.min(45, Math.round(6 + luckBoost * 28));
  return { rarePlus, legendary, luckBoost };
}

// 두 어른 펫의 유전자를 즉석 합성 + 돌연변이(전설 파츠 탄생 가능!)
function breedDNA(parentA, parentB, parentNames = [], existingSpeciesKeys = new Set(), luckBoost = 0.45) {
  const inherit = (field, allList, mutationChance = 0.28) => {
    if (Math.random() < mutationChance) {
      return { value: pickWeighted(allList, luckBoost).id, mutated: true };
    }
    return {
      value: Math.random() < 0.5 ? parentA[field] : parentB[field],
      mutated: false,
    };
  };

  let bestDna = null;

  for (let tries = 0; tries < 25; tries++) {
    let mutatedAny = false;
    const body = inherit("bodyShape", BODY_SHAPES, 0.26);
    const ear = inherit("earType", EAR_TYPES, 0.3);
    const eye = inherit("eyeStyle", EYE_STYLES, 0.28);
    const mouth = inherit("mouthStyle", MOUTH_STYLES, 0.22);
    const tail = inherit("tailType", TAIL_TYPES, 0.32);
    const back = inherit("backTrait", BACK_TRAITS, 0.38);
    const pattern = inherit("pattern", PATTERNS, 0.28);
    const aura = inherit("auraType", AURA_TYPES, 0.35);

    if (body.mutated || ear.mutated || tail.mutated || back.mutated || pattern.mutated || aura.mutated) {
      mutatedAny = true;
    }

    const mixRatio = 0.35 + Math.random() * 0.3;
    const colors = {
      main: blendHex(parentA.colors.main, parentB.colors.main, mixRatio),
      light: blendHex(parentA.colors.light, parentB.colors.light, mixRatio),
      dark: blendHex(parentA.colors.dark, parentB.colors.dark, mixRatio),
      accent: blendHex(parentA.colors.accent, parentB.colors.accent, 1 - mixRatio),
      cheek: blendHex(parentA.colors.cheek, parentB.colors.cheek, 0.5),
    };

    const sortedPal = [parentA.paletteId, parentB.paletteId].sort();
    let paletteId = sortedPal[0] === sortedPal[1] ? `${sortedPal[0]}x` : `${sortedPal[0]}+${sortedPal[1]}`;

    // 특별한 황금·오로라·프리즘 돌연변이 색!
    if (Math.random() < 0.22 + luckBoost * 0.15) {
      const bonusPal = pickWeighted(COLOR_PALETTES, luckBoost + 0.25);
      colors.main = blendHex(colors.main, bonusPal.main, 0.5);
      colors.accent = bonusPal.accent;
      paletteId = `mix-${bonusPal.id}`;
      mutatedAny = true;
    }

    // 유대감/운에 따른 별빛 반짝이(샤이니) 변이!
    const shiny = Math.random() < (0.08 + luckBoost * 0.16);
    if (shiny) mutatedAny = true;

    const dna = {
      bodyShape: body.value,
      earType: ear.value,
      eyeStyle: eye.value,
      mouthStyle: mouth.value,
      tailType: tail.value,
      backTrait: back.value,
      pattern: pattern.value,
      auraType: aura.value,
      paletteId,
      colors,
      shiny,
      generation: Math.max(parentA.generation || 1, parentB.generation || 1) + 1,
      mutated: mutatedAny,
      parentSpeciesNames: parentNames,
    };

    // 전설 등급이면 오라가 일반일 때 자동으로 무지개/번개 오라로 각성!
    dna.rarity = calculateRarity(dna);
    if (dna.rarity === "legendary" && getTraitTier(AURA_TYPES, dna.auraType) === "common") {
      dna.auraType = "rainbow";
    }

    bestDna = dna;
    if (!existingSpeciesKeys.has(getSpeciesKey(dna))) {
      return dna;
    }
  }

  return bestDna;
}

function describeDnaTraits(dna) {
  const find = (list, id) => list.find((item) => item.id === id)?.label || id;
  const traits = [
    find(BODY_SHAPES, dna.bodyShape),
    find(EAR_TYPES, dna.earType),
    find(TAIL_TYPES, dna.tailType),
    find(PATTERNS, dna.pattern),
  ];
  if (dna.backTrait && dna.backTrait !== "none") {
    traits.push(find(BACK_TRAITS, dna.backTrait));
  }
  if (dna.auraType && (dna.rarity === "epic" || dna.rarity === "legendary")) {
    traits.push(find(AURA_TYPES, dna.auraType));
  }
  if (dna.shiny) {
    traits.push("🌟반짝이변이");
  }
  if (dna.mutated) {
    traits.push("✨돌연변이");
  }
  if ((dna.generation || 1) > 1) {
    traits.push(`${dna.generation}세대 교배종`);
  }
  return traits;
}

window.PocketPet = window.PocketPet || {};
window.PocketPet.dna = {
  generateRandomDNA,
  breedDNA,
  getSpeciesKey,
  describeDnaTraits,
  calculateRarity,
  getRarityMeta,
  estimateBreedOdds,
};
})();
