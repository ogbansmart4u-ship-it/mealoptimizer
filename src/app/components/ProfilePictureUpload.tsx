import React, { useRef, useState } from "react";
import { Camera, Upload, User, X, Check, Loader2, Crown, Zap, Sparkles, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router";
import { useUser } from "../contexts/UserContext";
import { useAuth } from "../contexts/AuthContext";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "./ui/dialog";
import { uploadUserAvatar } from "../../lib/avatarStorage";
import { getSubscriptionStatus } from "../../lib/payment";
import { isFounderEmail } from "../../lib/freemiumGates";
import { toast } from "sonner";
import { triggerHaptic } from "../utils/celebration";

export default function ProfilePictureUpload() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { profile, profilePicture, setProfilePicture, updateProfile } = useUser();
  const [showDialog, setShowDialog] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const subStatus = getSubscriptionStatus(profile?.id);
  const isFounder = isFounderEmail(user?.email || profile?.email);
  const isPro = Boolean(
    isFounder || profile?.isPro || profile?.plan === "pro" || profile?.plan === "family" || subStatus.isPro
  );

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSavePhoto = async () => {
    if (!selectedFile && !previewImage) return;

    setIsUploading(true);
    try {
      if (selectedFile) {
        const publicUrl = await uploadUserAvatar(selectedFile);
        setProfilePicture(publicUrl);
        updateProfile?.({ profilePicture: publicUrl });
      } else if (previewImage) {
        setProfilePicture(previewImage);
        updateProfile?.({ profilePicture: previewImage });
      }
      toast.success("Profile photo updated successfully!");
      setShowDialog(false);
      setPreviewImage(null);
      setSelectedFile(null);
    } catch {
      toast.error("Failed to upload avatar");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = () => {
    setProfilePicture(null);
    updateProfile?.({ profilePicture: "" });
    setPreviewImage(null);
    setSelectedFile(null);
    setShowDialog(false);
    toast.success("Profile photo removed");
  };

  const handleCancel = () => {
    setPreviewImage(null);
    setSelectedFile(null);
    setShowDialog(false);
  };

  const handleTakePhoto = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user" },
        });
        stream.getTracks().forEach((track) => track.stop());
      }
      cameraInputRef.current?.click();
    } catch {
      cameraInputRef.current?.click();
    }
  };

  return (
    <>
      {/* Profile Picture Trigger with Clean Non-Overlapping Plan Pill */}
      <div className="inline-flex items-center gap-2 shrink-0">
        {isPro ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic("medium");
              navigate("/upgrade");
            }}
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white rounded-full px-2.5 py-1 shadow-xs flex items-center gap-1 text-[10px] font-black tracking-wider uppercase cursor-pointer active:scale-95 transition-all whitespace-nowrap"
            title={isFounder ? "MealOptimiza Founder - Tap to view plan" : "MealOptimiza PRO Member - Tap to view plan"}
          >
            <Crown className="h-3 w-3 fill-current text-amber-100" />
            <span>{isFounder ? "FOUNDER" : "PRO"}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              triggerHaptic("medium");
              navigate("/upgrade");
            }}
            className="bg-[#164E3D] hover:bg-[#113E30] text-white rounded-full px-2 sm:px-2.5 py-1 shadow-xs flex items-center gap-1 text-[9.5px] sm:text-[10px] font-black tracking-wider uppercase border border-emerald-400/30 cursor-pointer active:scale-95 transition-all whitespace-nowrap shrink-0"
            title="Free Plan - Tap to Upgrade to PRO"
          >
            <Zap className="h-3 w-3 fill-current text-amber-300" />
            <span>Upgrade</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            triggerHaptic("light");
            setShowDialog(true);
          }}
          className={`relative rounded-full shadow-sm hover:shadow-md transition-all group cursor-pointer select-none bg-white dark:bg-[#171E1B] p-0.5 shrink-0 ${
            isPro
              ? "ring-2 ring-amber-400 ring-offset-2 ring-offset-stone-100 dark:ring-offset-[#171E1B]"
              : "ring-2 ring-[#164E3D]/40 ring-offset-1 ring-offset-stone-100 dark:ring-offset-[#171E1B] hover:ring-[#164E3D]"
          }`}
          title={isFounder ? "MealOptimiza Founder" : isPro ? "MealOptimiza PRO Member" : "Free Plan - Tap to manage photo or upgrade"}
          aria-label="Open profile photo and membership"
        >
          {profilePicture ? (
            <img
              src={profilePicture}
              alt="Profile"
              className="h-10 w-10 sm:h-11 sm:w-11 rounded-full object-cover"
            />
          ) : (
            <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center">
              <User className="h-5 w-5 text-[#1f7a8c] dark:text-emerald-400" />
            </div>
          )}
        </button>
      </div>

      {/* Profile Photo & Plan Management Modal */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="max-w-sm rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-xl font-black text-[#1f7a8c] text-center">
              Profile &amp; Membership
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500 text-center">
              Manage your synced profile picture and subscription plan.
            </DialogDescription>
          </DialogHeader>

          {/* Membership Status Card inside Modal */}
          <div
            onClick={() => {
              setShowDialog(false);
              navigate("/upgrade");
            }}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
              isPro
                ? "bg-gradient-to-r from-amber-500 to-amber-600 text-white border-amber-400 shadow-md"
                : "bg-gradient-to-r from-teal-50 to-emerald-50 border-teal-200 hover:border-teal-400 text-slate-800"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`p-2 rounded-xl shrink-0 ${
                  isPro ? "bg-white/20 text-white" : "bg-[#1f7a8c] text-white"
                }`}
              >
                {isPro ? <Crown size={16} /> : <Sparkles size={16} />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-black">
                    {isFounder
                      ? "MealOptimiza Founder 👑"
                      : isPro
                      ? "MealOptimiza PRO Active 👑"
                      : "Free Starter Plan"}
                  </span>
                </div>
                <p
                  className={`text-[11px] leading-tight mt-0.5 truncate ${
                    isPro ? "text-amber-100" : "text-slate-600"
                  }`}
                >
                  {isFounder
                    ? "Lifetime Founder access • All PRO & clinical tools unlocked"
                    : isPro
                    ? "Unlimited AI vision & Doctor reports active"
                    : "Tap to unlock unlimited AI scans & WhatsApp bot"}
                </p>
              </div>
            </div>

            <div className="shrink-0 flex items-center text-xs font-black gap-0.5">
              <span className={isPro ? "text-white" : "text-[#1f7a8c]"}>
                {isPro ? "Manage" : "Upgrade"}
              </span>
              <ArrowRight size={13} className={isPro ? "text-white" : "text-[#1f7a8c]"} />
            </div>
          </div>

          <div className="space-y-4 py-2">
            {/* Avatar Preview */}
            {(previewImage || profilePicture) && (
              <div className="flex justify-center">
                <div className="relative">
                  <img
                    src={previewImage || profilePicture || ""}
                    alt="Preview"
                    className={`w-36 h-36 rounded-full object-cover shadow-lg border-4 ${
                      isPro ? "border-amber-400" : "border-[#1f7a8c]"
                    }`}
                  />
                  {isPro && (
                    <div className="absolute bottom-1 right-1 bg-amber-500 text-white p-1.5 rounded-full shadow-md border-2 border-white">
                      <Crown size={14} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {!previewImage && !profilePicture && (
              <div className="flex justify-center">
                <div className="w-36 h-36 rounded-full bg-slate-100 border-4 border-dashed border-slate-300 flex items-center justify-center">
                  <User className="h-16 w-16 text-slate-400" />
                </div>
              </div>
            )}

            {/* Action Buttons */}
            {!previewImage && (
              <div className="space-y-2.5">
                <button
                  onClick={handleTakePhoto}
                  className="w-full bg-gradient-to-r from-[#1f7a8c] to-[#2a9d8f] text-white rounded-2xl py-3 hover:shadow-md transition-all flex items-center justify-center gap-2 font-bold text-xs cursor-pointer"
                >
                  <Camera className="h-4 w-4" />
                  <span>Take Photo</span>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border-2 border-[#164E3D] dark:border-emerald-500 text-[#164E3D] dark:text-emerald-400 rounded-2xl py-3 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 transition-all flex items-center justify-center gap-2 font-bold text-xs cursor-pointer"
                >
                  <Upload className="h-4 w-4" />
                  <span>Choose from Gallery</span>
                </button>

                {profilePicture && (
                  <button
                    onClick={handleRemovePhoto}
                    className="w-full border-2 border-rose-400 text-rose-600 rounded-2xl py-2.5 hover:bg-rose-50 transition-all flex items-center justify-center gap-2 font-bold text-xs cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                    <span>Remove Photo</span>
                  </button>
                )}
              </div>
            )}

            {/* Save/Cancel when preview is shown */}
            {previewImage && (
              <div className="space-y-2.5">
                <button
                  onClick={handleSavePhoto}
                  disabled={isUploading}
                  className="w-full bg-gradient-to-r from-[#1f7a8c] to-[#2a9d8f] text-white rounded-2xl py-3 hover:shadow-lg transition-all flex items-center justify-center gap-2 font-black text-xs cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading &amp; Syncing...
                    </span>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Save &amp; Sync Avatar</span>
                    </>
                  )}
                </button>

                <button
                  onClick={handleCancel}
                  disabled={isUploading}
                  className="w-full border-2 border-slate-300 text-slate-700 rounded-2xl py-2.5 hover:bg-slate-50 transition-all font-bold text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={handleFileSelect}
            className="hidden"
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
