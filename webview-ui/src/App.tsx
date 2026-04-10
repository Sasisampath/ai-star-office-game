import { useCallback, useEffect, useRef, useState } from 'react';

import { toMajorMinor } from './changelogData.js';
import { BottomToolbar } from './components/BottomToolbar.js';
import { ChangelogModal } from './components/ChangelogModal.js';
import { DebugView } from './components/DebugView.js';
import { EditActionBar } from './components/EditActionBar.js';
import { MigrationNotice } from './components/MigrationNotice.js';
import { SettingsModal } from './components/SettingsModal.js';
import { Tooltip } from './components/Tooltip.js';
import { Modal } from './components/ui/Modal.js';
import { VersionIndicator } from './components/VersionIndicator.js';
import { ZoomControls } from './components/ZoomControls.js';
import { useEditorActions } from './hooks/useEditorActions.js';
import { useEditorKeyboard } from './hooks/useEditorKeyboard.js';
import { useExtensionMessages } from './hooks/useExtensionMessages.js';
import { OfficeCanvas } from './office/components/OfficeCanvas.js';
import { ToolOverlay } from './office/components/ToolOverlay.js';
import { EditorState } from './office/editor/editorState.js';
import { EditorToolbar } from './office/editor/EditorToolbar.js';
import { OfficeState } from './office/engine/officeState.js';
import { isMissionFailure } from './office/game/failureSystem.js';
import { activateNextNpc, buildOfficeNpcs } from './office/game/npcInteraction.js';
import type { OfficeNpc } from './office/game/npcInteraction.js';
import { getPromotionEvent } from './office/game/promotionEvents.js';
import {
  AI_STAR_REPUTATION,
  INITIAL_REPUTATION,
  clampReputation,
  getPromotionLevel,
  getTrustStatus,
} from './office/game/reputationSystem.js';
import { GAME_ROLES, STARTER_SCENARIOS } from './office/game/scenarioEngine.js';
import type { GameRole } from './office/game/scenarioEngine.js';
import {
  type EntryStep,
  EventModal,
  GameHud,
  RoleSelectionModal,
  ScenarioModal,
  SplashScreen,
  TitleScreenModal,
  TutorialModal,
} from './office/game/uiModals.js';
import { isRotatable } from './office/layout/furnitureCatalog.js';
import { EditTool } from './office/types.js';
import { isBrowserRuntime } from './runtime.js';
import { vscode } from './vscodeApi.js';

// Game state lives outside React — updated imperatively by message handlers
const officeStateRef = { current: null as OfficeState | null };
const editorState = new EditorState();

function getOfficeState(): OfficeState {
  if (!officeStateRef.current) {
    officeStateRef.current = new OfficeState();
  }
  return officeStateRef.current;
}

const PLAYER_ID = 1000;
const MANAGER_ID = 2000;
const VP_ID = 2001;

function detachCharacterFromSeat(officeState: OfficeState, agentId: number): void {
  const ch = officeState.characters.get(agentId);
  if (!ch) return;
  if (ch.seatId) {
    const seat = officeState.seats.get(ch.seatId);
    if (seat) seat.assigned = false;
    ch.seatId = null;
  }
}

function walkRecognitionCharacter(officeState: OfficeState, actorId: number, playerId: number): void {
  const player = officeState.characters.get(playerId);
  const actor = officeState.characters.get(actorId);
  if (!player || !actor) return;

  const candidateTiles = [
    { col: player.tileCol + 1, row: player.tileRow },
    { col: player.tileCol - 1, row: player.tileRow },
    { col: player.tileCol, row: player.tileRow + 1 },
    { col: player.tileCol, row: player.tileRow - 1 },
  ];

  for (const tile of candidateTiles) {
    if (officeState.walkToTile(actorId, tile.col, tile.row)) {
      return;
    }
  }
}

function isPlayerAdjacentToNpc(officeState: OfficeState, npcId: number): boolean {
  const player = officeState.characters.get(PLAYER_ID);
  const npc = officeState.characters.get(npcId);
  if (!player || !npc) return false;
  return Math.abs(player.tileCol - npc.tileCol) + Math.abs(player.tileRow - npc.tileRow) <= 1;
}

