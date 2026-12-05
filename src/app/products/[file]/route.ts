import { readProductImage } from "@/server/payments/proof-storage";

/** Shop product cover uploaded in /admin/products. Public; names are random and never reused → cache forever. */
export async function GET(_request: Request, { params }: RouteContext<"/products/[file]">) {
  const { file } = await params;
  const image = await readProductImage(file);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.bytes, {
    headers: {
      "Content-Type": image.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
