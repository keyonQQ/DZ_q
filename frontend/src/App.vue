<script setup>
import { computed, reactive, ref, watch } from "vue";

const rankSymbols = [
  "A",
  "K",
  "Q",
  "J",
  "T",
  "9",
  "8",
  "7",
  "6",
  "5",
  "4",
  "3",
  "2",
];
const suitDefinitions = [
  { key: "s", symbol: "♠", label: "黑桃", color: "black" },
  { key: "h", symbol: "♥", label: "红桃", color: "red" },
  { key: "d", symbol: "♦", label: "方块", color: "red" },
  { key: "c", symbol: "♣", label: "梅花", color: "black" },
];

const rankToValue = {
  A: 14,
  K: 13,
  Q: 12,
  J: 11,
  T: 10,
  9: 9,
  8: 8,
  7: 7,
  6: 6,
  5: 5,
  4: 4,
  3: 3,
  2: 2,
};

const handTypeNames = [
  "高牌",
  "一对",
  "两对",
  "三条",
  "顺子",
  "同花",
  "葫芦",
  "四条",
  "同花顺",
];

const slotDefinitions = [
  { id: "hero1", label: "手牌1" },
  { id: "hero2", label: "手牌2" },
  { id: "board1", label: "公共牌1" },
  { id: "board2", label: "公共牌2" },
  { id: "board3", label: "公共牌3" },
  { id: "board4", label: "转牌" },
  { id: "board5", label: "河牌" },
];

const slotMap = Object.fromEntries(
  slotDefinitions.map((item) => [item.id, item.label]),
);

const allCards = suitDefinitions.flatMap((suit) =>
  rankSymbols.map((rank) => ({
    id: `${rank}${suit.key}`,
    rank,
    suit: suit.key,
    suitSymbol: suit.symbol,
    suitColor: suit.color,
    value: rankToValue[rank],
    text: `${rank}${suit.symbol}`,
  })),
);

const allCardMap = Object.fromEntries(allCards.map((card) => [card.id, card]));

const cardsBySlot = reactive({
  hero1: null,
  hero2: null,
  board1: null,
  board2: null,
  board3: null,
  board4: null,
  board5: null,
});

const selectedSlotId = ref("hero1");
const opponentCount = ref(1);
const simulationCount = ref(4000);

const result = reactive({
  winRate: 0,
  tieRate: 0,
  loseRate: 0,
  total: 0,
  calculating: false,
  statusText: "请先选择两张手牌",
  losingTypes: [],
});

let runToken = 0;

const selectedSlotLabel = computed(() => slotMap[selectedSlotId.value]);
const selectedCardsCount = computed(
  () => Object.values(cardsBySlot).filter(Boolean).length,
);
const heroCardIds = computed(() =>
  [cardsBySlot.hero1, cardsBySlot.hero2].filter(Boolean),
);
const boardCardIds = computed(() =>
  [
    cardsBySlot.board1,
    cardsBySlot.board2,
    cardsBySlot.board3,
    cardsBySlot.board4,
    cardsBySlot.board5,
  ].filter(Boolean),
);

const occupiedByCardId = computed(() => {
  const cardToSlot = {};
  slotDefinitions.forEach((slot) => {
    const cardId = cardsBySlot[slot.id];
    if (cardId) {
      cardToSlot[cardId] = slot.id;
    }
  });
  return cardToSlot;
});

const slotSignature = computed(() =>
  slotDefinitions.map((slot) => cardsBySlot[slot.id] ?? "-").join("|"),
);

function cardText(cardId) {
  if (!cardId) {
    return "";
  }
  return allCardMap[cardId].text;
}

function cardSuitColor(cardId) {
  if (!cardId) {
    return "black";
  }
  return allCardMap[cardId].suitColor;
}

function selectSlot(slotId) {
  selectedSlotId.value = slotId;
}

function clearSlot(slotId) {
  cardsBySlot[slotId] = null;
}

function clearSelectedSlot() {
  clearSlot(selectedSlotId.value);
}

function resetAllCards() {
  slotDefinitions.forEach((slot) => {
    cardsBySlot[slot.id] = null;
  });
  selectedSlotId.value = "hero1";
}

