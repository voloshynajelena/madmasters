import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminDb } from '@/lib/firebase/admin';
import { Timestamp } from 'firebase-admin/firestore';
import { sendTelegramNotification } from '@/lib/telegram';

// Validation schema
const orderSchema = z.object({
  type: z.enum(['brief', 'calculator', 'contact']),
  name: z.string().trim().min(1, 'Name is required').max(200),
  email: z.string().trim().email('Invalid email').max(320),
  phone: z.string().max(50).optional(),
  message: z.string().max(10_000).optional(),
  subject: z.string().max(300).optional(),
  data: z.record(z.unknown()).optional(),
  locale: z.enum(['en', 'fr']).default('en'),
  page: z.string().max(200),
  // Honeypot: a field hidden from people. Bots that fill every input fill
  // this one too, and get a fake success so they do not retry.
  website: z.string().optional(),
});

// Every accepted POST writes two documents and pings Telegram, so the free-form
// `data` blob (brief / calculator answers) is capped by its serialised size.
const MAX_DATA_BYTES = 20_000;

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  try {

    // Validate input
    const validationResult = orderSchema.safeParse(body);
    if (!validationResult.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: validationResult.error.flatten() },
        { status: 400 }
      );
    }

    const data = validationResult.data;

    if (data.website) {
      return NextResponse.json({ success: true });
    }
    if (data.data && JSON.stringify(data.data).length > MAX_DATA_BYTES) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }
    const db = getAdminDb();

    // Get metadata
    const referrer = request.headers.get('referer') || undefined;
    const userAgent = request.headers.get('user-agent') || undefined;

    // Create message document in messages collection
    const messageRef = db.collection('messages').doc();
    const message = {
      id: messageRef.id,
      source: data.type,
      status: 'new',
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      subject: data.subject || null,
      body: data.message || '',
      metadata: data.data || null,
      page: data.page,
      locale: data.locale,
      referrer: referrer || null,
      userAgent: userAgent || null,
      telegramSent: false,
      telegramMessageId: null,
      createdAt: Timestamp.now(),
    };

    await messageRef.set(message);

    // Also save to orders collection for backwards compatibility
    const orderRef = db.collection('orders').doc(messageRef.id);
    const order = {
      id: orderRef.id,
      type: data.type,
      status: 'new',
      name: data.name,
      email: data.email,
      phone: data.phone || null,
      message: data.message || null,
      data: data.data || null,
      locale: data.locale,
      page: data.page,
      referrer: referrer || null,
      userAgent: userAgent || null,
      createdAt: Timestamp.now(),
    };
    await orderRef.set(order);

    // Send Telegram notification (non-blocking)
    sendTelegramNotification({
      id: messageRef.id,
      source: data.type,
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      body: data.message || '',
      page: data.page,
      metadata: data.data,
    })
      .then(async result => {
        if (result.success) {
          // Update message with telegram status
          await messageRef.update({
            telegramSent: true,
            telegramMessageId: result.messageId || null,
          });
        }
      })
      .catch(err => {
        console.error('Telegram notification failed:', err);
      });

    return NextResponse.json({
      success: true,
      messageId: messageRef.id,
      orderId: orderRef.id,
    });
  } catch (error) {
    console.error('Message creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create message' },
      { status: 500 }
    );
  }
}
