
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AxiosError } from 'axios';
import { useQueryClient } from '@tanstack/react-query';

import { useMyArtworks } from '@/hooks/useArtworks';
import { useMyAuctions } from '@/hooks/useAuctions';
import { createAuction, cancelAuction } from '@/services/auctions';

import type { Auction } from '@/types/auction';

interface ApiError {
  message?: string | string[];
}

function getErrorMessage(error: unknown): string {
  if (error instanceof AxiosError) {
    const message = (error.response?.data as ApiError | undefined)?.message;

    if (Array.isArray(message)) return message.join(', ');
    if (message) return message;
  }

  return 'Something went wrong. Please try again.';
}

export default function SellerAuctions() {
  const queryClient = useQueryClient();

  const { data: artworks = [], isLoading: artworksLoading } =
    useMyArtworks();

  const {
    data: auctions = [],
    isLoading: auctionsLoading,
    isError,
    refetch,
  } = useMyAuctions();

  const [artworkId, setArtworkId] = useState('');
  const [startingPrice, setStartingPrice] = useState('');
  const [minBidIncrement, setMinBidIncrement] = useState('5');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');

  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const publishedArtworks = artworks.filter(
    (artwork) => artwork.status === 'PUBLISHED',
  );

  async function handleCreateAuction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError('');
    setSuccess('');

    const startDate = new Date(startAt);
    const endDate = new Date(endAt);

    if (!artworkId || !startingPrice || !minBidIncrement || !startAt || !endAt) {
      setError('Please complete all required fields.');
      return;
    }

    if (Number(startingPrice) <= 0 || Number(minBidIncrement) <= 0) {
      setError('Prices and bid increments must be greater than zero.');
      return;
    }

    if (Number(startingPrice) > 99999999.99 ||
        Number(minBidIncrement) > 99999999.99) {
      setError('The maximum permitted price is RM 99,999,999.99.');
      return;
    }

    if (startDate <= new Date()) {
      setError('The auction start date must be in the future.');
      return;
    }

    if (endDate <= startDate) {
      setError('The auction end date must be after its start date.');
      return;
    }

    setSaving(true);

    try {
      await createAuction({
        artworkId: Number(artworkId),
        startingPrice: Number(startingPrice),
        minBidIncrement: Number(minBidIncrement),
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
      });

      setSuccess('Your auction has been created successfully.');

      setArtworkId('');
      setStartingPrice('');
      setMinBidIncrement('5');
      setStartAt('');
      setEndAt('');

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-auctions'] }),
        queryClient.invalidateQueries({ queryKey: ['auctions'] }),
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleCancel(auction: Auction) {
    if (!window.confirm('Are you sure you want to cancel this auction?')) {
      return;
    }

    setError('');
    setSuccess('');
    setCancellingId(auction.id);

    try {
      await cancelAuction(auction.id);

      setSuccess('Auction cancelled successfully.');

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['my-auctions'] }),
        queryClient.invalidateQueries({ queryKey: ['auctions'] }),
      ]);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7f4f0] px-5 py-12 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10">
          <p className="mb-3 text-xs uppercase tracking-[0.25em] text-[#9b8fa3]">
            Seller studio
          </p>

          <h1 className="font-serif text-4xl text-[#342c38] sm:text-5xl">
            Manage auctions
          </h1>

          <p className="mt-4 text-[#77717a]">
            Create auctions for your published artwork and manage your listings.
          </p>

          <Link
            to="/my-artworks"
            className="mt-4 inline-block text-sm text-[#80678f] hover:underline"
          >
            ← Back to my artwork
          </Link>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mb-12 rounded-2xl border border-[#e9e1e9] bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-2 font-serif text-2xl text-[#342c38]">
            Create a new auction
          </h2>

          <p className="mb-7 text-sm text-[#827985]">
            Only published artwork can be listed for auction.
          </p>

          {artworksLoading ? (
            <p className="text-sm text-[#827985]">Loading your artwork...</p>
          ) : publishedArtworks.length === 0 ? (
            <div className="rounded-xl bg-[#f7f4f0] p-5">
              <p className="text-sm text-[#6f6672]">
                You don't have any published artwork available for auction.
              </p>
              <Link
                to="/my-artworks"
                className="mt-3 inline-block text-sm text-[#80678f] underline"
              >
                Manage and publish your artwork
              </Link>
            </div>
          ) : (
            <form onSubmit={handleCreateAuction} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm text-[#514653]">
                  Select artwork
                </label>

                <select
                  value={artworkId}
                  onChange={(event) => setArtworkId(event.target.value)}
                  required
                  className="w-full rounded-xl border border-[#e5dce8] bg-white px-4 py-3 text-sm text-[#403844] outline-none focus:border-[#a68ab5]"
                >
                  <option value="">Choose published artwork</option>
                  {publishedArtworks.map((artwork) => (
                    <option key={artwork.id} value={artwork.id}>
                      {artwork.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-[#514653]">
                    Starting price (RM)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    required
                    value={startingPrice}
                    onChange={(event) => setStartingPrice(event.target.value)}
                    placeholder="e.g. 100"
                    className="w-full rounded-xl border border-[#e5dce8] px-4 py-3 text-sm outline-none focus:border-[#a68ab5]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-[#514653]">
                    Minimum bid increment (RM)
                  </label>
                  <input
                    type="number"
                    min="0.01"
                    max="99999999.99"
                    step="0.01"
                    required
                    value={minBidIncrement}
                    onChange={(event) => setMinBidIncrement(event.target.value)}
                    className="w-full rounded-xl border border-[#e5dce8] px-4 py-3 text-sm outline-none focus:border-[#a68ab5]"
                  />
                </div>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm text-[#514653]">
                    Auction start
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={startAt}
                    onChange={(event) => setStartAt(event.target.value)}
                    className="w-full rounded-xl border border-[#e5dce8] px-4 py-3 text-sm outline-none focus:border-[#a68ab5]"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-[#514653]">
                    Auction end
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={endAt}
                    onChange={(event) => setEndAt(event.target.value)}
                    className="w-full rounded-xl border border-[#e5dce8] px-4 py-3 text-sm outline-none focus:border-[#a68ab5]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-full bg-[#80678f] px-7 py-3 text-sm text-white transition hover:bg-[#6d557c] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Creating auction...' : 'Create auction'}
              </button>
            </form>
          )}
        </section>

        <section>
          <div className="mb-6 flex items-center justify-between">
            <h2 className="font-serif text-2xl text-[#342c38]">
              Your auctions
            </h2>

            <button
              onClick={() => void refetch()}
              className="text-sm text-[#80678f] hover:underline"
            >
              Refresh
            </button>
          </div>

          {auctionsLoading ? (
            <p className="text-sm text-[#827985]">Loading auctions...</p>
          ) : isError ? (
            <p className="text-sm text-red-600">
              Unable to load your auctions. Please refresh.
            </p>
          ) : auctions.length === 0 ? (
            <div className="rounded-2xl border border-[#e9e1e9] bg-white p-8 text-center">
              <p className="text-[#77717a]">
                You haven't created any auctions yet.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {auctions.map((auction) => (
                <article
                  key={auction.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e9e1e9] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <h3 className="font-serif text-xl text-[#342c38]">
                      {auction.artwork?.title ?? `Auction #${auction.id}`}
                    </h3>

                    <p className="mt-2 text-sm text-[#77717a]">
                      Current price: RM {Number(auction.currentPrice).toFixed(2)}
                    </p>

                    <p className="mt-1 text-xs text-[#968b99]">
                      {new Date(auction.startAt).toLocaleString()} –{' '}
                      {new Date(auction.endAt).toLocaleString()}
                    </p>

                    <p className="mt-2 text-xs font-medium uppercase tracking-wider text-[#80678f]">
                      {auction.status}
                    </p>
                  </div>

                  <div className="flex items-center gap-4">
                    <Link
                      to={`/auctions/${auction.id}`}
                      className="text-sm text-[#80678f] underline"
                    >
                      View auction
                    </Link>

                    {auction.status === 'UPCOMING' && (
                      <button
                        onClick={() => void handleCancel(auction)}
                        disabled={cancellingId === auction.id}
                        className="rounded-full border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        {cancellingId === auction.id ? 'Cancelling...' : 'Cancel'}
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
