import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Flex, Separator, Text } from "@chakra-ui/react";
import { mapList } from "./resources/mapList";
import { enemyList } from "./resources/enemyList";

function Battle({ gameSave, setGameSave }) {
  const [report, setReport] = useState([]); // 戰報
  const [cooldown, setCooldown] = useState(0); // 共用冷卻時間（秒）
  const [isBattling, setIsBattling] = useState(false); // 控制戰鬥進行狀態
  const reportAddedRef = useRef(false); // 追蹤戰報是否已添加
  const battleProcessedRef = useRef(false); // 追蹤戰鬥是否已處理

  // 處理冷卻倒數
  useEffect(() => {
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // 組件卸載時清理
  useEffect(() => {
    return () => {
      setReport([]);
      setIsBattling(false);
      battleProcessedRef.current = false;
      reportAddedRef.current = false;
    };
  }, []);

  const battle = useCallback((mapId) => {
    if (isBattling || cooldown > 0) return; // 防止快速點擊或重複處理
    battleProcessedRef.current = true;
    reportAddedRef.current = false; // 重置戰報標記
    setIsBattling(true);
    setReport([]); // 清空戰報

    const { enemies, Mincount, Maxcount, cd } = mapList[mapId];
    const count = Math.floor(Math.random() * (Maxcount - Mincount + 1)) + Mincount;
    let selectedEnemies = generateEnemies(count, enemies);

    console.log(selectedEnemies);

    // 重複名稱檢查
    const nameCount = {};
    selectedEnemies.forEach((enemy, i) => {
      if (nameCount[enemy.name]) {
        nameCount[enemy.name]++;
        selectedEnemies[i].name += nameCount[enemy.name];
      } else {
        nameCount[enemy.name] = 1;
      }
    });

    selectedEnemies.forEach((enemy) => {
      const msg = { m: enemy.name + "出現了!", color: "teal" };
      setReport((prevReport) => [...prevReport, msg]);
    });

    // 戰鬥資料
    const data = {
      friendly: [{ ...gameSave }],
      enemies: [...selectedEnemies],
      round: 1,
      win: false,
      end: false,
      actionOrder: [],
      getexp: 0,
      getmoney: 0,
    };

    // 為雙方添加 HP
    data.friendly.forEach((friendly) => {
      friendly.hp = friendly.maxHp;
    });
    data.enemies.forEach((enemy) => {
      enemy.hp = enemy.maxHp;
    });

    // 戰鬥主迴圈
    while (!data.end) {
      const attacker = data.actionOrder.shift();

      if (attacker === undefined) {
        data.actionOrder = setActionOrder(data);
        let msg = { m: "本回合行動序: ", color: "teal" };
        data.actionOrder.forEach((character, index) => {
          msg.m += character.name;
          if (index < data.actionOrder.length - 1) {
            msg.m += ">";
          }
        });
        setReport((prevReport) => [...prevReport, msg]);
      } else {
        const isFriendly = data.friendly.includes(attacker);
        const defenderArray = isFriendly ? data.enemies : data.friendly;
        const defender = defenderArray[Math.floor(Math.random() * defenderArray.length)];
        const damage = Math.floor(Math.random() * (attacker.atk + 1));
        defender.hp -= damage;
        const msg = {
          m: `${attacker.name} 攻擊，對 ${defender.name} 造成了 ${damage} 點傷害`,
          color: "gray",
        };
        setReport((prevReport) => [...prevReport, msg]);
      }

      data.round++;
      deathCheck(data);
      endOfTheBattle(data);
    }
    setCooldown(cd);
    setIsBattling(false);
  }, [isBattling, cooldown, gameSave]);

  // 戰鬥結束檢測
  const endOfTheBattle = useCallback((data) => {
    if (reportAddedRef.current) return; // 防止重複添加戰報

    if (data.friendly.length <= 0) {
      // 失敗
      const reportMessages = [
        { m: `你的眼前一黑`, color: "gray" },
        { m: `獲得了 ${data.getexp} 點經驗值`, color: "lightgray" },
      ];

      setGameSave((prevSave) => {
        let newExp = (prevSave.exp || 0) + data.getexp;
        let newLv = prevSave.lv;
        let newSkillPoint = prevSave.skillPoint;
        let newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;

        // 檢查升級
        while (newExp >= newNextexp) {
          newLv += 1;
          newSkillPoint += 10;
          newExp -= newNextexp;
          newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;
          reportMessages.push({ m: `你升到了 ${newLv} 級`, color: "lightgray" });
        }

        if (!reportAddedRef.current) {
          reportAddedRef.current = true;
          setReport((prevReport) => [...prevReport, ...reportMessages]);
        }

        return {
          ...prevSave,
          exp: newExp,
          lv: newLv,
          skillPoint: newSkillPoint,
          nextexp: newNextexp,
          totalLose: prevSave.totalLose + 1,
        };
      });

      data.win = false;
      data.end = true;
      return;
    }

    if (data.enemies.length <= 0) {
      // 勝利
      const reportMessages = [
        { m: `你贏了`, color: "lightblue" },
        { m: `獲得了 ${data.getexp} 點經驗值，${data.getmoney} 塊錢`, color: "lightgray" },
      ];

      setGameSave((prevSave) => {
        let newExp = (prevSave.exp || 0) + data.getexp;
        let newMoney = (prevSave.money || 0) + data.getmoney;
        let newLv = prevSave.lv;
        let newSkillPoint = prevSave.skillPoint;
        let newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;

        // 檢查升級
        while (newExp >= newNextexp) {
          newLv += 1;
          newSkillPoint += 10;
          newExp -= newNextexp;
          newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;
          reportMessages.push({ m: `你升到了 ${newLv} 級`, color: "lightgray" });
        }

        if (!reportAddedRef.current) {
          reportAddedRef.current = true;
          setReport((prevReport) => [...prevReport, ...reportMessages]);
        }

        return {
          ...prevSave,
          exp: newExp,
          money: newMoney,
          lv: newLv,
          skillPoint: newSkillPoint,
          nextexp: newNextexp,
          totalWin: prevSave.totalWin + 1,
        };
      });

      data.win = true;
      data.end = true;
      return;
    }

    if (data.round >= 300) {
      // 超過 300 回合，算輸
      const reportMessages = [
        { m: "雙方大戰了300回合但是不分上下", color: "teal" },
        { m: `獲得了 ${data.getexp} 點經驗值`, color: "lightgray" },
      ];

      setGameSave((prevSave) => {
        let newExp = (prevSave.exp || 0) + data.getexp;
        let newLv = prevSave.lv;
        let newSkillPoint = prevSave.skillPoint;
        let newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;

        // 檢查升級
        while (newExp >= newNextexp) {
          newLv += 1;
          newSkillPoint += 10;
          newExp -= newNextexp;
          newNextexp = 300 * Math.floor(Math.pow(1.08, newLv - 1)) * newLv;
          reportMessages.push({ m: `你升到了 ${newLv} 級`, color: "lightgray" });
        }

        if (!reportAddedRef.current) {
          reportAddedRef.current = true;
          setReport((prevReport) => [...prevReport, ...reportMessages]);
        }

        return {
          ...prevSave,
          exp: newExp,
          lv: newLv,
          skillPoint: newSkillPoint,
          nextexp: newNextexp,
          totalLose: prevSave.totalLose + 1,
        };
      });

      data.win = false;
      data.end = true;
      return;
    }

    data.end = false;
  }, []);

  // 死亡檢測
  const deathCheck = (data) => {
    for (let i = data.friendly.length - 1; i >= 0; i--) {
      const character = data.friendly[i];
      if (character.hp <= 0) {
        const msg = { m: `${character.name} 倒下了`, color: "red" };
        setReport((prevReport) => [...prevReport, msg]);
        data.friendly.splice(i, 1);
      }
    }

    for (let i = data.enemies.length - 1; i >= 0; i--) {
      const character = data.enemies[i];
      if (character.hp <= 0) {
        const msg = { m: `${character.name} 倒下了`, color: "red" };
        data.getexp += character.exp;
        data.getmoney += character.money;
        setReport((prevReport) => [...prevReport, msg]);
        data.enemies.splice(i, 1);
      }
    }
  };

  // 設定行動序
  const setActionOrder = (data) => {
    data.friendly.concat(data.enemies).forEach((character) => {
      character.randomSpd = Math.floor(Math.random() * (character.spd + 1));
    });

    const actionOrder = data.friendly
      .concat(data.enemies)
      .sort((a, b) => b.randomSpd - a.randomSpd);

    return actionOrder;
  };

  // 選取敵人
  const generateEnemies = (count, enemies) => {
    const selectedEnemies = [];
    for (let i = 0; i < count; i++) {
      const randomIndex = Math.floor(Math.random() * enemies.length);
      const enemyId = enemies[randomIndex].id;
      const enemy = JSON.parse(
        JSON.stringify({ ...enemyList[enemyId], lv: enemies[randomIndex].lv })
      );
      selectedEnemies.push(enemy);
    }
    return selectedEnemies;
  };

  if (!gameSave) {
    return <Text>Loading...</Text>;
  }

  return (
    <>
      <Flex justify="center">
        <Flex direction="column" maxW="700px" w="90%">
          <Flex backgroundColor="gray.900" mt={4} p={4} borderRadius={8}>
            <Flex w="100%" direction="column">
              <Text fontWeight="bold" textStyle="lg">
                地點
              </Text>
              <Separator mt={2} mb={2} size="lg" borderColor="lightblue" />

              <Flex gap={2} wrap="wrap" direction="column" align="center">
                <Flex gap={2} wrap="wrap" justify="center">
                  {Object.entries(mapList).map(([key, map]) => (
                    <Button
                      key={map.name}
                      onClick={() => battle(key)}
                      disabled={isBattling || cooldown > 0}
                    >
                      {map.name}
                    </Button>
                  ))}
                </Flex>
                {cooldown > 0 && (
                  <Text fontSize="sm" color="gray.400" mt={2} w="100%" textAlign="center">
                    冷卻中：{cooldown}秒
                  </Text>
                )}
              </Flex>

              <Text mt={4} fontWeight="bold" textStyle="lg">
                戰報
              </Text>

              <Separator mt={2} mb={2} size="lg" borderColor="lightyellow" />

              <Flex direction="column">
                {report.map((msg, index) => (
                  <Flex key={index}>
                    <Text mr={4} w={8} textAlign="right">
                      {index + 1}
                    </Text>
                    <Text color={msg.color}>
                      {msg.m}
                    </Text>
                  </Flex>
                ))}
              </Flex>
            </Flex>
          </Flex>
        </Flex>
      </Flex>
    </>
  );
}

export default Battle;