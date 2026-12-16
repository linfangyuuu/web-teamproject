const { randomInt } = require("node:crypto");//載入隨機樹工具
function shuffleArray(array) {

    const shuffled = [...array];//[...array]是 Spread Operator（展開運算子），可以複製一個新的陣列，避免洗牌時改變原始資料的排列順序。
    
    // Fisher-Yates 洗牌演算法
    // shuffled.length式陣列的長度，i從最後一個索引開始，逐步往前迭代到索引1，0不用處理因為最後剩下的不需要再交換一次
    for (let i = shuffled.length - 1; i > 0; i--) {

        const j = randomInt(0, i + 1);//產生一個介於0到i之間的隨機整數，包含0和i，這個隨機整數用來決定要與索引i交換的元素索引j。
        //被抽中的那人和最後一個人交換位置，這樣就完成了一次洗牌的動作
        const temp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = temp;

    }
    return shuffled;

}

//	建立交換配對函式，接收日記陣列
function createPairings(diaries) {
    //diaries.length:交換日記的數量
    if (diaries.length < 2) {
        return [];//如果少於兩篇則不交換
    }
    //建立用來保存使用者 ID 的集合
    const userIds = new Set();
    //建立用來保存日記 ID 的集合
    const diaryIds = new Set();
    //逐一走訪每篇日記
    for (const diary of diaries) {

        const userId = diary.userId.toString();
        const diaryId = diary._id.toString();
        //userIds.has(userId)檢查該作者是否已經出現
        //diaryIds.has(diaryId)檢查該日記是否已經出現
        if (userIds.has(userId) || diaryIds.has(diaryId)) {

            throw new Error("Duplicate user or diary");//拋出錯誤並停止配對

        }
        //沒有重複可以加入集合
        userIds.add(userId);
        diaryIds.add(diaryId);

    }
    //執行隨機排列日記
    const shuffled = shuffleArray(diaries);
    //建立空陣列準備保存隨機排列後的日記陣列
    const pairings = [];
    //實作循環交換
    for (let i = 0; i < shuffled.length; i++) {

        const sender = shuffled[i];
        //使用循環除列，當陣列走到最後一個位置之後回到索引0
        const receiver = shuffled[(i + 1) % shuffled.length];
        //保存配對結果
        pairings.push({
            diaryId: sender._id.toString(),
            receiverId: receiver.userId.toString()
        });

    }
    return pairings;
}

// 匯出共用函式
module.exports = {
    shuffleArray,
    createPairings
};
