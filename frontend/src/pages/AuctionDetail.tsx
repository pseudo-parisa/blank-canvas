
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { AxiosError } from "axios";

import { useAuction, useAuctionBids } from "@/hooks/useAuctions";
import { useAuctionRealtime } from "@/hooks/useAuctionRealtime";
import { placeBid } from "@/services/auctions";
import type { Auction, Bid } from "@/types/auction";

function AuctionContent({
    auction,
    historicalBids,
}: {
    auction: Auction;
    historicalBids: Bid[];
}) {
    const queryClient = useQueryClient();

    const [bidAmount, setBidAmount] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [feedbackType, setFeedbackType] = useState<"success" | "error" | null>(null);

    const {
        currentPrice,
        latestBid,
        connected,
        auctionEnded,
        winnerId,
        recentBids,
    } = useAuctionRealtime({
        auctionId: auction.id,
        initialPrice: String(auction.currentPrice),
    });

    const minimumBid =
        Number(currentPrice) + Number(auction.minBidIncrement);

    const bidsById = new Map<number, Bid>();

    historicalBids.forEach((bid) => {
        bidsById.set(bid.id, bid);
    });

    recentBids.forEach((bid) => {
        bidsById.set(bid.id, bid);
    });

    const allBids = Array.from(bidsById.values()).sort(
        (a, b) =>
            new Date(b.createdAt).getTime() -
            new Date(a.createdAt).getTime(),
    );

    async function handlePlaceBid() {
        setFeedback(null);
        setFeedbackType(null);

        const amount = Number(bidAmount);

        if (!bidAmount || !Number.isFinite(amount) || amount <= 0) {
            setFeedback("Please enter a valid bid amount.");
            setFeedbackType("error");
            return;
        }

        if (amount < minimumBid) {
            setFeedback(
                `Your bid must be at least RM ${minimumBid.toFixed(2)}.`,
            );
            setFeedbackType("error");
            return;
        }

        if (auction.status !== "ACTIVE" || auctionEnded) {
            setFeedback("This auction is not currently accepting bids.");
            setFeedbackType("error");
            return;
        }

        setSubmitting(true);

        try {
            await placeBid(auction.id, amount);

            setBidAmount("");
            setFeedback("Your bid was placed successfully!");
            setFeedbackType("success");

            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: ["auctions", auction.id],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["auctions", auction.id, "bids"],
                }),
                queryClient.invalidateQueries({
                    queryKey: ["auctions"],
                }),
            ]);
        } catch (error) {
            const axiosError = error as AxiosError<{
                message?: string | string[];
            }>;

            const message = axiosError.response?.data?.message;

            setFeedback(
                Array.isArray(message)
                    ? message.join(", ")
                    : message || "Unable to place your bid. Please try again.",
            );

            setFeedbackType("error");
        } finally {
            setSubmitting(false);
        }
    }

    const ended = auction.status === "ENDED" || auctionEnded;
    const upcoming = auction.status === "UPCOMING";
    const cancelled = auction.status === "CANCELLED";

    return (
        <section className="min-h-screen bg-[#f7f5fb] px-4 py-10 sm:px-6 sm:py-16">
            <div className="mx-auto max-w-7xl">
                <div className="grid gap-8 sm:gap-12 lg:grid-cols-2">

                    <div className="bg-neutral-100">
                        <img
                            src={
                                auction.artwork?.imageUrl ||
                                "/placeholder-image.jpg"
                            }
                            alt={auction.artwork?.title || "Auction artwork"}
                            className="h-auto max-h-[700px] w-full object-cover"
                        />
                    </div>

                    <div className="flex flex-col justify-center">
                        <p className="text-sm uppercase tracking-[0.25em] text-violet-500">
                            {auction.status === "ACTIVE"
                                ? "Live Auction"
                                : auction.status === "UPCOMING"
                                  ? "Upcoming Auction"
                                  : auction.status === "ENDED"
                                    ? "Completed Auction"
                                    : "Cancelled Auction"}
                        </p>

                        <h1 className="serif mt-6 text-4xl text-neutral-900 sm:text-6xl">
                            {auction.artwork?.title || "Untitled Artwork"}
                        </h1>

                        <p className="mt-3 text-lg text-neutral-500">
                            {auction.seller?.name || "Unknown seller"}
                        </p>

                        {auction.artwork?.description && (
                            <p className="mt-6 leading-7 text-neutral-600">
                                {auction.artwork.description}
                            </p>
                        )}

                        <div className="mt-8 bg-white p-5 sm:p-6">
                            <p className="text-sm text-neutral-500">
                                Current highest bid
                            </p>

                            <p className="mt-2 text-3xl font-medium sm:text-4xl">
                                RM {Number(currentPrice).toFixed(2)}
                            </p>

                            {auction.status === "ACTIVE" && (
                                <p className="mt-2 text-sm text-neutral-500">
                                    Minimum next bid: RM {minimumBid.toFixed(2)}
                                </p>
                            )}

                            {auction.status === "ACTIVE" && (
                                <>
                                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                        <input
                                            type="number"
                                            min={minimumBid}
                                            step="0.01"
                                            placeholder={`Minimum RM ${minimumBid.toFixed(2)}`}
                                            className="min-w-0 flex-1 border border-neutral-300 px-4 py-3 outline-none focus:border-violet-400"
                                            value={bidAmount}
                                            onChange={(event) =>
                                                setBidAmount(event.target.value)
                                            }
                                            disabled={submitting}
                                        />

                                        <button
                                            type="button"
                                            onClick={handlePlaceBid}
                                            disabled={submitting}
                                            className="bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition hover:bg-violet-600 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {submitting
                                                ? "Placing bid..."
                                                : "Place bid"}
                                        </button>
                                    </div>

                                    {feedback && (
                                        <p
                                            className={`mt-3 text-sm ${
                                                feedbackType === "success"
                                                    ? "text-green-600"
                                                    : "text-red-500"
                                            }`}
                                        >
                                            {feedback}
                                        </p>
                                    )}
                                </>
                            )}

                            {upcoming && (
                                <p className="mt-5 text-sm text-neutral-500">
                                    This auction has not started yet.
                                </p>
                            )}

                            {cancelled && (
                                <p className="mt-5 text-sm text-red-500">
                                    This auction has been cancelled.
                                </p>
                            )}

                            {ended && (
                                <div className="mt-5 border-t border-neutral-200 pt-5">
                                    <h3 className="font-medium text-neutral-900">
                                        Auction ended
                                    </h3>

                                    {auction.winner?.name ? (
                                        <p className="mt-2 text-sm text-neutral-600">
                                            Winner: {auction.winner.name}
                                        </p>
                                    ) : winnerId ? (
                                        <p className="mt-2 text-sm text-neutral-600">
                                            Winner user ID: {winnerId}
                                        </p>
                                    ) : (
                                        <p className="mt-2 text-sm text-neutral-600">
                                            This auction ended without any bids.
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="mt-6 flex items-center gap-2 text-sm text-neutral-500">
                            <span
                                className={`h-2 w-2 rounded-full ${
                                    connected ? "bg-green-500" : "bg-amber-400"
                                }`}
                            />
                            {connected
                                ? "Live updates connected"
                                : "Connecting to live updates..."}
                        </div>

                        {latestBid && (
                            <p className="mt-3 text-sm text-neutral-600">
                                Latest bid: RM{" "}
                                {Number(latestBid.amount).toFixed(2)}
                            </p>
                        )}

                        <p className="mt-6 text-sm text-neutral-500">
                            Auction starts:{" "}
                            {new Date(auction.startAt).toLocaleString()}
                        </p>

                        <p className="mt-2 text-sm text-neutral-500">
                            Auction ends:{" "}
                            {new Date(auction.endAt).toLocaleString()}
                        </p>

                        <div className="mt-10">
                            <h2 className="serif text-2xl text-neutral-900">
                                Bid history
                            </h2>

                            {allBids.length === 0 ? (
                                <p className="mt-4 text-sm text-neutral-500">
                                    No bids have been placed yet.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-3">
                                    {allBids.map((bid) => (
                                        <div
                                            key={bid.id}
                                            className="flex items-center justify-between border-b border-neutral-200 py-3 text-sm"
                                        >
                                            <div>
                                                <p className="font-medium text-neutral-800">
                                                    {bid.bidder?.name ||
                                                        "Bidder"}
                                                </p>
                                                <p className="mt-1 text-xs text-neutral-500">
                                                    {new Date(
                                                        bid.createdAt,
                                                    ).toLocaleString()}
                                                </p>
                                            </div>

                                            <p className="font-medium text-neutral-900">
                                                RM{" "}
                                                {Number(bid.amount).toFixed(2)}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}

function AuctionDetail() {
    const { id } = useParams();
    const auctionId = Number(id);

    const {
        data: auction,
        isLoading,
        isError,
    } = useAuction(auctionId);

    const {
        data: bids = [],
        isLoading: bidsLoading,
    } = useAuctionBids(auctionId);

    if (!Number.isInteger(auctionId) || auctionId <= 0) {
        return (
            <section className="min-h-screen bg-[#f7f5fb] px-6 py-16">
                <h1 className="serif text-4xl">Invalid auction ID</h1>
            </section>
        );
    }

    if (isLoading) {
        return (
            <section className="min-h-screen bg-[#f7f5fb] px-6 py-16">
                <p className="text-neutral-500">Loading auction...</p>
            </section>
        );
    }

    if (isError || !auction) {
        return (
            <section className="min-h-screen bg-[#f7f5fb] px-6 py-16">
                <h1 className="serif text-4xl">Auction not found</h1>
                <p className="mt-3 text-neutral-500">
                    This auction may no longer be available.
                </p>
            </section>
        );
    }

    return (
        <AuctionContent
            auction={auction}
            historicalBids={bidsLoading ? [] : bids}
        />
    );
}

export default AuctionDetail;
