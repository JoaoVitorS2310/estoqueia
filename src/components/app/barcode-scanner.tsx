"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Keyboard, ScanBarcode, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type DetectorResult = { rawValue: string };
type DetectorLike = {
  detect: (source: HTMLVideoElement) => Promise<DetectorResult[]>;
};
type DetectorConstructor = new (options?: { formats?: string[] }) => DetectorLike;

function getDetector(): DetectorConstructor | null {
  if (typeof window === "undefined") return null;
  return (window as unknown as { BarcodeDetector?: DetectorConstructor }).BarcodeDetector ?? null;
}

function beep() {
  try {
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 880;
    gain.gain.value = 0.06;
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.09);
    setTimeout(() => ctx.close().catch(() => {}), 200);
  } catch {
    // som é opcional
  }
}

export function BarcodeScanner({
  open,
  onOpenChange,
  onDetect,
  title = "Escanear código de barras",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDetect: (code: string) => void;
  title?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const timerRef = useRef<number | null>(null);
  const handledRef = useRef(false);
  const [status, setStatus] = useState<"starting" | "scanning" | "error">("starting");
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    if (!open) return;
    handledRef.current = false;
    setStatus("starting");
    setError(null);
    setManual("");
    setShowManual(false);

    let cancelled = false;

    const stopAll = () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      controlsRef.current?.stop();
      controlsRef.current = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      if (videoRef.current) videoRef.current.srcObject = null;
    };

    const finish = (code: string) => {
      if (handledRef.current) return;
      handledRef.current = true;
      beep();
      if (navigator.vibrate) navigator.vibrate(60);
      stopAll();
      onDetect(code.trim());
      onOpenChange(false);
    };

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador não permite acesso à câmera. Digite o código manualmente.");
        setStatus("error");
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setStatus("scanning");

        const Detector = getDetector();
        if (Detector) {
          const ctor = Detector as unknown as {
            getSupportedFormats?: () => Promise<string[]>;
          };
          let supported: string[] = [];
          if (typeof ctor.getSupportedFormats === "function") {
            try {
              supported = await ctor.getSupportedFormats();
            } catch {
              supported = [];
            }
          }
          const preferred = ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "itf", "qr_code"];
          const formats: string[] =
            supported.length > 0
              ? preferred.filter((format) => supported.includes(format))
              : preferred;
          const detector = new Detector({ formats });
          timerRef.current = window.setInterval(async () => {
            const video = videoRef.current;
            if (!video || video.readyState < 2 || handledRef.current) return;
            try {
              const results = await detector.detect(video);
              if (results[0]?.rawValue) finish(results[0].rawValue);
            } catch {
              // frames sem código são normais
            }
          }, 280);
          return;
        }

        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const reader = new BrowserMultiFormatReader();
        const controls = await reader.decodeFromVideoDevice(
          undefined,
          videoRef.current ?? undefined,
          (result) => {
            if (result) finish(result.getText());
          },
        );
        if (cancelled) {
          controls.stop();
          return;
        }
        controlsRef.current = controls;
      } catch (cameraError) {
        const name = cameraError instanceof Error ? cameraError.name : "";
        setError(
          name === "NotAllowedError"
            ? "Permissão de câmera negada. Libere a câmera nas configurações do navegador ou digite o código."
            : name === "NotFoundError"
              ? "Nenhuma câmera encontrada neste dispositivo. Digite o código manualmente."
              : "Não foi possível abrir a câmera. Verifique se o site está em HTTPS e tente novamente.",
        );
        setStatus("error");
      }
    };

    void start();

    return () => {
      cancelled = true;
      stopAll();
    };
  }, [open, onDetect, onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ScanBarcode className="size-5 text-brand-600" /> {title}
          </DialogTitle>
          <DialogDescription>
            Aponte a câmera para o código de barras. A leitura acontece no seu aparelho.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 px-5 pb-5 sm:px-6">
          <div className="relative overflow-hidden rounded-2xl bg-ink">
            <video
              ref={videoRef}
              muted
              playsInline
              className={cn("aspect-[4/3] w-full object-cover transition-opacity", status === "scanning" ? "opacity-100" : "opacity-40")}
            />
            <div className="pointer-events-none absolute inset-0 grid place-items-center">
              <div className="relative h-[46%] w-[78%]">
                <span className="absolute left-0 top-0 size-7 rounded-tl-lg border-l-2 border-t-2 border-lime" />
                <span className="absolute right-0 top-0 size-7 rounded-tr-lg border-r-2 border-t-2 border-lime" />
                <span className="absolute bottom-0 left-0 size-7 rounded-bl-lg border-b-2 border-l-2 border-lime" />
                <span className="absolute bottom-0 right-0 size-7 rounded-br-lg border-b-2 border-r-2 border-lime" />
                <span
                  className="absolute inset-x-1 top-1/2 h-0.5 bg-lime/80"
                  style={{ animation: "scanline 2s ease-in-out infinite alternate" }}
                />
              </div>
            </div>
            {status === "starting" ? (
              <div className="absolute inset-0 grid place-items-center bg-ink/60 text-white">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <span className="size-4 animate-spin rounded-full border-2 border-white/70 border-t-transparent" />
                  Abrindo a câmera…
                </div>
              </div>
            ) : null}
            {status === "error" ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-ink/85 px-6 text-center text-white">
                <TriangleAlert className="size-6 text-lime" />
                <p className="text-xs leading-relaxed text-white/80">{error}</p>
              </div>
            ) : null}
          </div>

          <style>{`@keyframes scanline { from { transform: translateY(-38px); opacity:.4 } to { transform: translateY(38px); opacity:1 } }`}</style>

          {showManual ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                if (manual.trim().length >= 3) {
                  onDetect(manual.trim());
                  onOpenChange(false);
                }
              }}
              className="flex gap-2"
            >
              <Input
                autoFocus
                value={manual}
                onChange={(event) => setManual(event.target.value)}
                placeholder="Digite o código de barras"
                inputMode="numeric"
                aria-label="Código de barras"
              />
              <Button type="submit" disabled={manual.trim().length < 3}>
                Usar
              </Button>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowManual(true)}
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-700 hover:underline"
              >
                <Keyboard className="size-3.5" /> Digitar código manualmente
              </button>
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <Camera className="size-3" /> HTTPS necessário
              </span>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
