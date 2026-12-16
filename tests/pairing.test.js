//載入測試工具
const assert = require("node:assert/strict");
const {
    shuffleArray,
    createPairings
} = require("../utils/pairing");

//建立一個函式，自動產生指定數量的測資
function createTestDiaries(count) {
    const diaries = [];//建立空的日記當測資
    for (let i = 1; i <= count; i++) {
        diaries.push({
            _id: `D${i}`,
            userId: `U${i}`
        });
    }
    return diaries;
}

//撰寫共用合法性驗證函式
function verifyPairings(diaries, pairings) {

    assert.equal(pairings.length, diaries.length);//檢查交換數量
    const ownerMap = new Map();//建立原作者對照表，保存每一篇日記真正的作者。

    const receivers = new Set();

    const sentDiaries = new Set();

    const participants = new Set();

    for (const diary of diaries) {
        //保存每一篇日記真正的作者。
        ownerMap.set(
            diary._id.toString(),
            diary.userId.toString()
        );

        participants.add(diary.userId.toString());

    }

    for (const pairing of pairings) {

        assert.equal(ownerMap.has(pairing.diaryId), true);//確認交換的日記確實存在於原始日記陣列中

        assert.equal(participants.has(pairing.receiverId), true);//確認接收者確實屬於原本符合資格的使用者
        //禁止自己收到自己的日記
        assert.notEqual(
            ownerMap.get(pairing.diaryId),//取得該篇日記的原作者
            pairing.receiverId
        );
        //禁止重複接收者
        assert.equal(receivers.has(pairing.receiverId), false);//檢查接收者是否已出現在集合裡
        //禁止重複交換同一篇日記
        assert.equal(sentDiaries.has(pairing.diaryId), false);

        receivers.add(pairing.receiverId);

        sentDiaries.add(pairing.diaryId);

    }

}


//測試一：洗牌後不能遺失元素
const original = createTestDiaries(5);
const shuffled = shuffleArray(original);
assert.equal(shuffled.length, original.length);//確認兩個值相同
assert.notStrictEqual(shuffled, original);//確認兩個陣列不是同一個陣列物件
const originalIds = original.map(diary => diary._id).sort();//.map()將每個陣列元素轉換成指定的結果
const shuffledIds = shuffled.map(diary => diary._id).sort();//diary => diary._id只取得每篇日記的 ID
assert.deepEqual(originalIds, shuffledIds);//比較兩個陣列內部的元素
// 確認原始陣列排列沒有被修改
assert.deepEqual(original, createTestDiaries(5));
console.log("Shuffle tests passed");


//測試二:0人或1人
assert.deepEqual(createPairings([]), []);
assert.deepEqual(createPairings(createTestDiaries(1)), []);
console.log("Insufficient participant tests passed");


//測試三：兩人互相交換
const twoDiaries = createTestDiaries(2);
const twoPairings = createPairings(twoDiaries);
assert.equal(twoPairings.length, 2);
const firstPairing = twoPairings.find(
    pairing => pairing.diaryId === "D1"
);
const secondPairing = twoPairings.find(
    pairing => pairing.diaryId === "D2"
);
assert.equal(firstPairing.receiverId, "U2");
assert.equal(secondPairing.receiverId, "U1");
console.log("Two participant tests passed");


//測試五：不同人數的交換
const counts = [3, 4, 5, 6, 10, 100, 1000];
for (const count of counts) {
    const diaries = createTestDiaries(count);
    const pairings = createPairings(diaries);
    verifyPairings(diaries, pairings);
    console.log(`${count} participant tests passed`);
}


//測試六：重複執行隨機配對
const repeatedDiaries = createTestDiaries(5);
for (let i = 0; i < 100; i++) {
    const pairings = createPairings(repeatedDiaries);
    verifyPairings(repeatedDiaries, pairings);
}
console.log("100 repeated pairing tests passed");


//測試七：重複使用者及重複日記
const duplicateUsers = [
    { _id: "D1", userId: "U1" },
    { _id: "D2", userId: "U1" }
];

assert.throws(
    () => createPairings(duplicateUsers),
    /Duplicate user or diary/
);

const duplicateDiaries = [
    { _id: "D1", userId: "U1" },
    { _id: "D1", userId: "U2" }
];
//assert.throws()確認某段程式執行時，是否有正確拋出預期的錯誤。
assert.throws(
    () => createPairings(duplicateDiaries),
    /Duplicate user or diary/
);

console.log("Duplicate ID tests passed");

console.log("All pairing tests passed");


//額外測試：使用真正的 ObjectId
const mongoose = require("mongoose");

const objectIdDiaries = [
    {
        _id: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId()
    },
    {
        _id: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId()
    },
    {
        _id: new mongoose.Types.ObjectId(),
        userId: new mongoose.Types.ObjectId()
    }
];

const objectIdPairings = createPairings(objectIdDiaries);

verifyPairings(objectIdDiaries, objectIdPairings);

console.log("ObjectId tests passed");