import { timingSafeEqual } from 'node:crypto';
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { REVALIDATE_SECRET_HEADER, revalidatePayloadSchema, revalidateResponseSchema } from '@esparex/contracts';

const respond = (status: number, body: unknown) =>
    NextResponse.json(revalidateResponseSchema.parse(body), { status });

function isAuthorized(request: Request) {
    const expected = process.env.INTERNAL_REVALIDATE_SECRET || process.env.REVALIDATE_SECRET;
    const provided = request.headers.get(REVALIDATE_SECRET_HEADER);
    if (!expected?.trim() || !provided) return false;
    const value = Buffer.from(provided);
    const secret = Buffer.from(expected);
    return value.length === secret.length && timingSafeEqual(value, secret);
}

export async function POST(request: Request) {
    if (!isAuthorized(request)) return respond(401, { success: false, message: 'Unauthorized' });
    const parsed = revalidatePayloadSchema.safeParse(await request.json().catch(() => undefined));
    if (!parsed.success) return respond(400, { success: false, message: 'Invalid request' });

    const { tag, path } = parsed.data;
    try {
        revalidateTag(tag, { expire: 0 });
        revalidatePath(path);
        return respond(200, { success: true, revalidated: true, tag, path });
    } catch {
        return respond(500, { success: false, message: 'Revalidation failed' });
    }
}
