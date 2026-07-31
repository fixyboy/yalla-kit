"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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

const MIN_PASSWORD_LENGTH = 8;
const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // matches the bucket limit (0010)

/**
 * Avatar upload into the public "avatars" bucket (one file per user,
 * replaced on every change). The public URL lands in profiles.avatar_url
 * with a cache-buster so the sidebar updates immediately.
 */
export function AvatarForm({
  email,
  avatarUrl,
}: {
  email: string;
  avatarUrl: string | null;
}) {
  const t = useTranslations("settings");
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_AVATAR_BYTES) {
      toast.error(t("avatarTooLarge"));
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const extension = file.type === "image/png" ? "png" : "jpg";
      const path = `${user.id}/avatar.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (uploadError) {
        toast.error(t("avatarUploadError"));
        return;
      }

      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      const url = `${data.publicUrl}?v=${Date.now()}`;
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ avatar_url: url })
        .eq("user_id", user.id);
      if (profileError) {
        toast.error(t("saveError"));
        return;
      }

      toast.success(t("saved"));
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Avatar className="size-12">
          {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
          <AvatarFallback>{email.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">{t("avatarLabel")}</p>
          <p className="text-xs text-muted-foreground">{t("avatarHint")}</p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFile}
      />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? t("avatarUploading") : t("avatarChange")}
      </Button>
    </div>
  );
}

/** Updates profiles.full_name (allowed by RLS for the own row). */
export function ProfileNameForm({ initialName }: { initialName: string }) {
  const t = useTranslations("settings");
  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      return;
    }

    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim() || null })
      .eq("user_id", user.id);

    setSaving(false);
    if (error) {
      toast.error(t("saveError"));
      return;
    }
    toast.success(t("saved"));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <Label htmlFor="full-name">{t("nameLabel")}</Label>
      <div className="flex gap-2">
        <Input
          id="full-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t("namePlaceholder")}
        />
        <Button type="submit" variant="outline" disabled={saving}>
          {t("save")}
        </Button>
      </div>
    </form>
  );
}

/**
 * Changes the sign-in email. Supabase sends a confirmation link to BOTH
 * addresses by default; the change applies once confirmed.
 */
export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const t = useTranslations("settings");
  const [email, setEmail] = useState(currentEmail);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (email === currentEmail) return;
    setSaving(true);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ email });

    setSaving(false);
    if (error) {
      toast.error(t("saveError"));
      return;
    }
    toast.success(t("emailChangeSent"));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <Label htmlFor="account-email">{t("emailLabel")}</Label>
      <div className="flex gap-2">
        <Input
          id="account-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          dir="ltr"
        />
        <Button
          type="submit"
          variant="outline"
          disabled={saving || email === currentEmail}
        >
          {t("save")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("emailChangeHint")}</p>
    </form>
  );
}

/**
 * Sets a new password on the current session. For users who signed up via
 * magic link or OAuth this CREATES their password sign-in.
 */
export function ChangePasswordForm() {
  const t = useTranslations("settings");
  const tAuth = useTranslations("auth");
  const [password, setPassword] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < MIN_PASSWORD_LENGTH) {
      toast.error(tAuth("passwordTooShort", { min: MIN_PASSWORD_LENGTH }));
      return;
    }
    setSaving(true);

    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password });

    setSaving(false);
    if (error) {
      toast.error(t("saveError"));
      return;
    }
    setPassword("");
    toast.success(tAuth("passwordUpdated"));
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <Label htmlFor="account-password">{t("passwordLabel")}</Label>
      <div className="flex gap-2">
        <Input
          id="account-password"
          type="password"
          required
          minLength={MIN_PASSWORD_LENGTH}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          dir="ltr"
        />
        <Button type="submit" variant="outline" disabled={saving}>
          {t("save")}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{t("passwordHint")}</p>
    </form>
  );
}

/** Permanent account deletion behind a confirmation dialog. */
export function DeleteAccountSection() {
  const t = useTranslations("settings");
  const router = useRouter();
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch("/api/app/delete-account", { method: "POST" });
    setDeleting(false);

    if (res.status === 501) {
      toast.error(t("deleteNotConfigured"));
      return;
    }
    if (!res.ok) {
      toast.error(t("saveError"));
      return;
    }

    toast.success(t("deleted"));
    router.push("/");
    router.refresh();
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm font-medium">{t("deleteTitle")}</p>
        <p className="text-xs text-muted-foreground">{t("deleteWarning")}</p>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" size="sm" disabled={deleting}>
            {t("deleteButton")}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("deleteConfirmTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteConfirmBody")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("deleteCancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t("deleteConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
