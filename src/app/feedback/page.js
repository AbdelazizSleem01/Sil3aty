"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import "../../../i18n";
import {
  FaUser,
  FaBriefcase,
  FaCamera,
  FaEnvelope,
  FaStar,
  FaComment,
  FaSmile,
  FaRegStar,
} from "react-icons/fa";
import { IoMdSend } from "react-icons/io";

export default function FeedbackForm() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [userImage, setUserImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!name || !role || !email || !comment || !rating) {
      toast.error(t("allFieldsRequired"));
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("role", role);
      formData.append("email", email);
      formData.append("comment", comment);
      formData.append("rating", rating);

      if (userImage) {
        formData.append("userImage", userImage);
      }

      const response = await fetch("/api/feedback", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || t("failedToSubmit"));
      }

      const data = await response.json();
      toast.success(data.message || t("feedbackSubmitted"));

      setName("");
      setRole("");
      setEmail("");
      setComment("");
      setRating(0);
      setUserImage(null);
      setImagePreview("");
    } catch (error) {
      toast.error(error.message || t("failedToSubmit"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`min-h-[calc(100vh-4.5rem)] bg-gradient-to-br from-emerald-50 via-white to-green-50 flex items-center justify-center px-4 py-6 ${
        isRTL ? "font-arabic" : ""
      }`}
      dir={isRTL ? "rtl" : "ltr"}
    >
      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-emerald-100/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Side Brand + Avatar + Star Rating Panel */}
        <div className="md:col-span-5 bg-gradient-to-br from-emerald-600 via-green-600 to-emerald-700 text-white p-6 md:p-8 flex flex-col justify-between">
          <div className="flex items-center gap-3.5">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-sm shrink-0">
              <FaComment className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl md:text-2xl font-bold tracking-tight leading-tight">
                {t("shareYourFeedback")}
              </h1>
              <p className="text-emerald-100 text-xs sm:text-sm mt-0.5">{t("weValueYourOpinion")}</p>
            </div>
          </div>

          {/* Optional Profile Photo Uploader */}
          <div className="my-5 flex flex-col items-center">
            <label htmlFor="userImage" className="relative group cursor-pointer">
              <div className="w-20 h-20 rounded-full bg-white/15 border-2 border-dashed border-white/50 flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-105">
                {imagePreview ? (
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <FaCamera className="text-white/90 text-xl" />
                )}
              </div>
              <input
                type="file"
                id="userImage"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setUserImage(file);
                    const reader = new FileReader();
                    reader.onload = (ev) => setImagePreview(ev.target.result);
                    reader.readAsDataURL(file);
                  }
                }}
                className="sr-only"
              />
            </label>
            <p className="text-xs font-medium text-white mt-2">
              {t("profilePhoto")}{" "}
              <span className="text-emerald-200 font-normal">({t("optional") || "Optional"})</span>
            </p>
          </div>

          {/* Star Rating inside side panel */}
          <div className="rounded-2xl bg-white/10 border border-white/15 p-3.5">
            <p className="text-xs font-semibold text-emerald-50 mb-2 flex items-center gap-1.5">
              <FaStar className="text-amber-300" />
              {t("yourRating")}
            </p>
            <div className="flex items-center justify-between gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const isFilled = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-200 cursor-pointer ${
                      isFilled
                        ? "bg-amber-400 text-amber-950 shadow-md scale-105"
                        : "bg-white/15 text-white/70 hover:bg-white/25"
                    }`}
                  >
                    {isFilled ? <FaStar className="text-base" /> : <FaRegStar className="text-base" />}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-between text-[11px] text-emerald-100/90 mt-1.5 px-0.5">
              <span>{t("poor")}</span>
              <span>{t("excellent")}</span>
            </div>
          </div>

          <p className="pt-4 mt-4 border-t border-white/15 text-xs text-emerald-100 flex items-center gap-1.5">
            <FaSmile className="text-amber-300 shrink-0" />
            <span>{t("thankYouForHelping")}</span>
          </p>
        </div>

        {/* Form Panel */}
        <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-center">
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Row 1: Full Name + Role */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label
                  htmlFor="name"
                  className="text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"
                >
                  <FaUser className="text-emerald-600" />
                  {t("fullName")}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={`w-full h-11 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-none transition-all ${
                      isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                    }`}
                    placeholder={t("enterFullName")}
                    required
                  />
                  <FaUser
                    className={`absolute top-1/2 -translate-y-1/2 text-gray-400 text-xs ${
                      isRTL ? "right-3.5" : "left-3.5"
                    }`}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="role"
                  className="text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"
                >
                  <FaBriefcase className="text-emerald-600" />
                  {t("yourRole")}
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="role"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className={`w-full h-11 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-none transition-all ${
                      isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                    }`}
                    placeholder={t("rolePlaceholder")}
                    required
                  />
                  <FaBriefcase
                    className={`absolute top-1/2 -translate-y-1/2 text-gray-400 text-xs ${
                      isRTL ? "right-3.5" : "left-3.5"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Row 2: Email */}
            <div>
              <label
                htmlFor="email"
                className="text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"
              >
                <FaEnvelope className="text-emerald-600" />
                {t("emailAddress")}
              </label>
              <div className="relative">
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full h-11 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-none transition-all ${
                    isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                  }`}
                  placeholder={t("emailPlaceholder")}
                  required
                />
                <FaEnvelope
                  className={`absolute top-1/2 -translate-y-1/2 text-gray-400 text-xs ${
                    isRTL ? "right-3.5" : "left-3.5"
                  }`}
                />
              </div>
            </div>

            {/* Row 3: Comment */}
            <div>
              <label
                htmlFor="comment"
                className="text-xs font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5"
              >
                <FaComment className="text-emerald-600" />
                {t("yourFeedback")}
              </label>
              <div className="relative">
                <textarea
                  id="comment"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  className={`w-full py-3 text-sm border border-gray-200 rounded-xl bg-gray-50 focus:bg-white focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500 focus:outline-none transition-all resize-none ${
                    isRTL ? "pr-10 pl-3" : "pl-10 pr-3"
                  }`}
                  placeholder={t("shareThoughts")}
                  required
                />
                <FaComment
                  className={`absolute top-3.5 text-gray-400 text-xs ${
                    isRTL ? "right-3.5" : "left-3.5"
                  }`}
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700 text-white rounded-xl text-sm font-semibold shadow-md hover:shadow-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-sm" />
                  <span>{t("submitting")}</span>
                </>
              ) : (
                <>
                  <IoMdSend className="text-base" />
                  <span>{t("submitFeedback")}</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}