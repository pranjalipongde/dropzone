import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  //Parses the body safely
  let body: { ids?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  //Validate: must be an array of strings, capped at 50
  //the cap stops someone sending 100,000 IDs to hammer the database
  const { ids } = body;
  if (
    !Array.isArray(ids) ||
    ids.length > 50 ||
    !ids.every((id) => typeof id === "string")
  ) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  //Look up only the fields the cart needs
  const products = await prisma.product.findMany({
    where: { id: { in: ids as string[] } },
    select: {
      id: true,
      name: true,
      slug: true,
      price: true,
      stock: true,
      images: true,
    },
  });

  //Shape the response (Decimal -> number, first image only)
  return NextResponse.json({
    products: products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: Number(p.price),
      stock: p.stock,
      image: (p.images as string[])[0],
    })),
  });
}