function setCardToSelectedSlot(cardId) {
  const targetSlotId = selectedSlotId.value;
  const sourceSlotId = occupiedByCardId.value[cardId];
  const oldCardInTarget = cardsBySlot[targetSlotId];

  if (sourceSlotId === targetSlotId) {
    cardsBySlot[targetSlotId] = null;
    return;
  }

  cardsBySlot[targetSlotId] = cardId;

  if (sourceSlotId && sourceSlotId !== targetSlotId) {
    cardsBySlot[sourceSlotId] = oldCardInTarget || null;
  }

  moveToNextEmptySlot();
}

function moveToNextEmptySlot() {
  const currentIndex = slotDefinitions.findIndex(
    (slot) => slot.id === selectedSlotId.value,
  );
  for (let offset = 1; offset <= slotDefinitions.length; offset += 1) {
    const nextIndex = (currentIndex + offset) % slotDefinitions.length;
    const nextSlotId = slotDefinitions[nextIndex].id;
    if (!cardsBySlot[nextSlotId]) {
      selectedSlotId.value = nextSlotId;
      return;
    }
  }
}

function getAvailableDeck() {
  const used = new Set(Object.values(cardsBySlot).filter(Boolean));
  return allCards.filter((card) => !used.has(card.id));
}

function pickRandomCards(sourceCards, count) {
  const localCards = sourceCards.slice();
  const picked = [];
  for (let drawIndex = 0; drawIndex < count; drawIndex += 1) {
    const randomIndex = Math.floor(Math.random() * localCards.length);
    picked.push(localCards[randomIndex]);
    localCards.splice(randomIndex, 1);
  }
  return picked;
}

function compareScore(leftScore, rightScore) {
  for (
    let scoreIndex = 0;
    scoreIndex < Math.max(leftScore.length, rightScore.length);
    scoreIndex += 1
  ) {
    const leftValue = leftScore[scoreIndex] ?? 0;
    const rightValue = rightScore[scoreIndex] ?? 0;
    if (leftValue > rightValue) {
      return 1;
    }
    if (leftValue < rightValue) {
      return -1;
    }
  }
  return 0;
}

function buildLosingTypes(counter, loseCount, totalCount) {
  if (!loseCount) {
    return [];
  }

  return counter
    .map((count, handType) => ({
      handType,
      name: handTypeNames[handType],
      count,
      loseShare: loseCount ? (count / loseCount) * 100 : 0,
      overallShare: totalCount ? (count / totalCount) * 100 : 0,
    }))
    .filter((item) => item.count > 0)
    .sort((left, right) => right.count - left.count)
    .slice(0, 6);
}

function findStraightHigh(ranks) {
  if (!ranks.length) {
    return null;
  }

  const uniqueRanks = [...new Set(ranks)].sort((left, right) => right - left);
  if (uniqueRanks.includes(14)) {
    uniqueRanks.push(1);
  }

  let consecutive = 1;
  for (let rankIndex = 1; rankIndex < uniqueRanks.length; rankIndex += 1) {
    if (uniqueRanks[rankIndex - 1] - uniqueRanks[rankIndex] === 1) {
      consecutive += 1;
      if (consecutive >= 5) {
        return uniqueRanks[rankIndex - 4];
      }
    } else {
      consecutive = 1;
    }
  }
  return null;
}

