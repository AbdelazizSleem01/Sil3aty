"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Heart,
  Bookmark,
  Share2,
  MessageSquare,
  Send,
  Edit3,
  Check,
  ShoppingBag,
} from "lucide-react";

function decodeEntities(str) {
  return String(str || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function getSafeHref(rawHref) {
  const href = decodeEntities(rawHref).trim();
  if (/^(https?:\/\/|\/|mailto:|tel:)/i.test(href)) return href;
  return null;
}

function renderInline(html, keyPrefix = "in") {
  const tokenRe =
    /(<a\b[^>]*>[\s\S]*?<\/a>|<(?:strong|b)\b[^>]*>[\s\S]*?<\/(?:strong|b)>|<(?:em|i)\b[^>]*>[\s\S]*?<\/(?:em|i)>|<u\b[^>]*>[\s\S]*?<\/u>|<br\s*\/?>)/gi;
  const parts = String(html || "").split(tokenRe);

  return parts.map((part, idx) => {
    if (!part) return null;
    const key = `${keyPrefix}-${idx}`;

    if (/^<br\s*\/?>$/i.test(part)) {
      return <br key={key} />;
    }

    const linkMatch = part.match(/^<a\b([^>]*)>([\s\S]*?)<\/a>$/i);
    if (linkMatch) {
      const attrs = linkMatch[1] || "";
      const inner = linkMatch[2] || "";
      const hrefMatch = attrs.match(/href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
      const safeHref = getSafeHref(hrefMatch?.[1] || hrefMatch?.[2] || hrefMatch?.[3] || "");
      if (safeHref) {
        const isExternal = /^https?:\/\//i.test(safeHref);
        return (
          <a
            key={key}
            href={safeHref}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
            className="text-primary underline underline-offset-4 hover:text-primary/80 font-medium transition-colors"
          >
            {renderInline(inner, `${key}-a`)}
          </a>
        );
      }
      return <span key={key}>{renderInline(inner, `${key}-span`)}</span>;
    }

    const strongMatch = part.match(/^<(?:strong|b)\b[^>]*>([\s\S]*?)<\/(?:strong|b)>$/i);
    if (strongMatch) {
      return (
        <strong key={key} className="font-bold text-gray-900">
          {renderInline(strongMatch[1], `${key}-b`)}
        </strong>
      );
    }

    const emMatch = part.match(/^<(?:em|i)\b[^>]*>([\s\S]*?)<\/(?:em|i)>$/i);
    if (emMatch) {
      return (
        <em key={key} className="italic">
          {renderInline(emMatch[1], `${key}-i`)}
        </em>
      );
    }

    const uMatch = part.match(/^<u\b[^>]*>([\s\S]*?)<\/u>$/i);
    if (uMatch) {
      return (
        <u key={key} className="underline underline-offset-4">
          {renderInline(uMatch[1], `${key}-u`)}
        </u>
      );
    }

    return decodeEntities(part.replace(/<[^>]+>/g, ""));
  });
}

function SafeArticleBody({ html }) {
  const raw = String(html || "").trim();
  if (!raw) return null;

  const blockRe = /<(h1|h2|h3|h4|p|div|ul|ol|blockquote|pre)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  const blocks = [];
  let lastIndex = 0;
  let match;
  while ((match = blockRe.exec(raw))) {
    const between = raw.slice(lastIndex, match.index).trim();
    if (between) {
      blocks.push({ tag: "p", inner: between });
    }
    blocks.push({ tag: match[1].toLowerCase(), inner: match[2] });
    lastIndex = blockRe.lastIndex;
  }
  const trailing = raw.slice(lastIndex).trim();
  if (trailing) {
    blocks.push({ tag: "p", inner: trailing });
  }

  if (blocks.length === 0) {
    return (
      <div className="space-y-4 text-gray-700 text-base sm:text-lg leading-8 whitespace-pre-line">
        {renderInline(raw, "raw")}
      </div>
    );
  }

  return (
    <div className="space-y-4 text-gray-700 text-base sm:text-[17px] leading-8">
      {blocks.map((b, i) => {
        if (b.tag === "h1" || b.tag === "h2") {
          return (
            <h2 key={i} className="text-xl sm:text-2xl font-extrabold text-gray-900 pt-4">
              {renderInline(b.inner, `b-${i}`)}
            </h2>
          );
        }
        if (b.tag === "h3" || b.tag === "h4") {
          return (
            <h3 key={i} className="text-lg sm:text-xl font-bold text-gray-900 pt-2">
              {renderInline(b.inner, `b-${i}`)}
            </h3>
          );
        }
        if (b.tag === "blockquote") {
          return (
            <blockquote
              key={i}
              className="border-s-4 border-primary/60 bg-gray-50 px-4 py-3 rounded-e-xl text-gray-700 italic"
            >
              {renderInline(b.inner, `b-${i}`)}
            </blockquote>
          );
        }
        if (b.tag === "pre") {
          return (
            <pre
              key={i}
              dir="ltr"
              className="bg-gray-900 text-gray-100 rounded-xl p-4 text-sm overflow-x-auto"
            >
              <code>{decodeEntities(b.inner.replace(/<[^>]+>/g, ""))}</code>
            </pre>
          );
        }
        if (b.tag === "ul" || b.tag === "ol") {
          const items = [];
          const liRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
          let li;
          while ((li = liRe.exec(b.inner))) items.push(li[1]);
          const ListTag = b.tag;
          return (
            <ListTag
              key={i}
              className={`${b.tag === "ul" ? "list-disc" : "list-decimal"} ps-6 space-y-2.5 text-gray-700`}
            >
              {items.map((item, idx) => (
                <li key={idx} className="leading-7">
                  {renderInline(item, `b-${i}-li-${idx}`)}
                </li>
              ))}
            </ListTag>
          );
        }
        return <p key={i}>{renderInline(b.inner, `b-${i}`)}</p>;
      })}
    </div>
  );
}

export default function BlogDetailClient({ initialBlog }) {
  const { data: session } = useSession();
  const { i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const [blog, setBlog] = useState(initialBlog);
  const [liked, setLiked] = useState(
    Boolean(session?.user?.id && (initialBlog.likes || []).includes(session.user.id))
  );
  const [likesCount, setLikesCount] = useState((initialBlog.likes || []).length);
  const [bookmarked, setBookmarked] = useState(
    Boolean(session?.user?.id && (initialBlog.bookmarks || []).includes(session.user.id))
  );
  const [copied, setCopied] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (!initialBlog?.slug) return;
    fetch(`/api/blog/${initialBlog.slug}/view`, { method: "POST" }).catch(() => {});
  }, [initialBlog?.slug]);

  useEffect(() => {
    if (session?.user?.id) {
      setLiked((blog.likes || []).includes(session.user.id));
      setBookmarked((blog.bookmarks || []).includes(session.user.id));
    }
  }, [session?.user?.id, blog.likes, blog.bookmarks]);

  const readMin = Math.max(
    1,
    Math.ceil(
      String(blog.content || "")
        .replace(/<[^>]*>/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length / 180
    )
  );

  const formattedDate = new Date(
    blog.publishedAt || blog.createdAt || Date.now()
  ).toLocaleDateString(isRTL ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const handleLike = async () => {
    if (!session) {
      toast.info(isRTL ? "يرجى تسجيل الدخول للإعجاب بالمقال" : "Please sign in to like this article");
      return;
    }
    try {
      const res = await fetch(`/api/blog/${blog.slug}/like`, { method: "POST" });
      if (res.ok) {
        const next = !liked;
        setLiked(next);
        setLikesCount((c) => Math.max(0, c + (next ? 1 : -1)));
      }
    } catch {
      toast.error(isRTL ? "تعذر تحديث الإعجاب" : "Failed to update like");
    }
  };

  const handleBookmark = async () => {
    if (!session) {
      toast.info(isRTL ? "يرجى تسجيل الدخول لحفظ المقال" : "Please sign in to bookmark");
      return;
    }
    try {
      const res = await fetch(`/api/blog/${blog.slug}/bookmark`, { method: "POST" });
      if (res.ok) {
        const next = !bookmarked;
        setBookmarked(next);
        toast.success(
          next
            ? isRTL ? "تم حفظ المقال في المحفوظات" : "Saved to bookmarks"
            : isRTL ? "تمت إزالة المقال من المحفوظات" : "Removed from bookmarks"
        );
      }
    } catch {
      toast.error(isRTL ? "تعذر حفظ المقال" : "Failed to bookmark");
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success(isRTL ? "تم نسخ رابط المقال" : "Link copied");
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleCommentSubmit = async (e) => {
    e.preventDefault();
    if (!session) {
      toast.info(isRTL ? "يرجى تسجيل الدخول لإضافة تعليق" : "Please sign in to comment");
      return;
    }
    if (!commentText.trim()) return;
    try {
      setSubmittingComment(true);
      const res = await fetch(`/api/blog/${blog.slug}/comment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: commentText.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Error");
      const newComment = data.comment || {
        _id: String(Date.now()),
        content: commentText.trim(),
        createdAt: new Date().toISOString(),
        user: { name: session.user.name, profilePicture: session.user.profilePicture || session.user.image, isAdmin: Boolean(session.user.isAdmin) },
      };
      setBlog((prev) => ({
        ...prev,
        comments: [newComment, ...(prev.comments || [])],
      }));
      setCommentText("");
      toast.success(isRTL ? "تم نشر تعليقك بنجاح" : "Comment posted");
    } catch {
      toast.error(isRTL ? "تعذر نشر التعليق" : "Failed to post comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const comments = blog.comments || [];

  return (
    <div dir={isRTL ? "rtl" : "ltr"} className="min-h-screen bg-[#fafaf9] pb-16">
      <div className="bg-white border-b border-gray-200/70">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <Link
            href="/blogs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-emerald-600 transition-colors"
          >
            <ArrowLeft className={`w-4 h-4 ${isRTL ? "rotate-180" : ""}`} />
            <span>{isRTL ? "العودة للمدونة" : "Back to Journal"}</span>
          </Link>

          <div className="flex items-center gap-2">
            {session?.user?.isAdmin && (
              <Link
                href={`/blogs/${blog.slug}/edit`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isRTL ? "تعديل" : "Edit"}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
              <span>{copied ? (isRTL ? "تم النسخ" : "Copied") : (isRTL ? "مشاركة" : "Share")}</span>
            </button>
          </div>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
        <header className="space-y-4 mb-8">
          {(blog.tags || []).length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {blog.tags.map((tag, i) => (
                <span key={i} className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  {tag}
                </span>
              ))}
            </div>
          )}

          <h1 className="text-2xl sm:text-4xl font-extrabold text-gray-900 leading-snug">
            {blog.title}
          </h1>

          {blog.excerpt && (
            <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
              {blog.excerpt}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-gray-200/70">
            <div className="flex items-center gap-3 text-xs sm:text-sm text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-emerald-600" />
                {formattedDate}
              </span>
              <span>·</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-emerald-600" />
                {readMin} {isRTL ? "دقائق قراءة" : "min read"}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLike}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                  liked
                    ? "bg-red-50 border-red-200 text-red-600"
                    : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                <Heart className={`w-4 h-4 ${liked ? "fill-current" : ""}`} />
                <span>{likesCount}</span>
              </button>
              <button
                type="button"
                onClick={handleBookmark}
                aria-label={isRTL ? "حفظ" : "Bookmark"}
                className={`p-2 rounded-xl border transition-all ${
                  bookmarked
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-white border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                <Bookmark className={`w-4 h-4 ${bookmarked ? "fill-current" : ""}`} />
              </button>
            </div>
          </div>
        </header>

        {blog.coverImage && (
          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-gray-100 border border-gray-200/70 shadow-xs mb-8">
            <Image
              src={blog.coverImage}
              alt={blog.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover"
            />
          </div>
        )}

        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/70 p-6 sm:p-9 shadow-xs mb-8">
          <SafeArticleBody html={blog.content} />

          <div className="mt-8 pt-6 border-t border-gray-100 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm font-semibold text-gray-700">
              {isRTL ? "استفدت من المقال؟ تصفح أحدث قطعنا الآن" : "Enjoyed this guide? Explore our latest pieces"}
            </p>
            <Link
              href="/product"
              className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl transition-colors"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isRTL ? "تصفح المنتجات" : "Shop Products"}</span>
            </Link>
          </div>
        </div>

        <section className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/70 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-600" />
            <h2 className="text-lg font-bold text-gray-900">
              {isRTL ? `التعليقات (${comments.length})` : `Comments (${comments.length})`}
            </h2>
          </div>

          {session ? (
            <form onSubmit={handleCommentSubmit} className="space-y-3">
              <textarea
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={isRTL ? "شاركنا رأيك أو سؤالك حول المقال..." : "Share your thoughts or question..."}
                className="w-full rounded-xl bg-gray-50 border border-gray-200 p-3.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:bg-white focus:border-emerald-500 resize-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submittingComment || !commentText.trim()}
                  className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-300 text-white font-semibold text-sm px-5 py-2.5 rounded-xl transition-colors"
                >
                  <Send className="w-4 h-4" />
                  <span>
                    {submittingComment
                      ? isRTL ? "جاري النشر..." : "Posting..."
                      : isRTL ? "نشر التعليق" : "Post Comment"}
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-gray-600">
                {isRTL ? "سجل الدخول لإضافة تعليق على هذا المقال." : "Sign in to leave a comment on this article."}
              </p>
              <Link
                href="/login"
                className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded-xl"
              >
                {isRTL ? "تسجيل الدخول" : "Sign In"}
              </Link>
            </div>
          )}

          {comments.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-4">
              {isRTL ? "لا توجد تعليقات بعد. كن أول من يشارك برأيه!" : "No comments yet. Be the first to comment!"}
            </p>
          ) : (
            <div className="space-y-3.5">
              {comments.map((c) => {
                const authorName = c.user?.name || (isRTL ? "مستخدم" : "User");
                const avatarSrc = c.user?.profilePicture;
                const initials = authorName.trim().charAt(0).toUpperCase() || "U";
                const commentDate = new Date(c.createdAt || Date.now()).toLocaleDateString(
                  isRTL ? "ar-EG" : "en-US",
                  { year: "numeric", month: "short", day: "numeric" }
                );
                return (
                  <div
                    key={c._id}
                    className="p-4 rounded-2xl bg-gray-50/90 border border-gray-100 flex items-start gap-3.5"
                  >
                    {avatarSrc ? (
                      <img
                        src={avatarSrc}
                        alt={authorName}
                        width={40}
                        height={40}
                        loading="lazy"
                        decoding="async"
                        className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0 bg-white"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold text-sm flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-bold text-gray-900 truncate">
                            {authorName}
                          </span>
                          {c.user?.isAdmin && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-primary/10 text-primary">
                              {isRTL ? "إدارة المتجر" : "Store Team"}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-gray-400 shrink-0">
                          {commentDate}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                        {c.content}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </article>
    </div>
  );
}
