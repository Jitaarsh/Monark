import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { isAdmin } from '@/lib/adminAuth';
import { getFeedback } from '@/lib/db';

const deny = () => NextResponse.json({ success: false }, { status: 401 });
const validId = id => typeof id === 'string' && /^[0-9a-f]{24}$/i.test(id);

export async function GET(req) {
  if (!isAdmin(req)) return deny();
  const filter = new URL(req.url).searchParams.get('filter') === 'all' ? 'all' : 'low';
  try {
    const col = await getFeedback();

    const [agg] = await col
      .aggregate([
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            average: { $avg: '$rating' },
            low: { $sum: { $cond: [{ $lte: ['$rating', 2] }, 1, 0] } },
            low_unreviewed: {
              $sum: { $cond: [{ $and: [{ $lte: ['$rating', 2] }, { $eq: ['$reviewed', false] }] }, 1, 0] },
            },
          },
        },
      ])
      .toArray();
    const stats = {
      total: agg?.total ?? 0,
      average: Math.round((agg?.average ?? 0) * 100) / 100,
      low: agg?.low ?? 0,
      low_unreviewed: agg?.low_unreviewed ?? 0,
    };

    const docs =
      filter === 'all'
        ? await col.find({}).sort({ createdAt: -1 }).limit(300).toArray()
        : await col.find({ rating: { $lte: 2 } }).sort({ reviewed: 1, createdAt: -1 }).limit(300).toArray();

    // Same shape the admin page already expects.
    const rows = docs.map(d => ({
      id: d._id.toString(),
      rating: d.rating,
      selected: d.selected || [],
      comment: d.comment || '',
      reviewed: !!d.reviewed,
      created_at: d.createdAt,
    }));
    return NextResponse.json({ success: true, stats, rows });
  } catch (err) {
    console.error('Admin list error:', err instanceof Error ? err.message : err);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function PATCH(req) {
  if (!isAdmin(req)) return deny();
  const body = await req.json().catch(() => null);
  if (!body || !validId(body.id) || typeof body.reviewed !== 'boolean') {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  const col = await getFeedback();
  await col.updateOne({ _id: new ObjectId(body.id) }, { $set: { reviewed: body.reviewed } });
  return NextResponse.json({ success: true });
}

export async function DELETE(req) {
  if (!isAdmin(req)) return deny();
  const body = await req.json().catch(() => null);
  if (!body || !validId(body.id)) return NextResponse.json({ success: false }, { status: 400 });
  const col = await getFeedback();
  await col.deleteOne({ _id: new ObjectId(body.id) });
  return NextResponse.json({ success: true });
}