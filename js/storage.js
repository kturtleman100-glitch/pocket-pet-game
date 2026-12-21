// 브라우저 로컬 저장소(localStorage) 자동 저장·불러오기
// 외부 서버나 개인정보 없이 내 컴퓨터 브라우저 안에 안전하게 저장됩니다.

(function () {
const STORAGE_KEY = "pocket_egg_game_v1";

function createInitialSave() {
  return {
    version: 2,
    playerNick: "알탐험가",
    shellTheme: "theme-mint",
    soundEnabled: true,
    coins: 30, // 시작 선물 30 코인! (100% 무료 게임 코인)
    foodBag: {
      riceball: 2, // 처음에 맛보기 주먹밥 2개 선물!
      cake: 0,
      candy: 0,
      juice: 0,
      pudding: 0,
    },
    ownedAccessories: ["none"], // 상점에서 산 액세서리 목록
    vitaminCount: 0,
    activePetId: null,
    pets: [],
    encyclopedia: {}, // 처음에는 완전히 비어 있음!
    logs: ["비밀 알 3개 중 마음에 드는 알을 골라 시작해 보세요! (시작 선물: 🪙 30코인 + 🍙 주먹밥 2개)"],
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw);
    const base = createInitialSave();
    return {
      ...base,
      ...parsed,
      coins: typeof parsed.coins === "number" && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : base.coins,
      foodBag: {
        ...base.foodBag,
        ...(parsed.foodBag && typeof parsed.foodBag === "object" ? parsed.foodBag : {}),
      },
      ownedAccessories: Array.isArray(parsed.ownedAccessories)
        ? Array.from(new Set(["none", ...parsed.ownedAccessories]))
        : base.ownedAccessories,
      vitaminCount: typeof parsed.vitaminCount === "number" ? Math.max(0, Math.floor(parsed.vitaminCount)) : 0,
      pets: Array.isArray(parsed.pets) ? parsed.pets : [],
      encyclopedia: parsed.encyclopedia && typeof parsed.encyclopedia === "object" ? parsed.encyclopedia : {},
      logs: Array.isArray(parsed.logs) && parsed.logs.length > 0 ? parsed.logs : base.logs,
    };
  } catch {
    return createInitialSave();
  }
}

function writeSave(saveData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch {
    // 저장 공간 부족 등은 무시
  }
}

function clearSave() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // 무시
  }
}

window.PocketPet = window.PocketPet || {};
window.PocketPet.storage = {
  createInitialSave,
  loadSave,
  writeSave,
  clearSave,
};
})();
