'use client';

import { Toast, ToastClose, ToastDescription, ToastRegion, ToastTitle } from "@ui-sdk/react/toast";
import { XIcon } from "./icons";

export default function ToastProvider() {
  return (
    <ToastRegion
      side="bottom"
      align="end"
      maxVisible={3}
      className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 w-[min(360px,calc(100vw-2rem))] pointer-events-none"
    >
      {() => (
        <Toast className="openrise-toast pointer-events-auto flex items-start justify-between gap-3 p-4 bg-[#1c1c1b]/95 backdrop-blur-md border border-[rgba(249,233,0,0.35)] text-foreground shadow-[0_16px_40px_-10px_rgba(0,0,0,0.9)]">
          <div className="min-w-0 flex-1">
            <ToastTitle className="text-sm font-semibold text-foreground" />
            <ToastDescription className="text-xs text-[#a2aba5] mt-1 leading-relaxed" />
          </div>
          <ToastClose
            aria-label="Dismiss notification"
            className="shrink-0 w-11 h-11 flex items-center justify-center text-slate hover:text-foreground focus-visible:outline-2 focus-visible:outline-lemon active:scale-[0.97] transition-[color,transform] duration-150"
          >
            <XIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </ToastClose>
        </Toast>
      )}
    </ToastRegion>
  );
}