function evaluateSevenCards(cards) {
  const ranks = cards
    .map((card) => card.value)
    .sort((left, right) => right - left);
  const rankCount = new Map();
  const suitGroups = { s: [], h: [], d: [], c: [] };

  cards.forEach((card) => {
    rankCount.set(card.value, (rankCount.get(card.value) || 0) + 1);
    suitGroups[card.suit].push(card.value);
  });

  Object.keys(suitGroups).forEach((suit) => {
    suitGroups[suit].sort((left, right) => right - left);
  });

  const flushSuit = Object.keys(suitGroups).find(
    (suit) => suitGroups[suit].length >= 5,
  );
  if (flushSuit) {
    const straightFlushHigh = findStraightHigh(suitGroups[flushSuit]);
    if (straightFlushHigh) {
      return [8, straightFlushHigh];
    }
  }

  const groups = [...rankCount.entries()]
    .map(([rank, count]) => ({ rank: Number(rank), count }))
    .sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }
      return right.rank - left.rank;
    });

  const quad = groups.find((group) => group.count === 4);
  if (quad) {
    const kicker = groups.find((group) => group.rank !== quad.rank).rank;
    return [7, quad.rank, kicker];
  }

  const trips = groups
    .filter((group) => group.count === 3)
    .map((group) => group.rank)
    .sort((a, b) => b - a);
  const pairs = groups
    .filter((group) => group.count === 2)
    .map((group) => group.rank)
    .sort((a, b) => b - a);

  if (trips.length >= 1 && (pairs.length >= 1 || trips.length >= 2)) {
    const fullHouseTrip = trips[0];
    const fullHousePair = pairs[0] || trips[1];
    return [6, fullHouseTrip, fullHousePair];
  }

  if (flushSuit) {
    const topFlushCards = suitGroups[flushSuit].slice(0, 5);
    return [5, ...topFlushCards];
  }

  const straightHigh = findStraightHigh(ranks);
  if (straightHigh) {
    return [4, straightHigh];
  }

  if (trips.length >= 1) {
    const kickers = groups
      .filter((group) => group.rank !== trips[0])
      .map((group) => group.rank)
      .sort((a, b) => b - a)
      .slice(0, 2);
    return [3, trips[0], ...kickers];
  }

  if (pairs.length >= 2) {
    const topPair = pairs[0];
    const secondPair = pairs[1];
    const kicker = groups
      .filter((group) => group.rank !== topPair && group.rank !== secondPair)
      .map((group) => group.rank)
      .sort((a, b) => b - a)[0];
    return [2, topPair, secondPair, kicker];
  }

  if (pairs.length === 1) {
    const pairRank = pairs[0];
    const kickers = groups
      .filter((group) => group.rank !== pairRank)
      .map((group) => group.rank)
      .sort((a, b) => b - a)
      .slice(0, 3);
    return [1, pairRank, ...kickers];
  }

  return [0, ...[...new Set(ranks)].slice(0, 5)];
}

async function calculateWinRate(token) {
  if (heroCardIds.value.length < 2) {
    result.calculating = false;
    result.total = 0;
    result.winRate = 0;
    result.tieRate = 0;
    result.loseRate = 0;
    result.losingTypes = [];
    result.statusText = "请先选择两张手牌";
    return;
  }

  const unknownBoardCount = 5 - boardCardIds.value.length;
  const neededCards = unknownBoardCount + opponentCount.value * 2;
  const availableDeck = getAvailableDeck();

  if (availableDeck.length < neededCards) {
    result.calculating = false;
    result.total = 0;
    result.winRate = 0;
    result.tieRate = 0;
    result.loseRate = 0;
    result.losingTypes = [];
    result.statusText = "已选牌过多，无法为对手和公共牌分配足够牌";
    return;
  }

  result.calculating = true;
  result.statusText = "正在实时计算胜率...";

  const heroCards = heroCardIds.value.map((cardId) => allCardMap[cardId]);
  const fixedBoardCards = boardCardIds.value.map(
    (cardId) => allCardMap[cardId],
  );

  let win = 0;
  let tie = 0;
  let lose = 0;
  let total = 0;
  const loseTypeCounter = new Array(handTypeNames.length).fill(0);

  const chunkSize = 250;
  for (let start = 0; start < simulationCount.value; start += chunkSize) {
    if (token !== runToken) {
      return;
    }

    const end = Math.min(start + chunkSize, simulationCount.value);
    for (
      let iterationIndex = start;
      iterationIndex < end;
      iterationIndex += 1
    ) {
      const randomCards = pickRandomCards(availableDeck, neededCards);

      const simulatedBoard = fixedBoardCards.concat(
        randomCards.slice(0, unknownBoardCount),
      );
      const opponentHoleCards = randomCards.slice(unknownBoardCount);

      const heroScore = evaluateSevenCards(heroCards.concat(simulatedBoard));

      let bestOpponentScore = null;
      for (
        let opponentIndex = 0;
        opponentIndex < opponentCount.value;
        opponentIndex += 1
      ) {
        const firstCard = opponentHoleCards[opponentIndex * 2];
        const secondCard = opponentHoleCards[opponentIndex * 2 + 1];
        const opponentScore = evaluateSevenCards(
          [firstCard, secondCard].concat(simulatedBoard),
        );

        if (
          !bestOpponentScore ||
          compareScore(opponentScore, bestOpponentScore) > 0
        ) {
          bestOpponentScore = opponentScore;
        }
      }

      const compare = compareScore(heroScore, bestOpponentScore);
      if (compare > 0) {
        win += 1;
      } else if (compare === 0) {
        tie += 1;
      } else {
        lose += 1;
        loseTypeCounter[bestOpponentScore[0]] += 1;
      }
      total += 1;
    }

    result.total = total;
    result.winRate = total ? (win / total) * 100 : 0;
    result.tieRate = total ? (tie / total) * 100 : 0;
    result.loseRate = total ? (lose / total) * 100 : 0;
    result.losingTypes = buildLosingTypes(loseTypeCounter, lose, total);

    await new Promise((resolve) => setTimeout(resolve, 0));
  }

  if (token !== runToken) {
    return;
  }

  result.calculating = false;
  result.statusText = `基于 ${total.toLocaleString()} 次模拟`;
}

