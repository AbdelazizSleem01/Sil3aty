import { notFound } from "next/navigation";
import dbConnect from "../../../../lib/dbConnect";
import Blog from "../../../../models/blog";
import BlogDetailClient from "../../../../components/BlogDetailClient";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  await dbConnect();
  const blog = await Blog.findOne({ slug, published: true })
    .select("title excerpt coverImage")
    .lean();
  if (!blog) return { title: "Article Not Found" };
  return {
    title: blog.title,
    description: blog.excerpt,
    openGraph: {
      title: blog.title,
      description: blog.excerpt,
      images: blog.coverImage ? [blog.coverImage] : [],
    },
  };
}

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  await dbConnect();

  const blog = await Blog.findOne({ slug, published: true })
    .populate("author", "name profilePicture")
    .populate("comments.user", "name profilePicture isAdmin")
    .lean();

  if (!blog) {
    notFound();
  }

  const serialized = {
    _id: String(blog._id),
    title: blog.title || "",
    slug: blog.slug || "",
    excerpt: blog.excerpt || "",
    content: blog.content || "",
    coverImage: blog.coverImage || "",
    tags: Array.isArray(blog.tags) ? blog.tags : [],
    likes: Array.isArray(blog.likes) ? blog.likes.map(String) : [],
    bookmarks: Array.isArray(blog.bookmarks) ? blog.bookmarks.map(String) : [],
    publishedAt: blog.publishedAt ? new Date(blog.publishedAt).toISOString() : null,
    createdAt: blog.createdAt ? new Date(blog.createdAt).toISOString() : null,
    author: blog.author
      ? {
          _id: String(blog.author._id || ""),
          name: blog.author.name || "",
          profilePicture: blog.author.profilePicture || "",
        }
      : null,
    comments: Array.isArray(blog.comments)
      ? blog.comments.map((c) => ({
          _id: String(c._id || ""),
          content: c.content || "",
          createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : null,
          user: c.user
            ? {
                name: c.user.name || "",
                profilePicture: c.user.profilePicture || "",
                isAdmin: Boolean(c.user.isAdmin),
              }
            : null,
        }))
      : [],
  };

  return <BlogDetailClient initialBlog={serialized} />;
}
