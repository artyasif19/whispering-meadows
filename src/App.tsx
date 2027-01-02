import React, { useCallback, useEffect, useRef, useState } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { CharacterCreator } from './components/CharacterCreator';
import { DialogueBox } from './components/DialogueBox';
import { FishingOverlay } from './components/FishingOverlay';
import { HudOverlay } from './components/HudOverlay';
import { IntroSequence } from './components/IntroSequence';
import { MenusModal } from './components/MenusModal';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './game/controller/gameEngine';
import { matchesKeyCode, normalizeKeyCode } from './game/systems/controls';
import {
  ActiveFishingState,
  ActiveMenu,
  CharacterAppearance,
  DialogueSession,
  GameState,
  HudSnapshot,
  KeyActionId,
  PetSpecies,
  Season,
  ShopType,
  ToastMessage,
} from './game/types';

function isCodeBoundToAny(code: string, bindings: Record<KeyActionId, string>): boolean {
  const norm = normalizeKeyCode(code);
  return Object.values(bindings).some((b) => normalizeKeyCode(b) === norm);
}

export default function App() {
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [creatorMode, setCreatorMode] = useState<'story' | 'free_exploration'>('story');
  const [activeMenu, setActiveMenu] = useState<ActiveMenu>(null);
  const [shopType, setShopType] = useState<ShopType>('general');
  const [dialogue, setDialogue] = useState<DialogueSession | null>(null);
  const [fishing, setFishing] = useState<ActiveFishingState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [isRemappingKey, setIsRemappingKey] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastBackPressRef = useRef<number>(0);

  const pushToast = useCallback((toast: ToastMessage) => {
    setToasts((prev) => [...prev.slice(-2), toast]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id));
    }, 3200);
  }, []);

  useEffect(() => {
    if (engineRef.current || !canvasHostRef.current) return;

    const engine = new GameEngine({
      onHud: (snapshot) => setHud(snapshot),
      onDialogue: (session) => setDialogue(session),
      onFishing: (active) => setFishing(active),
      onToast: (t) => pushToast(t),
      onStateChange: (s) => setGameState({ ...s }),
      onOpenMenu: (m) => setActiveMenu(m),
      onOpenShop: (shop) => {
        setShopType(shop);
        setActiveMenu('shop');
      },
    });
    engineRef.current = engine;
    engine.mount(canvasHostRef.current);

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.quickAutostart();
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [pushToast]);

  // Freeze Phaser world input whenever any modal, dialogue, fishing, or key remap is active
  useEffect(() => {
    const blocked = Boolean(
      activeMenu || dialogue || fishing || isRemappingKey || gameState?.screen !== 'playing',
    );
    engineRef.current?.setInputBlocked(blocked);
  }, [activeMenu, dialogue, fishing, isRemappingKey, gameState?.screen]);

  // Track fullscreen state across Electron desktop and browser
  useEffect(() => {
    const syncBrowserFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncBrowserFs);

    let unsubDesktop: (() => void) | undefined;
    if (window.desktopApi) {
      window.desktopApi.isFullscreen().then(setIsFullscreen).catch(() => {});
      if (window.desktopApi.onFullscreenChange) {
        unsubDesktop = window.desktopApi.onFullscreenChange(setIsFullscreen);
      }
    }

    return () => {
      document.removeEventListener('fullscreenchange', syncBrowserFs);
      unsubDesktop?.();
    };
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (window.desktopApi?.toggleFullscreen) {
      try {
        const fs = await window.desktopApi.toggleFullscreen();
        setIsFullscreen(fs);
      } catch {
        // ignore desktop IPC error
      }
      return;
    }
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore browser fullscreen rejection
    }
  }, []);

  const handleExitApp = useCallback(() => {
    engineRef.current?.saveNow();
    if (window.desktopApi?.quit) {
      window.desktopApi.quit();
      return;
    }
    if (Capacitor.isNativePlatform()) {
      CapApp.exitApp();
    }
  }, []);

  const handleFinishFishing = useCallback((caught: boolean) => {
    engineRef.current?.finishFishing(caught);
  }, []);

  const handleVirtualJoystick = useCallback((x: number, y: number, running?: boolean) => {
    engineRef.current?.setVirtualJoystick(x, y, running);
  }, []);

  // Global keyboard shortcuts for menus, pause, hotbar, and fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isRemappingKey) return;
      const engine = engineRef.current;
      if (!engine || !gameState) return;

      if (e.code === 'F11') {
        e.preventDefault();
        handleToggleFullscreen();
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const kb = gameState.settings.keybindings;
      const isPausePress =
        matchesKeyCode(e.code, kb.pause) ||
        e.key === 'Escape' ||
        (e.code === 'KeyP' && !isCodeBoundToAny('KeyP', kb));

      if (gameState.screen === 'title' && activeMenu && isPausePress) {
        e.preventDefault();
        setActiveMenu(null);
        return;
      }

      if (gameState.screen === 'playing') {
        if (isPausePress) {
          e.preventDefault();
          if (dialogue) {
            engine.closeDialogue();
          } else if (activeMenu) {
            setActiveMenu(null);
          } else if (!fishing) {
            engine.setScreen('paused');
          }
          return;
        }

        if (dialogue || fishing) return;

        if (matchesKeyCode(e.code, kb.inventory) || (!isCodeBoundToAny(e.code, kb) && (e.code === 'Tab' || e.code === 'KeyI'))) {
          e.preventDefault();
          setActiveMenu((m) => (m === 'inventory' ? null : 'inventory'));
        } else if (matchesKeyCode(e.code, kb.map)) {
          e.preventDefault();
          setActiveMenu((m) => (m === 'map' ? null : 'map'));
        } else if (matchesKeyCode(e.code, kb.quests)) {
          e.preventDefault();
          setActiveMenu((m) => (m === 'quests' ? null : 'quests'));
        } else if (!activeMenu && matchesKeyCode(e.code, kb.prevTool)) {
          e.preventDefault();
          engine.cycleHotbar(-1);
        } else if (!activeMenu && matchesKeyCode(e.code, kb.nextTool)) {
          e.preventDefault();
          engine.cycleHotbar(1);
        } else if (!activeMenu && e.key >= '1' && e.key <= '9') {
          engine.selectHotbar(Number(e.key) - 1);
        }
      } else if (gameState.screen === 'paused' && isPausePress) {
        e.preventDefault();
        if (activeMenu) {
          setActiveMenu(null);
        } else {
          engine.setScreen('playing');
        }
      }
    };

    const onBlur = () => {
      engineRef.current?.setVirtualJoystick(0, 0, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onBlur);
    };
  }, [activeMenu, dialogue, fishing, gameState, handleToggleFullscreen, isRemappingKey]);

  // Native Android back-button & status bar handling via Capacitor (safe no-op on web/PC)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    StatusBar.setStyle({ style: Style.Light }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#f4ecda' }).catch(() => {});

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    CapApp.addListener('backButton', () => {
      const engine = engineRef.current;
      if (!engine || !gameState) return;

      if (dialogue) {
        engine.closeDialogue();
        return;
      }
      if (activeMenu) {
        setActiveMenu(null);
        return;
      }
      if (fishing) {
        engine.finishFishing(false);
        return;
      }
      if (gameState.screen === 'playing') {
        engine.saveNow();
        engine.setScreen('paused');
        return;
      }
      if (gameState.screen === 'paused') {
        engine.setScreen('playing');
        return;
      }
      if (gameState.screen === 'creator') {
        engine.setScreen('title');
        return;
      }

      const now = Date.now();
      if (now - lastBackPressRef.current < 2200) {
        CapApp.exitApp();
      } else {
        lastBackPressRef.current = now;
        pushToast({
          id: now,
          text: 'Press Back again to exit Whispering Meadows',
          tone: 'info',
        });
      }
    }).then((handle) => {
      listenerHandle = handle;
    });

    return () => {
      listenerHandle?.remove();
    };
  }, [activeMenu, dialogue, fishing, gameState, pushToast]);

  const handleStartConfirm = (
    appearance: CharacterAppearance,
    pet: { species: PetSpecies; name: string; coatColor: string; accentColor: string },
    startingSeason: Season,
  ) => {
    engineRef.current?.startNewGame(appearance, pet, creatorMode, startingSeason);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#f4ecda]">
      {/* Isolated Phaser Canvas Mount */}
      <div
        ref={canvasHostRef}
        data-testid="game-canvas-host"
        className="absolute inset-0 h-full w-full"
      />

      {/* Title Screen */}
      {gameState?.screen === 'title' && hud && (
        <TitleScreen
          hasSave={hud.hasSave}
          modalOpen={Boolean(activeMenu)}
          keybindings={gameState.settings.keybindings}
          onNewGame={() => {
            setCreatorMode('story');
            engineRef.current?.setScreen('creator');
          }}
          onContinue={() => engineRef.current?.continueGame()}
          onFreeExplore={() => {
            setCreatorMode('free_exploration');
            engineRef.current?.setScreen('creator');
          }}
          onOpenSettings={() => setActiveMenu('settings')}
          onOpenCredits={() => setActiveMenu('credits')}
          onExitApp={handleExitApp}
        />
      )}

      {/* Character Selection & Customization */}
      {gameState?.screen === 'creator' && (
        <CharacterCreator
          mode={creatorMode}
          onBack={() => engineRef.current?.setScreen('title')}
          onConfirm={handleStartConfirm}
        />
      )}

      {/* Opening Emotional Letter Intro */}
      {gameState?.screen === 'intro' && (
        <IntroSequence
          farmerName={gameState.appearance.name}
          gender={gameState.appearance.gender}
          petName={gameState.pet.name}
          onComplete={() => engineRef.current?.setScreen('playing')}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState?.screen === 'playing' && hud && (
        <HudOverlay
          hud={hud}
          settings={gameState.settings}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onSelectHotbar={(idx) => engineRef.current?.selectHotbar(idx)}
          onCycleHotbar={(delta) => engineRef.current?.cycleHotbar(delta)}
          onOpenMenu={(m) => {
            setActiveMenu(m);
            engineRef.current?.closeDialogue();
          }}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setScreen('paused')}
          onVirtualJoystick={handleVirtualJoystick}
          onAction={() => engineRef.current?.triggerPrimaryAction()}
          onInteract={() => engineRef.current?.triggerInteractAction()}
          onPet={() => engineRef.current?.handlePetInteract()}
          onSleep={() => engineRef.current?.sleepToNextDay()}
        />
      )}

      {/* NPC Dialogue */}
      {dialogue && gameState && (
        <DialogueBox
          session={dialogue}
          inventory={gameState.inventory}
          onChoose={(idx) => {
            const openShop = engineRef.current?.chooseDialogueOption(idx);
            if (openShop) {
              setShopType(openShop as ShopType);
              setActiveMenu('shop');
              engineRef.current?.closeDialogue();
            }
          }}
          onGift={(npcId, itemId) => engineRef.current?.giftNpc(npcId, itemId)}
          onClose={() => engineRef.current?.closeDialogue()}
        />
      )}

      {/* Interactive Fishing Minigame */}
      {fishing && gameState && (
        <FishingOverlay
          fishing={fishing}
          actionKeyCode={gameState.settings.keybindings.useTool}
          pauseKeyCode={gameState.settings.keybindings.pause}
          onFinish={handleFinishFishing}
        />
      )}

      {/* Unified Menus & Pause Modal */}
      {gameState && (activeMenu || gameState.screen === 'paused') && (
        <MenusModal
          menu={activeMenu}
          shopType={shopType}
          state={gameState}
          miniMapDots={hud?.miniMapDots}
          isPaused={gameState.screen === 'paused'}
          isTitleScreen={gameState.screen === 'title'}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          onClose={() => setActiveMenu(null)}
          onResume={() => engineRef.current?.setScreen('playing')}
          onSave={() => engineRef.current?.saveNow()}
          onRestart={() => {
            setActiveMenu(null);
            setCreatorMode('story');
            engineRef.current?.setScreen('creator');
          }}
          onTitle={() => {
            setActiveMenu(null);
            engineRef.current?.setScreen('title');
          }}
          onOpenSettings={() => setActiveMenu('settings')}
          onRemappingChange={setIsRemappingKey}
          onSelectSeed={(id) => engineRef.current?.selectSeed(id)}
          onSellItem={(id, qty) => engineRef.current?.sellItem(id, qty)}
          onEatItem={(id) => engineRef.current?.eatItem(id)}
          onShipAll={() => engineRef.current?.shipAllHarvests()}
          onBuyItem={(id, qty) => engineRef.current?.buyItem(id, qty)}
          onDepositChest={(id, qty) => engineRef.current?.depositChestItem(id, qty)}
          onWithdrawChest={(id, qty) => engineRef.current?.withdrawChestItem(id, qty)}
          onCook={(id) => engineRef.current?.cookDish(id)}
          onCraft={(id) => engineRef.current?.craft(id)}
          onGrind={(id) => engineRef.current?.grindMaterial(id)}
          onUpgrade={(id) => engineRef.current?.upgrade(id)}
          onAdoptAnimal={(sp, name) => engineRef.current?.adoptAnimal(sp, name)}
          onInteractAnimal={(id) => engineRef.current?.interactAnimal(id)}
          onPetInteract={() => engineRef.current?.handlePetInteract()}
          onUpdateAppearance={(p) => engineRef.current?.updateAppearance(p)}
          onPlaceFurniture={(k) => engineRef.current?.placeInteriorFurniture(k)}
          onMoveFurniture={(id, dx, dy) => engineRef.current?.moveInteriorFurniture(id, dx, dy)}
          onRotateFurniture={(id) => engineRef.current?.rotateInteriorFurniture(id)}
          onRemoveFurniture={(id) => engineRef.current?.removeInteriorFurniture(id)}
          onEnterHouse={() => engineRef.current?.enterHouse()}
          onExitHouse={() => engineRef.current?.exitHouse()}
          onDecorUpdate={(w, f) => engineRef.current?.updateHouseDecor(w, f)}
          onTeleportZone={(z) => engineRef.current?.teleportToZone(z)}
          onUpdateSettings={(p) => engineRef.current?.updateSettings(p)}
          onOpenShop={(s) => {
            setShopType(s);
            setActiveMenu('shop');
          }}
          onOpenMenuDirect={(m) => setActiveMenu(m)}
          onSleep={() => {
            setActiveMenu(null);
            engineRef.current?.sleepToNextDay(gameState.location === 'farmhouse');
          }}
        />
      )}

      {/* Toast Feedback */}
      <div className="pointer-events-none fixed left-1/2 top-4 z-50 flex -translate-x-1/2 flex-col items-center gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`storybook-hud animate-gentle-in rounded-xl px-4 py-2 text-xs font-bold ${
              t.tone === 'reward'
                ? 'border-[#5c8148] bg-[#eef5e6] text-[#324f25]'
                : t.tone === 'warning'
                  ? 'border-[#b5674c] bg-[#faebe6] text-[#6e3322]'
                  : 'text-[#3d2b1f]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
