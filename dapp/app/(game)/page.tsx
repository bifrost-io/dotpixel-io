'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { useChainId } from 'wagmi';
import { Suspense } from 'react';
import { useSearchParams, usePathname } from 'next/navigation';
import { useCanvasStore, useModalStore, useGameStore } from '@/store';
import { useGameState } from '@/hooks/useGameState';
import { useHeatmap } from '@/hooks/useHeatmap';
import { useWallet } from '@/hooks/useWallet';
import { useBatchBuyPixels, useIsRegistered } from '@/hooks/useContract';
import { fetchBatchFee } from '@/hooks/useContract';
import { useBatchQueue, BATCH_SIZE } from '@/hooks/useBatchQueue';
import { useCanvasData } from '@/hooks/useCanvasData';
import { useUserData } from '@/hooks/useUserData';
import { usePainterStats } from '@/hooks/usePainterStats';
import { getContractAddress } from '@/lib/contracts';
import {
  GameCanvas,
  BOARD_SIZE,
  ToolBar,
  ZoomControls,
  GameSidebar,
  ColorPicker,
  PixelInfoPopup,
  RoundSelector,
  RoundSwitchConfirmModal,
  ReferenceOverlay,
  HeatmapLegend,
  CanvasRuler,
  CanvasMinimap,
} from '@/components/game';
import { BatchProgressModal } from '@/components/modals/BatchProgressModal';
import type { Pixel, ToolType, PixelViewMode } from '@/types';

export default function GamePage() {
  return (
    <Suspense fallback={<div className="flex-1 flex items-center justify-center"><span className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></span></div>}>
      <GamePageContent />
    </Suspense>
  );
}

function GamePageContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const lastHandledFocus = useRef<string | null>(null);

  // Round selection logic
  const gameState = useGameState();
  const selectedRoundId = useGameStore((s) => s.selectedRoundId);
  const setSelectedRoundId = useGameStore((s) => s.setSelectedRoundId);
  const effectiveRoundId = useMemo(
    () => selectedRoundId ?? gameState.roundId,
    [selectedRoundId, gameState.roundId]
  );
  const isViewingHistory = selectedRoundId !== null && selectedRoundId !== gameState.roundId;
  const roundList = useMemo(
    () => Array.from({ length: Number(gameState.roundId) + 1 }, (_, i) => BigInt(i)),
    [gameState.roundId]
  );

  // Round switch pending confirmation state
  const [pendingRoundSwitch, setPendingRoundSwitch] = useState<bigint | null>(null);

  const { loading: loadingPixels, pixelCount, useFallback, rawPixels, isTransitioning } = useCanvasData(effectiveRoundId, {
    isHistorical: isViewingHistory,
    enabled: gameState.roundReady,
  });
  const { pixels: heatmapPixels } = useHeatmap(rawPixels);
  const { totalPainters, paintersPerRound } = usePainterStats();

  // Handle focusX/focusY URL params for pixel focus navigation
  // Waits for both canvas ref AND pixel data to be ready before focusing
  useEffect(() => {
    const focusXStr = searchParams.get('focusX');
    const focusYStr = searchParams.get('focusY');
    if (!focusXStr || !focusYStr) return;

    const key = `${focusXStr},${focusYStr}`;
    if (lastHandledFocus.current === key) return;

    const x = parseInt(focusXStr, 10);
    const y = parseInt(focusYStr, 10);
    if (isNaN(x) || isNaN(y) || x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) {
      window.history.replaceState(null, '', pathname);
      return;
    }

    if (!loadingPixels) {
      lastHandledFocus.current = key;
      useCanvasStore.getState().focusOnPixel(x, y);
      window.history.replaceState(null, '', pathname);
    }
  }, [searchParams, pathname, loadingPixels]);

  // Wallet connection
  const chainId = useChainId();
  const { address, isWrongNetwork, ensureCorrectNetwork } = useWallet();

  // User data (includes registration status)
  const { stats } = useUserData();

  // Registration status from chain (authoritative, no GraphQL delay)
  const { data: isRegisteredOnChain, refetch: refetchRegistration } = useIsRegistered(address as `0x${string}` | undefined);

  // Track pending registration → purchase flow
  const pendingPurchaseRef = useRef<{ xs: bigint[]; ys: bigint[]; hexColors: string[]; totalFee: bigint } | null>(null);
  const [hasPendingPurchase, setHasPendingPurchase] = useState(false);

  // Canvas store
  const { pixels, pendingChanges, handlePaint, clearPending, removePendingBatch } =
    useCanvasStore();


  // Contract write hook for batch buying (single-batch path, ≤ BATCH_SIZE)
  const { batchBuyPixels, isPending: isTxPending, isConfirming: isTxConfirming, isSuccess: isTxSuccess, hash: txHash, reset: resetTx } = useBatchBuyPixels();

  // Batch queue for multi-batch signing (> BATCH_SIZE)
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const { state: batchState, start: startBatchQueue, retryBatch, retryAll, cancel: cancelBatch } = useBatchQueue(
    (_batchIndex, keys) => {
      removePendingBatch(keys);
    },
  );

  const { openModal } = useModalStore();
  const registerModalOpen = useModalStore(state => state.openModals.has('register'));
  useEffect(() => {
    if (!registerModalOpen && hasPendingPurchase && !isRegisteredOnChain) {
      pendingPurchaseRef.current = null;
      setHasPendingPurchase(false);
    }
  }, [registerModalOpen, hasPendingPurchase, isRegisteredOnChain]);

  // Derive pixel arrays from pending changes for fee calculation
  const { xs, ys, hexColors } = useMemo(() => {
    const xArr: bigint[] = [];
    const yArr: bigint[] = [];
    const colorArr: string[] = [];

    for (const key of pendingChanges) {
      const pixel = pixels.get(key);
      if (pixel) {
        xArr.push(BigInt(pixel.x));
        yArr.push(BigInt(pixel.y));
        colorArr.push(pixel.color);
      } else {
        console.warn(`[Pixel Data] Missing pixel data for key: ${key}`);
      }
    }

    // 验证数据完整性
    if (pendingChanges.size > 0 && xArr.length !== pendingChanges.size) {
      console.error('[Pixel Data] Data sync issue!', {
        pendingChanges: pendingChanges.size,
        pixelsFound: xArr.length,
        missingCount: pendingChanges.size - xArr.length,
      });
    }

    return { xs: xArr, ys: yArr, hexColors: colorArr };
  }, [pendingChanges, pixels]);

  // Fee estimation: debounced query for display, fresh query on confirm
  const [calculatedFee, setCalculatedFee] = useState<bigint | undefined>(undefined);
  const [isFeeLoading, setIsFeeLoading] = useState(false);
  const feeDebounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingDataRef = useRef({ xs, ys, hexColors });
  pendingDataRef.current = { xs, ys, hexColors };

  // Debounced fee estimation: query 500ms after last paint action
  useEffect(() => {
    setCalculatedFee(undefined);

    if (pendingChanges.size === 0) {
      setIsFeeLoading(false);
      return;
    }

    clearTimeout(feeDebounceRef.current);
    feeDebounceRef.current = setTimeout(async () => {
      const { xs: curXs, ys: curYs } = pendingDataRef.current;
      if (curXs.length === 0) return;

      setIsFeeLoading(true);
      try {
        const fee = await fetchBatchFee(curXs, curYs, chainId);
        setCalculatedFee(fee);
      } catch (err) {
        console.warn('[Fee Estimate] Failed:', err);
      } finally {
        setIsFeeLoading(false);
      }
    }, 500);

    return () => clearTimeout(feeDebounceRef.current);
  }, [pendingChanges.size, chainId]);

  // Local UI state
  const [selectedColor, setSelectedColor] = useState('#EF4444');
  const [currentTool, setCurrentToolState] = useState<ToolType>('PAN');
  const setCurrentTool = useCallback((tool: ToolType) => {
    setCurrentToolState(tool);
    try { localStorage.setItem('dotpixel_tool', tool); } catch {}
  }, []);
  const [brushSize, setBrushSize] = useState(1);
  const [selectedPixel, setSelectedPixel] = useState<Pixel | null>(null);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | null>(null);
  const [pixelViewMode, setPixelViewMode] = useState<PixelViewMode>('ALL');

  // Close pixel info popup when switching rounds
  useEffect(() => {
    setSelectedPixel(null);
  }, [effectiveRoundId]);

  // Restore pixel view mode from localStorage after hydration
  useEffect(() => {
    const saved = localStorage.getItem('dotpixel_view_mode');
    if (saved === 'ALL' || saved === 'MINE' || saved === 'HEATMAP') {
      setPixelViewMode(saved as PixelViewMode);
    }
  }, []);

  // Restore last used tool from localStorage (fallback: INSPECT → PAN)
  useEffect(() => {
    const saved = localStorage.getItem('dotpixel_tool');
    const validTools: ToolType[] = ['BRUSH', 'ERASER', 'PAN', 'REFERENCE', 'EYEDROPPER'];
    if (saved && validTools.includes(saved as ToolType)) {
      setCurrentToolState(saved as ToolType);
    }
  }, []);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isColorPickerOpen, setIsColorPickerOpen] = useState(false);

  // Reference image state
  const [refImage, setRefImage] = useState<string | null>(null);
  const [refPos, setRefPos] = useState({ x: 0, y: 0 });
  const [refSize, setRefSize] = useState({ w: 100, h: 100 });
  const [refOpacity, setRefOpacity] = useState(0.5);

  // Handlers
  const handleCanvasPaint = useCallback(
    (coords: { x: number; y: number }[]) => {
      handlePaint(coords, currentTool, selectedColor);
    },
    [handlePaint, currentTool, selectedColor]
  );

  const handleEyedrop = useCallback(
    (color: string) => {
      setSelectedColor(color);
      // Switch to BRUSH without persisting to localStorage — the user's
      // saved tool preference should not be overwritten by an auto-switch.
      setCurrentToolState('BRUSH');
    },
    [setSelectedColor]
  );

  // Save pixel view mode preference to localStorage
  useEffect(() => {
    localStorage.setItem('dotpixel_view_mode', pixelViewMode);
  }, [pixelViewMode]);

  const handlePixelPositionChange = useCallback((pos: { x: number; y: number } | null) => {
    setPopupPosition(pos);
  }, []);

  // When registration succeeds (detected via chain state change), continue pending purchase
  useEffect(() => {
    if (isRegisteredOnChain && pendingPurchaseRef.current && hasPendingPurchase) {
      const { xs: pxs, ys: pys, hexColors: pColors } = pendingPurchaseRef.current;
      pendingPurchaseRef.current = null;
      setHasPendingPurchase(false);
      console.log('[Registration Success] Continuing with pixel purchase...', { pixels: pxs.length });

      if (pxs.length > BATCH_SIZE) {
        // Multi-batch path
        setIsBatchModalOpen(true);
        startBatchQueue(pxs, pys, pColors, chainId);
      } else {
        // Single-batch path — query fee then buy
        const doPurchase = async () => {
          setIsFeeLoading(true);
          try {
            const fee = await fetchBatchFee(pxs, pys, chainId);
            setCalculatedFee(fee);
            batchBuyPixels(pxs, pys, pColors, fee);
          } catch (err) {
            console.error('[Post-Registration Fee] Failed:', err);
            alert('Unable to calculate fee after registration. Please try again.');
          } finally {
            setIsFeeLoading(false);
          }
        };
        doPurchase();
      }
    }
  }, [isRegisteredOnChain, hasPendingPurchase, batchBuyPixels, startBatchQueue, chainId]);

  // Poll registration status while pending purchase exists (registration just happened)
  useEffect(() => {
    if (!hasPendingPurchase || isRegisteredOnChain) return;
    const interval = setInterval(() => {
      refetchRegistration();
    }, 2000);
    return () => clearInterval(interval);
  }, [hasPendingPurchase, isRegisteredOnChain, refetchRegistration]);

  // When single-batch tx succeeds, clear pending pixels and show success modal
  useEffect(() => {
    if (isTxSuccess) {
      const count = pendingChanges.size;
      const cost = calculatedFee ?? 0n;
      useCanvasStore.setState({
        lastPurchaseDetails: { count, cost, txHash },
        pendingChanges: new Set(),
        pendingOriginals: new Map(),
      });
      openModal('success');
      resetTx();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- fires once on success, captures current render state
  }, [isTxSuccess]);

  // When all batch-queue batches complete, show success modal
  const handleBatchModalClose = useCallback(() => {
    setIsBatchModalOpen(false);
    if (batchState.isAllDone) {
      const txHashes = batchState.batches
        .filter(b => b.txHash)
        .map(b => b.txHash!);
      useCanvasStore.setState({
        lastPurchaseDetails: {
          count: batchState.totalPixels,
          cost: batchState.totalFee,
          txHash: txHashes[txHashes.length - 1],
          batchCount: batchState.batches.length,
          batchTxHashes: txHashes,
        },
      });
      openModal('success');
    }
  }, [batchState, openModal]);

  const handleConfirmPaint = async () => {
    if (isRoundEnded) return;

    // Check if wallet is connected
    if (!address) {
      openModal('wallet');
      return;
    }

    // Check if wallet is on the correct network, auto-switch/add if needed
    if (isWrongNetwork) {
      await ensureCorrectNetwork();
      return;
    }

    // Check if user is registered (use chain data, not GraphQL)
    if (!isRegisteredOnChain) {
      console.log('[Confirm Paint] User not registered, opening registration modal...');
      // Save pending purchase data snapshot before opening modal
      if (xs.length > 0) {
        pendingPurchaseRef.current = { xs: [...xs], ys: [...ys], hexColors: [...hexColors], totalFee: 0n };
        setHasPendingPurchase(true);
      }
      openModal('register');
      return;
    }

    if (xs.length === 0) return;

    // Input validation (applies to ALL paths: single-batch and multi-batch)
    if (xs.length !== ys.length || xs.length !== hexColors.length) {
      console.error('[Confirm Paint] Array length mismatch!', { xs: xs.length, ys: ys.length, colors: hexColors.length });
      alert(`数据错误：坐标和颜色数量不匹配！xs=${xs.length}, ys=${ys.length}, colors=${hexColors.length}`);
      return;
    }
    if (hexColors.some(c => !c || !c.startsWith('#'))) {
      console.error('[Confirm Paint] Invalid colors detected!', hexColors);
      alert('数据错误：检测到无效的颜色值！');
      return;
    }

    // Multi-batch path: split into batches and open progress modal
    // (useBatchQueue handles per-batch fee queries internally)
    if (xs.length > BATCH_SIZE) {
      console.log('[Confirm Paint] Entering batch mode', { pixels: xs.length, batchSize: BATCH_SIZE });
      setIsFeeLoading(false); // defensive reset
      setIsBatchModalOpen(true);
      startBatchQueue(xs, ys, hexColors, chainId);
      return;
    }

    // Single-batch path: query fee on-demand (chunked to avoid RPC gas limit)
    setIsFeeLoading(true);
    let totalFee: bigint;
    try {
      totalFee = await fetchBatchFee(xs, ys, chainId);
      setCalculatedFee(totalFee);
    } catch (error) {
      console.error('[Fee Query] Failed:', error);
      alert('无法计算费用，请检查网络连接后重试');
      setIsFeeLoading(false);
      return;
    }
    setIsFeeLoading(false);

    console.log('[Confirm Paint]', {
      pixels: xs.length,
      totalFeeWei: totalFee.toString(),
      totalFeePAS: (Number(totalFee) / 1e18).toFixed(6),
    });

    batchBuyPixels(xs, ys, hexColors, totalFee);
  };

  const handleRefImageUpload = (dataUrl: string) => {
    setRefImage(dataUrl);
    // Place at center of current canvas viewport in grid coordinates
    const { scale, offset, containerSize } = useCanvasStore.getState();
    const gridX = (containerSize.width / 2 - offset.x) / scale;
    const gridY = (containerSize.height / 2 - offset.y) / scale;
    const size = 100;
    setRefPos({ x: gridX - size / 2, y: gridY - size / 2 });
    setRefSize({ w: size, h: size });
  };

  // Calculate pending pixel count and total cost (from chain)
  const pendingPixelCount = pendingChanges.size;
  const isConfirmingPaint = isTxPending || isTxConfirming || isFeeLoading || batchState.isPreparing;
  const isCurrentRoundEnded = gameState.isFomoActive && gameState.roundTimeLeft === 0;
  const isRoundEnded = isViewingHistory || isCurrentRoundEnded;

  return (
    <div className="flex-1 flex overflow-hidden relative min-h-0">
      {/* Main Canvas Area with Rulers (CSS Grid) */}
      <div className="flex-1 relative grid grid-cols-1 grid-rows-1 md:grid-cols-[30px_1fr] md:grid-rows-[24px_1fr]">
        {/* Ruler corner (top-left) - hidden on mobile */}
        <div className="bg-[#f8f9fa] border-b border-r border-gray-200 hidden md:block" />
        {/* Horizontal ruler (top) - hidden on mobile */}
        <div className="hidden md:block border-b border-gray-200">
          <CanvasRuler axis="horizontal" />
        </div>
        {/* Vertical ruler (left) - hidden on mobile */}
        <div className="hidden md:block border-r border-gray-200">
          <CanvasRuler axis="vertical" />
        </div>
        {/* Canvas + overlays */}
        <div className="relative">
        <GameCanvas
          pixels={pixels}
          onPaint={handleCanvasPaint}
          selectedColor={selectedColor}
          onPixelSelect={setSelectedPixel}
          currentTool={currentTool}
          brushSize={brushSize}
          selectedPixel={selectedPixel}
          onPixelPositionChange={handlePixelPositionChange}
          pixelViewMode={pixelViewMode}
          heatmapPixels={heatmapPixels}
          isRoundEnded={isRoundEnded}
          onEyedrop={handleEyedrop}
          refImageSrc={refImage}
          refPos={refPos}
          refSize={refSize}
        />


        {/* Canvas Loading Overlay */}
        {isTransitioning && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-white/50 dark:bg-black/50 backdrop-blur-[2px] pointer-events-none">
            <div className="flex flex-col items-center gap-2">
              <span className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full"></span>
              <span className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Loading Round #{effectiveRoundId.toString()}...
              </span>
            </div>
          </div>
        )}

        {/* Round Selector */}
        <RoundSelector
          currentRoundId={gameState.roundId}
          selectedRoundId={effectiveRoundId}
          isViewingHistory={isViewingHistory}
          isCurrentRoundEnded={isCurrentRoundEnded}
          roundList={roundList}
          paintersPerRound={paintersPerRound}
          onSelectRound={(roundId) => {
            const targetRound = roundId ?? gameState.roundId;
            if (pendingChanges.size > 0 && targetRound !== effectiveRoundId) {
              setPendingRoundSwitch(targetRound);
            } else {
              setSelectedRoundId(roundId);
            }
          }}
          isHistoryOpen={isHistoryOpen}
          onToggleHistory={() => setIsHistoryOpen(!isHistoryOpen)}
        />

        {/* Toolbar - hidden in heatmap mode */}
        {pixelViewMode === 'ALL' && !isRoundEnded && (
          <ToolBar
            currentTool={currentTool}
            setTool={setCurrentTool}
            brushSize={brushSize}
            setBrushSize={setBrushSize}
            selectedColor={selectedColor}
            setSelectedColor={setSelectedColor}
            refImage={refImage}
            onRefImageUpload={handleRefImageUpload}
            onColorPickerOpen={() => setIsColorPickerOpen(true)}
            onRefImageRemove={() => setRefImage(null)}
          />
        )}

        {/* Zoom Controls */}
        <ZoomControls
          onZoomIn={() => useCanvasStore.getState().zoomIn()}
          onZoomOut={() => useCanvasStore.getState().zoomOut()}
          onCenterView={() => useCanvasStore.getState().centerView()}
          pixelViewMode={pixelViewMode}
          setPixelViewMode={setPixelViewMode}
        />

        {/* Heatmap Legend */}
        {pixelViewMode === 'HEATMAP' && (
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 pointer-events-none">
            <HeatmapLegend />
          </div>
        )}

        {/* Pixel Info Popup */}
        {selectedPixel && popupPosition && (
          <PixelInfoPopup
            pixel={selectedPixel}
            position={popupPosition}
            onClose={() => setSelectedPixel(null)}
          />
        )}

        {/* Reference Image Overlay — inside canvas container for correct coordinate space */}
        {refImage && (
          <ReferenceOverlay
            refImage={refImage}
            refPos={refPos}
            setRefPos={setRefPos}
            refSize={refSize}
            setRefSize={setRefSize}
            refOpacity={refOpacity}
            setRefOpacity={setRefOpacity}
            onClose={() => setRefImage(null)}
          />
        )}

        {/* Minimap */}
        <CanvasMinimap pixels={pixels} />

        </div>{/* end canvas + overlays inner div */}
      </div>{/* end grid */}

      {/* Color Picker Modal — outside canvas container to avoid zoom interference */}
      {isColorPickerOpen && (
        <ColorPicker
          selectedColor={selectedColor}
          setSelectedColor={setSelectedColor}
          onClose={() => setIsColorPickerOpen(false)}
        />
      )}


      {/* Game Sidebar */}
      <GameSidebar
        gameState={gameState}
        pendingPixelCount={pendingPixelCount}
        totalCost={calculatedFee}
        isFeeLoading={isFeeLoading}
        isConfirmingPaint={isConfirmingPaint}
        isRoundEnded={isRoundEnded}
        isViewingHistory={isViewingHistory}
        effectiveRoundId={effectiveRoundId}
        onConfirmPaint={handleConfirmPaint}
        onClearPending={clearPending}
        totalPainters={totalPainters}
      />

      {/* Batch Progress Modal */}
      {isBatchModalOpen && batchState.batches.length > 0 && (
        <BatchProgressModal
          batches={batchState.batches}
          totalPixels={batchState.totalPixels}
          totalFee={batchState.totalFee}
          onRetryBatch={retryBatch}
          onRetryAll={retryAll}
          onCancel={cancelBatch}
          onClose={handleBatchModalClose}
        />
      )}

      {/* Round Switch Confirmation Modal */}
      {pendingRoundSwitch !== null && (
        <RoundSwitchConfirmModal
          pendingCount={pendingChanges.size}
          targetRound={pendingRoundSwitch}
          onConfirm={() => {
            clearPending();
            setSelectedRoundId(pendingRoundSwitch === gameState.roundId ? null : pendingRoundSwitch);
            setPendingRoundSwitch(null);
          }}
          onCancel={() => setPendingRoundSwitch(null)}
        />
      )}
    </div>
  );
}