function scheduleCalculation() {
  runToken += 1;
  const currentToken = runToken;
  calculateWinRate(currentToken);
}

watch([slotSignature, opponentCount, simulationCount], scheduleCalculation, {
  immediate: true,
});
</script>

<template>
  <main class="container">
    <header class="header">
      <h1>德州扑克胜率实时计算</h1>
      <p>选择你的两张手牌和桌面公共牌，系统会实时估算你对随机对手的胜率。</p>
    </header>

    <section class="panel stats-grid">
      <div class="stat-item">
        <span>胜率</span>
        <strong class="win">{{ result.winRate.toFixed(2) }}%</strong>
      </div>
      <div class="stat-item">
        <span>平局</span>
        <strong class="tie">{{ result.tieRate.toFixed(2) }}%</strong>
      </div>
      <div class="stat-item">
        <span>败率</span>
        <strong class="lose">{{ result.loseRate.toFixed(2) }}%</strong>
      </div>
      <div class="stat-item">
        <span>状态</span>
        <strong>{{
          result.calculating ? "计算中..." : result.statusText
        }}</strong>
      </div>
    </section>

    <section class="panel">
      <h2>失败可能牌型（对手最强成牌）</h2>
      <p class="hint compact">
        按当前牌面与对手人数估算；显示你输掉时最常见的对手牌型。
      </p>
      <ul v-if="result.losingTypes.length" class="losing-list">
        <li
          v-for="item in result.losingTypes"
          :key="item.name"
          class="losing-item"
        >
          <span class="name">{{ item.name }}</span>
          <span class="meta">输局占比 {{ item.loseShare.toFixed(2) }}%</span>
          <span class="meta">总局占比 {{ item.overallShare.toFixed(2) }}%</span>
          <span class="count">{{ item.count.toLocaleString() }} 次</span>
        </li>
      </ul>
      <p v-else class="hint compact">暂无数据：请先选择手牌并等待模拟完成。</p>
    </section>

    <section class="panel control-grid">
      <label>
        对手人数
        <select v-model.number="opponentCount">
          <option v-for="count in 8" :key="count" :value="count">
            {{ count }} 人
          </option>
        </select>
      </label>
      <label>
        模拟次数
        <select v-model.number="simulationCount">
          <option :value="1500">1,500 次（快）</option>
          <option :value="4000">4,000 次（推荐）</option>
          <option :value="8000">8,000 次（更稳）</option>
          <option :value="15000">15,000 次（较慢）</option>
        </select>
      </label>
      <div class="inline-actions">
        <button type="button" class="ghost" @click="clearSelectedSlot">
          清空当前卡槽
        </button>
        <button type="button" class="ghost" @click="resetAllCards">
          重置全部牌
        </button>
      </div>
      <p class="hint">
        当前选中：<strong>{{ selectedSlotLabel }}</strong> ｜ 已选
        {{ selectedCardsCount }}/7 张 ｜
        {{ result.total.toLocaleString() }} 次已计算
      </p>
    </section>

    <section class="panel">
      <h2>卡槽选择</h2>
      <div class="slot-grid">
        <button
          v-for="slot in slotDefinitions"
          :key="slot.id"
          type="button"
          class="slot-button"
          :class="{
            active: selectedSlotId === slot.id,
            filled: !!cardsBySlot[slot.id],
            red: cardSuitColor(cardsBySlot[slot.id]) === 'red',
          }"
          @click="selectSlot(slot.id)"
        >
          <small>{{ slot.label }}</small>
          <span>{{
            cardsBySlot[slot.id] ? cardText(cardsBySlot[slot.id]) : "未选择"
          }}</span>
        </button>
      </div>
    </section>

    <section class="panel">
      <h2>快速选牌（先选卡槽，再点牌）</h2>
      <div class="deck-grid">
        <div v-for="suit in suitDefinitions" :key="suit.key" class="deck-row">
          <div class="suit-label" :class="suit.color">
            {{ suit.label }} {{ suit.symbol }}
          </div>
          <div class="rank-row">
            <button
              v-for="rank in rankSymbols"
              :key="`${rank}${suit.key}`"
              type="button"
              class="card-btn"
              :class="{
                used: !!occupiedByCardId[`${rank}${suit.key}`],
                red: suit.color === 'red',
              }"
              @click="setCardToSelectedSlot(`${rank}${suit.key}`)"
            >
              {{ rank }}{{ suit.symbol }}
            </button>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.container {
  max-width: 1040px;
  margin: 24px auto 40px;
  padding: 16px;
  color: #111827;
}

