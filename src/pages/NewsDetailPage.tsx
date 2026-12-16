import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Copy, Share2 } from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { formatDate, usePageMeta } from '../lib/format.ts';

interface PostDetail {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  coverUrl: string | null;
  author: string;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
}

export function NewsDetailPage() {
  const { slug } = useParams();
  const [post, setPost] = useState<PostDetail | null>(null);
  const [related, setRelated] = useState<PostDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  usePageMeta(
    post?.seoTitle || post?.title || 'CADEFO News Article',
    post?.seoDescription || post?.excerpt || 'Read news and reflections from CADEFO.',
  );

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    fetch(`/api/posts/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: { post: PostDetail; related: PostDetail[] }) => {
        setPost(data.post);
        setRelated(data.related || []);
      })
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <section className="py-16 max-w-3xl mx-auto px-4">
        <div className="h-72 bg-white border border-[#E5DFD3] rounded-2xl animate-pulse" />
      </section>
    );
  }

  if (!post) {
    return (
      <section className="py-20 text-center px-4">
        <h1 className="font-serif text-3xl font-semibold text-[#16325C]">Article Not Found</h1>
        <Link to="/news" className="mt-4 inline-block text-sm font-semibold text-[#B47B1E]">
          Back to News Bulletin
        </Link>
      </section>
    );
  }

  const shareUrl = window.location.href;
  const shareText = `${post.title} — CADEFO`;

  return (
    <article className="py-12 lg:py-16 bg-[#FAF8F3]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <Link
          to="/news"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#16325C] hover:text-[#B47B1E] mb-6"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to News Bulletin & Blogs
        </Link>

        <div className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden">
          <MediaFrame
            src={post.coverUrl}
            alt={post.title}
            className="aspect-[16/9]"
            fallbackTitle={post.title}
            priority="high"
          />
          <div className="p-6 sm:p-10">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span className="font-semibold text-[#B47B1E]">{post.category}</span>
              <span aria-hidden="true">·</span>
              <span>By {post.author}</span>
              <span aria-hidden="true">·</span>
              <time>{formatDate(post.publishedAt)}</time>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#16325C] mt-3 leading-tight">
              {post.title}
            </h1>

            <div className="mt-6 pt-6 border-t border-[#E5DFD3] space-y-5 text-base text-stone-800 leading-[1.8] max-w-prose">
              {post.body.split(/\n\n+/).map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {/* Share Buttons */}
            <div className="mt-10 pt-6 border-t border-[#E5DFD3] flex flex-wrap items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 inline-flex items-center gap-1.5 mr-2">
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                Share
              </span>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                WhatsApp
              </a>
              <a
                href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Facebook
              </a>
              <a
                href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                X
              </a>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                }}
                className="px-3.5 py-1.5 rounded-lg border border-stone-300 text-xs font-semibold text-[#16325C] inline-flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copied ? 'Link Copied' : 'Copy Link'}
              </button>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-12">
            <h2 className="font-serif text-2xl font-semibold text-[#16325C] mb-6">
              Related Stories
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to={`/news/${r.slug}`}
                  className="bg-white border border-[#E5DFD3] rounded-2xl p-5 hover:border-[#B47B1E] transition-colors"
                >
                  <p className="text-xs font-semibold text-[#B47B1E]">{r.category}</p>
                  <h3 className="font-serif text-lg font-semibold text-[#16325C] mt-1.5">
                    {r.title}
                  </h3>
                  <p className="text-xs text-stone-500 mt-2">{formatDate(r.publishedAt)}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
