import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { MediaFrame } from '../components/MediaFrame.tsx';
import { formatDate, usePageMeta } from '../lib/format.ts';

interface PostItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  coverUrl: string | null;
  author: string;
  publishedAt: string | null;
}

const CATEGORIES = ['All', 'News Bulletin', 'Blog', 'Announcements', 'Insurance'];

export function NewsListPage() {
  usePageMeta(
    'News Bulletin & Blogs — CADEFO',
    'Read official CADEFO News Bulletins, leadership essays, announcements, and Insurance Group updates.',
  );

  const [posts, setPosts] = useState<PostItem[]>([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: '6',
    });
    if (category !== 'All') params.set('category', category);
    if (search.trim()) params.set('search', search.trim());

    fetch(`/api/posts?${params.toString()}`)
      .then((r) => r.json())
      .then((data: { posts?: PostItem[]; pagination?: { totalPages: number } }) => {
        setPosts(data.posts || []);
        setTotalPages(data.pagination?.totalPages || 1);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [category, page, search]);

  return (
    <section className="py-14 lg:py-20 bg-[#FAF8F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#B47B1E] mb-2">
            Editorial & Updates
          </p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#16325C]">
            News Bulletin & Blogs
          </h1>
          <p className="mt-3 text-base text-stone-700">
            Official bulletins from the CADEFO Secretariat, marketplace insights, and community
            announcements.
          </p>
        </div>

        {/* Search & Interactive Category Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-10">
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-200/70 rounded-xl w-fit">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setPage(1);
                }}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  category === cat
                    ? 'bg-white text-[#16325C] shadow-sm'
                    : 'text-stone-700 hover:text-[#16325C]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search
              className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search bulletins..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-stone-300 bg-white text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white border border-[#E5DFD3] rounded-2xl h-80 animate-pulse" />
            ))}
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-white border border-[#E5DFD3] rounded-2xl p-10 text-center text-stone-600">
            No articles matched your current filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {posts.map((post) => (
              <article
                key={post.id}
                className="bg-white border border-[#E5DFD3] rounded-2xl overflow-hidden flex flex-col"
              >
                <MediaFrame
                  src={post.coverUrl}
                  alt={post.title}
                  className="aspect-[16/10]"
                  fallbackTitle={post.title}
                />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-stone-500">
                      <span className="font-semibold text-[#B47B1E]">{post.category}</span>
                      <span aria-hidden="true">·</span>
                      <time>{formatDate(post.publishedAt)}</time>
                    </div>
                    <h2 className="font-serif text-xl font-semibold text-[#16325C] mt-2 leading-snug">
                      <Link to={`/news/${post.slug}`} className="hover:text-[#B47B1E]">
                        {post.title}
                      </Link>
                    </h2>
                    <p className="mt-2.5 text-sm text-stone-600 line-clamp-3">{post.excerpt}</p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                    <span>By {post.author}</span>
                    <Link
                      to={`/news/${post.slug}`}
                      className="font-semibold text-[#16325C] hover:text-[#B47B1E] inline-flex items-center gap-1"
                    >
                      Read
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-3">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="text-sm text-stone-600 tabular-nums">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-4 py-2 rounded-lg border border-stone-300 bg-white text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
