(function () {
const { sound } = window.PocketPet;
const {
  generateRandomDNA,
  breedDNA,
  getSpeciesKey,
  describeDnaTraits,
  getRarityMeta,
  estimateBreedOdds,
} = window.PocketPet.dna;
const {
  renderLcdScreen,
  renderPreviewToCanvas,
  drawMysteryEgg,
} = window.PocketPet.renderer;
const {
  loadSave,
  writeSave,
  clearSave,
  createInitialSave,
} = window.PocketPet.storage;

const SHELL_THEMES = [
  { id: "theme-mint", label: "민트" },
  { id: "theme-strawberry", label: "딸기" },
  { id: "theme-star", label: "별빛" },
  { id: "theme-cosmic", label: "우주" },
];

const FOOD_MENU = [
  { id: "riceball", icon: "🍙", name: "주먹밥", price: 5, desc: "배부름 +35 · 성장 +14", hunger: 35, happy: 6, bond: 5, energy: 4, growth: 14 },
  { id: "cake", icon: "🍰", name: "딸기케이크", price: 12, desc: "기분 +25 · 유대감 +10", hunger: 20, happy: 25, bond: 10, energy: 2, growth: 12 },
  { id: "juice", icon: "🧃", name: "영양 주스", price: 15, desc: "기운 +28 · 감기 회복!", hunger: 24, happy: 10, bond: 8, energy: 28, growth: 12, cures: true },
  { id: "candy", icon: "⭐", name: "별사탕", price: 18, desc: "유대감 +16 · 성장 +18", hunger: 12, happy: 18, bond: 16, energy: 6, growth: 18 },
  { id: "pudding", icon: "🍮", name: "황금 푸딩", price: 35, desc: "배부름 +40 · 유대감 +25 · 성장 +32!", hunger: 40, happy: 35, bond: 25, energy: 15, growth: 32 },
];

const PLAY_MENU = [
  { id: "starcatch", icon: "⭐", name: "별 받기 미니게임", desc: "별 1개당 +4 코인!" },
  { id: "ball", icon: "⚽", name: "공놀이", desc: "기분 +18 · +6 코인" },
  { id: "bubbles", icon: "🫧", name: "비눗방울 놀이", desc: "유대감 +12 · +6 코인" },
];

const TALK_MENU = [
  { id: "praise", icon: "💖", name: "칭찬해 주기", desc: "유대감 +14 · +4 코인", bubble: "헤헤 고마워요!" },
  { id: "sing", icon: "🎵", name: "노래 불러주기", desc: "기분 +16 · +4 코인", bubble: "라라라~ 신나요!" },
  { id: "tickle", icon: "🪶", name: "간지럼 태우기", desc: "기분 +20 · +4 코인", bubble: "꺄르르 간지러워!" },
  { id: "ask", icon: "💬", name: "속마음 물어보기", desc: "지금 기분 듣기 · +3 코인", bubble: null },
];

const ACCESSORY_MENU = [
  { id: "none", icon: "❌", name: "벗기기", price: 0, desc: "액세서리를 벗겨요" },
  { id: "ribbon", icon: "🎀", name: "핑크 리본", price: 15, desc: "머리 위 귀여운 도트 리본" },
  { id: "starpin", icon: "⭐", name: "별빛 핀", price: 20, desc: "반짝이는 별 모양 머리핀" },
  { id: "flower", icon: "🌸", name: "꽃 장식", price: 25, desc: "상큼한 핑크 꽃 장식" },
  { id: "bowtie", icon: "🎀", name: "나비넥타이", price: 35, desc: "멋쟁이 빨간 나비넥타이" },
  { id: "sunglasses", icon: "🕶️", name: "쿨 선글라스", price: 50, desc: "카리스마 도트 선글라스" },
  { id: "crown", icon: "👑", name: "황금 왕관", price: 80, desc: "반짝반짝 최고급 왕관" },
];

const SPECIAL_SHOP_ITEMS = [
  { id: "vitamin", icon: "💊", name: "반짝 비타민", price: 20, desc: "사용하면 기운 100% + 감기 완치 + 유대감 +18!" },
  { id: "extra_egg", icon: "🥚", name: "행운의 비밀 알", price: 100, desc: "보관함에 새로운 비밀 알 1개를 바로 추가해요! (희귀 확률 UP)" },
];

function clamp(v, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function makeId(prefix = "pet") {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

// 게임 상태
let save = loadSave();
sound.enabled = save.soundEnabled !== false;

const runtime = {
  tick: 0,
  petX: 80,
  petDir: 1,
  petFlipX: false,
  fx: null, // { type, until }
  coinPop: null, // { amount, startedAt, until }
  bubbleText: "",
  bubbleUntil: 0,
  activeTab: "care",
  subMenu: null,
  minigame: null, // { active, playerX, facingLeft, stars, score, timeLeft, keys }
  breeding: null, // { parentAId, parentBId, progress, previewDna, childDna, timerId }
  breedSelectedA: null,
  breedSelectedB: null,
  pendingDiscoverPetId: null,
  pendingRewardEggId: null,
  starterEggSeeds: [], // 시작 알 3개 (겉모습은 모두 비밀!)
};

// DOM 요소
const el = {
  lcdCanvas: document.getElementById("lcdCanvas"),
  handheldShell: document.getElementById("handheldShell"),
  ledIndicator: document.getElementById("ledIndicator"),
  lcdStatusName: document.getElementById("lcdStatusName"),
  lcdStageBadge: document.getElementById("lcdStageBadge"),
  playerNickLabel: document.getElementById("playerNickLabel"),
  coinCountLabel: document.getElementById("coinCountLabel"),
  shopCoinLabel: document.getElementById("shopCoinLabel"),
  shopFoodList: document.getElementById("shopFoodList"),
  shopAccessoryList: document.getElementById("shopAccessoryList"),
  shopSpecialList: document.getElementById("shopSpecialList"),
  btnPlayerNick: document.getElementById("btnPlayerNick"),
  btnShellTheme: document.getElementById("btnShellTheme"),
  btnSoundToggle: document.getElementById("btnSoundToggle"),
  hwBtnA: document.getElementById("hwBtnA"),
  hwBtnB: document.getElementById("hwBtnB"),
  hwBtnC: document.getElementById("hwBtnC"),

  statusPanel: document.getElementById("statusPanel"),
  petDisplayName: document.getElementById("petDisplayName"),
  petSpeciesTag: document.getElementById("petSpeciesTag"),
  btnRenamePet: document.getElementById("btnRenamePet"),
  valBond: document.getElementById("valBond"),
  barBond: document.getElementById("barBond"),
  labelGrowth: document.getElementById("labelGrowth"),
  valGrowth: document.getElementById("valGrowth"),
  barGrowth: document.getElementById("barGrowth"),
  valHunger: document.getElementById("valHunger"),
  barHunger: document.getElementById("barHunger"),
  valHappy: document.getElementById("valHappy"),
  barHappy: document.getElementById("barHappy"),
  valEnergy: document.getElementById("valEnergy"),
  barEnergy: document.getElementById("barEnergy"),
  valClean: document.getElementById("valClean"),
  barClean: document.getElementById("barClean"),
  petAlerts: document.getElementById("petAlerts"),

  starterEggView: document.getElementById("starterEggView"),
  eggCareView: document.getElementById("eggCareView"),
  petCareView: document.getElementById("petCareView"),
  sleepBtnLabel: document.getElementById("sleepBtnLabel"),
  subActionPanel: document.getElementById("subActionPanel"),
  subPanelTitle: document.getElementById("subPanelTitle"),
  subPanelBody: document.getElementById("subPanelBody"),
  btnCloseSubPanel: document.getElementById("btnCloseSubPanel"),
  minigamePanel: document.getElementById("minigamePanel"),
  btnStopMinigame: document.getElementById("btnStopMinigame"),
  activityLog: document.getElementById("activityLog"),

  badgeBox: document.getElementById("badgeBox"),
  badgeBreed: document.getElementById("badgeBreed"),
  badgeDex: document.getElementById("badgeDex"),
  petBoxList: document.getElementById("petBoxList"),
  btnResetGame: document.getElementById("btnResetGame"),

  breedSlotABody: document.getElementById("breedSlotABody"),
  breedSlotBBody: document.getElementById("breedSlotBBody"),
  btnStartBreed: document.getElementById("btnStartBreed"),
  breedHint: document.getElementById("breedHint"),
  breedProgressBox: document.getElementById("breedProgressBox"),
  breedStageText: document.getElementById("breedStageText"),
  breedProgressBar: document.getElementById("breedProgressBar"),
  adultCandidates: document.getElementById("adultCandidates"),

  dexCountBadge: document.getElementById("dexCountBadge"),
  dexEmptyState: document.getElementById("dexEmptyState"),
  dexList: document.getElementById("dexList"),

  firstDiscoverModal: document.getElementById("firstDiscoverModal"),
  discoverFounderName: document.getElementById("discoverFounderName"),
  discoverCanvas: document.getElementById("discoverCanvas"),
  discoverTraits: document.getElementById("discoverTraits"),
  inputSpeciesName: document.getElementById("inputSpeciesName"),
  inputPetNickname: document.getElementById("inputPetNickname"),
  btnConfirmDiscover: document.getElementById("btnConfirmDiscover"),

  rewardModal: document.getElementById("rewardModal"),
  rewardTitle: document.getElementById("rewardTitle"),
  rewardDesc: document.getElementById("rewardDesc"),
  rewardCanvas: document.getElementById("rewardCanvas"),
  btnGoNewEgg: document.getElementById("btnGoNewEgg"),
  btnStayCurrent: document.getElementById("btnStayCurrent"),

  nickModal: document.getElementById("nickModal"),
  inputPlayerNick: document.getElementById("inputPlayerNick"),
  btnSavePlayerNick: document.getElementById("btnSavePlayerNick"),
  btnCancelPlayerNick: document.getElementById("btnCancelPlayerNick"),

  dexDetailModal: document.getElementById("dexDetailModal"),
  dexDetailBadge: document.getElementById("dexDetailBadge"),
  dexDetailName: document.getElementById("dexDetailName"),
  dexDetailMeta: document.getElementById("dexDetailMeta"),
  dexStageBaby: document.getElementById("dexStageBaby"),
  dexStageChild: document.getElementById("dexStageChild"),
  dexStageAdult: document.getElementById("dexStageAdult"),
  dexDetailTraits: document.getElementById("dexDetailTraits"),
  dexDetailParents: document.getElementById("dexDetailParents"),
  btnCloseDexDetail: document.getElementById("btnCloseDexDetail"),
};

function getActivePet() {
  if (!save.activePetId) return null;
  return save.pets.find((p) => p.id === save.activePetId) || null;
}

function getSpeciesEntry(speciesKey) {
  return save.encyclopedia[speciesKey] || null;
}

function getPetLabel(pet) {
  if (!pet) return "비밀 알";
  if (pet.stage === "egg") return "비밀 알 (?)";
  const sp = getSpeciesEntry(pet.speciesKey);
  return pet.nickname || sp?.speciesName || "이름 없는 펫";
}

function getStageKorean(stage) {
  if (stage === "egg") return "비밀 알";
  if (stage === "baby") return "아기";
  if (stage === "child") return "어린이";
  return "어른";
}

function addLog(text) {
  save.logs.unshift(text);
  if (save.logs.length > 24) save.logs.length = 24;
  renderLogs();
  writeSave(save);
}

function triggerFx(type, bubbleText = "", durationMs = 1400) {
  runtime.fx = { type, until: Date.now() + durationMs };
  if (bubbleText) {
    runtime.bubbleText = bubbleText;
    runtime.bubbleUntil = Date.now() + durationMs + 500;
  }
}

function earnCoins(amount, playTone = false) {
  if (!amount || amount <= 0) return;
  save.coins = (save.coins || 0) + amount;
  runtime.coinPop = {
    amount,
    startedAt: Date.now(),
    until: Date.now() + 1300,
  };
  if (playTone) sound.playCoin();
}

function spendCoins(amount) {
  if ((save.coins || 0) < amount) return false;
  save.coins -= amount;
  return true;
}

function createEggEntity(dna, source = "mystery") {
  return {
    id: makeId("pet"),
    dna,
    speciesKey: getSpeciesKey(dna),
    nickname: "",
    stage: "egg",
    growth: 0,
    bond: 0,
    hunger: 85,
    happy: 85,
    energy: 100,
    clean: 100,
    poops: 0,
    sick: false,
    sleeping: false,
    accessory: "none",
    rewardedEgg: false,
    source,
    bornAt: new Date().toLocaleDateString("ko-KR"),
  };
}

// 시작용 비밀 알 3개 준비 (서로 다른 유전자를 숨겨 둠!)
function prepareStarterEggs() {
  const used = new Set();
  runtime.starterEggSeeds = [];
  for (let i = 0; i < 3; i++) {
    const dna = generateRandomDNA(used);
    used.add(getSpeciesKey(dna));
    runtime.starterEggSeeds.push(dna);
  }
  document.querySelectorAll(".egg-preview-canvas").forEach((cv) => {
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, cv.width, cv.height);
    drawMysteryEgg(ctx, 0, 0, 2, 0, 0);
  });
}

// 시작 비밀 알 선택
function pickStarterEgg(index) {
  sound.playHappy();
  const dna = runtime.starterEggSeeds[index] || generateRandomDNA();
  const egg = createEggEntity(dna, "starter");
  save.pets.push(egg);
  save.activePetId = egg.id;
  addLog(`🥚 비밀 알 #${index + 1}을 골랐어요! 과연 어떤 펫이 태어날까요?`);
  triggerFx("pet", "무슨 펫이 나올까?");
  writeSave(save);
  renderAll();
}

// 알 돌보기
function handleEggAction(action) {
  const pet = getActivePet();
  if (!pet || pet.stage !== "egg") return;

  const actions = {
    pet: { growth: 24, bond: 12, coins: 4, fx: "pet", msg: "알을 다정하게 쓰다듬었어요! (+4 코인)", bubble: "따뜻해~ ♪" },
    warm: { growth: 30, bond: 8, coins: 4, fx: "warm", msg: "알을 포근하게 따뜻하게 품어 주었어요! (+4 코인)", bubble: "포근포근!" },
    sing: { growth: 24, bond: 14, coins: 5, fx: "sing", msg: "알에게 신나는 노래를 들려주었어요! (+5 코인)", bubble: "랄랄라~ ♫" },
    talk: { growth: 22, bond: 14, coins: 4, fx: "talk", msg: "알에게 다정한 응원의 말을 걸었어요! (+4 코인)", bubble: "곧 만나자!" },
  };
  const cfg = actions[action] || actions.pet;

  const prevGrowth = pet.growth;
  pet.growth = clamp(pet.growth + cfg.growth);
  pet.bond = clamp(pet.bond + cfg.bond);
  earnCoins(cfg.coins);

  if ((prevGrowth < 40 && pet.growth >= 40) || (prevGrowth < 75 && pet.growth >= 75)) {
    sound.playCrack();
    triggerFx(cfg.fx, "어?! 알에 금이 갔어요!");
    addLog("✨ 톡톡! 비밀 알에 금이 가기 시작했어요!");
  } else {
    sound.playHappy();
    triggerFx(cfg.fx, cfg.bubble);
    addLog(cfg.msg);
  }

  if (pet.growth >= 100) {
    hatchEgg(pet);
  }

  writeSave(save);
  renderAll();
}

// 알 부화! -> 최초 발견 여부 체크
function hatchEgg(pet) {
  pet.stage = "baby";
  pet.growth = 0;
  pet.hunger = 85;
  pet.happy = 90;
  pet.energy = 100;
  pet.clean = 100;
  const rMeta = getRarityMeta(pet.dna);
  earnCoins(rMeta.id === "legendary" ? 40 : 15);
  if (rMeta.id === "legendary") {
    sound.playLegendary();
    triggerFx("evolve", "👑 전설 펫이 태어났어요!!", 2800);
  } else {
    sound.playHatch();
    triggerFx("evolve", "뿅! 알에서 태어났어요!", 2200);
  }

  const existing = getSpeciesEntry(pet.speciesKey);
  if (!existing) {
    addLog(
      rMeta.id === "legendary"
        ? "👑 대박! 세상에 없던 전설 등급 펫이 최초로 부화했어요!!"
        : `🎉 최초 발견! [${rMeta.badge}] 새로운 아기 펫이 부화했어요!`
    );
    openFirstDiscoverModal(pet);
  } else {
    existing.unlockedStages.baby = true;
    pet.nickname = existing.speciesName;
    addLog(`🐣 [${rMeta.badge}] ${existing.speciesName} 아기 펫이 부화했어요! (최초 발견자: ${existing.founderNick})`);
  }
}

function openFirstDiscoverModal(pet) {
  runtime.pendingDiscoverPetId = pet.id;
  el.discoverFounderName.textContent = save.playerNick;
  renderPreviewToCanvas(el.discoverCanvas, pet, "baby");

  const rMeta = getRarityMeta(pet.dna);
  const traits = describeDnaTraits(pet.dna);
  el.discoverTraits.innerHTML =
    `<span class="rarity-pill rarity-${rMeta.id}">${rMeta.badge}</span>` +
    traits.map((t) => `<span class="trait-chip">${t}</span>`).join("");

  el.inputSpeciesName.value = "";
  el.inputPetNickname.value = "";
  el.firstDiscoverModal.classList.remove("hidden");
  setTimeout(() => el.inputSpeciesName.focus(), 50);
}

function confirmFirstDiscover() {
  const pet = save.pets.find((p) => p.id === runtime.pendingDiscoverPetId);
  if (!pet) {
    el.firstDiscoverModal.classList.add("hidden");
    return;
  }

  const rawSpecies = el.inputSpeciesName.value.trim();
  if (!rawSpecies) {
    el.inputSpeciesName.focus();
    el.inputSpeciesName.placeholder = "종족 이름을 꼭 입력해 주세요!";
    return;
  }

  const rawNick = el.inputPetNickname.value.trim();
  const speciesName = rawSpecies.slice(0, 14);
  const nickname = (rawNick || speciesName).slice(0, 14);

  save.encyclopedia[pet.speciesKey] = {
    speciesKey: pet.speciesKey,
    speciesName,
    founderNick: save.playerNick,
    discoveredAt: new Date().toLocaleDateString("ko-KR"),
    dna: pet.dna,
    unlockedStages: {
      baby: true,
      child: false,
      adult: false,
    },
  };

  pet.nickname = nickname;
  runtime.pendingDiscoverPetId = null;
  el.firstDiscoverModal.classList.add("hidden");
  const bonusCoins = getRarityMeta(pet.dna).id === "legendary" ? 50 : 20;
  earnCoins(bonusCoins);
  sound.playEvolve();
  addLog(`📖 '${speciesName}' 종족을 ${save.playerNick}님이 최초로 도감에 등록했어요! (보너스 +${bonusCoins} 코인!)`);
  triggerFx("happy", `안녕! 나는 ${nickname}!`, 2000);
  writeSave(save);
  renderAll();
}

// 성장 체크: 아기 -> 어린이 -> 어른 (+ 어른 달성 시 랜덤 알 1개 선물!)
function checkGrowthEvolution(pet) {
  if (pet.stage === "egg" || pet.stage === "adult") return;
  if (pet.growth < 100) return;

  const sp = getSpeciesEntry(pet.speciesKey);

  if (pet.stage === "baby") {
    pet.stage = "child";
    pet.growth = 0;
    if (sp) sp.unlockedStages.child = true;
    earnCoins(25);
    sound.playEvolve();
    triggerFx("evolve", "어린이로 쑥 자랐어요!", 2400);
    addLog(`🌟 ${getPetLabel(pet)}이(가) 어린이 단계로 성장했어요! (진화 보너스 +25 코인!)`);
    return;
  }

  if (pet.stage === "child") {
    pet.stage = "adult";
    pet.growth = 100;
    if (sp) sp.unlockedStages.adult = true;
    earnCoins(50);
    sound.playEvolve();
    triggerFx("evolve", "멋진 어른이 되었어요!", 2600);
    addLog(`👑 ${getPetLabel(pet)}이(가) 드디어 어른으로 다 자랐어요! (완성 보너스 +50 코인!)`);

    // 1마리를 다 키우면 랜덤 비밀 알 1개 선물!
    if (!pet.rewardedEgg) {
      pet.rewardedEgg = true;
      const existingKeys = new Set(save.pets.map((p) => p.speciesKey));
      const bonusDna = generateRandomDNA(existingKeys);
      const bonusEgg = createEggEntity(bonusDna, "reward");
      save.pets.push(bonusEgg);
      runtime.pendingRewardEggId = bonusEgg.id;
      addLog("🎁 펫을 다 키운 보상으로 랜덤 비밀 알 1개를 선물 받았어요!");
      openRewardModal(pet, bonusEgg);
    }
  }
}

function openRewardModal(adultPet, bonusEgg) {
  el.rewardTitle.textContent = `${getPetLabel(adultPet)} 완성! 랜덤 비밀 알 1개 선물!`;
  const adultCount = save.pets.filter((p) => p.stage === "adult").length;
  el.rewardDesc.innerHTML =
    adultCount >= 2
      ? `보관함에 새 비밀 알이 들어갔어요! 그리고 어른 펫이 벌써 <strong>${adultCount}마리</strong>라 지금 바로 <strong>교배실</strong>에서 새 펫을 만들 수도 있어요!`
      : `보관함에 새 비밀 알이 들어갔어요. 이 알도 키워서 어른이 되면, <strong>교배실</strong>에서 두 펫을 교배해 세상에 없던 새 펫을 만들 수 있어요!`;
  renderPreviewToCanvas(el.rewardCanvas, bonusEgg);
  el.rewardModal.classList.remove("hidden");
}

// 펫 돌보기 공통 도우미 (잠자는 중 깨우기 체크)
function ensureAwakeForAction(pet) {
  if (pet.sleeping) {
    pet.sleeping = false;
    addLog(`☀️ ${getPetLabel(pet)}이(가) 눈을 반짝이며 일어났어요!`);
  }
}

// 직접 실행 돌보기 액션 (쓰다듬기 / 씻기기·청소 / 재우기 / 치료)
function handleDirectCare(action) {
  const pet = getActivePet();
  if (!pet || pet.stage === "egg") return;
  if (runtime.minigame?.active) return;

  if (action === "sleep") {
    pet.sleeping = !pet.sleeping;
    if (pet.sleeping) {
      sound.playSleep();
      triggerFx("sleep", "잘 자요~ Zzz");
      addLog(`🌙 불을 끄고 ${getPetLabel(pet)}을(를) 포근히 재웠어요.`);
    } else {
      sound.playHappy();
      triggerFx("happy", "잘 잤다! 개운해!");
      addLog(`☀️ 불을 켜서 ${getPetLabel(pet)}을(를) 깨웠어요!`);
    }
    writeSave(save);
    renderAll();
    return;
  }

  ensureAwakeForAction(pet);

  if (action === "pet") {
    pet.bond = clamp(pet.bond + 12);
    pet.happy = clamp(pet.happy + 12);
    if (pet.stage !== "adult") pet.growth = clamp(pet.growth + 10);
    earnCoins(4);
    sound.playHappy();
    triggerFx("pet", "기분 좋아~ ❤️");
    addLog(`🤚 ${getPetLabel(pet)}을(를) 쓰다듬어 유대감이 쌓였어요! (+4 코인)`);
    checkGrowthEvolution(pet);
  } else if (action === "clean") {
    const hadPoop = pet.poops > 0;
    const coinGain = hadPoop ? 10 : 6;
    pet.poops = 0;
    pet.clean = 100;
    pet.happy = clamp(pet.happy + (hadPoop ? 18 : 10));
    pet.bond = clamp(pet.bond + 8);
    if (pet.stage !== "adult") pet.growth = clamp(pet.growth + 8);
    earnCoins(coinGain);
    sound.playWash();
    triggerFx("clean", hadPoop ? "반짝반짝 깨끗해!" : "거품 목욕 최고!");
    addLog(
      hadPoop
        ? `🛁 응가를 치우고 ${getPetLabel(pet)}을(를) 뽀득뽀득 씻겼어요! (+${coinGain} 코인)`
        : `🛁 ${getPetLabel(pet)}이(가) 향기로운 거품 목욕을 했어요! (+${coinGain} 코인)`
    );
    checkGrowthEvolution(pet);
  } else if (action === "heal") {
    if (save.vitaminCount > 0) {
      save.vitaminCount -= 1;
      pet.sick = false;
      pet.energy = 100;
      pet.happy = clamp(pet.happy + 22);
      pet.bond = clamp(pet.bond + 18);
      if (pet.stage !== "adult") pet.growth = clamp(pet.growth + 12);
      sound.playHeal();
      triggerFx("heal", "반짝 비타민 파워!!");
      addLog(`💊 상점에서 산 반짝 비타민을 먹여 ${getPetLabel(pet)}의 기운이 100%가 되었어요! (남은 비타민 ${save.vitaminCount}개)`);
      checkGrowthEvolution(pet);
    } else if (pet.sick) {
      pet.sick = false;
      pet.energy = clamp(pet.energy + 25);
      pet.happy = clamp(pet.happy + 18);
      pet.bond = clamp(pet.bond + 15);
      earnCoins(10);
      sound.playHeal();
      triggerFx("heal", "다 나았어요! 고마워!");
      addLog(`💊 약을 먹이고 정성껏 간호해서 ${getPetLabel(pet)}이(가) 다 나았어요! (+10 코인)`);
    } else {
      pet.bond = clamp(pet.bond + 5);
      pet.energy = clamp(pet.energy + 10);
      earnCoins(3);
      sound.playHeal();
      triggerFx("heal", "건강 검진 완벽!");
      addLog(`🩺 ${getPetLabel(pet)}의 건강을 확인했어요. 아주 튼튼해요! (+3 코인)`);
    }
  }

  writeSave(save);
  renderAll();
}

// 서브 메뉴 열기 (밥·간식 / 놀아주기 / 대화·노래 / 꾸며주기)
function openSubMenu(menuType) {
  const pet = getActivePet();
  if (!pet || pet.stage === "egg") return;
  if (runtime.minigame?.active) return;

  runtime.subMenu = menuType;
  sound.playClick();
  renderSubMenu();
}

function closeSubMenu() {
  runtime.subMenu = null;
  el.subActionPanel.classList.add("hidden");
}

function renderSubMenu() {
  const active = getActivePet();
  if (!active || active.stage === "egg" || !runtime.subMenu) {
    el.subActionPanel.classList.add("hidden");
    return;
  }

  el.subActionPanel.classList.remove("hidden");
  el.subPanelBody.innerHTML = "";

  if (runtime.subMenu === "food") {
    el.subPanelTitle.textContent = "🍙 가방 속 밥·간식 먹이기 (없으면 상점에서 코인으로 구매!)";
    FOOD_MENU.forEach((item) => {
      const count = save.foodBag[item.id] || 0;
      const btn = document.createElement("button");
      btn.className = `sub-item-btn ${count <= 0 ? "out-of-stock" : ""}`;
      btn.innerHTML = `<span>${item.icon} ${item.name} (${count}개)</span><span class="sub-item-sub">${
        count > 0 ? item.desc : `🛒 상점에서 ${item.price} 코인에 사기`
      }</span>`;
      btn.addEventListener("click", () => {
        const pet = getActivePet();
        if (!pet || pet.stage === "egg") return;
        const owned = save.foodBag[item.id] || 0;
        if (owned <= 0) {
          sound.playClick();
          switchTab("shop");
          addLog(`🛒 ${item.name}이(가) 다 떨어졌어요! 상점에서 🪙 ${item.price} 코인으로 사 보세요.`);
          return;
        }
        save.foodBag[item.id] = owned - 1;
        ensureAwakeForAction(pet);
        pet.hunger = clamp(pet.hunger + item.hunger);
        pet.happy = clamp(pet.happy + item.happy);
        pet.bond = clamp(pet.bond + item.bond);
        pet.energy = clamp(pet.energy + item.energy);
        if (item.cures && pet.sick) pet.sick = false;
        if (pet.stage !== "adult") pet.growth = clamp(pet.growth + item.growth);
        sound.playEat();
        triggerFx("eat", `${item.name} 냠냠!`);
        addLog(`${item.icon} ${getPetLabel(pet)}에게 ${item.name}을(를) 먹였어요! (남은 개수: ${save.foodBag[item.id]}개)`);
        checkGrowthEvolution(pet);
        writeSave(save);
        renderSubMenu();
        renderAll();
      });
      el.subPanelBody.appendChild(btn);
    });
  } else if (runtime.subMenu === "play") {
    el.subPanelTitle.textContent = "🎮 어떤 놀이를 할까요?";
    PLAY_MENU.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "sub-item-btn";
      btn.innerHTML = `<span>${item.icon} ${item.name}</span><span class="sub-item-sub">${item.desc}</span>`;
      btn.addEventListener("click", () => {
        const pet = getActivePet();
        if (!pet || pet.stage === "egg") return;
        ensureAwakeForAction(pet);
        if (item.id === "starcatch") {
          startStarMinigame();
          return;
        }
        pet.happy = clamp(pet.happy + (item.id === "bubbles" ? 20 : 18));
        pet.bond = clamp(pet.bond + (item.id === "bubbles" ? 12 : 10));
        pet.energy = clamp(pet.energy - 8);
        if (pet.stage !== "adult") pet.growth = clamp(pet.growth + 15);
        earnCoins(6);
        sound.playHappy();
        triggerFx("play", item.id === "bubbles" ? "방울이 반짝반짝!" : "공놀이 최고야!");
        addLog(`${item.icon} ${getPetLabel(pet)}와(과) 신나게 ${item.name}를 했어요! (+6 코인)`);
        checkGrowthEvolution(pet);
        writeSave(save);
        renderAll();
      });
      el.subPanelBody.appendChild(btn);
    });
  } else if (runtime.subMenu === "talk") {
    el.subPanelTitle.textContent = "🎵 펫에게 마음을 전해 보세요!";
    TALK_MENU.forEach((item) => {
      const btn = document.createElement("button");
      btn.className = "sub-item-btn";
      btn.innerHTML = `<span>${item.icon} ${item.name}</span><span class="sub-item-sub">${item.desc}</span>`;
      btn.addEventListener("click", () => {
        const pet = getActivePet();
        if (!pet || pet.stage === "egg") return;
        ensureAwakeForAction(pet);
        let bubble = item.bubble;
        if (item.id === "ask") {
          if (pet.sick) bubble = "으슬으슬... 약이 필요해요!";
          else if (pet.hunger < 35) bubble = "꼬르륵~ 밥 먹고 싶어요!";
          else if (pet.poops > 0 || pet.clean < 40) bubble = "조금 찝찝해요 씻겨주세요!";
          else if (pet.energy < 30) bubble = "하암~ 조금 졸려요!";
          else if (pet.bond >= 70) bubble = "너랑 함께라 제일 행복해!";
          else bubble = "오늘도 재밌게 놀자!";
        }
        const coinGain = item.id === "ask" ? 3 : 4;
        pet.bond = clamp(pet.bond + (item.id === "praise" ? 14 : 11));
        pet.happy = clamp(pet.happy + (item.id === "tickle" ? 20 : 14));
        if (pet.stage !== "adult") pet.growth = clamp(pet.growth + 9);
        earnCoins(coinGain);
        sound.playHappy();
        triggerFx(item.id === "sing" ? "sing" : "talk", bubble, 2000);
        addLog(`${item.icon} ${getPetLabel(pet)}: "${bubble}" (+${coinGain} 코인)`);
        checkGrowthEvolution(pet);
        writeSave(save);
        renderAll();
      });
      el.subPanelBody.appendChild(btn);
    });
  } else if (runtime.subMenu === "dress") {
    el.subPanelTitle.textContent = "🎀 보유 중인 도트 액세서리로 꾸며 주세요!";
    ACCESSORY_MENU.forEach((acc) => {
      const owned = acc.price === 0 || save.ownedAccessories.includes(acc.id);
      const btn = document.createElement("button");
      btn.className = `sub-item-btn ${active.accessory === acc.id ? "selected" : ""} ${!owned ? "out-of-stock" : ""}`;
      btn.innerHTML = `<span>${acc.icon} ${acc.name}</span><span class="sub-item-sub">${
        !owned ? `🛒 상점에서 ${acc.price} 코인` : active.accessory === acc.id ? "착용 중!" : "착용하기"
      }</span>`;
      btn.addEventListener("click", () => {
        const pet = getActivePet();
        if (!pet || pet.stage === "egg") return;
        if (!owned) {
          sound.playClick();
          switchTab("shop");
          addLog(`🛒 '${acc.name}'은(는) 상점에서 🪙 ${acc.price} 코인으로 살 수 있어요!`);
          return;
        }
        pet.accessory = acc.id;
        sound.playHappy();
        triggerFx("happy", acc.id === "none" ? "시원하게 벗었어요!" : `${acc.name} 잘 어울려요?`);
        addLog(`🎀 ${getPetLabel(pet)}에게 '${acc.name}'을(를) 꾸며 주었어요!`);
        writeSave(save);
        renderSubMenu();
        renderAll();
      });
      el.subPanelBody.appendChild(btn);
    });
  }
}

// ⭐ 다마고치 액정 안 "별 받기" 미니게임!
function startStarMinigame() {
  closeSubMenu();
  runtime.minigame = {
    active: true,
    playerX: 80,
    facingLeft: false,
    stars: [],
    score: 0,
    timeLeft: 12,
    spawnCooldown: 0.4,
    moveDir: 0,
  };
  el.minigamePanel.classList.remove("hidden");
  sound.playHappy();
  addLog("⭐ 별 받기 미니게임 시작! A/C 버튼이나 화살표 키로 별을 받으세요!");
}

function finishStarMinigame() {
  if (!runtime.minigame) return;
  const score = runtime.minigame.score;
  runtime.minigame = null;
  el.minigamePanel.classList.add("hidden");

  const pet = getActivePet();
  if (pet && pet.stage !== "egg") {
    const bondGain = Math.min(28, 6 + score * 3);
    const growthGain = Math.min(35, 8 + score * 4);
    const coinGain = 5 + score * 4;
    pet.bond = clamp(pet.bond + bondGain);
    pet.happy = clamp(pet.happy + 22);
    pet.energy = clamp(pet.energy - 10);
    if (pet.stage !== "adult") pet.growth = clamp(pet.growth + growthGain);
    earnCoins(coinGain);
    sound.playEvolve();
    triggerFx("happy", `별 ${score}개! +${coinGain}코인!`, 2200);
    addLog(`⭐ 별 받기 미니게임 완료! 별 ${score}개 획득 (🪙 +${coinGain} 코인, 유대감 +${bondGain}, 성장 +${growthGain})`);
    checkGrowthEvolution(pet);
    writeSave(save);
    renderAll();
  }
}

// 🧬 교배실 (어른 2마리 → 실시간 즉석 유전자 합성 & 새 비밀 알!)
function toggleBreedCandidate(petId) {
  if (runtime.breeding) return;
  sound.playClick();
  if (runtime.breedSelectedA === petId) {
    runtime.breedSelectedA = null;
  } else if (runtime.breedSelectedB === petId) {
    runtime.breedSelectedB = null;
  } else if (!runtime.breedSelectedA) {
    runtime.breedSelectedA = petId;
  } else if (!runtime.breedSelectedB) {
    runtime.breedSelectedB = petId;
  } else {
    runtime.breedSelectedB = petId;
  }
  renderBreedTab();
}

function startBreeding() {
  if (runtime.breeding) return;
  const parentA = save.pets.find((p) => p.id === runtime.breedSelectedA && p.stage === "adult");
  const parentB = save.pets.find((p) => p.id === runtime.breedSelectedB && p.stage === "adult");
  if (!parentA || !parentB || parentA.id === parentB.id) return;

  const existingKeys = new Set(Object.keys(save.encyclopedia));
  const parentNames = [
    getSpeciesEntry(parentA.speciesKey)?.speciesName || getPetLabel(parentA),
    getSpeciesEntry(parentB.speciesKey)?.speciesName || getPetLabel(parentB),
  ];

  // 즉석 유전자 합성으로 세상에 없던 새 펫 DNA 생성! (부모 유대감·등급에 따라 전설 확률 UP!)
  const odds = estimateBreedOdds(parentA, parentB);
  const childDna = breedDNA(parentA.dna, parentB.dna, parentNames, existingKeys, odds.luckBoost);

  runtime.breeding = {
    parentA,
    parentB,
    progress: 0,
    previewDna: childDna,
    childDna,
  };

  el.btnStartBreed.disabled = true;
  el.breedProgressBox.classList.remove("hidden");
  addLog(`🧬 ${getPetLabel(parentA)}와(과) ${getPetLabel(parentB)}의 교배를 시작했어요! 새 픽셀 펫을 즉석에서 만드는 중...`);

  let step = 0;
  const totalSteps = 30; // 약 4.5초 연출
  const timer = setInterval(() => {
    step += 1;
    const prog = Math.min(1, step / totalSteps);
    runtime.breeding.progress = prog;
    el.breedProgressBar.style.width = `${Math.round(prog * 100)}%`;

    if (step % 3 === 0) sound.playBreedTick(step);

    if (prog < 0.35) {
      el.breedStageText.textContent = "🧬 부모 2마리의 픽셀 유전자 분석 중...";
    } else if (prog < 0.7) {
      el.breedStageText.textContent = "✨ 유전자 합성 & 돌연변이 조합 중...";
    } else if (prog < 1) {
      el.breedStageText.textContent = "🎨 새 펫의 아기 → 어린이 → 어른 3단계 픽셀 생성 중!";
    }

    if (step >= totalSteps) {
      clearInterval(timer);
      const newEgg = createEggEntity(childDna, "breed");
      save.pets.push(newEgg);
      save.activePetId = newEgg.id;
      closeSubMenu();
      runtime.breeding = null;
      runtime.breedSelectedA = null;
      runtime.breedSelectedB = null;
      el.breedProgressBox.classList.add("hidden");
      sound.playHatch();
      triggerFx("evolve", "교배 비밀 알 탄생!", 2200);
      addLog(`🥚 교배 성공! 두 부모의 유전자가 섞인 새로운 비밀 알이 태어났어요!`);
      writeSave(save);
      switchTab("care");
      renderAll();
    }
  }, 150);
}

// 탭 전환
function switchTab(tabName) {
  runtime.activeTab = tabName;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
  if (tabName === "shop") renderShopTab();
  if (tabName === "box") renderBoxTab();
  if (tabName === "breed") renderBreedTab();
  if (tabName === "dex") renderDexTab();
}

// 🛒 포켓 상점 렌더링 & 구매
function renderShopTab() {
  el.shopCoinLabel.textContent = String(save.coins || 0);

  // 1) 밥 · 간식 코너
  el.shopFoodList.innerHTML = "";
  FOOD_MENU.forEach((item) => {
    const count = save.foodBag[item.id] || 0;
    const card = document.createElement("div");
    card.className = "shop-card";
    const canBuy = (save.coins || 0) >= item.price;
    card.innerHTML = `
      <div>
        <div class="shop-card-top">
          <span class="shop-card-icon">${item.icon}</span>
          <span class="shop-own-badge">보유 ${count}개</span>
        </div>
        <div class="shop-card-title">${item.name}</div>
        <div class="shop-card-desc">${item.desc}</div>
      </div>
    `;
    const btn = document.createElement("button");
    btn.className = "shop-buy-btn";
    btn.disabled = !canBuy;
    btn.textContent = canBuy ? `🪙 ${item.price} 코인 사기` : `코인 부족 (${item.price} 코인)`;
    btn.addEventListener("click", () => {
      if (!spendCoins(item.price)) return;
      save.foodBag[item.id] = (save.foodBag[item.id] || 0) + 1;
      sound.playBuy();
      addLog(`🛒 상점에서 ${item.icon} ${item.name} 1개를 샀어요! (보유 ${save.foodBag[item.id]}개)`);
      writeSave(save);
      renderAll();
      renderShopTab();
    });
    card.appendChild(btn);
    el.shopFoodList.appendChild(card);
  });

  // 2) 액세서리 코너
  el.shopAccessoryList.innerHTML = "";
  ACCESSORY_MENU.filter((a) => a.price > 0).forEach((acc) => {
    const owned = save.ownedAccessories.includes(acc.id);
    const canBuy = !owned && (save.coins || 0) >= acc.price;
    const card = document.createElement("div");
    card.className = "shop-card";
    card.innerHTML = `
      <div>
        <div class="shop-card-top">
          <span class="shop-card-icon">${acc.icon}</span>
          <span class="shop-own-badge">${owned ? "보유 중!" : "미보유"}</span>
        </div>
        <div class="shop-card-title">${acc.name}</div>
        <div class="shop-card-desc">${acc.desc}</div>
      </div>
    `;
    const btn = document.createElement("button");
    btn.className = "shop-buy-btn";
    btn.disabled = owned || !canBuy;
    btn.textContent = owned ? "✅ 이미 샀어요" : canBuy ? `🪙 ${acc.price} 코인 사기` : `코인 부족 (${acc.price} 코인)`;
    btn.addEventListener("click", () => {
      if (owned || !spendCoins(acc.price)) return;
      save.ownedAccessories.push(acc.id);
      sound.playBuy();
      addLog(`🎀 상점에서 '${acc.name}' 액세서리를 샀어요! 돌보기 → 꾸며주기에서 씌워 주세요!`);
      writeSave(save);
      renderAll();
      renderShopTab();
    });
    card.appendChild(btn);
    el.shopAccessoryList.appendChild(card);
  });

  // 3) 특별 아이템 코너
  el.shopSpecialList.innerHTML = "";
  SPECIAL_SHOP_ITEMS.forEach((spItem) => {
    const canBuy = (save.coins || 0) >= spItem.price;
    const badgeText = spItem.id === "vitamin" ? `보유 ${save.vitaminCount || 0}개` : "즉시 지급";
    const card = document.createElement("div");
    card.className = "shop-card";
    card.innerHTML = `
      <div>
        <div class="shop-card-top">
          <span class="shop-card-icon">${spItem.icon}</span>
          <span class="shop-own-badge">${badgeText}</span>
        </div>
        <div class="shop-card-title">${spItem.name}</div>
        <div class="shop-card-desc">${spItem.desc}</div>
      </div>
    `;
    const btn = document.createElement("button");
    btn.className = "shop-buy-btn";
    btn.disabled = !canBuy;
    btn.textContent = canBuy ? `🪙 ${spItem.price} 코인 사기` : `코인 부족 (${spItem.price} 코인)`;
    btn.addEventListener("click", () => {
      if (!spendCoins(spItem.price)) return;
      if (spItem.id === "vitamin") {
        save.vitaminCount = (save.vitaminCount || 0) + 1;
        sound.playBuy();
        addLog(`💊 상점에서 반짝 비타민을 샀어요! 치료해 주기 버튼을 누르면 바로 먹일 수 있어요.`);
      } else if (spItem.id === "extra_egg") {
        const existingKeys = new Set(save.pets.map((p) => p.speciesKey));
        const luckyDna = generateRandomDNA(existingKeys, 0.35);
        const newEgg = createEggEntity(luckyDna, "shop");
        save.pets.push(newEgg);
        if (!save.activePetId) save.activePetId = newEgg.id;
        sound.playHatch();
        addLog(`🥚 상점에서 '행운의 비밀 알'을 샀어요! 보관함에서 바로 불러와 키울 수 있어요!`);
      }
      writeSave(save);
      renderAll();
      renderShopTab();
    });
    card.appendChild(btn);
    el.shopSpecialList.appendChild(card);
  });
}

// UI 전체 렌더링
function renderLogs() {
  el.activityLog.innerHTML = save.logs.map((line) => `<li>${line}</li>`).join("");
}

function renderBoxTab() {
  el.petBoxList.innerHTML = "";
  if (save.pets.length === 0) {
    el.petBoxList.innerHTML = `<p class="helper-text">아직 키우는 알이나 펫이 없어요.</p>`;
    return;
  }

  save.pets.forEach((pet) => {
    const rMeta = pet.stage === "egg" ? null : getRarityMeta(pet.dna);
    const card = document.createElement("button");
    card.className = `pet-card ${pet.id === save.activePetId ? "active-card" : ""} ${
      rMeta ? `card-rarity-${rMeta.id}` : ""
    }`;
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    renderPreviewToCanvas(cv, pet);

    const sp = getSpeciesEntry(pet.speciesKey);
    const title = document.createElement("strong");
    title.textContent = getPetLabel(pet);

    const badge = document.createElement("span");
    if (rMeta) {
      badge.className = `rarity-pill rarity-${rMeta.id}`;
      badge.textContent = rMeta.badge;
    }

    const sub = document.createElement("small");
    sub.textContent =
      pet.stage === "egg"
        ? `비밀 알 · 부화 ${pet.growth}%`
        : `${getStageKorean(pet.stage)} · 유대감 ${pet.bond}%${sp ? ` · ${sp.speciesName}` : ""}`;

    if (rMeta) card.append(cv, title, badge, sub);
    else card.append(cv, title, sub);
    card.addEventListener("click", () => {
      if (runtime.minigame?.active) finishStarMinigame();
      save.activePetId = pet.id;
      closeSubMenu();
      sound.playClick();
      writeSave(save);
      switchTab("care");
      renderAll();
    });
    el.petBoxList.appendChild(card);
  });
}

function renderBreedTab() {
  const adults = save.pets.filter((p) => p.stage === "adult");
  const parentA = adults.find((p) => p.id === runtime.breedSelectedA) || null;
  const parentB = adults.find((p) => p.id === runtime.breedSelectedB) || null;
  if (!parentA) runtime.breedSelectedA = null;
  if (!parentB) runtime.breedSelectedB = null;

  const renderSlot = (container, pet, placeholder) => {
    container.innerHTML = "";
    if (!pet) {
      container.textContent = placeholder;
      return;
    }
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    renderPreviewToCanvas(cv, pet);
    const name = document.createElement("strong");
    name.textContent = getPetLabel(pet);
    container.append(cv, name);
  };

  renderSlot(el.breedSlotABody, parentA, "어른 펫을 골라 주세요");
  renderSlot(el.breedSlotBBody, parentB, "어른 펫을 골라 주세요");

  el.btnStartBreed.disabled = !(parentA && parentB && !runtime.breeding);
  if (adults.length < 2) {
    el.breedHint.className = "helper-text";
    el.breedHint.textContent = `현재 어른 펫 ${adults.length}마리! 1마리를 어른으로 다 키우면 랜덤 비밀 알 1개를 선물 받아요.`;
  } else if (!parentA || !parentB) {
    el.breedHint.className = "helper-text";
    el.breedHint.textContent = "아래에서 교배할 어른 펫 2마리를 골라 주세요! (유대감이 높을수록 전설 확률 UP!)";
  } else {
    const odds = estimateBreedOdds(parentA, parentB);
    el.breedHint.className = "breed-odds-box";
    el.breedHint.textContent = `✨ 유대감 보너스 적용! 희귀 이상 약 ${odds.rarePlus}% · 👑 전설 탄생 약 ${odds.legendary}%`;
  }

  el.adultCandidates.innerHTML = "";
  if (adults.length === 0) {
    el.adultCandidates.innerHTML = `<p class="helper-text">아직 어른까지 다 자란 펫이 없어요. 먼저 알을 부화시켜 어른으로 키워 보세요!</p>`;
    return;
  }

  adults.forEach((pet) => {
    const isSel = pet.id === runtime.breedSelectedA || pet.id === runtime.breedSelectedB;
    const card = document.createElement("button");
    card.className = `pet-card ${isSel ? "selected-breed" : ""}`;
    const cv = document.createElement("canvas");
    cv.width = 64;
    cv.height = 64;
    renderPreviewToCanvas(cv, pet);
    const title = document.createElement("strong");
    title.textContent = getPetLabel(pet);
    const sub = document.createElement("small");
    sub.textContent = isSel ? "✅ 선택됨" : `유대감 ${pet.bond}% · 클릭해 선택`;
    card.append(cv, title, sub);
    card.addEventListener("click", () => toggleBreedCandidate(pet.id));
    el.adultCandidates.appendChild(card);
  });
}

function renderDexTab() {
  const entries = Object.values(save.encyclopedia);
  el.dexCountBadge.textContent = `발견 ${entries.length}종`;
  el.dexEmptyState.classList.toggle("hidden", entries.length > 0);
  el.dexList.innerHTML = "";

  entries.forEach((entry) => {
    const rMeta = getRarityMeta(entry.dna);
    const card = document.createElement("button");
    card.className = `dex-card card-rarity-${rMeta.id}`;

    // 가장 높은 해금 단계 모습 보여주기
    const bestStage = entry.unlockedStages.adult
      ? "adult"
      : entry.unlockedStages.child
      ? "child"
      : "baby";

    const cv = document.createElement("canvas");
    cv.width = 72;
    cv.height = 72;
    renderPreviewToCanvas(cv, { dna: entry.dna }, bestStage);

    const rarityBadge = document.createElement("span");
    rarityBadge.className = `rarity-pill rarity-${rMeta.id}`;
    rarityBadge.textContent = rMeta.badge;

    const name = document.createElement("strong");
    name.textContent = entry.speciesName;

    const founder = document.createElement("span");
    founder.className = "dex-founder";
    founder.textContent = `최초 발견: ${entry.founderNick}`;

    const stageSummary = document.createElement("span");
    stageSummary.className = "dex-stages-dots";
    stageSummary.textContent = [
      entry.unlockedStages.baby ? "아기✓" : "아기·",
      entry.unlockedStages.child ? "어린이✓" : "어린이·",
      entry.unlockedStages.adult ? "어른✓" : "어른·",
    ].join(" ");

    card.append(cv, rarityBadge, name, founder, stageSummary);
    card.addEventListener("click", () => openDexDetailModal(entry));
    el.dexList.appendChild(card);
  });
}

function openDexDetailModal(entry) {
  sound.playClick();
  const rMeta = getRarityMeta(entry.dna);
  el.dexDetailBadge.textContent = `${rMeta.badge} · 최초 발견자: ${entry.founderNick} (${entry.discoveredAt})`;
  el.dexDetailName.textContent = entry.speciesName;
  el.dexDetailMeta.textContent = "이 종족의 1단계(아기) → 2단계(어린이) → 3단계(어른) 도트 모습이에요!";

  renderPreviewToCanvas(el.dexStageBaby, { dna: entry.dna }, "baby");
  renderPreviewToCanvas(el.dexStageChild, { dna: entry.dna }, "child");
  renderPreviewToCanvas(el.dexStageAdult, { dna: entry.dna }, "adult");

  const traits = describeDnaTraits(entry.dna);
  el.dexDetailTraits.innerHTML =
    `<span class="rarity-pill rarity-${rMeta.id}">${rMeta.badge}</span>` +
    traits.map((t) => `<span class="trait-chip">${t}</span>`).join("");

  if (entry.dna.parentSpeciesNames && entry.dna.parentSpeciesNames.length === 2) {
    el.dexDetailParents.textContent = `🧬 교배 부모: ${entry.dna.parentSpeciesNames[0]} × ${entry.dna.parentSpeciesNames[1]}`;
  } else {
    el.dexDetailParents.textContent = "🥚 신비한 비밀 알에서 처음 발견된 1세대 종족이에요.";
  }

  el.dexDetailModal.classList.remove("hidden");
}

function renderAll() {
  // 상단 컨트롤
  el.playerNickLabel.textContent = save.playerNick;
  el.coinCountLabel.textContent = String(save.coins || 0);
  if (el.shopCoinLabel) el.shopCoinLabel.textContent = String(save.coins || 0);
  el.btnSoundToggle.textContent = sound.enabled ? "🔊 소리 켜짐" : "🔇 소리 꺼짐";
  el.handheldShell.className = `handheld-shell ${save.shellTheme || "theme-mint"}`;

  // 배지 숫자
  el.badgeBox.textContent = String(save.pets.length);
  const dexCount = Object.keys(save.encyclopedia).length;
  el.badgeDex.textContent = String(dexCount);
  const adultCount = save.pets.filter((p) => p.stage === "adult").length;
  el.badgeBreed.classList.toggle("hidden", adultCount < 2);

  const pet = getActivePet();

  if (!pet) {
    el.starterEggView.classList.remove("hidden");
    el.eggCareView.classList.add("hidden");
    el.petCareView.classList.add("hidden");
    el.statusPanel.classList.add("hidden");
    el.lcdStatusName.textContent = "비밀 알을 골라 주세요!";
    el.lcdStageBadge.textContent = "시작";
    el.ledIndicator.classList.remove("alert");
  } else if (pet.stage === "egg") {
    el.starterEggView.classList.add("hidden");
    el.eggCareView.classList.remove("hidden");
    el.petCareView.classList.add("hidden");
    el.statusPanel.classList.remove("hidden");
    el.btnRenamePet.classList.add("hidden");

    el.lcdStatusName.textContent = "신비한 비밀 알 (?)";
    el.lcdStageBadge.textContent = "비밀 알";
    el.petDisplayName.textContent = "비밀 알 (?)";
    el.petSpeciesTag.textContent = "부화 전 미확인";
    el.labelGrowth.textContent = "🥚 부화 진행도";

    el.valBond.textContent = `${pet.bond}%`;
    el.barBond.style.width = `${pet.bond}%`;
    el.valGrowth.textContent = `${pet.growth}%`;
    el.barGrowth.style.width = `${pet.growth}%`;

    document.querySelectorAll(".pet-only-meter").forEach((m) => m.classList.add("hidden"));
    el.petAlerts.innerHTML = "";
    el.ledIndicator.classList.remove("alert");
  } else {
    el.starterEggView.classList.add("hidden");
    el.eggCareView.classList.add("hidden");
    el.petCareView.classList.remove("hidden");
    el.statusPanel.classList.remove("hidden");
    el.btnRenamePet.classList.remove("hidden");

    const sp = getSpeciesEntry(pet.speciesKey);
    const rMeta = getRarityMeta(pet.dna);
    const name = getPetLabel(pet);
    el.lcdStatusName.textContent = name;
    el.lcdStageBadge.textContent = `${getStageKorean(pet.stage)} · ${rMeta.badge}`;
    el.petDisplayName.textContent = name;
    el.petSpeciesTag.textContent = sp ? `${rMeta.badge} · ${sp.speciesName}` : rMeta.badge;
    el.labelGrowth.textContent = pet.stage === "adult" ? "👑 어른 완성!" : "✨ 성장도";

    el.valBond.textContent = `${pet.bond}%`;
    el.barBond.style.width = `${pet.bond}%`;
    el.valGrowth.textContent = `${pet.growth}%`;
    el.barGrowth.style.width = `${pet.growth}%`;
    el.valHunger.textContent = `${pet.hunger}%`;
    el.barHunger.style.width = `${pet.hunger}%`;
    el.valHappy.textContent = `${pet.happy}%`;
    el.barHappy.style.width = `${pet.happy}%`;
    el.valEnergy.textContent = `${pet.energy}%`;
    el.barEnergy.style.width = `${pet.energy}%`;
    el.valClean.textContent = `${pet.clean}%`;
    el.barClean.style.width = `${pet.clean}%`;

    document.querySelectorAll(".pet-only-meter").forEach((m) => m.classList.remove("hidden"));
    el.sleepBtnLabel.textContent = pet.sleeping ? "불 켜고 깨우기" : "불 끄고 재우기";

    const alerts = [];
    if (pet.sick) alerts.push("🤒 감기에 걸렸어요! 치료해 주세요");
    if (pet.poops > 0) alerts.push(`💩 바닥에 응가 ${pet.poops}개! 청소해 주세요`);
    if (pet.hunger < 35) alerts.push("🍙 배고파요! 밥을 주세요");
    if (pet.energy < 25) alerts.push("🌙 졸려요! 재워 주세요");
    el.petAlerts.innerHTML = alerts.map((a) => `<span class="alert-pill">${a}</span>`).join("");
    el.ledIndicator.classList.toggle("alert", alerts.length > 0);
  }

  renderLogs();
  if (runtime.activeTab === "shop") renderShopTab();
  if (runtime.activeTab === "box") renderBoxTab();
  if (runtime.activeTab === "breed") renderBreedTab();
  if (runtime.activeTab === "dex") renderDexTab();
}

// 메인 애니메이션 & 게임 루프
function startLoops() {
  // 1) 픽셀 LCD 렌더링 (약 20fps 부드러운 레트로 감성)
  let lastTime = performance.now();
  function frameLoop(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    // 미니게임 물리 업데이트
    if (runtime.minigame?.active) {
      const mg = runtime.minigame;
      mg.timeLeft -= dt;
      if (mg.moveDir !== 0) {
        mg.playerX = clamp(mg.playerX + mg.moveDir * 105 * dt, 24, 136);
        mg.facingLeft = mg.moveDir < 0;
      }
      mg.spawnCooldown -= dt;
      if (mg.spawnCooldown <= 0) {
        mg.spawnCooldown = 0.55;
        mg.stars.push({
          x: 16 + Math.random() * 124,
          y: 16,
          vy: 42 + Math.random() * 24,
        });
      }
      for (let i = mg.stars.length - 1; i >= 0; i--) {
        const s = mg.stars[i];
        s.y += s.vy * dt;
        if (s.y >= 62 && s.y <= 92 && Math.abs(s.x - mg.playerX) <= 18) {
          mg.score += 1;
          sound.playCatchStar();
          mg.stars.splice(i, 1);
        } else if (s.y > 102) {
          mg.stars.splice(i, 1);
        }
      }
      if (mg.timeLeft <= 0) {
        finishStarMinigame();
      }
    }

    const activePet = getActivePet();
    const mode = runtime.breeding
      ? "breeding"
      : runtime.minigame?.active
      ? "minigame"
      : !activePet
      ? "starter"
      : "care";

    renderLcdScreen(el.lcdCanvas, {
      mode,
      tick: runtime.tick,
      activePet,
      petX: runtime.petX,
      petFlipX: runtime.petFlipX,
      fx: runtime.fx,
      coinPop: runtime.coinPop,
      bubbleText: runtime.bubbleText,
      bubbleUntil: runtime.bubbleUntil,
      minigame: runtime.minigame,
      breedingAnim: runtime.breeding,
    });

    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);

  // 2) 도트 애니메이션 틱 & 펫 산책 (0.45초마다)
  setInterval(() => {
    runtime.tick += 1;
    const pet = getActivePet();
    if (pet && pet.stage !== "egg" && !pet.sleeping && !runtime.minigame?.active && !runtime.breeding) {
      if (runtime.tick % 2 === 0) {
        const nextX = runtime.petX + runtime.petDir * 5;
        if (nextX < 44 || nextX > 116) {
          runtime.petDir *= -1;
        } else {
          runtime.petX = nextX;
        }
        runtime.petFlipX = runtime.petDir < 0;
      }
    }
  }, 450);

  // 3) 부드러운 다마고치 생활 리듬 (수면 회복 2초 / 생활 변화 16초)
  setInterval(() => {
    const pet = getActivePet();
    if (!pet || pet.stage === "egg" || !pet.sleeping) return;
    if (pet.energy < 100) {
      pet.energy = clamp(pet.energy + 8);
      renderAll();
      writeSave(save);
    }
  }, 2000);

  setInterval(() => {
    const pet = getActivePet();
    if (!pet || pet.stage === "egg" || runtime.minigame?.active || runtime.breeding) return;
    if (pet.sleeping) {
      pet.hunger = clamp(pet.hunger - 1);
    } else {
      pet.hunger = clamp(pet.hunger - 3);
      pet.happy = clamp(pet.happy - 2);
      pet.energy = clamp(pet.energy - 2);
      pet.clean = clamp(pet.clean - 3);
      if (pet.clean < 70 && pet.poops < 3 && Math.random() < 0.35) {
        pet.poops += 1;
        addLog(`💩 어머나! ${getPetLabel(pet)}이(가) 바닥에 응가를 했어요. 씻겨 주세요!`);
      }
      if ((pet.clean < 25 || pet.hunger < 15) && !pet.sick && Math.random() < 0.35) {
        pet.sick = true;
        addLog(`🤒 ${getPetLabel(pet)}이(가) 살짝 감기에 걸렸어요! 치료해 주세요!`);
      }
      // 펫이 산책하다가 가끔 반짝이는 코인을 주워 와요!
      if (pet.happy >= 55 && Math.random() < 0.4) {
        const found = pet.stage === "adult" ? 5 : 3;
        earnCoins(found, true);
        triggerFx("happy", `반짝 코인 +${found}!`, 1200);
        addLog(`🪙 ${getPetLabel(pet)}이(가) 방에서 놀다가 반짝이는 코인 ${found}개를 주워 왔어요!`);
      }
    }
    writeSave(save);
    renderAll();
  }, 16000);
}

// 이벤트 연결
function bindEvents() {
  // 시작 비밀 알 3개 선택
  document.querySelectorAll("[data-egg-pick]").forEach((btn) => {
    btn.addEventListener("click", () => pickStarterEgg(Number(btn.dataset.eggPick)));
  });

  // 알 돌보기 버튼
  document.querySelectorAll("[data-egg-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleEggAction(btn.dataset.eggAction));
  });

  // 펫 직접 돌보기 버튼
  document.querySelectorAll("[data-care-direct]").forEach((btn) => {
    btn.addEventListener("click", () => handleDirectCare(btn.dataset.careDirect));
  });

  // 펫 서브 메뉴 버튼
  document.querySelectorAll("[data-care-menu]").forEach((btn) => {
    btn.addEventListener("click", () => openSubMenu(btn.dataset.careMenu));
  });

  el.btnCloseSubPanel.addEventListener("click", closeSubMenu);
  el.btnStopMinigame.addEventListener("click", finishStarMinigame);

  // LCD 화면 직접 클릭 → 쓰다듬기 (또는 미니게임 좌우 이동)
  el.lcdCanvas.addEventListener("click", (e) => {
    const pet = getActivePet();
    if (!pet) return;
    if (runtime.minigame?.active) {
      const rect = el.lcdCanvas.getBoundingClientRect();
      const clickX = ((e.clientX - rect.left) / rect.width) * 160;
      runtime.minigame.playerX = clamp(clickX, 24, 136);
      return;
    }
    if (pet.stage === "egg") handleEggAction("pet");
    else handleDirectCare("pet");
  });

  // 게임기 물리 버튼 A / B / C
  const holdMove = (dir) => {
    if (runtime.minigame?.active) runtime.minigame.moveDir = dir;
  };
  el.hwBtnA.addEventListener("mousedown", () => holdMove(-1));
  el.hwBtnA.addEventListener("mouseup", () => holdMove(0));
  el.hwBtnA.addEventListener("mouseleave", () => holdMove(0));
  el.hwBtnA.addEventListener("touchstart", () => holdMove(-1), { passive: true });
  el.hwBtnA.addEventListener("touchend", () => holdMove(0));
  el.hwBtnA.addEventListener("click", () => {
    if (runtime.minigame?.active) {
      runtime.minigame.playerX = clamp(runtime.minigame.playerX - 16, 24, 136);
      runtime.minigame.facingLeft = true;
      return;
    }
    const order = ["care", "shop", "box", "breed", "dex"];
    const next = order[(order.indexOf(runtime.activeTab) + order.length - 1) % order.length];
    sound.playClick();
    switchTab(next);
  });

  el.hwBtnB.addEventListener("click", () => {
    const pet = getActivePet();
    if (!pet) {
      pickStarterEgg(1);
      return;
    }
    if (pet.stage === "egg") handleEggAction("pet");
    else handleDirectCare("pet");
  });

  el.hwBtnC.addEventListener("mousedown", () => holdMove(1));
  el.hwBtnC.addEventListener("mouseup", () => holdMove(0));
  el.hwBtnC.addEventListener("mouseleave", () => holdMove(0));
  el.hwBtnC.addEventListener("touchstart", () => holdMove(1), { passive: true });
  el.hwBtnC.addEventListener("touchend", () => holdMove(0));
  el.hwBtnC.addEventListener("click", () => {
    if (runtime.minigame?.active) {
      runtime.minigame.playerX = clamp(runtime.minigame.playerX + 16, 24, 136);
      runtime.minigame.facingLeft = false;
      return;
    }
    if (runtime.subMenu) {
      closeSubMenu();
      sound.playClick();
      return;
    }
    const order = ["care", "shop", "box", "breed", "dex"];
    const next = order[(order.indexOf(runtime.activeTab) + 1) % order.length];
    sound.playClick();
    switchTab(next);
  });

  // 키보드 화살표 (별 받기 미니게임용)
  window.addEventListener("keydown", (e) => {
    if (!runtime.minigame?.active) return;
    if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
      runtime.minigame.moveDir = -1;
    } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
      runtime.minigame.moveDir = 1;
    }
  });
  window.addEventListener("keyup", (e) => {
    if (!runtime.minigame?.active) return;
    if (["ArrowLeft", "ArrowRight", "a", "A", "d", "D"].includes(e.key)) {
      runtime.minigame.moveDir = 0;
    }
  });

  // 메인 탭 버튼
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      sound.playClick();
      switchTab(btn.dataset.tab);
    });
  });

  // 상단 버튼: 본체색, 소리, 별명
  el.btnShellTheme.addEventListener("click", () => {
    const idx = SHELL_THEMES.findIndex((t) => t.id === save.shellTheme);
    const next = SHELL_THEMES[(idx + 1) % SHELL_THEMES.length];
    save.shellTheme = next.id;
    sound.playClick();
    writeSave(save);
    renderAll();
  });

  el.btnSoundToggle.addEventListener("click", () => {
    sound.enabled = !sound.enabled;
    save.soundEnabled = sound.enabled;
    if (sound.enabled) sound.playClick();
    writeSave(save);
    renderAll();
  });

  el.btnPlayerNick.addEventListener("click", () => {
    sound.playClick();
    el.inputPlayerNick.value = save.playerNick;
    el.nickModal.classList.remove("hidden");
    setTimeout(() => el.inputPlayerNick.focus(), 50);
  });

  el.btnSavePlayerNick.addEventListener("click", () => {
    const val = el.inputPlayerNick.value.trim();
    if (val) {
      save.playerNick = val.slice(0, 12);
      addLog(`👤 발견자 별명이 '${save.playerNick}'(으)로 바뀌었어요!`);
      writeSave(save);
      renderAll();
    }
    el.nickModal.classList.add("hidden");
  });

  el.btnCancelPlayerNick.addEventListener("click", () => {
    el.nickModal.classList.add("hidden");
  });

  // 애칭 바꾸기
  el.btnRenamePet.addEventListener("click", () => {
    const pet = getActivePet();
    if (!pet || pet.stage === "egg") return;
    const nextName = window.prompt("이 펫의 새 애칭을 적어 주세요! (최대 14글자)", getPetLabel(pet));
    if (nextName && nextName.trim()) {
      pet.nickname = nextName.trim().slice(0, 14);
      sound.playHappy();
      addLog(`✏️ 펫의 애칭을 '${pet.nickname}'(으)로 바꿨어요!`);
      writeSave(save);
      renderAll();
    }
  });

  // 최초 발견 모달 확인
  el.btnConfirmDiscover.addEventListener("click", confirmFirstDiscover);
  el.inputSpeciesName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") confirmFirstDiscover();
  });

  // 랜덤 알 선물 모달
  el.btnGoNewEgg.addEventListener("click", () => {
    if (runtime.pendingRewardEggId) {
      save.activePetId = runtime.pendingRewardEggId;
      runtime.pendingRewardEggId = null;
      writeSave(save);
    }
    closeSubMenu();
    el.rewardModal.classList.add("hidden");
    switchTab("care");
    renderAll();
  });

  el.btnStayCurrent.addEventListener("click", () => {
    el.rewardModal.classList.add("hidden");
    renderAll();
  });

  // 교배 시작
  el.btnStartBreed.addEventListener("click", startBreeding);

  // 도감 상세 모달 닫기
  el.btnCloseDexDetail.addEventListener("click", () => {
    el.dexDetailModal.classList.add("hidden");
  });

  // 처음부터 다시 (확인 창 필수!)
  el.btnResetGame.addEventListener("click", () => {
    const ok = window.confirm("정말로 모든 펫과 도감 기록을 지우고 처음부터 다시 시작할까요?");
    if (!ok) return;
    clearSave();
    save = createInitialSave();
    runtime.breedSelectedA = null;
    runtime.breedSelectedB = null;
    runtime.minigame = null;
    runtime.breeding = null;
    closeSubMenu();
    prepareStarterEggs();
    switchTab("care");
    renderAll();
  });
}

// 앱 시작!
prepareStarterEggs();
bindEvents();
renderAll();
startLoops();
})();
