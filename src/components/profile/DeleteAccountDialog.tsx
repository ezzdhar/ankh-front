"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { useTranslation } from "@/i18n/hooks";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useProfile } from "@/hooks/useProfile";

export function DeleteAccountDialog() {
  const { t } = useTranslation("profile");
  const { deleteAccount } = useProfile();
  const [open, setOpen] = useState(false);

  const handleConfirm = () => {
    deleteAccount.mutate(undefined, {
      onSuccess: () => setOpen(false),
    });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        // Don't allow closing the dialog while the request is running
        if (!deleteAccount.isPending) setOpen(value);
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="w-full flex items-center justify-center gap-2 h-11 text-sm font-medium text-[#A32020] border border-[#A32020]/40 rounded-full hover:bg-[#A32020]/5 transition-colors cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          {t("deleteAccount.button")}
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-md bg-[#FFF8EF]">
        <DialogHeader className="items-center text-center sm:text-center">
          <div className="w-14 h-14 rounded-full bg-[#A32020]/10 flex items-center justify-center mb-2">
            <AlertTriangle className="w-7 h-7 text-[#A32020]" />
          </div>
          <DialogTitle className="text-xl font-bold text-[#3A0F0E]">
            {t("deleteAccount.title")}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#3A0F0E]/70 leading-relaxed">
            {t("deleteAccount.description")}
          </DialogDescription>
        </DialogHeader>

        <ul className="text-sm text-[#3A0F0E]/80 space-y-1.5 bg-[#A32020]/5 border border-[#A32020]/15 rounded-lg p-4 list-disc ps-8">
          <li>{t("deleteAccount.items.orders")}</li>
          <li>{t("deleteAccount.items.addresses")}</li>
          <li>{t("deleteAccount.items.favorites")}</li>
          <li>{t("deleteAccount.items.reviews")}</li>
        </ul>

        <DialogFooter className="flex-row gap-3 sm:gap-3">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              disabled={deleteAccount.isPending}
              className="flex-1 h-11 border! border-[#5C2C28]! bg-transparent hover:bg-white! text-[#5C2C28] text-sm font-medium rounded-full"
            >
              {t("deleteAccount.cancel")}
            </Button>
          </DialogClose>
          <Button
            type="button"
            onClick={handleConfirm}
            isLoading={deleteAccount.isPending}
            disabled={deleteAccount.isPending}
            className="flex-1 h-11 bg-[#A32020]! hover:bg-[#8A1A1A]! text-white text-sm font-medium rounded-full"
          >
            {t("deleteAccount.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
