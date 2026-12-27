"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { updateProfile, uploadAvatar } from "@/app/actions/auth";
import type { AuthResult } from "@/lib/auth/errors";
import { IconCheck, IconLoader } from "@/components/shared/Icons";

const initialState = { success: false, error: "" } as AuthResult;

type Props = {
  defaultName: string;
  defaultPhone: string;
  avatarUrl: string | null;
};

export function ProfileForm({ defaultName, defaultPhone, avatarUrl }: Props) {
  const t = useTranslations("profile");
  const locale = useLocale();
  const router = useRouter();
  const [state, action, pending] = useActionState(updateProfile, initialState);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(avatarUrl);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const blobUrlRef = useRef<string | null>(null);

  const [fileError, setFileError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state?.success) {
      router.refresh();
      window.dispatchEvent(new Event("la-auth-profile-updated"));
    }
  }, [state, router]);

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg", "image/webp", "image/gif"].includes(file.type)) {
      setFileError(t("avatarTypeError"));
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setFileError(t("avatarSizeError"));
      return;
    }

    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
    }
    const nextBlobUrl = URL.createObjectURL(file);
    blobUrlRef.current = nextBlobUrl;

    setFileError(null);
    setAvatarFile(file);
    setAvatarPreview(nextBlobUrl);
  }

  const [avatarState, avatarAction, avatarPending] = useActionState(
    async (_prev: AuthResult | null, formData: FormData) => {
      if (!avatarFile) return { success: false, error: "" } as AuthResult;
      formData.set("avatar", avatarFile);
      const result = await uploadAvatar(_prev, formData);
      if (result.success) {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
          blobUrlRef.current = null;
        }
        setAvatarFile(null);
        if (fileRef.current) {
          fileRef.current.value = "";
        }
        if (result.data?.message) {
          setAvatarPreview(result.data.message);
        }
        router.refresh();
        window.dispatchEvent(new Event("la-auth-profile-updated"));
      }
      return result;
    },
    initialState,
  );

  return (
    <div className="space-y-8">
      {/* Avatar upload */}
      <form action={avatarAction} className="space-y-4 border-b border-border pb-6">
        <input type="hidden" name="locale" value={locale} />
        <label className="block text-sm font-semibold text-fg">{t("avatarLabel")}</label>

        <div className="flex flex-wrap items-center gap-4">
          {avatarPreview && (
            <Image
              src={avatarPreview}
              alt={t("avatarAlt")}
              width={72}
              height={72}
              unoptimized={avatarPreview.startsWith("data:") || avatarPreview.startsWith("blob:")}
              className="h-18 w-18 rounded-full object-cover ring-2 ring-border"
            />
          )}

          <input
            ref={fileRef}
            name="avatar"
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileChange}
            className="block w-full max-w-xs text-sm text-muted file:mr-3 file:cursor-pointer file:rounded-xl file:border-0 file:bg-primary-subtle file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary hover:file:bg-primary/15"
          />
        </div>

        {avatarFile && (
          <button
            type="submit"
            disabled={avatarPending}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-all duration-150 hover:bg-primary-deep active:scale-[0.98] active:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-80"
          >
            {avatarPending ? (
              <>
                <IconLoader className="h-3.5 w-3.5 shrink-0 animate-spin" />
                <span>{t("uploadingAvatar")}</span>
              </>
            ) : (
              <span>{t("avatarChange")}</span>
            )}
          </button>
        )}

        {fileError && (
          <p className="text-sm text-destructive" role="alert">
            {fileError}
          </p>
        )}

        {avatarState?.success === false && avatarState.error && (
          <p className="text-sm text-destructive" role="alert">
            {avatarState.error}
          </p>
        )}

        {avatarState?.success && !avatarFile && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-subtle px-4 py-3 text-sm font-medium text-success"
          >
            <IconCheck className="h-4 w-4 shrink-0" />
            <span>{t("avatarSaved")}</span>
          </div>
        )}
      </form>

      {/* Profile fields */}
      <form action={action} className="space-y-5">
        <input type="hidden" name="locale" value={locale} />
        <div>
          <label htmlFor="full_name" className="mb-1.5 block text-sm font-semibold text-fg">
            {t("fullNameLabel")}
          </label>
          <input
            id="full_name"
            name="full_name"
            type="text"
            defaultValue={defaultName}
            required
            minLength={2}
            className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="phone" className="mb-1.5 block text-sm font-semibold text-fg">
            {t("phoneLabel")}
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            defaultValue={defaultPhone}
            pattern="[\d\s+\-()]{7,20}"
            className="w-full rounded-xl border border-border bg-bg px-4 py-3 text-sm text-fg transition-colors focus:border-primary focus:outline-none"
          />
        </div>

        {state?.success === false && (state.error || state.field === "phone") && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/30 bg-destructive-subtle px-4 py-3 text-sm font-medium text-destructive"
          >
            {state.field === "phone" ? t("phoneError") : state.error}
          </div>
        )}

        {state?.success && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-success/30 bg-success-subtle px-4 py-3 text-sm font-medium text-success"
          >
            <IconCheck className="h-4 w-4 shrink-0" />
            <span>{t("saved")}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={pending}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all duration-150 hover:bg-primary-deep active:scale-[0.98] active:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-80"
        >
          {pending ? (
            <>
              <IconLoader className="h-4 w-4 shrink-0 animate-spin" />
              <span>{t("saving")}</span>
            </>
          ) : (
            <span>{t("save")}</span>
          )}
        </button>
      </form>
    </div>
  );
}
