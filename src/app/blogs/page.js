import dbConnect from "../../../lib/dbConnect";
import Blog from "../../../models/blog";
import "../../../models/User";
import BlogsClient from "../../../components/BlogsClient";

export const dynamic = "force-dynamic";

export default async function BlogsPage() {
  await dbConnect();

  const docs = await Blog.find({ published: true })
    .sort({ createdAt: -1, _id: -1 })
    .limit(50)
    .populate("author", "name profilePicture")
    .lean();

  const initialBlogs = docs.map((b) => ({
    _id: String(b._id),
    title: b.title || "",
    slug: b.slug || "",
    excerpt: b.excerpt || "",
    content: b.content || "",
    coverImage: b.coverImage || "",
    tags: Array.isArray(b.tags) ? b.tags : [],
    featured: Boolean(b.featured),
    views: Number(b.views || 0),
    likesCount: Array.isArray(b.likes) ? b.likes.length : 0,
    commentsCount: Array.isArray(b.comments) ? b.comments.length : 0,
    publishedAt: b.publishedAt ? new Date(b.publishedAt).toISOString() : null,
    createdAt: b.createdAt ? new Date(b.createdAt).toISOString() : null,
    author: b.author
      ? {
          _id: String(b.author._id || ""),
          name: b.author.name || "",
          profilePicture: b.author.profilePicture || "",
        }
      : null,
  }));

  return <BlogsClient initialBlogs={initialBlogs} />;
}
