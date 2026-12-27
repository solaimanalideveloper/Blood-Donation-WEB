"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Button } from "@/components/ui/button";

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  pending = false,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(nextOpen) => !pending && onOpenChange(nextOpen)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-[80] bg-[#172B43]/45 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <AlertDialog.Viewport className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto p-4">
          <AlertDialog.Popup className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_80px_rgba(23,43,67,0.24)] outline-none transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 sm:p-6">
            <AlertDialog.Title className="text-lg font-bold tracking-tight text-[#172B43]">
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-sm leading-6 text-slate-500">
              {description}
            </AlertDialog.Description>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AlertDialog.Close
                render={
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    className="h-10 rounded-xl px-4"
                  />
                }
              >
                Cancel
              </AlertDialog.Close>
              <Button
                type="button"
                disabled={pending}
                onClick={onConfirm}
                className={`h-10 rounded-xl px-4 text-white ${
                  destructive
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-[#E54855] hover:bg-[#ce3947]"
                }`}
              >
                {pending ? "Please wait..." : confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
