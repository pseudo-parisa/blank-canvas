import api from "./api";
import type { Auction, Bid } from "@/types/auction";

export interface CreateAuctionInput {
  artworkId: number;
  startingPrice: number;
  minBidIncrement: number;
  startAt: string;
  endAt: string;
}

function extractList<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];

  if (response && typeof response === "object") {
    const result = response as Record<string, unknown>;
    if (Array.isArray(result.data)) return result.data as T[];
    if (Array.isArray(result.items)) return result.items as T[];
  }

  return [];
}

export async function getAuctions(): Promise<Auction[]> {
  const response = await api.get("/auctions");
  return extractList<Auction>(response.data);
}

export async function getAuctionById(id: number): Promise<Auction> {
  const response = await api.get(`/auctions/${id}`);
  return response.data;
}

export async function getMyAuctions(): Promise<Auction[]> {
  const response = await api.get("/auctions/seller/mine");
  return extractList<Auction>(response.data);
}

export async function getAuctionBids(id: number): Promise<Bid[]> {
  const response = await api.get(`/auctions/${id}/bids`);
  return extractList<Bid>(response.data);
}

export async function getMyBids(): Promise<Bid[]> {
  const response = await api.get("/bids/mine");
  return extractList<Bid>(response.data);
}

export async function placeBid(auctionId: number, amount: number) {
  const response = await api.post(`/auctions/${auctionId}/bids`, {
    amount,
  });
  return response.data;
}

export async function createAuction(input: CreateAuctionInput): Promise<Auction> {
  const response = await api.post("/auctions", input);
  return response.data;
}

export async function cancelAuction(id: number): Promise<void> {
  await api.delete(`/auctions/${id}`);
}