.header h1 {
  margin: 0;
  font-size: 28px;
}

.header p {
  margin-top: 8px;
  color: #1f2937;
}

.panel {
  background: #ffffff;
  border-radius: 12px;
  padding: 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
  margin-top: 14px;
}

.panel h2 {
  margin: 0 0 12px;
  font-size: 18px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.stat-item {
  background: #f8fafc;
  border-radius: 10px;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.stat-item span {
  color: #374151;
  font-size: 13px;
}

.stat-item strong {
  font-size: 20px;
  line-height: 1;
}

.stat-item .win {
  color: #166534;
}

.stat-item .tie {
  color: #92400e;
}

.stat-item .lose {
  color: #991b1b;
}

.control-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(180px, 220px)) 1fr;
  gap: 12px;
  align-items: end;
}

label {
  display: flex;
  flex-direction: column;
  gap: 8px;
  color: #111827;
  font-size: 14px;
}

select {
  height: 38px;
  border: 1px solid #9ca3af;
  border-radius: 8px;
  padding: 0 10px;
  background: #fff;
  color: #111827;
}

.inline-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

button {
  border: 1px solid #9ca3af;
  background: #ffffff;
  color: #111827;
  border-radius: 8px;
  cursor: pointer;
}

button:hover {
  border-color: #2563eb;
  background: #f8fafc;
}

.ghost {
  padding: 9px 12px;
}

.hint {
  grid-column: 1 / -1;
  margin: 0;
  color: #1f2937;
}

.hint.compact {
  margin-top: -4px;
  margin-bottom: 10px;
}

.losing-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.losing-item {
  display: grid;
  grid-template-columns: 120px 1fr 1fr 100px;
  gap: 10px;
  align-items: center;
  border: 1px solid #d1d5db;
  border-radius: 10px;
  padding: 10px 12px;
  background: #f9fafb;
}

.losing-item .name {
  font-weight: 700;
}

.losing-item .meta,
.losing-item .count {
  color: #1f2937;
  font-size: 14px;
}

.slot-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 10px;
}

.slot-button {
  min-height: 72px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
  background: #f8fafc;
}

.slot-button small {
  color: #374151;
  font-size: 12px;
}

.slot-button span {
  font-size: 18px;
  font-weight: 700;
}

.slot-button.active {
  border-color: #2563eb;
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.18);
}

.slot-button.filled {
  background: #f0f9ff;
}

.slot-button.red span {
  color: #dc2626;
}

.deck-grid {
  display: grid;
  gap: 10px;
}

.deck-row {
  display: grid;
  grid-template-columns: 120px 1fr;
  align-items: center;
  gap: 10px;
}

.suit-label {
  font-weight: 700;
}

.suit-label.red {
  color: #dc2626;
}

.rank-row {
  display: grid;
  grid-template-columns: repeat(13, minmax(48px, 1fr));
  gap: 6px;
}

.card-btn {
  height: 38px;
  font-size: 14px;
  font-weight: 700;
}

.card-btn.red {
  color: #dc2626;
}

.card-btn.used {
  background: #e0f2fe;
  border-color: #0284c7;
  color: #0f172a;
}

@media (max-width: 1100px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .slot-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .losing-item {
    grid-template-columns: 110px 1fr 1fr;
  }

  .losing-item .count {
    grid-column: 1 / -1;
  }

  .deck-row {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 760px) {
  .control-grid {
    grid-template-columns: 1fr;
  }

  .inline-actions {
    justify-content: flex-start;
    flex-wrap: wrap;
  }

  .rank-row {
    grid-template-columns: repeat(7, minmax(46px, 1fr));
  }

  .slot-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .losing-item {
    grid-template-columns: 1fr;
    gap: 4px;
  }
}
</style>
