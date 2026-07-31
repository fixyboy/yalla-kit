"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function AdminDeleteButton({
  action,
  targetId,
  triggerLabel,
  title,
  description,
  cancelLabel,
  confirmLabel,
  pendingLabel,
  errorLabel,
  confirmationText,
  confirmationLabel,
}: {
  action: (formData: FormData) => Promise<void>;
  targetId: string;
  triggerLabel: string;
  title: string;
  description: string;
  cancelLabel: string;
  confirmLabel: string;
  pendingLabel: string;
  errorLabel: string;
  confirmationText?: string;
  confirmationLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [typedConfirmation, setTypedConfirmation] = useState("");
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();
  const matches =
    confirmationText === undefined || typedConfirmation === confirmationText;

  function handleConfirm(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!matches || pending) return;
    setError(false);

    startTransition(async () => {
      const formData = new FormData();
      formData.set("id", targetId);
      if (confirmationText !== undefined) {
        formData.set("confirmation", typedConfirmation);
      }

      try {
        await action(formData);
        setOpen(false);
        setTypedConfirmation("");
      } catch {
        setError(true);
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="destructive" size="sm">
          {triggerLabel}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        {confirmationText !== undefined && confirmationLabel && (
          <div className="space-y-2">
            <Label htmlFor={`confirm-${targetId}`}>{confirmationLabel}</Label>
            <Input
              id={`confirm-${targetId}`}
              value={typedConfirmation}
              onChange={(event) => setTypedConfirmation(event.target.value)}
              dir="ltr"
              autoComplete="off"
            />
          </div>
        )}

        {error && <p className="text-sm text-destructive">{errorLabel}</p>}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={!matches || pending}
            onClick={handleConfirm}
          >
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
