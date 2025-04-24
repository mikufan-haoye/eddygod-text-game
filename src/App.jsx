import { useState , useEffect } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'
import { Button } from "@/components/ui/button"
import { Routes, Route, useNavigate} from "react-router-dom"
import { Flex } from "@chakra-ui/react"
import Profile from "./Profile";
import Battle from "./Battle";
import Item from "./Item";
import { LuVariable } from 'react-icons/lu'

function App() {
  const navigate = useNavigate();
  const [gameSave, setGameSave] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false); // 控制刪除存檔modal的顯示
  const [isNameInputOpen, setIsNameInputOpen] = useState(false); // 控制名字輸入框modal的顯示
  const [playerName, setPlayerName] = useState(""); // 儲存玩家輸入的名字

  const menuItems = [
    { label: "角色", path: "/", element: <Profile gameSave={gameSave} setGameSave={setGameSave} />, color: "cyan"},
    { label: "物品", path: "/item", element: <>:place_of_worship:</>/*<Item gameSave={gameSave} setGameSave={setGameSave} />*/, color: "lightgreen"},
    { label: "戰鬥", path: "/battle", element: <Battle gameSave={gameSave} setGameSave={setGameSave}/> , color: "red"},
    { label: "膜拜", path: "/worship", element: <>膜拜大木神</> , color: "purple"},
  ];

  // 檢查存檔
  const loadGameSave = () => {
    const data = localStorage.getItem("gameSave");
    if (!data || data == null) {
      setIsNameInputOpen(true); // 顯示名字輸入框
      return null;
    } else {
      console.log("讀取存檔中");
      return JSON.parse(data);
    }
  };

  const handleNameSubmit = () => {
    if (playerName.trim() === "") {
      alert("請輸入名字！");
      return;
    }
    const newData = {
      name: playerName,
      lv: 1,
      exp: 0,
      nextexp: 300,
      money: 100,
      maxHp: 100,
      atk: 10,
      def: 10,
      spd: 10,
      int: 10,
      luk: 10,
      totalWin: 0,
      totalLose: 0,
      skillPoint: 10,
      STR: 0,
      INT: 0,
      VIT: 0,
      AGI: 0,
      DEX: 0,
      LUK: 0,
      inventory: [],
    };
    localStorage.setItem("gameSave", JSON.stringify(newData));
    setGameSave(newData);
    setIsNameInputOpen(false);
    setPlayerName(""); // 清空輸入框
    console.log("已建立新檔，名字為：" + playerName);
  };

  const handleDeleteSave = () => {
    localStorage.removeItem("gameSave");
    setGameSave(null); // 清空目前存檔
    setIsModalOpen(false);
    setIsNameInputOpen(true); // 顯示名字輸入框
    console.log("存檔已刪除，請輸入新名字");
  };

  // 在初次渲染和存檔改變時載入
  useEffect(() => {
    const savedData = loadGameSave();
    if (savedData) {
      setGameSave(savedData);
    }
  }, []); // 僅在初次渲染時執行

  // 防抖保存 gameSave 到 localStorage
  useEffect(() => {
    if (gameSave) {
      const timer = setTimeout(() => {
        localStorage.setItem("gameSave", JSON.stringify(gameSave));
      }, 500); // 延遲 500ms
      return () => clearTimeout(timer);
    }
  }, [gameSave]);

  /* 檢查gamesave
  useEffect(() => {
    console.log(gameSave);
  }, [gameSave]);*/

  // 如果 gameSave 是 null，顯示載入中或等待輸入
  if (!gameSave && !isNameInputOpen) {
    return <div>Loading...</div>; // 避免無限等待
  }


  return (
    <>
      {/*迴圈生成按鈕*/}
      <Flex
      backgroundColor={"gray.700"}
      position="fixed"
      margin={2}
      gap={2}
      padding={3}
      top={0}
      left={0}
      right={0}
      height={61}
      justify="space-between"
      align={"center"}>
      <Flex backgroundColor="gray.700" align="center" height="10" width="10"> </Flex>
        <Flex gap={2} justify="center" align="center">
        {menuItems.map((item) => (
          <Button key={item.path} variant="subtle" colorPalette={item.color} onClick={() => navigate(item.path)}>
            {item.label}
          </Button>
        ))}
        </Flex>
        <Flex justify="flex-end">
            <Button variant="subtle" colorPalette="orange" onClick={() => setIsModalOpen(true)}>刪除存檔</Button>
          </Flex>
      </Flex>
      
      {/* 名字輸入的 Modal */}
      {isNameInputOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: 'rgb(50, 50, 50)',
            padding: '20px',
            borderRadius: '8px',
            width: '300px',
            textAlign: 'center',
          }}>
            <h3>請輸入你的名字</h3>
            <input
              type="text"
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              style={{
                width: '80%',
                padding: '8px',
                margin: '10px 0',
                borderRadius: '4px',
                border: '1px solid #ccc',
              }}
              placeholder="輸入角色名字"
            />
            <div>
              <Button
                variant="subtle"
                colorPalette="green"
                onClick={handleNameSubmit}
              >
                確認
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 刪除存檔的Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: 'rgb(50, 50, 50)',
            padding: '20px',
            borderRadius: '8px',
            width: '300px',
            textAlign: 'center',
          }}>
            <h3 style={{color:'rgb(255, 0, 0)'}}>確認刪除存檔</h3>
            <p>你確定要刪除目前的遊戲存檔嗎？此操作無法復原。</p>
            <div style={{ marginTop: '20px' }}>
              <Button
                variant="subtle"
                colorPalette="gray"
                onClick={() => setIsModalOpen(false)}
                style={{ marginRight: '10px' }}>
                取消
              </Button>
              <Button
                variant="subtle"
                colorPalette="red"
                onClick={handleDeleteSave}>
                確認刪除
              </Button>
            </div>
          </div>
        </div>
      )}

      <Routes>
        {/*迴圈生成Route*/}
        {menuItems.map((item) => (
          <Route key={item.path} path={item.path} element={item.element} />
        ))}
      </Routes>
    </>
  );
}

export default App