function routePlayerToNpc(officeState: OfficeState, npcId: number): boolean {
  const player = officeState.characters.get(PLAYER_ID);
  const npc = officeState.characters.get(npcId);
  if (!player || !npc) return false;
  if (isPlayerAdjacentToNpc(officeState, npcId)) return true;

  const candidates = [
    { col: npc.tileCol + 1, row: npc.tileRow },
    { col: npc.tileCol - 1, row: npc.tileRow },
    { col: npc.tileCol, row: npc.tileRow + 1 },
    { col: npc.tileCol, row: npc.tileRow - 1 },
  ].sort((a, b) => {
    const aDist = Math.abs(a.col - player.tileCol) + Math.abs(a.row - player.tileRow);
    const bDist = Math.abs(b.col - player.tileCol) + Math.abs(b.row - player.tileRow);
    return aDist - bDist;
  });

  for (const tile of candidates) {
    if (officeState.walkToTile(PLAYER_ID, tile.col, tile.row)) {
      return true;
    }
  }

  return false;
}

function getNextRequestNpcId(npcs: OfficeNpc[]): number | null {
  return npcs.find((npc) => !npc.completed)?.id ?? null;
}

function App() {
  // Browser runtime (dev or static dist): dispatch mock messages after the
  // useExtensionMessages listener has been registered.
  useEffect(() => {
    if (isBrowserRuntime) {
      void import('./browserMock.js').then(({ dispatchMockMessages }) => dispatchMockMessages());
    }
  }, []);

  const editor = useEditorActions(getOfficeState, editorState);

  const isEditDirty = useCallback(
    () => editor.isEditMode && editor.isDirty,
    [editor.isEditMode, editor.isDirty],
  );

  const {
    agents,
    selectedAgent,
    agentTools,
    agentStatuses,
    subagentTools,
    subagentCharacters,
    layoutReady,
    layoutWasReset,
    loadedAssets,
    workspaceFolders,
    externalAssetDirectories,
    lastSeenVersion,
    extensionVersion,
    watchAllSessions,
    setWatchAllSessions,
    alwaysShowLabels,
    hooksEnabled,
    setHooksEnabled,
    hooksInfoShown,
  } = useExtensionMessages(getOfficeState, editor.setLastSavedLayout, isEditDirty);

  // Show migration notice once layout reset is detected
  const [migrationNoticeDismissed, setMigrationNoticeDismissed] = useState(false);
  const showMigrationNotice = layoutWasReset && !migrationNoticeDismissed;

  const [isChangelogOpen, setIsChangelogOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHooksInfoOpen, setIsHooksInfoOpen] = useState(false);
  const [hooksTooltipDismissed, setHooksTooltipDismissed] = useState(false);
  const [isDebugMode, setIsDebugMode] = useState(false);
  const [alwaysShowOverlay, setAlwaysShowOverlay] = useState(false);

  const currentMajorMinor = toMajorMinor(extensionVersion);

  const handleWhatsNewDismiss = useCallback(() => {
    vscode.postMessage({ type: 'setLastSeenVersion', version: currentMajorMinor });
  }, [currentMajorMinor]);

  const handleOpenChangelog = useCallback(() => {
    setIsChangelogOpen(true);
    vscode.postMessage({ type: 'setLastSeenVersion', version: currentMajorMinor });
  }, [currentMajorMinor]);

  // Sync alwaysShowOverlay from persisted settings
  useEffect(() => {
    setAlwaysShowOverlay(alwaysShowLabels);
  }, [alwaysShowLabels]);

  const handleToggleDebugMode = useCallback(() => setIsDebugMode((prev) => !prev), []);
  const handleToggleAlwaysShowOverlay = useCallback(() => {
    setAlwaysShowOverlay((prev) => {
      const newVal = !prev;
      vscode.postMessage({ type: 'setAlwaysShowLabels', enabled: newVal });
      return newVal;
    });
  }, []);

  const handleSelectAgent = useCallback((id: number) => {
    vscode.postMessage({ type: 'focusAgent', id });
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);

  const [editorTickForKeyboard, setEditorTickForKeyboard] = useState(0);
  useEditorKeyboard(
    editor.isEditMode,
    editorState,
    editor.handleDeleteSelected,
    editor.handleRotateSelected,
    editor.handleToggleState,
    editor.handleUndo,
    editor.handleRedo,
    useCallback(() => setEditorTickForKeyboard((n) => n + 1), []),
    editor.handleToggleEditMode,
  );

  const handleCloseAgent = useCallback((id: number) => {
    vscode.postMessage({ type: 'closeAgent', id });
  }, []);

  const handleClick = useCallback((agentId: number) => {
    // If clicked agent is a sub-agent, focus the parent's terminal instead
    const os = getOfficeState();
    const meta = os.subagentMeta.get(agentId);
    const focusId = meta ? meta.parentAgentId : agentId;
    vscode.postMessage({ type: 'focusAgent', id: focusId });
  }, []);

  const officeState = getOfficeState();

  const [entryStep, setEntryStep] = useState<EntryStep>('splash');
  const [selectedRole, setSelectedRole] = useState<GameRole | null>(GAME_ROLES[0]);
  const [gameBootstrapped, setGameBootstrapped] = useState(false);
  const [gameNpcs, setGameNpcs] = useState<OfficeNpc[]>([]);
  const [activeRequestNpcId, setActiveRequestNpcId] = useState<number | null>(null);
  const [approachNpcId, setApproachNpcId] = useState<number | null>(null);
  const [scenarioNpcId, setScenarioNpcId] = useState<number | null>(null);
  const [reputationScore, setReputationScore] = useState(INITIAL_REPUTATION);
  const [wrongAnswersInRow, setWrongAnswersInRow] = useState(0);
  const [solvedScenarios, setSolvedScenarios] = useState(0);
  const [missionFailed, setMissionFailed] = useState(false);
  const [interactionHint, setInteractionHint] = useState('Walk to teammate');
  const [isResponseTransitioning, setIsResponseTransitioning] = useState(false);
  const [eventModal, setEventModal] = useState<{
    title: string;
    message: string;
    badge?: string;
    confirmLabel?: string;
  } | null>(null);
  const bubbleTimeoutsRef = useRef<number[]>([]);
  const reputationBeforeAnswerRef = useRef(INITIAL_REPUTATION);

  useEffect(() => {
    return () => {
      for (const timeoutId of bubbleTimeoutsRef.current) {
        window.clearTimeout(timeoutId);
      }
    };
  }, []);

  useEffect(() => {
    if (!isBrowserRuntime || !layoutReady || gameBootstrapped || entryStep !== 'playing' || !selectedRole) {
      return;
    }

    const seededNpcs = buildOfficeNpcs(selectedRole, STARTER_SCENARIOS);
    const firstRequestNpcId = getNextRequestNpcId(seededNpcs);

    officeState.addAgent(PLAYER_ID, 2, 0);
    detachCharacterFromSeat(officeState, PLAYER_ID);
    officeState.selectedAgentId = PLAYER_ID;
    officeState.cameraFollowId = PLAYER_ID;

    for (const npc of seededNpcs) {
      officeState.addAgent(npc.id);
      officeState.clearBubble(npc.id);
    }

    officeState.addAgent(MANAGER_ID, 4, 0);
    officeState.addAgent(VP_ID, 5, 20);

    setGameNpcs(
      seededNpcs.map((npc) => ({
        ...npc,
        isActiveRequest: npc.id === firstRequestNpcId,
      })),
    );
    setActiveRequestNpcId(firstRequestNpcId);
    setInteractionHint('Walk to teammate');
    setGameBootstrapped(true);
  }, [entryStep, gameBootstrapped, layoutReady, officeState, selectedRole]);

  useEffect(() => {
    if (!isBrowserRuntime || !gameBootstrapped) return;
    for (const npc of gameNpcs) {
      const character = officeState.characters.get(npc.id);
      if (!character) continue;
      if (npc.id === activeRequestNpcId) {
        officeState.showGameBubble(npc.id, 'advice', '✋', -1);
      } else if (character.bubbleType === 'advice') {
        officeState.clearBubble(npc.id);
      }
    }
  }, [activeRequestNpcId, gameBootstrapped, gameNpcs, officeState]);

  useEffect(() => {
    if (!approachNpcId) return;
    const intervalId = window.setInterval(() => {
      const player = officeState.characters.get(PLAYER_ID);
      if (!player) return;
      if (isPlayerAdjacentToNpc(officeState, approachNpcId) && player.path.length === 0) {
        setApproachNpcId(null);
        setScenarioNpcId(approachNpcId);
        setInteractionHint('Choose the best AI workflow');
      }
    }, 120);

    return () => window.clearInterval(intervalId);
  }, [approachNpcId, officeState]);

  const activeNpc = gameNpcs.find((npc) => npc.id === scenarioNpcId) ?? null;

  const handleGameRestart = useCallback(() => {
    window.location.reload();
  }, []);

  const clearAllResponseBubbles = useCallback(() => {
    for (const npc of gameNpcs) {
      const ch = officeState.characters.get(npc.id);
      if (!ch) continue;
      if (ch.bubbleType === 'success' || ch.bubbleType === 'error' || ch.bubbleType === 'thanks') {
        officeState.clearBubble(npc.id);
      }
    }
  }, [gameNpcs, officeState]);

  const handleGameAgentClick = useCallback(
    (agentId: number) => {
      if (
        entryStep !== 'playing' ||
        missionFailed ||
        reputationScore >= AI_STAR_REPUTATION ||
        eventModal ||
        isResponseTransitioning
      ) {
        return;
      }
      if (agentId === PLAYER_ID || agentId === MANAGER_ID || agentId === VP_ID) return;
      clearAllResponseBubbles();

      const npc = gameNpcs.find((entry) => entry.id === agentId);
      if (!npc) return;

      if (npc.completed) {
        officeState.showGameBubble(agentId, 'thanks', 'Thanks for the suggestion!');
        return;
      }

      if (agentId !== activeRequestNpcId) {
        setInteractionHint('Walk to the teammate with the raised hand');
        return;
      }

      officeState.cameraFollowId = PLAYER_ID;
      if (isPlayerAdjacentToNpc(officeState, agentId)) {
        setScenarioNpcId(agentId);
        setInteractionHint('Choose the best AI workflow');
        return;
      }

      if (routePlayerToNpc(officeState, agentId)) {
        setApproachNpcId(agentId);
        setInteractionHint('Walking to teammate');
      }
    },
    [
      activeRequestNpcId,
      clearAllResponseBubbles,
      entryStep,
      eventModal,
      gameNpcs,
      isResponseTransitioning,
      missionFailed,
      officeState,
      reputationScore,
    ],
  );

  const handleScenarioAnswer = useCallback(
    (selectedIndex: number) => {
      if (!activeNpc) return;

      const isCorrect = selectedIndex === activeNpc.scenario.correctAnswer;
      const previousReputation = reputationBeforeAnswerRef.current;
      const reputationDelta = isCorrect ? activeNpc.scenario.reward : activeNpc.scenario.penalty;
      const nextReputation = clampReputation(reputationScore + reputationDelta);
      const nextWrongAnswers = isCorrect ? 0 : wrongAnswersInRow + 1;
      const nextSolvedScenarios = solvedScenarios + 1;
      const answeredNpcs = gameNpcs.map((npc) =>
        npc.id === activeNpc.id ? { ...npc, completed: true, isActiveRequest: false } : npc,
      );
      const { npcs: promotedNpcs, nextNpcId: nextRequestNpcId } = activateNextNpc(answeredNpcs);

      clearAllResponseBubbles();
      setGameNpcs(answeredNpcs);
      setScenarioNpcId(null);
      setApproachNpcId(null);
      setActiveRequestNpcId(null);
      setReputationScore(nextReputation);
      setWrongAnswersInRow(nextWrongAnswers);
      setSolvedScenarios(nextSolvedScenarios);
      reputationBeforeAnswerRef.current = nextReputation;
      setIsResponseTransitioning(true);

      if (isCorrect) {
        officeState.showGameBubble(activeNpc.id, 'success', 'Nice idea 👍', 1.8);
      } else {
        officeState.showGameBubble(activeNpc.id, 'error', 'Hmm not sure', 1.8);
      }

      if (isMissionFailure(nextReputation, nextWrongAnswers)) {
        setMissionFailed(true);
        setIsResponseTransitioning(false);
        setInteractionHint('Mission failed');
        setEventModal({
          title: 'Mission Failed',
          message:
            'Your reputation dropped. Teammates stopped asking for your advice. Mission failed.',
          confirmLabel: 'Restart',
        });
        return;
      }

      const promotionEvent = getPromotionEvent({
        previousScore: previousReputation,
        reputationScore: nextReputation,
      });

      const level = getPromotionLevel(nextReputation);
      if (level.name === 'Manager') {
        walkRecognitionCharacter(officeState, MANAGER_ID, PLAYER_ID);
      }
      if (level.name === 'VP') {
        walkRecognitionCharacter(officeState, VP_ID, PLAYER_ID);
      }

      if (promotionEvent.type === 'promotion') {
        setEventModal({
          title: promotionEvent.title,
          message: promotionEvent.message,
          badge: promotionEvent.badge,
        });
        setInteractionHint('Promotion unlocked');
      } else {
        setInteractionHint(nextRequestNpcId ? 'Nice idea' : 'Shift complete');
      }

      const timeoutId = window.setTimeout(() => {
        officeState.clearBubble(activeNpc.id);
        setGameNpcs(promotedNpcs);
        setActiveRequestNpcId(nextRequestNpcId);
        setIsResponseTransitioning(false);
        setInteractionHint(nextRequestNpcId ? 'Walk to teammate' : 'Shift complete');
      }, 1800);
      bubbleTimeoutsRef.current.push(timeoutId);
    },
    [
      activeNpc,
      clearAllResponseBubbles,
      gameNpcs,
      missionFailed,
      officeState,
      reputationScore,
      solvedScenarios,
      wrongAnswersInRow,
    ],
  );

  // Force dependency on editorTickForKeyboard to propagate keyboard-triggered re-renders
  void editorTickForKeyboard;

  // Show "Press R to rotate" hint when a rotatable item is selected or being placed
  const showRotateHint =
    editor.isEditMode &&
    (() => {
      if (editorState.selectedFurnitureUid) {
        const item = officeState
          .getLayout()
          .furniture.find((f) => f.uid === editorState.selectedFurnitureUid);
        if (item && isRotatable(item.type)) return true;
      }
      if (
        editorState.activeTool === EditTool.FURNITURE_PLACE &&
        isRotatable(editorState.selectedFurnitureType)
      ) {
        return true;
      }
      return false;
    })();

  if (!layoutReady) {
    return <div className="w-full h-full flex items-center justify-center ">Loading...</div>;
  }

  if (isBrowserRuntime) {
    const gameActive = entryStep === 'playing';

    return (
      <div className="w-full h-full bg-[#08131f] flex justify-center overflow-hidden">
        <div
          ref={containerRef}
          className="relative h-full w-full max-w-[430px] overflow-hidden border-x-2 border-border bg-bg-dark"
        >
          <OfficeCanvas
            officeState={officeState}
            onClick={handleGameAgentClick}
            isGameMode
            gamePlayerId={PLAYER_ID}
            disableNpcClicks={isResponseTransitioning}
            isEditMode={false}
            editorState={editorState}
            onEditorTileAction={editor.handleEditorTileAction}
            onEditorEraseAction={editor.handleEditorEraseAction}
            onEditorSelectionChange={editor.handleEditorSelectionChange}
            onDeleteSelected={editor.handleDeleteSelected}
            onRotateSelected={editor.handleRotateSelected}
            onDragMove={editor.handleDragMove}
            editorTick={editor.editorTick}
            zoom={editor.zoom}
            onZoomChange={editor.handleZoomChange}
            panRef={editor.panRef}
          />

          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(10,20,32,0.08) 0%, rgba(10,20,32,0.36) 100%), var(--vignette)',
            }}
          />

          {gameActive ? (
            <GameHud
              reputationScore={reputationScore}
              status={getTrustStatus(reputationScore)}
              solvedScenarios={solvedScenarios}
              totalScenarios={gameNpcs.length}
              hint={interactionHint}
            />
          ) : null}

          <SplashScreen isOpen={entryStep === 'splash'} onContinue={() => setEntryStep('title')} />

          <TitleScreenModal
            isOpen={entryStep === 'title'}
            onStart={() => setEntryStep('role')}
            onHowToPlay={() => setEntryStep('tutorial')}
          />

          <RoleSelectionModal
            isOpen={entryStep === 'role'}
            selectedRole={selectedRole}
            onSelectRole={setSelectedRole}
            onContinue={() => setEntryStep('tutorial')}
          />

          <TutorialModal
            isOpen={entryStep === 'tutorial'}
            role={selectedRole}
            onBegin={() => {
              reputationBeforeAnswerRef.current = INITIAL_REPUTATION;
              setEntryStep('playing');
              setInteractionHint('Walk to teammate');
            }}
          />

          <ScenarioModal
            isOpen={gameActive && activeNpc !== null && !missionFailed && reputationScore < AI_STAR_REPUTATION}
            npc={activeNpc}
            scenario={activeNpc?.scenario ?? null}
            onAnswer={handleScenarioAnswer}
            onClose={() => {
              setScenarioNpcId(null);
              setInteractionHint('Walk to teammate');
            }}
          />

          <EventModal
            isOpen={eventModal !== null}
            title={eventModal?.title ?? ''}
            message={eventModal?.message ?? ''}
            badge={eventModal?.badge}
            confirmLabel={eventModal?.confirmLabel}
            onClose={() => {
              if (missionFailed) {
                handleGameRestart();
                return;
              }
              setEventModal(null);
              if (reputationScore >= AI_STAR_REPUTATION) {
                setInteractionHint('Office AI-Star unlocked');
              } else if (activeRequestNpcId) {
                setInteractionHint('Walk to teammate');
              }
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden">
      <OfficeCanvas
        officeState={officeState}
        onClick={handleClick}
        isEditMode={editor.isEditMode}
        editorState={editorState}
        onEditorTileAction={editor.handleEditorTileAction}
        onEditorEraseAction={editor.handleEditorEraseAction}
        onEditorSelectionChange={editor.handleEditorSelectionChange}
        onDeleteSelected={editor.handleDeleteSelected}
        onRotateSelected={editor.handleRotateSelected}
        onDragMove={editor.handleDragMove}
        editorTick={editor.editorTick}
        zoom={editor.zoom}
        onZoomChange={editor.handleZoomChange}
        panRef={editor.panRef}
      />

      {!isDebugMode ? (
        <>
          <ZoomControls zoom={editor.zoom} onZoomChange={editor.handleZoomChange} />

          {/* Vignette overlay */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'var(--vignette)' }}
          />

          {editor.isEditMode && editor.isDirty && (
            <EditActionBar editor={editor} editorState={editorState} />
          )}

          {showRotateHint && (
            <div
              className="absolute left-1/2 -translate-x-1/2 z-11 bg-accent-bright text-white text-sm py-3 px-8 rounded-none border-2 border-accent shadow-pixel pointer-events-none whitespace-nowrap"
              style={{ top: editor.isDirty ? 64 : 8 }}
            >
              Rotate (R)
            </div>
          )}

          {editor.isEditMode &&
            (() => {
              const selUid = editorState.selectedFurnitureUid;
              const selColor = selUid
                ? (officeState.getLayout().furniture.find((f) => f.uid === selUid)?.color ?? null)
                : null;
              return (
                <EditorToolbar
                  activeTool={editorState.activeTool}
                  selectedTileType={editorState.selectedTileType}
                  selectedFurnitureType={editorState.selectedFurnitureType}
                  selectedFurnitureUid={selUid}
                  selectedFurnitureColor={selColor}
                  floorColor={editorState.floorColor}
                  wallColor={editorState.wallColor}
                  selectedWallSet={editorState.selectedWallSet}
                  onToolChange={editor.handleToolChange}
                  onTileTypeChange={editor.handleTileTypeChange}
                  onFloorColorChange={editor.handleFloorColorChange}
                  onWallColorChange={editor.handleWallColorChange}
                  onWallSetChange={editor.handleWallSetChange}
                  onSelectedFurnitureColorChange={editor.handleSelectedFurnitureColorChange}
                  onFurnitureTypeChange={editor.handleFurnitureTypeChange}
                  loadedAssets={loadedAssets}
                />
              );
            })()}

          <ToolOverlay
            officeState={officeState}
            agents={agents}
            agentTools={agentTools}
            subagentCharacters={subagentCharacters}
            containerRef={containerRef}
            zoom={editor.zoom}
            panRef={editor.panRef}
            onCloseAgent={handleCloseAgent}
            alwaysShowOverlay={alwaysShowOverlay}
          />
        </>
      ) : (
        <DebugView
          agents={agents}
          selectedAgent={selectedAgent}
          agentTools={agentTools}
          agentStatuses={agentStatuses}
          subagentTools={subagentTools}
          onSelectAgent={handleSelectAgent}
        />
      )}

      {/* Hooks first-run tooltip */}
      {!hooksInfoShown && !hooksTooltipDismissed && (
        <Tooltip
          title="Instant Detection Active"
          position="top-right"
          onDismiss={() => {
            setHooksTooltipDismissed(true);
            vscode.postMessage({ type: 'setHooksInfoShown' });
          }}
        >
          <span className="text-sm text-text leading-none">
            Your agents now respond in real-time.{' '}
            <span
              className="text-accent cursor-pointer underline"
              onClick={() => {
                setIsHooksInfoOpen(true);
                setHooksTooltipDismissed(true);
                vscode.postMessage({ type: 'setHooksInfoShown' });
              }}
            >
              View more
            </span>
          </span>
        </Tooltip>
      )}

      {/* Hooks info modal */}
      <Modal
        isOpen={isHooksInfoOpen}
        onClose={() => setIsHooksInfoOpen(false)}
        title="Instant Detection is ON"
        zIndex={52}
      >
        <div className="text-base text-text px-10" style={{ lineHeight: 1.4 }}>
          <p className="mb-8">Your Pixel Agents office now reacts in real-time:</p>
          <ul className="mb-8 pl-18 list-disc m-0">
            <li className="text-sm mb-2">Permission prompts appear instantly</li>
            <li className="text-sm mb-2">Turn completions detected the moment they happen</li>
            <li className="text-sm mb-2">Sound notifications play immediately</li>
          </ul>
          <p className="mb-12 text-text-muted">
            This works through Claude Code Hooks, small event listeners that notify Pixel Agents
            whenever something happens in your Claude sessions.
          </p>
          <div className="text-center">
            <button
              onClick={() => setIsHooksInfoOpen(false)}
              className="py-4 px-20 text-lg bg-accent text-white border-2 border-accent rounded-none cursor-pointer shadow-pixel"
            >
              Got it
            </button>
          </div>
          <p className="mt-8 text-xs text-text-muted text-center">
            To disable, go to Settings {'>'} Instant Detection
          </p>
        </div>
      </Modal>

      <BottomToolbar
        isEditMode={editor.isEditMode}
        onOpenClaude={editor.handleOpenClaude}
        onToggleEditMode={editor.handleToggleEditMode}
        isSettingsOpen={isSettingsOpen}
        onToggleSettings={() => setIsSettingsOpen((v) => !v)}
        workspaceFolders={workspaceFolders}
      />

      <VersionIndicator
        currentVersion={extensionVersion}
        lastSeenVersion={lastSeenVersion}
        onDismiss={handleWhatsNewDismiss}
        onOpenChangelog={handleOpenChangelog}
      />

      <ChangelogModal
        isOpen={isChangelogOpen}
        onClose={() => setIsChangelogOpen(false)}
        currentVersion={extensionVersion}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        isDebugMode={isDebugMode}
        onToggleDebugMode={handleToggleDebugMode}
        alwaysShowOverlay={alwaysShowOverlay}
        onToggleAlwaysShowOverlay={handleToggleAlwaysShowOverlay}
        externalAssetDirectories={externalAssetDirectories}
        watchAllSessions={watchAllSessions}
        onToggleWatchAllSessions={() => {
          const newVal = !watchAllSessions;
          setWatchAllSessions(newVal);
          vscode.postMessage({ type: 'setWatchAllSessions', enabled: newVal });
        }}
        hooksEnabled={hooksEnabled}
        onToggleHooksEnabled={() => {
          const newVal = !hooksEnabled;
          setHooksEnabled(newVal);
          vscode.postMessage({ type: 'setHooksEnabled', enabled: newVal });
        }}
      />

      {showMigrationNotice && (
        <MigrationNotice onDismiss={() => setMigrationNoticeDismissed(true)} />
      )}
    </div>
  );
}

export default App;
